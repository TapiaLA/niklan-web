import { fmtNum } from '../meowlUiUtils';
import { formatAuctionTimeLeft } from './mercadoHelpers';

export const CraftearPanel = ({ mercado, busy, onConfirmCraft }) => {
  const recetas = mercado.recetas;
  if (recetas.length === 0) {
    return (
      <p className="text-xs text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl p-4">
        No hay recetas de herrería registradas en este momento.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
      {recetas.map((rec) => {
        const canForge = rec.puedeCraftear && !mercado.enPrision;
        return (
          <li
            key={rec.key}
            className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 flex flex-col gap-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-display text-xs sm:text-sm font-bold text-portal-text">
                  {rec.nombre}
                </h3>
                {rec.descripcion && (
                  <p className="text-[11px] text-portal-muted mt-0.5">{rec.descripcion}</p>
                )}
              </div>
              <button
                type="button"
                disabled={busy || !canForge}
                onClick={() => onConfirmCraft(rec)}
                className="min-h-[34px] px-3.5 py-1 rounded-xl bg-portal-accent text-portal-on-accent font-display text-xs font-bold inline-flex items-center gap-1 shrink-0 hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  handyman
                </span>
                <span>{busy ? 'Forjando...' : 'Forjar'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {rec.costoCoins > 0 && (
                <span
                  className={`font-portal-mono text-[10px] px-2 py-0.5 rounded-lg border tabular-nums ${
                    mercado.efectivo >= rec.costoCoins
                      ? 'bg-portal-success-bg border-portal-success-border text-portal-success'
                      : 'bg-portal-danger/10 border-portal-danger/35 text-portal-danger'
                  }`}
                >
                  Coins: {fmtNum(mercado.efectivo)} / {fmtNum(rec.costoCoins)}
                </span>
              )}
              {rec.materiales.map((mat) => (
                <span
                  key={mat.key}
                  className={`font-portal-mono text-[10px] px-2 py-0.5 rounded-lg border tabular-nums ${
                    mat.cumple
                      ? 'bg-portal-success-bg border-portal-success-border text-portal-success'
                      : 'bg-portal-danger/10 border-portal-danger/35 text-portal-danger'
                  }`}
                >
                  {mat.nombre}: {fmtNum(mat.tienes)} / {fmtNum(mat.necesitas)}
                </span>
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
};

export const SubastasPanel = ({ subastas }) => (
  <div className="flex flex-col gap-3">
    <div className="bg-amber-500/10 border border-amber-500/35 rounded-xl p-2.5 text-xs text-amber-200 flex items-center justify-between gap-2">
      <span>Consulta las pujas activas en tiempo real.</span>
      <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-portal-surface border border-amber-400/40 shrink-0">
        Pujar · Fase 2 Online
      </span>
    </div>

    {subastas.length === 0 ? (
      <p className="text-xs text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl p-4">
        No hay subastas activas en este momento.
      </p>
    ) : (
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
        {subastas.map((sub, idx) => (
          <li
            key={sub.id ?? idx}
            className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 flex flex-col gap-1 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-bold text-portal-text truncate">
                {sub.item || sub.nombre || `Lote #${sub.id ?? idx + 1}`}
              </span>
              <span className="font-portal-mono text-[10px] text-amber-300 shrink-0">
                {formatAuctionTimeLeft(sub.tiempo_fin)}
              </span>
            </div>
            <div className="font-portal-mono text-[11px] text-portal-accent font-bold tabular-nums">
              Puja: {fmtNum(sub.puja_actual ?? sub.precio_base ?? 0)} coins
            </div>
            <div className="text-[10px] text-portal-muted truncate">
              Vendedor: {sub.vendedor || 'Anónimo'}
              {sub.mejor_postor ? ` · Postor: ${sub.mejor_postor}` : ''}
            </div>
          </li>
        ))}
      </ul>
    )}
  </div>
);
