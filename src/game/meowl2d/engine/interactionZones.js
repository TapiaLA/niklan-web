import { escapeKaplayText } from '../palette';

/**
 * Detector de proximidad para landmarks, NPCs y puertas con indicador flotante
 * seguro (`E / A · <etiqueta>` escapado con escapeKaplayText).
 */
export const createInteractionZones = (k, { zones = [], pal, onNearbyChange }) => {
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

  let nearby = null;

  const update = (playerX, playerY, dialogOpen) => {
    let closest = null;
    let closestDist = Infinity;

    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      const d = Math.hypot(playerX - z.interactPoint.x, playerY - z.interactPoint.y);
      if (d <= z.interactRadius && d < closestDist) {
        closest = z;
        closestDist = d;
      }
    }

    if ((closest?.id ?? null) !== (nearby?.id ?? null)) {
      nearby = closest;
      if (onNearbyChange) {
        onNearbyChange(
          closest ? { id: closest.id, title: closest.title, label: closest.promptLabel } : null
        );
      }
    }

    if (nearby && !dialogOpen) {
      const bob = Math.sin(k.time() * 4.5) * 3;
      const px = nearby.interactPoint.x;
      const py = (nearby.promptY !== undefined ? nearby.promptY : nearby.y - 82) + bob;
      const textVal = `E / A · ${nearby.promptLabel}`;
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
  };

  return {
    update,
    getNearby: () => nearby,
  };
};
