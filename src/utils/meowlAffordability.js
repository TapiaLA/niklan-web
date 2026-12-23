const hasVal = (v) => v !== null && v !== undefined && v !== '';

const toNum = (v, fallback = 0) => {
  if (!hasVal(v)) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

/**
 * Normaliza nombres de recursos/ítems quitando emojis, acentos, símbolos y prefijos "costo_"
 * para emparejar "Madera 🪵" con "madera", "Petróleo crudo 🛢️" con "petroleo", etc.
 */
export const normalizeResourceKey = (rawName) => {
  if (!hasVal(rawName)) return '';

  const cleaned = String(rawName)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s_]/g, ' ')
    .replace(/_/g, ' ')
    .replace(/^costo\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  if (
    cleaned === 'coins' ||
    cleaned === 'coin' ||
    cleaned === 'meowl coins' ||
    cleaned === 'dinero' ||
    cleaned === 'monedas' ||
    cleaned === 'efectivo'
  ) {
    return 'coins';
  }
  if (cleaned.includes('madera')) return 'madera';
  if (cleaned.includes('hierro')) return 'hierro';
  if (cleaned.includes('petroleo')) return 'petroleo';
  if (cleaned.includes('uranio')) return 'uranio';
  if (cleaned.includes('acero')) return 'acero';
  if (cleaned.includes('vacuna')) return 'vacunas';
  if (cleaned.includes('tropa') || cleaned.includes('soldado') || cleaned.includes('ejercito')) {
    return 'tropas';
  }
  if (cleaned === 'oro' || cleaned === 'oro reserva' || cleaned === 'reservas oro') {
    return 'oro';
  }

  return cleaned;
};

const addToResourceMap = (map, rawKey, qty) => {
  const key = normalizeResourceKey(rawKey);
  const amount = toNum(qty, 0);
  if (!key || amount <= 0) return;
  map[key] = (map[key] ?? 0) + amount;
};

/**
 * Construye las fuentes de recursos disponibles a partir de GET /api/meowl/perfil:
 * - personal: finanzas (total_coins o efectivo + banco) + inventario.items
 * - nacion: solo si existe perfil.nacion.mi_pais (arca_publica + recursos + edificios)
 */
export const buildPlayerResourcePools = (perfilRaw) => {
  if (!perfilRaw || typeof perfilRaw !== 'object') return null;

  const vinculado = Boolean(perfilRaw.vinculado);
  const tienePerfil =
    perfilRaw.tiene_perfil !== undefined ? Boolean(perfilRaw.tiene_perfil) : vinculado;

  if (!vinculado || !tienePerfil) return null;

  const root =
    perfilRaw.perfil && typeof perfilRaw.perfil === 'object' && !Array.isArray(perfilRaw.perfil)
      ? { ...perfilRaw, ...perfilRaw.perfil }
      : perfilRaw;

  const finanzas = root.finanzas || root.economia || {};
  const inventario = root.inventario || {};
  const nacionObj = root.nacion && typeof root.nacion === 'object' ? root.nacion : {};

  // 1. Fuente Personal (Mi Inventario)
  const efectivo = toNum(
    finanzas.efectivo ??
      finanzas.en_mano ??
      finanzas.monedas ??
      finanzas.dinero ??
      root.efectivo ??
      root.monedas,
    0
  );
  const banco = toNum(
    finanzas.banco ?? finanzas.boveda ?? finanzas.boveda_bancaria ?? root.banco ?? root.boveda,
    0
  );
  const personalCoins = hasVal(finanzas.total_coins)
    ? toNum(finanzas.total_coins, efectivo + banco)
    : efectivo + banco;

  const personalResources = {};
  const rawItems = Array.isArray(inventario.items)
    ? inventario.items
    : Array.isArray(root.items)
      ? root.items
      : [];

  rawItems.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const name = item.nombre ?? item.item ?? item.recurso ?? item.id;
    const qty = toNum(item.cantidad ?? item.qty ?? 1, 0);
    addToResourceMap(personalResources, name, qty);
  });

  const personalNestedResources =
    inventario.recursos && typeof inventario.recursos === 'object' ? inventario.recursos : null;
  if (personalNestedResources) {
    Object.entries(personalNestedResources).forEach(([k, v]) => {
      const norm = normalizeResourceKey(k);
      if (norm && personalResources[norm] === undefined) {
        addToResourceMap(personalResources, norm, v);
      }
    });
  }

  // 2. Fuente Nación (Mi Nación) — solo si existe perfil.nacion.mi_pais
  const miPaisRaw =
    (nacionObj.mi_pais && typeof nacionObj.mi_pais === 'object' && !Array.isArray(nacionObj.mi_pais)
      ? nacionObj.mi_pais
      : null) ||
    (root.mi_pais && typeof root.mi_pais === 'object' && !Array.isArray(root.mi_pais)
      ? root.mi_pais
      : null);

  let nacionPool = null;
  if (miPaisRaw) {
    const nacionNombre = String(
      miPaisRaw.nombre ?? nacionObj.pais_actual ?? nacionObj.info_pais?.nombre ?? 'Mi Nación'
    ).trim();

    const nacionCoins = toNum(
      miPaisRaw.arca_publica ??
        miPaisRaw.fondos_publicos ??
        miPaisRaw.tesoreria ??
        miPaisRaw.arca ??
        0,
      0
    );

    const nacionResources = {};
    const nested =
      miPaisRaw.recursos &&
      typeof miPaisRaw.recursos === 'object' &&
      !Array.isArray(miPaisRaw.recursos)
        ? miPaisRaw.recursos
        : {};

    Object.entries(nested).forEach(([k, v]) => {
      addToResourceMap(nacionResources, k, v);
    });

    ['madera', 'hierro', 'petroleo', 'uranio', 'vacunas', 'tropas', 'oro', 'oro_reserva', 'acero'].forEach(
      (field) => {
        const norm = normalizeResourceKey(field);
        if (hasVal(miPaisRaw[field]) && nacionResources[norm] === undefined) {
          addToResourceMap(nacionResources, norm, miPaisRaw[field]);
        }
      }
    );

    // Edificios ya construidos en mi_pais
    const buildingIds = new Set();
    const buildingNames = new Set();
    const rawEdificios =
      miPaisRaw.edificios ?? miPaisRaw.edificios_construidos ?? miPaisRaw.infraestructura ?? [];

    if (Array.isArray(rawEdificios)) {
      rawEdificios.forEach((ed) => {
        if (typeof ed === 'string') {
          const norm = normalizeResourceKey(ed);
          if (norm) buildingNames.add(norm);
        } else if (ed && typeof ed === 'object') {
          const id = ed.edificio_id ?? ed.id;
          if (hasVal(id)) buildingIds.add(String(id));
          const name = ed.nombre ?? ed.edificio ?? ed.tipo;
          const norm = normalizeResourceKey(name);
          if (norm) buildingNames.add(norm);
        }
      });
    } else if (rawEdificios && typeof rawEdificios === 'object') {
      Object.entries(rawEdificios).forEach(([name, count]) => {
        if (toNum(count, 0) > 0) {
          const norm = normalizeResourceKey(name);
          if (norm) buildingNames.add(norm);
        }
      });
    }

    const nivelRaw = miPaisRaw.nivel ?? nacionObj.info_pais?.nivel;
    const nivel = hasVal(nivelRaw) && Number.isFinite(Number(nivelRaw)) ? Number(nivelRaw) : null;

    nacionPool = {
      type: 'nacion',
      nombre: nacionNombre || 'Mi Nación',
      coins: nacionCoins,
      resources: nacionResources,
      buildingIds,
      buildingNames,
      nivel,
    };
  }

  return {
    personal: {
      type: 'personal',
      nombre: 'Mi Inventario',
      coins: personalCoins,
      resources: personalResources,
    },
    nacion: nacionPool,
  };
};

/**
 * Evalúa un requisito individual ({ label, key, amount, isCoins }) contra una fuente activa.
 */
export const evaluateSingleCost = ({ key, label, amount, isCoins = false }, pool) => {
  if (!pool) return null;
  const cost = toNum(amount, 0);
  if (cost <= 0) {
    return { cost: 0, have: 0, met: true, missing: 0 };
  }

  const normKey = isCoins ? 'coins' : normalizeResourceKey(key || label);
  const have =
    normKey === 'coins' ? toNum(pool.coins, 0) : toNum(pool.resources?.[normKey], 0);
  const met = have >= cost;
  const missing = met ? 0 : cost - have;

  return { cost, have, met, missing };
};

/**
 * Evalúa una lista de requisitos y determina si el jugador puede costear todos.
 */
export const evaluateCostList = (entries, pool) => {
  if (!pool) {
    return { active: false, canAfford: false, checks: {} };
  }

  const checks = {};
  let allMet = true;

  entries.forEach((entry) => {
    const result = evaluateSingleCost(entry, pool);
    if (result) {
      checks[entry.key] = result;
      if (!result.met) allMet = false;
    }
  });

  return {
    active: true,
    canAfford: allMet,
    checks,
  };
};

/**
 * Resuelve el campo `requisito` de un edificio de infraestructura:
 * - Si coincide con el `id` de otro edificio en `allBuildings`, devuelve "#id Nombre".
 * - En modo `nacion`, verifica si `mi_pais.edificios` ya incluye ese edificio o cumple nivel.
 */
export const resolveInfraRequirement = (rawReq, allBuildings, activePool, sourceMode) => {
  if (!hasVal(rawReq)) return null;

  let matchedBuilding = null;
  let displayText;
  let requiredLevel = null;

  if (typeof rawReq === 'object') {
    const reqId = rawReq.edificio_id ?? rawReq.id;
    const reqName = rawReq.nombre ?? rawReq.edificio ?? rawReq.descripcion;
    const reqLvl = rawReq.nivel_pais ?? rawReq.nivel;

    if (hasVal(reqId)) {
      matchedBuilding = allBuildings.find((b) => hasVal(b.id) && String(b.id) === String(reqId));
    }
    if (!matchedBuilding && hasVal(reqName)) {
      const normReq = normalizeResourceKey(reqName);
      matchedBuilding = allBuildings.find((b) => normalizeResourceKey(b.nombre) === normReq);
    }
    if (hasVal(reqLvl) && Number.isFinite(Number(reqLvl))) {
      requiredLevel = Number(reqLvl);
    }

    if (matchedBuilding) {
      displayText = `#${matchedBuilding.id} ${matchedBuilding.nombre}`;
    } else if (hasVal(reqName)) {
      displayText = String(reqName).trim();
    } else if (requiredLevel !== null) {
      displayText = `País Nv. ${requiredLevel}`;
    } else {
      return null;
    }
  } else {
    const rawStr = String(rawReq).trim();
    if (!rawStr || rawStr === '0' || /^ningun[oa]$/i.test(rawStr)) return null;

    // 1. ¿Es un ID numérico (ej. 1, "1", "#1", "edificio 1")?
    const idMatch = rawStr.match(/^(?:#|id\s*:?\s*|edificio\s+#?)?(\d+)$/i);
    if (idMatch) {
      const targetId = idMatch[1];
      matchedBuilding = allBuildings.find((b) => hasVal(b.id) && String(b.id) === targetId);
    }

    // 2. ¿Coincide con el nombre de algún edificio?
    if (!matchedBuilding) {
      const normStr = normalizeResourceKey(rawStr);
      if (normStr) {
        matchedBuilding = allBuildings.find((b) => normalizeResourceKey(b.nombre) === normStr);
      }
    }

    // 3. ¿Menciona un nivel de país? (ej. "Nivel 2", "País Nv. 3")
    const lvlMatch = rawStr.match(/(?:nivel|nv\.?)\s*(?:de\s*pa[ií]s\s*)?(\d+)/i);
    if (lvlMatch) {
      requiredLevel = Number(lvlMatch[1]);
    }

    displayText = matchedBuilding
      ? `#${matchedBuilding.id} ${matchedBuilding.nombre}`
      : rawStr;
  }

  // Verificar cumplimiento en modo Mi Nación
  let fulfilled = false;
  if (sourceMode === 'nacion' && activePool?.type === 'nacion') {
    if (matchedBuilding) {
      const hasById =
        hasVal(matchedBuilding.id) && activePool.buildingIds?.has(String(matchedBuilding.id));
      const hasByName = activePool.buildingNames?.has(
        normalizeResourceKey(matchedBuilding.nombre)
      );
      fulfilled = Boolean(hasById || hasByName);
    } else if (requiredLevel !== null && activePool.nivel !== null) {
      fulfilled = activePool.nivel >= requiredLevel;
    }
  }

  return {
    displayText,
    fulfilled,
    matchedBuilding,
  };
};
