const THEME_STORAGE_KEY = 'meowl2d_theme_pref';
const SEASON_STORAGE_KEY = 'meowl2d_season_pref';

export const readStoredThemePref = () => {
  try {
    const val = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (
      val === 'auto' ||
      val === 'morning' ||
      val === 'day' ||
      val === 'sunset' ||
      val === 'night'
    ) {
      return val;
    }
  } catch {
    // Modo privado de Safari u storage restringido
  }
  return 'auto';
};

export const writeStoredThemePref = (pref) => {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch {
    // Ignorar silenciosamente
  }
};

export const readStoredSeasonPref = () => {
  try {
    const val = window.localStorage.getItem(SEASON_STORAGE_KEY);
    if (val === 'auto' || val === 'christmas' || val === 'none') return val;
  } catch {
    // Modo privado de Safari u storage restringido
  }
  return 'auto';
};

export const writeStoredSeasonPref = (pref) => {
  try {
    window.localStorage.setItem(SEASON_STORAGE_KEY, pref);
  } catch {
    // Ignorar silenciosamente
  }
};

export const extractPlayerSummary = (perfilRaw, user) => {
  const fallbackAlias =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'Visitante';

  if (!perfilRaw || typeof perfilRaw !== 'object') {
    return {
      vinculado: false,
      alias: 'Visitante',
      nivel: 1,
      rango: '',
      esPresidente: false,
      coins: null,
      efectivo: null,
      mascota: null,
      inventoryItems: [],
    };
  }

  const vinculado = Boolean(perfilRaw.vinculado);
  const tienePerfil =
    perfilRaw.tiene_perfil !== undefined ? Boolean(perfilRaw.tiene_perfil) : vinculado;

  if (!vinculado || !tienePerfil) {
    return {
      vinculado: false,
      alias: fallbackAlias,
      nivel: 1,
      rango: '',
      esPresidente: false,
      coins: null,
      efectivo: null,
      mascota: null,
      inventoryItems: [],
    };
  }

  const root =
    perfilRaw.perfil && typeof perfilRaw.perfil === 'object' && !Array.isArray(perfilRaw.perfil)
      ? { ...perfilRaw, ...perfilRaw.perfil }
      : perfilRaw;

  const identidad = root.identidad || {};
  const finanzas = root.finanzas || root.economia || {};
  const nacion = root.nacion || {};
  const rawMascota = root.mascota;
  const hasMascota = Boolean(
    rawMascota &&
      typeof rawMascota === 'object' &&
      rawMascota.tiene !== false &&
      rawMascota.activa !== false &&
      (rawMascota.nombre || rawMascota.tipo || rawMascota.especie)
  );

  const efectivo = Number(finanzas.efectivo ?? finanzas.en_mano ?? finanzas.monedas ?? 0) || 0;
  const banco = Number(finanzas.banco ?? finanzas.boveda ?? 0) || 0;
  const coins = Number.isFinite(Number(finanzas.patrimonio_neto))
    ? Number(finanzas.patrimonio_neto)
    : Number.isFinite(Number(finanzas.total_coins))
      ? Number(finanzas.total_coins)
      : efectivo + banco;

  const inventarioRaw = root.inventario || {};
  const rawItems = Array.isArray(inventarioRaw.items)
    ? inventarioRaw.items
    : Array.isArray(root.items)
      ? root.items
      : [];
  const inventoryItems = rawItems
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => ({
      key: `${item.id ?? item.nombre ?? 'item'}-${idx}`,
      nombre: String(item.nombre ?? item.item ?? item.id ?? 'Objeto'),
      cantidad: Number(item.cantidad ?? item.qty ?? 1) || 1,
      origen: String(item.origen ?? '').toLowerCase(),
      tipo: String(item.tipo ?? ''),
    }));

  return {
    vinculado: true,
    alias: String(identidad.alias ?? identidad.nombre ?? root.alias ?? fallbackAlias).trim(),
    nivel: Number(identidad.nivel ?? root.nivel ?? 1) || 1,
    rango: String(identidad.rango ?? root.rango ?? '').trim(),
    esPresidente: Boolean(nacion.es_presidente ?? root.es_presidente),
    coins,
    efectivo,
    mascota: hasMascota ? rawMascota : null,
    inventoryItems,
  };
};

export const normalizeJuegoEstado = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const root = raw.estado && typeof raw.estado === 'object' ? { ...raw, ...raw.estado } : raw;

  const rankingRaw = Array.isArray(root.ranking)
    ? root.ranking
    : Array.isArray(root.top_10)
      ? root.top_10
      : Array.isArray(root.leaderboard)
        ? root.leaderboard
        : [];

  return {
    topeDiario: Number(root.tope_diario_coins ?? root.tope_diario ?? 0) || 0,
    ganadoHoy: Number(root.ganado_hoy ?? 0) || 0,
    restanteHoy:
      root.restante_hoy !== undefined && root.restante_hoy !== null
        ? Number(root.restante_hoy) || 0
        : Math.max(
            0,
            (Number(root.tope_diario_coins ?? 0) || 0) - (Number(root.ganado_hoy ?? 0) || 0)
          ),
    mejorPuntaje: Number(root.mejor_puntaje ?? root.record_personal ?? 0) || 0,
    ranking: rankingRaw.slice(0, 10),
  };
};
