import { loadCanvasSprite, makeCanvas, px, rect, toDataUrl } from './canvasPrimitives';

// Apariencias pixel-art de NPCs (reutilizable para futuros edificios de Fase 1)
const NPC_APPEARANCES = {
  npc_guardia: {
    coat: '#1E2430',
    coatShadow: '#0F131A',
    accent: '#EF4444',
    hat: '#1E293B',
    glasses: true,
  },
  npc_mercader: {
    coat: '#0E7490',
    coatShadow: '#155E75',
    accent: '#67E8F9',
    hat: '#083344',
    glasses: false,
  },
  npc_perista: {
    coat: '#4C1D95',
    coatShadow: '#2E1065',
    accent: '#34D399',
    hat: '#3B0764',
    glasses: false,
  },
  npc_herrero: {
    coat: '#9A3412',
    coatShadow: '#431407',
    accent: '#FB923C',
    hat: '#27272A',
    glasses: true,
  },
  npc_subastador: {
    coat: '#B45309',
    coatShadow: '#78350F',
    accent: '#FDE68A',
    hat: '#18181B',
    glasses: false,
  },
};

const drawNpcFrame = (ctx, style, ox, oy, bob) => {
  rect(ctx, ox + 4, oy + 21, 8, 2, 'rgba(0,0,0,0.42)');
  rect(ctx, ox + 5, oy + 18, 3, 4, '#1F2937');
  rect(ctx, ox + 8, oy + 18, 3, 4, '#1F2937');

  const ty = oy + 11 + bob;
  rect(ctx, ox + 4, ty, 8, 8, style.coatShadow);
  rect(ctx, ox + 5, ty, 6, 7, style.coat);
  rect(ctx, ox + 7, ty + 1, 2, 5, style.accent);
  rect(ctx, ox + 3, ty + 1, 2, 5, style.coatShadow);
  rect(ctx, ox + 11, ty + 1, 2, 5, style.coatShadow);
  px(ctx, ox + 3, ty + 6, '#F1C6A8');
  px(ctx, ox + 12, ty + 6, '#F1C6A8');

  const hy = oy + 2 + bob;
  rect(ctx, ox + 4, hy + 2, 8, 7, '#F1C6A8');
  rect(ctx, ox + 4, hy + 8, 8, 1, '#D39E7E');
  rect(ctx, ox + 3, hy + 1, 10, 3, style.hat);
  rect(ctx, ox + 4, hy, 8, 2, style.hat);
  rect(ctx, ox + 4, hy + 2, 8, 1, style.accent);

  if (style.glasses) {
    rect(ctx, ox + 4, hy + 5, 3, 2, '#0D0E10');
    rect(ctx, ox + 9, hy + 5, 3, 2, '#0D0E10');
    rect(ctx, ox + 7, hy + 5, 2, 1, '#64748B');
    px(ctx, ox + 5, hy + 5, style.accent);
    px(ctx, ox + 10, hy + 5, style.accent);
  } else {
    rect(ctx, ox + 5, hy + 5, 2, 2, '#11141A');
    rect(ctx, ox + 9, hy + 5, 2, 2, '#11141A');
    px(ctx, ox + 5, hy + 5, '#FFFFFF');
    px(ctx, ox + 9, hy + 5, '#FFFFFF');
  }
};

export const createNpcSheet = (npcId) => {
  const { canvas, ctx } = makeCanvas(32, 24);
  const style = NPC_APPEARANCES[npcId] || NPC_APPEARANCES.npc_mercader;
  drawNpcFrame(ctx, style, 0, 0, 0);
  drawNpcFrame(ctx, style, 16, 0, -1);
  return toDataUrl(canvas);
};

// Retrato pixel-art en caché para la caja de diálogo estilo Pokémon
const portraitCache = {};
export const createNpcPortraitDataUrl = (npcId) => {
  if (portraitCache[npcId]) return portraitCache[npcId];
  const style = NPC_APPEARANCES[npcId] || NPC_APPEARANCES.npc_mercader;
  const { canvas, ctx } = makeCanvas(24, 24);
  rect(ctx, 0, 0, 24, 24, '#111214');
  rect(ctx, 1, 1, 22, 22, '#181B22');
  rect(ctx, 1, 1, 22, 1, style.accent);
  drawNpcFrame(ctx, style, 4, 2, 0);
  const url = toDataUrl(canvas);
  portraitCache[npcId] = url;
  return url;
};

export const buildCallejonNpcSpriteJobs = (k) =>
  Object.keys(NPC_APPEARANCES).map((npcId) =>
    loadCanvasSprite(k, npcId, createNpcSheet(npcId), {
      sliceX: 2,
      anims: { idle: { from: 0, to: 1, loop: true, speed: 2.2 } },
    })
  );
