import { useEffect, useRef } from 'react';

const BASE_SIZE = 112; // px
const BASE_HALF = BASE_SIZE / 2;
const KNOB_SIZE = 44; // px
const MAX_RADIUS = 38; // px
const DEADZONE = 0.15;
const EDGE_MARGIN = 10; // px para que el aro nunca se corte en los bordes

const TOUCH_LOCK_STYLE = {
  touchAction: 'none',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTouchCallout: 'none',
};

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

/**
 * Joystick virtual flotante automático (mitad izquierda del contenedor).
 * - Oculto en reposo; aparece justo donde se apoya el pulgar (con margen seguro).
 * - Rastreo estricto por touch.identifier para multitouch fluido con A/B en Safari iOS 15.
 * - Cero re-renders de React durante el arrastre.
 */
const VirtualJoystick = ({ onChange, disabled = false, topInset = 52 }) => {
  const zoneRef = useRef(null);
  const ringRef = useRef(null);
  const knobRef = useRef(null);
  const activeTouchIdRef = useRef(null);
  const mouseActiveRef = useRef(false);
  const originRef = useRef({ clientX: 0, clientY: 0 });
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const zoneEl = zoneRef.current;
    const ringEl = ringRef.current;
    const knobEl = knobRef.current;
    if (!zoneEl || !ringEl || !knobEl) return;

    const showRingAt = (relX, relY) => {
      ringEl.style.transform = `translate3d(${relX - BASE_HALF}px, ${relY - BASE_HALF}px, 0)`;
      ringEl.style.opacity = '1';
    };

    const setKnobOffset = (ox, oy) => {
      knobEl.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
    };

    const resetStick = () => {
      activeTouchIdRef.current = null;
      mouseActiveRef.current = false;
      ringEl.style.opacity = '0';
      setKnobOffset(0, 0);
      if (onChangeRef.current) {
        onChangeRef.current({ x: 0, y: 0 });
      }
    };

    if (disabled) {
      resetStick();
      return;
    }

    const startAt = (clientX, clientY) => {
      const rect = zoneEl.getBoundingClientRect();
      const minX = BASE_HALF + EDGE_MARGIN;
      const maxX = Math.max(minX, rect.width - BASE_HALF - EDGE_MARGIN);
      const minY = BASE_HALF + EDGE_MARGIN;
      const maxY = Math.max(minY, rect.height - BASE_HALF - EDGE_MARGIN);

      const relX = clamp(clientX - rect.left, minX, maxX);
      const relY = clamp(clientY - rect.top, minY, maxY);

      // Guardamos el centro efectivo en coordenadas de viewport para calcular el arrastre
      originRef.current = {
        clientX: rect.left + relX,
        clientY: rect.top + relY,
      };

      showRingAt(relX, relY);
      setKnobOffset(0, 0);
      if (onChangeRef.current) {
        onChangeRef.current({ x: 0, y: 0 });
      }
    };

    const moveTo = (clientX, clientY) => {
      const dx = clientX - originRef.current.clientX;
      const dy = clientY - originRef.current.clientY;
      const dist = Math.hypot(dx, dy);

      if (dist < 0.001) {
        setKnobOffset(0, 0);
        if (onChangeRef.current) onChangeRef.current({ x: 0, y: 0 });
        return;
      }

      const clampedDist = Math.min(dist, MAX_RADIUS);
      const nx = dx / dist;
      const ny = dy / dist;

      setKnobOffset(nx * clampedDist, ny * clampedDist);

      const rawMag = clampedDist / MAX_RADIUS;
      if (rawMag < DEADZONE) {
        if (onChangeRef.current) onChangeRef.current({ x: 0, y: 0 });
        return;
      }

      const scaledMag = Math.min(1, (rawMag - DEADZONE) / (1 - DEADZONE));
      if (onChangeRef.current) {
        onChangeRef.current({
          x: nx * scaledMag,
          y: ny * scaledMag,
        });
      }
    };

    // --- Eventos táctiles nativos (passive: false para iOS 15) ---
    const handleTouchStart = (event) => {
      if (activeTouchIdRef.current !== null) return;
      const touch = event.changedTouches && event.changedTouches[0];
      if (!touch) return;
      event.preventDefault();
      activeTouchIdRef.current = touch.identifier;
      startAt(touch.clientX, touch.clientY);
    };

    const handleTouchMove = (event) => {
      if (activeTouchIdRef.current === null) return;
      const touches = event.touches;
      for (let i = 0; i < touches.length; i++) {
        if (touches[i].identifier === activeTouchIdRef.current) {
          event.preventDefault();
          moveTo(touches[i].clientX, touches[i].clientY);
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

    // --- Respaldo para mouse / puntero en dispositivos híbridos ---
    const handleMouseDown = (event) => {
      if (activeTouchIdRef.current !== null || event.button !== 0) return;
      event.preventDefault();
      mouseActiveRef.current = true;
      startAt(event.clientX, event.clientY);
    };

    const handleWindowMouseMove = (event) => {
      if (!mouseActiveRef.current) return;
      event.preventDefault();
      moveTo(event.clientX, event.clientY);
    };

    const handleWindowMouseUp = () => {
      if (!mouseActiveRef.current) return;
      resetStick();
    };

    zoneEl.addEventListener('touchstart', handleTouchStart, { passive: false });
    zoneEl.addEventListener('touchmove', handleTouchMove, { passive: false });
    zoneEl.addEventListener('touchend', handleTouchEndOrCancel, { passive: false });
    zoneEl.addEventListener('touchcancel', handleTouchEndOrCancel, { passive: false });
    zoneEl.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);

    return () => {
      resetStick();
      zoneEl.removeEventListener('touchstart', handleTouchStart);
      zoneEl.removeEventListener('touchmove', handleTouchMove);
      zoneEl.removeEventListener('touchend', handleTouchEndOrCancel);
      zoneEl.removeEventListener('touchcancel', handleTouchEndOrCancel);
      zoneEl.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, [disabled]);

  return (
    <div
      ref={zoneRef}
      role="application"
      aria-label="Zona de joystick virtual flotante"
      onContextMenu={(e) => e.preventDefault()}
      style={{
        ...TOUCH_LOCK_STYLE,
        top: `${topInset}px`,
      }}
      className="absolute left-0 bottom-0 w-1/2 z-10 overflow-hidden"
    >
      {/* Aro flotante dinámico (oculto mientras no se toca) */}
      <div
        ref={ringRef}
        aria-hidden="true"
        style={{
          width: `${BASE_SIZE}px`,
          height: `${BASE_SIZE}px`,
          opacity: 0,
          transform: 'translate3d(-999px, -999px, 0)',
        }}
        className="absolute top-0 left-0 rounded-full bg-portal-surface/55 backdrop-blur-sm border border-portal-accent/55 shadow-xl flex items-center justify-center pointer-events-none transition-opacity duration-150 will-change-transform"
      >
        <div className="w-14 h-14 rounded-full border border-portal-border/50 pointer-events-none" />
        <div
          ref={knobRef}
          style={{
            width: `${KNOB_SIZE}px`,
            height: `${KNOB_SIZE}px`,
            transform: 'translate3d(0px, 0px, 0px)',
          }}
          className="absolute rounded-full bg-portal-accent/90 border-2 border-portal-accent shadow-[0_0_16px_rgba(103,232,249,0.4)] pointer-events-none will-change-transform"
        />
      </div>
    </div>
  );
};

export default VirtualJoystick;
