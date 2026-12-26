import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  comprarMercado,
  craftearMercado,
  getMercadoEstado,
  MeowlApiError,
  venderMercado,
  venderOroMercado,
} from '../../../services/meowlApi';
import { fmtNum } from '../meowlUiUtils';
import { normalizeMercadoEstado } from './mercadoHelpers';
import { ComprarPanel, VenderPanel } from './MercadoTradeTabs';
import { CraftearPanel, SubastasPanel } from './MercadoExtraPanels';

const MODE_META = {
  comprar: { title: 'Tienda del Mercader', eyebrow: 'Don Aurelio · Comprar ítems' },
  vender_botin: { title: 'Perista Clandestino', eyebrow: 'La Sombra · Vender botín y oro' },
  vender_oro: { title: 'Perista Clandestino', eyebrow: 'La Sombra · Lingotes de Oro' },
  craftear: { title: 'Mesa de Trabajo · Herrería', eyebrow: 'Maestro Tizón · Crafteo' },
  subastas: { title: 'Puesto de Subastas', eyebrow: 'Pregonero Vex · En vivo' },
};

/**
 * Panel interactivo de comercio y crafteo conectado a /api/meowl/mercado/*.
 * Mantiene el puesto abierto tras operar, sincroniza el HUD al instante y
 * devuelve el foco al canvas al cerrarse.
 */
const MercadoTradeModal = ({
  initialMode = 'comprar',
  accessToken,
  playerSummary,
  subastasActivas = [],
  onApplyCoinsDelta,
  onRefreshProgress,
  onClose,
}) => {
  const isAuctionOnly = initialMode === 'subastas';
  const [loading, setLoading] = useState(!isAuctionOnly && Boolean(accessToken && playerSummary.vinculado));
  const [mercado, setMercado] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);

  // Estado de selección para Comprar y Vender
  const [selectedBuyId, setSelectedBuyId] = useState(null);
  const [buyQty, setBuyQty] = useState(1);
  const [sellSubTab, setSellSubTab] = useState(initialMode === 'vender_oro' ? 'oro' : 'botin');
  const [selectedSellKey, setSelectedSellKey] = useState(null);
  const [sellQty, setSellQty] = useState(1);

  const meta = MODE_META[initialMode] || MODE_META.comprar;

  const loadMercado = useCallback(
    async (silent = false) => {
      if (isAuctionOnly || !accessToken || !playerSummary.vinculado) return;
      if (!silent) setLoading(true);
      try {
        const res = await getMercadoEstado(accessToken);
        const normalized = normalizeMercadoEstado(res);
        setMercado(normalized);
        setError('');
      } catch (err) {
        const msg =
          err instanceof MeowlApiError
            ? err.message
            : 'No se pudo cargar el estado del Mercado Negro.';
        setError(msg);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [isAuctionOnly, accessToken, playerSummary.vinculado]
  );

  useEffect(() => {
    if (isAuctionOnly || !accessToken || !playerSummary.vinculado) return;
    let cancelled = false;

    const fetchInitial = async () => {
      try {
        const res = await getMercadoEstado(accessToken);
        if (cancelled) return;
        setMercado(normalizeMercadoEstado(res));
        setError('');
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof MeowlApiError
            ? err.message
            : 'No se pudo cargar el estado del Mercado Negro.';
        setError(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchInitial();
    return () => {
      cancelled = true;
    };
  }, [isAuctionOnly, accessToken, playerSummary.vinculado]);

  const syncAfterOperation = useCallback(
    (res, fallbackDelta, fallbackMsg) => {
      const prevEfectivo = mercado ? mercado.efectivo : null;
      const serverNewCash =
        res?.saldo_actual ?? res?.efectivo ?? res?.nuevo_saldo ?? res?.saldo ?? null;

      if (serverNewCash !== null && prevEfectivo !== null && Number.isFinite(Number(serverNewCash))) {
        const exactDelta = Number(serverNewCash) - prevEfectivo;
        if (exactDelta !== 0 && onApplyCoinsDelta) onApplyCoinsDelta(exactDelta);
      } else if (fallbackDelta && onApplyCoinsDelta) {
        onApplyCoinsDelta(fallbackDelta);
      }

      setFeedback(String(res?.mensaje || res?.message || fallbackMsg));
      setError('');
      loadMercado(true);
      if (onRefreshProgress) onRefreshProgress();
    },
    [mercado, onApplyCoinsDelta, loadMercado, onRefreshProgress]
  );

  const handleConfirmBuy = async (item, qty, estimatedTotal) => {
    if (busy || !accessToken) return;
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      const res = await comprarMercado(accessToken, item.id, qty);
      const paid = Number(res?.total_pagado ?? res?.total ?? estimatedTotal) || estimatedTotal;
      syncAfterOperation(res, -paid, `Compraste x${qty} ${item.nombre}.`);
    } catch (err) {
      setError(err instanceof MeowlApiError ? err.message : 'No se pudo completar la compra.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSellLoot = async (item, qty, estimatedGain) => {
    if (busy || !accessToken || !item) return;
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      const res = await venderMercado(accessToken, item.apiItem, qty);
      const gain = Number(res?.ganancia ?? res?.total_recibido ?? estimatedGain) || estimatedGain;
      setSellQty(1);
      syncAfterOperation(
        res,
        gain,
        `Vendiste x${qty} ${item.nombre} por +${fmtNum(gain)} coins.`
      );
    } catch (err) {
      setError(err instanceof MeowlApiError ? err.message : 'No se pudo completar la venta.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSellGold = async (qty, estimatedGain) => {
    if (busy || !accessToken) return;
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      const res = await venderOroMercado(accessToken, qty);
      const gain = Number(res?.ganancia ?? res?.total_recibido ?? estimatedGain) || estimatedGain;
      setSellQty(1);
      syncAfterOperation(
        res,
        gain,
        `Vendiste ${qty} lingote(s) de oro por +${fmtNum(gain)} coins.`
      );
    } catch (err) {
      setError(err instanceof MeowlApiError ? err.message : 'No se pudo vender el oro.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmCraft = async (receta) => {
    if (busy || !accessToken || !receta) return;
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      const res = await craftearMercado(accessToken, receta.apiReceta);
      syncAfterOperation(res, -(receta.costoCoins || 0), `Forjaste ${receta.nombre} con éxito.`);
    } catch (err) {
      setError(err instanceof MeowlApiError ? err.message : 'No se pudo forjar la receta.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
        <div className="min-w-0">
          <span className="font-portal-mono text-[10px] uppercase text-portal-accent block">
            {meta.eyebrow}
          </span>
          <h2 className="font-display text-lg font-bold text-portal-text truncate">{meta.title}</h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mercado && !isAuctionOnly && (
            <span className="font-portal-mono text-[11px] px-2.5 py-1 rounded-lg bg-portal-inner border border-portal-inner-border text-amber-300 font-bold tabular-nums">
              {fmtNum(mercado.efectivo)} coins
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar puesto"
            className="w-8 h-8 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      </header>

      {isAuctionOnly ? (
        <SubastasPanel subastas={subastasActivas} />
      ) : !accessToken || !playerSummary.vinculado ? (
        <div className="bg-amber-500/10 border border-amber-500/35 rounded-xl p-4 text-xs text-amber-200 flex flex-col gap-2">
          <strong className="font-display text-sm">Cuenta de Meowl requerida</strong>
          <p className="leading-relaxed">
            Inicia sesión y vincula tu WhatsApp en{' '}
            <Link to="/perfil" className="underline text-portal-accent">
              Mi Perfil
            </Link>{' '}
            para comprar, vender botín, vender oro o craftear en el Callejón del Mercado Negro.
          </p>
        </div>
      ) : loading ? (
        <div className="py-8 flex flex-col items-center justify-center gap-2.5">
          <div className="w-7 h-7 rounded-full border-2 border-portal-border border-t-portal-accent animate-spin" />
          <p className="font-portal-mono text-xs text-portal-muted">Consultando puesto en vivo...</p>
        </div>
      ) : !mercado ? (
        <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-4 flex flex-col gap-3 text-xs text-portal-muted">
          <p>{error || 'El Mercado Negro está en pausa nocturna por el momento.'}</p>
          <div>
            <button
              type="button"
              onClick={() => loadMercado(false)}
              className="min-h-[34px] px-3.5 py-1.5 rounded-lg bg-portal-surface border border-portal-border hover:border-portal-accent text-portal-text font-medium"
            >
              Reintentar
            </button>
          </div>
        </div>
      ) : (
        <>
          {mercado.enPrision && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-portal-danger/10 border border-portal-danger/40 text-xs text-portal-danger"
            >
              Estás en prisión
              {mercado.minutosPrision > 0 ? ` (${fmtNum(mercado.minutosPrision)} min restantes)` : ''}.
              No puedes operar en el Mercado Negro hasta recuperar tu libertad.
            </div>
          )}

          {feedback && (
            <div
              role="status"
              className="p-2.5 rounded-xl bg-portal-success-bg border border-portal-success-border text-xs text-portal-success font-medium"
            >
              {feedback}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-2.5 rounded-xl bg-portal-danger/10 border border-portal-danger/40 text-xs text-portal-danger"
            >
              {error}
            </div>
          )}

          {initialMode === 'comprar' && (
            <ComprarPanel
              mercado={mercado}
              selectedId={selectedBuyId}
              onSelectId={(id) => {
                setSelectedBuyId(id);
                setBuyQty(1);
              }}
              qty={buyQty}
              onChangeQty={setBuyQty}
              busy={busy}
              onConfirmBuy={handleConfirmBuy}
            />
          )}

          {(initialMode === 'vender_botin' || initialMode === 'vender_oro') && (
            <VenderPanel
              mercado={mercado}
              sellSubTab={sellSubTab}
              onChangeSubTab={(tab) => {
                setSellSubTab(tab);
                setSellQty(1);
              }}
              selectedKey={selectedSellKey}
              onSelectKey={setSelectedSellKey}
              qty={sellQty}
              onChangeQty={setSellQty}
              busy={busy}
              onConfirmSellLoot={handleConfirmSellLoot}
              onConfirmSellGold={handleConfirmSellGold}
            />
          )}

          {initialMode === 'craftear' && (
            <CraftearPanel mercado={mercado} busy={busy} onConfirmCraft={handleConfirmCraft} />
          )}
        </>
      )}
    </div>
  );
};

export default MercadoTradeModal;
