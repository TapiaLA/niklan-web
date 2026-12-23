import { escapeKaplayText, getThemePalette, SPRITE_SCALE, TILE_SIZE } from '../palette';

const ARENA_COLS = 20;
const ARENA_ROWS = 14;
const ARENA_W = ARENA_COLS * TILE_SIZE; // 640
const ARENA_H = ARENA_ROWS * TILE_SIZE; // 448

const PLAYER_SPEED = 178;
const DASH_SPEED = 440;
const DASH_DURATION = 0.16;
const DASH_COOLDOWN = 2.0;
const PULSE_COOLDOWN = 1.5;
const PULSE_RADIUS = 88;
const PULSE_STUN_SEC = 0.9;
const MAX_COINS_ON_FIELD = 3;
const COIN_SPAWN_INTERVAL = 1.65; // ~0.6 coins/s => ~7.5 coins/s y ~40 pts/s (muy debajo de límites anti-cheat 25/120)
const MAX_ENEMIES = 7;

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

export const registerArcadeScene = (k, bridge) => {
  k.scene('arcade', () => {
    const pal = getThemePalette(bridge.getTheme());
    bridge.onNearbyChange(null);

    // 1. Piso y muros perimetrales de la arena (Paleta Día / Noche)
    for (let row = 0; row < ARENA_ROWS; row++) {
      for (let col = 0; col < ARENA_COLS; col++) {
        const isWall =
          row === 0 || row === ARENA_ROWS - 1 || col === 0 || col === ARENA_COLS - 1;
        k.add([
          k.sprite(isWall ? 'tile_arena_wall' : 'tile_arena_floor'),
          k.pos(col * TILE_SIZE, row * TILE_SIZE),
          k.scale(SPRITE_SCALE),
          k.z(-1000),
        ]);
      }
    }

    // Halos de faroles en las 4 esquinas internas solo en modo Noche
    if (pal.lampLit) {
      [
        [1.5, 1.5],
        [ARENA_COLS - 1.5, 1.5],
        [1.5, ARENA_ROWS - 1.5],
        [ARENA_COLS - 1.5, ARENA_ROWS - 1.5],
      ].forEach(([cx, cy]) => {
        k.add([
          k.sprite('fx_lamp_halo'),
          k.pos(cx * TILE_SIZE, cy * TILE_SIZE),
          k.anchor('center'),
          k.scale(2),
          k.opacity(0.65),
          k.z(-900),
        ]);
      });
    }

    // 2. Estado de la partida
    let lives = 3;
    let score = 0;
    let coins = 0;
    let elapsedSec = 0;
    let invulnTimer = 0;
    let coinSpawnTimer = 0.6;
    let nextCheckpointSec = 10;
    let nextWaveSec = 20;
    let wave = 1;
    let lastHudTick = -1;
    let finished = false;

    // Habilidades tácticas (pulso defensivo y dash evasivo — no regalan coins extra)
    let pulseCd = 0;
    let dashCd = 0;
    let dashActiveTimer = 0;
    let dashDirX = 0;
    let dashDirY = 1;
    let lastMoveDirX = 0;
    let lastMoveDirY = 1;

    const checkpoints = [];
    const activeCoins = [];
    const activeEnemies = [];

    const innerMinX = TILE_SIZE + 18;
    const innerMaxX = ARENA_W - TILE_SIZE - 18;
    const innerMinY = TILE_SIZE + 28;
    const innerMaxY = ARENA_H - TILE_SIZE - 12;

    // 3. Jugador chibi en el centro de la arena
    let facing = 'down';
    let isMoving = false;
    const player = k.add([
      k.sprite('player_sheet', { anim: 'idle_down' }),
      k.pos(ARENA_W / 2, ARENA_H / 2 + 12),
      k.anchor('bot'),
      k.scale(SPRITE_SCALE),
      k.opacity(1),
      k.z(Math.floor(ARENA_H / 2 + 12)),
    ]);

    const emitHud = () => {
      bridge.onArcadeHud({
        lives,
        score,
        coins,
        elapsedSec: Math.floor(elapsedSec),
        wave,
        canRetire: elapsedSec >= 5 && !finished,
        pulseCd: Math.ceil(pulseCd * 10) / 10,
        dashCd: Math.ceil(dashCd * 10) / 10,
      });
    };

    const spawnFloatingPopup = (x, y, textStr, hexColor) => {
      const pop = k.add([
        k.text(escapeKaplayText(textStr), { size: 11 }),
        k.pos(x, y - 16),
        k.anchor('center'),
        k.color(k.Color.fromHex(hexColor)),
        k.opacity(1),
        k.z(9500),
      ]);
      let age = 0;
      pop.onUpdate(() => {
        age += k.dt();
        pop.pos.y -= 28 * k.dt();
        pop.opacity = Math.max(0, 1 - age / 0.75);
        if (age >= 0.75) {
          k.destroy(pop);
        }
      });
    };

    const spawnCoin = () => {
      if (activeCoins.length >= MAX_COINS_ON_FIELD || finished) return;

      let cx = ARENA_W / 2;
      let cy = ARENA_H / 2;
      for (let attempt = 0; attempt < 15; attempt++) {
        const tryX = randInt(innerMinX + 12, innerMaxX - 12);
        const tryY = randInt(innerMinY + 12, innerMaxY - 12);
        const farFromPlayer = Math.hypot(tryX - player.pos.x, tryY - player.pos.y) >= 92;
        const farFromCoins = activeCoins.every(
          (c) => Math.hypot(tryX - c.obj.pos.x, tryY - c.obj.pos.y) >= 56
        );
        if (farFromPlayer && farFromCoins) {
          cx = tryX;
          cy = tryY;
          break;
        }
      }

      const coinVal = randInt(10, 15);
      const ptsVal = randInt(50, 80);

      const obj = k.add([
        k.sprite('arcade_coin', { anim: 'spin' }),
        k.pos(cx, cy),
        k.anchor('center'),
        k.scale(SPRITE_SCALE),
        k.z(Math.floor(cy)),
      ]);

      activeCoins.push({ obj, coinVal, ptsVal });
    };

    const spawnEnemy = () => {
      if (activeEnemies.length >= MAX_ENEMIES || finished) return;

      let ex = innerMinX + 24;
      let ey = innerMinY + 24;
      for (let attempt = 0; attempt < 20; attempt++) {
        const tryX = randInt(innerMinX + 16, innerMaxX - 16);
        const tryY = randInt(innerMinY + 16, innerMaxY - 16);
        if (Math.hypot(tryX - player.pos.x, tryY - player.pos.y) >= 150) {
          ex = tryX;
          ey = tryY;
          break;
        }
      }

      const angle = Math.random() * Math.PI * 2;
      const baseSpeed = Math.min(134, 82 + (wave - 1) * 9);

      const obj = k.add([
        k.sprite('arcade_enemy', { anim: 'float' }),
        k.pos(ex, ey),
        k.anchor('center'),
        k.scale(SPRITE_SCALE),
        k.opacity(0.35),
        k.z(Math.floor(ey)),
      ]);

      activeEnemies.push({
        obj,
        vx: Math.cos(angle) * baseSpeed,
        vy: Math.sin(angle) * baseSpeed,
        speed: baseSpeed,
        warmup: 0.75, // 0.75s de aparición visible antes de hacer daño
        stunTimer: 0,
      });
    };

    // Ataque de pulso corto (A / E / Espacio): empuja y aturde patrullas cercanas sin regalar coins
    const triggerPulseAttack = () => {
      if (finished || bridge.isDialogOpen() || pulseCd > 0) return;
      pulseCd = PULSE_COOLDOWN;

      const cx = player.pos.x;
      const cy = player.pos.y - 16;

      // Efecto visual: onda expansiva cian
      const ring = k.add([
        k.circle(14),
        k.pos(cx, cy),
        k.anchor('center'),
        k.color(k.Color.fromHex('#67E8F9')),
        k.opacity(0.42),
        k.outline(2, k.Color.fromHex('#67E8F9')),
        k.z(8900),
      ]);
      let age = 0;
      ring.onUpdate(() => {
        age += k.dt();
        const t = Math.min(1, age / 0.28);
        ring.radius = 14 + (PULSE_RADIUS - 14) * t;
        ring.opacity = 0.42 * (1 - t);
        if (age >= 0.28) {
          k.destroy(ring);
        }
      });

      let pushedCount = 0;
      for (let i = 0; i < activeEnemies.length; i++) {
        const enemy = activeEnemies[i];
        if (enemy.warmup > 0) continue;
        const dx = enemy.obj.pos.x - cx;
        const dy = enemy.obj.pos.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist <= PULSE_RADIUS) {
          const nx = dist > 0.01 ? dx / dist : 1;
          const ny = dist > 0.01 ? dy / dist : 0;
          enemy.obj.pos.x = clamp(enemy.obj.pos.x + nx * 42, innerMinX, innerMaxX);
          enemy.obj.pos.y = clamp(enemy.obj.pos.y + ny * 42, TILE_SIZE + 16, ARENA_H - TILE_SIZE - 16);
          enemy.vx = nx * enemy.speed;
          enemy.vy = ny * enemy.speed;
          enemy.stunTimer = PULSE_STUN_SEC;
          pushedCount += 1;
        }
      }

      if (pushedCount > 0) {
        spawnFloatingPopup(cx, cy - 12, 'PULSO!', '#67E8F9');
      }
      emitHud();
    };

    // Dash direccional evasivo (B / Shift): cooldown 2s
    const triggerDash = () => {
      if (finished || bridge.isDialogOpen() || dashCd > 0) return;
      dashCd = DASH_COOLDOWN;
      dashActiveTimer = DASH_DURATION;
      dashDirX = lastMoveDirX;
      dashDirY = lastMoveDirY;
      invulnTimer = Math.max(invulnTimer, 0.22);

      // Estela visual breve
      const puff = k.add([
        k.circle(10),
        k.pos(player.pos.x, player.pos.y - 12),
        k.anchor('center'),
        k.color(k.Color.fromHex('#67E8F9')),
        k.opacity(0.45),
        k.z(Math.floor(player.pos.y) - 1),
      ]);
      let age = 0;
      puff.onUpdate(() => {
        age += k.dt();
        puff.opacity = Math.max(0, 0.45 * (1 - age / 0.22));
        if (age >= 0.22) k.destroy(puff);
      });

      emitHud();
    };

    const finishRun = (reason) => {
      if (finished) return;
      finished = true;
      emitHud();
      bridge.onArcadeEnd({
        puntaje: score,
        monedas: coins,
        duracion_cliente_seg: Math.max(1, Math.round(elapsedSec)),
        checkpoints: [...checkpoints],
        reason,
      });
    };

    // Permitir retiro seguro, pulso (A / E / Espacio) y dash (B / Shift)
    bridge.setRetireHandler(() => {
      if (!finished && elapsedSec >= 5) {
        finishRun('retired');
      }
    });
    bridge.setActionHandler(triggerPulseAttack);
    bridge.setDashHandler(triggerDash);
    k.onKeyPress('e', triggerPulseAttack);
    k.onKeyPress('space', triggerPulseAttack);
    k.onKeyPress('shift', triggerDash);

    // Inicio con 2 monedas y 2 patrullas
    spawnCoin();
    spawnCoin();
    spawnEnemy();
    spawnEnemy();
    emitHud();

    // Cámara auto-escalada para que TODA la arena (640x448) siempre sea visible en vertical y horizontal
    const updateArenaCamera = () => {
      const vw = Math.max(1, k.width());
      const vh = Math.max(1, k.height());
      const fitScale = clamp(Math.min((vw - 12) / ARENA_W, (vh - 12) / ARENA_H), 0.45, 1.2);
      if (typeof k.setCamScale === 'function') {
        k.setCamScale(fitScale);
      }
      k.camPos(k.vec2(ARENA_W / 2, ARENA_H / 2));
    };
    updateArenaCamera();
    bridge.setResizeHandler(updateArenaCamera);

    k.onUpdate(() => {
      if (finished) return;

      const dt = Math.min(k.dt(), 0.05);
      elapsedSec += dt;

      // Checkpoints exactos cada 10s sin llamadas HTTP durante la partida
      while (elapsedSec >= nextCheckpointSec) {
        checkpoints.push({
          t: nextCheckpointSec,
          pts: score,
          monedas: coins,
        });
        nextCheckpointSec += 10;
      }

      // Escalado gradual de dificultad cada 20s
      if (elapsedSec >= nextWaveSec) {
        wave += 1;
        nextWaveSec += 20;
        spawnEnemy();
        activeEnemies.forEach((enemy) => {
          enemy.speed = Math.min(138, enemy.speed + 6);
        });
        spawnFloatingPopup(player.pos.x, player.pos.y - 26, `OLEADA ${wave}`, '#FDE68A');
        emitHud();
      }

      // Reducir cooldowns de pulso y dash
      if (pulseCd > 0) pulseCd = Math.max(0, pulseCd - dt);
      if (dashCd > 0) dashCd = Math.max(0, dashCd - dt);

      // Actualizar HUD cada 0.5s (reloj + enfriamiento de botones A/B)
      const currentTick = Math.floor(elapsedSec * 2);
      if (currentTick !== lastHudTick) {
        lastHudTick = currentTick;
        emitHud();
      }

      // Movimiento del jugador en 360° (teclado + joystick analógico + dash direccional)
      let mx;
      let my;
      let kx = 0;
      let ky = 0;
      if (k.isKeyDown('left') || k.isKeyDown('a')) kx -= 1;
      if (k.isKeyDown('right') || k.isKeyDown('d')) kx += 1;
      if (k.isKeyDown('up') || k.isKeyDown('w')) ky -= 1;
      if (k.isKeyDown('down') || k.isKeyDown('s')) ky += 1;

      if (kx !== 0 || ky !== 0) {
        const kLen = Math.hypot(kx, ky);
        mx = kx / kLen;
        my = ky / kLen;
      } else {
        const stick = bridge.getAnalogInput();
        mx = stick.x;
        my = stick.y;
      }

      const moveMag = Math.hypot(mx, my);
      if (moveMag > 0.05) {
        lastMoveDirX = mx / moveMag;
        lastMoveDirY = my / moveMag;
      }

      if (dashActiveTimer > 0) {
        dashActiveTimer = Math.max(0, dashActiveTimer - dt);
        player.pos.x = clamp(player.pos.x + dashDirX * DASH_SPEED * dt, innerMinX, innerMaxX);
        player.pos.y = clamp(player.pos.y + dashDirY * DASH_SPEED * dt, innerMinY, innerMaxY);
      } else if (moveMag > 0.01) {
        const clampedMag = Math.min(1, moveMag);
        const stepX = (mx / moveMag) * clampedMag * PLAYER_SPEED * dt;
        const stepY = (my / moveMag) * clampedMag * PLAYER_SPEED * dt;
        player.pos.x = clamp(player.pos.x + stepX, innerMinX, innerMaxX);
        player.pos.y = clamp(player.pos.y + stepY, innerMinY, innerMaxY);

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
      } else if (isMoving) {
        isMoving = false;
        player.play(`idle_${facing}`);
      }

      player.z = Math.floor(player.pos.y);

      // Invulnerabilidad tras daño
      if (invulnTimer > 0) {
        invulnTimer = Math.max(0, invulnTimer - dt);
        player.opacity = Math.floor(invulnTimer * 14) % 2 === 0 ? 0.35 : 1;
      } else {
        player.opacity = 1;
      }

      // Aparición controlada de Meowl Coins
      coinSpawnTimer -= dt;
      if (coinSpawnTimer <= 0) {
        spawnCoin();
        coinSpawnTimer = COIN_SPAWN_INTERVAL;
      }

      // Recolección de monedas
      const playerCenterY = player.pos.y - 16;
      for (let i = activeCoins.length - 1; i >= 0; i--) {
        const entry = activeCoins[i];
        const dist = Math.hypot(player.pos.x - entry.obj.pos.x, playerCenterY - entry.obj.pos.y);
        if (dist <= 24) {
          coins += entry.coinVal;
          score += entry.ptsVal;
          spawnFloatingPopup(
            entry.obj.pos.x,
            entry.obj.pos.y,
            `+${entry.coinVal}c`,
            '#67E8F9'
          );
          k.destroy(entry.obj);
          activeCoins.splice(i, 1);
          emitHud();
        }
      }

      // Movimiento y colisión de patrullas sombrías
      for (let i = 0; i < activeEnemies.length; i++) {
        const enemy = activeEnemies[i];
        if (enemy.warmup > 0) {
          enemy.warmup = Math.max(0, enemy.warmup - dt);
          enemy.obj.opacity = enemy.warmup > 0 ? 0.4 : 1;
          continue;
        }

        if (enemy.stunTimer > 0) {
          enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
          enemy.obj.opacity = Math.floor(enemy.stunTimer * 16) % 2 === 0 ? 0.45 : 0.85;
          continue;
        }
        enemy.obj.opacity = 1;

        // Deriva suave hacia el jugador para mantener tensión sin ser imposible
        const toPlayerX = player.pos.x - enemy.obj.pos.x;
        const toPlayerY = playerCenterY - enemy.obj.pos.y;
        const distToPlayer = Math.hypot(toPlayerX, toPlayerY) || 1;
        enemy.vx += (toPlayerX / distToPlayer) * 24 * dt;
        enemy.vy += (toPlayerY / distToPlayer) * 24 * dt;

        // Normalizar velocidad al máximo de su oleada
        const curSpeed = Math.hypot(enemy.vx, enemy.vy) || 1;
        enemy.vx = (enemy.vx / curSpeed) * enemy.speed;
        enemy.vy = (enemy.vy / curSpeed) * enemy.speed;

        enemy.obj.pos.x += enemy.vx * dt;
        enemy.obj.pos.y += enemy.vy * dt;

        // Rebote en muros de la arena
        if (enemy.obj.pos.x <= innerMinX) {
          enemy.obj.pos.x = innerMinX;
          enemy.vx = Math.abs(enemy.vx);
        } else if (enemy.obj.pos.x >= innerMaxX) {
          enemy.obj.pos.x = innerMaxX;
          enemy.vx = -Math.abs(enemy.vx);
        }

        if (enemy.obj.pos.y <= TILE_SIZE + 16) {
          enemy.obj.pos.y = TILE_SIZE + 16;
          enemy.vy = Math.abs(enemy.vy);
        } else if (enemy.obj.pos.y >= ARENA_H - TILE_SIZE - 16) {
          enemy.obj.pos.y = ARENA_H - TILE_SIZE - 16;
          enemy.vy = -Math.abs(enemy.vy);
        }

        enemy.obj.z = Math.floor(enemy.obj.pos.y);

        // Colisión con el jugador
        if (invulnTimer <= 0 && distToPlayer <= 21) {
          lives = Math.max(0, lives - 1);
          invulnTimer = 1.35;
          spawnFloatingPopup(player.pos.x, player.pos.y - 22, '-1 ❤', pal.danger);
          emitHud();
          if (lives <= 0) {
            finishRun('defeated');
            return;
          }
        }
      }

      updateArenaCamera();
    });
  });
};
