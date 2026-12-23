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

// Paleta Noche: Noche Colonial-Tech de Salvatierra
export const NIGHT_PALETTE = {
  theme: 'night',
  label: 'Noche Colonial-Tech',
  bg: '#0D0E10',
  bgRgb: [13, 14, 16],

  // Adoquín / piedra de plaza
  cobbleBase: '#1E2229',
  cobbleVein: '#272C36',
  cobbleGrout: '#14171D',
  curbTop: '#323846',
  curbSide: '#171A21',
  curbHighlight: '#3E4656',

  // Pasto nocturno
  grassBase: '#1A3A32',
  grassBlade: '#224A3F',
  grassDeep: '#132B25',
  flowerPrimary: '#67E8F9',
  flowerSecondary: '#F59E0B',
  flowerCore: '#FDE68A',

  // Muros coloniales (terracota apagada)
  wallBase: '#5C3A31',
  wallShadow: '#452A23',
  wallHighlight: '#72493E',
  wallArch: '#2D1B17',
  palaceWindowFill: '#F59E0B',
  palaceWindowCore: '#FDE68A',
  palaceArchGlow: 'rgba(245, 158, 11, 0.25)',

  // Techos de teja oscura
  roofBase: '#3B201C',
  roofHighlight: '#522D27',
  roofShadow: '#261411',

  // Faroles / iluminación cálida
  lampLit: true,
  lampGlow: '#F59E0B',
  lampCore: '#FDE68A',
  ironDark: '#1F242D',
  ironLight: '#3B4252',

  // Árboles nocturnos
  treeTrunkDark: '#3D261E',
  treeTrunkLight: '#54352A',
  treeLeafDark: '#0F2620',
  treeLeafMid: '#163830',
  treeLeafLight: '#1E4A3F',
  treeLeafHighlight: '#275E50',
  treeLeafSpark: '#367A68',

  // Acentos tech Niklan
  cyan: '#67E8F9',
  cyanDeep: '#0E7490',
  emerald: '#10B981',
  emeraldDeep: '#065F46',

  // Agua fuente
  waterDark: '#0F3B4C',
  waterMid: '#155E75',
  waterShine: '#67E8F9',
  waterSpark: '#A5F3FC',

  // Arena arcade
  arenaGrout: '#101217',
  arenaFloor: '#161921',
  arenaFloorHighlight: '#1E2330',
  arenaFloorAccent: '#243440',

  // Etiquetas flotantes en escena (alto contraste)
  labelBgRgb: [13, 14, 16],
  labelBgOpacity: 0.82,
  labelLinkedText: '#67E8F9',
  labelGuestText: '#D2D6E0',
  promptBorder: '#67E8F9',
  promptText: '#67E8F9',

  ...SHARED_CHARACTER_COLORS,
};

// Paleta Día: Día Colonial Esmeralda de Salvatierra
export const DAY_PALETTE = {
  theme: 'day',
  label: 'Día Colonial Esmeralda',
  bg: '#1B2A26',
  bgRgb: [27, 42, 38],

  // Adoquín / cantera clara
  cobbleBase: '#C8BBA6',
  cobbleVein: '#D9CEBC',
  cobbleGrout: '#9E907B',
  curbTop: '#DDD3C2',
  curbSide: '#8C7E69',
  curbHighlight: '#EDE5D7',

  // Pasto vivo esmeralda
  grassBase: '#48A868',
  grassBlade: '#3B8E56',
  grassDeep: '#317A4A',
  flowerPrimary: '#F8FAFC',
  flowerSecondary: '#F59E0B',
  flowerCore: '#FEF08A',

  // Muros coloniales terracota cálido
  wallBase: '#B86B4B',
  wallShadow: '#8C4B33',
  wallHighlight: '#D18261',
  wallArch: '#4D281D',
  palaceWindowFill: '#BAE6FD',
  palaceWindowCore: '#E0F2FE',
  palaceArchGlow: 'rgba(24, 16, 12, 0.22)',

  // Techos de teja colonial
  roofBase: '#9E3E2E',
  roofHighlight: '#BA4D3B',
  roofShadow: '#6E281D',

  // Faroles apagados de día (sin halo ámbar)
  lampLit: false,
  lampGlow: '#94A3B8',
  lampCore: '#E2E8F0',
  ironDark: '#262C36',
  ironLight: '#475569',

  // Árboles frondosos de día
  treeTrunkDark: '#5C3A21',
  treeTrunkLight: '#7C4F2D',
  treeLeafDark: '#1E5E38',
  treeLeafMid: '#2C7A4B',
  treeLeafLight: '#3FA364',
  treeLeafHighlight: '#5AC17E',
  treeLeafSpark: '#86EFAC',

  // Acentos tech Niklan legibles de día
  cyan: '#0EA5E9',
  cyanDeep: '#0369A1',
  emerald: '#10B981',
  emeraldDeep: '#047857',

  // Agua brillante
  waterDark: '#0284C7',
  waterMid: '#0EA5E9',
  waterShine: '#38BDF8',
  waterSpark: '#E0F2FE',

  // Arena arcade (patio colonial-tech diurno con alto contraste para monedas/enemigos)
  arenaGrout: '#1B2A26',
  arenaFloor: '#243832',
  arenaFloorHighlight: '#2E4740',
  arenaFloorAccent: '#38BDF8',

  // Etiquetas flotantes en escena (píldora oscura para contraste máximo sobre cantera clara)
  labelBgRgb: [15, 23, 28],
  labelBgOpacity: 0.88,
  labelLinkedText: '#67E8F9',
  labelGuestText: '#F8FAFC',
  promptBorder: '#38BDF8',
  promptText: '#F8FAFC',

  ...SHARED_CHARACTER_COLORS,
};

// Alias por compatibilidad con módulos previos
export const PALETTE = NIGHT_PALETTE;

export const getThemePalette = (theme = 'night') =>
  theme === 'day' ? DAY_PALETTE : NIGHT_PALETTE;

/**
 * Resuelve automáticamente 'day' (07:00–18:29) o 'night' (18:30–06:59)
 * usando la hora oficial de México (America/Mexico_City), con fallback seguro
 * a hora local en caso de entornos antiguos sin soporte de timeZone.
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
    // Fallback automático a hora local
  }

  const totalMinutes = hour * 60 + minute;
  // 07:00 (420) a 18:29 (1109) => 'day'; 18:30 (1110) a 06:59 (419) => 'night'
  return totalMinutes >= 420 && totalMinutes <= 1109 ? 'day' : 'night';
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
