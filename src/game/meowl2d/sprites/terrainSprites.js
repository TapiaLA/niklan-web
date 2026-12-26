import { loadCanvasSprite, makeCanvas, px, rect, toDataUrl } from './canvasPrimitives';

const drawCobbleBase = (ctx, pal, variant = 0) => {
  rect(ctx, 0, 0, 16, 16, pal.cobbleGrout);

  const stones =
    variant === 0
      ? [
          [1, 1, 6, 6],
          [8, 1, 7, 6],
          [1, 8, 4, 7],
          [6, 8, 6, 7],
          [13, 8, 2, 7],
        ]
      : [
          [1, 1, 4, 6],
          [6, 1, 6, 6],
          [13, 1, 2, 6],
          [1, 8, 7, 7],
          [9, 8, 6, 7],
        ];

  stones.forEach(([x, y, w, h], idx) => {
    rect(ctx, x, y, w, h, pal.cobbleBase);
    rect(ctx, x, y, w - 1, 1, pal.cobbleVein);
    if ((idx + variant) % 2 === 0 && w > 3) {
      px(ctx, x + 1, y + 2, pal.cobbleVein);
    }
  });
};

export const createCobbleTile = (pal, variant = 0, snowZone = 'none') => {
  const { canvas, ctx } = makeCanvas(16, 16);
  drawCobbleBase(ctx, pal, variant);

  if (snowZone === 'melted') {
    const wet = pal.christmas.wetSheen;
    rect(ctx, 2, 2, 3, 1, wet);
    rect(ctx, 9, 10, 4, 1, wet);
    px(ctx, 4, 11, wet);
    px(ctx, 12, 3, wet);
  } else if (snowZone === 'transition') {
    const sLight = pal.christmas.snowLight;
    const sShadow = pal.christmas.snowShadow;
    if (variant === 0) {
      rect(ctx, 0, 0, 3, 2, sShadow);
      rect(ctx, 0, 0, 2, 1, sLight);
      rect(ctx, 6, 7, 4, 1, sShadow);
      rect(ctx, 7, 7, 2, 1, sLight);
      rect(ctx, 13, 13, 3, 2, sShadow);
      px(ctx, 14, 13, sLight);
    } else {
      rect(ctx, 12, 0, 4, 2, sShadow);
      rect(ctx, 13, 0, 2, 1, sLight);
      rect(ctx, 0, 7, 3, 1, sShadow);
      px(ctx, 1, 7, sLight);
      rect(ctx, 5, 14, 4, 2, sShadow);
      rect(ctx, 6, 14, 2, 1, sLight);
    }
  } else if (snowZone === 'cold') {
    const sLight = pal.christmas.snowLight;
    const sShadow = pal.christmas.snowShadow;
    const sHigh = pal.christmas.snowHighlight;
    if (variant === 0) {
      rect(ctx, 0, 0, 7, 4, sShadow);
      rect(ctx, 0, 0, 6, 3, sLight);
      rect(ctx, 1, 1, 3, 1, sHigh);
      rect(ctx, 9, 1, 6, 3, sShadow);
      rect(ctx, 10, 1, 4, 2, sLight);
      rect(ctx, 1, 8, 5, 4, sShadow);
      rect(ctx, 2, 8, 3, 2, sLight);
      rect(ctx, 9, 10, 6, 5, sShadow);
      rect(ctx, 10, 11, 4, 3, sLight);
      px(ctx, 11, 11, sHigh);
    } else {
      rect(ctx, 1, 0, 5, 3, sShadow);
      rect(ctx, 2, 0, 3, 2, sLight);
      rect(ctx, 8, 0, 8, 4, sShadow);
      rect(ctx, 9, 1, 6, 2, sLight);
      px(ctx, 11, 1, sHigh);
      rect(ctx, 0, 9, 8, 5, sShadow);
      rect(ctx, 1, 10, 6, 3, sLight);
      rect(ctx, 11, 11, 5, 4, sShadow);
      rect(ctx, 12, 12, 3, 2, sLight);
    }
  }

  return toDataUrl(canvas);
};

const drawGrassBase = (ctx, pal, withFlowers = false) => {
  rect(ctx, 0, 0, 16, 16, pal.grassBase);

  const deepSpots = [
    [1, 2],
    [7, 4],
    [12, 1],
    [3, 10],
    [10, 12],
    [14, 9],
  ];
  deepSpots.forEach(([x, y]) => rect(ctx, x, y, 2, 1, pal.grassDeep));

  const blades = [
    [2, 4],
    [3, 3],
    [9, 6],
    [10, 5],
    [5, 12],
    [6, 11],
    [13, 13],
    [14, 12],
  ];
  blades.forEach(([x, y]) => px(ctx, x, y, pal.grassBlade));

  if (withFlowers) {
    px(ctx, 4, 5, pal.flowerPrimary);
    px(ctx, 4, 6, pal.grassBlade);
    px(ctx, 11, 10, pal.flowerSecondary);
    px(ctx, 12, 10, pal.flowerCore);
    px(ctx, 11, 11, pal.grassBlade);
  }
};

export const createGrassTile = (pal, withFlowers = false, snowZone = 'none') => {
  const { canvas, ctx } = makeCanvas(16, 16);
  drawGrassBase(ctx, pal, withFlowers);

  if (snowZone === 'transition') {
    const sLight = pal.christmas.snowLight;
    const sShadow = pal.christmas.snowShadow;
    rect(ctx, 1, 1, 5, 3, sShadow);
    rect(ctx, 2, 1, 3, 2, sLight);
    rect(ctx, 10, 11, 5, 3, sShadow);
    rect(ctx, 11, 11, 3, 2, sLight);
    px(ctx, 7, 7, sShadow);
    px(ctx, 8, 7, sLight);
  } else if (snowZone === 'cold') {
    const sLight = pal.christmas.snowLight;
    const sShadow = pal.christmas.snowShadow;
    const sHigh = pal.christmas.snowHighlight;
    rect(ctx, 0, 0, 16, 16, sShadow);
    rect(ctx, 1, 0, 14, 13, sLight);
    rect(ctx, 2, 1, 6, 4, sHigh);
    rect(ctx, 8, 6, 6, 4, sHigh);
    rect(ctx, 1, 11, 5, 3, sHigh);
    rect(ctx, 3, 6, 2, 2, pal.grassBase);
    px(ctx, 4, 5, pal.grassBlade);
    rect(ctx, 11, 3, 2, 2, pal.grassBase);
    px(ctx, 12, 2, pal.grassBlade);
    rect(ctx, 7, 13, 3, 2, pal.grassDeep);
    px(ctx, 8, 12, pal.grassBlade);
    if (withFlowers) {
      px(ctx, 13, 12, pal.grassBase);
      px(ctx, 13, 11, pal.flowerPrimary);
    }
  }

  return toDataUrl(canvas);
};

export const createCurbTile = (pal, snowZone = 'none') => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 0, 0, 16, 16, pal.curbSide);
  rect(ctx, 1, 1, 14, 13, pal.curbTop);
  rect(ctx, 2, 2, 12, 10, pal.cobbleVein);
  rect(ctx, 2, 2, 12, 1, pal.curbHighlight);
  px(ctx, 7, 1, pal.cobbleGrout);
  px(ctx, 7, 13, pal.cobbleGrout);

  if (snowZone === 'transition') {
    rect(ctx, 2, 1, 5, 2, pal.christmas.snowShadow);
    rect(ctx, 2, 1, 4, 1, pal.christmas.snowLight);
    rect(ctx, 10, 11, 4, 2, pal.christmas.snowShadow);
  } else if (snowZone === 'cold') {
    rect(ctx, 1, 1, 14, 4, pal.christmas.snowShadow);
    rect(ctx, 2, 1, 12, 3, pal.christmas.snowLight);
    rect(ctx, 3, 1, 5, 1, pal.christmas.snowHighlight);
    rect(ctx, 2, 10, 5, 2, pal.christmas.snowShadow);
  }

  return toDataUrl(canvas);
};

export const createWaterSheet = (pal) => {
  const { canvas, ctx } = makeCanvas(32, 16);
  for (let f = 0; f < 2; f++) {
    const ox = f * 16;
    rect(ctx, ox, 0, 16, 16, pal.waterDark);
    rect(ctx, ox + 1, 1, 14, 14, pal.waterMid);
    const shift = f * 3;
    rect(ctx, ox + ((2 + shift) % 11) + 1, 4, 4, 1, pal.waterShine);
    rect(ctx, ox + ((7 - shift + 11) % 11) + 1, 9, 4, 1, pal.waterShine);
    px(ctx, ox + ((5 + shift) % 12) + 2, 12, pal.waterSpark);
  }
  return toDataUrl(canvas);
};

export const buildTerrainSpriteJobs = (k, pal) => [
  loadCanvasSprite(k, 'tile_cobble_a', createCobbleTile(pal, 0, 'none')),
  loadCanvasSprite(k, 'tile_cobble_b', createCobbleTile(pal, 1, 'none')),
  loadCanvasSprite(k, 'tile_grass_a', createGrassTile(pal, false, 'none')),
  loadCanvasSprite(k, 'tile_grass_b', createGrassTile(pal, true, 'none')),
  loadCanvasSprite(k, 'tile_curb', createCurbTile(pal, 'none')),
  loadCanvasSprite(k, 'tile_fountain_water', createWaterSheet(pal), {
    sliceX: 2,
    anims: { flow: { from: 0, to: 1, loop: true, speed: 3 } },
  }),
];

export const buildSnowTerrainSpriteJobs = (k, pal) => [
  loadCanvasSprite(k, 'tile_cobble_melted_a', createCobbleTile(pal, 0, 'melted')),
  loadCanvasSprite(k, 'tile_cobble_melted_b', createCobbleTile(pal, 1, 'melted')),
  loadCanvasSprite(k, 'tile_cobble_trans_a', createCobbleTile(pal, 0, 'transition')),
  loadCanvasSprite(k, 'tile_cobble_trans_b', createCobbleTile(pal, 1, 'transition')),
  loadCanvasSprite(k, 'tile_cobble_cold_a', createCobbleTile(pal, 0, 'cold')),
  loadCanvasSprite(k, 'tile_cobble_cold_b', createCobbleTile(pal, 1, 'cold')),
  loadCanvasSprite(k, 'tile_grass_trans_a', createGrassTile(pal, false, 'transition')),
  loadCanvasSprite(k, 'tile_grass_trans_b', createGrassTile(pal, true, 'transition')),
  loadCanvasSprite(k, 'tile_grass_cold_a', createGrassTile(pal, false, 'cold')),
  loadCanvasSprite(k, 'tile_grass_cold_b', createGrassTile(pal, true, 'cold')),
  loadCanvasSprite(k, 'tile_curb_trans', createCurbTile(pal, 'transition')),
  loadCanvasSprite(k, 'tile_curb_cold', createCurbTile(pal, 'cold')),
];
