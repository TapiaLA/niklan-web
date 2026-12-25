import { getThemePalette } from './palette';

// Siempre usar document.createElement('canvas') — OffscreenCanvas no existe en Safari iOS 15
const makeCanvas = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo crear contexto 2D para generar sprites.');
  }
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
};

const rect = (ctx, x, y, w, h, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
};

const px = (ctx, x, y, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
};

// ============================================================================
// 1. TERRENO (16x16) + VARIANTES DE NIEVE POR ZONA TÉRMICA (Navidad)
// ============================================================================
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

const createCobbleTile = (pal, variant = 0, snowZone = 'none') => {
  const { canvas, ctx } = makeCanvas(16, 16);
  drawCobbleBase(ctx, pal, variant);

  if (snowZone === 'melted') {
    // Zona derretida (d <= 1.8): sin nieve, con leve brillo húmedo
    const wet = pal.christmas.wetSheen;
    rect(ctx, 2, 2, 3, 1, wet);
    rect(ctx, 9, 10, 4, 1, wet);
    px(ctx, 4, 11, wet);
    px(ctx, 12, 3, wet);
  } else if (snowZone === 'transition') {
    // Zona de transición (1.8 < d <= 3.1): pequeños parches irregulares en esquinas y juntas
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
    // Zona fría (d > 3.1): acumulación de nieve conservando juntas y vetas debajo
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

  return canvas.toDataURL('image/png');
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

const createGrassTile = (pal, withFlowers = false, snowZone = 'none') => {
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
    // Mayor acumulación en pasto frío dejando asomar briznas de pasto debajo
    const sLight = pal.christmas.snowLight;
    const sShadow = pal.christmas.snowShadow;
    const sHigh = pal.christmas.snowHighlight;
    rect(ctx, 0, 0, 16, 16, sShadow);
    rect(ctx, 1, 0, 14, 13, sLight);
    rect(ctx, 2, 1, 6, 4, sHigh);
    rect(ctx, 8, 6, 6, 4, sHigh);
    rect(ctx, 1, 11, 5, 3, sHigh);
    // Briznas del terreno asomando entre la nieve para no quedar plano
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

  return canvas.toDataURL('image/png');
};

const createCurbTile = (pal, snowZone = 'none') => {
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

  return canvas.toDataURL('image/png');
};

const createWaterSheet = (pal) => {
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
  return canvas.toDataURL('image/png');
};

const createArenaFloorTile = (pal) => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 0, 0, 16, 16, pal.arenaGrout);
  rect(ctx, 1, 1, 14, 14, pal.arenaFloor);
  rect(ctx, 1, 1, 14, 1, pal.arenaFloorHighlight);
  px(ctx, 2, 2, pal.arenaFloorAccent);
  px(ctx, 13, 13, pal.arenaGrout);
  return canvas.toDataURL('image/png');
};

const createArenaWallTile = (pal) => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 0, 0, 16, 16, pal.roofShadow);
  rect(ctx, 1, 1, 14, 14, pal.wallShadow);
  rect(ctx, 1, 1, 14, 5, pal.roofBase);
  rect(ctx, 1, 1, 14, 1, pal.roofHighlight);
  rect(ctx, 2, 7, 12, 1, pal.cyanDeep);
  px(ctx, 7, 7, pal.cyan);
  px(ctx, 8, 7, pal.cyan);
  return canvas.toDataURL('image/png');
};

const BULB_PALETTE_LIT = ['#EF4444', '#FDE68A', '#67E8F9', '#10B981'];
const BULB_PALETTE_DIM = ['#B91C1C', '#D97706', '#0891B2', '#059669'];
const BULB_PALETTE_DAY = ['#DC2626', '#CA8A04', '#0284C7', '#16A34A'];

const drawFestiveBulb = (ctx, x, y, colorIdx, frameIdx, lightsMode) => {
  const activeColor =
    lightsMode === 'off'
      ? BULB_PALETTE_DAY[colorIdx % 4]
      : lightsMode === 'dim'
        ? BULB_PALETTE_DIM[colorIdx % 4]
        : BULB_PALETTE_LIT[colorIdx % 4];

  const isTwinkleOn = (colorIdx + frameIdx) % 2 === 0;

  if ((lightsMode === 'warm' || lightsMode === 'bright') && isTwinkleOn) {
    // Halo sutil alrededor del foco encendido
    rect(
      ctx,
      x - 1,
      y - 1,
      3,
      3,
      lightsMode === 'bright' ? 'rgba(253, 230, 138, 0.28)' : 'rgba(251, 146, 60, 0.22)'
    );
  }

  px(ctx, x, y, isTwinkleOn || lightsMode === 'off' ? activeColor : BULB_PALETTE_DIM[colorIdx % 4]);
};

// ============================================================================
// 2. ARQUITECTURA 3/4 Y PROPS COLONIAL-TECH
// ============================================================================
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

  // Lámpara interior (encendida de noche/atardecer, cristal apagado de día)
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
    // Nieve parcial en los bordes de la cúpula (despejada justo alrededor del farolito cálido superior)
    rect(ctx, ox + 6, 13, 11, 2, sShadow);
    rect(ctx, ox + 7, 13, 9, 1, sLight);
    rect(ctx, ox + 31, 13, 11, 2, sShadow);
    rect(ctx, ox + 32, 13, 9, 1, sLight);
    rect(ctx, ox + 10, 10, 8, 1, sLight);
    rect(ctx, ox + 30, 10, 8, 1, sLight);

    // Guirnalda y luces navideñas en el alero del Kiosco
    rect(ctx, ox + 6, 16, 36, 1, pal.christmas.pineDark);
    const bulbPositions = [7, 11, 15, 19, 24, 29, 33, 37, 40];
    bulbPositions.forEach((bx, idx) => {
      drawFestiveBulb(ctx, ox + bx, 17, idx, frameIdx, pal.christmas.lightsMode);
    });
  }
};

const createKioskSprite = (pal, isChristmas = false) => {
  if (!isChristmas) {
    const { canvas, ctx } = makeCanvas(48, 48);
    drawKioskFrame(ctx, pal, 0, false, 0);
    return canvas.toDataURL('image/png');
  }
  const { canvas, ctx } = makeCanvas(96, 48);
  drawKioskFrame(ctx, pal, 0, true, 0);
  drawKioskFrame(ctx, pal, 48, true, 1);
  return canvas.toDataURL('image/png');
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
    // Nieve parcial en bordes superiores del techo (despejada sobre el balcón cálido central)
    rect(ctx, ox + 6, 7, 18, 2, sShadow);
    rect(ctx, ox + 7, 6, 16, 2, sLight);
    rect(ctx, ox + 40, 7, 18, 2, sShadow);
    rect(ctx, ox + 41, 6, 16, 2, sLight);

    // Guirnaldas y luces navideñas sobre los arcos coloniales de planta baja
    rect(ctx, ox + 7, 29, 50, 1, pal.christmas.pineDark);
    const archBulbs = [9, 13, 17, 22, 26, 31, 36, 40, 45, 49, 53];
    archBulbs.forEach((bx, idx) => {
      const by = idx % 2 === 0 ? 30 : 29;
      drawFestiveBulb(ctx, ox + bx, by, idx, frameIdx, pal.christmas.lightsMode);
    });
  }
};

const createPalaceSprite = (pal, isChristmas = false) => {
  if (!isChristmas) {
    const { canvas, ctx } = makeCanvas(64, 48);
    drawPalaceFrame(ctx, pal, 0, false, 0);
    return canvas.toDataURL('image/png');
  }
  const { canvas, ctx } = makeCanvas(128, 48);
  drawPalaceFrame(ctx, pal, 0, true, 0);
  drawPalaceFrame(ctx, pal, 64, true, 1);
  return canvas.toDataURL('image/png');
};

const createBlackMarketSheet = (pal, isChristmas = false) => {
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
      // Nieve en extremos del techo (despejada sobre el letrero neón cálido)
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

    // Letrero neón cian parpadeante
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

  return canvas.toDataURL('image/png');
};

const createPortalSheet = (pal) => {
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

  return canvas.toDataURL('image/png');
};

const createTreeSprite = (pal, isChristmas = false) => {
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
    // Copos y nieve acumulada en las ramas superiores del árbol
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

  return canvas.toDataURL('image/png');
};

// Pino de Navidad pixel-art (32x48 x 2 frames parpadeantes)
const createChristmasTreeSheet = (pal) => {
  const { canvas, ctx } = makeCanvas(64, 48);
  const c = pal.christmas;

  for (let f = 0; f < 2; f++) {
    const ox = f * 32;
    // Sombra
    rect(ctx, ox + 5, 42, 22, 5, pal.isBrightTheme ? 'rgba(0,0,0,0.26)' : 'rgba(0,0,0,0.45)');
    // Tronco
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

  return canvas.toDataURL('image/png');
};

// Muñeco de nieve chibi (16x24) con bufanda y nariz naranja
const createSnowmanSprite = (pal) => {
  const { canvas, ctx } = makeCanvas(16, 24);
  const c = pal.christmas;

  // Sombra ovalada
  rect(ctx, 3, 20, 10, 3, pal.isBrightTheme ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.38)');

  // Bola inferior
  rect(ctx, 4, 13, 8, 8, c.snowShadow);
  rect(ctx, 3, 15, 10, 5, c.snowShadow);
  rect(ctx, 4, 13, 7, 7, c.snowLight);
  rect(ctx, 5, 14, 4, 3, c.snowHighlight);

  // Botones de carbón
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

  return canvas.toDataURL('image/png');
};

const createBenchSprite = (pal) => {
  const { canvas, ctx } = makeCanvas(24, 16);
  rect(ctx, 2, 12, 20, 3, pal.isBrightTheme ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.35)');
  rect(ctx, 3, 5, 2, 9, pal.ironDark);
  rect(ctx, 19, 5, 2, 9, pal.ironDark);
  rect(ctx, 4, 4, 16, 2, pal.wallBase);
  rect(ctx, 4, 7, 16, 2, pal.wallHighlight);
  rect(ctx, 3, 10, 18, 2, pal.wallBase);
  rect(ctx, 4, 10, 16, 1, pal.wallHighlight);
  return canvas.toDataURL('image/png');
};

const createLampSprite = (pal) => {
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
  return canvas.toDataURL('image/png');
};

const createLampHaloSprite = (pal) => {
  const { canvas, ctx } = makeCanvas(48, 48);
  const grad = ctx.createRadialGradient(24, 24, 2, 24, 24, 24);
  grad.addColorStop(0, pal.haloInner || 'rgba(253, 230, 138, 0.34)');
  grad.addColorStop(0.45, pal.haloMid || 'rgba(245, 158, 11, 0.16)');
  grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 48, 48);
  return canvas.toDataURL('image/png');
};

// ============================================================================
// 3. PERSONAJE CHIBI (16x24, 4 direcciones x 4 frames)
// ============================================================================
const createPlayerSheet = (pal, cloakTheme) => {
  const { canvas, ctx } = makeCanvas(64, 96);

  const drawFrame = (dir, frameIdx, ox, oy) => {
    const step = frameIdx === 1 ? -1 : frameIdx === 3 ? 1 : 0;
    const bob = frameIdx === 1 || frameIdx === 3 ? -1 : 0;

    rect(ctx, ox + 4, oy + 21, 8, 2, 'rgba(0,0,0,0.4)');
    rect(ctx, ox + 5, oy + 20, 6, 4, 'rgba(0,0,0,0.2)');

    const leftLegY = oy + 18 + (step === -1 ? -1 : 0);
    const rightLegY = oy + 18 + (step === 1 ? -1 : 0);
    if (dir === 'left' || dir === 'right') {
      rect(ctx, ox + 6 + step, oy + 18, 3, 4, pal.pants);
      rect(ctx, ox + 6 + step, oy + 21, 3, 1, pal.boots);
      rect(ctx, ox + 7 - step, oy + 18, 3, 4, pal.pants);
      rect(ctx, ox + 7 - step, oy + 21, 3, 1, pal.boots);
    } else {
      rect(ctx, ox + 5, leftLegY, 3, 4, pal.pants);
      rect(ctx, ox + 5, leftLegY + 3, 3, 1, pal.boots);
      rect(ctx, ox + 8, rightLegY, 3, 4, pal.pants);
      rect(ctx, ox + 8, rightLegY + 3, 3, 1, pal.boots);
    }

    const ty = oy + 11 + bob;
    rect(ctx, ox + 4, ty, 8, 8, cloakTheme.shadow);
    rect(ctx, ox + 5, ty, 6, 7, cloakTheme.primary);
    rect(ctx, ox + 5, ty, 6, 1, cloakTheme.trim);
    rect(ctx, ox + 5, ty + 6, 6, 1, cloakTheme.trim);

    if (dir === 'down' || dir === 'up') {
      rect(ctx, ox + 3, ty + 1 + (step === 1 ? 1 : 0), 2, 5, cloakTheme.shadow);
      rect(ctx, ox + 11, ty + 1 + (step === -1 ? 1 : 0), 2, 5, cloakTheme.shadow);
      px(ctx, ox + 3, ty + 6 + (step === 1 ? 1 : 0), pal.skin);
      px(ctx, ox + 12, ty + 6 + (step === -1 ? 1 : 0), pal.skin);
    } else if (dir === 'left') {
      rect(ctx, ox + 6, ty + 2, 3, 5, cloakTheme.shadow);
      px(ctx, ox + 6, ty + 6, pal.skin);
    } else {
      rect(ctx, ox + 7, ty + 2, 3, 5, cloakTheme.shadow);
      px(ctx, ox + 9, ty + 6, pal.skin);
    }

    if (dir === 'down') {
      rect(ctx, ox + 7, ty + 1, 2, 5, '#11141A');
      px(ctx, ox + 7, ty + 2, cloakTheme.glow);
    } else if (dir === 'up') {
      rect(ctx, ox + 4, ty + 1, 8, 7, cloakTheme.primary);
      rect(ctx, ox + 5, ty + 6, 6, 1, cloakTheme.trim);
    }

    const hy = oy + 2 + bob;
    rect(ctx, ox + 4, hy + 1, 8, 8, pal.skin);
    rect(ctx, ox + 4, hy + 8, 8, 1, pal.skinShadow);

    rect(ctx, ox + 3, hy + 1, 10, 3, pal.hair);
    rect(ctx, ox + 4, hy, 8, 2, pal.hair);
    rect(ctx, ox + 5, hy + 1, 4, 1, pal.hairShine);

    if (dir === 'down') {
      px(ctx, ox + 4, hy + 4, pal.hair);
      px(ctx, ox + 11, hy + 4, pal.hair);
      rect(ctx, ox + 5, hy + 5, 2, 2, '#11141A');
      rect(ctx, ox + 9, hy + 5, 2, 2, '#11141A');
      px(ctx, ox + 5, hy + 5, '#FFFFFF');
      px(ctx, ox + 9, hy + 5, '#FFFFFF');
    } else if (dir === 'up') {
      rect(ctx, ox + 3, hy + 2, 10, 7, pal.hair);
      rect(ctx, ox + 5, hy + 2, 6, 2, pal.hairShine);
    } else if (dir === 'left') {
      rect(ctx, ox + 7, hy + 2, 6, 6, pal.hair);
      rect(ctx, ox + 5, hy + 5, 2, 2, '#11141A');
      px(ctx, ox + 5, hy + 5, '#FFFFFF');
    } else {
      rect(ctx, ox + 3, hy + 2, 6, 6, pal.hair);
      rect(ctx, ox + 9, hy + 5, 2, 2, '#11141A');
      px(ctx, ox + 10, hy + 5, '#FFFFFF');
    }
  };

  const dirs = ['down', 'up', 'left', 'right'];
  dirs.forEach((dir, rowIdx) => {
    for (let colIdx = 0; colIdx < 4; colIdx++) {
      drawFrame(dir, colIdx, colIdx * 16, rowIdx * 24);
    }
  });

  return canvas.toDataURL('image/png');
};

// ============================================================================
// 4. MASCOTA ACOMPAÑANTE (16x16, 2 frames de brinco)
// ============================================================================
const createPetSheet = (pal, species = 'owl') => {
  const { canvas, ctx } = makeCanvas(32, 16);

  for (let f = 0; f < 2; f++) {
    const ox = f * 16;
    const hop = f === 1 ? -1 : 0;

    rect(ctx, ox + 4, 13, 8, 2, 'rgba(0,0,0,0.36)');

    if (species === 'crow') {
      rect(ctx, ox + 5, 6 + hop, 6, 6, '#181B24');
      rect(ctx, ox + 4, 7 + hop, 8, 4, '#242938');
      rect(ctx, ox + 6, 4 + hop, 5, 4, '#181B24');
      rect(ctx, ox + 11, 5 + hop, 2, 2, '#F59E0B');
      px(ctx, ox + 9, 5 + hop, '#67E8F9');
      px(ctx, ox + 6, 12, '#F59E0B');
      px(ctx, ox + 9, 12, '#F59E0B');
    } else if (species === 'cat') {
      rect(ctx, ox + 4, 7 + hop, 8, 5, '#2E3440');
      rect(ctx, ox + 5, 4 + hop, 6, 5, '#3B4252');
      px(ctx, ox + 5, 3 + hop, '#3B4252');
      px(ctx, ox + 10, 3 + hop, '#3B4252');
      rect(ctx, ox + 5, 8 + hop, 6, 1, pal.cyan);
      px(ctx, ox + 6, 6 + hop, '#FDE68A');
      px(ctx, ox + 9, 6 + hop, '#FDE68A');
      rect(ctx, ox + 12, 7 + hop, 2, 3, '#2E3440');
      px(ctx, ox + 13, 6 + hop, '#3B4252');
    } else {
      rect(ctx, ox + 4, 5 + hop, 8, 7, '#2A3342');
      rect(ctx, ox + 5, 7 + hop, 6, 4, '#434F63');
      px(ctx, ox + 4, 4 + hop, '#2A3342');
      px(ctx, ox + 11, 4 + hop, '#2A3342');
      rect(ctx, ox + 5, 6 + hop, 2, 2, '#FDE68A');
      rect(ctx, ox + 9, 6 + hop, 2, 2, '#FDE68A');
      px(ctx, ox + 6, 7 + hop, '#0D0E10');
      px(ctx, ox + 9, 7 + hop, '#0D0E10');
      px(ctx, ox + 7, 8 + hop, '#F59E0B');
      px(ctx, ox + 8, 8 + hop, '#F59E0B');
      rect(ctx, ox + 3, 7 + hop, 1, 3, pal.cyanDeep);
      rect(ctx, ox + 12, 7 + hop, 1, 3, pal.cyanDeep);
    }
  }

  return canvas.toDataURL('image/png');
};

// ============================================================================
// 5. ELEMENTOS DE ARCADE (Meowl Coin giratoria + Patrulla Sombría)
// ============================================================================
const createCoinSheet = (pal) => {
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

  return canvas.toDataURL('image/png');
};

const createEnemySheet = (pal) => {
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

  return canvas.toDataURL('image/png');
};

// ============================================================================
// CARGADOR PRINCIPAL EN KAPLAY (parametrizado por tema 4 fases + temporada)
// ============================================================================
export const loadAllSprites = async (
  k,
  { cloakTheme, petSpecies, theme = 'night', season = 'none' }
) => {
  const pal = getThemePalette(theme);
  const isChristmas = season === 'christmas';

  const jobs = [
    k.loadSprite('tile_cobble_a', createCobbleTile(pal, 0, 'none')),
    k.loadSprite('tile_cobble_b', createCobbleTile(pal, 1, 'none')),
    k.loadSprite('tile_grass_a', createGrassTile(pal, false, 'none')),
    k.loadSprite('tile_grass_b', createGrassTile(pal, true, 'none')),
    k.loadSprite('tile_curb', createCurbTile(pal, 'none')),
    k.loadSprite('tile_fountain_water', createWaterSheet(pal), {
      sliceX: 2,
      anims: { flow: { from: 0, to: 1, loop: true, speed: 3 } },
    }),
    k.loadSprite('tile_arena_floor', createArenaFloorTile(pal)),
    k.loadSprite('tile_arena_wall', createArenaWallTile(pal)),

    isChristmas
      ? k.loadSprite('prop_kiosk', createKioskSprite(pal, true), {
          sliceX: 2,
          anims: { festive: { from: 0, to: 1, loop: true, speed: 2 } },
        })
      : k.loadSprite('prop_kiosk', createKioskSprite(pal, false)),

    isChristmas
      ? k.loadSprite('prop_palace', createPalaceSprite(pal, true), {
          sliceX: 2,
          anims: { festive: { from: 0, to: 1, loop: true, speed: 2 } },
        })
      : k.loadSprite('prop_palace', createPalaceSprite(pal, false)),

    k.loadSprite('prop_blackmarket', createBlackMarketSheet(pal, isChristmas), {
      sliceX: 2,
      anims: { neon: { from: 0, to: 1, loop: true, speed: 2 } },
    }),
    k.loadSprite('prop_portal', createPortalSheet(pal), {
      sliceX: 2,
      anims: { pulse: { from: 0, to: 1, loop: true, speed: 4 } },
    }),
    k.loadSprite('prop_tree', createTreeSprite(pal, isChristmas)),
    k.loadSprite('prop_bench', createBenchSprite(pal)),
    k.loadSprite('prop_lamp', createLampSprite(pal)),

    k.loadSprite('player_sheet', createPlayerSheet(pal, cloakTheme), {
      sliceX: 4,
      sliceY: 4,
      anims: {
        idle_down: 0,
        walk_down: { from: 0, to: 3, loop: true, speed: 7 },
        idle_up: 4,
        walk_up: { from: 4, to: 7, loop: true, speed: 7 },
        idle_left: 8,
        walk_left: { from: 8, to: 11, loop: true, speed: 7 },
        idle_right: 12,
        walk_right: { from: 12, to: 15, loop: true, speed: 7 },
      },
    }),

    k.loadSprite('arcade_coin', createCoinSheet(pal), {
      sliceX: 4,
      anims: { spin: { from: 0, to: 3, loop: true, speed: 6 } },
    }),
    k.loadSprite('arcade_enemy', createEnemySheet(pal), {
      sliceX: 2,
      anims: { float: { from: 0, to: 1, loop: true, speed: 5 } },
    }),
  ];

  // Sprites adicionales de Temporada de Navidad (zonas térmicas, pino y muñecos)
  if (isChristmas) {
    jobs.push(
      k.loadSprite('tile_cobble_melted_a', createCobbleTile(pal, 0, 'melted')),
      k.loadSprite('tile_cobble_melted_b', createCobbleTile(pal, 1, 'melted')),
      k.loadSprite('tile_cobble_trans_a', createCobbleTile(pal, 0, 'transition')),
      k.loadSprite('tile_cobble_trans_b', createCobbleTile(pal, 1, 'transition')),
      k.loadSprite('tile_cobble_cold_a', createCobbleTile(pal, 0, 'cold')),
      k.loadSprite('tile_cobble_cold_b', createCobbleTile(pal, 1, 'cold')),
      k.loadSprite('tile_grass_trans_a', createGrassTile(pal, false, 'transition')),
      k.loadSprite('tile_grass_trans_b', createGrassTile(pal, true, 'transition')),
      k.loadSprite('tile_grass_cold_a', createGrassTile(pal, false, 'cold')),
      k.loadSprite('tile_grass_cold_b', createGrassTile(pal, true, 'cold')),
      k.loadSprite('tile_curb_trans', createCurbTile(pal, 'transition')),
      k.loadSprite('tile_curb_cold', createCurbTile(pal, 'cold')),
      k.loadSprite('prop_christmas_tree', createChristmasTreeSheet(pal), {
        sliceX: 2,
        anims: { twinkle: { from: 0, to: 1, loop: true, speed: 2 } },
      }),
      k.loadSprite('prop_snowman', createSnowmanSprite(pal))
    );
  }

  // Halo cálido solo cuando los faroles están encendidos (Atardecer y Noche)
  if (pal.lampLit) {
    jobs.push(k.loadSprite('fx_lamp_halo', createLampHaloSprite(pal)));
  }

  if (petSpecies) {
    jobs.push(
      k.loadSprite('pet_sheet', createPetSheet(pal, petSpecies), {
        sliceX: 2,
        anims: { hop: { from: 0, to: 1, loop: true, speed: 5 } },
      })
    );
  }

  await Promise.all(jobs);
};
