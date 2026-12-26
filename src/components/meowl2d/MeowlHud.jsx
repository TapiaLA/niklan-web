import { Link } from 'react-router-dom';
import { fmtNum, THEME_OPTIONS } from './meowlUiUtils';

/**
 * Cabecera superior del visor de Meowl 2D (título, selector de 4 fases, pantalla completa,
 * controles y salida al Hub).
 */
export const MeowlTopBar = ({
  sceneMode,
  themePref,
  activePalette,
  isFullscreen,
  onSelectTheme,
  onToggleFullscreen,
  onToggleControls,
  blurAndFocusCanvas,
}) => (
  <header className="flex flex-wrap items-center justify-between gap-2 min-w-0">
    <div className="flex items-center gap-2 min-w-0">
      <h1 className="font-display text-lg sm:text-2xl font-bold text-portal-text truncate">
        Meowl 2D
      </h1>
      <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-portal-inner border border-portal-accent/40 text-portal-accent shrink-0">
        Alpha 0.1
      </span>
      <span className="hidden md:inline font-portal-mono text-[11px] text-portal-muted truncate">
        {sceneMode === 'plaza'
          ? 'Plaza de Salvatierra'
          : sceneMode === 'callejon'
            ? 'Callejón del Mercado Negro'
            : 'Arena · Cacería Arcade'}
      </span>
    </div>

    <div className="flex flex-wrap items-center gap-2 shrink-0">
      {/* Selector de ciclo de 4 fases (deshabilitado durante una partida activa del Arcade) */}
      <div
        role="group"
        aria-label="Ciclo de 4 fases (Mañana, Día, Atardecer, Noche)"
        title={
          sceneMode === 'arcade'
            ? 'Termina la partida actual para cambiar el horario'
            : `Horario México: ${activePalette.label}`
        }
        className={`inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-portal-surface border border-portal-border ${
          sceneMode === 'arcade' ? 'opacity-50' : ''
        }`}
      >
        {THEME_OPTIONS.map((opt) => {
          const selected = themePref === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={sceneMode === 'arcade'}
              aria-pressed={selected}
              aria-label={opt.label}
              title={opt.label}
              onClick={(e) => {
                onSelectTheme(opt.id);
                blurAndFocusCanvas(e);
              }}
              className={`min-h-[30px] px-2 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                selected
                  ? 'bg-portal-accent text-portal-on-accent font-bold'
                  : 'text-portal-muted hover:text-portal-text'
              } ${sceneMode === 'arcade' ? 'cursor-not-allowed' : ''}`}
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                {opt.icon}
              </span>
              <span className="hidden md:inline">{opt.label}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={(e) => {
          onToggleFullscreen();
          blurAndFocusCanvas(e);
        }}
        aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
        title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
        className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-portal-surface border border-portal-border hover:border-portal-accent text-portal-muted hover:text-portal-accent text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
        </span>
        <span className="hidden sm:inline">
          {isFullscreen ? 'Salir' : 'Pantalla completa'}
        </span>
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleControls();
        }}
        className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-portal-surface border border-portal-border hover:border-portal-accent text-portal-muted hover:text-portal-accent text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          gamepad
        </span>
        <span className="hidden sm:inline">Controles</span>
      </button>

      <Link
        to="/juegos/meowl"
        className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-portal-surface border border-portal-border hover:border-portal-danger/60 text-portal-muted hover:text-portal-text text-xs font-medium inline-flex items-center gap-1 transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          logout
        </span>
        <span>Salir</span>
      </Link>
    </div>
  </header>
);

/**
 * HUD minimalista flotante dentro del visor del juego (compacto en 1 línea en fullscreen/landscape).
 */
export const MeowlOverlayHud = ({
  isFullscreen,
  isCompactHud,
  showTouchControls,
  sceneMode,
  playerSummary,
  displayCoins,
  juegoEstado,
  isPracticeRun,
  arcadeHud,
  arcadeResult,
  onRetireArcade,
  onToggleFullscreen,
  blurAndFocusCanvas,
}) => (
  <div
    style={
      isFullscreen
        ? {
            top: 'calc(0.5rem + env(safe-area-inset-top))',
            left: 'calc(0.5rem + env(safe-area-inset-left))',
            right: 'calc(0.5rem + env(safe-area-inset-right))',
          }
        : undefined
    }
    className={`absolute z-10 pointer-events-none flex items-center justify-between gap-1.5 ${
      isFullscreen ? '' : 'top-2.5 inset-x-2.5'
    } ${isCompactHud ? 'flex-nowrap' : 'flex-wrap items-start gap-2'}`}
  >
    {/* Identidad + Meowl Coins totales + restante diario */}
    <div
      className={`pointer-events-auto flex items-center gap-1.5 min-w-0 ${
        isCompactHud ? 'flex-nowrap overflow-x-auto no-scrollbar' : 'flex-wrap max-w-full'
      }`}
    >
      <div
        className={`inline-flex items-center gap-1.5 rounded-xl bg-portal-bg/75 backdrop-blur-md border border-portal-border shrink-0 ${
          isCompactHud ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        }`}
      >
        <span
          className="material-symbols-outlined text-[14px] text-portal-accent"
          aria-hidden="true"
        >
          person
        </span>
        <span className="font-display font-bold text-portal-text truncate max-w-[90px] sm:max-w-[150px]">
          {playerSummary.alias}
        </span>
        {playerSummary.vinculado ? (
          <span className="font-portal-mono text-[10px] px-1.5 py-0.5 rounded bg-portal-inner border border-portal-inner-border text-portal-accent">
            G{playerSummary.nivel}
          </span>
        ) : (
          <span className="font-portal-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300">
            Práctica
          </span>
        )}
      </div>

      {displayCoins !== null && (
        <div
          title="Total sincronizado de Meowl Coins (efectivo + bóveda)"
          className={`inline-flex items-center gap-1 rounded-xl bg-portal-bg/75 backdrop-blur-md border border-portal-border font-portal-mono text-[11px] text-portal-text tabular-nums shrink-0 ${
            isCompactHud ? 'px-2 py-0.5' : 'px-2.5 py-1'
          }`}
        >
          <span
            className="material-symbols-outlined text-[14px] text-amber-300"
            aria-hidden="true"
          >
            monetization_on
          </span>
          <span>{fmtNum(displayCoins)}</span>
        </div>
      )}

      {juegoEstado && sceneMode !== 'arcade' && !isCompactHud && (
        <div className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-portal-bg/85 backdrop-blur-md border border-portal-border font-portal-mono text-[11px] text-portal-muted tabular-nums">
          <span>Arcade hoy:</span>
          <strong className="text-portal-success">{fmtNum(juegoEstado.restanteHoy)}</strong>
          <span>/ {fmtNum(juegoEstado.topeDiario)}</span>
        </div>
      )}
    </div>

    {/* HUD de Arcade + Botón salir de Pantalla Completa dentro del HUD */}
    <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
      {sceneMode === 'arcade' && (
        <>
          {isPracticeRun && !isCompactHud && (
            <span className="font-portal-mono text-[10px] uppercase px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 backdrop-blur-md">
              Práctica
            </span>
          )}

          <div
            className={`inline-flex items-center gap-2 rounded-xl bg-portal-bg/80 backdrop-blur-md border border-portal-accent/40 font-portal-mono text-[11px] tabular-nums ${
              isCompactHud ? 'px-2 py-0.5' : 'px-3 py-1'
            }`}
          >
            <span
              className="inline-flex items-center gap-0.5"
              aria-label={`Vidas: ${arcadeHud.lives}`}
            >
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`material-symbols-outlined text-[14px] ${
                    i < arcadeHud.lives
                      ? 'text-portal-danger material-symbol-filled'
                      : 'text-portal-border'
                  }`}
                  aria-hidden="true"
                >
                  favorite
                </span>
              ))}
            </span>
            <span className="text-portal-accent font-bold">{fmtNum(arcadeHud.score)} pts</span>
            <span className="text-amber-300 font-bold">+{fmtNum(arcadeHud.coins)}c</span>
            <span className="text-portal-muted hidden sm:inline">
              {arcadeHud.elapsedSec}s · O{arcadeHud.wave}
            </span>
          </div>

          {!arcadeResult && !showTouchControls && (
            <button
              type="button"
              disabled={!arcadeHud.canRetire}
              onClick={onRetireArcade}
              title={
                arcadeHud.canRetire
                  ? 'Finalizar partida ahora y cobrar recompensa'
                  : 'Espera al menos 5 segundos para retirarte'
              }
              className={`min-h-[30px] px-2.5 py-1 rounded-xl border font-portal-mono text-[11px] font-bold transition-colors ${
                arcadeHud.canRetire
                  ? 'bg-portal-success-bg border-portal-success-border text-portal-success hover:bg-portal-success hover:text-portal-on-accent'
                  : 'bg-portal-bg/80 border-portal-border text-portal-muted opacity-60 cursor-not-allowed'
              }`}
            >
              {isPracticeRun ? 'Terminar' : 'Retirarse y cobrar'}
            </button>
          )}
        </>
      )}

      {isFullscreen && (
        <button
          type="button"
          onClick={(e) => {
            onToggleFullscreen();
            blurAndFocusCanvas(e);
          }}
          aria-label="Salir de pantalla completa"
          title="Salir de pantalla completa"
          className="w-8 h-8 rounded-xl bg-portal-bg/80 backdrop-blur-md border border-portal-border hover:border-portal-accent text-portal-text hover:text-portal-accent inline-flex items-center justify-center transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            fullscreen_exit
          </span>
        </button>
      )}
    </div>
  </div>
);
