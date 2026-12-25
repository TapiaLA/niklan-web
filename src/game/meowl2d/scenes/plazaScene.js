import { escapeKaplayText, getThemePalette, SPRITE_SCALE, TILE_SIZE } from '../palette';
import {
  BENCHES,
  CHRISTMAS_TREE,
  getTileSnowZone,
  LAMPS,
  LANDMARKS,
  MAP_COLS,
  MAP_HEIGHT_PX,
  MAP_ROWS,
  MAP_WIDTH_PX,
  PLAYER_SPAWN,
  SNOWMEN,
  TERRAIN_GRID,
  TREES,
} from '../mapData';

const PLAYER_SPEED = 152;
const SPRINT_SPEED = 232;
const PLAYER_HALF_W = 10;
const PLAYER_HALF_H = 7;

const rectsOverlap = (ax, ay, aw, ah, bx, by, bw, bh) =>
  ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

export const registerPlazaScene = (k, bridge) => {
  k.scene('plaza', () => {
    const profile = bridge.getProfile();
    const pal = getThemePalette(bridge.getTheme());
    const isChristmas = bridge.getSeason() === 'christmas';
    const colliders = [];

    // 1. Terreno base con mapa de calor realista en Temporada de Navidad (z = -1000)
    for (let row = 0; row < MAP_ROWS; row++) {
      for (let col = 0; col < MAP_COLS; col++) {
        const ch = TERRAIN_GRID[row][col];
        const x = col * TILE_SIZE;
        const y = row * TILE_SIZE;
        const snowZone = isChristmas ? getTileSnowZone(col, row) : 'none';

        let spriteName = 'tile_cobble_a';
        let animName = null;

        if (ch === '.') {
          spriteName =
            snowZone === 'melted'
              ? 'tile_cobble_melted_a'
              : snowZone === 'transition'
                ? 'tile_cobble_trans_a'
                : snowZone === 'cold'
                  ? 'tile_cobble_cold_a'
                  : 'tile_cobble_a';
        } else if (ch === ',') {
          spriteName =
            snowZone === 'melted'
              ? 'tile_cobble_melted_b'
              : snowZone === 'transition'
                ? 'tile_cobble_trans_b'
                : snowZone === 'cold'
                  ? 'tile_cobble_cold_b'
                  : 'tile_cobble_b';
        } else if (ch === 'g') {
          spriteName =
            snowZone === 'transition'
              ? 'tile_grass_trans_a'
              : snowZone === 'cold'
                ? 'tile_grass_cold_a'
                : 'tile_grass_a';
        } else if (ch === 'f') {
          spriteName =
            snowZone === 'transition'
              ? 'tile_grass_trans_b'
              : snowZone === 'cold'
                ? 'tile_grass_cold_b'
                : 'tile_grass_b';
        } else if (ch === 'c') {
          spriteName =
            snowZone === 'transition'
              ? 'tile_curb_trans'
              : snowZone === 'cold'
                ? 'tile_curb_cold'
                : 'tile_curb';
        } else if (ch === 'w') {
          spriteName = 'tile_fountain_water';
          animName = 'flow';
          colliders.push({ x: x + 2, y: y + 2, w: TILE_SIZE - 4, h: TILE_SIZE - 4 });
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

      colliders.push({
        x: lm.x + lm.collider.offsetX,
        y: lm.y + lm.collider.offsetY,
        w: lm.collider.w,
        h: lm.collider.h,
      });
    });

    // 2b. Elementos festivos de Navidad (Y-sorted y sin bloquear caminos)
    if (isChristmas) {
      // Pino de Navidad cerca del Kiosco
      if (pal.lampLit && (pal.christmas.lightsMode === 'warm' || pal.christmas.lightsMode === 'bright')) {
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
      colliders.push({
        x: CHRISTMAS_TREE.x + CHRISTMAS_TREE.collider.offsetX,
        y: CHRISTMAS_TREE.y + CHRISTMAS_TREE.collider.offsetY,
        w: CHRISTMAS_TREE.collider.w,
        h: CHRISTMAS_TREE.collider.h,
      });

      // Muñecos de nieve exclusivamente en zonas frías de pasto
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
        colliders.push({ x: sx - 10, y: sy - 14, w: 20, h: 12 });
      });
    }

    // 3. Árboles nocturnos (Y-sorted: tronco colisiona, copa caminable por detrás)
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
      colliders.push({ x: x - 9, y: y - 14, w: 18, h: 12 });
    });

    // 4. Bancas coloniales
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
      colliders.push({ x: x - 20, y: y - 14, w: 40, h: 12 });
    });

    // 5. Faroles coloniales (con halo cálido ámbar solo en modo Noche)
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
      colliders.push({ x: x - 6, y: y - 10, w: 12, h: 10 });
    });

    // 6. Jugador chibi (16x24 escalado 2x => 32x48)
    let facing = 'down';
    let isMoving = false;
    const player = k.add([
      k.sprite('player_sheet', { anim: 'idle_down' }),
      k.pos(PLAYER_SPAWN.x, PLAYER_SPAWN.y),
      k.anchor('bot'),
      k.scale(SPRITE_SCALE),
      k.z(Math.floor(PLAYER_SPAWN.y)),
    ]);

    // Etiqueta discreta con alias y Grado sobre el jugador (alto contraste Día / Noche)
    const labelText = profile.vinculado
      ? `${profile.alias} · G${profile.nivel}`
      : 'Visitante';

    const nameBg = k.add([
      k.rect(Math.max(58, labelText.length * 6.5 + 14), 17, { radius: 5 }),
      k.pos(player.pos.x, player.pos.y - 54),
      k.anchor('center'),
      k.color(pal.labelBgRgb[0], pal.labelBgRgb[1], pal.labelBgRgb[2]),
      k.opacity(pal.labelBgOpacity),
      k.z(9000),
    ]);

    const nameLabel = k.add([
      k.text(escapeKaplayText(labelText), { size: 10 }),
      k.pos(player.pos.x, player.pos.y - 54),
      k.anchor('center'),
      k.color(
        k.Color.fromHex(profile.vinculado ? pal.labelLinkedText : pal.labelGuestText)
      ),
      k.z(9001),
    ]);

    // Burbuja local de chat temporal sobre el personaje (vista previa Alpha 0.2)
    let chatBubbleTimer = 0;
    const chatBg = k.add([
      k.rect(120, 20, { radius: 6 }),
      k.pos(player.pos.x, player.pos.y - 76),
      k.anchor('center'),
      k.color(pal.labelBgRgb[0], pal.labelBgRgb[1], pal.labelBgRgb[2]),
      k.outline(1, k.Color.fromHex(pal.cyan)),
      k.opacity(0),
      k.z(9200),
    ]);
    const chatText = k.add([
      k.text('', { size: 10 }),
      k.pos(player.pos.x, player.pos.y - 76),
      k.anchor('center'),
      k.color(k.rgb(248, 250, 252)),
      k.opacity(0),
      k.z(9201),
    ]);

    bridge.setChatBubbleHandler((rawMsg) => {
      const clean = String(rawMsg || '').trim().slice(0, 36);
      if (!clean) return;
      chatText.text = escapeKaplayText(clean);
      chatBg.width = Math.max(76, clean.length * 6.4 + 16);
      chatBubbleTimer = 4.0;
    });

    // 7. Mascota acompañante (sigue a ~1 tile usando historial de posiciones)
    let pet = null;
    const trail = [];
    if (profile.petSpecies) {
      pet = k.add([
        k.sprite('pet_sheet', { anim: 'hop' }),
        k.pos(PLAYER_SPAWN.x - 28, PLAYER_SPAWN.y + 4),
        k.anchor('bot'),
        k.scale(SPRITE_SCALE),
        k.z(Math.floor(PLAYER_SPAWN.y)),
      ]);
      for (let i = 0; i < 18; i++) {
        trail.push({ x: PLAYER_SPAWN.x - 24, y: PLAYER_SPAWN.y + 2 });
      }
    }

    // 8. Indicador flotante E / A sobre el punto interactivo más cercano
    const promptBg = k.add([
      k.rect(128, 22, { radius: 6 }),
      k.pos(0, 0),
      k.anchor('center'),
      k.color(pal.labelBgRgb[0], pal.labelBgRgb[1], pal.labelBgRgb[2]),
      k.outline(1, k.Color.fromHex(pal.promptBorder)),
      k.opacity(0),
      k.z(9100),
    ]);
    const promptText = k.add([
      k.text('', { size: 10 }),
      k.pos(0, 0),
      k.anchor('center'),
      k.color(k.Color.fromHex(pal.promptText)),
      k.opacity(0),
      k.z(9101),
    ]);

    let nearbyLandmark = null;

    const canStandAt = (nx, ny) => {
      const minX = 16;
      const maxX = MAP_WIDTH_PX - 16;
      const minY = 24;
      const maxY = MAP_HEIGHT_PX - 10;
      if (nx < minX || nx > maxX || ny < minY || ny > maxY) return false;

      const boxX = nx - PLAYER_HALF_W;
      const boxY = ny - PLAYER_HALF_H * 2;
      const boxW = PLAYER_HALF_W * 2;
      const boxH = PLAYER_HALF_H * 2;

      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];
        if (rectsOverlap(boxX, boxY, boxW, boxH, c.x, c.y, c.w, c.h)) {
          return false;
        }
      }
      return true;
    };

    const triggerInteract = () => {
      if (bridge.isDialogOpen()) return;
      if (nearbyLandmark) {
        bridge.onInteract(nearbyLandmark.id);
      }
    };

    // Interacción gestionada por el puente global de teclado (sin clic previo) y botón táctil A
    bridge.setActionHandler(triggerInteract);

    // Partículas de nieve cayendo (arreglo fijo de 46 copos en 1 solo onDraw — ultra-ligero para iOS 15)
    if (isChristmas) {
      const FLAKE_COUNT = 46;
      const flakes = [];
      const initW = Math.max(320, k.width());
      const initH = Math.max(320, k.height());
      for (let i = 0; i < FLAKE_COUNT; i++) {
        const isNear = i % 3 === 0;
        flakes.push({
          x: Math.random() * initW,
          y: Math.random() * initH,
          speedY: isNear ? 28 + Math.random() * 16 : 14 + Math.random() * 10,
          driftAmp: isNear ? 16 + Math.random() * 10 : 8 + Math.random() * 6,
          driftFreq: 0.7 + Math.random() * 0.9,
          phase: Math.random() * Math.PI * 2,
          size: isNear ? 2 : 1,
          opacity: isNear ? pal.christmas.flakeAlphaNear : pal.christmas.flakeAlphaFar,
        });
      }

      const flakeColor = k.rgb(
        pal.christmas.flakeRgb[0],
        pal.christmas.flakeRgb[1],
        pal.christmas.flakeRgb[2]
      );

      const snowOverlay = k.add([k.pos(0, 0), k.fixed(), k.z(9800)]);

      snowOverlay.onUpdate(() => {
        const dt = Math.min(k.dt(), 0.05);
        const t = k.time();
        const sw = Math.max(320, k.width());
        const sh = Math.max(240, k.height());

        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.y += f.speedY * dt;
          f.x += Math.sin(t * f.driftFreq + f.phase) * f.driftAmp * dt;

          if (f.y > sh + 4) {
            f.y = -4;
            f.x = Math.random() * sw;
          }
          if (f.x < -4) f.x = sw + 4;
          else if (f.x > sw + 4) f.x = -4;
        }
      });

      snowOverlay.onDraw(() => {
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          k.drawRect({
            pos: k.vec2(Math.floor(f.x), Math.floor(f.y)),
            width: f.size,
            height: f.size,
            color: flakeColor,
            opacity: f.opacity,
          });
        }
      });
    }

    // Escala y cámara responsivas (nítidas en portrait y landscape móvil)
    const getPlazaScale = () => {
      const vh = k.height();
      return vh < 340 ? 0.85 : 1;
    };

    const computeClampedCam = (targetX, targetY) => {
      const scale = getPlazaScale();
      const vw = k.width() / scale;
      const vh = k.height() / scale;
      const cx =
        vw >= MAP_WIDTH_PX
          ? MAP_WIDTH_PX / 2
          : clamp(targetX, vw / 2, MAP_WIDTH_PX - vw / 2);
      const cy =
        vh >= MAP_HEIGHT_PX
          ? MAP_HEIGHT_PX / 2
          : clamp(targetY, vh / 2, MAP_HEIGHT_PX - vh / 2);
      return k.vec2(cx, cy);
    };

    const applyPlazaViewport = () => {
      const scale = getPlazaScale();
      if (typeof k.setCamScale === 'function') {
        k.setCamScale(scale);
      }
      camCurrent = computeClampedCam(player.pos.x, player.pos.y - 16);
      k.camPos(camCurrent);
    };

    let camCurrent = computeClampedCam(player.pos.x, player.pos.y - 16);
    applyPlazaViewport();
    bridge.setResizeHandler(applyPlazaViewport);

    // Loop principal de la Plaza
    k.onUpdate(() => {
      const dt = Math.min(k.dt(), 0.05);
      const dialogOpen = bridge.isDialogOpen();

      let mx = 0;
      let my = 0;

      if (!dialogOpen) {
        const kb = bridge.getKeyboardInput();
        let kx = 0;
        let ky = 0;
        if (kb.left || k.isKeyDown('left') || k.isKeyDown('a')) kx -= 1;
        if (kb.right || k.isKeyDown('right') || k.isKeyDown('d')) kx += 1;
        if (kb.up || k.isKeyDown('up') || k.isKeyDown('w')) ky -= 1;
        if (kb.down || k.isKeyDown('down') || k.isKeyDown('s')) ky += 1;

        if (kx !== 0 || ky !== 0) {
          const kLen = Math.hypot(kx, ky);
          mx = kx / kLen;
          my = ky / kLen;
        } else {
          const stick = bridge.getAnalogInput();
          mx = stick.x;
          my = stick.y;
        }
      }

      const moveMag = Math.hypot(mx, my);
      const movingNow = moveMag > 0.01;
      const isSprinting =
        !dialogOpen && (k.isKeyDown('shift') || bridge.isSprintHeld());
      const currentSpeed = isSprinting ? SPRINT_SPEED : PLAYER_SPEED;

      if (movingNow) {
        const clampedMag = Math.min(1, moveMag);
        const stepX = (mx / moveMag) * clampedMag * currentSpeed * dt;
        const stepY = (my / moveMag) * clampedMag * currentSpeed * dt;

        // Deslizamiento independiente en ejes X e Y para movimiento limpio en 360°
        if (canStandAt(player.pos.x + stepX, player.pos.y)) {
          player.pos.x += stepX;
        }
        if (canStandAt(player.pos.x, player.pos.y + stepY)) {
          player.pos.y += stepY;
        }

        // Dirección del sprite según el eje dominante
        const nextFacing =
          Math.abs(mx) >= Math.abs(my)
            ? mx < 0
              ? 'left'
              : 'right'
            : my < 0
              ? 'up'
              : 'down';

        if (!isMoving || nextFacing !== facing) {
          facing = nextFacing;
          player.play(`walk_${facing}`);
        }
        isMoving = true;

        // Registrar huella para mascota acompañante
        if (pet) {
          const last = trail[trail.length - 1];
          if (!last || Math.hypot(player.pos.x - last.x, player.pos.y - last.y) >= 4) {
            trail.push({ x: player.pos.x, y: player.pos.y });
            if (trail.length > 14) {
              trail.shift();
            }
          }
        }
      } else if (isMoving) {
        isMoving = false;
        player.play(`idle_${facing}`);
      }

      // Y-Sorting real del jugador y actualización de etiqueta + burbuja de chat
      player.z = Math.floor(player.pos.y);
      nameBg.pos.x = player.pos.x;
      nameBg.pos.y = player.pos.y - 54;
      nameLabel.pos.x = player.pos.x;
      nameLabel.pos.y = player.pos.y - 54;

      if (chatBubbleTimer > 0) {
        chatBubbleTimer = Math.max(0, chatBubbleTimer - dt);
        const fade = chatBubbleTimer < 0.6 ? chatBubbleTimer / 0.6 : 1;
        chatBg.pos.x = player.pos.x;
        chatBg.pos.y = player.pos.y - 76;
        chatBg.opacity = 0.9 * fade;
        chatText.pos.x = player.pos.x;
        chatText.pos.y = player.pos.y - 76;
        chatText.opacity = fade;
      } else {
        chatBg.opacity = 0;
        chatText.opacity = 0;
      }

      // Mascota siguiendo ~1 tile detrás (estilo Pikachu en Pokémon Amarillo)
      if (pet && trail.length > 0) {
        const target = trail[0];
        const distToPlayer = Math.hypot(player.pos.x - pet.pos.x, player.pos.y - pet.pos.y);
        if (distToPlayer > 30) {
          const lerpFactor = Math.min(1, dt * 8.5);
          pet.pos.x += (target.x - pet.pos.x) * lerpFactor;
          pet.pos.y += (target.y - pet.pos.y) * lerpFactor;
        }
        pet.z = Math.floor(pet.pos.y);
      }

      // Detección de punto interactivo cercano
      let closest = null;
      let closestDist = Infinity;
      for (let i = 0; i < LANDMARKS.length; i++) {
        const lm = LANDMARKS[i];
        const d = Math.hypot(
          player.pos.x - lm.interactPoint.x,
          player.pos.y - lm.interactPoint.y
        );
        if (d <= lm.interactRadius && d < closestDist) {
          closest = lm;
          closestDist = d;
        }
      }

      if ((closest?.id ?? null) !== (nearbyLandmark?.id ?? null)) {
        nearbyLandmark = closest;
        bridge.onNearbyChange(closest ? { id: closest.id, title: closest.title, label: closest.promptLabel } : null);
      }

      if (nearbyLandmark && !dialogOpen) {
        const bob = Math.sin(k.time() * 4.5) * 3;
        const px = nearbyLandmark.interactPoint.x;
        const py = nearbyLandmark.y - 82 + bob;
        const textVal = `E / A · ${nearbyLandmark.promptLabel}`;
        promptBg.width = Math.max(110, textVal.length * 6.5 + 16);
        promptBg.pos.x = px;
        promptBg.pos.y = py;
        promptBg.opacity = 0.9;
        promptText.text = escapeKaplayText(textVal);
        promptText.pos.x = px;
        promptText.pos.y = py;
        promptText.opacity = 1;
      } else {
        promptBg.opacity = 0;
        promptText.opacity = 0;
      }

      // Cámara suave con lerp acotada a bordes del mapa
      const desired = computeClampedCam(player.pos.x, player.pos.y - 16);
      const camLerp = Math.min(1, dt * 7);
      camCurrent = k.vec2(
        camCurrent.x + (desired.x - camCurrent.x) * camLerp,
        camCurrent.y + (desired.y - camCurrent.y) * camLerp
      );
      k.camPos(camCurrent);
    });
  });
};
