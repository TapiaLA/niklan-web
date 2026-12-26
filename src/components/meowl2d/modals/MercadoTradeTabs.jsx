import { fmtNum } from '../meowlUiUtils';
import { calcBuySummary } from './mercadoHelpers';

const BUY_PRESETS = [1, 10, 100];
const SELL_PRESETS = [1, 10, 100];

export const ComprarPanel = ({
  mercado,
  selectedId,
  onSelectId,
  qty,
  onChangeQty,
  busy,
  onConfirmBuy,
}) => {
  const items = mercado.tiendaItems;
  const selected = items.find((i) => String(i.id) === String(selectedId)) || items[0] || null;
  const summary = selected
    ? calcBuySummary(selected, qty, mercado.efectivo, mercado.impuestoPct)
    : null;

  if (items.length === 0) {
    return (
      <p className="text-xs text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl p-4">
        El mercader no tiene mercancía disponible en este momento.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Lista de ítems */}
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
        {items.map((item) => {
          const isSelected = selected && String(selected.id) === String(item.id);
          const canBuyOne = mercado.efectivo >= item.precioFinal;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onSelectId(item.id)}
                className={`w-full text-left rounded-xl p-2.5 border transition-colors flex flex-col gap-1 ${
                  isSelected
                    ? 'bg-portal-accent/10 border-portal-accent'
                    : 'bg-portal-inner border-portal-inner-border hover:border-portal-accent/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs font-bold text-portal-text truncate">
                    #{item.id} {item.nombre}
                  </span>
                  <span
                    className={`font-portal-mono text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                      canBuyOne
                        ? 'bg-portal-success-bg text-portal-success border border-portal-success-border'
                        : 'bg-portal-surface text-portal-muted border border-portal-border'
                    }`}
                  >
                    {canBuyOne ? 'Te alcanza' : 'Faltan coins'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-portal-mono">
                  <span className="text-portal-accent font-bold tabular-nums">
                    {fmtNum(item.precioFinal)} c/u
                  </span>
                  {mercado.impuestoPct > 0 && item.precioFinal !== item.precioBase && (
                    <span className="text-portal-muted text-[10px] tabular-nums">
                      Base {fmtNum(item.precioBase)} (+{mercado.impuestoPct}%)
                    </span>
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Selector de cantidad + desglose en vivo */}
      {selected && summary && (
        <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-xs font-bold text-portal-text">
              {selected.nombre}
            </span>
            <div className="flex items-center gap-1">
              {BUY_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onChangeQty(n)}
                  className={`min-h-[30px] px-2 rounded-lg font-portal-mono text-[11px] border transition-colors ${
                    qty === n
                      ? 'bg-portal-accent text-portal-on-accent border-portal-accent font-bold'
                      : 'bg-portal-surface border-portal-border text-portal-muted hover:text-portal-text'
                  }`}
                >
                  x{n}
                </button>
              ))}
              <button
                type="button"
                aria-label="Disminuir cantidad"
                onClick={() => onChangeQty(Math.max(1, qty - 1))}
                className="w-7 h-7 rounded-lg bg-portal-surface border border-portal-border text-portal-text font-bold"
              >
                −
              </button>
              <span className="font-portal-mono text-xs font-bold text-portal-text w-9 text-center tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                aria-label="Aumentar cantidad"
                onClick={() => onChangeQty(Math.min(9999, qty + 1))}
                className="w-7 h-7 rounded-lg bg-portal-surface border border-portal-border text-portal-text font-bold"
              >
                +
              </button>
            </div>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-portal-mono">
            <div className="bg-portal-surface border border-portal-border rounded-lg p-2">
              <dt className="text-[10px] text-portal-muted uppercase">Subtotal</dt>
              <dd className="text-portal-text font-bold tabular-nums">{fmtNum(summary.subtotal)}</dd>
            </div>
            <div className="bg-portal-surface border border-portal-border rounded-lg p-2">
              <dt className="text-[10px] text-portal-muted uppercase">
                Impuesto ({mercado.impuestoPct}%)
              </dt>
              <dd className="text-amber-300 font-bold tabular-nums">{fmtNum(summary.impuesto)}</dd>
            </div>
            <div className="bg-portal-surface border border-portal-border rounded-lg p-2">
              <dt className="text-[10px] text-portal-muted uppercase">Total a cobrar</dt>
              <dd className="text-portal-accent font-bold tabular-nums">{fmtNum(summary.total)}</dd>
            </div>
            <div className="bg-portal-surface border border-portal-border rounded-lg p-2">
              <dt className="text-[10px] text-portal-muted uppercase">Saldo restante</dt>
              <dd
                className={`font-bold tabular-nums ${
                  summary.canAfford ? 'text-portal-success' : 'text-portal-danger'
                }`}
              >
                {fmtNum(summary.restante)}
              </dd>
            </div>
          </dl>

          <div className="flex items-center justify-end">
            <button
              type="button"
              disabled={busy || mercado.enPrision || !summary.canAfford}
              onClick={() => onConfirmBuy(selected, summary.qty, summary.total)}
              className="min-h-[38px] px-5 py-1.5 rounded-xl bg-portal-accent text-portal-on-accent font-display text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                shopping_cart_checkout
              </span>
              <span>{busy ? 'Procesando...' : `Comprar x${summary.qty}`}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const VenderPanel = ({
  mercado,
  sellSubTab,
  onChangeSubTab,
  selectedKey,
  onSelectKey,
  qty,
  onChangeQty,
  busy,
  onConfirmSellLoot,
  onConfirmSellGold,
}) => {
  const isGold = sellSubTab === 'oro';
  const items = mercado.vendibles;
  const selected = items.find((i) => i.key === selectedKey) || items[0] || null;
  const maxAvailable = isGold ? mercado.oroCantidad : selected ? selected.cantidad : 0;
  const safeQty = maxAvailable > 0 ? Math.min(Math.max(1, qty), maxAvailable) : 0;
  const unitPrice = isGold ? mercado.oroPrecio : selected ? selected.precioUnitario : 0;
  const totalReceive = safeQty * unitPrice;

  return (
    <div className="flex flex-col gap-3">
      {/* Sub-pestañas Botín / Lingotes de Oro */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onChangeSubTab('botin')}
          className={`min-h-[34px] px-3 py-1.5 rounded-xl border text-xs font-display font-bold transition-colors ${
            !isGold
              ? 'bg-portal-accent text-portal-on-accent border-portal-accent'
              : 'bg-portal-inner border-portal-inner-border text-portal-muted hover:text-portal-text'
          }`}
        >
          Botín ({items.length})
        </button>
        <button
          type="button"
          onClick={() => onChangeSubTab('oro')}
          className={`min-h-[34px] px-3 py-1.5 rounded-xl border text-xs font-display font-bold transition-colors ${
            isGold
              ? 'bg-amber-400 text-portal-on-accent border-amber-400'
              : 'bg-portal-inner border-portal-inner-border text-portal-muted hover:text-portal-text'
          }`}
        >
          Lingotes de Oro ({fmtNum(mercado.oroCantidad)})
        </button>
      </div>

      {!isGold ? (
        items.length === 0 ? (
          <p className="text-xs text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl p-4">
            No tienes botín vendible en tu mochila en este momento.
          </p>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
            {items.map((item) => {
              const isSelected = selected && selected.key === item.key;
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectKey(item.key);
                      onChangeQty(1);
                    }}
                    className={`w-full text-left rounded-xl p-2.5 border transition-colors flex flex-col gap-1 ${
                      isSelected
                        ? 'bg-portal-success-bg border-portal-success'
                        : 'bg-portal-inner border-portal-inner-border hover:border-portal-accent/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold text-portal-text truncate">
                        {item.nombre}
                      </span>
                      <span className="font-portal-mono text-[10px] text-portal-accent shrink-0">
                        x{fmtNum(item.cantidad)}
                      </span>
                    </div>
                    <span className="font-portal-mono text-[11px] text-portal-success font-bold tabular-nums">
                      {fmtNum(item.precioUnitario)} coins/u hoy
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )
      ) : (
        <div className="bg-portal-inner border border-amber-400/30 rounded-xl p-3 flex items-center justify-between gap-3">
          <div>
            <span className="font-display text-sm font-bold text-amber-200 block">
              Lingotes de Oro Puro
            </span>
            <span className="font-portal-mono text-[11px] text-portal-muted">
              Tarifa fija: {fmtNum(mercado.oroPrecio)} coins/u
            </span>
          </div>
          <span className="font-portal-mono text-sm font-bold text-amber-300 tabular-nums">
            Tienes {fmtNum(mercado.oroCantidad)}
          </span>
        </div>
      )}

      {/* Selector rápido x1 / x10 / x100 / Máx + total a recibir */}
      {maxAvailable > 0 && (
        <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-portal-mono text-[11px] text-portal-muted">
              Cantidad a vender (máx. {fmtNum(maxAvailable)})
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {SELL_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={maxAvailable < n}
                  onClick={() => onChangeQty(n)}
                  className={`min-h-[30px] px-2 rounded-lg font-portal-mono text-[11px] border transition-colors disabled:opacity-40 ${
                    safeQty === n
                      ? 'bg-portal-success text-portal-on-accent border-portal-success font-bold'
                      : 'bg-portal-surface border-portal-border text-portal-muted hover:text-portal-text'
                  }`}
                >
                  x{n}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onChangeQty(maxAvailable)}
                className={`min-h-[30px] px-2.5 rounded-lg font-portal-mono text-[11px] border transition-colors ${
                  safeQty === maxAvailable
                    ? 'bg-amber-400 text-portal-on-accent border-amber-400 font-bold'
                    : 'bg-portal-surface border-portal-border text-amber-300 hover:border-amber-400'
                }`}
              >
                Máx
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-portal-border">
            <div className="font-portal-mono text-xs">
              <span className="text-portal-muted">Recibirás: </span>
              <strong className="text-portal-success text-sm tabular-nums">
                +{fmtNum(totalReceive)} coins
              </strong>
            </div>

            <button
              type="button"
              disabled={busy || mercado.enPrision || safeQty <= 0}
              onClick={() =>
                isGold
                  ? onConfirmSellGold(safeQty, totalReceive)
                  : onConfirmSellLoot(selected, safeQty, totalReceive)
              }
              className="min-h-[38px] px-5 py-1.5 rounded-xl bg-portal-success text-portal-on-accent font-display text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                payments
              </span>
              <span>{busy ? 'Vendiendo...' : isGold ? `Vender ${safeQty} Oro` : `Vender x${safeQty}`}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
