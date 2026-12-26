import { useState, useEffect, useRef, useCallback } from 'react';
import { usePageMeta } from '../hooks/usePageMeta';
import { MeowlApiError } from '../services/meowlApi';
import { createMeowl2DGame } from '../game/meowl2d/createGame';
import { useMeowlViewport } from '../game/meowl2d/hooks/useMeowlViewport';
import { useMeowlControls } from '../game/meowl2d/hooks/useMeowlControls';
import { useMeowlSession } from '../game/meowl2d/hooks/useMeowlSession';
import { GameErrorBoundary, RuntimeErrorOverlay } from '../components/meowl2d/GameErrorBoundary';
import { MeowlOverlayHud, MeowlTopBar } from '../components/meowl2d/MeowlHud';
import TouchControls from '../components/meowl2d/TouchControls';
import MeowlModals from '../components/meowl2d/modals/MeowlModals';
import { TOUCH_LOCK_STYLE } from '../components/meowl2d/meowlUiUtils';

const INITIAL_ARCADE_HUD = {
  lives: 3,
  score: 0,
  coins: 0,
  elapsedSec: 0,
  wave: 1,
  canRetire: false,
  pulseCd: 0,
  dashCd: 0,
};

const Meowl2D = () => {
  usePageMeta({
    title: 'Meowl 2D (Alpha 0.1) — Plaza de Salvatierra & Cacería Arcade | Niklan',
    description:
      'Explora la Plaza de Salvatierra en pixel-art 2D con tu personaje y mascota de Meowl RPG y compite en el modo Cacería Arcade.',
    canonicalPath: '/juegos/meowl-2d',
  });

  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const gameRef = useRef(null);

  const [sceneMode, setSceneMode] = useState('plaza');
  const [nearbyLandmark, setNearbyLandmark] = useState(null);
  const [activeDialog, setActiveDialog] = useState(null);
  const [remountTick, setRemountTick] = useState(0);
  const [readyMountKey, setReadyMountKey] = useState('');
  const [runtimeError, setRuntimeError] = useState('');
  const [arcadeHud, setArcadeHud] = useState(INITIAL_ARCADE_HUD);

  const clearRuntimeError = useCallback(() => setRuntimeError(''), []);

  const session = useMeowlSession({
    gameRef,
    sceneMode,
    setSceneMode,
    setActiveDialog,
    onClearError: clearRuntimeError,
  });

  const viewport = useMeowlViewport({ containerRef, gameRef });
  const isModalOpen = Boolean(activeDialog || session.arcadeResult || runtimeError);

  const controls = useMeowlControls({
    canvasRef,
    gameRef,
    sceneMode,
    activeDialog,
    setActiveDialog,
    isModalOpen,
    isFullscreen: viewport.isFullscreen,
    exitFullscreen: viewport.exitFullscreen,
    hasBlockingOverlay: Boolean(session.arcadeResult || runtimeError),
  });

  const handleArcadeEndRef = useRef(session.handleArcadeEnd);
  useEffect(() => {
    handleArcadeEndRef.current = session.handleArcadeEnd;
  }, [session.handleArcadeEnd]);

  // Listeners temporales de errores de runtime / promesas rechazadas en este visor
  useEffect(() => {
    const onWindowError = (event) => {
      const msg = event?.error?.message || event?.message;
      if (msg) setRuntimeError(String(msg));
    };
    const onUnhandledRejection = (event) => {
      const reason = event?.reason;
      const msg =
        reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : '';
      if (msg && !(reason instanceof MeowlApiError)) setRuntimeError(msg);
    };

    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => {
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  // Montaje y limpieza estricta de KAPLAY sobre <canvas> explícito (StrictMode + Safari iOS 15)
  const { playerSummary, loaded, activeTheme, activeSeason, activePalette } = session;
  const petKey = playerSummary.mascota
    ? `${playerSummary.mascota.tipo || ''}:${playerSummary.mascota.nombre || ''}`
    : '';
  const engineMountKey = `${loaded ? '1' : '0'}|${activeTheme}|${activeSeason}|${remountTick}|${playerSummary.vinculado ? '1' : '0'}|${playerSummary.alias}|${playerSummary.nivel}|${playerSummary.rango}|${playerSummary.esPresidente ? '1' : '0'}|${petKey}`;
  const gameReady = readyMountKey === engineMountKey && !runtimeError;

  useEffect(() => {
    if (!loaded || !canvasRef.current || !containerRef.current) return;

    let controller = null;
    try {
      controller = createMeowl2DGame({
        canvasEl: canvasRef.current,
        containerEl: containerRef.current,
        inputRef: controls.inputRef,
        profile: playerSummary,
        theme: activeTheme,
        season: activeSeason,
        onReady: () => setReadyMountKey(engineMountKey),
        onError: (msg) => setRuntimeError(msg),
        onSceneChange: (nextScene) => setSceneMode(nextScene),
        onInteract: (landmarkId) => {
          session.setStartError('');
          setActiveDialog(landmarkId);
        },
        onNearbyChange: (info) => setNearbyLandmark(info),
        onArcadeHud: (hud) => setArcadeHud(hud),
        onArcadeEnd: (summary) => handleArcadeEndRef.current(summary),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al iniciar Meowl 2D.';
      Promise.resolve().then(() => setRuntimeError(msg));
    }

    gameRef.current = controller;

    return () => {
      gameRef.current = null;
      if (controller) controller.destroy();
    };
    // engineMountKey agrupa exactamente las propiedades visuales/tema/reintento del canvas
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engineMountKey]);

  // Sincronizar bloqueo de movimiento y foco del canvas al abrir/cerrar modales
  useEffect(() => {
    gameRef.current?.setDialogOpen(isModalOpen);
  }, [isModalOpen]);

  const handleRetryEngine = useCallback(() => {
    setRuntimeError('');
    setSceneMode('plaza');
    setNearbyLandmark(null);
    setRemountTick((prev) => prev + 1);
  }, []);

  const handleSendLocalBubble = useCallback((text) => {
    gameRef.current?.showChatBubble(text);
    setActiveDialog(null);
  }, []);

  const handleRetireArcade = useCallback(() => gameRef.current?.retireArcade(), []);
  const { focusCanvas } = controls;
  const closeDialog = useCallback(() => {
    setActiveDialog(null);
    focusCanvas();
  }, [focusCanvas]);

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 lg:py-6 overflow-x-hidden">
      <div className="flex flex-col gap-3 h-auto min-w-0">
        <MeowlTopBar
          sceneMode={sceneMode}
          themePref={session.themePref}
          activePalette={activePalette}
          isFullscreen={viewport.isFullscreen}
          onSelectTheme={session.handleSelectTheme}
          onToggleFullscreen={viewport.toggleFullscreen}
          onToggleControls={() =>
            setActiveDialog((prev) => (prev === 'controls' ? null : 'controls'))
          }
          blurAndFocusCanvas={controls.blurAndFocusCanvas}
        />

        <GameErrorBoundary onReset={handleRetryEngine}>
          <section
            ref={containerRef}
            aria-label="Viewport del juego Meowl 2D"
            style={viewport.containerInlineStyle}
            className={
              viewport.isFullscreen
                ? 'fixed inset-0 z-[100] w-full bg-[#0D0E10] overflow-hidden'
                : 'relative w-full rounded-2xl overflow-hidden bg-[#0D0E10] border border-portal-border shadow-2xl'
            }
          >
            <canvas
              key={engineMountKey}
              ref={canvasRef}
              tabIndex={0}
              aria-label="Lienzo interactivo de Meowl 2D"
              className="block w-full h-full outline-none"
              style={TOUCH_LOCK_STYLE}
            />

            {(!loaded || !gameReady) && !runtimeError && (
              <div className="absolute inset-0 z-20 bg-portal-bg flex flex-col items-center justify-center gap-3 p-4 text-center">
                <div className="w-9 h-9 rounded-full border-2 border-portal-border border-t-portal-accent animate-spin" />
                <p className="font-portal-mono text-xs text-portal-muted">
                  Cargando Salvatierra ({activePalette.label})...
                </p>
              </div>
            )}

            <RuntimeErrorOverlay error={runtimeError} onRetry={handleRetryEngine} />

            <MeowlOverlayHud
              isFullscreen={viewport.isFullscreen}
              isCompactHud={viewport.isCompactHud}
              showTouchControls={viewport.showTouchControls}
              sceneMode={sceneMode}
              playerSummary={playerSummary}
              displayCoins={session.displayCoins}
              juegoEstado={session.juegoEstado}
              isPracticeRun={session.isPracticeRun}
              arcadeHud={arcadeHud}
              arcadeResult={session.arcadeResult}
              onRetireArcade={handleRetireArcade}
              onToggleFullscreen={viewport.toggleFullscreen}
              blurAndFocusCanvas={controls.blurAndFocusCanvas}
            />

            <TouchControls
              gameReady={gameReady}
              isModalOpen={isModalOpen}
              isFullscreen={viewport.isFullscreen}
              isCompactHud={viewport.isCompactHud}
              showTouchControls={viewport.showTouchControls}
              sceneMode={sceneMode}
              nearbyLandmark={nearbyLandmark}
              arcadeHud={arcadeHud}
              arcadeResult={session.arcadeResult}
              isPracticeRun={session.isPracticeRun}
              sprintPressed={controls.sprintPressed}
              onAnalogChange={controls.handleAnalogChange}
              onActionPress={controls.handleActionPress}
              onSecondaryPress={controls.handleSecondaryPress}
              onSecondaryRelease={controls.handleSecondaryRelease}
              onRetireArcade={handleRetireArcade}
              onOpenChat={() => setActiveDialog('chat')}
              onOpenBackpack={() => setActiveDialog('backpack')}
            />

            <MeowlModals
              activeDialog={activeDialog}
              runtimeError={runtimeError}
              sceneMode={sceneMode}
              session={session}
              blurAndFocusCanvas={controls.blurAndFocusCanvas}
              onOpenDialog={(nextDialog) => setActiveDialog(nextDialog)}
              onSendBubble={handleSendLocalBubble}
              onCloseDialog={closeDialog}
            />
          </section>
        </GameErrorBoundary>

        <footer className="hidden lg:flex items-center justify-between gap-4 text-[11px] font-portal-mono text-portal-muted px-1">
          <span>
            WASD: mover · Shift: correr/dash · E/Espacio: interactuar/pulso · T: chat · I: mochila
          </span>
          <span>
            {activePalette.label}
            {activeSeason === 'christmas' ? ' · Navidad' : ''} (
            {session.themePref === 'auto' ? 'Auto · México' : 'Manual'})
          </span>
        </footer>
      </div>
    </div>
  );
};

export default Meowl2D;
