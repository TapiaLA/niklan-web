import { escapeKaplayText, SPRITE_SCALE } from '../palette';

/**
 * Lee el vector de movimiento 360° unificado desde el teclado global,
 * las teclas de KAPLAY y el joystick virtual analógico.
 */
export const readMoveVector = (k, bridge, disabled = false) => {
  if (disabled) {
    return { mx: 0, my: 0, mag: 0, moving: false };
  }

  const kb = bridge.getKeyboardInput();
  let kx = 0;
  let ky = 0;
  if (kb.left || k.isKeyDown('left') || k.isKeyDown('a')) kx -= 1;
  if (kb.right || k.isKeyDown('right') || k.isKeyDown('d')) kx += 1;
  if (kb.up || k.isKeyDown('up') || k.isKeyDown('w')) ky -= 1;
  if (kb.down || k.isKeyDown('down') || k.isKeyDown('s')) ky += 1;

  let mx;
  let my;
  if (kx !== 0 || ky !== 0) {
    const kLen = Math.hypot(kx, ky);
    mx = kx / kLen;
    my = ky / kLen;
  } else {
    const stick = bridge.getAnalogInput();
    mx = stick.x;
    my = stick.y;
  }

  const mag = Math.hypot(mx, my);
  return {
    mx,
    my,
    mag,
    moving: mag > 0.01,
  };
};

/**
 * Calcula la dirección de animación según el eje dominante.
 */
export const resolveFacing = (mx, my) =>
  Math.abs(mx) >= Math.abs(my) ? (mx < 0 ? 'left' : 'right') : my < 0 ? 'up' : 'down';

/**
 * Crea el personaje chibi del jugador con máquina de animaciones walk/idle,
 * Y-sorting automático, etiqueta flotante (opcional) y burbuja local de chat.
 */
export const createPlayerEntity = (
  k,
  { x, y, pal, profile, withOverhead = true, initialFacing = 'down' }
) => {
  let facing = initialFacing;
  let isMoving = false;
  let chatBubbleTimer = 0;

  const obj = k.add([
    k.sprite('player_sheet', { anim: `idle_${facing}` }),
    k.pos(x, y),
    k.anchor('bot'),
    k.scale(SPRITE_SCALE),
    k.opacity(1),
    k.z(Math.floor(y)),
  ]);

  let nameBg = null;
  let nameLabel = null;
  let chatBg = null;
  let chatText = null;

  if (withOverhead && profile && pal) {
    const labelText = profile.vinculado
      ? `${profile.alias} · G${profile.nivel}`
      : 'Visitante';

    nameBg = k.add([
      k.rect(Math.max(58, labelText.length * 6.5 + 14), 17, { radius: 5 }),
      k.pos(x, y - 54),
      k.anchor('center'),
      k.color(pal.labelBgRgb[0], pal.labelBgRgb[1], pal.labelBgRgb[2]),
      k.opacity(pal.labelBgOpacity),
      k.z(9000),
    ]);

    nameLabel = k.add([
      k.text(escapeKaplayText(labelText), { size: 10 }),
      k.pos(x, y - 54),
      k.anchor('center'),
      k.color(k.Color.fromHex(profile.vinculado ? pal.labelLinkedText : pal.labelGuestText)),
      k.z(9001),
    ]);

    chatBg = k.add([
      k.rect(120, 20, { radius: 6 }),
      k.pos(x, y - 76),
      k.anchor('center'),
      k.color(pal.labelBgRgb[0], pal.labelBgRgb[1], pal.labelBgRgb[2]),
      k.outline(1, k.Color.fromHex(pal.cyan)),
      k.opacity(0),
      k.z(9200),
    ]);

    chatText = k.add([
      k.text('', { size: 10 }),
      k.pos(x, y - 76),
      k.anchor('center'),
      k.color(k.rgb(248, 250, 252)),
      k.opacity(0),
      k.z(9201),
    ]);
  }

  const updateAnimation = (mx, my, movingNow) => {
    if (movingNow) {
      const nextFacing = resolveFacing(mx, my);
      if (!isMoving || nextFacing !== facing) {
        facing = nextFacing;
        obj.play(`walk_${facing}`);
      }
      isMoving = true;
    } else if (isMoving) {
      isMoving = false;
      obj.play(`idle_${facing}`);
    }
  };

  const syncVisuals = (dt = 0) => {
    obj.z = Math.floor(obj.pos.y);

    if (nameBg && nameLabel) {
      nameBg.pos.x = obj.pos.x;
      nameBg.pos.y = obj.pos.y - 54;
      nameLabel.pos.x = obj.pos.x;
      nameLabel.pos.y = obj.pos.y - 54;
    }

    if (chatBg && chatText) {
      if (chatBubbleTimer > 0) {
        chatBubbleTimer = Math.max(0, chatBubbleTimer - dt);
        const fade = chatBubbleTimer < 0.6 ? chatBubbleTimer / 0.6 : 1;
        chatBg.pos.x = obj.pos.x;
        chatBg.pos.y = obj.pos.y - 76;
        chatBg.opacity = 0.9 * fade;
        chatText.pos.x = obj.pos.x;
        chatText.pos.y = obj.pos.y - 76;
        chatText.opacity = fade;
      } else {
        chatBg.opacity = 0;
        chatText.opacity = 0;
      }
    }
  };

  const showChatBubble = (rawMsg) => {
    if (!chatBg || !chatText) return;
    const clean = String(rawMsg || '').trim().slice(0, 36);
    if (!clean) return;
    chatText.text = escapeKaplayText(clean);
    chatBg.width = Math.max(76, clean.length * 6.4 + 16);
    chatBubbleTimer = 4.0;
  };

  return {
    obj,
    getFacing: () => facing,
    updateAnimation,
    syncVisuals,
    showChatBubble,
  };
};
