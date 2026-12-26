import {
  drawFestiveBulb,
  loadCanvasSprite,
  makeCanvas,
  px,
  rect,
  toDataUrl,
} from './canvasPrimitives';

const drawKioskFrame = (ctx, pal, ox, isChristmas, frameIdx) => {
  rect(ctx, ox + 4, 38, 40, 8, pal.isBrightTheme ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.45)');

  // Base octogonal de piedra / cantera colonial
  rect(ctx, ox + 6, 33, 36, 10, pal.curbSide);
  rect(ctx, ox + 8, 31, 32, 10, pal.curbTop);
  rect(ctx, ox + 10, 32, 28, 7, pal.cobbleBase);
  rect(ctx, ox + 19, 38, 10, 5, pal.cobbleVein);
  rect(ctx, ox + 20, 40, 8, 1, pal.cobbleGrout);
  rect(ctx, ox + 20, 42, 8, 1, pal.cobbleGrout);

  // Barandal de hierro forjado
  rect(ctx, ox + 9, 27, 30, 2, pal.ironDark);
  for (let x = 10; x <= 38; x += 3) {
    rect(ctx, ox + x, 27, 1, 5, pal.ironLight);
  }

  // Columnas
  [10, 19, 28, 37].forEach((x) => {
    rect(ctx, ox + x, 16, 2, 16, pal.ironDark);
    rect(ctx, ox + x, 16, 1, 15, pal.ironLight);
  });

  // Lámpara interior
  if (pal.lampLit) {
    rect(ctx, ox + 21, 18, 6, 4, 'rgba(245, 158, 11, 0.35)');
  }
  rect(ctx, ox + 23, 18, 2, 3, pal.lampGlow);
  px(ctx, ox + 23, 19, pal.lampCore);

  // Cúpula colonial de teja
  rect(ctx, ox + 4, 15, 40, 3, pal.roofShadow);
  rect(ctx, ox + 6, 13, 36, 3, pal.roofBase);
  rect(ctx, ox + 9, 10, 30, 3, pal.roofHighlight);
  rect(ctx, ox + 13, 7, 22, 3, pal.roofBase);
  rect(ctx, ox + 17, 5, 14, 2, pal.roofHighlight);
  rect(ctx, ox + 21, 3, 6, 2, pal.ironLight);
  rect(ctx, ox + 23, 1, 2, 3, pal.lampLit ? pal.lampGlow : pal.ironLight);
  px(ctx, ox + 23, 1, pal.lampLit ? pal.lampCore : pal.cyan);

  if (isChristmas) {
    const sLight = pal.christmas.snowLight;
    const sShadow = pal.christmas.snowShadow;
    rect(ctx, ox + 6, 13, 11, 2, sShadow);
    rect(ctx, ox + 7, 13, 9, 1, sLight);
    rect(ctx, ox + 31, 13, 11, 2, sShadow);
    rect(ctx, ox + 32, 13, 9, 1, sLight);
    rect(ctx, ox + 10, 10, 8, 1, sLight);
    rect(ctx, ox + 30, 10, 8, 1, sLight);

    rect(ctx, ox + 6, 16, 36, 1, pal.christmas.pineDark);
    [7, 11, 15, 19, 24, 29, 33, 37, 40].forEach((bx, idx) => {
      drawFestiveBulb(ctx, ox + bx, 17, idx, frameIdx, pal.christmas.lightsMode);
    });
  }
};

export const createKioskSprite = (pal, isChristmas = false) => {
  if (!isChristmas) {
    const { canvas, ctx } = makeCanvas(48, 48);
    drawKioskFrame(ctx, pal, 0, false, 0);
    return toDataUrl(canvas);
  }
  const { canvas, ctx } = makeCanvas(96, 48);
  drawKioskFrame(ctx, pal, 0, true, 0);
  drawKioskFrame(ctx, pal, 48, true, 1);
  return toDataUrl(canvas);
};

const drawPalaceFrame = (ctx, pal, ox, isChristmas, frameIdx) => {
  rect(ctx, ox + 3, 42, 58, 5, pal.isBrightTheme ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.45)');

  // Muros coloniales terracota
  rect(ctx, ox + 4, 15, 56, 29, pal.wallShadow);
  rect(ctx, ox + 6, 16, 52, 27, pal.wallBase);
  rect(ctx, ox + 4, 14, 56, 2, pal.wallHighlight);
  rect(ctx, ox + 4, 27, 56, 2, pal.wallShadow);

  // Techo de teja
  rect(ctx, ox + 2, 11, 60, 4, pal.roofBase);
  rect(ctx, ox + 4, 8, 56, 3, pal.roofHighlight);
  rect(ctx, ox + 8, 6, 48, 2, pal.roofShadow);
  for (let x = 6; x < 58; x += 4) {
    rect(ctx, ox + x, 9, 2, 4, pal.roofShadow);
  }

  // Arcos planta baja
  [9, 21, 35, 47].forEach((ax) => {
    rect(ctx, ox + ax, 32, 8, 11, pal.wallArch);
    rect(ctx, ox + ax + 1, 31, 6, 2, pal.wallArch);
    rect(ctx, ox + ax + 2, 34, 4, 5, pal.palaceArchGlow);
  });

  // Puerta principal central
  rect(ctx, ox + 28, 30, 8, 13, pal.wallArch);
  rect(ctx, ox + 29, 31, 6, 12, pal.isBrightTheme ? '#613424' : '#3A231D');
  px(ctx, ox + 30, 36, pal.lampLit ? pal.lampGlow : '#F59E0B');
  px(ctx, ox + 33, 36, pal.lampLit ? pal.lampGlow : '#F59E0B');

  // Ventanas planta alta
  [10, 21, 35, 46].forEach((wx) => {
    rect(ctx, ox + wx, 19, 7, 7, pal.wallArch);
    rect(ctx, ox + wx + 1, 20, 5, 5, pal.palaceWindowFill);
    rect(ctx, ox + wx + 2, 21, 3, 3, pal.palaceWindowCore);
    rect(ctx, ox + wx - 1, 25, 9, 2, pal.ironDark);
  });

  // Balcón central
  rect(ctx, ox + 27, 17, 10, 10, pal.wallHighlight);
  rect(ctx, ox + 29, 19, 6, 6, pal.palaceWindowFill);
  rect(ctx, ox + 30, 20, 4, 4, pal.palaceWindowCore);
  rect(ctx, ox + 26, 25, 12, 2, pal.ironDark);

  // Asta + bandera
  rect(ctx, ox + 31, 1, 1, 10, pal.ironLight);
  rect(ctx, ox + 32, 1, 3, 4, pal.emerald);
  rect(ctx, ox + 35, 1, 3, 4, '#F8FAFC');
  rect(ctx, ox + 38, 1, 3, 4, '#DC2626');
  px(ctx, ox + 31, 0, pal.cyan);

  if (isChristmas) {
    const sLight = pal.christmas.snowLight;
    const sShadow = pal.christmas.snowShadow;
    rect(ctx, ox + 6, 7, 18, 2, sShadow);
    rect(ctx, ox + 7, 6, 16, 2, sLight);
    rect(ctx, ox + 40, 7, 18, 2, sShadow);
    rect(ctx, ox + 41, 6, 16, 2, sLight);

    rect(ctx, ox + 7, 29, 50, 1, pal.christmas.pineDark);
    [9, 13, 17, 22, 26, 31, 36, 40, 45, 49, 53].forEach((bx, idx) => {
      const by = idx % 2 === 0 ? 30 : 29;
      drawFestiveBulb(ctx, ox + bx, by, idx, frameIdx, pal.christmas.lightsMode);
    });
  }
};

export const createPalaceSprite = (pal, isChristmas = false) => {
  if (!isChristmas) {
    const { canvas, ctx } = makeCanvas(64, 48);
    drawPalaceFrame(ctx, pal, 0, false, 0);
    return toDataUrl(canvas);
  }
  const { canvas, ctx } = makeCanvas(128, 48);
  drawPalaceFrame(ctx, pal, 0, true, 0);
  drawPalaceFrame(ctx, pal, 64, true, 1);
  return toDataUrl(canvas);
};

export const createBlackMarketSheet = (pal, isChristmas = false) => {
  const { canvas, ctx } = makeCanvas(96, 44);
  const isBright = pal.isBrightTheme;

  for (let f = 0; f < 2; f++) {
    const ox = f * 48;
    rect(ctx, ox + 3, 38, 42, 5, isBright ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.5)');
    rect(ctx, ox + 4, 12, 40, 28, isBright ? '#334155' : '#171A21');
    rect(ctx, ox + 6, 14, 36, 25, isBright ? '#475569' : '#202530');
    rect(ctx, ox + 2, 8, 44, 5, isBright ? '#1E293B' : '#13151B');
    rect(ctx, ox + 4, 6, 40, 3, isBright ? '#334155' : '#272C36');
    rect(ctx, ox + 7, 23, 34, 4, pal.wallArch);
    rect(ctx, ox + 7, 26, 34, 1, pal.wallShadow);

    if (isChristmas) {
      rect(ctx, ox + 4, 6, 10, 2, pal.christmas.snowShadow);
      rect(ctx, ox + 5, 6, 8, 1, pal.christmas.snowLight);
      rect(ctx, ox + 34, 6, 10, 2, pal.christmas.snowShadow);
      rect(ctx, ox + 35, 6, 8, 1, pal.christmas.snowLight);
    }

    rect(ctx, ox + 17, 27, 14, 12, '#0B0C0F');
    rect(ctx, ox + 18, 28, 12, 11, '#12151C');
    rect(ctx, ox + 23, 29, 2, 9, f === 0 ? pal.cyanDeep : '#083344');

    rect(ctx, ox + 8, 32, 6, 6, '#5C3A21');
    rect(ctx, ox + 9, 33, 4, 1, '#7C4F2D');
    rect(ctx, ox + 34, 31, 6, 7, '#2A303C');
    rect(ctx, ox + 35, 32, 4, 1, pal.cyanDeep);

    const neonOn = f === 0;
    rect(ctx, ox + 10, 14, 28, 7, '#0D0E10');
    rect(ctx, ox + 10, 14, 28, 1, neonOn ? pal.cyan : pal.cyanDeep);
    rect(ctx, ox + 10, 20, 28, 1, neonOn ? pal.cyan : pal.cyanDeep);
    const letterColor = neonOn ? pal.cyan : '#1E4E5C';
    rect(ctx, ox + 13, 16, 2, 3, letterColor);
    rect(ctx, ox + 16, 16, 2, 3, letterColor);
    rect(ctx, ox + 20, 16, 4, 1, letterColor);
    rect(ctx, ox + 20, 18, 4, 1, letterColor);
    rect(ctx, ox + 27, 16, 2, 3, letterColor);
    rect(ctx, ox + 31, 16, 2, 3, letterColor);
    if (neonOn && !isBright) {
      rect(ctx, ox + 10, 21, 28, 2, 'rgba(103, 232, 249, 0.22)');
    }
  }

  return toDataUrl(canvas);
};

export const createPortalSheet = (pal) => {
  const { canvas, ctx } = makeCanvas(80, 44);

  for (let f = 0; f < 2; f++) {
    const ox = f * 40;
    rect(ctx, ox + 5, 38, 30, 5, pal.isBrightTheme ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.45)');
    rect(ctx, ox + 6, 35, 28, 5, pal.curbSide);
    rect(ctx, ox + 8, 34, 24, 4, pal.curbTop);

    rect(ctx, ox + 7, 10, 6, 25, pal.ironDark);
    rect(ctx, ox + 27, 10, 6, 25, pal.ironDark);
    rect(ctx, ox + 8, 11, 4, 23, pal.ironLight);
    rect(ctx, ox + 28, 11, 4, 23, pal.ironLight);

    rect(ctx, ox + 7, 6, 26, 6, pal.ironDark);
    rect(ctx, ox + 9, 4, 22, 4, pal.ironLight);
    rect(ctx, ox + 13, 6, 4, 2, f === 0 ? pal.cyan : pal.emerald);
    rect(ctx, ox + 23, 6, 4, 2, f === 0 ? pal.emerald : pal.cyan);
    rect(ctx, ox + 19, 5, 2, 3, '#E0F2FE');

    rect(ctx, ox + 13, 12, 14, 22, '#06262B');
    rect(ctx, ox + 14, 13, 12, 20, f === 0 ? '#0E4F5C' : '#084C41');
    rect(ctx, ox + 16, 15, 8, 16, f === 0 ? pal.cyan : pal.emerald);
    rect(ctx, ox + 18, 18, 4, 10, f === 0 ? '#CFFAFE' : '#A7F3D0');

    px(ctx, ox + 15, f === 0 ? 14 : 29, '#FFFFFF');
    px(ctx, ox + 24, f === 0 ? 28 : 16, '#FFFFFF');
  }

  return toDataUrl(canvas);
};

export const createTreeSprite = (pal, isChristmas = false) => {
  const { canvas, ctx } = makeCanvas(24, 32);

  rect(ctx, 5, 27, 14, 4, pal.isBrightTheme ? 'rgba(0,0,0,0.26)' : 'rgba(0,0,0,0.4)');
  rect(ctx, 10, 19, 4, 10, pal.treeTrunkDark);
  rect(ctx, 11, 19, 2, 9, pal.treeTrunkLight);

  rect(ctx, 4, 10, 16, 11, pal.treeLeafDark);
  rect(ctx, 2, 12, 20, 7, pal.treeLeafDark);
  rect(ctx, 4, 7, 16, 12, pal.treeLeafMid);
  rect(ctx, 6, 4, 12, 11, pal.treeLeafLight);
  rect(ctx, 7, 5, 5, 3, pal.treeLeafHighlight);
  px(ctx, 9, 6, pal.treeLeafSpark);
  px(ctx, 14, 9, pal.treeLeafHighlight);
  px(ctx, 6, 12, pal.treeLeafHighlight);

  if (isChristmas) {
    const sLight = pal.christmas.snowLight;
    const sShadow = pal.christmas.snowShadow;
    const sHigh = pal.christmas.snowHighlight;
    rect(ctx, 6, 4, 11, 3, sShadow);
    rect(ctx, 7, 4, 9, 2, sLight);
    rect(ctx, 8, 4, 4, 1, sHigh);
    rect(ctx, 4, 9, 5, 2, sShadow);
    rect(ctx, 5, 9, 3, 1, sLight);
    rect(ctx, 14, 8, 6, 2, sShadow);
    rect(ctx, 15, 8, 4, 1, sLight);
    px(ctx, 3, 13, sShadow);
    px(ctx, 19, 13, sShadow);
  }

  return toDataUrl(canvas);
};

export const createBenchSprite = (pal) => {
  const { canvas, ctx } = makeCanvas(24, 16);
  rect(ctx, 2, 12, 20, 3, pal.isBrightTheme ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.35)');
  rect(ctx, 3, 5, 2, 9, pal.ironDark);
  rect(ctx, 19, 5, 2, 9, pal.ironDark);
  rect(ctx, 4, 4, 16, 2, pal.wallBase);
  rect(ctx, 4, 7, 16, 2, pal.wallHighlight);
  rect(ctx, 3, 10, 18, 2, pal.wallBase);
  rect(ctx, 4, 10, 16, 1, pal.wallHighlight);
  return toDataUrl(canvas);
};

export const createLampSprite = (pal) => {
  const { canvas, ctx } = makeCanvas(16, 32);
  rect(ctx, 4, 28, 8, 3, pal.isBrightTheme ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.4)');
  rect(ctx, 6, 26, 4, 4, pal.ironDark);
  rect(ctx, 7, 10, 2, 18, pal.ironDark);
  rect(ctx, 7, 11, 1, 15, pal.ironLight);
  rect(ctx, 5, 5, 6, 6, pal.ironDark);
  rect(ctx, 6, 6, 4, 4, pal.lampGlow);
  rect(ctx, 7, 7, 2, 2, pal.lampCore);
  rect(ctx, 4, 4, 8, 1, pal.ironLight);
  rect(ctx, 6, 3, 4, 1, pal.ironDark);
  px(ctx, 7, 2, pal.ironLight);
  return toDataUrl(canvas);
};

export const createLampHaloSprite = (pal) => {
  const { canvas, ctx } = makeCanvas(48, 48);
  const grad = ctx.createRadialGradient(24, 24, 2, 24, 24, 24);
  grad.addColorStop(0, pal.haloInner || 'rgba(253, 230, 138, 0.34)');
  grad.addColorStop(0.45, pal.haloMid || 'rgba(245, 158, 11, 0.16)');
  grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 48, 48);
  return toDataUrl(canvas);
};

export const buildBuildingSpriteJobs = (k, pal, isChristmas = false) => [
  isChristmas
    ? loadCanvasSprite(k, 'prop_kiosk', createKioskSprite(pal, true), {
        sliceX: 2,
        anims: { festive: { from: 0, to: 1, loop: true, speed: 2 } },
      })
    : loadCanvasSprite(k, 'prop_kiosk', createKioskSprite(pal, false)),
  isChristmas
    ? loadCanvasSprite(k, 'prop_palace', createPalaceSprite(pal, true), {
        sliceX: 2,
        anims: { festive: { from: 0, to: 1, loop: true, speed: 2 } },
      })
    : loadCanvasSprite(k, 'prop_palace', createPalaceSprite(pal, false)),
  loadCanvasSprite(k, 'prop_blackmarket', createBlackMarketSheet(pal, isChristmas), {
    sliceX: 2,
    anims: { neon: { from: 0, to: 1, loop: true, speed: 2 } },
  }),
  loadCanvasSprite(k, 'prop_portal', createPortalSheet(pal), {
    sliceX: 2,
    anims: { pulse: { from: 0, to: 1, loop: true, speed: 4 } },
  }),
  loadCanvasSprite(k, 'prop_tree', createTreeSprite(pal, isChristmas)),
  loadCanvasSprite(k, 'prop_bench', createBenchSprite(pal)),
  loadCanvasSprite(k, 'prop_lamp', createLampSprite(pal)),
];

export const buildLampHaloJob = (k, pal) =>
  pal.lampLit ? [loadCanvasSprite(k, 'fx_lamp_halo', createLampHaloSprite(pal))] : [];
