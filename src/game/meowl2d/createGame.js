import kaplay from 'kaplay';
import { getThemePalette, resolvePetSpecies, resolvePlayerCloakTheme } from './palette';
import { loadSpritesByGroup } from './sprites';
import { ensureSafari15Compatibility, isMobileOrIOSDevice } from './engine/safariCompat';
import { getSpriteGroupsForScene, registerAllScenes } from './engine/sceneRegistry';

export { isMobileOrIOSDevice };

/**
 * Monta una instancia aislada de KAPLAY sobre un <canvas> explícito de React
 * con carga modular de sprites por escena, navegación multi-escena (goToScene),
 * teclado global inmediato, joystick analógico 360° y compatibilidad Safari iOS 15.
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
  onSceneChange,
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
  let sceneTransitionSeq = 0;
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

  const resetSceneHandlers = () => {
    actionHandler = null;
    dashHandler = null;
    retireHandler = null;
    resizeHandler = null;
    chatBubbleHandler = null;
  };

  // Transición generalizada con carga bajo demanda de los sprites requeridos por la escena
  const goToScene = (sceneName, params = {}) => {
    if (destroyed || !ready) return;
    const seq = ++sceneTransitionSeq;
    clearAllInputs();

    const groups = getSpriteGroupsForScene(sceneName, season);
    loadSpritesByGroup(k, { theme, season, cloakTheme, petSpecies, groups })
      .then(() => {
        if (destroyed || seq !== sceneTransitionSeq) return;
        resetSceneHandlers();
        k.go(sceneName, params);
        focusCanvas();
      })
      .catch((err) => {
        reportError(err, `No se pudieron cargar las texturas de la escena "${sceneName}".`);
      });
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
    goToScene,
    onSceneChange: (sceneName) => {
      if (!destroyed && onSceneChange) onSceneChange(sceneName);
    },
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

  const scheduleViewportSync = () => {
    if (destroyed) return;
    if (resizeDebounceTimer) window.clearTimeout(resizeDebounceTimer);
    resizeDebounceTimer = window.setTimeout(() => {
      resizeDebounceTimer = null;
      if (!destroyed && ready && resizeHandler) resizeHandler();
    }, 150);
  };

  if (typeof k.onResize === 'function') {
    k.onResize(() => {
      if (!destroyed && ready && resizeHandler) resizeHandler();
    });
  }

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(scheduleViewportSync);
    resizeObserver.observe(containerEl);
  }
  window.addEventListener('resize', scheduleViewportSync);
  window.addEventListener('orientationchange', scheduleViewportSync);

  // Carga inicial únicamente de grupos necesarios para la Plaza (cuida VRAM en Safari iOS 15)
  const initialGroups = getSpriteGroupsForScene('plaza', season);
  loadSpritesByGroup(k, { theme, season, cloakTheme, petSpecies, groups: initialGroups })
    .then(() => {
      if (destroyed) return;
      try {
        registerAllScenes(k, bridge);
        ready = true;
        k.go('plaza', { spawnId: 'default' });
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
    goToScene,
    goToPlaza: (params = {}) => goToScene('plaza', params),
    goToCallejon: (params = {}) => goToScene('callejon', params),
    goToArcade: (params = {}) => goToScene('arcade', params),
    retireArcade: () => {
      if (!destroyed && ready && retireHandler) retireHandler();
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
      if (!destroyed && !dialogOpen && actionHandler) actionHandler();
    },
    triggerDash: () => {
      if (!destroyed && !dialogOpen && dashHandler) dashHandler();
    },
    showChatBubble: (text) => {
      if (!destroyed && chatBubbleHandler) chatBubbleHandler(text);
    },
    syncViewport: scheduleViewportSync,
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      resetSceneHandlers();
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
