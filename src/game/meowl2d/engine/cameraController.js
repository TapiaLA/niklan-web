import { clamp } from './collision';

/**
 * Cámara de seguimiento suave con lerp acotada a cualquier mapa (Plaza o interiores grandes).
 */
export const createFollowCamera = (
  k,
  {
    mapWidth,
    mapHeight,
    getTarget,
    compactHeightThreshold = 340,
    compactScale = 0.85,
    lerpSpeed = 7,
  }
) => {
  const getScale = () => (k.height() < compactHeightThreshold ? compactScale : 1);

  const computeClamped = (targetX, targetY) => {
    const scale = getScale();
    const vw = k.width() / scale;
    const vh = k.height() / scale;
    const cx = vw >= mapWidth ? mapWidth / 2 : clamp(targetX, vw / 2, mapWidth - vw / 2);
    const cy = vh >= mapHeight ? mapHeight / 2 : clamp(targetY, vh / 2, mapHeight - vh / 2);
    return k.vec2(cx, cy);
  };

  const initial = getTarget();
  let camCurrent = computeClamped(initial.x, initial.y);

  const applyViewport = () => {
    const scale = getScale();
    if (typeof k.setCamScale === 'function') {
      k.setCamScale(scale);
    }
    const target = getTarget();
    camCurrent = computeClamped(target.x, target.y);
    k.camPos(camCurrent);
  };

  const update = (dt) => {
    const target = getTarget();
    const desired = computeClamped(target.x, target.y);
    const factor = Math.min(1, dt * lerpSpeed);
    camCurrent = k.vec2(
      camCurrent.x + (desired.x - camCurrent.x) * factor,
      camCurrent.y + (desired.y - camCurrent.y) * factor
    );
    k.camPos(camCurrent);
  };

  applyViewport();

  return {
    applyViewport,
    update,
  };
};

/**
 * Cámara auto-escalada que mantiene visible el mapa completo (ideal para la Arena Arcade
 * o interiores compactos de habitación única).
 */
export const createFitCamera = (
  k,
  { mapWidth, mapHeight, padding = 12, minScale = 0.45, maxScale = 1.2 }
) => {
  const applyViewport = () => {
    const vw = Math.max(1, k.width());
    const vh = Math.max(1, k.height());
    const fitScale = clamp(
      Math.min((vw - padding) / mapWidth, (vh - padding) / mapHeight),
      minScale,
      maxScale
    );
    if (typeof k.setCamScale === 'function') {
      k.setCamScale(fitScale);
    }
    k.camPos(k.vec2(mapWidth / 2, mapHeight / 2));
  };

  applyViewport();

  return {
    applyViewport,
  };
};
