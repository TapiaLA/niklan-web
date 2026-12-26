import VirtualJoystick from '../VirtualJoystick';
import { TOUCH_LOCK_STYLE } from './meowlUiUtils';

/**
 * Capa de controles táctiles y botones de utilidad en pantalla:
 * - Botones flotantes de Chat y Mochila arriba a la derecha (solo en Plaza).
 * - Joystick virtual flotante en la mitad izquierda (solo en móvil/táctil).
 * - Arco ergonómico B (Correr/Dash) + A (Interactuar/Pulso) + Retirarse abajo a la derecha.
 */
const TouchControls = ({
  gameReady,
  isModalOpen,
  isFullscreen,
  isCompactHud,
  showTouchControls,
  sceneMode,
  nearbyLandmark,
  arcadeHud,
  arcadeResult,
  isPracticeRun,
  sprintPressed,
  onAnalogChange,
  onActionPress,
  onSecondaryPress,
  onSecondaryRelease,
  onRetireArcade,
  onOpenChat,
  onOpenBackpack,
}) => {
  if (!gameReady || isModalOpen) return null;
  const isWorldScene = sceneMode !== 'arcade';

  return (
    <>
      {/* Botones de utilidad superior derecha (Plaza y Callejón: Chat y Mochila) */}
      {isWorldScene && (
        <div
          style={
            isFullscreen
              ? {
                  top: 'calc(3.2rem + env(safe-area-inset-top))',
                  right: 'calc(0.6rem + env(safe-area-inset-right))',
                }
              : undefined
          }
          className={`absolute z-10 flex flex-col gap-1.5 ${
            isFullscreen ? '' : 'top-12 right-2.5'
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenChat();
            }}
            aria-label="Abrir Chat de la Plaza (T)"
            title="Chat de la Plaza (T)"
            className="w-10 h-10 rounded-xl bg-portal-bg/80 backdrop-blur-md border border-portal-border hover:border-portal-accent text-portal-text hover:text-portal-accent flex items-center justify-center shadow-lg transition-colors"
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              chat_bubble
            </span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenBackpack();
            }}
            aria-label="Abrir Mochila e Inventario (I)"
            title="Mochila (I)"
            className="w-10 h-10 rounded-xl bg-portal-bg/80 backdrop-blur-md border border-portal-border hover:border-portal-accent text-portal-text hover:text-portal-accent flex items-center justify-center shadow-lg transition-colors"
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              backpack
            </span>
          </button>
        </div>
      )}

      {/* Joystick flotante dinámico (mitad izquierda, oculto en reposo) */}
      {showTouchControls && (
        <VirtualJoystick
          onChange={onAnalogChange}
          disabled={isModalOpen}
          topInset={isCompactHud ? 44 : 52}
        />
      )}

      {/* Clúster ergonómico inferior derecho (Arco B + A + Retirarse) */}
      {showTouchControls && (
        <div
          style={
            isFullscreen
              ? {
                  bottom: 'calc(0.85rem + env(safe-area-inset-bottom))',
                  right: 'calc(0.85rem + env(safe-area-inset-right))',
                }
              : undefined
          }
          className={`absolute z-20 pointer-events-none flex flex-col items-end gap-2 ${
            isFullscreen ? '' : 'bottom-3 right-3'
          }`}
        >
          {/* Etiqueta de edificio/NPC cercano (Plaza o Callejón) */}
          {isWorldScene && nearbyLandmark && (
            <span className="font-portal-mono text-[10px] px-2.5 py-0.5 rounded-full bg-portal-bg/85 border border-portal-accent/55 text-portal-accent max-w-[150px] truncate shadow">
              {nearbyLandmark.label}
            </span>
          )}

          {/* Botón rápido Retirarse (Arcade) */}
          {sceneMode === 'arcade' && !arcadeResult && (
            <button
              type="button"
              disabled={!arcadeHud.canRetire}
              aria-label={isPracticeRun ? 'Terminar práctica' : 'Retirarse y cobrar'}
              style={TOUCH_LOCK_STYLE}
              onClick={() => {
                if (arcadeHud.canRetire) onRetireArcade();
              }}
              onContextMenu={(e) => e.preventDefault()}
              className={`pointer-events-auto min-h-[34px] px-3 py-1 rounded-full border font-display text-[11px] font-bold inline-flex items-center gap-1 shadow-lg transition-colors ${
                arcadeHud.canRetire
                  ? 'bg-portal-success-bg/95 border-portal-success text-portal-success'
                  : 'bg-portal-bg/75 border-portal-border text-portal-muted opacity-65'
              }`}
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                savings
              </span>
              <span>
                {arcadeHud.canRetire
                  ? isPracticeRun
                    ? 'Terminar'
                    : 'Retirarse'
                  : `${Math.max(1, 5 - arcadeHud.elapsedSec)}s`}
              </span>
            </button>
          )}

          {/* Arco ergonómico: Botón secundario B (izquierda) + Botón principal A (derecha) */}
          <div className="pointer-events-auto flex items-end gap-3" style={TOUCH_LOCK_STYLE}>
            {/* Botón B (Mediano): Correr en exploración / Dash direccional en Arcade */}
            <button
              type="button"
              aria-label={isWorldScene ? 'Correr (B)' : 'Dash evasivo (B)'}
              style={TOUCH_LOCK_STYLE}
              onPointerDown={onSecondaryPress}
              onPointerUp={onSecondaryRelease}
              onPointerCancel={onSecondaryRelease}
              onPointerLeave={() => {
                if (sprintPressed) onSecondaryRelease();
              }}
              onContextMenu={(e) => e.preventDefault()}
              className={`relative mb-1 w-12 h-12 rounded-full border-2 flex flex-col items-center justify-center shadow-xl transition-colors ${
                isWorldScene
                  ? sprintPressed
                    ? 'bg-portal-accent/85 border-portal-accent text-portal-on-accent'
                    : 'bg-portal-surface/75 backdrop-blur-sm border-portal-border text-portal-text'
                  : arcadeHud.dashCd > 0
                    ? 'bg-portal-bg/75 border-portal-border text-portal-muted opacity-70'
                    : 'bg-portal-surface/80 backdrop-blur-sm border-amber-400/60 text-amber-300'
              }`}
            >
              {sceneMode === 'arcade' && arcadeHud.dashCd > 0 ? (
                <span className="font-portal-mono text-[11px] font-bold tabular-nums">
                  {Math.ceil(arcadeHud.dashCd)}s
                </span>
              ) : (
                <span
                  className="material-symbols-outlined text-[20px] pointer-events-none"
                  aria-hidden="true"
                >
                  directions_run
                </span>
              )}
              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-portal-bg border border-portal-border font-portal-mono text-[9px] font-bold text-portal-muted flex items-center justify-center">
                B
              </span>
            </button>

            {/* Botón A (Grande, contextual): Interactuar en exploración / Pulso en Arcade */}
            <button
              type="button"
              aria-label={isWorldScene ? 'Interactuar (A)' : 'Ataque de pulso (A)'}
              style={TOUCH_LOCK_STYLE}
              onPointerDown={onActionPress}
              onContextMenu={(e) => e.preventDefault()}
              className={`relative w-16 h-16 rounded-full border-2 flex flex-col items-center justify-center shadow-xl transition-colors ${
                isWorldScene
                  ? nearbyLandmark
                    ? 'bg-portal-accent/90 border-portal-accent text-portal-on-accent'
                    : 'bg-portal-surface/75 backdrop-blur-sm border-portal-border text-portal-muted'
                  : arcadeHud.pulseCd > 0
                    ? 'bg-portal-bg/75 border-portal-border text-portal-muted opacity-70'
                    : 'bg-portal-accent/90 border-portal-accent text-portal-on-accent shadow-[0_0_18px_rgba(103,232,249,0.4)]'
              }`}
            >
              {sceneMode === 'arcade' && arcadeHud.pulseCd > 0 ? (
                <span className="font-portal-mono text-xs font-bold tabular-nums">
                  {arcadeHud.pulseCd.toFixed(1)}s
                </span>
              ) : (
                <span
                  className="material-symbols-outlined text-[26px] pointer-events-none"
                  aria-hidden="true"
                >
                  {isWorldScene ? 'touch_app' : 'bolt'}
                </span>
              )}
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-portal-bg border border-portal-border font-portal-mono text-[10px] font-bold text-portal-accent flex items-center justify-center">
                A
              </span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default TouchControls;
