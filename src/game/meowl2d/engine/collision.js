export const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

export const rectsOverlap = (ax, ay, aw, ah, bx, by, bw, bh) =>
  ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

/**
 * Mundo de colisiones AABB con deslizamiento independiente por ejes X/Y,
 * reutilizable en la Plaza y en escenas de interiores de Fase 1.
 */
export const createCollisionWorld = ({
  colliders = [],
  width,
  height,
  marginX = 16,
  marginTop = 24,
  marginBottom = 10,
  halfW = 10,
  halfH = 7,
}) => {
  const minX = marginX;
  const maxX = width - marginX;
  const minY = marginTop;
  const maxY = height - marginBottom;

  const canStandAt = (nx, ny) => {
    if (nx < minX || nx > maxX || ny < minY || ny > maxY) return false;

    const boxX = nx - halfW;
    const boxY = ny - halfH * 2;
    const boxW = halfW * 2;
    const boxH = halfH * 2;

    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (rectsOverlap(boxX, boxY, boxW, boxH, c.x, c.y, c.w, c.h)) {
        return false;
      }
    }
    return true;
  };

  const moveWithSlide = (pos, stepX, stepY) => {
    if (canStandAt(pos.x + stepX, pos.y)) {
      pos.x += stepX;
    }
    if (canStandAt(pos.x, pos.y + stepY)) {
      pos.y += stepY;
    }
  };

  const addCollider = (rect) => {
    colliders.push(rect);
  };

  return {
    colliders,
    canStandAt,
    moveWithSlide,
    addCollider,
  };
};
