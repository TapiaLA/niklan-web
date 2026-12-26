/**
 * Sistema ligero de partículas de nieve dibujado en un solo handler onDraw
 * con arreglo fijo de copos reutilizables (ultra-ligero para Safari iOS 15).
 */
export const attachSnowWeather = (k, pal, { count = 46 } = {}) => {
  const flakes = [];
  const initW = Math.max(320, k.width());
  const initH = Math.max(320, k.height());

  for (let i = 0; i < count; i++) {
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

  return snowOverlay;
};
