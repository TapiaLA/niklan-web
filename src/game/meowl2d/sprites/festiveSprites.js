import {
  drawFestiveBulb,
  loadCanvasSprite,
  makeCanvas,
  px,
  rect,
  toDataUrl,
} from './canvasPrimitives';

// Pino de Navidad pixel-art (32x48 x 2 frames parpadeantes)
export const createChristmasTreeSheet = (pal) => {
  const { canvas, ctx } = makeCanvas(64, 48);
  const c = pal.christmas;

  for (let f = 0; f < 2; f++) {
    const ox = f * 32;
    rect(ctx, ox + 5, 42, 22, 5, pal.isBrightTheme ? 'rgba(0,0,0,0.26)' : 'rgba(0,0,0,0.45)');
    rect(ctx, ox + 13, 37, 6, 8, pal.treeTrunkDark);
    rect(ctx, ox + 14, 37, 4, 7, pal.treeTrunkLight);

    // 4 niveles frondosos de pino
    rect(ctx, ox + 4, 31, 24, 7, c.pineDark);
    rect(ctx, ox + 6, 29, 20, 7, c.pineMid);
    rect(ctx, ox + 7, 23, 18, 7, c.pineDark);
    rect(ctx, ox + 9, 21, 14, 7, c.pineMid);
    rect(ctx, ox + 10, 15, 12, 7, c.pineDark);
    rect(ctx, ox + 11, 13, 10, 7, c.pineLight);
    rect(ctx, ox + 13, 8, 6, 6, c.pineMid);
    rect(ctx, ox + 14, 7, 4, 4, c.pineLight);

    // Nieve sutil en puntas de ramas
    rect(ctx, ox + 6, 30, 4, 1, c.snowLight);
    rect(ctx, ox + 22, 30, 4, 1, c.snowLight);
    rect(ctx, ox + 9, 22, 3, 1, c.snowLight);
    rect(ctx, ox + 20, 22, 3, 1, c.snowLight);
    rect(ctx, ox + 11, 14, 3, 1, c.snowLight);
    rect(ctx, ox + 18, 14, 3, 1, c.snowLight);

    // Estrella dorada en la punta
    if ((c.lightsMode === 'warm' || c.lightsMode === 'bright') && f === 0) {
      rect(ctx, ox + 13, 1, 6, 6, 'rgba(253, 230, 138, 0.32)');
    }
    rect(ctx, ox + 15, 2, 2, 5, c.starColor);
    rect(ctx, ox + 14, 3, 4, 3, c.starColor);
    rect(ctx, ox + 15, 3, 2, 2, c.starCore);

    // Luces parpadeantes (rojo, dorado, cian y esmeralda)
    const bulbs = [
      [15, 10],
      [13, 15],
      [18, 16],
      [11, 21],
      [16, 22],
      [20, 21],
      [9, 27],
      [14, 28],
      [19, 27],
      [23, 28],
      [7, 34],
      [12, 33],
      [17, 34],
      [22, 33],
    ];
    bulbs.forEach(([bx, by], idx) => {
      drawFestiveBulb(ctx, ox + bx, by, idx, f, c.lightsMode);
    });
  }

  return toDataUrl(canvas);
};

// Muñeco de nieve chibi (16x24) con bufanda y nariz naranja
export const createSnowmanSprite = (pal) => {
  const { canvas, ctx } = makeCanvas(16, 24);
  const c = pal.christmas;

  rect(ctx, 3, 20, 10, 3, pal.isBrightTheme ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.38)');

  // Bola inferior
  rect(ctx, 4, 13, 8, 8, c.snowShadow);
  rect(ctx, 3, 15, 10, 5, c.snowShadow);
  rect(ctx, 4, 13, 7, 7, c.snowLight);
  rect(ctx, 5, 14, 4, 3, c.snowHighlight);

  px(ctx, 7, 15, '#1E2430');
  px(ctx, 7, 18, '#1E2430');

  // Ramitas de brazos
  rect(ctx, 1, 13, 3, 1, pal.treeTrunkDark);
  px(ctx, 1, 12, pal.treeTrunkDark);
  rect(ctx, 12, 13, 3, 1, pal.treeTrunkDark);
  px(ctx, 14, 12, pal.treeTrunkDark);

  // Cabeza
  rect(ctx, 5, 6, 6, 6, c.snowShadow);
  rect(ctx, 5, 6, 5, 5, c.snowLight);
  rect(ctx, 6, 7, 3, 2, c.snowHighlight);

  // Bufanda navideña roja con franja cian
  rect(ctx, 4, 11, 8, 2, '#DC2626');
  rect(ctx, 5, 11, 6, 1, '#EF4444');
  rect(ctx, 10, 12, 2, 4, '#DC2626');
  px(ctx, 10, 14, pal.cyan);

  // Ojos de carbón y nariz de zanahoria naranja
  px(ctx, 6, 8, '#11141A');
  px(ctx, 9, 8, '#11141A');
  rect(ctx, 7, 9, 3, 1, '#F97316');

  // Sombrerito oscuro con ribete festivo
  rect(ctx, 4, 5, 8, 1, '#1E2430');
  rect(ctx, 5, 2, 6, 3, '#1E2430');
  rect(ctx, 5, 4, 6, 1, '#DC2626');

  return toDataUrl(canvas);
};

export const buildFestiveSpriteJobs = (k, pal) => [
  loadCanvasSprite(k, 'prop_christmas_tree', createChristmasTreeSheet(pal), {
    sliceX: 2,
    anims: { twinkle: { from: 0, to: 1, loop: true, speed: 2 } },
  }),
  loadCanvasSprite(k, 'prop_snowman', createSnowmanSprite(pal)),
];
