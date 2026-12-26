// Primitivas compartidas de dibujo 2D en <canvas> (sin OffscreenCanvas para Safari iOS 15)

export const makeCanvas = (w, h) => {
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

export const rect = (ctx, x, y, w, h, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
};

export const px = (ctx, x, y, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
};

export const toDataUrl = (canvas) => canvas.toDataURL('image/png');

export const loadCanvasSprite = (k, name, dataUrl, opts) =>
  opts ? k.loadSprite(name, dataUrl, opts) : k.loadSprite(name, dataUrl);

const BULB_PALETTE_LIT = ['#EF4444', '#FDE68A', '#67E8F9', '#10B981'];
const BULB_PALETTE_DIM = ['#B91C1C', '#D97706', '#0891B2', '#059669'];
const BULB_PALETTE_DAY = ['#DC2626', '#CA8A04', '#0284C7', '#16A34A'];

/**
 * Dibuja un foco navideño adaptado a la fase del día:
 * - 'off' (Día): color sólido apagado
 * - 'dim' (Mañana): foco tenue sin halo
 * - 'warm' / 'bright' (Atardecer / Noche): foco encendido con halo sutil alternante
 */
export const drawFestiveBulb = (ctx, x, y, colorIdx, frameIdx, lightsMode) => {
  const activeColor =
    lightsMode === 'off'
      ? BULB_PALETTE_DAY[colorIdx % 4]
      : lightsMode === 'dim'
        ? BULB_PALETTE_DIM[colorIdx % 4]
        : BULB_PALETTE_LIT[colorIdx % 4];

  const isTwinkleOn = (colorIdx + frameIdx) % 2 === 0;

  if ((lightsMode === 'warm' || lightsMode === 'bright') && isTwinkleOn) {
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
