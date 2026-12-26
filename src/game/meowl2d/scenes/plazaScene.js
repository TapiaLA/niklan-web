import { getThemePalette, SPRITE_SCALE, TILE_SIZE } from '../palette';
import {
  BENCHES,
  CALLEJON_ENTRY_ZONE,
  CHRISTMAS_TREE,
  getTileSnowZone,
  LAMPS,
  LANDMARKS,
  MAP_COLS,
  MAP_HEIGHT_PX,
  MAP_ROWS,
  MAP_WIDTH_PX,
  resolvePlazaSpawn,
  SNOWMEN,
  TERRAIN_GRID,
  TREES,
} from '../maps/plazaMap';
import { createCollisionWorld } from '../engine/collision';
import { createPlayerEntity, readMoveVector } from '../engine/playerController';
import { createPetFollower } from '../engine/petFollower';
import { createInteractionZones } from '../engine/interactionZones';
import { createFollowCamera } from '../engine/cameraController';
import { attachSnowWeather } from '../engine/snowWeather';

const PLAYER_SPEED = 152;
const SPRINT_SPEED = 232;

const resolveTileSprite = (ch, snowZone) => {
  if (ch === '.') {
    return snowZone === 'melted'
      ? 'tile_cobble_melted_a'
      : snowZone === 'transition'
        ? 'tile_cobble_trans_a'
        : snowZone === 'cold'
          ? 'tile_cobble_cold_a'
          : 'tile_cobble_a';
  }
  if (ch === ',') {
    return snowZone === 'melted'
      ? 'tile_cobble_melted_b'
      : snowZone === 'transition'
        ? 'tile_cobble_trans_b'
        : snowZone === 'cold'
          ? 'tile_cobble_cold_b'
          : 'tile_cobble_b';
  }
  if (ch === 'g') {
    return snowZone === 'transition'
      ? 'tile_grass_trans_a'
      : snowZone === 'cold'
        ? 'tile_grass_cold_a'
        : 'tile_grass_a';
  }
  if (ch === 'f') {
    return snowZone === 'transition'
      ? 'tile_grass_trans_b'
      : snowZone === 'cold'
        ? 'tile_grass_cold_b'
        : 'tile_grass_b';
  }
  if (ch === 'c') {
    return snowZone === 'transition'
      ? 'tile_curb_trans'
      : snowZone === 'cold'
        ? 'tile_curb_cold'
        : 'tile_curb';
  }
  return 'tile_fountain_water';
};

export const registerPlazaScene = (k, bridge) => {
  k.scene('plaza', (params = {}) => {
    const profile = bridge.getProfile();
    const pal = getThemePalette(bridge.getTheme());
    const isChristmas = bridge.getSeason() === 'christmas';
    const spawn = resolvePlazaSpawn(params?.spawnId);
    let doorTransitioning = false;
    let entryGraceTimer = 0.45;

    bridge.onSceneChange('plaza');
    bridge.onNearbyChange(null);

    const collisionWorld = createCollisionWorld({
      colliders: [],
      width: MAP_WIDTH_PX,
      height: MAP_HEIGHT_PX,
    });

    // 1. Terreno base con mapa de calor realista en Temporada de Navidad (z = -1000)
    for (let row = 0; row < MAP_ROWS; row++) {
      for (let col = 0; col < MAP_COLS; col++) {
        const ch = TERRAIN_GRID[row][col];
        const x = col * TILE_SIZE;
        const y = row * TILE_SIZE;
        const snowZone = isChristmas ? getTileSnowZone(col, row) : 'none';
        const spriteName = resolveTileSprite(ch, snowZone);
        const animName = ch === 'w' ? 'flow' : null;

        if (ch === 'w') {
          collisionWorld.addCollider({
            x: x + 2,
            y: y + 2,
            w: TILE_SIZE - 4,
            h: TILE_SIZE - 4,
          });
        }

        k.add([
          k.sprite(spriteName, animName ? { anim: animName } : undefined),
          k.pos(x, y),
          k.scale(SPRITE_SCALE),
          k.z(-1000),
        ]);
      }
    }

    // 2. Edificios / Landmarks 3/4 con Y-sorting (anchor en base)
    LANDMARKS.forEach((lm) => {
      let animOpt;
      if (lm.sprite === 'prop_blackmarket') {
        animOpt = { anim: 'neon' };
      } else if (lm.sprite === 'prop_portal') {
        animOpt = { anim: 'pulse' };
      } else if (isChristmas && (lm.sprite === 'prop_kiosk' || lm.sprite === 'prop_palace')) {
        animOpt = { anim: 'festive' };
      }

      k.add([
        k.sprite(lm.sprite, animOpt),
        k.pos(lm.x, lm.y),
        k.anchor('bot'),
        k.scale(SPRITE_SCALE),
        k.z(Math.floor(lm.y)),
      ]);

      collisionWorld.addCollider({
        x: lm.x + lm.collider.offsetX,
        y: lm.y + lm.collider.offsetY,
        w: lm.collider.w,
        h: lm.collider.h,
      });
    });

    // 2b. Elementos festivos de Navidad (Y-sorted y sin bloquear caminos)
    if (isChristmas) {
      if (
        pal.lampLit &&
        (pal.christmas.lightsMode === 'warm' || pal.christmas.lightsMode === 'bright')
      ) {
        k.add([
          k.sprite('fx_lamp_halo'),
          k.pos(CHRISTMAS_TREE.x, CHRISTMAS_TREE.y - 76),
          k.anchor('center'),
          k.scale(1.8),
          k.opacity(pal.christmas.lightsMode === 'bright' ? 0.72 : 0.5),
          k.z(Math.floor(CHRISTMAS_TREE.y) + 400),
        ]);
      }

      k.add([
        k.sprite('prop_christmas_tree', { anim: 'twinkle' }),
        k.pos(CHRISTMAS_TREE.x, CHRISTMAS_TREE.y),
        k.anchor('bot'),
        k.scale(SPRITE_SCALE),
        k.z(Math.floor(CHRISTMAS_TREE.y)),
      ]);
      collisionWorld.addCollider({
        x: CHRISTMAS_TREE.x + CHRISTMAS_TREE.collider.offsetX,
        y: CHRISTMAS_TREE.y + CHRISTMAS_TREE.collider.offsetY,
        w: CHRISTMAS_TREE.collider.w,
        h: CHRISTMAS_TREE.collider.h,
      });

      SNOWMEN.forEach(({ col, row }) => {
        const sx = col * TILE_SIZE + TILE_SIZE / 2;
        const sy = row * TILE_SIZE + TILE_SIZE;
        k.add([
          k.sprite('prop_snowman'),
          k.pos(sx, sy),
          k.anchor('bot'),
          k.scale(SPRITE_SCALE),
          k.z(Math.floor(sy)),
        ]);
        collisionWorld.addCollider({ x: sx - 10, y: sy - 14, w: 20, h: 12 });
      });
    }

    // 3. Árboles, bancas y faroles coloniales
    TREES.forEach(({ col, row }) => {
      const x = col * TILE_SIZE + TILE_SIZE / 2;
      const y = row * TILE_SIZE + TILE_SIZE;
      k.add([
        k.sprite('prop_tree'),
        k.pos(x, y),
        k.anchor('bot'),
        k.scale(SPRITE_SCALE),
        k.z(Math.floor(y)),
      ]);
      collisionWorld.addCollider({ x: x - 9, y: y - 14, w: 18, h: 12 });
    });

    BENCHES.forEach(({ col, row }) => {
      const x = col * TILE_SIZE + TILE_SIZE / 2;
      const y = row * TILE_SIZE + TILE_SIZE;
      k.add([
        k.sprite('prop_bench'),
        k.pos(x, y),
        k.anchor('bot'),
        k.scale(SPRITE_SCALE),
        k.z(Math.floor(y)),
      ]);
      collisionWorld.addCollider({ x: x - 20, y: y - 14, w: 40, h: 12 });
    });

    LAMPS.forEach(({ col, row }) => {
      const x = col * TILE_SIZE + TILE_SIZE / 2;
      const y = row * TILE_SIZE + TILE_SIZE;
      if (pal.lampLit) {
        k.add([
          k.sprite('fx_lamp_halo'),
          k.pos(x, y - 42),
          k.anchor('center'),
          k.scale(2.1),
          k.opacity(0.8),
          k.z(Math.floor(y) + 400),
        ]);
      }
      k.add([
        k.sprite('prop_lamp'),
        k.pos(x, y),
        k.anchor('bot'),
        k.scale(SPRITE_SCALE),
        k.z(Math.floor(y)),
      ]);
      collisionWorld.addCollider({ x: x - 6, y: y - 10, w: 12, h: 10 });
    });

    // 4. Jugador chibi, mascota acompañante, zonas interactivas y clima festivo
    const playerEntity = createPlayerEntity(k, {
      x: spawn.x,
      y: spawn.y,
      pal,
      profile,
      withOverhead: true,
      initialFacing: spawn.facing || 'down',
    });

    bridge.setChatBubbleHandler((msg) => playerEntity.showChatBubble(msg));

    const petFollower = createPetFollower(k, {
      species: profile.petSpecies,
      spawnX: spawn.x,
      spawnY: spawn.y,
    });

    const interactionZones = createInteractionZones(k, {
      zones: LANDMARKS,
      pal,
      onNearbyChange: (info) => bridge.onNearbyChange(info),
    });

    const enterCallejon = () => {
      if (doorTransitioning) return;
      doorTransitioning = true;
      bridge.goToScene('callejon', { spawnId: 'east_entry' });
    };

    bridge.setActionHandler(() => {
      if (bridge.isDialogOpen() || doorTransitioning) return;
      const nearby = interactionZones.getNearby();
      if (!nearby) return;
      if (nearby.id === 'mercado_negro') {
        enterCallejon();
      } else {
        bridge.onInteract(nearby.id);
      }
    });

    if (isChristmas) {
      attachSnowWeather(k, pal);
    }

    // 5. Cámara suave acotada al mapa
    const camera = createFollowCamera(k, {
      mapWidth: MAP_WIDTH_PX,
      mapHeight: MAP_HEIGHT_PX,
      getTarget: () => ({ x: playerEntity.obj.pos.x, y: playerEntity.obj.pos.y - 16 }),
    });
    bridge.setResizeHandler(camera.applyViewport);

    // 6. Loop principal de la Plaza
    k.onUpdate(() => {
      const dt = Math.min(k.dt(), 0.05);
      if (entryGraceTimer > 0) entryGraceTimer = Math.max(0, entryGraceTimer - dt);

      const dialogOpen = bridge.isDialogOpen();
      const { mx, my, mag, moving } = readMoveVector(k, bridge, dialogOpen || doorTransitioning);
      const isSprinting = !dialogOpen && (k.isKeyDown('shift') || bridge.isSprintHeld());
      const speed = isSprinting ? SPRINT_SPEED : PLAYER_SPEED;

      if (moving) {
        const clampedMag = Math.min(1, mag);
        const stepX = (mx / mag) * clampedMag * speed * dt;
        const stepY = (my / mag) * clampedMag * speed * dt;
        collisionWorld.moveWithSlide(playerEntity.obj.pos, stepX, stepY);
        petFollower.recordStep(playerEntity.obj.pos.x, playerEntity.obj.pos.y);
      }

      playerEntity.updateAnimation(mx, my, moving);
      playerEntity.syncVisuals(dt);
      petFollower.update(playerEntity.obj.pos.x, playerEntity.obj.pos.y, dt);
      interactionZones.update(playerEntity.obj.pos.x, playerEntity.obj.pos.y, dialogOpen);
      camera.update(dt);

      // Pisar frente al arco del Mercado Negro entra suavemente al Callejón
      if (
        !doorTransitioning &&
        entryGraceTimer <= 0 &&
        !dialogOpen &&
        playerEntity.obj.pos.x >= CALLEJON_ENTRY_ZONE.minX &&
        playerEntity.obj.pos.x <= CALLEJON_ENTRY_ZONE.maxX &&
        playerEntity.obj.pos.y >= CALLEJON_ENTRY_ZONE.minY &&
        playerEntity.obj.pos.y <= CALLEJON_ENTRY_ZONE.maxY
      ) {
        enterCallejon();
      }
    });
  });
};
