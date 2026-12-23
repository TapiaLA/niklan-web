import kaplay from 'kaplay';
import { PALETTE, resolvePetSpecies, resolvePlayerCloakTheme } from './palette';
import { loadAllSprites } from './sprites';
import { registerPlazaScene } from './scenes/plazaScene';
import { registerArcadeScene } from './scenes/arcadeScene';

/**
 * Monta una instancia aislada de KAPLAY en `containerEl` con limpieza estricta
 * compatible con React StrictMode y Safari iOS 15.
 */
export const createMeowl2DGame = ({
  containerEl,
  profile,
  onReady,
  onInteract,
  onNearbyChange,
  onArcadeHud,
  onArcadeEnd,
}) => {
  if (!containerEl) return null;

  // Limpiar cualquier canvas residual previo (seguridad extra ante StrictMode)
  while (containerEl.firstChild) {
    containerEl.removeChild(containerEl.firstChild);
  }

  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.imageRendering = 'pixelated';
  canvas.style.touchAction = 'none';
  canvas.setAttribute('aria-label', 'Lienzo interactivo de Meowl 2D');
  containerEl.appendChild(canvas);

  const rect = containerEl.getBoundingClientRect();
  const initialW = Math.max(320, Math.round(rect.width || 640));
  const initialH = Math.max(320, Math.round(rect.height || 480));

  const k = kaplay({
    global: false,
    canvas,
    width: initialW,
    height: initialH,
    crisp: true,
    pixelDensity: Math.min(window.devicePixelRatio || 1, 2),
    background: PALETTE.bgRgb,
    touchToMouse: false,
    loadingScreen: false,
    focus: false,
  });

  let destroyed = false;
  let ready = false;
  let dialogOpen = false;
  let actionHandler = null;
  let retireHandler = null;

  const virtualInput = {
    up: false,
    down: false,
    left: false,
    right: false,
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
    isDialogOpen: () => dialogOpen,
    getVirtualInput: () => virtualInput,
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
    setRetireHandler: (fn) => {
      retireHandler = fn;
    },
  };

  // Prevenir scroll accidental de página con flechas o barra espaciadora mientras se juega
  const handleWindowKeyDown = (event) => {
    if (dialogOpen) return;
    if (
      event.key === 'ArrowUp' ||
      event.key === 'ArrowDown' ||
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight' ||
      event.key === ' '
    ) {
      const tag = event.target?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'BUTTON') {
        event.preventDefault();
      }
    }
  };
  window.addEventListener('keydown', handleWindowKeyDown, { passive: false });

  // Cargar sprites procedurales y arrancar la escena Plaza de Salvatierra
  loadAllSprites(k, { cloakTheme, petSpecies })
    .then(() => {
      if (destroyed) return;
      registerPlazaScene(k, bridge);
      registerArcadeScene(k, bridge);
      ready = true;
      k.go('plaza');
      if (onReady) onReady();
    })
    .catch(() => {
      if (!destroyed && onReady) onReady();
    });

  return {
    goToPlaza: () => {
      if (destroyed || !ready) return;
      virtualInput.up = false;
      virtualInput.down = false;
      virtualInput.left = false;
      virtualInput.right = false;
      retireHandler = null;
      k.go('plaza');
    },
    goToArcade: () => {
      if (destroyed || !ready) return;
      virtualInput.up = false;
      virtualInput.down = false;
      virtualInput.left = false;
      virtualInput.right = false;
      actionHandler = null;
      k.go('arcade');
    },
    retireArcade: () => {
      if (destroyed || !ready) return;
      if (retireHandler) retireHandler();
    },
    setDialogOpen: (open) => {
      dialogOpen = Boolean(open);
      if (dialogOpen) {
        virtualInput.up = false;
        virtualInput.down = false;
        virtualInput.left = false;
        virtualInput.right = false;
      }
    },
    setVirtualDir: (dir, active) => {
      if (dir in virtualInput) {
        virtualInput[dir] = Boolean(active);
      }
    },
    clearVirtualInput: () => {
      virtualInput.up = false;
      virtualInput.down = false;
      virtualInput.left = false;
      virtualInput.right = false;
    },
    triggerAction: () => {
      if (!destroyed && !dialogOpen && actionHandler) {
        actionHandler();
      }
    },
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      actionHandler = null;
      retireHandler = null;
      window.removeEventListener('keydown', handleWindowKeyDown);
      try {
        k.quit();
      } catch {
        // Ignorar si KAPLAY ya cerró el contexto
      }
      if (canvas.parentNode === containerEl) {
        containerEl.removeChild(canvas);
      }
    },
  };
};
