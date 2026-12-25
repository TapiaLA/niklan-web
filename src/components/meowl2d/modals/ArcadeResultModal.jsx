import { Link } from 'react-router-dom';
import { fmtNum } from '../meowlUiUtils';

/**
 * Modal de resultado al finalizar una partida de Cacería Arcade
 * (validación anti-cheat, recompensa otorgada, Efectivo en mano y acciones de cierre).
 */
const ArcadeResultModal = ({ arcadeResult, startingArcade, onBackToPlaza, onPlayAgain }) => {
  if (!arcadeResult) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="absolute inset-0 z-40 bg-portal-bg/80 backdrop-blur-md p-3 sm:p-5 flex items-center justify-center overflow-y-auto"
    >
      <div className="w-full max-w-md bg-portal-surface border border-portal-border rounded-2xl p-5 shadow-2xl flex flex-col gap-4">
        <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
          <div>
            <span className="font-portal-mono text-[10px] uppercase text-portal-accent">
              {arcadeResult.isPractice ? 'Modo Práctica' : 'Cacería Finalizada'}
            </span>
            <h2 className="font-display text-xl font-bold text-portal-text">
              {arcadeResult.summary.reason === 'retired'
                ? 'Retiro exitoso'
                : 'Fin de la Cacería'}
            </h2>
          </div>

          {Boolean(arcadeResult.response?.nuevo_record) && (
            <span className="font-portal-mono text-[10px] uppercase px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/50 text-amber-300 shrink-0">
              ¡Nuevo Récord!
            </span>
          )}
        </header>

        {arcadeResult.submitting ? (
          <div className="py-6 flex flex-col items-center gap-3 text-center">
            <div className="w-8 h-8 rounded-full border-2 border-portal-border border-t-portal-accent animate-spin" />
            <p className="font-portal-mono text-xs text-portal-muted">
              Validando partida en el servidor...
            </p>
          </div>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                  Puntaje
                </dt>
                <dd className="font-display text-lg font-bold text-portal-accent tabular-nums mt-0.5">
                  {fmtNum(arcadeResult.summary.puntaje)} pts
                </dd>
              </div>

              <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                  {arcadeResult.isPractice ? 'Coins (práctica)' : 'Recompensa otorgada'}
                </dt>
                <dd className="font-display text-lg font-bold text-portal-success tabular-nums mt-0.5">
                  +
                  {fmtNum(
                    arcadeResult.isPractice
                      ? arcadeResult.summary.monedas
                      : arcadeResult.response?.recompensa_otorgada ?? 0
                  )}{' '}
                  coins
                </dd>
              </div>

              {!arcadeResult.isPractice && arcadeResult.response && (
                <>
                  <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                    <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                      Restante hoy
                    </dt>
                    <dd className="font-portal-mono font-bold text-portal-text tabular-nums mt-0.5">
                      {fmtNum(arcadeResult.response.restante_hoy ?? 0)} coins
                    </dd>
                  </div>

                  <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                    <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                      Efectivo en mano
                    </dt>
                    <dd className="font-portal-mono font-bold text-amber-300 tabular-nums mt-0.5">
                      {fmtNum(arcadeResult.response.saldo_actual ?? 0)} coins
                    </dd>
                  </div>
                </>
              )}
            </dl>

            {arcadeResult.isPractice && (
              <p className="text-xs text-portal-muted">
                Partida completada en Modo Práctica (sin acreditación de coins). Vincula tu
                WhatsApp en{' '}
                <Link to="/perfil" className="text-portal-accent underline">
                  Mi Perfil
                </Link>{' '}
                para ganar Meowl Coins reales.
              </p>
            )}

            {arcadeResult.error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-portal-danger/10 border border-portal-danger/35 text-xs text-portal-danger leading-relaxed"
              >
                {arcadeResult.error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onBackToPlaza}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-portal-inner border border-portal-inner-border hover:border-portal-accent text-portal-text text-xs font-medium"
              >
                Volver a la Plaza
              </button>
              <button
                type="button"
                disabled={startingArcade}
                onClick={onPlayAgain}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-portal-accent text-portal-on-accent font-display text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  replay
                </span>
                <span>{startingArcade ? 'Iniciando...' : 'Jugar de nuevo'}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ArcadeResultModal;
