export const TILE_SIZE = 32;
export const SPRITE_SCALE = 2; // Tiles 16x16 escalados 2x nítidos => 32x32 px

// Paleta oficial A: Noche Colonial-Tech de Salvatierra
export const PALETTE = {
  bg: '#0D0E10',
  bgRgb: [13, 14, 16],

  // Adoquín / piedra de plaza
  cobbleBase: '#1E2229',
  cobbleVein: '#272C36',
  cobbleGrout: '#14171D',
  curbTop: '#323846',
  curbSide: '#171A21',

  // Pasto nocturno
  grassBase: '#1A3A32',
  grassBlade: '#224A3F',
  grassDeep: '#132B25',

  // Muros coloniales (terracota apagada)
  wallBase: '#5C3A31',
  wallShadow: '#452A23',
  wallHighlight: '#72493E',
  wallArch: '#2D1B17',

  // Techos de teja oscura
  roofBase: '#3B201C',
  roofHighlight: '#522D27',
  roofShadow: '#261411',

  // Faroles / iluminación cálida
  lampGlow: '#F59E0B',
  lampCore: '#FDE68A',
  ironDark: '#1F242D',
  ironLight: '#3B4252',

  // Acentos tech Niklan
  cyan: '#67E8F9',
  cyanDeep: '#0E7490',
  emerald: '#10B981',
  emeraldDeep: '#065F46',
  danger: '#EF4444',
  dangerDeep: '#7F1D1D',

  // Agua fuente
  waterDark: '#0F3B4C',
  waterMid: '#155E75',
  waterShine: '#67E8F9',

  // Piel / cabello / detalles chibi
  skin: '#F3D2B3',
  skinShadow: '#D4A582',
  hair: '#1E2430',
  hairShine: '#374151',
  pants: '#181C24',
  boots: '#101218',
};

/**
 * Determina el color dinámico de la capa/chamarra del personaje según rango/grado/presidencia.
 */
export const resolvePlayerCloakTheme = ({ nivel = 1, rango = '', esPresidente = false, vinculado = false } = {}) => {
  const normRango = String(rango || '').toLowerCase();
  const numNivel = Number(nivel) || 1;

  // Carmesí / dorado para Presidente, Grado alto (>= 8) o rangos élite (ej. Sacerdote del Caos)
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

  // Cian Niklan para rangos intermedios (Grado 3-7 o rangos con progresión)
  if (
    vinculado &&
    (numNivel >= 3 || /aprendiz|iniciado|adepto|agente|guardian|explorador|veterano/.test(normRango))
  ) {
    return {
      tier: 'mid',
      primary: '#0891B2',
      shadow: '#155E75',
      trim: '#67E8F9',
      glow: '#A5F3FC',
    };
  }

  // Gris para Neófito / Invitado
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
