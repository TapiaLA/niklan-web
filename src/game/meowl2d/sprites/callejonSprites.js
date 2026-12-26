import {
  drawFestiveBulb,
  loadCanvasSprite,
  makeCanvas,
  px,
  rect,
  toDataUrl,
} from './canvasPrimitives';
import { buildCallejonNpcSpriteJobs } from './npcSprites';

// ============================================================================
// 1. MUROS Y BORDE SUR DEL CALLEJÓN (adaptados a las 4 paletas)
// ============================================================================
const createNorthWallTile = (pal, isChristmas = false) => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 0, 0, 16, 16, pal.wallShadow);
  rect(ctx, 0, 1, 16, 6, pal.wallBase);
  rect(ctx, 0, 8, 16, 7, pal.wallBase);
  rect(ctx, 0, 7, 16, 1, pal.wallArch);
  rect(ctx, 7, 1, 1, 6, pal.wallShadow);
  rect(ctx, 3, 8, 1, 7, pal.wallShadow);
  rect(ctx, 11, 8, 1, 7, pal.wallShadow);
  rect(ctx, 0, 0, 16, 1, pal.wallHighlight);

  // Cable aéreo con foco colgante tenue
  rect(ctx, 0, 3, 16, 1, pal.ironDark);
  if (isChristmas) {
    drawFestiveBulb(ctx, 4, 4, 0, 0, pal.christmas.lightsMode);
    drawFestiveBulb(ctx, 12, 4, 2, 0, pal.christmas.lightsMode);
  } else if (pal.lampLit) {
    px(ctx, 8, 4, pal.lampGlow);
  }
  return toDataUrl(canvas);
};

const createSouthBorderTile = (pal, isChristmas = false) => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 0, 0, 16, 16, pal.bgHex);
  // Barda bajita (nunca obstruye al jugador en el pasillo)
  rect(ctx, 0, 0, 16, 5, pal.curbSide);
  rect(ctx, 0, 0, 16, 3, pal.curbTop);
  rect(ctx, 0, 0, 16, 1, pal.curbHighlight);
  px(ctx, 7, 1, pal.cobbleGrout);
  if (isChristmas) {
    rect(ctx, 2, 0, 5, 2, pal.christmas.snowShadow);
    rect(ctx, 3, 0, 3, 1, pal.christmas.snowLight);
  }
  return toDataUrl(canvas);
};

// ============================================================================
// 2. 5 PUESTOS ESTILO TIANGUIS (64x44 x 2 frames mirando al Sur)
// ============================================================================
const STALL_THEMES = {
  casino: {
    awningA: '#7F1D1D',
    awningB: '#1E1B2E',
    signBg: '#130F1A',
    signAccent: '#F87171',
    counterColor: '#3B231E',
  },
  tienda: {
    awningA: '#0E7490',
    awningB: '#1E293B',
    signBg: '#0C161D',
    signAccent: '#67E8F9',
    counterColor: '#5C3A21',
  },
  perista: {
    awningA: '#4C1D95',
    awningB: '#1F2430',
    signBg: '#140F21',
    signAccent: '#34D399',
    counterColor: '#2B2438',
  },
  herreria: {
    awningA: '#7C2D12',
    awningB: '#27272A',
    signBg: '#181312',
    signAccent: '#FB923C',
    counterColor: '#3F3F46',
  },
  subastas: {
    awningA: '#B45309',
    awningB: '#1F2937',
    signBg: '#1A140B',
    signAccent: '#FDE68A',
    counterColor: '#57361C',
  },
};

const drawStallInteriorDetails = (ctx, key, pal, ox, f) => {
  if (key === 'casino') {
    // Puerta clandestina con cortina roja y dado/ficha dorada
    rect(ctx, ox + 22, 20, 20, 20, '#0D0B12');
    rect(ctx, ox + 24, 21, 16, 19, '#3B1118');
    rect(ctx, ox + 31, 21, 2, 19, '#1A080C');
    px(ctx, ox + 28, 30, '#FDE68A');
    px(ctx, ox + 35, 30, '#FDE68A');
    // Cartel brillante en puerta
    rect(ctx, ox + 10, 24, 8, 12, '#1F1B2E');
    rect(ctx, ox + 12, 27, 4, 4, f === 0 ? '#F87171' : '#FDE68A');
  } else if (key === 'tienda') {
    // Mostrador de tianguis con frascos, cajas y objetos
    rect(ctx, ox + 8, 30, 48, 10, '#5C3A21');
    rect(ctx, ox + 8, 29, 48, 2, '#855834');
    rect(ctx, ox + 12, 25, 4, 4, '#67E8F9');
    rect(ctx, ox + 18, 24, 4, 5, '#34D399');
    rect(ctx, ox + 25, 25, 6, 4, '#F59E0B');
    rect(ctx, ox + 36, 25, 5, 4, '#F472B6');
    rect(ctx, ox + 45, 24, 7, 5, '#94A3B8');
  } else if (key === 'perista') {
    // Mesa con balanza, lingotes de oro y sacos
    rect(ctx, ox + 8, 30, 48, 10, '#2B2438');
    rect(ctx, ox + 8, 29, 48, 2, '#4C3E63');
    rect(ctx, ox + 13, 26, 6, 3, '#F59E0B');
    rect(ctx, ox + 14, 25, 4, 1, '#FDE68A');
    rect(ctx, ox + 28, 22, 2, 7, '#CBD5E1');
    rect(ctx, ox + 23, 23, 12, 1, '#CBD5E1');
    rect(ctx, ox + 22, 25, 4, 2, '#FDE68A');
    rect(ctx, ox + 32, 25, 4, 2, '#34D399');
    rect(ctx, ox + 44, 24, 8, 5, '#475569');
  } else if (key === 'herreria') {
    // Fragua ardiente + yunque de hierro
    rect(ctx, ox + 8, 30, 48, 10, '#3F3F46');
    rect(ctx, ox + 8, 29, 48, 2, '#52525B');
    // Fragua izquierda con brasas animadas
    rect(ctx, ox + 10, 21, 14, 9, '#18181B');
    rect(ctx, ox + 12, 24, 10, 5, f === 0 ? '#EA580C' : '#F97316');
    rect(ctx, ox + 14, 25, 6, 3, f === 0 ? '#FDE047' : '#FB923C');
    // Yunque derecha
    rect(ctx, ox + 39, 25, 11, 3, '#94A3B8');
    rect(ctx, ox + 42, 28, 5, 2, '#64748B');
    rect(ctx, ox + 37, 25, 3, 2, '#CBD5E1');
    if (pal.lampLit) {
      rect(ctx, ox + 10, 29, 14, 2, 'rgba(251, 146, 60, 0.3)');
    }
  } else if (key === 'subastas') {
    // Podio de subastas + mazo + tablero de pujas
    rect(ctx, ox + 8, 30, 48, 10, '#57361C');
    rect(ctx, ox + 8, 29, 48, 2, '#85552E');
    rect(ctx, ox + 12, 21, 14, 8, '#1E293B');
    rect(ctx, ox + 14, 23, 10, 1, '#FDE68A');
    rect(ctx, ox + 14, 25, 8, 1, '#67E8F9');
    rect(ctx, ox + 14, 27, 6, 1, '#34D399');
    // Mazo sobre el mostrador
    rect(ctx, ox + 39, 26, 8, 2, '#B45309');
    rect(ctx, ox + 44, 24, 4, 4, '#F59E0B');
  }
};

const createStallSheet = (key, pal, isChristmas = false) => {
  const { canvas, ctx } = makeCanvas(128, 44);
  const st = STALL_THEMES[key] || STALL_THEMES.tienda;

  for (let f = 0; f < 2; f++) {
    const ox = f * 64;
    // Sombra bajo el puesto
    rect(ctx, ox + 3, 39, 58, 4, pal.isBrightTheme ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.45)');

    // Fondo oscuro interior del puesto + postes metálicos
    rect(ctx, ox + 5, 16, 54, 24, '#111318');
    rect(ctx, ox + 5, 16, 3, 24, pal.ironDark);
    rect(ctx, ox + 56, 16, 3, 24, pal.ironDark);
    rect(ctx, ox + 6, 16, 1, 24, pal.ironLight);
    rect(ctx, ox + 57, 16, 1, 24, pal.ironLight);

    // Detalles internos específicos del puesto
    drawStallInteriorDetails(ctx, key, pal, ox, f);

    // Lona rayada estilo tianguis (techo inclinado 3/4)
    for (let sx = 0; sx < 60; sx += 6) {
      const col = (sx / 6) % 2 === 0 ? st.awningA : st.awningB;
      rect(ctx, ox + 2 + sx, 6, 6, 11, col);
      rect(ctx, ox + 2 + sx, 17, 5, 2, col);
    }
    rect(ctx, ox + 2, 5, 60, 2, pal.ironDark);

    // Letrero superior con pulso sutil
    const lit = f === 0 || pal.isBrightTheme;
    rect(ctx, ox + 14, 1, 36, 7, st.signBg);
    rect(ctx, ox + 14, 1, 36, 1, lit ? st.signAccent : pal.ironLight);
    rect(ctx, ox + 14, 7, 36, 1, lit ? st.signAccent : pal.ironLight);
    rect(ctx, ox + 18, 3, 6, 2, lit ? st.signAccent : pal.ironLight);
    rect(ctx, ox + 26, 3, 12, 2, lit ? st.signAccent : pal.ironLight);
    rect(ctx, ox + 40, 3, 6, 2, lit ? st.signAccent : pal.ironLight);

    // Foco colgante bajo la lona
    if (pal.lampLit) {
      rect(ctx, ox + 30, 18, 4, 3, 'rgba(253, 230, 138, 0.3)');
    }
    rect(ctx, ox + 31, 18, 2, 2, pal.lampGlow);

    // Decoración navideña (nieve en esquinas de la lona + guirnalda)
    if (isChristmas) {
      rect(ctx, ox + 3, 5, 10, 2, pal.christmas.snowShadow);
      rect(ctx, ox + 4, 5, 8, 1, pal.christmas.snowLight);
      rect(ctx, ox + 51, 5, 10, 2, pal.christmas.snowShadow);
      rect(ctx, ox + 52, 5, 8, 1, pal.christmas.snowLight);
      [8, 16, 24, 32, 40, 48, 55].forEach((bx, idx) => {
        drawFestiveBulb(ctx, ox + bx, 18, idx, f, pal.christmas.lightsMode);
      });
    }
  }

  return toDataUrl(canvas);
};

// ============================================================================
// 3. PROPS BAJOS SUR Y ARCO DE SALIDA ESTE
// ============================================================================
const createCrateSprite = (pal) => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 2, 13, 12, 2, 'rgba(0,0,0,0.35)');
  rect(ctx, 2, 3, 12, 11, '#5C3A21');
  rect(ctx, 3, 4, 10, 9, '#7C4F2D');
  rect(ctx, 2, 7, 12, 2, '#4A2D18');
  rect(ctx, 7, 3, 2, 11, '#4A2D18');
  rect(ctx, 3, 4, 10, 1, pal.wallHighlight);
  return toDataUrl(canvas);
};

const createBarrelSprite = (pal) => {
  const { canvas, ctx } = makeCanvas(16, 16);
  rect(ctx, 3, 13, 10, 2, 'rgba(0,0,0,0.35)');
  rect(ctx, 4, 3, 8, 11, '#334155');
  rect(ctx, 3, 5, 10, 7, '#475569');
  rect(ctx, 3, 5, 10, 1, pal.ironLight);
  rect(ctx, 3, 11, 10, 1, pal.ironLight);
  rect(ctx, 5, 3, 6, 1, pal.cyanDeep);
  return toDataUrl(canvas);
};

const createLowLampSprite = (pal) => {
  const { canvas, ctx } = makeCanvas(16, 20);
  rect(ctx, 4, 17, 8, 2, 'rgba(0,0,0,0.35)');
  rect(ctx, 6, 15, 4, 3, pal.ironDark);
  rect(ctx, 7, 8, 2, 8, pal.ironDark);
  rect(ctx, 5, 3, 6, 5, pal.ironDark);
  rect(ctx, 6, 4, 4, 3, pal.lampGlow);
  rect(ctx, 7, 5, 2, 1, pal.lampCore);
  rect(ctx, 4, 2, 8, 1, pal.ironLight);
  return toDataUrl(canvas);
};

const createExitArchSheet = (pal) => {
  const { canvas, ctx } = makeCanvas(48, 48);
  for (let f = 0; f < 2; f++) {
    const ox = f * 24;
    rect(ctx, ox + 4, 4, 16, 40, pal.wallShadow);
    rect(ctx, ox + 6, 6, 12, 36, pal.wallBase);
    rect(ctx, ox + 8, 12, 10, 28, '#0B1217');
    rect(ctx, ox + 10, 14, 8, 24, f === 0 ? pal.cyanDeep : '#0E7490');
    rect(ctx, ox + 13, 18, 4, 16, f === 0 ? pal.cyan : '#A5F3FC');
    // Flecha de salida hacia la Plaza (derecha)
    rect(ctx, ox + 10, 25, 5, 2, '#FDE68A');
    px(ctx, ox + 14, 24, '#FDE68A');
    px(ctx, ox + 14, 27, '#FDE68A');
    px(ctx, ox + 15, 25, '#FFFFFF');
  }
  return toDataUrl(canvas);
};

export const buildCallejonSpriteJobs = (k, pal, isChristmas = false) => {
  const jobs = [
    loadCanvasSprite(k, 'callejon_wall_north', createNorthWallTile(pal, isChristmas)),
    loadCanvasSprite(k, 'callejon_wall_south', createSouthBorderTile(pal, isChristmas)),
    loadCanvasSprite(k, 'prop_crate', createCrateSprite(pal)),
    loadCanvasSprite(k, 'prop_barrel', createBarrelSprite(pal)),
    loadCanvasSprite(k, 'prop_low_lamp', createLowLampSprite(pal)),
    loadCanvasSprite(k, 'callejon_exit_arch', createExitArchSheet(pal), {
      sliceX: 2,
      anims: { glow: { from: 0, to: 1, loop: true, speed: 3 } },
    }),
    ...buildCallejonNpcSpriteJobs(k),
  ];

  Object.keys(STALL_THEMES).forEach((key) => {
    jobs.push(
      loadCanvasSprite(k, `stall_${key}`, createStallSheet(key, pal, isChristmas), {
        sliceX: 2,
        anims: { idle: { from: 0, to: 1, loop: true, speed: 2 } },
      })
    );
  });

  return jobs;
};
