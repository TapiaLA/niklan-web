import { PALETTE } from './palette';

const makeCanvas = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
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
const createCobbleTile = (variant = 0) => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 0, 0, 16, 16, PALETTE.cobbleGrout);

  // Bloques de adoquín irregulares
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
    rect(ctx, x, y, w, h, PALETTE.cobbleBase);
    // Veta superior/izquierda
    rect(ctx, x, y, w - 1, 1, PALETTE.cobbleVein);
    if ((idx + variant) % 2 === 0 && w > 3) {
      px(ctx, x + 1, y + 2, PALETTE.cobbleVein);
    }
  });

  return canvas.toDataURL();
};

const createGrassTile = (withFlowers = false) => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 0, 0, 16, 16, PALETTE.grassBase);

  // Sombras y briznas nocturnas
  const deepSpots = [
    [1, 2],
    [7, 4],
    [12, 1],
    [3, 10],
    [10, 12],
    [14, 9],
  ];
  deepSpots.forEach(([x, y]) => rect(ctx, x, y, 2, 1, PALETTE.grassDeep));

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
  blades.forEach(([x, y]) => px(ctx, x, y, PALETTE.grassBlade));

  if (withFlowers) {
    // Flores diminutas cian y ámbar
    px(ctx, 4, 5, PALETTE.cyan);
    px(ctx, 4, 6, PALETTE.grassBlade);
    px(ctx, 11, 10, PALETTE.lampGlow);
    px(ctx, 12, 10, PALETTE.lampCore);
    px(ctx, 11, 11, PALETTE.grassBlade);
  }

  return canvas.toDataURL();
};

const createCurbTile = () => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 0, 0, 16, 16, PALETTE.curbSide);
  rect(ctx, 1, 1, 14, 13, PALETTE.curbTop);
  rect(ctx, 2, 2, 12, 10, PALETTE.cobbleVein);
  rect(ctx, 2, 2, 12, 1, '#3E4656');
  px(ctx, 7, 1, PALETTE.cobbleGrout);
  px(ctx, 7, 13, PALETTE.cobbleGrout);
  return canvas.toDataURL();
};

const createWaterSheet = () => {
  const { canvas, ctx } = makeCanvas(32, 16);
  for (let f = 0; f < 2; f++) {
    const ox = f * 16;
    rect(ctx, ox, 0, 16, 16, PALETTE.waterDark);
    rect(ctx, ox + 1, 1, 14, 14, PALETTE.waterMid);
    // Ondas animadas
    const shift = f * 3;
    rect(ctx, ox + ((2 + shift) % 11) + 1, 4, 4, 1, PALETTE.waterShine);
    rect(ctx, ox + ((7 - shift + 11) % 11) + 1, 9, 4, 1, PALETTE.waterShine);
    px(ctx, ox + ((5 + shift) % 12) + 2, 12, '#A5F3FC');
  }
  return canvas.toDataURL();
};

const createArenaFloorTile = () => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 0, 0, 16, 16, '#101217');
  rect(ctx, 1, 1, 14, 14, '#161921');
  rect(ctx, 1, 1, 14, 1, '#1E2330');
  px(ctx, 2, 2, '#243440');
  px(ctx, 13, 13, '#0D0E10');
  return canvas.toDataURL();
};

const createArenaWallTile = () => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 0, 0, 16, 16, PALETTE.roofShadow);
  rect(ctx, 1, 1, 14, 14, PALETTE.wallShadow);
  rect(ctx, 1, 1, 14, 5, PALETTE.roofBase);
  rect(ctx, 1, 1, 14, 1, PALETTE.roofHighlight);
  rect(ctx, 2, 7, 12, 1, PALETTE.cyanDeep);
  px(ctx, 7, 7, PALETTE.cyan);
  px(ctx, 8, 7, PALETTE.cyan);
  return canvas.toDataURL();
};

// ============================================================================
// 2. ARQUITECTURA 3/4 Y PROPS COLONIAL-TECH
// ============================================================================
const createKioskSprite = () => {
  const { canvas, ctx } = makeCanvas(48, 48);

  // Sombra base
  rect(ctx, 4, 38, 40, 8, 'rgba(0,0,0,0.45)');

  // Base octogonal de piedra colonial
  rect(ctx, 6, 33, 36, 10, PALETTE.curbSide);
  rect(ctx, 8, 31, 32, 10, PALETTE.curbTop);
  rect(ctx, 10, 32, 28, 7, PALETTE.cobbleBase);
  // Escalera frontal
  rect(ctx, 19, 38, 10, 5, PALETTE.cobbleVein);
  rect(ctx, 20, 40, 8, 1, PALETTE.cobbleGrout);
  rect(ctx, 20, 42, 8, 1, PALETTE.cobbleGrout);

  // Barandal de hierro forjado
  rect(ctx, 9, 27, 30, 2, PALETTE.ironDark);
  for (let x = 10; x <= 38; x += 3) {
    rect(ctx, x, 27, 1, 5, PALETTE.ironLight);
  }

  // Columnas del kiosco
  [10, 19, 28, 37].forEach((x) => {
    rect(ctx, x, 16, 2, 16, PALETTE.ironDark);
    rect(ctx, x, 16, 1, 15, PALETTE.ironLight);
  });

  // Luz cálida interior del kiosco
  rect(ctx, 21, 18, 6, 4, 'rgba(245, 158, 11, 0.35)');
  rect(ctx, 23, 18, 2, 3, PALETTE.lampGlow);
  px(ctx, 23, 19, PALETTE.lampCore);

  // Cúpula colonial de teja oscura (forma piramidal escalonada)
  rect(ctx, 4, 15, 40, 3, PALETTE.roofShadow);
  rect(ctx, 6, 13, 36, 3, PALETTE.roofBase);
  rect(ctx, 9, 10, 30, 3, PALETTE.roofHighlight);
  rect(ctx, 13, 7, 22, 3, PALETTE.roofBase);
  rect(ctx, 17, 5, 14, 2, PALETTE.roofHighlight);
  rect(ctx, 21, 3, 6, 2, PALETTE.ironLight);
  // Remate con acento cian/ámbar
  rect(ctx, 23, 1, 2, 3, PALETTE.lampGlow);
  px(ctx, 23, 1, PALETTE.lampCore);

  return canvas.toDataURL();
};

const createPalaceSprite = () => {
  const { canvas, ctx } = makeCanvas(64, 48);

  // Sombra inferior
  rect(ctx, 3, 42, 58, 5, 'rgba(0,0,0,0.45)');

  // Muros coloniales terracota
  rect(ctx, 4, 15, 56, 29, PALETTE.wallShadow);
  rect(ctx, 6, 16, 52, 27, PALETTE.wallBase);
  // Moldura superior
  rect(ctx, 4, 14, 56, 2, PALETTE.wallHighlight);
  rect(ctx, 4, 27, 56, 2, PALETTE.wallShadow);

  // Techo de teja oscura
  rect(ctx, 2, 11, 60, 4, PALETTE.roofBase);
  rect(ctx, 4, 8, 56, 3, PALETTE.roofHighlight);
  rect(ctx, 8, 6, 48, 2, PALETTE.roofShadow);
  for (let x = 6; x < 58; x += 4) {
    rect(ctx, x, 9, 2, 4, PALETTE.roofShadow);
  }

  // Arcos de planta baja (estilo portal colonial mexicano)
  [9, 21, 35, 47].forEach((ax) => {
    rect(ctx, ax, 32, 8, 11, PALETTE.wallArch);
    rect(ctx, ax + 1, 31, 6, 2, PALETTE.wallArch);
    // Luz cálida interior
    rect(ctx, ax + 2, 34, 4, 5, 'rgba(245, 158, 11, 0.25)');
  });

  // Puerta principal central con marco iluminado
  rect(ctx, 28, 30, 8, 13, PALETTE.wallArch);
  rect(ctx, 29, 31, 6, 12, '#3A231D');
  px(ctx, 30, 36, PALETTE.lampGlow);
  px(ctx, 33, 36, PALETTE.lampGlow);

  // Ventanas / balcones planta alta con brillo cálido
  [10, 21, 35, 46].forEach((wx) => {
    rect(ctx, wx, 19, 7, 7, PALETTE.wallArch);
    rect(ctx, wx + 1, 20, 5, 5, PALETTE.lampGlow);
    rect(ctx, wx + 2, 21, 3, 3, PALETTE.lampCore);
    // Barandal
    rect(ctx, wx - 1, 25, 9, 2, PALETTE.ironDark);
  });

  // Balcón central + asta con bandera
  rect(ctx, 27, 17, 10, 10, PALETTE.wallHighlight);
  rect(ctx, 29, 19, 6, 6, PALETTE.lampGlow);
  rect(ctx, 30, 20, 4, 4, PALETTE.lampCore);
  rect(ctx, 26, 25, 12, 2, PALETTE.ironDark);

  // Bandera superior (esmeralda / blanco / terracota + punta cian)
  rect(ctx, 31, 1, 1, 10, PALETTE.ironLight);
  rect(ctx, 32, 1, 3, 4, PALETTE.emerald);
  rect(ctx, 35, 1, 3, 4, '#E5E7EB');
  rect(ctx, 38, 1, 3, 4, '#DC2626');
  px(ctx, 31, 0, PALETTE.cyan);

  return canvas.toDataURL();
};

const createBlackMarketSheet = () => {
  const { canvas, ctx } = makeCanvas(96, 44);

  for (let f = 0; f < 2; f++) {
    const ox = f * 48;
    // Sombra
    rect(ctx, ox + 3, 38, 42, 5, 'rgba(0,0,0,0.5)');
    // Fachada oscura colonial-tech
    rect(ctx, ox + 4, 12, 40, 28, '#171A21');
    rect(ctx, ox + 6, 14, 36, 25, '#202530');
    // Techo oscuro
    rect(ctx, ox + 2, 8, 44, 5, '#13151B');
    rect(ctx, ox + 4, 6, 40, 3, '#272C36');
    // Toldo rasgado oscuro
    rect(ctx, ox + 7, 23, 34, 4, '#2D1B17');
    rect(ctx, ox + 7, 26, 34, 1, '#452A23');

    // Puerta de callejón con rendija cian
    rect(ctx, ox + 17, 27, 14, 12, '#0B0C0F');
    rect(ctx, ox + 18, 28, 12, 11, '#12151C');
    rect(ctx, ox + 23, 29, 2, 9, f === 0 ? PALETTE.cyanDeep : '#083344');

    // Cajas y barriles laterales
    rect(ctx, ox + 8, 32, 6, 6, '#3B2820');
    rect(ctx, ox + 9, 33, 4, 1, '#5C3A31');
    rect(ctx, ox + 34, 31, 6, 7, '#2A303C');
    rect(ctx, ox + 35, 32, 4, 1, PALETTE.cyanDeep);

    // Letrero neón cian parpadeante
    const neonOn = f === 0;
    rect(ctx, ox + 10, 14, 28, 7, '#0D0E10');
    rect(ctx, ox + 10, 14, 28, 1, neonOn ? PALETTE.cyan : PALETTE.cyanDeep);
    rect(ctx, ox + 10, 20, 28, 1, neonOn ? PALETTE.cyan : PALETTE.cyanDeep);
    // Letras pixel "M.N." estilizadas
    const letterColor = neonOn ? PALETTE.cyan : '#1E4E5C';
    rect(ctx, ox + 13, 16, 2, 3, letterColor);
    rect(ctx, ox + 16, 16, 2, 3, letterColor);
    rect(ctx, ox + 20, 16, 4, 1, letterColor);
    rect(ctx, ox + 20, 18, 4, 1, letterColor);
    rect(ctx, ox + 27, 16, 2, 3, letterColor);
    rect(ctx, ox + 31, 16, 2, 3, letterColor);
    if (neonOn) {
      rect(ctx, ox + 10, 21, 28, 2, 'rgba(103, 232, 249, 0.22)');
    }
  }

  return canvas.toDataURL();
};

const createPortalSheet = () => {
  const { canvas, ctx } = makeCanvas(80, 44);

  for (let f = 0; f < 2; f++) {
    const ox = f * 40;
    // Sombra base
    rect(ctx, ox + 5, 38, 30, 5, 'rgba(0,0,0,0.45)');

    // Base de piedra tech
    rect(ctx, ox + 6, 35, 28, 5, PALETTE.curbSide);
    rect(ctx, ox + 8, 34, 24, 4, PALETTE.curbTop);

    // Pilares laterales del arco
    rect(ctx, ox + 7, 10, 6, 25, PALETTE.ironDark);
    rect(ctx, ox + 27, 10, 6, 25, PALETTE.ironDark);
    rect(ctx, ox + 8, 11, 4, 23, PALETTE.ironLight);
    rect(ctx, ox + 28, 11, 4, 23, PALETTE.ironLight);

    // Dintel superior arqueado
    rect(ctx, ox + 7, 6, 26, 6, PALETTE.ironDark);
    rect(ctx, ox + 9, 4, 22, 4, PALETTE.ironLight);
    // Runas tech en el arco
    rect(ctx, ox + 13, 6, 4, 2, f === 0 ? PALETTE.cyan : PALETTE.emerald);
    rect(ctx, ox + 23, 6, 4, 2, f === 0 ? PALETTE.emerald : PALETTE.cyan);
    rect(ctx, ox + 19, 5, 2, 3, '#A5F3FC');

    // Vórtice interior cian / esmeralda animado
    rect(ctx, ox + 13, 12, 14, 22, '#06262B');
    rect(ctx, ox + 14, 13, 12, 20, f === 0 ? '#0E4F5C' : '#084C41');
    rect(ctx, ox + 16, 15, 8, 16, f === 0 ? PALETTE.cyan : PALETTE.emerald);
    rect(ctx, ox + 18, 18, 4, 10, f === 0 ? '#CFFAFE' : '#A7F3D0');

    // Chispas de energía
    px(ctx, ox + 15, f === 0 ? 14 : 29, '#FFFFFF');
    px(ctx, ox + 24, f === 0 ? 28 : 16, '#FFFFFF');
  }

  return canvas.toDataURL();
};

const createTreeSprite = () => {
  const { canvas, ctx } = makeCanvas(24, 32);

  // Sombra
  rect(ctx, 5, 27, 14, 4, 'rgba(0,0,0,0.4)');
  // Tronco
  rect(ctx, 10, 19, 4, 10, '#3D261E');
  rect(ctx, 11, 19, 2, 9, '#54352A');

  // Copa frondosa nocturna (3 capas)
  rect(ctx, 4, 10, 16, 11, '#0F2620');
  rect(ctx, 2, 12, 20, 7, '#0F2620');
  rect(ctx, 4, 7, 16, 12, '#163830');
  rect(ctx, 6, 4, 12, 11, '#1E4A3F');
  // Reflejos nocturnos sutiles
  rect(ctx, 7, 5, 5, 3, '#275E50');
  px(ctx, 9, 6, '#367A68');
  px(ctx, 14, 9, '#275E50');
  px(ctx, 6, 12, '#275E50');

  return canvas.toDataURL();
};

const createBenchSprite = () => {
  const { canvas, ctx } = makeCanvas(24, 16);
  // Sombra
  rect(ctx, 2, 12, 20, 3, 'rgba(0,0,0,0.35)');
  // Patas de hierro
  rect(ctx, 3, 5, 2, 9, PALETTE.ironDark);
  rect(ctx, 19, 5, 2, 9, PALETTE.ironDark);
  // Tablas de madera colonial
  rect(ctx, 4, 4, 16, 2, PALETTE.wallBase);
  rect(ctx, 4, 7, 16, 2, PALETTE.wallHighlight);
  rect(ctx, 3, 10, 18, 2, PALETTE.wallBase);
  rect(ctx, 4, 10, 16, 1, PALETTE.wallHighlight);
  return canvas.toDataURL();
};

const createLampSprite = () => {
  const { canvas, ctx } = makeCanvas(16, 32);
  // Sombra
  rect(ctx, 4, 28, 8, 3, 'rgba(0,0,0,0.4)');
  // Base y poste de hierro
  rect(ctx, 6, 26, 4, 4, PALETTE.ironDark);
  rect(ctx, 7, 10, 2, 18, PALETTE.ironDark);
  rect(ctx, 7, 11, 1, 15, PALETTE.ironLight);
  // Cabeza de farol colonial
  rect(ctx, 5, 5, 6, 6, PALETTE.ironDark);
  rect(ctx, 6, 6, 4, 4, PALETTE.lampGlow);
  rect(ctx, 7, 7, 2, 2, PALETTE.lampCore);
  // Tejadillo
  rect(ctx, 4, 4, 8, 1, PALETTE.ironLight);
  rect(ctx, 6, 3, 4, 1, PALETTE.ironDark);
  px(ctx, 7, 2, PALETTE.ironLight);
  return canvas.toDataURL();
};

const createLampHaloSprite = () => {
  const { canvas, ctx } = makeCanvas(48, 48);
  const grad = ctx.createRadialGradient(24, 24, 2, 24, 24, 24);
  grad.addColorStop(0, 'rgba(253, 230, 138, 0.34)');
  grad.addColorStop(0.45, 'rgba(245, 158, 11, 0.16)');
  grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 48, 48);
  return canvas.toDataURL();
};

// ============================================================================
// 3. PERSONAJE CHIBI (16x24, 4 direcciones x 4 frames)
// ============================================================================
const createPlayerSheet = (cloakTheme) => {
  // 4 columnas (idle, stepL, idle, stepR) x 4 filas (down, up, left, right)
  const { canvas, ctx } = makeCanvas(64, 96);

  const drawFrame = (dir, frameIdx, ox, oy) => {
    const step = frameIdx === 1 ? -1 : frameIdx === 3 ? 1 : 0;
    const bob = frameIdx === 1 || frameIdx === 3 ? -1 : 0;

    // Sombra ovalada en los pies
    rect(ctx, ox + 4, oy + 21, 8, 2, 'rgba(0,0,0,0.42)');
    rect(ctx, ox + 5, oy + 20, 6, 4, 'rgba(0,0,0,0.22)');

    // Piernas / botas
    const leftLegY = oy + 18 + (step === -1 ? -1 : 0);
    const rightLegY = oy + 18 + (step === 1 ? -1 : 0);
    if (dir === 'left' || dir === 'right') {
      rect(ctx, ox + 6 + step, oy + 18, 3, 4, PALETTE.pants);
      rect(ctx, ox + 6 + step, oy + 21, 3, 1, PALETTE.boots);
      rect(ctx, ox + 7 - step, oy + 18, 3, 4, PALETTE.pants);
      rect(ctx, ox + 7 - step, oy + 21, 3, 1, PALETTE.boots);
    } else {
      rect(ctx, ox + 5, leftLegY, 3, 4, PALETTE.pants);
      rect(ctx, ox + 5, leftLegY + 3, 3, 1, PALETTE.boots);
      rect(ctx, ox + 8, rightLegY, 3, 4, PALETTE.pants);
      rect(ctx, ox + 8, rightLegY + 3, 3, 1, PALETTE.boots);
    }

    // Torso / Chamarra / Capa dinámica por rango
    const ty = oy + 11 + bob;
    rect(ctx, ox + 4, ty, 8, 8, cloakTheme.shadow);
    rect(ctx, ox + 5, ty, 6, 7, cloakTheme.primary);
    // Cuello / ribete luminoso
    rect(ctx, ox + 5, ty, 6, 1, cloakTheme.trim);
    rect(ctx, ox + 5, ty + 6, 6, 1, cloakTheme.trim);

    // Brazos laterales
    if (dir === 'down' || dir === 'up') {
      rect(ctx, ox + 3, ty + 1 + (step === 1 ? 1 : 0), 2, 5, cloakTheme.shadow);
      rect(ctx, ox + 11, ty + 1 + (step === -1 ? 1 : 0), 2, 5, cloakTheme.shadow);
      px(ctx, ox + 3, ty + 6 + (step === 1 ? 1 : 0), PALETTE.skin);
      px(ctx, ox + 12, ty + 6 + (step === -1 ? 1 : 0), PALETTE.skin);
    } else if (dir === 'left') {
      rect(ctx, ox + 6, ty + 2, 3, 5, cloakTheme.shadow);
      px(ctx, ox + 6, ty + 6, PALETTE.skin);
    } else {
      rect(ctx, ox + 7, ty + 2, 3, 5, cloakTheme.shadow);
      px(ctx, ox + 9, ty + 6, PALETTE.skin);
    }

    // Detalle frontal / trasero de capa
    if (dir === 'down') {
      rect(ctx, ox + 7, ty + 1, 2, 5, '#11141A');
      px(ctx, ox + 7, ty + 2, cloakTheme.glow);
    } else if (dir === 'up') {
      rect(ctx, ox + 4, ty + 1, 8, 7, cloakTheme.primary);
      rect(ctx, ox + 5, ty + 6, 6, 1, cloakTheme.trim);
    }

    // Cabeza chibi (grande y expresiva)
    const hy = oy + 2 + bob;
    rect(ctx, ox + 4, hy + 1, 8, 8, PALETTE.skin);
    rect(ctx, ox + 4, hy + 8, 8, 1, PALETTE.skinShadow);

    // Cabello
    rect(ctx, ox + 3, hy + 1, 10, 3, PALETTE.hair);
    rect(ctx, ox + 4, hy, 8, 2, PALETTE.hair);
    rect(ctx, ox + 5, hy + 1, 4, 1, PALETTE.hairShine);

    if (dir === 'down') {
      // Fleco + ojos pixel
      px(ctx, ox + 4, hy + 4, PALETTE.hair);
      px(ctx, ox + 11, hy + 4, PALETTE.hair);
      rect(ctx, ox + 5, hy + 5, 2, 2, '#11141A');
      rect(ctx, ox + 9, hy + 5, 2, 2, '#11141A');
      px(ctx, ox + 5, hy + 5, '#FFFFFF');
      px(ctx, ox + 9, hy + 5, '#FFFFFF');
    } else if (dir === 'up') {
      // Cabello completo por detrás
      rect(ctx, ox + 3, hy + 2, 10, 7, PALETTE.hair);
      rect(ctx, ox + 5, hy + 2, 6, 2, PALETTE.hairShine);
    } else if (dir === 'left') {
      rect(ctx, ox + 7, hy + 2, 6, 6, PALETTE.hair);
      rect(ctx, ox + 5, hy + 5, 2, 2, '#11141A');
      px(ctx, ox + 5, hy + 5, '#FFFFFF');
    } else {
      rect(ctx, ox + 3, hy + 2, 6, 6, PALETTE.hair);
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

  return canvas.toDataURL();
};

// ============================================================================
// 4. MASCOTA ACOMPAÑANTE (16x16, 2 frames de brinco)
// ============================================================================
const createPetSheet = (species = 'owl') => {
  const { canvas, ctx } = makeCanvas(32, 16);

  for (let f = 0; f < 2; f++) {
    const ox = f * 16;
    const hop = f === 1 ? -1 : 0;

    // Sombra ovalada
    rect(ctx, ox + 4, 13, 8, 2, 'rgba(0,0,0,0.4)');

    if (species === 'crow') {
      // Cuervo nocturno con pico ámbar y ojo cian
      rect(ctx, ox + 5, 6 + hop, 6, 6, '#181B24');
      rect(ctx, ox + 4, 7 + hop, 8, 4, '#242938');
      rect(ctx, ox + 6, 4 + hop, 5, 4, '#181B24');
      // Pico
      rect(ctx, ox + 11, 5 + hop, 2, 2, PALETTE.lampGlow);
      // Ojo cian brillante
      px(ctx, ox + 9, 5 + hop, PALETTE.cyan);
      // Patitas
      px(ctx, ox + 6, 12, PALETTE.lampGlow);
      px(ctx, ox + 9, 12, PALETTE.lampGlow);
    } else if (species === 'cat') {
      // Gato chibi con bufanda cian
      rect(ctx, ox + 4, 7 + hop, 8, 5, '#2E3440');
      rect(ctx, ox + 5, 4 + hop, 6, 5, '#3B4252');
      // Orejas puntiagudas
      px(ctx, ox + 5, 3 + hop, '#3B4252');
      px(ctx, ox + 10, 3 + hop, '#3B4252');
      // Bufanda Niklan
      rect(ctx, ox + 5, 8 + hop, 6, 1, PALETTE.cyan);
      // Ojos brillantes
      px(ctx, ox + 6, 6 + hop, PALETTE.lampCore);
      px(ctx, ox + 9, 6 + hop, PALETTE.lampCore);
      // Cola
      rect(ctx, ox + 12, 7 + hop, 2, 3, '#2E3440');
      px(ctx, ox + 13, 6 + hop, '#3B4252');
    } else {
      // Búho Meowl clásico
      rect(ctx, ox + 4, 5 + hop, 8, 7, '#2A3342');
      rect(ctx, ox + 5, 7 + hop, 6, 4, '#434F63');
      // Penachos de búho
      px(ctx, ox + 4, 4 + hop, '#2A3342');
      px(ctx, ox + 11, 4 + hop, '#2A3342');
      // Ojos grandes dorados
      rect(ctx, ox + 5, 6 + hop, 2, 2, PALETTE.lampCore);
      rect(ctx, ox + 9, 6 + hop, 2, 2, PALETTE.lampCore);
      px(ctx, ox + 6, 7 + hop, '#0D0E10');
      px(ctx, ox + 9, 7 + hop, '#0D0E10');
      // Pico
      px(ctx, ox + 7, 8 + hop, PALETTE.lampGlow);
      px(ctx, ox + 8, 8 + hop, PALETTE.lampGlow);
      // Alas pequeñas
      rect(ctx, ox + 3, 7 + hop, 1, 3, PALETTE.cyanDeep);
      rect(ctx, ox + 12, 7 + hop, 1, 3, PALETTE.cyanDeep);
    }
  }

  return canvas.toDataURL();
};

// ============================================================================
// 5. ELEMENTOS DE ARCADE (Meowl Coin giratoria + Patrulla Sombría)
// ============================================================================
const createCoinSheet = () => {
  const { canvas, ctx } = makeCanvas(64, 16);
  const widths = [8, 6, 2, 6];

  widths.forEach((w, idx) => {
    const ox = idx * 16;
    const x = ox + Math.floor((16 - w) / 2);

    // Sombra sutil
    rect(ctx, ox + 5, 13, 6, 2, 'rgba(0,0,0,0.35)');
    // Cuerpo de moneda cian / dorado
    rect(ctx, x, 3, w, 9, PALETTE.lampGlow);
    if (w >= 6) {
      rect(ctx, x + 1, 2, w - 2, 11, PALETTE.lampGlow);
      rect(ctx, x + 1, 3, w - 2, 9, PALETTE.lampCore);
      // Núcleo cian Niklan
      rect(ctx, x + 2, 5, Math.max(2, w - 4), 5, PALETTE.cyan);
      px(ctx, x + 2, 4, '#FFFFFF');
    } else {
      rect(ctx, x, 2, w, 11, PALETTE.cyan);
      px(ctx, x, 5, '#FFFFFF');
    }
  });

  return canvas.toDataURL();
};

const createEnemySheet = () => {
  const { canvas, ctx } = makeCanvas(32, 16);

  for (let f = 0; f < 2; f++) {
    const ox = f * 16;
    const hover = f === 1 ? -1 : 0;

    // Aura roja sombría
    rect(ctx, ox + 3, 13, 10, 2, 'rgba(239, 68, 68, 0.35)');
    // Cuerpo espectral oscuro
    rect(ctx, ox + 4, 4 + hover, 8, 8, '#171219');
    rect(ctx, ox + 3, 6 + hover, 10, 5, '#231720');
    rect(ctx, ox + 5, 3 + hover, 6, 2, '#171219');
    // Borde carmesí
    rect(ctx, ox + 4, 11 + hover, 2, 2, PALETTE.dangerDeep);
    rect(ctx, ox + 7, 11 + hover, 2, 2, PALETTE.dangerDeep);
    rect(ctx, ox + 10, 11 + hover, 2, 2, PALETTE.dangerDeep);
    // Ojos brillantes #EF4444
    rect(ctx, ox + 5, 6 + hover, 2, 2, PALETTE.danger);
    rect(ctx, ox + 9, 6 + hover, 2, 2, PALETTE.danger);
    px(ctx, ox + 5, 6 + hover, '#FCA5A5');
    px(ctx, ox + 9, 6 + hover, '#FCA5A5');
  }

  return canvas.toDataURL();
};

// ============================================================================
// CARGADOR PRINCIPAL EN KAPLAY
// ============================================================================
export const loadAllSprites = async (k, { cloakTheme, petSpecies }) => {
  const jobs = [
    k.loadSprite('tile_cobble_a', createCobbleTile(0)),
    k.loadSprite('tile_cobble_b', createCobbleTile(1)),
    k.loadSprite('tile_grass_a', createGrassTile(false)),
    k.loadSprite('tile_grass_b', createGrassTile(true)),
    k.loadSprite('tile_curb', createCurbTile()),
    k.loadSprite('tile_fountain_water', createWaterSheet(), {
      sliceX: 2,
      anims: { flow: { from: 0, to: 1, loop: true, speed: 3 } },
    }),
    k.loadSprite('tile_arena_floor', createArenaFloorTile()),
    k.loadSprite('tile_arena_wall', createArenaWallTile()),

    k.loadSprite('prop_kiosk', createKioskSprite()),
    k.loadSprite('prop_palace', createPalaceSprite()),
    k.loadSprite('prop_blackmarket', createBlackMarketSheet(), {
      sliceX: 2,
      anims: { neon: { from: 0, to: 1, loop: true, speed: 2 } },
    }),
    k.loadSprite('prop_portal', createPortalSheet(), {
      sliceX: 2,
      anims: { pulse: { from: 0, to: 1, loop: true, speed: 4 } },
    }),
    k.loadSprite('prop_tree', createTreeSprite()),
    k.loadSprite('prop_bench', createBenchSprite()),
    k.loadSprite('prop_lamp', createLampSprite()),
    k.loadSprite('fx_lamp_halo', createLampHaloSprite()),

    k.loadSprite('player_sheet', createPlayerSheet(cloakTheme), {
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

    k.loadSprite('arcade_coin', createCoinSheet(), {
      sliceX: 4,
      anims: { spin: { from: 0, to: 3, loop: true, speed: 6 } },
    }),
    k.loadSprite('arcade_enemy', createEnemySheet(), {
      sliceX: 2,
      anims: { float: { from: 0, to: 1, loop: true, speed: 5 } },
    }),
  ];

  if (petSpecies) {
    jobs.push(
      k.loadSprite('pet_sheet', createPetSheet(petSpecies), {
        sliceX: 2,
        anims: { hop: { from: 0, to: 1, loop: true, speed: 5 } },
      })
    );
  }

  await Promise.all(jobs);
};
