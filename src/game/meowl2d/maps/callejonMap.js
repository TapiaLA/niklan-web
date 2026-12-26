import { TILE_SIZE } from '../palette';

export const CALLEJON_COLS = 34;
export const CALLEJON_ROWS = 14;
export const CALLEJON_WIDTH_PX = CALLEJON_COLS * TILE_SIZE; // 1088
export const CALLEJON_HEIGHT_PX = CALLEJON_ROWS * TILE_SIZE; // 448

/**
 * Leyenda de terreno del Callejón (34 x 14 tiles):
 * 'n' = muro trasero Norte colonial del callejón (filas 0-3, nunca tapa al jugador)
 * 'c' = borde de banqueta
 * '.' = adoquín variante A (pasillo amplio central, filas 4-10)
 * ',' = adoquín variante B
 * 's' = borde bajo Sur (barda bajita + cajas/botes que nunca tapan al jugador)
 */
const RAW_TERRAIN = [
  'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
  'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
  'nnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn',
  'cccccccccccccccccccccccccccccccccc',
  '..,...,...,...,...,...,...,...,.. ',
  '....,,....,,....,,....,,....,,....',
  '..,...,...,...,...,...,...,...,...',
  '....,,....,,....,,....,,....,,....',
  '..,...,...,...,...,...,...,...,...',
  '....,,....,,....,,....,,....,,....',
  '..,...,...,...,...,...,...,...,...',
  'cccccccccccccccccccccccccccccccccc',
  'ssssssssssssssssssssssssssssssssss',
  'ssssssssssssssssssssssssssssssssss',
];

export const CALLEJON_TERRAIN = RAW_TERRAIN.map((row) =>
  row.replace(/ /g, '.').split('')
);

export const CALLEJON_SPAWNS = {
  east_entry: {
    x: 30 * TILE_SIZE + 8,
    y: 7 * TILE_SIZE + 16,
    facing: 'left',
  },
  default: {
    x: 30 * TILE_SIZE + 8,
    y: 7 * TILE_SIZE + 16,
    facing: 'left',
  },
};

export const resolveCallejonSpawn = (spawnId = 'east_entry') =>
  CALLEJON_SPAWNS[spawnId] || CALLEJON_SPAWNS.east_entry;

// 5 puestos estilo tianguis en el lado Norte (todos mirando al Sur, 100% visibles)
export const CALLEJON_STALLS = [
  {
    id: 'npc_guardia',
    stallKey: 'casino',
    title: 'Casino Clandestino',
    sprite: 'stall_casino',
    npcSprite: 'npc_guardia',
    x: 4 * TILE_SIZE + 16,
    y: 4 * TILE_SIZE + 4,
    npcX: 4 * TILE_SIZE + 16,
    npcY: 4 * TILE_SIZE + 28,
    collider: { offsetX: -56, offsetY: -36, w: 112, h: 40 },
    interactPoint: { x: 4 * TILE_SIZE + 16, y: 5 * TILE_SIZE + 6 },
    interactRadius: 64,
    promptY: 2 * TILE_SIZE + 18,
    promptLabel: 'Guardia · Casino',
  },
  {
    id: 'npc_mercader',
    stallKey: 'tienda',
    title: 'Tienda del Mercader',
    sprite: 'stall_tienda',
    npcSprite: 'npc_mercader',
    x: 10 * TILE_SIZE + 16,
    y: 4 * TILE_SIZE + 4,
    npcX: 10 * TILE_SIZE + 16,
    npcY: 4 * TILE_SIZE + 28,
    collider: { offsetX: -56, offsetY: -36, w: 112, h: 40 },
    interactPoint: { x: 10 * TILE_SIZE + 16, y: 5 * TILE_SIZE + 6 },
    interactRadius: 64,
    promptY: 2 * TILE_SIZE + 18,
    promptLabel: 'Mercader · Comprar',
  },
  {
    id: 'npc_perista',
    stallKey: 'perista',
    title: 'Perista Clandestino',
    sprite: 'stall_perista',
    npcSprite: 'npc_perista',
    x: 16 * TILE_SIZE + 16,
    y: 4 * TILE_SIZE + 4,
    npcX: 16 * TILE_SIZE + 16,
    npcY: 4 * TILE_SIZE + 28,
    collider: { offsetX: -56, offsetY: -36, w: 112, h: 40 },
    interactPoint: { x: 16 * TILE_SIZE + 16, y: 5 * TILE_SIZE + 6 },
    interactRadius: 64,
    promptY: 2 * TILE_SIZE + 18,
    promptLabel: 'Perista · Vender',
  },
  {
    id: 'npc_herrero',
    stallKey: 'herreria',
    title: 'Mesa de Trabajo · Herrería',
    sprite: 'stall_herreria',
    npcSprite: 'npc_herrero',
    x: 22 * TILE_SIZE + 16,
    y: 4 * TILE_SIZE + 4,
    npcX: 22 * TILE_SIZE + 16,
    npcY: 4 * TILE_SIZE + 28,
    collider: { offsetX: -56, offsetY: -36, w: 112, h: 40 },
    interactPoint: { x: 22 * TILE_SIZE + 16, y: 5 * TILE_SIZE + 6 },
    interactRadius: 64,
    promptY: 2 * TILE_SIZE + 18,
    promptLabel: 'Herrero · Craftear',
  },
  {
    id: 'npc_subastador',
    stallKey: 'subastas',
    title: 'Puesto de Subastas',
    sprite: 'stall_subastas',
    npcSprite: 'npc_subastador',
    x: 28 * TILE_SIZE + 16,
    y: 4 * TILE_SIZE + 4,
    npcX: 28 * TILE_SIZE + 16,
    npcY: 4 * TILE_SIZE + 28,
    collider: { offsetX: -56, offsetY: -36, w: 112, h: 40 },
    interactPoint: { x: 28 * TILE_SIZE + 16, y: 5 * TILE_SIZE + 6 },
    interactRadius: 64,
    promptY: 2 * TILE_SIZE + 18,
    promptLabel: 'Subastas en vivo',
  },
];

// Arco de salida Este de regreso a la Plaza de Salvatierra
export const CALLEJON_EXIT = {
  id: 'exit_plaza',
  title: 'Salida a la Plaza de Salvatierra',
  x: 33 * TILE_SIZE + 8,
  y: 8 * TILE_SIZE + 22,
  interactPoint: { x: 32 * TILE_SIZE + 16, y: 7 * TILE_SIZE + 16 },
  interactRadius: 64,
  promptY: 5 * TILE_SIZE + 14,
  promptLabel: 'Volver a la Plaza',
  triggerX: CALLEJON_WIDTH_PX - 34,
  triggerMinY: 5 * TILE_SIZE,
  triggerMaxY: 10 * TILE_SIZE + 8,
};

// Props bajos en el borde Sur (cajas, botes y faroles bajos que nunca tapan al jugador)
export const CALLEJON_SOUTH_PROPS = [
  { sprite: 'prop_crate', col: 2, row: 11.4 },
  { sprite: 'prop_low_lamp', col: 6, row: 11.3, isLamp: true },
  { sprite: 'prop_barrel', col: 9, row: 11.4 },
  { sprite: 'prop_crate', col: 13, row: 11.4 },
  { sprite: 'prop_low_lamp', col: 16, row: 11.3, isLamp: true },
  { sprite: 'prop_barrel', col: 19, row: 11.4 },
  { sprite: 'prop_crate', col: 24, row: 11.4 },
  { sprite: 'prop_low_lamp', col: 26, row: 11.3, isLamp: true },
  { sprite: 'prop_barrel', col: 30, row: 11.4 },
];

// Fuentes de calor del Callejón para la nieve realista en Navidad
export const CALLEJON_HEAT_SOURCES = [
  ...CALLEJON_STALLS.map((s) => ({ col: s.x / TILE_SIZE, row: 4.1 })),
  // Fragua cálida extra en la Herrería
  { col: 22.5, row: 4.8 },
  ...CALLEJON_SOUTH_PROPS.filter((p) => p.isLamp).map((p) => ({ col: p.col + 0.5, row: p.row })),
  // Arco de salida iluminado
  { col: 32.8, row: 7.5 },
];

export const getCallejonSnowZone = (col, row) => {
  const cx = col + 0.5;
  const cy = row + 0.5;
  let minDist = Infinity;

  for (let i = 0; i < CALLEJON_HEAT_SOURCES.length; i++) {
    const src = CALLEJON_HEAT_SOURCES[i];
    const d = Math.hypot(cx - src.col, cy - src.row);
    if (d < minDist) minDist = d;
  }

  if (minDist <= 1.8) return 'melted';
  if (minDist <= 3.1) return 'transition';
  return 'cold';
};
