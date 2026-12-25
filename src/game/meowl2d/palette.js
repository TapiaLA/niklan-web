export const TILE_SIZE = 32;
export const SPRITE_SCALE = 2; // Tiles 16x16 escalados 2x nítidos => 32x32 px

const SHARED_CHARACTER_COLORS = {
  danger: '#EF4444',
  dangerDeep: '#7F1D1D',
  skin: '#F3D2B3',
  skinShadow: '#D4A582',
  hair: '#1E2430',
  hairShine: '#374151',
  pants: '#181C24',
  boots: '#101218',
};

// 1. Paleta Mañana (06:00–10:59): Amanecer fresco rosado-lavanda
export const MORNING_PALETTE = {
  theme: 'morning',
  label: 'Mañana Colonial',
  isBrightTheme: true,
  bg: '#242336',
  bgRgb: [36, 35, 54],

  // Cantera clara con tinte rosado-lavanda de amanecer
  cobbleBase: '#D9CDD8',
  cobbleVein: '#EBE1EC',
  cobbleGrout: '#A899AC',
  curbTop: '#E5DAE8',
  curbSide: '#93849B',
  curbHighlight: '#F5EEF7',

  // Pasto fresco con rocío matutino (verde-menta frío vs esmeralda soleado de Día)
  grassBase: '#4DB097',
  grassBlade: '#39947E',
  grassDeep: '#297262',
  flowerPrimary: '#FBCFE8',
  flowerSecondary: '#F59E0B',
  flowerCore: '#FEF3C7',

  // Muros terracota rosado suave + reflejo cálido de alba
  wallBase: '#C47B74',
  wallShadow: '#935254',
  wallHighlight: '#DE9992',
  wallArch: '#492531',
  palaceWindowFill: '#FDE2D2',
  palaceWindowCore: '#FFF5F0',
  palaceArchGlow: 'rgba(251, 207, 232, 0.28)',

  // Teja con sombra fresca lavanda
  roofBase: '#8E434F',
  roofHighlight: '#A95663',
  roofShadow: '#5E2936',

  // Faroles apagados en la mañana
  lampLit: false,
  lampGlow: '#CBD5E1',
  lampCore: '#F5F3FF',
  haloInner: 'rgba(253, 230, 138, 0)',
  haloMid: 'rgba(245, 158, 11, 0)',
  ironDark: '#2C2A3E',
  ironLight: '#54516E',

  // Árboles frescos con follaje verde-azulado de alba
  treeTrunkDark: '#5A3B36',
  treeTrunkLight: '#7A524B',
  treeLeafDark: '#1E5B50',
  treeLeafMid: '#2D7B6B',
  treeLeafLight: '#439E8A',
  treeLeafHighlight: '#67C2AE',
  treeLeafSpark: '#A7F3D0',

  // Acentos Niklan
  cyan: '#38BDF8',
  cyanDeep: '#0369A1',
  emerald: '#10B981',
  emeraldDeep: '#047857',

  // Agua matutina con reflejo rosado del cielo
  waterDark: '#1D4ED8',
  waterMid: '#60A5FA',
  waterShine: '#FBCFE8',
  waterSpark: '#FFF1F2',

  // Arena arcade (patio amanecer lavanda)
  arenaGrout: '#1E1D2E',
  arenaFloor: '#28263B',
  arenaFloorHighlight: '#35324E',
  arenaFloorAccent: '#F9A8D4',

  // Etiquetas flotantes (alto contraste)
  labelBgRgb: [22, 20, 34],
  labelBgOpacity: 0.88,
  labelLinkedText: '#67E8F9',
  labelGuestText: '#F8FAFC',
  promptBorder: '#F9A8D4',
  promptText: '#F8FAFC',

  // Temporada Navidad — Mañana (nieve fresca rosado-lavanda, luces muy tenues)
  christmas: {
    snowLight: '#F5F3FF',
    snowHighlight: '#FCE7F3',
    snowShadow: '#C4B5FD',
    wetSheen: 'rgba(249, 168, 212, 0.22)',
    lightsMode: 'dim', // 'off' | 'dim' | 'warm' | 'bright'
    pineDark: '#174B45',
    pineMid: '#246A61',
    pineLight: '#358E82',
    starColor: '#F59E0B',
    starCore: '#FEF3C7',
    flakeRgb: [245, 243, 255],
    flakeAlphaNear: 0.72,
    flakeAlphaFar: 0.42,
  },

  ...SHARED_CHARACTER_COLORS,
};

// 2. Paleta Día (11:00–16:59): Día Colonial Esmeralda
export const DAY_PALETTE = {
  theme: 'day',
  label: 'Día Colonial Esmeralda',
  isBrightTheme: true,
  bg: '#1B2A26',
  bgRgb: [27, 42, 38],

  cobbleBase: '#C8BBA6',
  cobbleVein: '#D9CEBC',
  cobbleGrout: '#9E907B',
  curbTop: '#DDD3C2',
  curbSide: '#8C7E69',
  curbHighlight: '#EDE5D7',

  grassBase: '#48A868',
  grassBlade: '#3B8E56',
  grassDeep: '#317A4A',
  flowerPrimary: '#F8FAFC',
  flowerSecondary: '#F59E0B',
  flowerCore: '#FEF08A',

  wallBase: '#B86B4B',
  wallShadow: '#8C4B33',
  wallHighlight: '#D18261',
  wallArch: '#4D281D',
  palaceWindowFill: '#BAE6FD',
  palaceWindowCore: '#E0F2FE',
  palaceArchGlow: 'rgba(24, 16, 12, 0.22)',

  roofBase: '#9E3E2E',
  roofHighlight: '#BA4D3B',
  roofShadow: '#6E281D',

  lampLit: false,
  lampGlow: '#94A3B8',
  lampCore: '#E2E8F0',
  haloInner: 'rgba(253, 230, 138, 0)',
  haloMid: 'rgba(245, 158, 11, 0)',
  ironDark: '#262C36',
  ironLight: '#475569',

  treeTrunkDark: '#5C3A21',
  treeTrunkLight: '#7C4F2D',
  treeLeafDark: '#1E5E38',
  treeLeafMid: '#2C7A4B',
  treeLeafLight: '#3FA364',
  treeLeafHighlight: '#5AC17E',
  treeLeafSpark: '#86EFAC',

  cyan: '#0EA5E9',
  cyanDeep: '#0369A1',
  emerald: '#10B981',
  emeraldDeep: '#047857',

  waterDark: '#0284C7',
  waterMid: '#0EA5E9',
  waterShine: '#38BDF8',
  waterSpark: '#E0F2FE',

  arenaGrout: '#1B2A26',
  arenaFloor: '#243832',
  arenaFloorHighlight: '#2E4740',
  arenaFloorAccent: '#38BDF8',

  labelBgRgb: [15, 23, 28],
  labelBgOpacity: 0.88,
  labelLinkedText: '#67E8F9',
  labelGuestText: '#F8FAFC',
  promptBorder: '#38BDF8',
  promptText: '#F8FAFC',

  // Temporada Navidad — Día (nieve blanca brillante, guirnaldas y focos diurnos sólidos sin halo)
  christmas: {
    snowLight: '#F8FAFC',
    snowHighlight: '#FFFFFF',
    snowShadow: '#BAE6FD',
    wetSheen: 'rgba(14, 165, 233, 0.18)',
    lightsMode: 'off',
    pineDark: '#165B33',
    pineMid: '#227C47',
    pineLight: '#34A261',
    starColor: '#EAB308',
    starCore: '#FEF08A',
    flakeRgb: [248, 250, 252],
    flakeAlphaNear: 0.84,
    flakeAlphaFar: 0.48,
  },

  ...SHARED_CHARACTER_COLORS,
};

// 3. Paleta Atardecer (17:00–19:29): Hora Dorada Colonial
export const SUNSET_PALETTE = {
  theme: 'sunset',
  label: 'Atardecer Colonial',
  isBrightTheme: false,
  bg: '#241822',
  bgRgb: [36, 24, 34],

  // Cantera cálida anaranjada
  cobbleBase: '#B68B73',
  cobbleVein: '#C99E86',
  cobbleGrout: '#825D4C',
  curbTop: '#C49980',
  curbSide: '#6E4C3E',
  curbHighlight: '#D9B199',

  // Pasto oliva dorado
  grassBase: '#3E6B48',
  grassBlade: '#528051',
  grassDeep: '#2C4F35',
  flowerPrimary: '#FDBA74',
  flowerSecondary: '#FB923C',
  flowerCore: '#FEF3C7',

  // Muros terracota profundo
  wallBase: '#8F4838',
  wallShadow: '#6A3226',
  wallHighlight: '#AE5C49',
  wallArch: '#381814',
  palaceWindowFill: '#FB923C',
  palaceWindowCore: '#FDE68A',
  palaceArchGlow: 'rgba(251, 146, 60, 0.3)',

  // Teja oscura atardecer
  roofBase: '#632822',
  roofHighlight: '#7D352D',
  roofShadow: '#421915',

  // Faroles encendidos con halo cálido anaranjado
  lampLit: true,
  lampGlow: '#FB923C',
  lampCore: '#FDE68A',
  haloInner: 'rgba(253, 230, 138, 0.36)',
  haloMid: 'rgba(251, 146, 60, 0.2)',
  ironDark: '#261D26',
  ironLight: '#473642',

  // Árboles en contraluz dorado
  treeTrunkDark: '#47281E',
  treeTrunkLight: '#633A2B',
  treeLeafDark: '#1E3A2A',
  treeLeafMid: '#2D5438',
  treeLeafLight: '#3F6E46',
  treeLeafHighlight: '#628A52',
  treeLeafSpark: '#A3A864',

  // Acentos Niklan
  cyan: '#67E8F9',
  cyanDeep: '#0E7490',
  emerald: '#10B981',
  emeraldDeep: '#065F46',

  // Agua reflejando atardecer
  waterDark: '#1E3A5F',
  waterMid: '#2B5675',
  waterShine: '#FDBA74',
  waterSpark: '#FDE68A',

  // Arena arcade (patio dorado-púrpura)
  arenaGrout: '#1E141D',
  arenaFloor: '#2B1D29',
  arenaFloorHighlight: '#3A2736',
  arenaFloorAccent: '#FB923C',

  // Etiquetas flotantes (alto contraste)
  labelBgRgb: [22, 14, 22],
  labelBgOpacity: 0.88,
  labelLinkedText: '#67E8F9',
  labelGuestText: '#FEF3C7',
  promptBorder: '#FDE68A',
  promptText: '#FEF3C7',

  // Temporada Navidad — Atardecer (nieve con reflejo cálido dorado, luces recién encendidas)
  christmas: {
    snowLight: '#FEF3C7',
    snowHighlight: '#FFFBEB',
    snowShadow: '#D6B4A8',
    wetSheen: 'rgba(251, 146, 60, 0.22)',
    lightsMode: 'warm',
    pineDark: '#1B3E2B',
    pineMid: '#2A593C',
    pineLight: '#3C754F',
    starColor: '#FB923C',
    starCore: '#FEF3C7',
    flakeRgb: [254, 243, 199],
    flakeAlphaNear: 0.78,
    flakeAlphaFar: 0.44,
  },

  ...SHARED_CHARACTER_COLORS,
};

// 4. Paleta Noche (19:30–05:59): Noche Colonial-Tech de Salvatierra
export const NIGHT_PALETTE = {
  theme: 'night',
  label: 'Noche Colonial-Tech',
  isBrightTheme: false,
  bg: '#0D0E10',
  bgRgb: [13, 14, 16],

  cobbleBase: '#1E2229',
  cobbleVein: '#272C36',
  cobbleGrout: '#14171D',
  curbTop: '#323846',
  curbSide: '#171A21',
  curbHighlight: '#3E4656',

  grassBase: '#1A3A32',
  grassBlade: '#224A3F',
  grassDeep: '#132B25',
  flowerPrimary: '#67E8F9',
  flowerSecondary: '#F59E0B',
  flowerCore: '#FDE68A',

  wallBase: '#5C3A31',
  wallShadow: '#452A23',
  wallHighlight: '#72493E',
  wallArch: '#2D1B17',
  palaceWindowFill: '#F59E0B',
  palaceWindowCore: '#FDE68A',
  palaceArchGlow: 'rgba(245, 158, 11, 0.25)',

  roofBase: '#3B201C',
  roofHighlight: '#522D27',
  roofShadow: '#261411',

  lampLit: true,
  lampGlow: '#F59E0B',
  lampCore: '#FDE68A',
  haloInner: 'rgba(253, 230, 138, 0.34)',
  haloMid: 'rgba(245, 158, 11, 0.16)',
  ironDark: '#1F242D',
  ironLight: '#3B4252',

  treeTrunkDark: '#3D261E',
  treeTrunkLight: '#54352A',
  treeLeafDark: '#0F2620',
  treeLeafMid: '#163830',
  treeLeafLight: '#1E4A3F',
  treeLeafHighlight: '#275E50',
  treeLeafSpark: '#367A68',

  cyan: '#67E8F9',
  cyanDeep: '#0E7490',
  emerald: '#10B981',
  emeraldDeep: '#065F46',

  waterDark: '#0F3B4C',
  waterMid: '#155E75',
  waterShine: '#67E8F9',
  waterSpark: '#A5F3FC',

  arenaGrout: '#101217',
  arenaFloor: '#161921',
  arenaFloorHighlight: '#1E2330',
  arenaFloorAccent: '#243440',

  labelBgRgb: [13, 14, 16],
  labelBgOpacity: 0.84,
  labelLinkedText: '#67E8F9',
  labelGuestText: '#D2D6E0',
  promptBorder: '#67E8F9',
  promptText: '#67E8F9',

  // Temporada Navidad — Noche (nieve lunar blanco-azulada tenue, luces y estrella con halos suaves)
  christmas: {
    snowLight: '#CBD5E1',
    snowHighlight: '#E2E8F0',
    snowShadow: '#64748B',
    wetSheen: 'rgba(103, 232, 249, 0.14)',
    lightsMode: 'bright',
    pineDark: '#0D2A22',
    pineMid: '#154235',
    pineLight: '#1E5A48',
    starColor: '#F59E0B',
    starCore: '#FDE68A',
    flakeRgb: [203, 213, 225],
    flakeAlphaNear: 0.72,
    flakeAlphaFar: 0.38,
  },

  ...SHARED_CHARACTER_COLORS,
};

export const PALETTE = NIGHT_PALETTE;

export const getThemePalette = (theme = 'night') => {
  if (theme === 'morning') return MORNING_PALETTE;
  if (theme === 'day') return DAY_PALETTE;
  if (theme === 'sunset') return SUNSET_PALETTE;
  return NIGHT_PALETTE;
};

/**
 * Resuelve automáticamente la fase del ciclo de 4 tiempos según America/Mexico_City:
 * - 06:00–10:59 => 'morning' (Mañana)
 * - 11:00–16:59 => 'day' (Día)
 * - 17:00–19:29 => 'sunset' (Atardecer)
 * - 19:30–05:59 => 'night' (Noche)
 */
export const resolveMexicoTimeTheme = (now = new Date()) => {
  let hour = now.getHours();
  let minute = now.getMinutes();

  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Mexico_City',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    });
    const parts = formatter.formatToParts(now);
    let parsedHour = null;
    let parsedMinute = null;

    for (let i = 0; i < parts.length; i++) {
      if (parts[i].type === 'hour') {
        parsedHour = parseInt(parts[i].value, 10);
      } else if (parts[i].type === 'minute') {
        parsedMinute = parseInt(parts[i].value, 10);
      }
    }

    if (Number.isFinite(parsedHour)) {
      hour = parsedHour === 24 ? 0 : parsedHour;
    }
    if (Number.isFinite(parsedMinute)) {
      minute = parsedMinute;
    }
  } catch {
    // Fallback seguro a hora local
  }

  const totalMinutes = hour * 60 + minute;
  if (totalMinutes >= 360 && totalMinutes <= 659) return 'morning'; // 06:00–10:59
  if (totalMinutes >= 660 && totalMinutes <= 1019) return 'day'; // 11:00–16:59
  if (totalMinutes >= 1020 && totalMinutes <= 1169) return 'sunset'; // 17:00–19:29
  return 'night'; // 19:30–05:59
};

/**
 * Determina el color dinámico de la capa/chamarra del personaje según rango/grado/presidencia.
 */
export const resolvePlayerCloakTheme = ({
  nivel = 1,
  rango = '',
  esPresidente = false,
  vinculado = false,
} = {}) => {
  const normRango = String(rango || '').toLowerCase();
  const numNivel = Number(nivel) || 1;

  if (
    esPresidente ||
    numNivel >= 8 ||
    /sacerdote|caos|supremo|emperador|maestro|leyenda|arca|soberano/.test(normRango)
  ) {
    return {
      tier: 'elite',
      primary: '#B91C1C',
      shadow: '#7F1D1D',
      trim: '#F59E0B',
      glow: '#FDE68A',
    };
  }

  if (
    vinculado &&
    (numNivel >= 3 ||
      /aprendiz|iniciado|adepto|agente|guardian|explorador|veterano/.test(normRango))
  ) {
    return {
      tier: 'mid',
      primary: '#0891B2',
      shadow: '#155E75',
      trim: '#67E8F9',
      glow: '#A5F3FC',
    };
  }

  return {
    tier: 'base',
    primary: '#64748B',
    shadow: '#334155',
    trim: '#94A3B8',
    glow: '#CBD5E1',
  };
};

/**
 * Resuelve la silueta pixel-art de la mascota según tipo o nombre en perfil.mascota.
 */
export const resolvePetSpecies = (mascota) => {
  if (!mascota || typeof mascota !== 'object') return null;
  const text = `${mascota.tipo || ''} ${mascota.especie || ''} ${mascota.nombre || ''}`.toLowerCase();

  if (/cuervo|crow|raven|ave|aguila|halcon|fenix|pajaro/.test(text)) {
    return 'crow';
  }
  if (/buho|búho|owl|meowl|lechuza|tec[oó]lote/.test(text)) {
    return 'owl';
  }
  return 'cat';
};

/**
 * Escapa barras invertidas y corchetes para evitar errores del parser
 * de texto estilizado en KAPLAY v3001 (Styled text error).
 */
export const escapeKaplayText = (str) =>
  String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]');
