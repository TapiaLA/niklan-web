import { loadCanvasSprite, makeCanvas, px, rect, toDataUrl } from './canvasPrimitives';

// Personaje chibi (16x24, 4 direcciones x 4 frames)
export const createPlayerSheet = (pal, cloakTheme) => {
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

  ['down', 'up', 'left', 'right'].forEach((dir, rowIdx) => {
    for (let colIdx = 0; colIdx < 4; colIdx++) {
      drawFrame(dir, colIdx, colIdx * 16, rowIdx * 24);
    }
  });

  return toDataUrl(canvas);
};

// Mascota acompañante (16x16, 2 frames de brinco)
export const createPetSheet = (pal, species = 'owl') => {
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

  return toDataUrl(canvas);
};

export const buildCharacterSpriteJobs = (k, pal, { cloakTheme, petSpecies }) => {
  const jobs = [
    loadCanvasSprite(k, 'player_sheet', createPlayerSheet(pal, cloakTheme), {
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
  ];

  if (petSpecies) {
    jobs.push(
      loadCanvasSprite(k, 'pet_sheet', createPetSheet(pal, petSpecies), {
        sliceX: 2,
        anims: { hop: { from: 0, to: 1, loop: true, speed: 5 } },
      })
    );
  }

  return jobs;
};
