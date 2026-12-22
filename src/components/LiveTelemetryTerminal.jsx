import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getMeowlHealth, getMeowlCatalogos } from '../services/meowlApi';

const extractTelemetryMetrics = (raw) => {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const nacionesRoot = raw.naciones || {};
  const capital = nacionesRoot.capital || null;
  const soberanas = Array.isArray(nacionesRoot.soberanas) ? nacionesRoot.soberanas : [];
  const nacionesActivas = (capital ? 1 : 0) + soberanas.length;

  const tiendasRoot = raw.tiendas || raw.tiendas_gacha || {};
  const mercadoNegro = tiendasRoot.mercado_negro || raw.mercado_negro || {};
  const mercadoNegroItems = Array.isArray(mercadoNegro.items) ? mercadoNegro.items : [];

  const tiendaVipRaw = tiendasRoot.vip || tiendasRoot.tienda_vip || raw.tienda_vip || {};
  const tiendaVipItems = Array.isArray(tiendaVipRaw)
    ? tiendaVipRaw
    : Array.isArray(tiendaVipRaw.items)
      ? tiendaVipRaw.items
      : [];

  const subastas = Array.isArray(raw.subastas)
    ? raw.subastas
    : Array.isArray(raw.subastas?.activas)
      ? raw.subastas.activas
      : [];

  return {
    nacionesActivas,
    mercadoNegroCount: mercadoNegroItems.length,
    tiendaVipCount: tiendaVipItems.length,
    subastasAbiertas: subastas.length,
  };
};

const formatClock = (date) =>
  date.toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

const LiveTelemetryTerminal = () => {
  const [reloadTick, setReloadTick] = useState(0);
  const [telemetry, setTelemetry] = useState({
    tick: -1,
    online: false,
    latencyMs: null,
    metrics: null,
    checkedAt: '',
  });

  const handleRefresh = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchTelemetry = async () => {
      const [healthRes, catalogosRes] = await Promise.allSettled([
        getMeowlHealth(),
        getMeowlCatalogos(),
      ]);

      if (cancelled) return;

      const healthOk = healthRes.status === 'fulfilled' && Boolean(healthRes.value?.ok);
      const latencyMs = healthOk ? healthRes.value.latencyMs : null;
      const metrics =
        catalogosRes.status === 'fulfilled'
          ? extractTelemetryMetrics(catalogosRes.value)
          : null;
      const online = healthOk || Boolean(metrics);

      setTelemetry({
        tick: reloadTick,
        online,
        latencyMs,
        metrics,
        checkedAt: formatClock(new Date()),
      });
    };

    fetchTelemetry();

    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const loading = telemetry.tick !== reloadTick;
  const { online, latencyMs, metrics, checkedAt } = telemetry;

  return (
    <div className="h-auto min-w-0 bg-portal-surface border border-portal-border rounded-2xl overflow-hidden shadow-lg">
      {/* Barra superior estilo terminal */}
      <div className="px-4 py-3 bg-portal-sidebar border-b border-portal-border flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-portal-danger/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-portal-success/80" />
          </div>
          <span className="font-portal-mono text-[11px] uppercase tracking-wider text-portal-muted truncate">
            api.niklan.org // telemetría en vivo
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {loading ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-portal-inner border border-portal-inner-border font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted">
              <span className="w-1.5 h-1.5 rounded-full bg-portal-accent animate-pulse" />
              Consultando...
            </span>
          ) : online ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-portal-success-bg border border-portal-success-border font-portal-mono text-[10px] uppercase tracking-wider text-portal-success">
              <span className="w-1.5 h-1.5 rounded-full bg-portal-success animate-pulse" />
              ONLINE
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 font-portal-mono text-[10px] uppercase tracking-wider text-amber-300">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              STANDBY · Pausa nocturna
            </span>
          )}

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            aria-label="Actualizar telemetría en vivo"
            title="Actualizar telemetría"
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-accent hover:border-portal-accent transition-colors disabled:opacity-50"
          >
            <span
              className={`material-symbols-outlined text-[16px] ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              refresh
            </span>
          </button>
        </div>
      </div>

      {/* Cuerpo de telemetría */}
      <div className="p-4 sm:p-5 bg-portal-inner font-portal-mono text-xs flex flex-col gap-4">
        {/* Líneas de comando reales */}
        <div className="flex flex-col gap-1.5 leading-relaxed overflow-x-auto">
          <div className="flex items-center gap-2 text-portal-muted whitespace-nowrap">
            <span className="text-portal-accent">$</span>
            <span>GET /api/health &amp;&amp; GET /api/meowl/catalogos</span>
          </div>

          {loading ? (
            <div className="text-portal-muted whitespace-nowrap">
              [SYNC] Conectando con nodo api.niklan.org...
            </div>
          ) : online ? (
            <>
              <div className="text-portal-success whitespace-nowrap">
                [OK] Nodo activo · Latencia:{' '}
                {latencyMs !== null && latencyMs !== undefined ? `${latencyMs} ms` : '—'}
                {checkedAt ? ` · ${checkedAt}` : ''}
              </div>
              <div className="text-portal-text/90 whitespace-nowrap">
                [DATA] Catálogos sincronizados en tiempo real desde Meowl RPG.
              </div>
            </>
          ) : (
            <>
              <div className="text-amber-300 whitespace-nowrap">
                [STANDBY] Pausa nocturna o servidor en mantenimiento{checkedAt ? ` · ${checkedAt}` : ''}.
              </div>
              <div className="text-portal-muted whitespace-nowrap">
                [INFO] El portal web, manuales y documentación siguen disponibles 24/7.
              </div>
            </>
          )}
        </div>

        {/* Métricas compactas en grid (iOS 15 safe: h-auto min-w-0) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <div className="h-auto min-w-0 bg-portal-surface border border-portal-border rounded-xl p-3 flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-wider text-portal-muted">Latencia</span>
            <span className="text-sm font-bold text-portal-text">
              {loading
                ? '...'
                : online && latencyMs !== null && latencyMs !== undefined
                  ? `${latencyMs} ms`
                  : 'Standby'}
            </span>
          </div>

          <div className="h-auto min-w-0 bg-portal-surface border border-portal-border rounded-xl p-3 flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-wider text-portal-muted">Naciones</span>
            <span className="text-sm font-bold text-portal-accent">
              {loading ? '...' : metrics ? (metrics.nacionesActivas ?? 0) : '—'}
            </span>
          </div>

          <div className="h-auto min-w-0 bg-portal-surface border border-portal-border rounded-xl p-3 flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-wider text-portal-muted">
              Mercado Negro
            </span>
            <span className="text-sm font-bold text-portal-text">
              {loading ? '...' : metrics ? (metrics.mercadoNegroCount ?? 0) : '—'}
            </span>
          </div>

          <div className="h-auto min-w-0 bg-portal-surface border border-portal-border rounded-xl p-3 flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-wider text-portal-muted">
              Ítems VIP
            </span>
            <span className="text-sm font-bold text-portal-text">
              {loading ? '...' : metrics ? (metrics.tiendaVipCount ?? 0) : '—'}
            </span>
          </div>

          <div className="h-auto min-w-0 col-span-2 sm:col-span-1 bg-portal-surface border border-portal-border rounded-xl p-3 flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-wider text-portal-muted">
              Subastas
            </span>
            <span className="text-sm font-bold text-portal-text">
              {loading ? '...' : metrics ? (metrics.subastasAbiertas ?? 0) : '—'}
            </span>
          </div>
        </div>

        {/* Pie de terminal con enlace directo al catálogo */}
        <div className="pt-2 border-t border-portal-border/70 flex items-center justify-between gap-3 flex-wrap">
          <span className="text-[11px] text-portal-muted">
            {online
              ? 'Fuente: telemetría directa de api.niklan.org'
              : 'El servidor reanuda automáticamente al salir de pausa nocturna'}
          </span>
          <Link
            to="/catalogos"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-portal-accent hover:underline"
          >
            <span>Ver Catálogos del Mundo</span>
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LiveTelemetryTerminal;
