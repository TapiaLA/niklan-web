import kaplay from 'kaplay';
import { getThemePalette, resolvePetSpecies, resolvePlayerCloakTheme } from './palette';
import { loadAllSprites } from './sprites';
import { registerPlazaScene } from './scenes/plazaScene';
import { registerArcadeScene } from './scenes/arcadeScene';

/**
 * Polyfill mínimo para Array.prototype.at (usado internamente por KAPLAY v3001;
 * Safari iOS 15.0–15.3 no lo incluye nativamente).
 */
const ensureSafari15Compatibility = () => {
  if (typeof Array.prototype.at !== 'function') {
    Object.defineProperty(Array.prototype, 'at', {
      value(index) {
        const len = this.length >>> 0;
        const rel = Number(index) || 0;
        const k = rel >= 0 ? rel : len + rel;
        if (k < 0 || k >= len) return undefined;
        return this[k];
      },
      writable: true,
      enumerable: false,
      configurable: true,
    });
  }
};

/**
 * Detecta iOS / dispositivos móviles para fijar pixelDensity: 1
 * y activar viewport fullscreen automático en móviles.
 */
export const isMobileOrIOSDevice = () => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
  const isMobile = /Android|webOS|Mobile|Opera Mini|IEMobile/i.test(ua);
  const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 1024;
  return isIOS || isMobile || isSmallScreen;
};

/**
 * Monta una instancia aislada de KAPLAY sobre un <canvas> explícito de React
 * con teclado global inmediato (sin clic previo), joystick analógico 360°,
 * ciclo de 4 fases + temporadas festivas y limpieza estricta compatible con iOS 15.
 */
export const createMeowl2DGame = ({
  canvasEl,
  containerEl,
  inputRef,
  profile,
  theme = 'night',
  season = 'none',
  onReady,
  onError,
  onInteract,
  onNearbyChange,
  onArcadeHud,
  onArcadeEnd,
}) => {
  if (!canvasEl || !containerEl) return null;

  ensureSafari15Compatibility();

  const pal = getThemePalette(theme);
  const rect = containerEl.getBoundingClientRect();
  const initialW = Math.max(280, Math.round(rect.width || containerEl.clientWidth || 360));
  const initialH = Math.max(240, Math.round(rect.height || containerEl.clientHeight || 400));

  const pixelDensity = isMobileOrIOSDevice()
    ? 1
    : Math.min(window.devicePixelRatio || 1, 2);

  // Dimensiones explícitas antes de inicializar WebGL (nunca 0x0 en Safari iOS 15)
  canvasEl.tabIndex = 0;
  canvasEl.width = initialW * pixelDensity;
  canvasEl.height = initialH * pixelDensity;
  canvasEl.style.display = 'block';
  canvasEl.style.width = '100%';
  canvasEl.style.height = '100%';
  canvasEl.style.imageRendering = 'pixelated';
  canvasEl.style.touchAction = 'none';

  const focusCanvas = () => {
    if (!canvasEl || isMobileOrIOSDevice()) return;
    try {
      canvasEl.focus({ preventScroll: true });
    } catch {
      try {
        canvasEl.focus();
      } catch {
        // Ignorar en navegadores restringidos
      }
    }
  };

  let destroyed = false;
  let ready = false;
  let dialogOpen = false;
  let actionHandler = null;
  let dashHandler = null;
  let retireHandler = null;
  let resizeHandler = null;
  let chatBubbleHandler = null;
  let resizeDebounceTimer = null;
  let resizeObserver = null;
  let k = null;

  const reportError = (err, fallbackMsg) => {
    if (destroyed) return;
    const msg =
      err instanceof Error
        ? err.message
        : typeof err === 'string' && err.trim()
          ? err
          : fallbackMsg;
    if (onError) onError(msg || fallbackMsg);
  };

  // Listener de pérdida de contexto WebGL (típico en iOS bajo presión de memoria)
  const handleContextLost = (event) => {
    event.preventDefault();
    reportError(
      null,
      'Se perdió el contexto gráfico WebGL en este dispositivo. Pulsa "Reintentar" para recargar la escena.'
    );
  };
  canvasEl.addEventListener('webglcontextlost', handleContextLost, false);

  try {
    k = kaplay({
      global: false,
      canvas: canvasEl,
      crisp: true,
      pixelDensity,
      background: pal.bgRgb,
      touchToMouse: false,
      loadingScreen: false,
      focus: false,
    });
  } catch (err) {
    canvasEl.removeEventListener('webglcontextlost', handleContextLost, false);
    reportError(err, 'No se pudo inicializar el motor gráfico WebGL en este navegador.');
    return null;
  }

  if (typeof k.onError === 'function') {
    k.onError((err) => {
      reportError(err, 'Ocurrió un error gráfico en el motor 2D.');
    });
  }

  // Estado compartido de teclado global + vector analógico continuo [-1, 1]
  const fallbackInput = {
    analog: { x: 0, y: 0 },
    keyboard: { up: false, down: false, left: false, right: false, shift: false },
    sprintHeld: false,
  };
  const getInputState = () => (inputRef && inputRef.current ? inputRef.current : fallbackInput);

  const clearAllInputs = () => {
    const inp = getInputState();
    inp.analog.x = 0;
    inp.analog.y = 0;
    inp.keyboard.up = false;
    inp.keyboard.down = false;
    inp.keyboard.left = false;
    inp.keyboard.right = false;
    inp.keyboard.shift = false;
    inp.sprintHeld = false;
  };

  const cloakTheme = resolvePlayerCloakTheme({
    nivel: profile?.nivel ?? 1,
    rango: profile?.rango ?? '',
    esPresidente: Boolean(profile?.esPresidente),
    vinculado: Boolean(profile?.vinculado),
  });

  const petSpecies = profile?.mascota ? resolvePetSpecies(profile.mascota) : null;

  const normalizedProfile = {
    alias: profile?.alias || 'Visitante',
    nivel: profile?.nivel ?? 1,
    rango: profile?.rango || '',
    vinculado: Boolean(profile?.vinculado),
    petSpecies,
  };

  const bridge = {
    getProfile: () => normalizedProfile,
    getTheme: () => theme,
    getSeason: () => season,
    isDialogOpen: () => dialogOpen,
    isSprintHeld: () => {
      const inp = getInputState();
      return Boolean(inp.sprintHeld || inp.keyboard.shift);
    },
    getAnalogInput: () => getInputState().analog,
    getKeyboardInput: () => getInputState().keyboard,
    onInteract: (id) => {
      if (!destroyed && onInteract) onInteract(id);
    },
    onNearbyChange: (info) => {
      if (!destroyed && onNearbyChange) onNearbyChange(info);
    },
    onArcadeHud: (hud) => {
      if (!destroyed && onArcadeHud) onArcadeHud(hud);
    },
    onArcadeEnd: (summary) => {
      if (!destroyed && onArcadeEnd) onArcadeEnd(summary);
    },
    setActionHandler: (fn) => {
      actionHandler = fn;
    },
    setDashHandler: (fn) => {
      dashHandler = fn;
    },
    setRetireHandler: (fn) => {
      retireHandler = fn;
    },
    setResizeHandler: (fn) => {
      resizeHandler = fn;
    },
    setChatBubbleHandler: (fn) => {
      chatBubbleHandler = fn;
    },
  };

  // Sincronizar cámara y viewport tras giro de pantalla / fullscreen (debounce 150ms para Safari iOS)
  const scheduleViewportSync = () => {
    if (destroyed) return;
    if (resizeDebounceTimer) {
      window.clearTimeout(resizeDebounceTimer);
    }
    resizeDebounceTimer = window.setTimeout(() => {
      resizeDebounceTimer = null;
      if (destroyed || !ready) return;
      if (resizeHandler) {
        resizeHandler();
      }
    }, 150);
  };

  if (typeof k.onResize === 'function') {
    k.onResize(() => {
      if (!destroyed && ready && resizeHandler) {
        resizeHandler();
      }
    });
  }

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      scheduleViewportSync();
    });
    resizeObserver.observe(containerEl);
  }
  window.addEventListener('resize', scheduleViewportSync);
  window.addEventListener('orientationchange', scheduleViewportSync);

  // Cargar sprites procedurales con fase del día + temporada y arrancar en la Plaza
  loadAllSprites(k, { cloakTheme, petSpecies, theme, season })
    .then(() => {
      if (destroyed) return;
      try {
        registerPlazaScene(k, bridge);
        registerArcadeScene(k, bridge);
        ready = true;
        k.go('plaza');
        focusCanvas();
        if (onReady) onReady();
      } catch (err) {
        reportError(err, 'No se pudieron iniciar las escenas de Meowl 2D.');
      }
    })
    .catch((err) => {
      reportError(err, 'No se pudieron cargar las texturas de Meowl 2D.');
    });

  return {
    goToPlaza: () => {
      if (destroyed || !ready) return;
      clearAllInputs();
      dashHandler = null;
      retireHandler = null;
      resizeHandler = null;
      chatBubbleHandler = null;
      k.go('plaza');
      focusCanvas();
    },
    goToArcade: () => {
      if (destroyed || !ready) return;
      clearAllInputs();
      actionHandler = null;
      dashHandler = null;
      resizeHandler = null;
      chatBubbleHandler = null;
      k.go('arcade');
      focusCanvas();
    },
    retireArcade: () => {
      if (destroyed || !ready) return;
      if (retireHandler) retireHandler();
    },
    setDialogOpen: (open) => {
      dialogOpen = Boolean(open);
      if (dialogOpen) {
        clearAllInputs();
      } else {
        focusCanvas();
      }
    },
    focusCanvas,
    setSprintHeld: (held) => {
      getInputState().sprintHeld = Boolean(held);
    },
    setAnalogInput: ({ x = 0, y = 0 } = {}) => {
      const inp = getInputState();
      inp.analog.x = Number.isFinite(x) ? x : 0;
      inp.analog.y = Number.isFinite(y) ? y : 0;
    },
    clearAnalogInput: () => {
      const inp = getInputState();
      inp.analog.x = 0;
      inp.analog.y = 0;
    },
    triggerAction: () => {
      if (!destroyed && !dialogOpen && actionHandler) {
        actionHandler();
      }
    },
    triggerDash: () => {
      if (!destroyed && !dialogOpen && dashHandler) {
        dashHandler();
      }
    },
    showChatBubble: (text) => {
      if (!destroyed && chatBubbleHandler) {
        chatBubbleHandler(text);
      }
    },
    syncViewport: () => {
      scheduleViewportSync();
    },
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      actionHandler = null;
      dashHandler = null;
      retireHandler = null;
      resizeHandler = null;
      chatBubbleHandler = null;
      if (resizeDebounceTimer) {
        window.clearTimeout(resizeDebounceTimer);
        resizeDebounceTimer = null;
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      window.removeEventListener('resize', scheduleViewportSync);
      window.removeEventListener('orientationchange', scheduleViewportSync);
      canvasEl.removeEventListener('webglcontextlost', handleContextLost, false);
      try {
        if (k) k.quit();
      } catch {
        // Ignorar si KAPLAY ya cerró el contexto
      }
    },
  };
};
