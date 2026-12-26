import { SPRITE_SCALE } from '../palette';

/**
 * Seguidor de mascota acompañante estilo Pokémon Amarillo usando un historial corto
 * de posiciones del jugador (reutilizable en la Plaza y en interiores).
 */
export const createPetFollower = (
  k,
  { species, spawnX, spawnY, trailLength = 14, followDistance = 30, lerpSpeed = 8.5 }
) => {
  if (!species) {
    return {
      obj: null,
      recordStep: () => {},
      update: () => {},
    };
  }

  const obj = k.add([
    k.sprite('pet_sheet', { anim: 'hop' }),
    k.pos(spawnX - 28, spawnY + 4),
    k.anchor('bot'),
    k.scale(SPRITE_SCALE),
    k.z(Math.floor(spawnY)),
  ]);

  const trail = [];
  for (let i = 0; i < 18; i++) {
    trail.push({ x: spawnX - 24, y: spawnY + 2 });
  }

  const recordStep = (px, py) => {
    const last = trail[trail.length - 1];
    if (!last || Math.hypot(px - last.x, py - last.y) >= 4) {
      trail.push({ x: px, y: py });
      if (trail.length > trailLength) {
        trail.shift();
      }
    }
  };

  const update = (px, py, dt) => {
    if (trail.length === 0) return;
    const target = trail[0];
    const distToPlayer = Math.hypot(px - obj.pos.x, py - obj.pos.y);
    if (distToPlayer > followDistance) {
      const lerpFactor = Math.min(1, dt * lerpSpeed);
      obj.pos.x += (target.x - obj.pos.x) * lerpFactor;
      obj.pos.y += (target.y - obj.pos.y) * lerpFactor;
    }
    obj.z = Math.floor(obj.pos.y);
  };

  return {
    obj,
    recordStep,
    update,
  };
};
