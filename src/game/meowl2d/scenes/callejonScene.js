import { getThemePalette, SPRITE_SCALE, TILE_SIZE } from '../palette';
import {
  CALLEJON_COLS,
  CALLEJON_EXIT,
  CALLEJON_HEIGHT_PX,
  CALLEJON_ROWS,
  CALLEJON_SOUTH_PROPS,
  CALLEJON_STALLS,
  CALLEJON_TERRAIN,
  CALLEJON_WIDTH_PX,
  getCallejonSnowZone,
  resolveCallejonSpawn,
} from '../maps/callejonMap';
import { createCollisionWorld } from '../engine/collision';
import { createPlayerEntity, readMoveVector } from '../engine/playerController';
import { createPetFollower } from '../engine/petFollower';
import { createInteractionZones } from '../engine/interactionZones';
import { createFollowCamera } from '../engine/cameraController';
import { attachSnowWeather } from '../engine/snowWeather';

const PLAYER_SPEED = 152;
const SPRINT_SPEED = 232;

const resolveAlleyTile = (ch, snowZone) => {
  if (ch === 'n') return 'callejon_wall_north';
  if (ch === 's') return 'callejon_wall_south';
  if (ch === 'c') {
    return snowZone === 'transition'
      ? 'tile_curb_trans'
      : snowZone === 'cold'
        ? 'tile_curb_cold'
        : 'tile_curb';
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
  return snowZone === 'melted'
    ? 'tile_cobble_melted_a'
    : snowZone === 'transition'
      ? 'tile_cobble_trans_a'
      : snowZone === 'cold'
        ? 'tile_cobble_cold_a'
        : 'tile_cobble_a';
};

export const registerCallejonScene = (k, bridge) => {
  k.scene('callejon', (params = {}) => {
    const profile = bridge.getProfile();
    const pal = getThemePalette(bridge.getTheme());
    const isChristmas = bridge.getSeason() === 'christmas';
    const spawn = resolveCallejonSpawn(params?.spawnId);
    let exitTriggered = false;
    let entryGraceTimer = 0.45;

    bridge.onSceneChange('callejon');
    bridge.onNearbyChange(null);

    const collisionWorld = createCollisionWorld({
      colliders: [],
      width: CALLEJON_WIDTH_PX,
      height: CALLEJON_HEIGHT_PX,
      marginX: 20,
      marginTop: 4 * TILE_SIZE + 8,
      marginBottom: 2 * TILE_SIZE + 18,
    });

    // 1. Terreno horizontal (34x14) con mapa de calor realista en Navidad
    for (let row = 0; row < CALLEJON_ROWS; row++) {
      for (let col = 0; col < CALLEJON_COLS; col++) {
        const ch = CALLEJON_TERRAIN[row][col];
        const snowZone = isChristmas ? getCallejonSnowZone(col, row) : 'none';
        k.add([
          k.sprite(resolveAlleyTile(ch, snowZone)),
          k.pos(col * TILE_SIZE, row * TILE_SIZE),
          k.scale(SPRITE_SCALE),
          k.z(-1000),
        ]);
      }
    }

    // 2. 5 puestos estilo tianguis en el lado Norte + NPCs animados al frente
    CALLEJON_STALLS.forEach((stall) => {
      if (pal.lampLit) {
        k.add([
          k.sprite('fx_lamp_halo'),
          k.pos(stall.x, stall.y - 26),
          k.anchor('center'),
          k.scale(2.0),
          k.opacity(0.65),
          k.z(Math.floor(stall.y) + 250),
        ]);
      }

      k.add([
        k.sprite(stall.sprite, { anim: 'idle' }),
        k.pos(stall.x, stall.y),
        k.anchor('bot'),
        k.scale(SPRITE_SCALE),
        k.z(Math.floor(stall.y)),
      ]);

      collisionWorld.addCollider({
        x: stall.x + stall.collider.offsetX,
        y: stall.y + stall.collider.offsetY,
        w: stall.collider.w,
        h: stall.collider.h,
      });

      // NPC animado al frente del puesto
      k.add([
        k.sprite(stall.npcSprite, { anim: 'idle' }),
        k.pos(stall.npcX, stall.npcY),
        k.anchor('bot'),
        k.scale(SPRITE_SCALE),
        k.z(Math.floor(stall.npcY)),
      ]);
      collisionWorld.addCollider({
        x: stall.npcX - 11,
        y: stall.npcY - 14,
        w: 22,
        h: 14,
      });
    });

    // 3. Arco de salida Este de regreso a la Plaza
    k.add([
      k.sprite('callejon_exit_arch', { anim: 'glow' }),
      k.pos(CALLEJON_EXIT.x, CALLEJON_EXIT.y),
      k.anchor('bot'),
      k.scale(SPRITE_SCALE),
      k.z(Math.floor(CALLEJON_EXIT.y)),
    ]);

    // 4. Borde Sur bajo (cajas, botes y faroles bajos que nunca tapan al jugador)
    CALLEJON_SOUTH_PROPS.forEach((prop) => {
      const px = prop.col * TILE_SIZE + TILE_SIZE / 2;
      const py = prop.row * TILE_SIZE + TILE_SIZE;
      if (prop.isLamp && pal.lampLit) {
        k.add([
          k.sprite('fx_lamp_halo'),
          k.pos(px, py - 22),
          k.anchor('center'),
          k.scale(1.6),
          k.opacity(0.65),
          k.z(Math.floor(py) + 200),
        ]);
      }
      k.add([
        k.sprite(prop.sprite),
        k.pos(px, py),
        k.anchor('bot'),
        k.scale(SPRITE_SCALE),
        k.z(Math.floor(py)),
      ]);
    });

    // 5. Jugador chibi + mascota acompañante + zonas interactivas + clima navideño
    const playerEntity = createPlayerEntity(k, {
      x: spawn.x,
      y: spawn.y,
      pal,
      profile,
      withOverhead: true,
      initialFacing: spawn.facing || 'left',
    });

    bridge.setChatBubbleHandler((msg) => playerEntity.showChatBubble(msg));

    const petFollower = createPetFollower(k, {
      species: profile.petSpecies,
      spawnX: spawn.x,
      spawnY: spawn.y,
    });

    const zones = [...CALLEJON_STALLS, CALLEJON_EXIT];
    const interactionZones = createInteractionZones(k, {
      zones,
      pal,
      onNearbyChange: (info) => bridge.onNearbyChange(info),
    });

    const returnToPlaza = () => {
      if (exitTriggered) return;
      exitTriggered = true;
      bridge.goToScene('plaza', { spawnId: 'mercado_exit' });
    };

    bridge.setActionHandler(() => {
      if (bridge.isDialogOpen() || exitTriggered) return;
      const nearby = interactionZones.getNearby();
      if (!nearby) return;
      if (nearby.id === 'exit_plaza') {
        returnToPlaza();
      } else {
        bridge.onInteract(nearby.id);
      }
    });

    if (isChristmas) {
      attachSnowWeather(k, pal, { count: 36 });
    }

    // 6. Cámara suave horizontal acotada a 34x14 tiles
    const camera = createFollowCamera(k, {
      mapWidth: CALLEJON_WIDTH_PX,
      mapHeight: CALLEJON_HEIGHT_PX,
      getTarget: () => ({ x: playerEntity.obj.pos.x, y: playerEntity.obj.pos.y - 16 }),
    });
    bridge.setResizeHandler(camera.applyViewport);

    // 7. Loop principal del Callejón
    k.onUpdate(() => {
      const dt = Math.min(k.dt(), 0.05);
      if (entryGraceTimer > 0) entryGraceTimer = Math.max(0, entryGraceTimer - dt);

      const dialogOpen = bridge.isDialogOpen();
      const { mx, my, mag, moving } = readMoveVector(k, bridge, dialogOpen || exitTriggered);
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

      // Transición automática al caminar hasta el arco Este de salida
      if (
        !exitTriggered &&
        entryGraceTimer <= 0 &&
        !dialogOpen &&
        playerEntity.obj.pos.x >= CALLEJON_EXIT.triggerX &&
        playerEntity.obj.pos.y >= CALLEJON_EXIT.triggerMinY &&
        playerEntity.obj.pos.y <= CALLEJON_EXIT.triggerMaxY
      ) {
        returnToPlaza();
      }
    });
  });
};
