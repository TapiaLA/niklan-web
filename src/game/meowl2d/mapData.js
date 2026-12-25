import { TILE_SIZE } from './palette';

export const MAP_COLS = 28;
export const MAP_ROWS = 22;
export const MAP_WIDTH_PX = MAP_COLS * TILE_SIZE;
export const MAP_HEIGHT_PX = MAP_ROWS * TILE_SIZE;

/**
 * Leyenda de terreno (28 x 22 tiles):
 * '.' = adoquín variante A
 * ',' = adoquín variante B
 * 'g' = pasto nocturno A
 * 'f' = pasto nocturno B (con flores diminutas)
 * 'c' = borde de banqueta
 * 'w' = agua animada de fuente
 */
const RAW_TERRAIN = [
  'gggggggggg......gggggggggggg',
  'gfgggggggg..,,,,ggggggfggggg',
  'gggggggggg......gggggggggggg',
  'ggggcccccc......ccccccgggggg',
  'ggggc....c..,,,,c....cgggggg',
  'ggggc.,..c......c..,.cgggggg',
  'ggggc....c......c....cgggggg',
  '....c....c..,,,,c....c......',
  ',,,,c.................,,....',
  '...........,..,,,...........',
  '....,,....cwwwwc....,,......',
  '..........cwwwwc............',
  '....,,....cccccc....,,......',
  '...........,..,,,...........',
  ',,,,c.................,,....',
  '....c....c..,,,,c....c......',
  'ggggc....c......c....cgggggg',
  'ggggc.,..c......c..,.cgggggg',
  'ggggc....c..,,,,c....cgggggg',
  'ggggcccccc......ccccccgggggg',
  'gfgggggggg..,,,,ggggggfggggg',
  'gggggggggg......gggggggggggg',
];

export const TERRAIN_GRID = RAW_TERRAIN.map((row) => row.split(''));

// Punto de aparición del jugador (justo frente al Kiosco y Fuente central)
export const PLAYER_SPAWN = {
  x: 13 * TILE_SIZE + TILE_SIZE / 2,
  y: 14 * TILE_SIZE + TILE_SIZE / 2,
};

// Edificios y arquitectura 3/4 con Y-sorting y colisiones en su base
export const LANDMARKS = [
  {
    id: 'kiosco',
    title: 'Kiosco y Fuente de Salvatierra',
    sprite: 'prop_kiosk',
    // Centro de la plaza (sobre la fuente/kiosco)
    x: 13 * TILE_SIZE,
    y: 11 * TILE_SIZE + 8,
    // Collider de la base para permitir pasar por detrás de la cúpula
    collider: { offsetX: -40, offsetY: -22, w: 80, h: 38 },
    interactPoint: { x: 13 * TILE_SIZE, y: 12 * TILE_SIZE + 16 },
    interactRadius: 68,
    promptLabel: 'Kiosco',
  },
  {
    id: 'palacio',
    title: 'Palacio de Gobierno',
    sprite: 'prop_palace',
    x: 13 * TILE_SIZE,
    y: 3 * TILE_SIZE + 10,
    collider: { offsetX: -58, offsetY: -28, w: 116, h: 36 },
    interactPoint: { x: 13 * TILE_SIZE, y: 4 * TILE_SIZE + 8 },
    interactRadius: 72,
    promptLabel: 'Palacio',
  },
  {
    id: 'mercado_negro',
    title: 'Callejón del Mercado Negro',
    sprite: 'prop_blackmarket',
    x: 3 * TILE_SIZE,
    y: 11 * TILE_SIZE + 8,
    collider: { offsetX: -40, offsetY: -26, w: 80, h: 34 },
    interactPoint: { x: 4 * TILE_SIZE + 16, y: 11 * TILE_SIZE + 16 },
    interactRadius: 68,
    promptLabel: 'Mercado Negro',
  },
  {
    id: 'portal_arcade',
    title: 'Portal de Cacería Arcade',
    sprite: 'prop_portal',
    x: 24 * TILE_SIZE + 16,
    y: 11 * TILE_SIZE + 8,
    collider: { offsetX: -30, offsetY: -20, w: 60, h: 28 },
    interactPoint: { x: 23 * TILE_SIZE, y: 11 * TILE_SIZE + 16 },
    interactRadius: 72,
    promptLabel: 'Cacería Arcade',
  },
];

// Árboles nocturnos (Y-sorted: tronco sólido, copa caminable por detrás)
export const TREES = [
  { col: 2, row: 2 },
  { col: 6, row: 2 },
  { col: 21, row: 2 },
  { col: 25, row: 2 },
  { col: 2, row: 5 },
  { col: 25, row: 5 },
  { col: 2, row: 17 },
  { col: 25, row: 17 },
  { col: 2, row: 20 },
  { col: 7, row: 20 },
  { col: 20, row: 20 },
  { col: 25, row: 20 },
  { col: 6, row: 18 },
  { col: 21, row: 18 },
];

// Bancas coloniales de hierro
export const BENCHES = [
  { col: 8, row: 6 },
  { col: 18, row: 6 },
  { col: 8, row: 16 },
  { col: 18, row: 16 },
];

// Faroles con halo cálido ámbar
export const LAMPS = [
  { col: 10, row: 5 },
  { col: 16, row: 5 },
  { col: 9, row: 9 },
  { col: 17, row: 9 },
  { col: 9, row: 14 },
  { col: 17, row: 14 },
  { col: 6, row: 9 },
  { col: 21, row: 9 },
  { col: 10, row: 18 },
  { col: 16, row: 18 },
];

// ============================================================================
// MAPA DE CALOR (Temporada de Navidad)
// Fuentes de calor: faroles, Kiosco central, Portal Arcade, Palacio y Mercado Negro
// ============================================================================
export const HEAT_SOURCES = [
  // Todos los faroles
  ...LAMPS.map(({ col, row }) => ({ col: col + 0.5, row: row + 0.5 })),
  // Kiosco central
  { col: 13.0, row: 11.2 },
  // Portal de Cacería Arcade
  { col: 24.5, row: 11.2 },
  // Fachada y entrada del Palacio de Gobierno
  { col: 11.8, row: 3.6 },
  { col: 13.0, row: 3.8 },
  { col: 14.2, row: 3.6 },
  // Fachada y entrada del Callejón del Mercado Negro
  { col: 3.0, row: 11.2 },
  { col: 4.2, row: 11.4 },
];

/**
 * Calcula la zona térmica de un tile (col, row) respecto a la fuente de calor más cercana:
 * - d <= 1.8       => 'melted' (libre de nieve, leve brillo húmedo)
 * - 1.8 < d <= 3.1 => 'transition' (tile base con parches irregulares en esquinas y juntas)
 * - d > 3.1        => 'cold' (mayor acumulación conservando textura debajo)
 */
export const getTileSnowZone = (col, row) => {
  const cx = col + 0.5;
  const cy = row + 0.5;
  let minDist = Infinity;

  for (let i = 0; i < HEAT_SOURCES.length; i++) {
    const src = HEAT_SOURCES[i];
    const d = Math.hypot(cx - src.col, cy - src.row);
    if (d < minDist) {
      minDist = d;
    }
  }

  if (minDist <= 1.8) return 'melted';
  if (minDist <= 3.1) return 'transition';
  return 'cold';
};

// ============================================================================
// PROPS FESTIVOS DE NAVIDAD (sin bloquear caminos ni entradas)
// ============================================================================
// Pino de Navidad lucidor cerca del Kiosco (esquina sureste de la glorieta, libre de paso)
export const CHRISTMAS_TREE = {
  x: 16 * TILE_SIZE + 8,
  y: 12 * TILE_SIZE + 22,
  collider: { offsetX: -16, offsetY: -16, w: 32, h: 16 },
};

// 3 muñecos de nieve ubicados exclusivamente en zonas frías de pasto (d > 3.1)
export const SNOWMEN = [
  { col: 4, row: 1.5 }, // Pasto frío noroeste (d > 6)
  { col: 23, row: 1.6 }, // Pasto frío noreste (d > 7)
  { col: 4, row: 20.3 }, // Pasto frío suroeste (d > 6)
];
