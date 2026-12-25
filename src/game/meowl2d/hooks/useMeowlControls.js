import { useRef, useState, useEffect, useCallback } from 'react';
import { isMobileOrIOSDevice } from '../createGame';

const isTextInputFocused = () => {
  if (typeof document === 'undefined') return false;
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
};

/**
 * Maneja el puente de entrada compartido (inputRef), listeners globales de teclado
 * en window (WASD/flechas/Shift/E/Espacio/T/I/Escape), limpieza en window.blur
 * y helpers de foco seguro del <canvas> para teclado inmediato en PC.
 */
export const useMeowlControls = ({
  canvasRef,
  gameRef,
  sceneMode,
  activeDialog,
  setActiveDialog,
  isModalOpen,
  isFullscreen,
  exitFullscreen,
  hasBlockingOverlay,
}) => {
  const inputRef = useRef({
    analog: { x: 0, y: 0 },
    keyboard: { up: false, down: false, left: false, right: false, shift: false },
    sprintHeld: false,
  });

  const [sprintPressed, setSprintPressed] = useState(false);

  const clearInputs = useCallback(() => {
    const inp = inputRef.current;
    inp.analog.x = 0;
    inp.analog.y = 0;
    inp.keyboard.up = false;
    inp.keyboard.down = false;
    inp.keyboard.left = false;
    inp.keyboard.right = false;
    inp.keyboard.shift = false;
    inp.sprintHeld = false;
    setSprintPressed(false);
  }, []);

  const focusCanvas = useCallback(() => {
    if (gameRef.current?.focusCanvas) {
      gameRef.current.focusCanvas();
      return;
    }
    const canvasEl = canvasRef.current;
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
  }, [canvasRef, gameRef]);

  const blurAndFocusCanvas = useCallback(
    (event) => {
      if (event?.currentTarget && typeof event.currentTarget.blur === 'function') {
        event.currentTarget.blur();
      }
      focusCanvas();
    },
    [focusCanvas]
  );

  // Listeners globales de teclado (teclado inmediato en PC sin clic previo en el canvas)
  useEffect(() => {
    const handleKeyDown = (event) => {
      const typing = isTextInputFocused();

      if (event.key === 'Escape') {
        if (activeDialog) {
          setActiveDialog(null);
        } else if (isFullscreen) {
          exitFullscreen();
        }
        return;
      }

      if (typing || hasBlockingOverlay) return;

      const code = event.code || '';
      const key = (event.key || '').toLowerCase();

      // Atajos de utilidad de la Plaza (T: Chat, I: Mochila) — permiten abrir y cerrar toggle
      if (sceneMode === 'plaza' && !event.repeat) {
        if (key === 't') {
          event.preventDefault();
          setActiveDialog((prev) => (prev === 'chat' ? null : 'chat'));
          return;
        }
        if (key === 'i') {
          event.preventDefault();
          setActiveDialog((prev) => (prev === 'backpack' ? null : 'backpack'));
          return;
        }
      }

      if (isModalOpen) return;

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space' ||
        key === ' '
      ) {
        event.preventDefault();
      }

      const kb = inputRef.current.keyboard;
      if (code === 'ArrowUp' || code === 'KeyW' || key === 'w') {
        kb.up = true;
      } else if (code === 'ArrowDown' || code === 'KeyS' || key === 's') {
        kb.down = true;
      } else if (code === 'ArrowLeft' || code === 'KeyA' || key === 'a') {
        kb.left = true;
      } else if (code === 'ArrowRight' || code === 'KeyD' || key === 'd') {
        kb.right = true;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || key === 'shift') {
        kb.shift = true;
        if (!event.repeat) {
          gameRef.current?.triggerDash();
        }
      } else if (
        (code === 'KeyE' || code === 'Space' || key === 'e' || key === ' ') &&
        !event.repeat
      ) {
        gameRef.current?.triggerAction();
      }
    };

    const handleKeyUp = (event) => {
      const code = event.code || '';
      const key = (event.key || '').toLowerCase();
      const kb = inputRef.current.keyboard;

      if (code === 'ArrowUp' || code === 'KeyW' || key === 'w') {
        kb.up = false;
      } else if (code === 'ArrowDown' || code === 'KeyS' || key === 's') {
        kb.down = false;
      } else if (code === 'ArrowLeft' || code === 'KeyA' || key === 'a') {
        kb.left = false;
      } else if (code === 'ArrowRight' || code === 'KeyD' || key === 'd') {
        kb.right = false;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || key === 'shift') {
        kb.shift = false;
      }
    };

    const handleWindowBlur = () => {
      clearInputs();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        clearInputs();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [
    activeDialog,
    setActiveDialog,
    isFullscreen,
    exitFullscreen,
    isModalOpen,
    hasBlockingOverlay,
    sceneMode,
    gameRef,
    clearInputs,
  ]);

  const handleAnalogChange = useCallback(
    (vec) => {
      inputRef.current.analog.x = Number.isFinite(vec?.x) ? vec.x : 0;
      inputRef.current.analog.y = Number.isFinite(vec?.y) ? vec.y : 0;
      gameRef.current?.setAnalogInput(vec);
    },
    [gameRef]
  );

  const handleActionPress = useCallback(() => {
    gameRef.current?.triggerAction();
  }, [gameRef]);

  const handleSecondaryPress = useCallback(() => {
    if (sceneMode === 'plaza') {
      setSprintPressed(true);
      inputRef.current.sprintHeld = true;
      gameRef.current?.setSprintHeld(true);
    } else {
      gameRef.current?.triggerDash();
    }
  }, [sceneMode, gameRef]);

  const handleSecondaryRelease = useCallback(() => {
    setSprintPressed(false);
    inputRef.current.sprintHeld = false;
    gameRef.current?.setSprintHeld(false);
  }, [gameRef]);

  return {
    inputRef,
    sprintPressed,
    focusCanvas,
    blurAndFocusCanvas,
    handleAnalogChange,
    handleActionPress,
    handleSecondaryPress,
    handleSecondaryRelease,
  };
};
