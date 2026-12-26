import { loadCanvasSprite, makeCanvas, px, rect, toDataUrl } from './canvasPrimitives';

export const createArenaFloorTile = (pal) => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 0, 0, 16, 16, pal.arenaGrout);
  rect(ctx, 1, 1, 14, 14, pal.arenaFloor);
  rect(ctx, 1, 1, 14, 1, pal.arenaFloorHighlight);
  px(ctx, 2, 2, pal.arenaFloorAccent);
  px(ctx, 13, 13, pal.arenaGrout);
  return toDataUrl(canvas);
};

export const createArenaWallTile = (pal) => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 0, 0, 16, 16, pal.roofShadow);
  rect(ctx, 1, 1, 14, 14, pal.wallShadow);
  rect(ctx, 1, 1, 14, 5, pal.roofBase);
  rect(ctx, 1, 1, 14, 1, pal.roofHighlight);
  rect(ctx, 2, 7, 12, 1, pal.cyanDeep);
  px(ctx, 7, 7, pal.cyan);
  px(ctx, 8, 7, pal.cyan);
  return toDataUrl(canvas);
};

export const createCoinSheet = (pal) => {
  const { canvas, ctx } = makeCanvas(64, 16);
  const widths = [8, 6, 2, 6];

  widths.forEach((w, idx) => {
    const ox = idx * 16;
    const x = ox + Math.floor((16 - w) / 2);

    rect(ctx, ox + 5, 13, 6, 2, 'rgba(0,0,0,0.35)');
    rect(ctx, x, 3, w, 9, '#F59E0B');
    if (w >= 6) {
      rect(ctx, x + 1, 2, w - 2, 11, '#F59E0B');
      rect(ctx, x + 1, 3, w - 2, 9, '#FDE68A');
      rect(ctx, x + 2, 5, Math.max(2, w - 4), 5, pal.cyan);
      px(ctx, x + 2, 4, '#FFFFFF');
    } else {
      rect(ctx, x, 2, w, 11, pal.cyan);
      px(ctx, x, 5, '#FFFFFF');
    }
  });

  return toDataUrl(canvas);
};

export const createEnemySheet = (pal) => {
  const { canvas, ctx } = makeCanvas(32, 16);

  for (let f = 0; f < 2; f++) {
    const ox = f * 16;
    const hover = f === 1 ? -1 : 0;

    rect(ctx, ox + 3, 13, 10, 2, 'rgba(239, 68, 68, 0.35)');
    rect(ctx, ox + 4, 4 + hover, 8, 8, '#171219');
    rect(ctx, ox + 3, 6 + hover, 10, 5, '#231720');
    rect(ctx, ox + 5, 3 + hover, 6, 2, '#171219');
    rect(ctx, ox + 4, 11 + hover, 2, 2, pal.dangerDeep);
    rect(ctx, ox + 7, 11 + hover, 2, 2, pal.dangerDeep);
    rect(ctx, ox + 10, 11 + hover, 2, 2, pal.dangerDeep);
    rect(ctx, ox + 5, 6 + hover, 2, 2, pal.danger);
    rect(ctx, ox + 9, 6 + hover, 2, 2, pal.danger);
    px(ctx, ox + 5, 6 + hover, '#FCA5A5');
    px(ctx, ox + 9, 6 + hover, '#FCA5A5');
  }

  return toDataUrl(canvas);
};

export const buildArcadeSpriteJobs = (k, pal) => [
  loadCanvasSprite(k, 'tile_arena_floor', createArenaFloorTile(pal)),
  loadCanvasSprite(k, 'tile_arena_wall', createArenaWallTile(pal)),
  loadCanvasSprite(k, 'arcade_coin', createCoinSheet(pal), {
    sliceX: 4,
    anims: { spin: { from: 0, to: 3, loop: true, speed: 6 } },
  }),
  loadCanvasSprite(k, 'arcade_enemy', createEnemySheet(pal), {
    sliceX: 2,
    anims: { float: { from: 0, to: 1, loop: true, speed: 5 } },
  }),
];
