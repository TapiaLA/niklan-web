import { useEffect, useRef } from 'react';

const BASE_SIZE = 116; // px (rango 112px–120px)
const KNOB_SIZE = 44; // px
const MAX_RADIUS = 36; // px de desplazamiento máximo desde el centro
const DEADZONE = 0.15;

const TOUCH_LOCK_STYLE = {
  touchAction: 'none',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTouchCallout: 'none',
};

/**
 * Joystick virtual analógico multitouch (compatible con Safari iOS 15).
 * Rastrea touch.identifier para permitir mover con el pulgar izquierdo
 * mientras se pulsa el botón A con el pulgar derecho simultáneamente.
 */
const VirtualJoystick = ({ onChange, disabled = false }) => {
  const baseRef = useRef(null);
  const knobRef = useRef(null);
  const activeTouchIdRef = useRef(null);
  const mouseActiveRef = useRef(false);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const baseEl = baseRef.current;
    const knobEl = knobRef.current;
    if (!baseEl || !knobEl) return;

    const setKnobOffset = (ox, oy, active) => {
      knobEl.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
      knobEl.style.opacity = active ? '1' : '0.88';
    };

    const resetStick = () => {
      activeTouchIdRef.current = null;
      mouseActiveRef.current = false;
      setKnobOffset(0, 0, false);
      if (onChangeRef.current) {
        onChangeRef.current({ x: 0, y: 0 });
      }
    };

    if (disabled) {
      resetStick();
      return;
    }

    const updateFromClientPoint = (clientX, clientY) => {
      const rect = baseEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist < 0.001) {
        setKnobOffset(0, 0, true);
        if (onChangeRef.current) onChangeRef.current({ x: 0, y: 0 });
        return;
      }

      const clampedDist = Math.min(dist, MAX_RADIUS);
      const nx = dx / dist;
      const ny = dy / dist;

      setKnobOffset(nx * clampedDist, ny * clampedDist, true);

      const rawMag = clampedDist / MAX_RADIUS;
      if (rawMag < DEADZONE) {
        if (onChangeRef.current) onChangeRef.current({ x: 0, y: 0 });
        return;
      }

      // Reescalar suavemente fuera de la deadzone a [0, 1]
      const scaledMag = Math.min(1, (rawMag - DEADZONE) / (1 - DEADZONE));
      if (onChangeRef.current) {
        onChangeRef.current({
          x: nx * scaledMag,
          y: ny * scaledMag,
        });
      }
    };

    // --- Eventos Táctiles nativos (passive: false para bloquear scroll/zoom en iOS 15) ---
    const handleTouchStart = (event) => {
      if (activeTouchIdRef.current !== null) return;
      const touch = event.changedTouches && event.changedTouches[0];
      if (!touch) return;
      event.preventDefault();
      activeTouchIdRef.current = touch.identifier;
      updateFromClientPoint(touch.clientX, touch.clientY);
    };

    const handleTouchMove = (event) => {
      if (activeTouchIdRef.current === null) return;
      const touches = event.touches;
      for (let i = 0; i < touches.length; i++) {
        if (touches[i].identifier === activeTouchIdRef.current) {
          event.preventDefault();
          updateFromClientPoint(touches[i].clientX, touches[i].clientY);
          return;
        }
      }
    };

    const handleTouchEndOrCancel = (event) => {
      if (activeTouchIdRef.current === null) return;
      const changed = event.changedTouches;
      for (let i = 0; i < changed.length; i++) {
        if (changed[i].identifier === activeTouchIdRef.current) {
          event.preventDefault();
          resetStick();
          return;
        }
      }
    };

    // --- Respaldo para mouse / puntero en escritorio o tablets híbridas ---
    const handleMouseDown = (event) => {
      if (activeTouchIdRef.current !== null || event.button !== 0) return;
      event.preventDefault();
      mouseActiveRef.current = true;
      updateFromClientPoint(event.clientX, event.clientY);
    };

    const handleWindowMouseMove = (event) => {
      if (!mouseActiveRef.current) return;
      event.preventDefault();
      updateFromClientPoint(event.clientX, event.clientY);
    };

    const handleWindowMouseUp = () => {
      if (!mouseActiveRef.current) return;
      resetStick();
    };

    baseEl.addEventListener('touchstart', handleTouchStart, { passive: false });
    baseEl.addEventListener('touchmove', handleTouchMove, { passive: false });
    baseEl.addEventListener('touchend', handleTouchEndOrCancel, { passive: false });
    baseEl.addEventListener('touchcancel', handleTouchEndOrCancel, { passive: false });
    baseEl.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);

    return () => {
      resetStick();
      baseEl.removeEventListener('touchstart', handleTouchStart);
      baseEl.removeEventListener('touchmove', handleTouchMove);
      baseEl.removeEventListener('touchend', handleTouchEndOrCancel);
      baseEl.removeEventListener('touchcancel', handleTouchEndOrCancel);
      baseEl.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, [disabled]);

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Joystick virtual de movimiento"
      onContextMenu={(e) => e.preventDefault()}
      style={{
        ...TOUCH_LOCK_STYLE,
        width: `${BASE_SIZE}px`,
        height: `${BASE_SIZE}px`,
      }}
      className="relative rounded-full bg-portal-surface/55 backdrop-blur-sm border border-portal-border/90 shadow-xl flex items-center justify-center"
    >
      {/* Anillo interior y guías direccionales sutiles */}
      <div
        className="w-16 h-16 rounded-full border border-portal-border/45 pointer-events-none"
        aria-hidden="true"
      />
      <span
        className="absolute top-2 left-1/2 -translate-x-1/2 w-1 h-1.5 rounded-full bg-portal-muted/45 pointer-events-none"
        aria-hidden="true"
      />
      <span
        className="absolute bottom-2 left-1/2 -translate-x-1/2 w-1 h-1.5 rounded-full bg-portal-muted/45 pointer-events-none"
        aria-hidden="true"
      />
      <span
        className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1 rounded-full bg-portal-muted/45 pointer-events-none"
        aria-hidden="true"
      />
      <span
        className="absolute right-2 top-1/2 -translate-y-1/2 w-1.5 h-1 rounded-full bg-portal-muted/45 pointer-events-none"
        aria-hidden="true"
      />

      {/* Perilla móvil (44px) */}
      <div
        ref={knobRef}
        aria-hidden="true"
        style={{
          width: `${KNOB_SIZE}px`,
          height: `${KNOB_SIZE}px`,
          transform: 'translate3d(0px, 0px, 0px)',
        }}
        className="absolute rounded-full bg-portal-accent/85 border-2 border-portal-accent shadow-[0_0_16px_rgba(103,232,249,0.35)] pointer-events-none will-change-transform"
      />
    </div>
  );
};

export default VirtualJoystick;
