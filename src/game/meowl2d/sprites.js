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
// 1. TERRENO (16x16)
// ============================================================================
const createCobbleTile = (pal, variant = 0) => {
  const { canvas, ctx } = makeCanvas(16, 16);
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

  return canvas.toDataURL('image/png');
};

const createGrassTile = (pal, withFlowers = false) => {
  const { canvas, ctx } = makeCanvas(16, 16);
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

  return canvas.toDataURL('image/png');
};

const createCurbTile = (pal) => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 0, 0, 16, 16, pal.curbSide);
  rect(ctx, 1, 1, 14, 13, pal.curbTop);
  rect(ctx, 2, 2, 12, 10, pal.cobbleVein);
  rect(ctx, 2, 2, 12, 1, pal.curbHighlight);
  px(ctx, 7, 1, pal.cobbleGrout);
  px(ctx, 7, 13, pal.cobbleGrout);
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

// ============================================================================
// 2. ARQUITECTURA 3/4 Y PROPS COLONIAL-TECH
// ============================================================================
const createKioskSprite = (pal) => {
  const { canvas, ctx } = makeCanvas(48, 48);

  rect(ctx, 4, 38, 40, 8, pal.isBrightTheme ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.45)');

  // Base octogonal de piedra / cantera colonial
  rect(ctx, 6, 33, 36, 10, pal.curbSide);
  rect(ctx, 8, 31, 32, 10, pal.curbTop);
  rect(ctx, 10, 32, 28, 7, pal.cobbleBase);
  rect(ctx, 19, 38, 10, 5, pal.cobbleVein);
  rect(ctx, 20, 40, 8, 1, pal.cobbleGrout);
  rect(ctx, 20, 42, 8, 1, pal.cobbleGrout);

  // Barandal de hierro forjado
  rect(ctx, 9, 27, 30, 2, pal.ironDark);
  for (let x = 10; x <= 38; x += 3) {
    rect(ctx, x, 27, 1, 5, pal.ironLight);
  }

  // Columnas
  [10, 19, 28, 37].forEach((x) => {
    rect(ctx, x, 16, 2, 16, pal.ironDark);
    rect(ctx, x, 16, 1, 15, pal.ironLight);
  });

  // Lámpara interior (encendida de noche, cristal apagado de día)
  if (pal.lampLit) {
    rect(ctx, 21, 18, 6, 4, 'rgba(245, 158, 11, 0.35)');
  }
  rect(ctx, 23, 18, 2, 3, pal.lampGlow);
  px(ctx, 23, 19, pal.lampCore);

  // Cúpula colonial de teja
  rect(ctx, 4, 15, 40, 3, pal.roofShadow);
  rect(ctx, 6, 13, 36, 3, pal.roofBase);
  rect(ctx, 9, 10, 30, 3, pal.roofHighlight);
  rect(ctx, 13, 7, 22, 3, pal.roofBase);
  rect(ctx, 17, 5, 14, 2, pal.roofHighlight);
  rect(ctx, 21, 3, 6, 2, pal.ironLight);
  rect(ctx, 23, 1, 2, 3, pal.lampLit ? pal.lampGlow : pal.ironLight);
  px(ctx, 23, 1, pal.lampLit ? pal.lampCore : pal.cyan);

  return canvas.toDataURL('image/png');
};

const createPalaceSprite = (pal) => {
  const { canvas, ctx } = makeCanvas(64, 48);

  rect(ctx, 3, 42, 58, 5, pal.isBrightTheme ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.45)');

  // Muros coloniales terracota
  rect(ctx, 4, 15, 56, 29, pal.wallShadow);
  rect(ctx, 6, 16, 52, 27, pal.wallBase);
  rect(ctx, 4, 14, 56, 2, pal.wallHighlight);
  rect(ctx, 4, 27, 56, 2, pal.wallShadow);

  // Techo de teja
  rect(ctx, 2, 11, 60, 4, pal.roofBase);
  rect(ctx, 4, 8, 56, 3, pal.roofHighlight);
  rect(ctx, 8, 6, 48, 2, pal.roofShadow);
  for (let x = 6; x < 58; x += 4) {
    rect(ctx, x, 9, 2, 4, pal.roofShadow);
  }

  // Arcos planta baja
  [9, 21, 35, 47].forEach((ax) => {
    rect(ctx, ax, 32, 8, 11, pal.wallArch);
    rect(ctx, ax + 1, 31, 6, 2, pal.wallArch);
    rect(ctx, ax + 2, 34, 4, 5, pal.palaceArchGlow);
  });

  // Puerta principal central
  rect(ctx, 28, 30, 8, 13, pal.wallArch);
  rect(ctx, 29, 31, 6, 12, pal.isBrightTheme ? '#613424' : '#3A231D');
  px(ctx, 30, 36, pal.lampLit ? pal.lampGlow : '#F59E0B');
  px(ctx, 33, 36, pal.lampLit ? pal.lampGlow : '#F59E0B');

  // Ventanas planta alta
  [10, 21, 35, 46].forEach((wx) => {
    rect(ctx, wx, 19, 7, 7, pal.wallArch);
    rect(ctx, wx + 1, 20, 5, 5, pal.palaceWindowFill);
    rect(ctx, wx + 2, 21, 3, 3, pal.palaceWindowCore);
    rect(ctx, wx - 1, 25, 9, 2, pal.ironDark);
  });

  // Balcón central
  rect(ctx, 27, 17, 10, 10, pal.wallHighlight);
  rect(ctx, 29, 19, 6, 6, pal.palaceWindowFill);
  rect(ctx, 30, 20, 4, 4, pal.palaceWindowCore);
  rect(ctx, 26, 25, 12, 2, pal.ironDark);

  // Asta + bandera
  rect(ctx, 31, 1, 1, 10, pal.ironLight);
  rect(ctx, 32, 1, 3, 4, pal.emerald);
  rect(ctx, 35, 1, 3, 4, '#F8FAFC');
  rect(ctx, 38, 1, 3, 4, '#DC2626');
  px(ctx, 31, 0, pal.cyan);

  return canvas.toDataURL('image/png');
};

const createBlackMarketSheet = (pal) => {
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

const createTreeSprite = (pal) => {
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
// CARGADOR PRINCIPAL EN KAPLAY (parametrizado por tema day / night)
// ============================================================================
export const loadAllSprites = async (k, { cloakTheme, petSpecies, theme = 'night' }) => {
  const pal = getThemePalette(theme);

  const jobs = [
    k.loadSprite('tile_cobble_a', createCobbleTile(pal, 0)),
    k.loadSprite('tile_cobble_b', createCobbleTile(pal, 1)),
    k.loadSprite('tile_grass_a', createGrassTile(pal, false)),
    k.loadSprite('tile_grass_b', createGrassTile(pal, true)),
    k.loadSprite('tile_curb', createCurbTile(pal)),
    k.loadSprite('tile_fountain_water', createWaterSheet(pal), {
      sliceX: 2,
      anims: { flow: { from: 0, to: 1, loop: true, speed: 3 } },
    }),
    k.loadSprite('tile_arena_floor', createArenaFloorTile(pal)),
    k.loadSprite('tile_arena_wall', createArenaWallTile(pal)),

    k.loadSprite('prop_kiosk', createKioskSprite(pal)),
    k.loadSprite('prop_palace', createPalaceSprite(pal)),
    k.loadSprite('prop_blackmarket', createBlackMarketSheet(pal), {
      sliceX: 2,
      anims: { neon: { from: 0, to: 1, loop: true, speed: 2 } },
    }),
    k.loadSprite('prop_portal', createPortalSheet(pal), {
      sliceX: 2,
      anims: { pulse: { from: 0, to: 1, loop: true, speed: 4 } },
    }),
    k.loadSprite('prop_tree', createTreeSprite(pal)),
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
