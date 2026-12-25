import { useState, useEffect, useCallback, useMemo } from 'react';
import { isMobileOrIOSDevice } from '../createGame';

const getViewportSize = () => ({
  w: typeof window !== 'undefined' ? window.innerWidth : 390,
  h: typeof window !== 'undefined' ? window.innerHeight : 720,
});

const getNativeFullscreenElement = () =>
  typeof document !== 'undefined'
    ? document.fullscreenElement || document.webkitFullscreenElement || null
    : null;

/**
 * Gestiona el modo pantalla completa híbrido (CSS viewport fullscreen en iOS 15 +
 * requestFullscreen nativo en PC/Android), cálculo seguro de --meowl-vh,
 * bloqueo de scroll del body y auto-fullscreen inicial en móvil.
 */
export const useMeowlViewport = ({ containerRef, gameRef }) => {
  const [isMobileDevice] = useState(() => isMobileOrIOSDevice());
  const [isFullscreen, setIsFullscreen] = useState(() => isMobileOrIOSDevice());
  const [viewport, setViewport] = useState(getViewportSize);

  const isTouchDevice = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
  }, []);

  // Seguimiento responsivo del viewport real (window.innerHeight) con debounce 150ms
  useEffect(() => {
    let timer = null;
    const handleViewportChange = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = null;
        setViewport(getViewportSize());
        gameRef.current?.syncViewport();
      }, 150);
    };

    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('orientationchange', handleViewportChange);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('orientationchange', handleViewportChange);
    };
  }, [gameRef]);

  // Bloqueo de scroll del body en pantalla completa + sincronización con Fullscreen API nativa
  useEffect(() => {
    if (!isFullscreen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const syncTimer = window.setTimeout(() => {
      setViewport(getViewportSize());
      gameRef.current?.syncViewport();
    }, 80);

    const handleFsChange = () => {
      if (!getNativeFullscreenElement()) {
        setIsFullscreen(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);

    return () => {
      window.clearTimeout(syncTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, [isFullscreen, gameRef]);

  const enterFullscreen = useCallback(() => {
    setViewport(getViewportSize());
    setIsFullscreen(true);

    const el = containerRef.current;
    if (el) {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (typeof req === 'function') {
        try {
          const maybePromise = req.call(el);
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {
              // Safari iOS mantiene el modo viewport fullscreen CSS
            });
          }
        } catch {
          // Modo viewport fullscreen CSS sigue activo
        }
      }
    }
  }, [containerRef]);

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    if (getNativeFullscreenElement()) {
      const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
      if (typeof exitFn === 'function') {
        try {
          const maybePromise = exitFn.call(document);
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {});
          }
        } catch {
          // Ignorar
        }
      }
    }
    window.setTimeout(() => {
      setViewport(getViewportSize());
      gameRef.current?.syncViewport();
    }, 100);
  }, [gameRef]);

  const toggleFullscreen = useCallback(() => {
    if (isFullscreen) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  }, [isFullscreen, enterFullscreen, exitFullscreen]);

  const isLandscapeCompact = viewport.h < 500 && viewport.w > viewport.h;
  const isCompactHud = isFullscreen || isLandscapeCompact;
  const showTouchControls = isTouchDevice || viewport.w < 1024;

  // Altura explícita basada en window.innerHeight (sin depender de 100dvh para Safari iOS 15)
  const containerInlineStyle = useMemo(
    () =>
      isFullscreen
        ? {
            '--meowl-vh': `${viewport.h}px`,
            height: `${viewport.h}px`,
            paddingTop: 'env(safe-area-inset-top)',
            paddingBottom: 'env(safe-area-inset-bottom)',
            paddingLeft: 'env(safe-area-inset-left)',
            paddingRight: 'env(safe-area-inset-right)',
          }
        : {
            '--meowl-vh': `${viewport.h}px`,
            height: isLandscapeCompact
              ? `${Math.max(250, viewport.h - 124)}px`
              : `${Math.min(680, Math.max(360, Math.round(viewport.h * 0.66)))}px`,
          },
    [isFullscreen, isLandscapeCompact, viewport.h]
  );

  return {
    isMobileDevice,
    isTouchDevice,
    isFullscreen,
    isLandscapeCompact,
    isCompactHud,
    showTouchControls,
    containerInlineStyle,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
  };
};
