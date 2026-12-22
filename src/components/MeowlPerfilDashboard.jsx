import { useState, useMemo } from 'react';

const numberFormatter = new Intl.NumberFormat('es-MX');
const decimalFormatter = new Intl.NumberFormat('es-MX', {
  maximumFractionDigits: 2,
});

const formatNumber = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? numberFormatter.format(num) : '0';
};

const formatDecimal = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? decimalFormatter.format(num) : '0';
};

const toNumber = (value, fallback = 0) => {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

const toOptionalNumber = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

const toText = (value, fallback = '') => {
  if (typeof value === 'string') return value.trim() || fallback;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
};

const isMeaningfulLabel = (value) =>
  Boolean(value) && !/^(sin rango|sin profesi[oó]n|ningun[oa]|none|null|-)$/i.test(value.trim());

const formatRachaValor = (value) => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Reclamada' : 'Disponible';
  if (typeof value === 'number' && Number.isFinite(value)) return `${formatNumber(value)}`;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return '—';
    const asNum = Number(trimmed);
    return Number.isFinite(asNum) ? `${formatNumber(asNum)}` : trimmed;
  }
  if (typeof value === 'object') {
    const actualRaw = value.actual ?? value.progreso ?? value.consecutiva;
    if (actualRaw !== null && actualRaw !== undefined && actualRaw !== '') {
      const metaRaw = value.meta ?? value.total ?? value.objetivo;
      if (metaRaw !== null && metaRaw !== undefined && metaRaw !== '') {
        return `${formatNumber(actualRaw)} / ${formatNumber(metaRaw)}`;
      }
      return `${formatNumber(actualRaw)}`;
    }
    if (value.cobrado !== undefined || value.reclamado !== undefined) {
      return value.cobrado || value.reclamado ? 'Reclamada' : 'Disponible';
    }
    if (value.disponible !== undefined) {
      return value.disponible ? 'Disponible' : 'En espera';
    }
    if (value.estado) return String(value.estado);
  }
  return '—';
};

const CORE_NATION_RESOURCES = [
  { key: 'madera', aliases: ['madera'], label: 'Madera', icon: 'forest' },
  { key: 'hierro', aliases: ['hierro'], label: 'Hierro', icon: 'hardware' },
  { key: 'petroleo', aliases: ['petroleo', 'petróleo'], label: 'Petróleo', icon: 'oil_barrel' },
  { key: 'uranio', aliases: ['uranio'], label: 'Uranio', icon: 'science' },
  { key: 'vacunas', aliases: ['vacunas', 'vacuna'], label: 'Vacunas', icon: 'vaccines' },
  { key: 'tropas', aliases: ['tropas', 'ejercito', 'ejército', 'soldados'], label: 'Tropas', icon: 'groups' },
];

const formatNationEnergy = (miPaisRaw) => {
  if (!miPaisRaw || typeof miPaisRaw !== 'object') return null;

  const rawEnergy =
    miPaisRaw.energia ??
    miPaisRaw.energia_neta ??
    miPaisRaw.energia_disponible ??
    miPaisRaw.balance_energetico ??
    miPaisRaw.recursos?.energia;

  if (rawEnergy !== null && rawEnergy !== undefined && rawEnergy !== '') {
    if (typeof rawEnergy === 'number' || typeof rawEnergy === 'string') {
      const n = Number(rawEnergy);
      return Number.isFinite(n) ? formatDecimal(n) : String(rawEnergy);
    }
    if (typeof rawEnergy === 'object') {
      const neta = toOptionalNumber(rawEnergy.neta ?? rawEnergy.balance ?? rawEnergy.disponible ?? rawEnergy.actual);
      const prod = toOptionalNumber(rawEnergy.produccion ?? rawEnergy.producida ?? rawEnergy.generada ?? rawEnergy.total);
      const cons = toOptionalNumber(rawEnergy.consumo ?? rawEnergy.consumida ?? rawEnergy.usada);

      if (neta !== null) {
        if (prod !== null && cons !== null) {
          return `${formatDecimal(neta)} (+${formatDecimal(prod)} / -${formatDecimal(cons)})`;
        }
        return formatDecimal(neta);
      }
      if (prod !== null && cons !== null) {
        return `${formatDecimal(prod - cons)} (+${formatDecimal(prod)} / -${formatDecimal(cons)})`;
      }
      if (prod !== null) return formatDecimal(prod);
    }
  }

  const flatProd = toOptionalNumber(miPaisRaw.energia_producida ?? miPaisRaw.produccion_energia);
  const flatCons = toOptionalNumber(miPaisRaw.energia_consumida ?? miPaisRaw.consumo_energia);
  if (flatProd !== null || flatCons !== null) {
    const p = flatProd ?? 0;
    const c = flatCons ?? 0;
    return `${formatDecimal(p - c)} (+${formatDecimal(p)} / -${formatDecimal(c)})`;
  }

  return null;
};

const normalizeNationResources = (miPaisRaw) => {
  const nested =
    miPaisRaw.recursos && typeof miPaisRaw.recursos === 'object' && !Array.isArray(miPaisRaw.recursos)
      ? miPaisRaw.recursos
      : {};

  const seenKeys = new Set();
  const list = CORE_NATION_RESOURCES.map((def) => {
    let foundVal;
    for (const alias of def.aliases) {
      seenKeys.add(alias.toLowerCase());
      if (nested[alias] !== undefined && nested[alias] !== null) {
        foundVal = nested[alias];
        break;
      }
      if (miPaisRaw[alias] !== undefined && miPaisRaw[alias] !== null) {
        foundVal = miPaisRaw[alias];
        break;
      }
    }
    return {
      key: def.key,
      label: def.label,
      icon: def.icon,
      cantidad: toNumber(foundVal ?? 0, 0),
    };
  });

  // Incluir cualquier recurso adicional presente en mi_pais.recursos (ej. acero, comida, etc.)
  Object.entries(nested).forEach(([rawKey, val]) => {
    const lower = rawKey.toLowerCase();
    if (
      seenKeys.has(lower) ||
      lower === 'energia' ||
      lower === 'oro' ||
      lower === 'oro_reserva' ||
      lower === 'arca_publica' ||
      lower === 'coins'
    ) {
      return;
    }
    const num = toOptionalNumber(val);
    if (num !== null) {
      const label = rawKey.replace(/_/g, ' ');
      list.push({
        key: rawKey,
        label: label.charAt(0).toUpperCase() + label.slice(1),
        icon: 'inventory_2',
        cantidad: num,
      });
    }
  });

  return list;
};

const normalizeNationBuildings = (miPaisRaw) => {
  const rawEdificios =
    miPaisRaw.edificios ??
    miPaisRaw.edificios_construidos ??
    miPaisRaw.infraestructura ??
    [];

  if (Array.isArray(rawEdificios)) {
    return rawEdificios
      .map((ed, idx) => {
        if (typeof ed === 'string') {
          const clean = ed.trim();
          return clean ? { key: `ed-${idx}-${clean}`, id: null, nombre: clean, cantidad: null, nivel: null } : null;
        }
        if (ed && typeof ed === 'object') {
          const nombre = toText(ed.nombre ?? ed.edificio ?? ed.tipo ?? ed.titulo, '');
          if (!nombre) return null;
          const id = ed.edificio_id ?? ed.id ?? null;
          const cantidad = toOptionalNumber(ed.cantidad ?? ed.unidades ?? ed.total);
          const nivel = toOptionalNumber(ed.nivel);
          return {
            key: `ed-${id ?? nombre}-${idx}`,
            id,
            nombre,
            cantidad,
            nivel,
          };
        }
        return null;
      })
      .filter(Boolean);
  }

  if (rawEdificios && typeof rawEdificios === 'object') {
    return Object.entries(rawEdificios)
      .map(([name, val], idx) => {
        const cantidad = toOptionalNumber(val);
        if (cantidad !== null && cantidad <= 0) return null;
        return {
          key: `ed-map-${name}-${idx}`,
          id: null,
          nombre: name.replace(/_/g, ' '),
          cantidad,
          nivel: null,
        };
      })
      .filter(Boolean);
  }

  return [];
};

const normalizeListLabels = (rawList) => {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .map((entry) => {
      if (typeof entry === 'string') return entry.trim();
      if (entry && typeof entry === 'object') {
        return toText(
          entry.nombre ?? entry.pais ?? entry.habilidad ?? entry.titulo ?? entry.id,
          ''
        );
      }
      return '';
    })
    .filter(Boolean);
};

/**
 * Normaliza la respuesta de GET /api/meowl/perfil soportando tanto payloads
 * planos como agrupados por sección, evitando valores NaN o render de objetos.
 */
const normalizeMeowlPerfil = (raw) => {
  if (!raw || typeof raw !== 'object') return null;

  const root =
    raw.perfil && typeof raw.perfil === 'object' && !Array.isArray(raw.perfil)
      ? { ...raw, ...raw.perfil }
      : raw;

  const identidad =
    root.identidad && typeof root.identidad === 'object' ? root.identidad : {};
  const finanzas = root.finanzas || root.economia || {};
  const progreso = root.progreso || root.rpg || {};
  const inventario = root.inventario || {};
  const activos = root.activos || {};
  const estado = root.estado || root.estados || {};
  const rachas = root.rachas || {};
  const gacha = root.gacha || {};
  const nacionObj =
    root.nacion && typeof root.nacion === 'object' ? root.nacion : {};
  const paisObj =
    (nacionObj.info_pais && typeof nacionObj.info_pais === 'object' && nacionObj.info_pais) ||
    (root.info_pais && typeof root.info_pais === 'object' && root.info_pais) ||
    (root.pais_info && typeof root.pais_info === 'object' && root.pais_info) ||
    (nacionObj.pais && typeof nacionObj.pais === 'object' && nacionObj.pais) ||
    (root.pais && typeof root.pais === 'object' && root.pais) ||
    null;

  // Finanzas
  const efectivo = toNumber(
    finanzas.efectivo ??
      finanzas.en_mano ??
      finanzas.monedas ??
      finanzas.dinero ??
      root.efectivo ??
      root.monedas ??
      root.dinero,
    0
  );
  const banco = toNumber(
    finanzas.banco ??
      finanzas.boveda ??
      finanzas.boveda_bancaria ??
      root.banco ??
      root.boveda,
    0
  );

  const inversionRaw = finanzas.inversion ?? root.inversion;
  const inversionObj =
    inversionRaw && typeof inversionRaw === 'object' ? inversionRaw : null;
  const inversionMonto = toNumber(
    inversionObj?.monto ??
      inversionObj?.cantidad ??
      inversionObj?.capital ??
      finanzas.inversion_monto ??
      (typeof inversionRaw === 'number' ? inversionRaw : 0),
    0
  );
  const inversionLista = Boolean(
    inversionObj?.lista_para_retirar ??
      finanzas.lista_para_retirar ??
      root.lista_para_retirar
  );

  const deudaRaw = finanzas.deuda ?? finanzas.prestamo ?? root.deuda ?? root.prestamo;
  const deudaObj = deudaRaw && typeof deudaRaw === 'object' ? deudaRaw : null;
  const deuda = toNumber(
    deudaObj?.monto ??
      deudaObj?.saldo ??
      deudaObj?.restante ??
      finanzas.deuda_activa ??
      (typeof deudaRaw === 'number' ? deudaRaw : 0),
    0
  );

  const patrimonioNeto = toNumber(
    finanzas.patrimonio_neto ?? root.patrimonio_neto,
    efectivo + banco + inversionMonto - deuda
  );

  // Grado (identidad.nivel) / Rango (identidad.rango) / Profesión / EXP
  const nivel = toNumber(identidad.nivel ?? progreso.nivel ?? root.nivel, 1);
  const rawRango = toText(identidad.rango ?? progreso.rango ?? root.rango, '');
  const rawProfesion = toText(identidad.profesion ?? progreso.profesion ?? root.profesion, '');
  const gradoSubtitulo = isMeaningfulLabel(rawRango)
    ? rawRango
    : isMeaningfulLabel(rawProfesion)
      ? rawProfesion
      : '';
  const profesion = isMeaningfulLabel(rawProfesion) ? rawProfesion : 'Sin profesión';
  const exp = toNumber(
    identidad.exp ??
      identidad.experiencia ??
      progreso.exp ??
      progreso.experiencia ??
      root.exp ??
      root.experiencia,
    0
  );
  const expSiguiente = toNumber(
    identidad.exp_siguiente_nivel ??
      identidad.exp_siguiente ??
      progreso.exp_siguiente_nivel ??
      progreso.exp_siguiente ??
      root.exp_siguiente_nivel ??
      root.exp_siguiente,
    0
  );
  const expPct =
    expSiguiente > 0 ? Math.min(100, Math.max(0, Math.round((exp / expSiguiente) * 100))) : 0;

  // Niveles de oficio (identidad.niveles_oficio: medico, sicario, espia)
  const rawNivelesOficio =
    identidad.niveles_oficio ?? progreso.niveles_oficio ?? root.niveles_oficio ?? {};
  const nivelesOficio = {
    medico: toNumber(rawNivelesOficio?.medico ?? 0, 0),
    sicario: toNumber(rawNivelesOficio?.sicario ?? 0, 0),
    espia: toNumber(rawNivelesOficio?.espia ?? 0, 0),
  };

  // Inventario
  const rawItems = Array.isArray(inventario.items)
    ? inventario.items
    : Array.isArray(root.items)
      ? root.items
      : [];

  const items = rawItems
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => {
      const buffText =
        typeof item.buff === 'string'
          ? item.buff.trim()
          : item.buff && typeof item.buff === 'object'
            ? toText(item.buff.descripcion ?? item.buff.texto ?? item.buff.nombre, '')
            : item.buff === true
              ? 'Buff'
              : '';

      return {
        key: `${item.id ?? item.nombre ?? 'item'}-${idx}`,
        nombre: toText(item.nombre ?? item.item ?? item.id, 'Objeto'),
        cantidad: toNumber(item.cantidad ?? item.qty, 1),
        origen: toText(item.origen, '').toLowerCase(),
        tipo: toText(item.tipo, ''),
        buff: buffText,
      };
    });

  const totalUnidades = toNumber(
    inventario.total_unidades ?? root.total_unidades,
    items.reduce((acc, item) => acc + item.cantidad, 0)
  );
  const totalTipos = toNumber(inventario.total_tipos ?? root.total_tipos, items.length);

  // Mascota
  const rawMascota = root.mascota;
  const hasMascota = Boolean(
    rawMascota &&
      typeof rawMascota === 'object' &&
      rawMascota.tiene !== false &&
      rawMascota.activa !== false &&
      (rawMascota.nombre || rawMascota.tipo || rawMascota.especie)
  );
  const mascota = hasMascota
    ? {
        nombre: toText(rawMascota.nombre ?? rawMascota.apodo ?? rawMascota.tipo, 'Mascota'),
        tipo: toText(rawMascota.tipo ?? rawMascota.especie ?? rawMascota.cepa, ''),
        nivel:
          rawMascota.nivel !== undefined && rawMascota.nivel !== null
            ? toNumber(rawMascota.nivel, 1)
            : null,
        hambre: Math.min(
          100,
          Math.max(0, toNumber(rawMascota.hambre ?? rawMascota.saciedad, 0))
        ),
      }
    : null;

  // Estados rápidos
  const dailyConsecutiva = toNumber(
    rachas.daily_consecutiva ??
      root.daily_consecutiva ??
      rachas.daily ??
      progreso.daily_consecutiva,
    0
  );

  const escudoRaw = estado.escudo ?? root.escudo;
  const escudoActivo = Boolean(
    estado.escudo_activo ??
      root.escudo_activo ??
      (typeof escudoRaw === 'boolean' ? escudoRaw : escudoRaw?.activo)
  );

  const prisionRaw = estado.prision ?? root.prision;
  const prisionMinutos = toNumber(
    estado.prision_minutos ??
      estado.minutos_prision ??
      root.prision_minutos ??
      root.minutos_prision ??
      (prisionRaw && typeof prisionRaw === 'object'
        ? prisionRaw.minutos_restantes ?? prisionRaw.minutos
        : 0),
    0
  );
  const enPrision = Boolean(
    estado.en_prision ??
      root.en_prision ??
      (typeof prisionRaw === 'boolean' ? prisionRaw : prisionRaw?.activo) ??
      prisionMinutos > 0
  );

  const pesteRaw = estado.peste ?? root.peste;
  const pesteActiva = Boolean(
    estado.peste_meowl ??
      estado.tiene_peste ??
      estado.infectado ??
      root.peste_meowl ??
      root.tiene_peste ??
      root.infectado ??
      (typeof pesteRaw === 'boolean' ? pesteRaw : pesteRaw?.activa ?? pesteRaw?.activo)
  );

  const esPresidente = Boolean(
    nacionObj.es_presidente ??
      root.es_presidente ??
      estado.es_presidente ??
      progreso.es_presidente
  );

  // Activos: Bienes raíces, Vehículos, Empresas privadas
  const rawBienes =
    activos.bienes_raices ??
    activos.propiedades ??
    root.bienes_raices ??
    root.propiedades ??
    [];
  const bienesRaices = Array.isArray(rawBienes)
    ? rawBienes
        .filter((b) => b && typeof b === 'object')
        .map((b, idx) => ({
          key: `${b.id ?? b.tipo ?? 'casa'}-${idx}`,
          tipo: toText(b.tipo ?? b.nombre, 'Propiedad'),
          pais: toText(b.pais ?? b.nacion, 'Sin país'),
          rentaBase: toNumber(b.renta_base ?? b.renta ?? b.renta_diaria, 0),
          enRenta: Boolean(b.en_renta ?? b.rentada),
        }))
    : [];

  const rawVehiculos =
    activos.vehiculos ?? activos.autos ?? root.vehiculos ?? root.autos ?? [];
  const vehiculos = Array.isArray(rawVehiculos)
    ? rawVehiculos
        .filter((v) => v && typeof v === 'object')
        .map((v, idx) => ({
          key: `${v.id ?? v.nombre ?? 'auto'}-${idx}`,
          nombre: toText(v.nombre ?? v.modelo, 'Vehículo'),
          evasion: toNumber(v.evasion ?? v.evasion_pct, 0),
          indestructible: Boolean(v.indestructible ?? v.es_indestructible),
          durabilidad:
            v.durabilidad !== undefined && v.durabilidad !== null
              ? toNumber(v.durabilidad, 100)
              : null,
        }))
    : [];

  const rawEmpresas =
    activos.empresas ??
    activos.empresas_privadas ??
    root.empresas ??
    root.empresas_privadas ??
    [];
  const empresas = Array.isArray(rawEmpresas)
    ? rawEmpresas
        .filter((e) => e && typeof e === 'object')
        .map((e, idx) => ({
          key: `${e.id ?? e.nombre ?? 'emp'}-${idx}`,
          nombre: toText(e.nombre, 'Empresa'),
          edificio: toText(e.edificio ?? e.tipo ?? e.sector, 'Sede'),
          pais: toText(e.pais ?? e.nacion, 'Sin país'),
          estado: toText(e.estado ?? (e.activa === false ? 'Inactiva' : 'Activa'), 'Activa'),
        }))
    : [];

  // Nación & RPG
  const paisActual = toText(
    nacionObj.pais_actual ??
      nacionObj.nombre ??
      paisObj?.nombre ??
      root.pais_actual ??
      (typeof root.pais === 'string' ? root.pais : ''),
    'Sin nación'
  );
  const rolPolitico = toText(
    nacionObj.rol_politico ?? root.rol_politico ?? (esPresidente ? 'Presidente' : ''),
    'Ciudadano'
  );
  const puestoGobierno = toText(
    nacionObj.puesto_gobierno ??
      nacionObj.puesto ??
      nacionObj.cargo ??
      root.puesto_gobierno ??
      root.cargo_gobierno,
    'Ninguno'
  );

  const rawTipoGobierno =
    paisObj?.tipo_gobierno ?? paisObj?.gobierno ?? paisObj?.regimen ?? null;
  const rawPaisNivel = toOptionalNumber(paisObj?.nivel);
  const rawImpuestos = toOptionalNumber(
    paisObj?.impuestos_porcentaje ?? paisObj?.impuestos ?? paisObj?.iva
  );
  const rawEstabilidad =
    paisObj?.indice_estabilidad !== null && paisObj?.indice_estabilidad !== undefined
      ? paisObj.indice_estabilidad
      : paisObj?.estabilidad !== null && paisObj?.estabilidad !== undefined
        ? paisObj.estabilidad
        : null;

  const hasInfoPais =
    Boolean(paisObj) &&
    (rawTipoGobierno !== null ||
      rawPaisNivel !== null ||
      rawImpuestos !== null ||
      rawEstabilidad !== null);

  const infoPais = hasInfoPais
    ? {
        tipoGobierno: toText(rawTipoGobierno, '—'),
        nivel: rawPaisNivel,
        impuestosPorcentaje: rawImpuestos,
        indiceEstabilidad: rawEstabilidad,
      }
    : null;

  const miPaisRaw =
    (nacionObj.mi_pais && typeof nacionObj.mi_pais === 'object' && !Array.isArray(nacionObj.mi_pais)
      ? nacionObj.mi_pais
      : null) ||
    (root.mi_pais && typeof root.mi_pais === 'object' && !Array.isArray(root.mi_pais)
      ? root.mi_pais
      : null);

  const miPais = miPaisRaw
    ? {
        nombre: toText(miPaisRaw.nombre ?? nacionObj.pais_actual ?? paisObj?.nombre, 'Tu Nación'),
        arcaPublica: toNumber(
          miPaisRaw.arca_publica ??
            miPaisRaw.fondos_publicos ??
            miPaisRaw.tesoreria ??
            miPaisRaw.arca ??
            0,
          0
        ),
        oroReserva: toNumber(
          miPaisRaw.oro_reserva ?? miPaisRaw.oro ?? miPaisRaw.reservas_oro ?? 0,
          0
        ),
        energiaText: formatNationEnergy(miPaisRaw),
        recursos: normalizeNationResources(miPaisRaw),
        edificios: normalizeNationBuildings(miPaisRaw),
      }
    : null;

  const habilidades = normalizeListLabels(
    identidad.habilidades ?? progreso.habilidades ?? root.habilidades
  );
  const visas = normalizeListLabels(
    nacionObj.visas_aprobadas ?? nacionObj.visas ?? root.visas_aprobadas ?? root.visas
  );

  const pityRaw =
    gacha.pity_counter ??
    gacha.contador ??
    gacha.actual ??
    identidad.pity_counter ??
    progreso.pity_counter ??
    root.pity_counter ??
    gacha.pity ??
    progreso.pity_gacha ??
    root.pity_gacha ??
    root.gacha_pity ??
    root.pity;

  const pityMax = toOptionalNumber(
    (pityRaw && typeof pityRaw === 'object' ? pityRaw.maximo ?? pityRaw.limite : null) ??
      gacha.pity_max ??
      gacha.maximo ??
      gacha.limite
  );

  const pityValue =
    pityRaw && typeof pityRaw === 'object'
      ? toNumber(pityRaw.actual ?? pityRaw.contador ?? pityRaw.pity_counter ?? 0, 0)
      : toNumber(pityRaw ?? 0, 0);

  const pityText =
    pityMax !== null
      ? `${formatNumber(pityValue)} / ${formatNumber(pityMax)}`
      : formatNumber(pityValue);

  const rachaSemanal = formatRachaValor(
    rachas.progreso_semanal ??
      progreso.progreso_semanal ??
      root.progreso_semanal ??
      rachas.semanal ??
      rachas.racha_semanal ??
      root.racha_semanal ??
      root.semanal
  );
  const rachaMensual = formatRachaValor(
    rachas.progreso_mensual ??
      progreso.progreso_mensual ??
      root.progreso_mensual ??
      rachas.mensual ??
      rachas.racha_mensual ??
      root.racha_mensual ??
      root.mensual
  );

  return {
    vinculado: Boolean(raw.vinculado),
    tienePerfil: raw.tiene_perfil !== undefined ? Boolean(raw.tiene_perfil) : Boolean(raw.vinculado),
    pills: {
      dailyConsecutiva,
      escudoActivo,
      enPrision,
      prisionMinutos,
      pesteActiva,
      esPresidente,
    },
    finanzas: {
      efectivo,
      banco,
      inversionMonto,
      inversionLista,
      deuda,
      patrimonioNeto,
    },
    progreso: {
      nivel,
      gradoSubtitulo,
      exp,
      expSiguiente,
      expPct,
      profesion,
      nivelesOficio,
      habilidades,
      pityText,
      dailyConsecutiva,
      rachaSemanal,
      rachaMensual,
    },
    inventario: {
      totalUnidades,
      totalTipos,
      items,
    },
    mascota,
    activos: {
      bienesRaices,
      vehiculos,
      empresas,
    },
    nacion: {
      paisActual,
      rolPolitico,
      puestoGobierno,
      esPresidente,
      infoPais,
      miPais,
      visas,
    },
  };
};

const DETAIL_TABS = [
  { id: 'finanzas', label: 'Finanzas', icon: 'account_balance_wallet' },
  { id: 'mochila', label: 'Mochila', icon: 'backpack' },
  { id: 'activos', label: 'Activos', icon: 'real_estate_agent' },
  { id: 'nacion', label: 'Nación & RPG', icon: 'public' },
];

const PLACEHOLDER_KPIS = [
  { id: 'coins', label: 'Meowl Coins', value: '—', caption: 'Saldo y bóveda', icon: 'monetization_on' },
  { id: 'grado', label: 'Grado', value: 'Grado —', caption: 'Experiencia', icon: 'military_tech' },
  { id: 'inventario', label: 'Inventario', value: '— ítems', caption: 'Mochila activa', icon: 'backpack' },
  { id: 'mascotas', label: 'Mascota', value: '—', caption: 'Compañero actual', icon: 'pets' },
];

const MeowlPerfilDashboard = ({
  perfilRaw,
  loading,
  isOffline,
  errorMsg,
  onRetry,
}) => {
  const [activeTab, setActiveTab] = useState('finanzas');

  const data = useMemo(() => normalizeMeowlPerfil(perfilRaw), [perfilRaw]);
  const isHydrated = Boolean(data && data.vinculado && data.tienePerfil);

  const statusLabel = loading
    ? 'Sincronizando...'
    : isHydrated
      ? 'Datos en vivo'
      : isOffline
        ? 'Servidor en pausa'
        : data && !data.vinculado
          ? 'Vincula tu WhatsApp'
          : data && !data.tienePerfil
            ? 'Sin partida activa'
            : 'Sin conexión';

  const statusBadgeCls = isHydrated
    ? 'text-portal-success bg-portal-success-bg border-portal-success-border'
    : 'text-portal-muted bg-portal-inner border-portal-inner-border';

  const quickPills = useMemo(() => {
    if (!isHydrated) return [];
    const list = [];
    const { dailyConsecutiva, escudoActivo, enPrision, prisionMinutos, pesteActiva, esPresidente } =
      data.pills;

    if (esPresidente) {
      list.push({
        id: 'presidente',
        icon: 'workspace_premium',
        label: 'Presidente',
        cls: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
      });
    }
    if (dailyConsecutiva > 0) {
      list.push({
        id: 'daily',
        icon: 'local_fire_department',
        label: `Racha ${formatNumber(dailyConsecutiva)}d`,
        cls: 'bg-portal-inner border-portal-accent/35 text-portal-accent',
      });
    }
    if (escudoActivo) {
      list.push({
        id: 'escudo',
        icon: 'shield',
        label: 'Escudo activo',
        cls: 'bg-portal-success-bg border-portal-success-border text-portal-success',
      });
    }
    if (enPrision) {
      list.push({
        id: 'prision',
        icon: 'gavel',
        label: prisionMinutos > 0 ? `Prisión · ${formatNumber(prisionMinutos)} min` : 'En prisión',
        cls: 'bg-amber-500/10 border-amber-500/35 text-amber-300',
      });
    }
    if (pesteActiva) {
      list.push({
        id: 'peste',
        icon: 'coronavirus',
        label: 'Peste de Meowl',
        cls: 'bg-portal-danger/15 border-portal-danger/40 text-portal-danger',
      });
    }
    return list;
  }, [isHydrated, data]);

  const hambreBarColor =
    data?.mascota?.hambre >= 60
      ? 'bg-portal-success'
      : data?.mascota?.hambre >= 30
        ? 'bg-amber-400'
        : 'bg-portal-danger';

  return (
    <section aria-labelledby="progress-heading" className="flex flex-col gap-4 h-auto min-w-0">
      {/* Cabecera de sección + estado + botón actualizar */}
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 id="progress-heading" className="font-display text-base font-bold text-portal-text">
            Tu progreso en Meowl
          </h2>
          <span
            className={`font-portal-mono text-[11px] px-2.5 py-0.5 rounded-full border shrink-0 ${statusBadgeCls}`}
          >
            {statusLabel}
          </span>
        </div>

        {!loading && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            aria-label="Actualizar progreso de Meowl"
            className="inline-flex items-center gap-1 text-xs text-portal-muted hover:text-portal-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent rounded px-1.5 py-0.5"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              refresh
            </span>
            <span>Actualizar</span>
          </button>
        )}
      </div>

      {/* Estado de carga sutil (skeleton) */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 h-auto min-w-0">
          {PLACEHOLDER_KPIS.map((slot) => (
            <div
              key={slot.id}
              className="bg-portal-surface border border-portal-border rounded-2xl p-4 sm:p-5 h-auto min-w-0 flex flex-col gap-3 animate-pulse"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="h-3 w-20 rounded bg-portal-inner" />
                <span className="h-5 w-5 rounded bg-portal-inner" />
              </div>
              <div className="h-6 w-24 rounded bg-portal-inner" />
              <div className="h-3 w-28 rounded bg-portal-inner" />
            </div>
          ))}
        </div>
      ) : !isHydrated ? (
        /* Respaldo limpio: servidor en pausa, error temporal, sin vincular o sin perfil */
        <div className="flex flex-col gap-3.5 h-auto min-w-0">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 h-auto min-w-0">
            {PLACEHOLDER_KPIS.map((slot) => (
              <article
                key={slot.id}
                className="bg-portal-surface border border-portal-border rounded-2xl p-4 sm:p-5 h-auto min-w-0 flex flex-col gap-3"
              >
                <header className="flex items-center justify-between gap-2">
                  <span className="text-xs text-portal-muted truncate">{slot.label}</span>
                  <span
                    className="material-symbols-outlined text-[19px] text-portal-accent shrink-0"
                    aria-hidden="true"
                  >
                    {slot.icon}
                  </span>
                </header>
                <div>
                  <p className="font-display text-xl font-bold text-portal-text tabular-nums">
                    {slot.value}
                  </p>
                  <p className="text-[11px] text-portal-muted mt-0.5 truncate">{slot.caption}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="bg-portal-surface border border-portal-border rounded-2xl p-4 sm:p-5 h-auto min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span
                className="material-symbols-outlined text-[20px] text-portal-muted shrink-0 mt-0.5"
                aria-hidden="true"
              >
                {isOffline ? 'cloud_off' : data && !data.vinculado ? 'link_off' : 'info'}
              </span>
              <p className="text-xs sm:text-sm text-portal-muted leading-relaxed">
                {isOffline
                  ? 'El servidor de Meowl se encuentra en pausa nocturna o mantenimiento. Tus estadísticas en vivo aparecerán aquí en cuanto vuelva a estar activo.'
                  : errorMsg
                    ? errorMsg
                    : data && !data.vinculado
                      ? 'Vincula tu cuenta de WhatsApp arriba para ver tus Meowl Coins, nivel, mochila, activos y nación en tiempo real.'
                      : 'Tu WhatsApp ya está vinculado, pero aún no registras actividad RPG en Meowl. Envía /perfil o /daily en el bot para comenzar.'}
              </p>
            </div>

            {(isOffline || errorMsg) && onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="self-start sm:self-center shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-portal-inner border border-portal-inner-border hover:border-portal-accent hover:text-portal-accent text-portal-text text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  refresh
                </span>
                <span>Reintentar</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Hidratado con datos reales de GET /api/meowl/perfil */
        <div className="flex flex-col gap-4 h-auto min-w-0 fade-in">
          {/* Píldoras de estado rápido (solo las que apliquen) */}
          {quickPills.length > 0 && (
            <div
              aria-label="Estados activos"
              className="flex flex-wrap items-center gap-2 min-w-0"
            >
              {quickPills.map((pill) => (
                <span
                  key={pill.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-portal-mono text-[11px] leading-none ${pill.cls}`}
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    {pill.icon}
                  </span>
                  <span>{pill.label}</span>
                </span>
              ))}
            </div>
          )}

          {/* 4 Tarjetas KPI principales (2x2 en móvil / 4 cols en PC) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-stretch h-auto min-w-0">
            {/* KPI 1: Meowl Coins */}
            <article className="bg-portal-surface border border-portal-border rounded-2xl p-4 sm:p-5 h-auto min-w-0 flex flex-col gap-3">
              <header className="flex items-center justify-between gap-2">
                <span className="text-xs text-portal-muted truncate">Meowl Coins</span>
                <span
                  className="material-symbols-outlined text-[19px] text-portal-accent shrink-0"
                  aria-hidden="true"
                >
                  monetization_on
                </span>
              </header>
              <div className="min-w-0">
                <p className="font-display text-lg sm:text-xl font-bold text-portal-text tabular-nums truncate">
                  {formatNumber(data.finanzas.patrimonioNeto)}
                </p>
                <p className="font-portal-mono text-[11px] text-portal-muted mt-0.5 truncate tabular-nums">
                  En mano: {formatNumber(data.finanzas.efectivo)}
                </p>
              </div>
            </article>

            {/* KPI 2: Grado (nivel principal) + barra de EXP */}
            <article className="bg-portal-surface border border-portal-border rounded-2xl p-4 sm:p-5 h-auto min-w-0 flex flex-col gap-3">
              <header className="flex items-center justify-between gap-2">
                <span className="text-xs text-portal-muted truncate">Grado</span>
                <span
                  className="material-symbols-outlined text-[19px] text-portal-accent shrink-0"
                  aria-hidden="true"
                >
                  military_tech
                </span>
              </header>
              <div className="flex flex-col gap-1.5 min-w-0">
                <p className="font-display text-lg sm:text-xl font-bold text-portal-text tabular-nums truncate">
                  Grado {formatNumber(data.progreso.nivel)}
                </p>
                {data.progreso.gradoSubtitulo && (
                  <p className="text-[11px] text-portal-muted truncate">
                    {data.progreso.gradoSubtitulo}
                  </p>
                )}
                {data.progreso.expSiguiente > 0 ? (
                  <div className="flex flex-col gap-1 pt-0.5">
                    <div
                      className="w-full h-1.5 rounded-full bg-portal-inner overflow-hidden"
                      role="progressbar"
                      aria-valuenow={data.progreso.expPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Progreso de experiencia"
                    >
                      <div
                        className="h-full bg-portal-accent rounded-full transition-all duration-300"
                        style={{ width: `${data.progreso.expPct}%` }}
                      />
                    </div>
                    <span className="font-portal-mono text-[10px] text-portal-muted tabular-nums truncate">
                      {formatNumber(data.progreso.exp)} / {formatNumber(data.progreso.expSiguiente)} EXP
                    </span>
                  </div>
                ) : (
                  !data.progreso.gradoSubtitulo && (
                    <p className="text-[11px] text-portal-muted truncate">Experiencia activa</p>
                  )
                )}
              </div>
            </article>

            {/* KPI 3: Inventario */}
            <article className="bg-portal-surface border border-portal-border rounded-2xl p-4 sm:p-5 h-auto min-w-0 flex flex-col gap-3">
              <header className="flex items-center justify-between gap-2">
                <span className="text-xs text-portal-muted truncate">Inventario</span>
                <span
                  className="material-symbols-outlined text-[19px] text-portal-accent shrink-0"
                  aria-hidden="true"
                >
                  backpack
                </span>
              </header>
              <div className="min-w-0">
                <p className="font-display text-lg sm:text-xl font-bold text-portal-text tabular-nums truncate">
                  {formatNumber(data.inventario.totalUnidades)} ítems
                </p>
                <p className="text-[11px] text-portal-muted mt-0.5 truncate tabular-nums">
                  {formatNumber(data.inventario.totalTipos)}{' '}
                  {data.inventario.totalTipos === 1 ? 'tipo distinto' : 'tipos distintos'}
                </p>
              </div>
            </article>

            {/* KPI 4: Mascota */}
            <article className="bg-portal-surface border border-portal-border rounded-2xl p-4 sm:p-5 h-auto min-w-0 flex flex-col gap-3">
              <header className="flex items-center justify-between gap-2">
                <span className="text-xs text-portal-muted truncate">Mascota</span>
                <span
                  className="material-symbols-outlined text-[19px] text-portal-accent shrink-0"
                  aria-hidden="true"
                >
                  pets
                </span>
              </header>
              {data.mascota ? (
                <div className="flex flex-col gap-1.5 min-w-0">
                  <p className="font-display text-base sm:text-lg font-bold text-portal-text truncate">
                    {data.mascota.nombre}
                  </p>
                  <p className="text-[11px] text-portal-muted truncate">
                    {[
                      data.mascota.tipo && data.mascota.tipo !== data.mascota.nombre
                        ? data.mascota.tipo
                        : null,
                      data.mascota.nivel !== null ? `Nv. ${formatNumber(data.mascota.nivel)}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Compañero activo'}
                  </p>
                  <div className="flex flex-col gap-1 pt-0.5">
                    <div
                      className="w-full h-1.5 rounded-full bg-portal-inner overflow-hidden"
                      role="progressbar"
                      aria-valuenow={data.mascota.hambre}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Hambre de la mascota"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${hambreBarColor}`}
                        style={{ width: `${data.mascota.hambre}%` }}
                      />
                    </div>
                    <span className="font-portal-mono text-[10px] text-portal-muted tabular-nums">
                      Hambre {data.mascota.hambre}%
                    </span>
                  </div>
                </div>
              ) : (
                <div className="min-w-0">
                  <p className="font-display text-lg sm:text-xl font-bold text-portal-text">
                    Sin mascota
                  </p>
                  <p className="text-[11px] text-portal-muted mt-0.5 truncate">
                    Usa /incubar en Meowl
                  </p>
                </div>
              )}
            </article>
          </div>

          {/* Panel detallado con 4 mini-pestañas compactas */}
          <div className="bg-portal-surface border border-portal-border rounded-2xl p-4 sm:p-5 h-auto min-w-0 flex flex-col gap-4">
            {/* Barra de mini-pestañas */}
            <div
              role="tablist"
              aria-label="Detalle del perfil de Meowl"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1 rounded-xl bg-portal-inner border border-portal-inner-border"
            >
              {DETAIL_TABS.map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={isSelected}
                    aria-controls={`panel-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`shrink-0 flex-1 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
                      isSelected
                        ? 'bg-portal-accent text-portal-on-accent font-bold'
                        : 'text-portal-muted hover:text-portal-text hover:bg-portal-surface/70'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {tab.icon}
                    </span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Panel 1: Finanzas */}
            {activeTab === 'finanzas' && (
              <div
                id="panel-finanzas"
                role="tabpanel"
                aria-labelledby="tab-finanzas"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 h-auto min-w-0"
              >
                <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3.5 h-auto min-w-0 flex flex-col gap-1">
                  <span className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted">
                    Efectivo en mano
                  </span>
                  <span className="font-display text-lg font-bold text-portal-text tabular-nums">
                    {formatNumber(data.finanzas.efectivo)}
                  </span>
                </div>

                <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3.5 h-auto min-w-0 flex flex-col gap-1">
                  <span className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted">
                    Bóveda bancaria
                  </span>
                  <span className="font-display text-lg font-bold text-portal-text tabular-nums">
                    {formatNumber(data.finanzas.banco)}
                  </span>
                </div>

                <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3.5 h-auto min-w-0 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted">
                      Inversión activa
                    </span>
                    {data.finanzas.inversionLista && (
                      <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-portal-success-bg border border-portal-success-border text-portal-success shrink-0">
                        Lista para retirar
                      </span>
                    )}
                  </div>
                  <span className="font-display text-lg font-bold text-portal-text tabular-nums">
                    {data.finanzas.inversionMonto > 0
                      ? formatNumber(data.finanzas.inversionMonto)
                      : 'Sin inversión'}
                  </span>
                </div>

                <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3.5 h-auto min-w-0 flex flex-col gap-1">
                  <span className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted">
                    Préstamo / Deuda
                  </span>
                  <span
                    className={`font-display text-lg font-bold tabular-nums ${
                      data.finanzas.deuda > 0 ? 'text-portal-danger' : 'text-portal-text'
                    }`}
                  >
                    {data.finanzas.deuda > 0 ? formatNumber(data.finanzas.deuda) : 'Sin deuda'}
                  </span>
                </div>

                <div className="bg-portal-inner border border-portal-accent/30 rounded-xl p-3.5 h-auto min-w-0 flex flex-col gap-1 sm:col-span-2 lg:col-span-2">
                  <span className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-accent">
                    Patrimonio neto
                  </span>
                  <span className="font-display text-lg font-bold text-portal-accent tabular-nums">
                    {formatNumber(data.finanzas.patrimonioNeto)} Meowl Coins
                  </span>
                </div>
              </div>
            )}

            {/* Panel 2: Mochila */}
            {activeTab === 'mochila' && (
              <div
                id="panel-mochila"
                role="tabpanel"
                aria-labelledby="tab-mochila"
                className="flex flex-col gap-3 h-auto min-w-0"
              >
                {data.inventario.items.length === 0 ? (
                  <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-6 text-center flex flex-col items-center gap-2">
                    <span
                      className="material-symbols-outlined text-[28px] text-portal-muted"
                      aria-hidden="true"
                    >
                      inventory_2
                    </span>
                    <p className="text-sm font-medium text-portal-text">Tu mochila está vacía</p>
                    <p className="text-xs text-portal-muted">
                      Compra artículos en /tienda o prueba tu suerte en el bot para verlos aquí.
                    </p>
                  </div>
                ) : (
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 h-auto min-w-0">
                    {data.inventario.items.map((item) => (
                      <li
                        key={item.key}
                        className="bg-portal-inner border border-portal-inner-border rounded-xl px-3.5 py-3 h-auto min-w-0 flex flex-col gap-2"
                      >
                        <div className="flex items-start justify-between gap-2 min-w-0">
                          <span className="text-sm font-medium text-portal-text break-words min-w-0">
                            {item.nombre}
                          </span>
                          <span className="font-portal-mono text-xs font-bold text-portal-accent bg-portal-surface border border-portal-border px-2 py-0.5 rounded shrink-0 tabular-nums">
                            x{formatNumber(item.cantidad)}
                          </span>
                        </div>

                        {(item.origen || item.tipo || item.buff) && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.origen === 'vip' && (
                              <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300">
                                VIP
                              </span>
                            )}
                            {item.origen === 'gacha' && (
                              <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-fuchsia-500/15 border border-fuchsia-400/35 text-fuchsia-300">
                                GACHA
                              </span>
                            )}
                            {item.origen && item.origen !== 'vip' && item.origen !== 'gacha' && (
                              <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-portal-surface border border-portal-border text-portal-muted">
                                {item.origen}
                              </span>
                            )}
                            {item.tipo && (
                              <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded bg-portal-surface border border-portal-border text-portal-muted">
                                {item.tipo}
                              </span>
                            )}
                            {item.buff && (
                              <span className="font-portal-mono text-[10px] px-2 py-0.5 rounded bg-portal-success-bg border border-portal-success-border text-portal-success">
                                {item.buff}
                              </span>
                            )}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Panel 3: Activos */}
            {activeTab === 'activos' && (
              <div
                id="panel-activos"
                role="tabpanel"
                aria-labelledby="tab-activos"
                className="flex flex-col gap-4 h-auto min-w-0"
              >
                {/* Bienes raíces */}
                <div className="flex flex-col gap-2 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-portal-text">
                      <span
                        className="material-symbols-outlined text-[16px] text-portal-accent"
                        aria-hidden="true"
                      >
                        home_work
                      </span>
                      Bienes raíces
                    </span>
                    <span className="font-portal-mono text-[11px] text-portal-muted tabular-nums">
                      {data.activos.bienesRaices.length}
                    </span>
                  </div>

                  {data.activos.bienesRaices.length === 0 ? (
                    <p className="text-xs text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl px-3.5 py-2.5">
                      Sin bienes raíces registrados.
                    </p>
                  ) : (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 h-auto min-w-0">
                      {data.activos.bienesRaices.map((casa) => (
                        <li
                          key={casa.key}
                          className="bg-portal-inner border border-portal-inner-border rounded-xl px-3.5 py-2.5 h-auto min-w-0 flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2 min-w-0">
                            <span className="text-sm font-medium text-portal-text truncate">
                              {casa.tipo}
                            </span>
                            <span className="font-portal-mono text-[11px] text-portal-accent shrink-0 tabular-nums">
                              +{formatNumber(casa.rentaBase)} renta
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-portal-muted">
                            <span className="truncate">{casa.pais}</span>
                            {casa.enRenta && (
                              <span className="font-portal-mono text-[10px] text-portal-success shrink-0">
                                En renta
                              </span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Vehículos */}
                <div className="flex flex-col gap-2 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-portal-text">
                      <span
                        className="material-symbols-outlined text-[16px] text-portal-accent"
                        aria-hidden="true"
                      >
                        directions_car
                      </span>
                      Vehículos
                    </span>
                    <span className="font-portal-mono text-[11px] text-portal-muted tabular-nums">
                      {data.activos.vehiculos.length}
                    </span>
                  </div>

                  {data.activos.vehiculos.length === 0 ? (
                    <p className="text-xs text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl px-3.5 py-2.5">
                      Sin vehículos en tu cochera.
                    </p>
                  ) : (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 h-auto min-w-0">
                      {data.activos.vehiculos.map((auto) => (
                        <li
                          key={auto.key}
                          className="bg-portal-inner border border-portal-inner-border rounded-xl px-3.5 py-2.5 h-auto min-w-0 flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2 min-w-0">
                            <span className="text-sm font-medium text-portal-text truncate">
                              {auto.nombre}
                            </span>
                            <span className="font-portal-mono text-[11px] text-portal-accent shrink-0 tabular-nums">
                              {formatNumber(auto.evasion)}% evasión
                            </span>
                          </div>
                          <span className="font-portal-mono text-[11px] text-portal-muted">
                            {auto.indestructible
                              ? 'Indestructible'
                              : auto.durabilidad !== null
                                ? `Durabilidad ${formatNumber(auto.durabilidad)}%`
                                : 'Durabilidad estándar'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Empresas privadas */}
                <div className="flex flex-col gap-2 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-portal-text">
                      <span
                        className="material-symbols-outlined text-[16px] text-portal-accent"
                        aria-hidden="true"
                      >
                        business
                      </span>
                      Empresas privadas
                    </span>
                    <span className="font-portal-mono text-[11px] text-portal-muted tabular-nums">
                      {data.activos.empresas.length}
                    </span>
                  </div>

                  {data.activos.empresas.length === 0 ? (
                    <p className="text-xs text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl px-3.5 py-2.5">
                      Sin empresas privadas registradas.
                    </p>
                  ) : (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 h-auto min-w-0">
                      {data.activos.empresas.map((emp) => (
                        <li
                          key={emp.key}
                          className="bg-portal-inner border border-portal-inner-border rounded-xl px-3.5 py-2.5 h-auto min-w-0 flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2 min-w-0">
                            <span className="text-sm font-medium text-portal-text truncate">
                              {emp.nombre}
                            </span>
                            <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-portal-surface border border-portal-border text-portal-accent shrink-0">
                              {emp.estado}
                            </span>
                          </div>
                          <span className="text-[11px] text-portal-muted truncate">
                            {emp.edificio} · {emp.pais}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* Panel 4: Nación & RPG */}
            {activeTab === 'nacion' && (
              <div
                id="panel-nacion"
                role="tabpanel"
                aria-labelledby="tab-nacion"
                className="grid grid-cols-1 md:grid-cols-2 gap-3.5 h-auto min-w-0"
              >
                {/* Bloque Nación y Gobierno */}
                <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-4 h-auto min-w-0 flex flex-col gap-3">
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-portal-accent">
                    Nación y política
                  </h3>

                  <dl className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="min-w-0">
                      <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                        País actual
                      </dt>
                      <dd className="text-portal-text font-medium mt-0.5 truncate">
                        {data.nacion.paisActual}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                        Rol político
                      </dt>
                      <dd className="text-portal-text font-medium mt-0.5 truncate">
                        {data.nacion.rolPolitico}
                      </dd>
                    </div>
                    <div className="col-span-2 min-w-0">
                      <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                        Puesto de gobierno
                      </dt>
                      <dd className="text-portal-text font-medium mt-0.5 truncate">
                        {data.nacion.puestoGobierno}
                      </dd>
                    </div>
                  </dl>

                  {data.nacion.infoPais && (
                    <div className="pt-2.5 border-t border-portal-border grid grid-cols-2 gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-portal-mono text-[10px] uppercase text-portal-muted block">
                          Gobierno
                        </span>
                        <span className="text-portal-text truncate block">
                          {data.nacion.infoPais.tipoGobierno}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="font-portal-mono text-[10px] uppercase text-portal-muted block">
                          Nivel país
                        </span>
                        <span className="font-portal-mono text-portal-text tabular-nums block">
                          {data.nacion.infoPais.nivel !== null &&
                          data.nacion.infoPais.nivel !== undefined
                            ? `Nv. ${formatNumber(data.nacion.infoPais.nivel)}`
                            : '—'}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="font-portal-mono text-[10px] uppercase text-portal-muted block">
                          Impuestos
                        </span>
                        <span className="font-portal-mono text-portal-text tabular-nums block">
                          {data.nacion.infoPais.impuestosPorcentaje !== null &&
                          data.nacion.infoPais.impuestosPorcentaje !== undefined
                            ? `${formatDecimal(data.nacion.infoPais.impuestosPorcentaje)}%`
                            : '—'}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="font-portal-mono text-[10px] uppercase text-portal-muted block">
                          Estabilidad
                        </span>
                        <span className="font-portal-mono text-portal-text tabular-nums block">
                          {data.nacion.infoPais.indiceEstabilidad !== null &&
                          data.nacion.infoPais.indiceEstabilidad !== undefined
                            ? Number.isFinite(Number(data.nacion.infoPais.indiceEstabilidad))
                              ? formatDecimal(Number(data.nacion.infoPais.indiceEstabilidad))
                              : String(data.nacion.infoPais.indiceEstabilidad)
                            : '—'}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="pt-2.5 border-t border-portal-border flex flex-col gap-1.5">
                    <span className="font-portal-mono text-[10px] uppercase text-portal-muted">
                      Visas aprobadas
                    </span>
                    {data.nacion.visas.length === 0 ? (
                      <span className="text-xs text-portal-muted">Sin visas aprobadas</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {data.nacion.visas.map((visa) => (
                          <span
                            key={visa}
                            className="font-portal-mono text-[11px] px-2 py-0.5 rounded bg-portal-surface border border-portal-border text-portal-text"
                          >
                            {visa}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bloque RPG, Habilidades, Gacha y Rachas */}
                <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-4 h-auto min-w-0 flex flex-col gap-3">
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-portal-accent">
                    RPG, gacha y rachas
                  </h3>

                  <dl className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="min-w-0">
                      <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                        Profesión
                      </dt>
                      <dd className="text-portal-text font-medium mt-0.5 truncate">
                        {data.progreso.profesion}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                        Pity de gacha
                      </dt>
                      <dd className="font-portal-mono text-portal-accent font-bold mt-0.5 tabular-nums truncate">
                        {data.progreso.pityText}
                      </dd>
                    </div>
                  </dl>

                  {/* Niveles de oficio (identidad.niveles_oficio) */}
                  <div className="pt-2.5 border-t border-portal-border flex flex-col gap-2">
                    <span className="font-portal-mono text-[10px] uppercase text-portal-muted">
                      Niveles de oficio
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-portal-surface border border-portal-border rounded-lg p-2 min-w-0">
                        <span className="flex items-center gap-1 font-portal-mono text-[10px] text-portal-muted">
                          <span
                            className="material-symbols-outlined text-[13px] text-portal-success shrink-0"
                            aria-hidden="true"
                          >
                            medical_services
                          </span>
                          <span className="truncate">Médico</span>
                        </span>
                        <span className="block font-portal-mono text-xs font-bold text-portal-text tabular-nums truncate mt-0.5">
                          Nv. {formatNumber(data.progreso.nivelesOficio.medico ?? 0)}
                        </span>
                      </div>

                      <div className="bg-portal-surface border border-portal-border rounded-lg p-2 min-w-0">
                        <span className="flex items-center gap-1 font-portal-mono text-[10px] text-portal-muted">
                          <span
                            className="material-symbols-outlined text-[13px] text-portal-danger shrink-0"
                            aria-hidden="true"
                          >
                            gps_fixed
                          </span>
                          <span className="truncate">Sicario</span>
                        </span>
                        <span className="block font-portal-mono text-xs font-bold text-portal-text tabular-nums truncate mt-0.5">
                          Nv. {formatNumber(data.progreso.nivelesOficio.sicario ?? 0)}
                        </span>
                      </div>

                      <div className="bg-portal-surface border border-portal-border rounded-lg p-2 min-w-0">
                        <span className="flex items-center gap-1 font-portal-mono text-[10px] text-portal-muted">
                          <span
                            className="material-symbols-outlined text-[13px] text-portal-accent shrink-0"
                            aria-hidden="true"
                          >
                            visibility
                          </span>
                          <span className="truncate">Espía</span>
                        </span>
                        <span className="block font-portal-mono text-xs font-bold text-portal-text tabular-nums truncate mt-0.5">
                          Nv. {formatNumber(data.progreso.nivelesOficio.espia ?? 0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-portal-border flex flex-col gap-1.5">
                    <span className="font-portal-mono text-[10px] uppercase text-portal-muted">
                      Habilidades aprendidas
                    </span>
                    {data.progreso.habilidades.length === 0 ? (
                      <span className="text-xs text-portal-muted">Sin habilidades aprendidas</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {data.progreso.habilidades.map((hab) => (
                          <span
                            key={hab}
                            className="font-portal-mono text-[11px] px-2 py-0.5 rounded bg-portal-surface border border-portal-border text-portal-accent"
                          >
                            {hab}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-portal-border flex flex-col gap-2">
                    <span className="font-portal-mono text-[10px] uppercase text-portal-muted">
                      Progreso de rachas
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-portal-surface border border-portal-border rounded-lg p-2 min-w-0">
                        <span className="block font-portal-mono text-[10px] text-portal-muted">
                          Daily
                        </span>
                        <span className="block font-portal-mono text-xs font-bold text-portal-text tabular-nums truncate mt-0.5">
                          {formatNumber(data.progreso.dailyConsecutiva)}d
                        </span>
                      </div>
                      <div className="bg-portal-surface border border-portal-border rounded-lg p-2 min-w-0">
                        <span className="block font-portal-mono text-[10px] text-portal-muted">
                          Semanal
                        </span>
                        <span className="block font-portal-mono text-xs font-bold text-portal-text truncate mt-0.5">
                          {data.progreso.rachaSemanal}
                        </span>
                      </div>
                      <div className="bg-portal-surface border border-portal-border rounded-lg p-2 min-w-0">
                        <span className="block font-portal-mono text-[10px] text-portal-muted">
                          Mensual
                        </span>
                        <span className="block font-portal-mono text-xs font-bold text-portal-text truncate mt-0.5">
                          {data.progreso.rachaMensual}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bloque Tesorería y Recursos de tu Nación (solo cuando perfil.nacion.mi_pais existe) */}
                {data.nacion.miPais && (
                  <div className="md:col-span-2 bg-portal-inner border border-amber-400/30 rounded-xl p-4 h-auto min-w-0 flex flex-col gap-4">
                    <header className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-portal-border">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="material-symbols-outlined text-[18px] text-amber-300 shrink-0"
                          aria-hidden="true"
                        >
                          account_balance
                        </span>
                        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-amber-300 truncate">
                          Tesorería y Recursos de tu Nación
                        </h3>
                      </div>
                      <span className="font-portal-mono text-[11px] px-2.5 py-0.5 rounded-full bg-portal-surface border border-portal-border text-portal-text truncate">
                        {data.nacion.miPais.nombre}
                      </span>
                    </header>

                    {/* Resumen superior: Arca Pública, Oro de Reserva y Energía (si viene en el JSON) */}
                    <dl
                      className={`grid gap-2.5 text-xs h-auto min-w-0 ${
                        data.nacion.miPais.energiaText !== null
                          ? 'grid-cols-1 sm:grid-cols-3'
                          : 'grid-cols-1 sm:grid-cols-2'
                      }`}
                    >
                      <div className="bg-portal-surface border border-portal-border rounded-xl p-3 h-auto min-w-0 flex flex-col gap-0.5">
                        <dt className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted">
                          Arca Pública
                        </dt>
                        <dd className="font-display text-base font-bold text-portal-accent tabular-nums break-words">
                          {formatNumber(data.nacion.miPais.arcaPublica ?? 0)} coins
                        </dd>
                      </div>

                      <div className="bg-portal-surface border border-portal-border rounded-xl p-3 h-auto min-w-0 flex flex-col gap-0.5">
                        <dt className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted">
                          Oro de Reserva
                        </dt>
                        <dd className="font-display text-base font-bold text-amber-300 tabular-nums break-words">
                          {formatNumber(data.nacion.miPais.oroReserva ?? 0)}
                        </dd>
                      </div>

                      {data.nacion.miPais.energiaText !== null && (
                        <div className="bg-portal-surface border border-portal-border rounded-xl p-3 h-auto min-w-0 flex flex-col gap-0.5">
                          <dt className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted">
                            Energía
                          </dt>
                          <dd className="font-portal-mono text-sm font-bold text-portal-success tabular-nums break-words">
                            {data.nacion.miPais.energiaText}
                          </dd>
                        </div>
                      )}
                    </dl>

                    {/* Grid compacto de recursos nacionales */}
                    <div className="flex flex-col gap-2 min-w-0">
                      <span className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted">
                        Recursos nacionales
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 h-auto min-w-0">
                        {data.nacion.miPais.recursos.map((rec) => (
                          <div
                            key={rec.key}
                            className="bg-portal-surface border border-portal-border rounded-lg p-2.5 h-auto min-w-0 flex flex-col gap-1"
                          >
                            <span className="flex items-center gap-1 font-portal-mono text-[10px] text-portal-muted min-w-0">
                              <span
                                className="material-symbols-outlined text-[13px] text-portal-accent shrink-0"
                                aria-hidden="true"
                              >
                                {rec.icon}
                              </span>
                              <span className="truncate">{rec.label}</span>
                            </span>
                            <span className="font-portal-mono text-xs font-bold text-portal-text tabular-nums truncate">
                              {formatNumber(rec.cantidad ?? 0)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Lista compacta de edificios construidos */}
                    <div className="pt-2.5 border-t border-portal-border flex flex-col gap-2 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted">
                          Edificios construidos
                        </span>
                        <span className="font-portal-mono text-[11px] text-portal-muted tabular-nums">
                          {formatNumber(data.nacion.miPais.edificios.length)}
                        </span>
                      </div>

                      {data.nacion.miPais.edificios.length === 0 ? (
                        <p className="text-xs text-portal-muted bg-portal-surface border border-portal-border rounded-lg px-3 py-2">
                          Aún no hay edificios construidos en tu nación.
                        </p>
                      ) : (
                        <ul className="flex flex-wrap gap-1.5 min-w-0">
                          {data.nacion.miPais.edificios.map((ed) => (
                            <li
                              key={ed.key}
                              className="inline-flex items-center gap-1.5 font-portal-mono text-[11px] px-2.5 py-1 rounded-lg bg-portal-surface border border-portal-border text-portal-text"
                            >
                              {ed.id !== null && ed.id !== undefined && ed.id !== '' && (
                                <span className="text-portal-accent font-bold">#{ed.id}</span>
                              )}
                              <span>{ed.nombre}</span>
                              {ed.cantidad !== null && ed.cantidad > 1 && (
                                <span className="text-portal-accent">x{formatNumber(ed.cantidad)}</span>
                              )}
                              {ed.nivel !== null && (
                                <span className="text-portal-muted">Nv.{formatNumber(ed.nivel)}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default MeowlPerfilDashboard;
