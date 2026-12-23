import { useState, useEffect, useMemo, useCallback } from 'react';
import { getMeowlCatalogos, getMeowlPerfil, MeowlApiError } from '../services/meowlApi';
import { useAuth } from '../context/authContext';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  buildPlayerResourcePools,
  evaluateCostList,
  evaluateSingleCost,
  normalizeResourceKey,
  resolveInfraRequirement,
} from '../utils/meowlAffordability';

const intFormatter = new Intl.NumberFormat('es-MX');
const decFormatter = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 });

const hasVal = (v) => v !== null && v !== undefined && v !== '';

const fmtNum = (v) => {
  if (!hasVal(v)) return '—';
  const n = Number(v);
  return Number.isFinite(n) ? intFormatter.format(n) : String(v);
};

const fmtDec = (v) => {
  if (!hasVal(v)) return '—';
  const n = Number(v);
  return Number.isFinite(n) ? decFormatter.format(n) : String(v);
};

const fmtPct = (v) => {
  if (!hasVal(v)) return '—';
  const n = Number(v);
  return Number.isFinite(n) ? `${decFormatter.format(n)}%` : String(v);
};

const fmtText = (v, fallback = '—') => {
  if (typeof v === 'string') return v.trim() || fallback;
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return fallback;
};

/**
 * Convierte un mapa de recursos/costos ({ madera: 20, coins: 500 }) o lista en entradas legibles.
 */
const normalizeCostEntries = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((entry, idx) => {
        if (typeof entry === 'string') return { key: `c-${idx}`, label: entry, value: null };
        if (entry && typeof entry === 'object') {
          return {
            key: `c-${idx}`,
            label: fmtText(entry.nombre ?? entry.recurso ?? entry.item ?? entry.tipo, 'Recurso'),
            value: entry.cantidad ?? entry.valor ?? entry.monto ?? null,
          };
        }
        return null;
      })
      .filter(Boolean);
  }
  if (typeof raw === 'object') {
    return Object.entries(raw)
      .filter(([, val]) => hasVal(val))
      .map(([key, val]) => ({
        key,
        label: key.replace(/_/g, ' '),
        value: val,
      }));
  }
  return [];
};

const parseTimestampMs = (raw) => {
  if (!hasVal(raw)) return null;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw < 1e12 ? raw * 1000 : raw;
  }
  const str = String(raw).trim();
  const asNum = Number(str);
  if (Number.isFinite(asNum)) {
    return asNum < 1e12 ? asNum * 1000 : asNum;
  }
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(str)
    ? `${str.replace(' ', 'T')}Z`
    : str;
  const parsed = Date.parse(normalized);
  return Number.isFinite(parsed) ? parsed : null;
};

const formatCountdown = (tiempoFin, nowMs) => {
  const endMs = parseTimestampMs(tiempoFin);
  if (endMs === null) return '—';
  const diffSecs = Math.floor((endMs - nowMs) / 1000);
  if (diffSecs <= 0) return 'Finalizada';

  const days = Math.floor(diffSecs / 86400);
  const hours = Math.floor((diffSecs % 86400) / 3600);
  const mins = Math.floor((diffSecs % 3600) / 60);
  const secs = diffSecs % 60;

  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  return `${mins}m ${secs}s`;
};

const getRarezaClasses = (rareza) => {
  const norm = String(rareza || '').toLowerCase();
  if (norm.includes('mític') || norm.includes('mitic') || norm.includes('secret')) {
    return 'bg-fuchsia-500/15 border-fuchsia-400/40 text-fuchsia-300';
  }
  if (norm.includes('legend')) {
    return 'bg-amber-500/15 border-amber-400/40 text-amber-300';
  }
  if (norm.includes('épic') || norm.includes('epic')) {
    return 'bg-violet-500/15 border-violet-400/40 text-violet-300';
  }
  if (norm.includes('rar')) {
    return 'bg-portal-inner border-portal-accent/40 text-portal-accent';
  }
  return 'bg-portal-surface border-portal-border text-portal-muted';
};

const FLAT_RESOURCE_COST_FIELDS = [
  { key: 'costo_madera', norm: 'madera', label: 'Madera' },
  { key: 'costo_hierro', norm: 'hierro', label: 'Hierro' },
  { key: 'costo_petroleo', norm: 'petroleo', label: 'Petróleo' },
  { key: 'costo_uranio', norm: 'uranio', label: 'Uranio' },
];

const extractResourceCosts = (item) => {
  if (!item || typeof item !== 'object') return [];
  const entries = [];
  const seen = new Set();

  FLAT_RESOURCE_COST_FIELDS.forEach(({ key, norm, label }) => {
    const val = item[key];
    const num = Number(val);
    if (hasVal(val) && Number.isFinite(num) && num > 0) {
      seen.add(norm);
      entries.push({ key, label, value: num });
    }
  });

  const nested = normalizeCostEntries(
    item.costos_recursos ?? item.costos ?? item.recursos ?? item.materiales
  );
  nested.forEach((entry) => {
    const norm = String(entry.key || entry.label)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/^costo_/, '');
    if (seen.has(norm) || norm === 'coins' || norm === 'dinero') return;
    const num = Number(entry.value);
    if (hasVal(entry.value) && Number.isFinite(num) && num <= 0) return;
    seen.add(norm);
    entries.push(entry);
  });

  return entries;
};

const isSoloGobiernoBuilding = (ed) => {
  if (!ed || typeof ed !== 'object') return true;
  if (typeof ed.solo_gobierno === 'boolean') return ed.solo_gobierno;
  if (typeof ed.solo_gobierno === 'number') return ed.solo_gobierno === 1;
  if (typeof ed.es_privado === 'boolean') return !ed.es_privado;
  if (typeof ed.privado === 'boolean') return !ed.privado;
  const rawTipo = String(ed.ambito ?? ed.tipo ?? ed.categoria ?? '').toLowerCase();
  if (rawTipo.includes('privad') || rawTipo.includes('empresa')) return false;
  return true;
};

const formatResourceRate = (val, sign = '+') => {
  if (!hasVal(val)) return null;

  if (typeof val === 'number' || (typeof val === 'string' && Number.isFinite(Number(val)))) {
    const num = Number(val);
    if (num === 0) return null;
    const prefix = num > 0 ? sign : '';
    return `${prefix}${fmtDec(num)} / h`;
  }

  if (typeof val === 'string') {
    const clean = val.trim();
    return clean || null;
  }

  if (Array.isArray(val)) {
    const parts = val
      .map((entry) => formatResourceRate(entry, sign))
      .filter(Boolean);
    return parts.length > 0 ? parts.join(' · ') : null;
  }

  if (typeof val === 'object') {
    const recurso = fmtText(val.recurso ?? val.nombre ?? val.item ?? val.tipo, '');
    const qtyRaw = val.cantidad_hora ?? val.cantidad ?? val.valor ?? val.monto;
    if (recurso && hasVal(qtyRaw)) {
      const qtyNum = Number(qtyRaw);
      if (Number.isFinite(qtyNum) && qtyNum === 0) return null;
      const absStr = Number.isFinite(qtyNum) ? fmtDec(Math.abs(qtyNum)) : String(qtyRaw);
      return `${sign}${absStr} ${recurso} / h`;
    }
    if (recurso) return recurso;

    const entries = Object.entries(val).filter(
      ([, v]) => hasVal(v) && (!Number.isFinite(Number(v)) || Number(v) > 0)
    );
    if (entries.length === 0) return null;
    return entries
      .map(([k, v]) => {
        const label = k.replace(/_/g, ' ');
        const pretty = label.charAt(0).toUpperCase() + label.slice(1);
        return `${sign}${fmtDec(v)} ${pretty} / h`;
      })
      .join(' · ');
  }

  return null;
};

const formatProduccion = (ed) => {
  if (!ed || typeof ed !== 'object') return '—';
  const prod = ed.produccion ?? ed.produccion_hora;
  const formatted = formatResourceRate(prod, '+');
  if (formatted) return formatted;

  if (hasVal(ed.cantidad_hora) && hasVal(ed.recurso_producido ?? ed.recurso)) {
    return `+${fmtDec(ed.cantidad_hora)} ${fmtText(ed.recurso_producido ?? ed.recurso)} / h`;
  }
  return '—';
};

const formatConsumoPasivo = (ed) => {
  if (!ed || typeof ed !== 'object') return null;
  const rawConsumo = ed.consumo ?? ed.consumo_hora ?? ed.consumo_recursos;
  return formatResourceRate(rawConsumo, '-');
};

const IdBadge = ({ id }) => {
  if (!hasVal(id)) return null;
  return (
    <span className="font-portal-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-portal-surface border border-portal-border text-portal-accent shrink-0 tabular-nums">
      #{id}
    </span>
  );
};

const AvailableBadge = () => (
  <span className="inline-flex items-center gap-1 font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-portal-success-bg border border-portal-success-border text-portal-success shrink-0 whitespace-nowrap">
    <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
      check_circle
    </span>
    <span>Te alcanza</span>
  </span>
);

const CostChip = ({ label, value, isCoins = false, check = null, defaultAccent = false }) => {
  const baseText = isCoins ? `${fmtNum(value)} coins` : `${label}: ${fmtNum(value)}`;

  if (!check) {
    return (
      <span
        className={`font-portal-mono text-[10px] px-2 py-0.5 rounded bg-portal-surface border tabular-nums ${
          defaultAccent
            ? 'border-portal-accent/30 text-portal-accent'
            : 'border-portal-border text-portal-text'
        }`}
      >
        {baseText}
      </span>
    );
  }

  if (check.met) {
    return (
      <span
        title={`Tienes ${fmtNum(check.have)}`}
        className="inline-flex items-center gap-1 font-portal-mono text-[10px] px-2 py-0.5 rounded bg-portal-success-bg border border-portal-success-border text-portal-success tabular-nums"
      >
        <span aria-hidden="true">✓</span>
        <span>{baseText}</span>
      </span>
    );
  }

  return (
    <span
      title={`Tienes ${fmtNum(check.have)} de ${fmtNum(check.cost)}`}
      className="inline-flex items-center gap-1 font-portal-mono text-[10px] px-2 py-0.5 rounded bg-portal-danger/10 border border-portal-danger/30 text-portal-danger/90 tabular-nums"
    >
      <span>
        {baseText} · faltan {fmtNum(check.missing)}
      </span>
    </span>
  );
};

const buildItemCostEntries = (item, resourceCosts) => {
  const entries = [];
  const costoCoins = item.costo_coins ?? item.precio ?? item.costo;
  const costoCoinsNum = Number(costoCoins);
  const hasCoinsCost =
    hasVal(costoCoins) &&
    typeof costoCoins !== 'object' &&
    (!Number.isFinite(costoCoinsNum) || costoCoinsNum > 0 || resourceCosts.length === 0);

  if (hasCoinsCost) {
    entries.push({
      key: '__coins__',
      label: 'coins',
      amount: Number.isFinite(costoCoinsNum) ? costoCoinsNum : 0,
      isCoins: true,
    });
  }

  resourceCosts.forEach((c) => {
    entries.push({
      key: c.key,
      label: c.label,
      amount: Number(c.value) || 0,
      isCoins: normalizeResourceKey(c.key || c.label) === 'coins',
    });
  });

  return { entries, hasCoinsCost, costoCoins };
};

const EmptyBox = ({ icon, title, subtitle }) => (
  <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-6 text-center flex flex-col items-center gap-1.5">
    <span className="material-symbols-outlined text-[26px] text-portal-muted" aria-hidden="true">
      {icon}
    </span>
    <p className="text-sm font-medium text-portal-text">{title}</p>
    {subtitle && <p className="text-xs text-portal-muted max-w-md">{subtitle}</p>}
  </div>
);

const Catalogos = () => {
  usePageMeta({
    title: 'Catálogos del Mundo · Meowl RPG — Niklan (niklan.org)',
    description:
      'Consulta en vivo las naciones, tiendas VIP, mercado negro, Luck Royale, automotriz, propiedades e infraestructura y subastas de Meowl RPG.',
    canonicalPath: '/catalogos',
  });

  const { session, user } = useAuth();
  const accessToken = user && session?.access_token ? session.access_token : null;

  const [activeTab, setActiveTab] = useState('naciones');
  const [reloadTick, setReloadTick] = useState(0);
  const [state, setState] = useState({
    tick: -1,
    data: null,
    perfil: null,
    perfilToken: null,
    isOffline: false,
    error: '',
  });

  // Switch de fuente de recursos y filtro "Solo disponibles"
  const [resourceSource, setResourceSource] = useState('personal'); // 'personal' | 'nacion'
  const [onlyAffordable, setOnlyAffordable] = useState(false);

  // Filtros de Infraestructura
  const [infraSearch, setInfraSearch] = useState('');
  const [infraScope, setInfraScope] = useState('all'); // 'all' | 'gobierno' | 'privado'

  // Reloj en vivo para cuentas regresivas de subastas
  const [nowMs, setNowMs] = useState(() => Date.now());

  const handleRefresh = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadCatalogos = async () => {
      const perfilPromise = accessToken
        ? getMeowlPerfil(accessToken).catch(() => null)
        : Promise.resolve(null);

      try {
        const [data, perfilData] = await Promise.all([getMeowlCatalogos(), perfilPromise]);
        if (!cancelled) {
          setState({
            tick: reloadTick,
            data,
            perfil: perfilData,
            perfilToken: accessToken,
            isOffline: false,
            error: '',
          });
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof MeowlApiError) {
          if (err.code === 'SERVER_OFFLINE') {
            setState({
              tick: reloadTick,
              data: null,
              perfil: null,
              perfilToken: accessToken,
              isOffline: true,
              error: '',
            });
            return;
          }
          if (err.status === 429) {
            setState({
              tick: reloadTick,
              data: null,
              perfil: null,
              perfilToken: accessToken,
              isOffline: false,
              error: err.retryAfter
                ? `Demasiadas solicitudes seguidas. Espera ${err.retryAfter} segundos e intenta de nuevo.`
                : err.message,
            });
            return;
          }
          setState({
            tick: reloadTick,
            data: null,
            perfil: null,
            perfilToken: accessToken,
            isOffline: false,
            error: err.message,
          });
          return;
        }
        setState({
          tick: reloadTick,
          data: null,
          perfil: null,
          perfilToken: accessToken,
          isOffline: true,
          error: '',
        });
      }
    };

    loadCatalogos();
    return () => {
      cancelled = true;
    };
  }, [reloadTick, accessToken]);

  const loading = state.tick !== reloadTick;
  const raw = state.data;
  const effectivePerfil = accessToken && state.perfilToken === accessToken ? state.perfil : null;
  const resourcePools = useMemo(() => buildPlayerResourcePools(effectivePerfil), [effectivePerfil]);
  const effectiveSource =
    resourceSource === 'nacion' && resourcePools?.nacion ? 'nacion' : 'personal';
  const activePool = resourcePools
    ? effectiveSource === 'nacion'
      ? resourcePools.nacion
      : resourcePools.personal
    : null;
  const filterAffordableActive = Boolean(activePool && onlyAffordable);

  // Extracción normalizada de las 5 secciones
  const catalogos = useMemo(() => {
    if (!raw || typeof raw !== 'object') return null;

    const nacionesRoot = raw.naciones || {};
    const capital = nacionesRoot.capital || null;
    const soberanas = Array.isArray(nacionesRoot.soberanas) ? nacionesRoot.soberanas : [];

    const tiendasRoot = raw.tiendas || raw.tiendas_gacha || {};
    const mercadoNegro = tiendasRoot.mercado_negro || raw.mercado_negro || {};
    const mercadoNegroItems = Array.isArray(mercadoNegro.items) ? mercadoNegro.items : [];

    const tiendaVipRaw = tiendasRoot.vip || tiendasRoot.tienda_vip || raw.tienda_vip || {};
    const tiendaVipItems = Array.isArray(tiendaVipRaw)
      ? tiendaVipRaw
      : Array.isArray(tiendaVipRaw.items)
        ? tiendaVipRaw.items
        : [];

    const luckRoyale =
      tiendasRoot.luck_royale || tiendasRoot.gacha || raw.luck_royale || raw.gacha || {};
    const luckRoyaleItems = Array.isArray(luckRoyale.items)
      ? luckRoyale.items
      : Array.isArray(luckRoyale.banner)
        ? luckRoyale.banner
        : Array.isArray(luckRoyale.premios)
          ? luckRoyale.premios
          : [];

    const automotrizRoot = raw.automotriz || {};
    const reglasPatente = automotrizRoot.reglas_patente || {};
    const concesionaria = Array.isArray(automotrizRoot.concesionaria)
      ? automotrizRoot.concesionaria
      : [];
    const planos = Array.isArray(automotrizRoot.planos)
      ? automotrizRoot.planos
      : Array.isArray(automotrizRoot.planos_registrados)
        ? automotrizRoot.planos_registrados
        : [];
    const hangar = Array.isArray(automotrizRoot.hangar) ? automotrizRoot.hangar : [];

    const propiedadesRoot = raw.propiedades || {};
    const reglasPropiedades = propiedadesRoot.reglas || propiedadesRoot;
    const casas = Array.isArray(propiedadesRoot.casas) ? propiedadesRoot.casas : [];
    const mercadoP2P = Array.isArray(propiedadesRoot.mercado_p2p)
      ? propiedadesRoot.mercado_p2p
      : Array.isArray(propiedadesRoot.mercado)
        ? propiedadesRoot.mercado
        : [];
    const infraestructura = Array.isArray(propiedadesRoot.infraestructura)
      ? propiedadesRoot.infraestructura
      : Array.isArray(raw.infraestructura)
        ? raw.infraestructura
        : [];

    const subastas = Array.isArray(raw.subastas)
      ? raw.subastas
      : Array.isArray(raw.subastas?.activas)
        ? raw.subastas.activas
        : [];

    return {
      naciones: { capital, soberanas },
      tiendas: {
        mercadoNegro,
        mercadoNegroItems,
        tiendaVipItems,
        luckRoyale,
        luckRoyaleItems,
      },
      automotriz: { reglasPatente, concesionaria, planos, hangar },
      propiedades: { reglasPropiedades, casas, mercadoP2P, infraestructura },
      subastas,
    };
  }, [raw]);

  // Tick de 1 segundo solo cuando la pestaña de Subastas está visible y hay subastas activas
  useEffect(() => {
    if (activeTab !== 'subastas' || !catalogos?.subastas?.length) return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeTab, catalogos?.subastas?.length]);

  const tabs = useMemo(() => {
    const nacionesCount = catalogos
      ? (catalogos.naciones.capital ? 1 : 0) + catalogos.naciones.soberanas.length
      : null;
    const tiendasCount = catalogos
      ? catalogos.tiendas.mercadoNegroItems.length +
        catalogos.tiendas.tiendaVipItems.length +
        catalogos.tiendas.luckRoyaleItems.length
      : null;
    const autoCount = catalogos
      ? catalogos.automotriz.concesionaria.length +
        catalogos.automotriz.planos.length +
        catalogos.automotriz.hangar.length
      : null;
    const propCount = catalogos
      ? catalogos.propiedades.casas.length +
        catalogos.propiedades.mercadoP2P.length +
        catalogos.propiedades.infraestructura.length
      : null;
    const subastasCount = catalogos ? catalogos.subastas.length : null;

    return [
      { id: 'naciones', label: 'Naciones', icon: 'flag', count: nacionesCount },
      { id: 'tiendas', label: 'Tiendas & Gacha', icon: 'storefront', count: tiendasCount },
      { id: 'automotriz', label: 'Automotriz', icon: 'directions_car', count: autoCount },
      { id: 'propiedades', label: 'Propiedades', icon: 'home_work', count: propCount },
      { id: 'subastas', label: 'Subastas', icon: 'gavel', count: subastasCount },
    ];
  }, [catalogos]);

  const filteredMercadoNegro = useMemo(() => {
    if (!catalogos) return [];
    return catalogos.tiendas.mercadoNegroItems
      .map((item) => {
        const actual = item.precio_actual ?? item.precio;
        const priceCheck = activePool
          ? evaluateSingleCost({ key: '__coins__', label: 'coins', amount: actual, isCoins: true }, activePool)
          : null;
        return { item, actual, priceCheck, canAfford: Boolean(priceCheck?.met) };
      })
      .filter((entry) => !filterAffordableActive || entry.canAfford);
  }, [catalogos, activePool, filterAffordableActive]);

  const filteredTiendaVip = useMemo(() => {
    if (!catalogos) return [];
    return catalogos.tiendas.tiendaVipItems
      .map((item) => {
        const disponibles = Number(item.disponibles ?? item.stock ?? 0);
        const hasStock = Number.isFinite(disponibles) && disponibles > 0;
        const priceCheck = activePool
          ? evaluateSingleCost({ key: '__coins__', label: 'coins', amount: item.precio, isCoins: true }, activePool)
          : null;
        return {
          item,
          disponibles,
          hasStock,
          priceCheck,
          canAfford: Boolean(priceCheck?.met && hasStock),
        };
      })
      .filter((entry) => !filterAffordableActive || entry.canAfford);
  }, [catalogos, activePool, filterAffordableActive]);

  const filteredConcesionaria = useMemo(() => {
    if (!catalogos) return [];
    return catalogos.automotriz.concesionaria
      .map((auto) => {
        const precio = auto.precio ?? auto.precio_venta ?? auto.precio_minimo;
        const priceCheck = activePool
          ? evaluateSingleCost({ key: '__coins__', label: 'coins', amount: precio, isCoins: true }, activePool)
          : null;
        return { auto, precio, priceCheck, canAfford: Boolean(priceCheck?.met) };
      })
      .filter((entry) => !filterAffordableActive || entry.canAfford);
  }, [catalogos, activePool, filterAffordableActive]);

  const filteredPlanos = useMemo(() => {
    if (!catalogos) return [];
    return catalogos.automotriz.planos
      .map((plano) => {
        const prodCosts = normalizeCostEntries(plano.costos_produccion);
        const costEntries =
          prodCosts.length > 0
            ? prodCosts.map((c) => ({
                key: c.key,
                label: c.label,
                amount: Number(c.value) || 0,
                isCoins: normalizeResourceKey(c.key || c.label) === 'coins',
              }))
            : hasVal(plano.costos_produccion) && typeof plano.costos_produccion !== 'object'
              ? [
                  {
                    key: '__coins__',
                    label: 'coins',
                    amount: Number(plano.costos_produccion) || 0,
                    isCoins: true,
                  },
                ]
              : [];

        const evalRes = evaluateCostList(costEntries, activePool);
        return {
          plano,
          prodCosts,
          evalRes,
          canAfford: Boolean(evalRes.active && evalRes.canAfford),
        };
      })
      .filter((entry) => !filterAffordableActive || entry.canAfford);
  }, [catalogos, activePool, filterAffordableActive]);

  const filteredCasas = useMemo(() => {
    if (!catalogos) return [];
    return catalogos.propiedades.casas
      .map((casa) => {
        const recursos = extractResourceCosts(casa);
        const { entries, hasCoinsCost, costoCoins } = buildItemCostEntries(casa, recursos);
        const evalRes = evaluateCostList(entries, activePool);
        return {
          casa,
          recursos,
          hasCoinsCost,
          costoCoins,
          evalRes,
          canAfford: Boolean(evalRes.active && evalRes.canAfford),
        };
      })
      .filter((entry) => !filterAffordableActive || entry.canAfford);
  }, [catalogos, activePool, filterAffordableActive]);

  const filteredInfra = useMemo(() => {
    if (!catalogos) return [];
    const allBuildings = catalogos.propiedades.infraestructura;
    const q = infraSearch.trim().toLowerCase();

    return allBuildings
      .map((ed) => {
        const soloGobierno = isSoloGobiernoBuilding(ed);
        const resourceCosts = extractResourceCosts(ed);
        const { entries, hasCoinsCost, costoCoins } = buildItemCostEntries(ed, resourceCosts);
        const evalRes = evaluateCostList(entries, activePool);
        const reqInfo = resolveInfraRequirement(
          ed.requisito ?? ed.requisitos,
          allBuildings,
          activePool,
          effectiveSource
        );
        return {
          ed,
          soloGobierno,
          resourceCosts,
          hasCoinsCost,
          costoCoins,
          evalRes,
          reqInfo,
          canAfford: Boolean(evalRes.active && evalRes.canAfford),
        };
      })
      .filter(({ ed, soloGobierno, reqInfo, canAfford }) => {
        if (infraScope === 'gobierno' && !soloGobierno) return false;
        if (infraScope === 'privado' && soloGobierno) return false;
        if (filterAffordableActive && !canAfford) return false;

        if (!q) return true;
        const prodRecurso =
          ed.produccion && typeof ed.produccion === 'object' ? ed.produccion.recurso : '';
        const haystack = [
          hasVal(ed.id) ? `#${ed.id}` : '',
          hasVal(ed.id) ? String(ed.id) : '',
          ed.nombre,
          ed.descripcion,
          ed.requisito,
          reqInfo?.displayText,
          prodRecurso,
          soloGobierno ? 'solo gobierno' : 'gobierno empresa privado',
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      });
  }, [catalogos, infraSearch, infraScope, activePool, effectiveSource, filterAffordableActive]);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 overflow-x-hidden">
      <div className="flex flex-col gap-6 min-w-0">
        {/* Cabecera */}
        <header className="flex flex-wrap items-start justify-between gap-3 min-w-0">
          <div className="flex flex-col gap-1 min-w-0">
            <h1 className="font-display text-[26px] lg:text-[32px] font-bold leading-tight tracking-tight text-portal-text">
              Catálogos del Mundo
            </h1>
            <p className="text-xs sm:text-sm text-portal-muted">
              Directorio público en vivo de naciones, mercados, vehículos, propiedades y subastas de Meowl.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className={`min-h-[38px] px-3.5 py-2 rounded-lg bg-portal-inner border border-portal-inner-border hover:border-portal-accent hover:text-portal-accent text-portal-text text-xs font-medium inline-flex items-center gap-1.5 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
              loading ? 'opacity-60 cursor-wait' : ''
            }`}
          >
            <span
              className={`material-symbols-outlined text-[16px] ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              refresh
            </span>
            <span>{loading ? 'Actualizando...' : 'Actualizar'}</span>
          </button>
        </header>

        {/* Selector de 5 pestañas con scroll horizontal fluido en móvil */}
        <nav
          aria-label="Secciones de Catálogos del Mundo"
          className="w-full min-w-0"
        >
          <div
            role="tablist"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0"
          >
            {tabs.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`cat-tab-${tab.id}`}
                  aria-selected={isSelected}
                  aria-controls={`cat-panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 whitespace-nowrap min-h-[38px] px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
                    isSelected
                      ? 'bg-portal-accent text-portal-on-accent border-portal-accent font-bold'
                      : 'bg-portal-surface text-portal-muted border-portal-border hover:text-portal-text hover:border-portal-accent'
                  }`}
                >
                  <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                    {tab.icon}
                  </span>
                  <span>{tab.label}</span>
                  {tab.count !== null && (
                    <span
                      className={`font-portal-mono text-[10px] px-1.5 py-0.5 rounded-full tabular-nums ${
                        isSelected
                          ? 'bg-portal-on-accent/15 text-portal-on-accent'
                          : 'bg-portal-inner text-portal-muted border border-portal-inner-border'
                      }`}
                    >
                      {fmtNum(tab.count)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Barra compacta de comparación de recursos (solo si el usuario tiene perfil RPG activo) */}
        {activePool && !loading && catalogos && (
          <div
            aria-label="Comparador de recursos personales y de nación"
            className="h-auto min-w-0 bg-portal-surface border border-portal-border rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <div
                role="group"
                aria-label="Fuente de recursos"
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-portal-inner border border-portal-inner-border"
              >
                <button
                  type="button"
                  aria-pressed={effectiveSource === 'personal'}
                  onClick={() => setResourceSource('personal')}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                    effectiveSource === 'personal'
                      ? 'bg-portal-accent text-portal-on-accent font-bold'
                      : 'text-portal-muted hover:text-portal-text'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    backpack
                  </span>
                  <span>Mi Inventario</span>
                </button>

                {resourcePools?.nacion && (
                  <button
                    type="button"
                    aria-pressed={effectiveSource === 'nacion'}
                    onClick={() => setResourceSource('nacion')}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                      effectiveSource === 'nacion'
                        ? 'bg-portal-accent text-portal-on-accent font-bold'
                        : 'text-portal-muted hover:text-portal-text'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      account_balance
                    </span>
                    <span className="truncate max-w-[170px]">
                      Mi Nación ({resourcePools.nacion.nombre})
                    </span>
                  </button>
                )}
              </div>

              <span className="font-portal-mono text-[11px] px-2.5 py-1 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted tabular-nums">
                Saldo:{' '}
                <strong className="text-portal-accent">
                  {fmtNum(activePool.coins ?? 0)} coins
                </strong>
              </span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={onlyAffordable}
              onClick={() => setOnlyAffordable((prev) => !prev)}
              className={`min-h-[34px] px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-2 transition-colors shrink-0 ${
                onlyAffordable
                  ? 'bg-portal-success-bg border-portal-success-border text-portal-success font-bold'
                  : 'bg-portal-inner border-portal-inner-border text-portal-muted hover:text-portal-text hover:border-portal-accent'
              }`}
            >
              <span
                className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-colors ${
                  onlyAffordable
                    ? 'bg-portal-success border-portal-success text-portal-on-accent'
                    : 'border-portal-muted/60'
                }`}
                aria-hidden="true"
              >
                {onlyAffordable && (
                  <span className="material-symbols-outlined text-[11px] font-bold">check</span>
                )}
              </span>
              <span>Solo disponibles</span>
            </button>
          </div>
        )}

        {/* Estado de carga */}
        {loading && !catalogos ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-auto min-w-0">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-portal-surface border border-portal-border rounded-2xl p-5 h-auto min-w-0 flex flex-col gap-3 animate-pulse"
              >
                <div className="h-5 w-40 rounded bg-portal-inner" />
                <div className="h-3 w-64 rounded bg-portal-inner" />
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <div className="h-12 rounded-xl bg-portal-inner" />
                  <div className="h-12 rounded-xl bg-portal-inner" />
                </div>
              </div>
            ))}
          </div>
        ) : state.isOffline || state.error ? (
          /* Estado limpio de pausa nocturna / error */
          <section className="bg-portal-surface border border-portal-border rounded-2xl p-6 sm:p-8 text-center flex flex-col items-center gap-3 h-auto min-w-0">
            <div className="w-12 h-12 rounded-full bg-portal-inner border border-portal-inner-border text-portal-muted flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                {state.isOffline ? 'cloud_off' : 'info'}
              </span>
            </div>
            <h2 className="font-display text-base sm:text-lg font-bold text-portal-text">
              {state.isOffline
                ? 'Servidor de Meowl en pausa nocturna o mantenimiento'
                : 'No pudimos cargar los catálogos'}
            </h2>
            <p className="text-xs sm:text-sm text-portal-muted max-w-md leading-relaxed">
              {state.isOffline
                ? 'api.niklan.org no está respondiendo en este momento. Puedes seguir consultando la guía de comandos e intentar de nuevo más tarde.'
                : state.error}
            </p>
            <button
              type="button"
              onClick={handleRefresh}
              className="mt-1 min-h-[40px] px-4 py-2 rounded-lg bg-portal-accent text-portal-on-accent font-display text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                refresh
              </span>
              <span>Reintentar</span>
            </button>
          </section>
        ) : catalogos ? (
          <div className="flex flex-col gap-6 h-auto min-w-0 fade-in">
            {/* ===============================================================
                PESTAÑA 1: NACIONES
               =============================================================== */}
            {activeTab === 'naciones' && (
              <section
                id="cat-panel-naciones"
                role="tabpanel"
                aria-labelledby="cat-tab-naciones"
                className="flex flex-col gap-5 h-auto min-w-0"
              >
                {/* Capital destacada (Salvatierra) */}
                {catalogos.naciones.capital && (
                  <article className="bg-portal-surface border border-portal-accent/40 rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex flex-col gap-4">
                    <header className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-portal-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-portal-inner border border-portal-accent/40 text-portal-accent">
                            Capital
                          </span>
                          <span className="font-portal-mono text-[11px] text-portal-muted">
                            {fmtText(
                              catalogos.naciones.capital.tipo_gobierno ??
                                catalogos.naciones.capital.gobierno
                            )}
                          </span>
                        </div>
                        <h2 className="font-display text-xl sm:text-2xl font-bold text-portal-text">
                          {fmtText(catalogos.naciones.capital.nombre, 'Salvatierra')}
                        </h2>
                        {catalogos.naciones.capital.lema && (
                          <p className="text-xs sm:text-sm text-portal-muted italic">
                            &ldquo;{catalogos.naciones.capital.lema}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="bg-portal-inner border border-portal-inner-border rounded-xl px-3.5 py-2 min-w-0">
                        <span className="block font-portal-mono text-[10px] uppercase text-portal-muted">
                          Presidente
                        </span>
                        <span className="block text-sm font-bold text-portal-text truncate">
                          {fmtText(catalogos.naciones.capital.presidente, 'Sin presidente')}
                        </span>
                      </div>
                    </header>

                    <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                      <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 min-w-0">
                        <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                          Imp. tienda
                        </dt>
                        <dd className="font-portal-mono text-sm font-bold text-portal-text tabular-nums mt-0.5">
                          {fmtPct(
                            catalogos.naciones.capital.impuesto_tienda ??
                              catalogos.naciones.capital.impuestos_tienda ??
                              catalogos.naciones.capital.impuestos_porcentaje
                          )}
                        </dd>
                      </div>

                      <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 min-w-0">
                        <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                          Imp. trabajo
                        </dt>
                        <dd className="font-portal-mono text-sm font-bold text-portal-text tabular-nums mt-0.5">
                          {fmtPct(
                            catalogos.naciones.capital.impuesto_trabajo ??
                              catalogos.naciones.capital.impuestos_trabajo
                          )}
                        </dd>
                      </div>

                      <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 min-w-0">
                        <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                          Fondos públicos
                        </dt>
                        <dd className="font-portal-mono text-sm font-bold text-portal-accent tabular-nums mt-0.5 truncate">
                          {fmtNum(
                            catalogos.naciones.capital.fondos_publicos ??
                              catalogos.naciones.capital.arca_publica ??
                              catalogos.naciones.capital.fondos
                          )}
                        </dd>
                      </div>

                      <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 min-w-0">
                        <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                          Vacunas
                        </dt>
                        <dd className="font-portal-mono text-sm font-bold text-portal-success tabular-nums mt-0.5">
                          {fmtNum(
                            catalogos.naciones.capital.vacunas ??
                              catalogos.naciones.capital.vacunas_disponibles ??
                              catalogos.naciones.capital.stock_vacunas
                          )}
                        </dd>
                      </div>

                      <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 min-w-0 col-span-2 sm:col-span-1">
                        <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                          Ciudadanos
                        </dt>
                        <dd className="font-portal-mono text-sm font-bold text-portal-text tabular-nums mt-0.5">
                          {fmtNum(
                            catalogos.naciones.capital.ciudadanos ??
                              catalogos.naciones.capital.poblacion
                          )}
                        </dd>
                      </div>
                    </dl>
                  </article>
                )}

                {/* Naciones soberanas */}
                <div className="flex flex-col gap-3 h-auto min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-portal-text">
                      Naciones soberanas
                    </h2>
                    <span className="font-portal-mono text-[11px] text-portal-muted tabular-nums">
                      {fmtNum(catalogos.naciones.soberanas.length)} registradas
                    </span>
                  </div>

                  {catalogos.naciones.soberanas.length === 0 ? (
                    <EmptyBox
                      icon="flag"
                      title="Aún no hay naciones soberanas fundadas"
                      subtitle="Los jugadores pueden fundar nuevas naciones desde el bot usando /fundarpais."
                    />
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-auto min-w-0">
                      {catalogos.naciones.soberanas.map((pais, idx) => {
                        const edificiosRaw = pais.edificios_construidos ?? pais.edificios;
                        const edificiosLista = Array.isArray(edificiosRaw)
                          ? edificiosRaw.map((e) =>
                              typeof e === 'string' ? e : fmtText(e?.nombre ?? e?.tipo, '')
                            ).filter(Boolean)
                          : [];
                        const edificiosCount = Array.isArray(edificiosRaw)
                          ? edificiosRaw.length
                          : edificiosRaw;

                        return (
                          <article
                            key={pais.id ?? `${pais.nombre}-${idx}`}
                            className="bg-portal-surface border border-portal-border rounded-2xl p-5 h-auto min-w-0 flex flex-col gap-3.5"
                          >
                            <header className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h3 className="font-display text-base sm:text-lg font-bold text-portal-text truncate">
                                  {fmtText(pais.nombre, 'Nación')}
                                </h3>
                                <p className="text-xs text-portal-muted truncate mt-0.5">
                                  Presidente: <span className="text-portal-text">{fmtText(pais.presidente, 'Sin presidente')}</span>
                                </p>
                              </div>

                              <div className="flex flex-col items-end gap-1 shrink-0">
                                <span className="font-portal-mono text-[11px] px-2 py-0.5 rounded bg-portal-inner border border-portal-inner-border text-portal-accent tabular-nums">
                                  Nv. {fmtNum(pais.nivel ?? 1)}
                                </span>
                                <span className="font-portal-mono text-[10px] text-portal-muted">
                                  {fmtText(pais.tipo_gobierno ?? pais.gobierno)}
                                </span>
                              </div>
                            </header>

                            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                              <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-2.5 min-w-0">
                                <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                  Impuestos
                                </dt>
                                <dd className="font-portal-mono text-portal-text font-bold tabular-nums mt-0.5">
                                  {fmtPct(pais.impuestos_porcentaje ?? pais.impuestos)}
                                </dd>
                              </div>
                              <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-2.5 min-w-0">
                                <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                  Estabilidad
                                </dt>
                                <dd className="font-portal-mono text-portal-text font-bold tabular-nums mt-0.5">
                                  {fmtDec(pais.indice_estabilidad ?? pais.estabilidad)}
                                </dd>
                              </div>
                              <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-2.5 min-w-0">
                                <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                  Arca pública
                                </dt>
                                <dd className="font-portal-mono text-portal-accent font-bold tabular-nums mt-0.5 truncate">
                                  {fmtNum(pais.arca_publica ?? pais.arca ?? pais.fondos_publicos)}
                                </dd>
                              </div>
                              <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-2.5 min-w-0">
                                <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                  Oro
                                </dt>
                                <dd className="font-portal-mono text-amber-300 font-bold tabular-nums mt-0.5">
                                  {fmtNum(pais.oro ?? pais.lingotes_oro ?? pais.reservas_oro)}
                                </dd>
                              </div>
                              <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-2.5 min-w-0">
                                <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                  Ciudadanos
                                </dt>
                                <dd className="font-portal-mono text-portal-text font-bold tabular-nums mt-0.5">
                                  {fmtNum(pais.ciudadanos ?? pais.poblacion)}
                                </dd>
                              </div>
                              <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-2.5 min-w-0">
                                <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                  Edificios
                                </dt>
                                <dd className="font-portal-mono text-portal-text font-bold tabular-nums mt-0.5">
                                  {fmtNum(edificiosCount)}
                                </dd>
                              </div>
                            </dl>

                            {edificiosLista.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1 border-t border-portal-border">
                                {edificiosLista.map((edName, eIdx) => (
                                  <span
                                    key={`${edName}-${eIdx}`}
                                    className="font-portal-mono text-[10px] px-2 py-0.5 rounded bg-portal-inner border border-portal-inner-border text-portal-muted"
                                  >
                                    {edName}
                                  </span>
                                ))}
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* ===============================================================
                PESTAÑA 2: TIENDAS & GACHA
               =============================================================== */}
            {activeTab === 'tiendas' && (
              <section
                id="cat-panel-tiendas"
                role="tabpanel"
                aria-labelledby="cat-tab-tiendas"
                className="flex flex-col gap-5 h-auto min-w-0"
              >
                {/* 1. Mercado Negro */}
                <div className="bg-portal-surface border border-portal-border rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex flex-col gap-4">
                  <header className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-portal-border">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="material-symbols-outlined text-portal-accent text-[20px]" aria-hidden="true">
                        storefront
                      </span>
                      <h2 className="font-display text-base sm:text-lg font-bold text-portal-text">
                        Mercado Negro
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {Boolean(catalogos.tiendas.mercadoNegro.caos_activo) && (
                        <span className="inline-flex items-center gap-1 font-portal-mono text-[10px] uppercase px-2.5 py-0.5 rounded-full bg-portal-danger/15 border border-portal-danger/40 text-portal-danger">
                          <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                            warning
                          </span>
                          Caos activo
                        </span>
                      )}
                      <span className="font-portal-mono text-[11px] px-2.5 py-0.5 rounded-full bg-portal-inner border border-portal-inner-border text-portal-muted tabular-nums">
                        Impuesto:{' '}
                        {fmtPct(
                          catalogos.tiendas.mercadoNegro.impuesto_porcentaje ??
                            catalogos.tiendas.mercadoNegro.impuestos_porcentaje ??
                            catalogos.tiendas.mercadoNegro.impuesto
                        )}
                      </span>
                    </div>
                  </header>

                  {filteredMercadoNegro.length === 0 ? (
                    <EmptyBox
                      icon="storefront"
                      title={
                        filterAffordableActive && catalogos.tiendas.mercadoNegroItems.length > 0
                          ? 'Ningún artículo del Mercado Negro entra en tu presupuesto actual'
                          : 'Sin artículos en el Mercado Negro'
                      }
                      subtitle={
                        filterAffordableActive && catalogos.tiendas.mercadoNegroItems.length > 0
                          ? 'Desactiva "Solo disponibles" o cambia la fuente de recursos para ver todos.'
                          : undefined
                      }
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 h-auto min-w-0">
                      {filteredMercadoNegro.map(({ item, actual, priceCheck, canAfford }, idx) => {
                        const base = item.precio_base;
                        const hasDelta =
                          hasVal(actual) && hasVal(base) && Number(actual) !== Number(base);
                        const isUp = hasDelta && Number(actual) > Number(base);

                        return (
                          <article
                            key={item.id ?? `${item.nombre}-${idx}`}
                            className="bg-portal-inner border border-portal-inner-border rounded-xl p-3.5 h-auto min-w-0 flex flex-col gap-2"
                          >
                            <div className="flex items-start justify-between gap-2 min-w-0">
                              <div className="flex items-start gap-1.5 min-w-0">
                                <IdBadge id={item.id} />
                                <h3 className="text-sm font-medium text-portal-text break-words min-w-0">
                                  {fmtText(item.nombre, 'Artículo')}
                                </h3>
                              </div>
                              {canAfford ? (
                                <AvailableBadge />
                              ) : (
                                !priceCheck && (
                                  <span className="font-portal-mono text-xs font-bold text-portal-accent shrink-0 tabular-nums">
                                    {fmtNum(actual)}
                                  </span>
                                )
                              )}
                            </div>

                            {priceCheck && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <CostChip
                                  label="coins"
                                  value={actual}
                                  isCoins
                                  check={priceCheck}
                                  defaultAccent
                                />
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-portal-mono text-portal-muted">
                              <span className="tabular-nums">
                                Base: {fmtNum(base)}
                                {hasDelta && (
                                  <span
                                    className={`ml-1.5 ${
                                      isUp ? 'text-portal-danger' : 'text-portal-success'
                                    }`}
                                  >
                                    ({isUp ? '+' : ''}
                                    {fmtNum(Number(actual) - Number(base))})
                                  </span>
                                )}
                              </span>
                              <span className="tabular-nums">
                                {fmtNum(item.ventas_totales ?? 0)} ventas
                              </span>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 2. Tienda VIP */}
                <div className="bg-portal-surface border border-portal-border rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex flex-col gap-4">
                  <header className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-portal-border">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="material-symbols-outlined text-amber-300 text-[20px]" aria-hidden="true">
                        diamond
                      </span>
                      <h2 className="font-display text-base sm:text-lg font-bold text-portal-text">
                        Tienda VIP
                      </h2>
                    </div>
                    <span className="font-portal-mono text-[11px] text-portal-muted tabular-nums">
                      {filterAffordableActive
                        ? `${fmtNum(filteredTiendaVip.length)} / ${fmtNum(catalogos.tiendas.tiendaVipItems.length)} disponibles`
                        : `${fmtNum(catalogos.tiendas.tiendaVipItems.length)} artículos`}
                    </span>
                  </header>

                  {filteredTiendaVip.length === 0 ? (
                    <EmptyBox
                      icon="diamond"
                      title={
                        filterAffordableActive && catalogos.tiendas.tiendaVipItems.length > 0
                          ? 'Ningún artículo VIP disponible con tus fondos actuales'
                          : 'Sin artículos activos en la Tienda VIP'
                      }
                      subtitle={
                        filterAffordableActive && catalogos.tiendas.tiendaVipItems.length > 0
                          ? 'Desactiva "Solo disponibles" para ver todo el catálogo VIP.'
                          : undefined
                      }
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 h-auto min-w-0">
                      {filteredTiendaVip.map(
                        ({ item, disponibles, hasStock, priceCheck, canAfford }, idx) => {
                          const transferible = item.transferible;

                          return (
                            <article
                              key={item.id ?? `${item.nombre}-${idx}`}
                              className="bg-portal-inner border border-portal-inner-border rounded-xl p-3.5 h-auto min-w-0 flex flex-col gap-2.5"
                            >
                              <div className="flex items-start justify-between gap-2 min-w-0">
                                <div className="flex items-start gap-1.5 min-w-0">
                                  <IdBadge id={item.id} />
                                  <h3 className="text-sm font-medium text-portal-text break-words min-w-0">
                                    {fmtText(item.nombre, 'Artículo VIP')}
                                  </h3>
                                </div>
                                {canAfford ? (
                                  <AvailableBadge />
                                ) : (
                                  !priceCheck && (
                                    <span className="font-portal-mono text-xs font-bold text-amber-300 shrink-0 tabular-nums">
                                      {fmtNum(item.precio)}
                                    </span>
                                  )
                                )}
                              </div>

                              {priceCheck && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <CostChip
                                    label="coins"
                                    value={item.precio}
                                    isCoins
                                    check={priceCheck}
                                    defaultAccent
                                  />
                                </div>
                              )}

                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full border ${
                                    hasStock
                                      ? 'bg-portal-success-bg border-portal-success-border text-portal-success'
                                      : 'bg-portal-surface border-portal-border text-portal-muted'
                                  }`}
                                >
                                  {hasStock ? `Stock: ${fmtNum(disponibles)}` : 'Agotado'}
                                </span>

                                {item.tipo && (
                                  <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded bg-portal-surface border border-portal-border text-portal-muted">
                                    {fmtText(item.tipo)}
                                  </span>
                                )}

                                {item.buff && (
                                  <span className="font-portal-mono text-[10px] px-2 py-0.5 rounded bg-portal-surface border border-portal-accent/30 text-portal-accent">
                                    {fmtText(item.buff)}
                                  </span>
                                )}

                                {transferible !== undefined && transferible !== null && (
                                  <span className="font-portal-mono text-[10px] px-2 py-0.5 rounded bg-portal-surface border border-portal-border text-portal-muted">
                                    {transferible ? 'Transferible' : 'Intransferible'}
                                  </span>
                                )}
                              </div>
                            </article>
                          );
                        }
                      )}
                    </div>
                  )}
                </div>

                {/* 3. Luck Royale */}
                <div className="bg-portal-surface border border-portal-border rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex flex-col gap-4">
                  <header className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-portal-border">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="material-symbols-outlined text-fuchsia-300 text-[20px]" aria-hidden="true">
                        casino
                      </span>
                      <h2 className="font-display text-base sm:text-lg font-bold text-portal-text">
                        Luck Royale
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 font-portal-mono text-[11px]">
                      <span className="px-2.5 py-0.5 rounded-full bg-portal-inner border border-portal-inner-border text-portal-text tabular-nums">
                        1x:{' '}
                        <strong className="text-portal-accent">
                          {fmtNum(
                            catalogos.tiendas.luckRoyale.costo_1x ??
                              catalogos.tiendas.luckRoyale.giro_1x ??
                              catalogos.tiendas.luckRoyale.precio_1x ??
                              catalogos.tiendas.luckRoyale.costos?.x1 ??
                              catalogos.tiendas.luckRoyale.costos?.uno
                          )}
                        </strong>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-portal-inner border border-portal-inner-border text-portal-text tabular-nums">
                        10+1:{' '}
                        <strong className="text-portal-accent">
                          {fmtNum(
                            catalogos.tiendas.luckRoyale.costo_10_mas_1 ??
                              catalogos.tiendas.luckRoyale.costo_10x ??
                              catalogos.tiendas.luckRoyale.giro_10x ??
                              catalogos.tiendas.luckRoyale.precio_10x ??
                              catalogos.tiendas.luckRoyale.costos?.x10 ??
                              catalogos.tiendas.luckRoyale.costos?.diez
                          )}
                        </strong>
                      </span>
                    </div>
                  </header>

                  {catalogos.tiendas.luckRoyaleItems.length === 0 ? (
                    <EmptyBox
                      icon="casino"
                      title="No hay artículos en el banner activo de Luck Royale"
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 h-auto min-w-0">
                      {catalogos.tiendas.luckRoyaleItems.map((item, idx) => (
                        <article
                          key={item.id ?? `${item.nombre}-${idx}`}
                          className="bg-portal-inner border border-portal-inner-border rounded-xl p-3.5 h-auto min-w-0 flex flex-col gap-2"
                        >
                          <div className="flex items-start justify-between gap-2 min-w-0">
                            <h3 className="text-sm font-medium text-portal-text break-words min-w-0">
                              {fmtText(item.nombre, 'Premio')}
                            </h3>
                            {item.rareza && (
                              <span
                                className={`font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full border shrink-0 ${getRarezaClasses(
                                  item.rareza
                                )}`}
                              >
                                {fmtText(item.rareza)}
                              </span>
                            )}
                          </div>

                          {(item.tipo || item.buff) && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {item.tipo && (
                                <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded bg-portal-surface border border-portal-border text-portal-muted">
                                  {fmtText(item.tipo)}
                                </span>
                              )}
                              {item.buff && (
                                <span className="font-portal-mono text-[10px] px-2 py-0.5 rounded bg-portal-success-bg border border-portal-success-border text-portal-success">
                                  {fmtText(item.buff)}
                                </span>
                              )}
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* ===============================================================
                PESTAÑA 3: AUTOMOTRIZ
               =============================================================== */}
            {activeTab === 'automotriz' && (
              <section
                id="cat-panel-automotriz"
                role="tabpanel"
                aria-labelledby="cat-tab-automotriz"
                className="flex flex-col gap-5 h-auto min-w-0"
              >
                {/* Banner de reglas de patente */}
                <div className="bg-portal-surface border border-portal-border rounded-2xl p-4 sm:p-5 h-auto min-w-0 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="material-symbols-outlined text-portal-accent text-[20px] shrink-0" aria-hidden="true">
                      engineering
                    </span>
                    <span className="font-display text-sm font-bold text-portal-text">
                      Reglas de patente automotriz
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 font-portal-mono text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted tabular-nums">
                      Registro de plano:{' '}
                      <strong className="text-portal-accent">
                        {fmtNum(catalogos.automotriz.reglasPatente.costo_registro_plano)}
                      </strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted tabular-nums">
                      Evasión máxima:{' '}
                      <strong className="text-portal-text">
                        {fmtPct(catalogos.automotriz.reglasPatente.evasion_maxima)}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Concesionaria */}
                <div className="bg-portal-surface border border-portal-border rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex flex-col gap-4">
                  <header className="flex items-center justify-between gap-2 pb-3 border-b border-portal-border">
                    <h2 className="font-display text-base font-bold text-portal-text">
                      Concesionaria
                    </h2>
                    <span className="font-portal-mono text-[11px] text-portal-muted tabular-nums">
                      {filterAffordableActive
                        ? `${fmtNum(filteredConcesionaria.length)} / ${fmtNum(catalogos.automotriz.concesionaria.length)} disponibles`
                        : `${fmtNum(catalogos.automotriz.concesionaria.length)} en venta`}
                    </span>
                  </header>

                  {filteredConcesionaria.length === 0 ? (
                    <EmptyBox
                      icon="directions_car"
                      title={
                        filterAffordableActive && catalogos.automotriz.concesionaria.length > 0
                          ? 'Ningún vehículo disponible con tus fondos actuales'
                          : 'Aún no hay vehículos publicados en la concesionaria'
                      }
                      subtitle={
                        filterAffordableActive && catalogos.automotriz.concesionaria.length > 0
                          ? 'Desactiva "Solo disponibles" para ver todas las unidades.'
                          : 'Los fabricantes y dueños pueden publicar unidades con /venderauto en el bot.'
                      }
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 h-auto min-w-0">
                      {filteredConcesionaria.map(({ auto, precio, priceCheck, canAfford }, idx) => (
                        <article
                          key={auto.id ?? `${auto.nombre}-${idx}`}
                          className="bg-portal-inner border border-portal-inner-border rounded-xl p-3.5 h-auto min-w-0 flex flex-col gap-2"
                        >
                          <div className="flex items-start justify-between gap-2 min-w-0">
                            <h3 className="text-sm font-medium text-portal-text truncate">
                              {fmtText(auto.nombre ?? auto.modelo, 'Vehículo')}
                            </h3>
                            {canAfford ? (
                              <AvailableBadge />
                            ) : (
                              !priceCheck && (
                                <span className="font-portal-mono text-xs font-bold text-portal-accent shrink-0 tabular-nums">
                                  {fmtNum(precio)}
                                </span>
                              )
                            )}
                          </div>

                          {priceCheck && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <CostChip
                                label="coins"
                                value={precio}
                                isCoins
                                check={priceCheck}
                                defaultAccent
                              />
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-portal-mono text-portal-muted">
                            <span className="tabular-nums">
                              Evasión: {fmtPct(auto.evasion ?? auto.evasion_pct)}
                            </span>
                            <span>
                              {auto.indestructible
                                ? 'Indestructible'
                                : hasVal(auto.durabilidad ?? auto.resistencia)
                                  ? `Durabilidad ${fmtPct(auto.durabilidad ?? auto.resistencia)}`
                                  : 'Estándar'}
                            </span>
                          </div>
                          {(auto.vendedor || auto.creador) && (
                            <span className="text-[11px] text-portal-muted truncate">
                              Por: {fmtText(auto.vendedor ?? auto.creador)}
                            </span>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                {/* Planos registrados */}
                <div className="bg-portal-surface border border-portal-border rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex flex-col gap-4">
                  <header className="flex items-center justify-between gap-2 pb-3 border-b border-portal-border">
                    <h2 className="font-display text-base font-bold text-portal-text">
                      Planos registrados
                    </h2>
                    <span className="font-portal-mono text-[11px] text-portal-muted tabular-nums">
                      {filterAffordableActive
                        ? `${fmtNum(filteredPlanos.length)} / ${fmtNum(catalogos.automotriz.planos.length)} disponibles`
                        : `${fmtNum(catalogos.automotriz.planos.length)} patentes`}
                    </span>
                  </header>

                  {filteredPlanos.length === 0 ? (
                    <EmptyBox
                      icon="architecture"
                      title={
                        filterAffordableActive && catalogos.automotriz.planos.length > 0
                          ? 'Ningún plano automotriz alcanzable con tus recursos actuales'
                          : 'Aún no hay planos automotrices publicados'
                      }
                      subtitle={
                        filterAffordableActive && catalogos.automotriz.planos.length > 0
                          ? 'Desactiva "Solo disponibles" o cambia la fuente de recursos.'
                          : 'Registra tu propia patente automotriz desde el bot usando /creardiseño.'
                      }
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 h-auto min-w-0">
                      {filteredPlanos.map(({ plano, prodCosts, evalRes, canAfford }, idx) => (
                        <article
                          key={plano.id ?? `${plano.nombre}-${idx}`}
                          className="bg-portal-inner border border-portal-inner-border rounded-xl p-3.5 h-auto min-w-0 flex flex-col gap-2"
                        >
                          <div className="flex items-start justify-between gap-2 min-w-0">
                            <h3 className="text-sm font-medium text-portal-text truncate">
                              {fmtText(plano.nombre ?? plano.modelo, 'Plano')}
                            </h3>
                            <span className="font-portal-mono text-[11px] text-portal-accent shrink-0 tabular-nums">
                              {fmtPct(plano.evasion ?? plano.evasion_pct)} evasión
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 min-w-0">
                            <span className="text-[11px] text-portal-muted truncate">
                              Creador:{' '}
                              <strong className="text-portal-text font-medium">
                                {fmtText(plano.creador)}
                              </strong>
                            </span>
                            {canAfford && <AvailableBadge />}
                          </div>

                          {prodCosts.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {prodCosts.map((c) => (
                                <CostChip
                                  key={c.key}
                                  label={c.label}
                                  value={c.value}
                                  isCoins={normalizeResourceKey(c.key || c.label) === 'coins'}
                                  check={evalRes.checks[c.key] ?? null}
                                />
                              ))}
                            </div>
                          ) : hasVal(plano.costos_produccion) ? (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              <CostChip
                                label="Producción"
                                value={plano.costos_produccion}
                                isCoins
                                check={evalRes.checks.__coins__ ?? null}
                                defaultAccent
                              />
                            </div>
                          ) : null}
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                {/* Hangar */}
                <div className="bg-portal-surface border border-portal-border rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex flex-col gap-4">
                  <header className="flex items-center justify-between gap-2 pb-3 border-b border-portal-border">
                    <h2 className="font-display text-base font-bold text-portal-text">
                      Hangar estatal
                    </h2>
                    <span className="font-portal-mono text-[11px] text-portal-muted tabular-nums">
                      {fmtNum(catalogos.automotriz.hangar.length)} unidades
                    </span>
                  </header>

                  {catalogos.automotriz.hangar.length === 0 ? (
                    <EmptyBox
                      icon="warehouse"
                      title="No hay vehículos en el hangar"
                      subtitle="Los vehículos recién manufacturados aparecen aquí mientras esperan liberación."
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 h-auto min-w-0">
                      {catalogos.automotriz.hangar.map((unit, idx) => (
                        <article
                          key={unit.id ?? `${unit.nombre}-${idx}`}
                          className="bg-portal-inner border border-portal-inner-border rounded-xl p-3.5 h-auto min-w-0 flex flex-col gap-1.5"
                        >
                          <div className="flex items-start justify-between gap-2 min-w-0">
                            <h3 className="text-sm font-medium text-portal-text truncate">
                              {fmtText(unit.nombre ?? unit.modelo, 'Vehículo')}
                            </h3>
                            <span className="font-portal-mono text-[11px] text-portal-accent shrink-0 tabular-nums">
                              {fmtPct(unit.evasion ?? unit.evasion_pct)}
                            </span>
                          </div>
                          <span className="text-[11px] text-portal-muted truncate">
                            {fmtText(unit.propietario ?? unit.creador ?? unit.estado, 'En espera')}
                          </span>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* ===============================================================
                PESTAÑA 4: PROPIEDADES
               =============================================================== */}
            {activeTab === 'propiedades' && (
              <section
                id="cat-panel-propiedades"
                role="tabpanel"
                aria-labelledby="cat-tab-propiedades"
                className="flex flex-col gap-5 h-auto min-w-0"
              >
                {/* Banner de reglas inmobiliarias */}
                <div className="bg-portal-surface border border-portal-border rounded-2xl p-4 sm:p-5 h-auto min-w-0 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="material-symbols-outlined text-portal-accent text-[20px] shrink-0" aria-hidden="true">
                      domain
                    </span>
                    <span className="font-display text-sm font-bold text-portal-text">
                      Reglas inmobiliarias
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 font-portal-mono text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted tabular-nums">
                      Límite por jugador:{' '}
                      <strong className="text-portal-accent">
                        {fmtNum(catalogos.propiedades.reglasPropiedades.limite_por_jugador ?? 4)}
                      </strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted tabular-nums">
                      Reembolso estatal:{' '}
                      <strong className="text-portal-text">
                        {fmtPct(
                          catalogos.propiedades.reglasPropiedades.reembolso_estatal_porcentaje ??
                            catalogos.propiedades.reglasPropiedades.reembolso_estatal ??
                            60
                        )}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Casas */}
                <div className="bg-portal-surface border border-portal-border rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex flex-col gap-4">
                  <header className="flex items-center justify-between gap-2 pb-3 border-b border-portal-border">
                    <h2 className="font-display text-base font-bold text-portal-text">
                      Catálogo de casas
                    </h2>
                    <span className="font-portal-mono text-[11px] text-portal-muted tabular-nums">
                      {filterAffordableActive
                        ? `${fmtNum(filteredCasas.length)} / ${fmtNum(catalogos.propiedades.casas.length)} disponibles`
                        : `${fmtNum(catalogos.propiedades.casas.length)} modelos`}
                    </span>
                  </header>

                  {filteredCasas.length === 0 ? (
                    <EmptyBox
                      icon="home"
                      title={
                        filterAffordableActive && catalogos.propiedades.casas.length > 0
                          ? 'Ninguna casa alcanzable con tus recursos actuales'
                          : 'Sin modelos de casas disponibles'
                      }
                      subtitle={
                        filterAffordableActive && catalogos.propiedades.casas.length > 0
                          ? 'Desactiva "Solo disponibles" o cambia la fuente de recursos.'
                          : undefined
                      }
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 h-auto min-w-0">
                      {filteredCasas.map(
                        ({ casa, recursos, hasCoinsCost, costoCoins, evalRes, canAfford }, idx) => (
                          <article
                            key={casa.id ?? `${casa.nombre ?? casa.tipo}-${idx}`}
                            className="bg-portal-inner border border-portal-inner-border rounded-xl p-4 h-auto min-w-0 flex flex-col gap-2.5"
                          >
                            <div className="flex items-start justify-between gap-2 min-w-0">
                              <div className="flex items-start gap-1.5 min-w-0">
                                <IdBadge id={casa.id} />
                                <h3 className="text-sm font-bold text-portal-text break-words min-w-0">
                                  {fmtText(casa.nombre ?? casa.tipo, 'Propiedad')}
                                </h3>
                              </div>
                              <span className="font-portal-mono text-[11px] text-portal-success shrink-0 tabular-nums">
                                +{fmtNum(casa.renta_base ?? casa.renta ?? 0)} renta
                              </span>
                            </div>

                            {canAfford && (
                              <div className="flex items-center">
                                <AvailableBadge />
                              </div>
                            )}

                            {casa.descripcion && (
                              <p className="text-xs text-portal-muted leading-relaxed">
                                {casa.descripcion}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              {hasCoinsCost && (
                                <CostChip
                                  label="coins"
                                  value={costoCoins}
                                  isCoins
                                  check={evalRes.checks.__coins__ ?? null}
                                  defaultAccent
                                />
                              )}
                              {recursos.map((r) => (
                                <CostChip
                                  key={r.key}
                                  label={r.label}
                                  value={r.value}
                                  isCoins={normalizeResourceKey(r.key || r.label) === 'coins'}
                                  check={evalRes.checks[r.key] ?? null}
                                />
                              ))}
                            </div>
                          </article>
                        )
                      )}
                    </div>
                  )}
                </div>

                {/* Mercado P2P */}
                <div className="bg-portal-surface border border-portal-border rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex flex-col gap-4">
                  <header className="flex items-center justify-between gap-2 pb-3 border-b border-portal-border">
                    <h2 className="font-display text-base font-bold text-portal-text">
                      Mercado inmobiliario P2P
                    </h2>
                    <span className="font-portal-mono text-[11px] text-portal-muted tabular-nums">
                      {fmtNum(catalogos.propiedades.mercadoP2P.length)} en venta
                    </span>
                  </header>

                  {catalogos.propiedades.mercadoP2P.length === 0 ? (
                    <EmptyBox
                      icon="real_estate_agent"
                      title="No hay propiedades listadas en el mercado P2P"
                      subtitle="Los jugadores pueden listar sus casas a la venta usando /bienesraices_listar."
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 h-auto min-w-0">
                      {catalogos.propiedades.mercadoP2P.map((prop, idx) => (
                        <article
                          key={prop.id ?? `${prop.tipo}-${idx}`}
                          className="bg-portal-inner border border-portal-inner-border rounded-xl p-3.5 h-auto min-w-0 flex flex-col gap-1.5"
                        >
                          <div className="flex items-start justify-between gap-2 min-w-0">
                            <h3 className="text-sm font-medium text-portal-text truncate">
                              {fmtText(prop.tipo ?? prop.nombre, 'Propiedad')}
                            </h3>
                            <span className="font-portal-mono text-xs font-bold text-portal-accent shrink-0 tabular-nums">
                              {fmtNum(prop.precio)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-portal-muted">
                            <span className="truncate">{fmtText(prop.pais, 'Sin país')}</span>
                            {hasVal(prop.renta_base) && (
                              <span className="font-portal-mono text-portal-success shrink-0 tabular-nums">
                                +{fmtNum(prop.renta_base)} renta
                              </span>
                            )}
                          </div>
                          {prop.vendedor && (
                            <span className="text-[11px] text-portal-muted truncate">
                              Vendedor: {fmtText(prop.vendedor)}
                            </span>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                {/* Infraestructura (18 edificios con buscador y filtro Gobierno / Privado) */}
                <div className="bg-portal-surface border border-portal-border rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex flex-col gap-4">
                  <header className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-portal-border">
                    <h2 className="font-display text-base font-bold text-portal-text">
                      Infraestructura y edificios
                    </h2>
                    <span className="font-portal-mono text-[11px] text-portal-muted tabular-nums">
                      {fmtNum(filteredInfra.length)} / {fmtNum(catalogos.propiedades.infraestructura.length)}
                    </span>
                  </header>

                  {/* Filtro rápido */}
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1 min-w-0">
                      <label htmlFor="infra-search" className="sr-only">
                        Buscar edificio de infraestructura
                      </label>
                      <span
                        className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-portal-muted text-[18px] pointer-events-none"
                        aria-hidden="true"
                      >
                        search
                      </span>
                      <input
                        id="infra-search"
                        type="search"
                        value={infraSearch}
                        onChange={(e) => setInfraSearch(e.target.value)}
                        placeholder="Buscar edificio..."
                        className="w-full min-h-[38px] bg-portal-inner border border-portal-inner-border rounded-lg pl-9 pr-3 py-1.5 text-xs sm:text-sm text-portal-text placeholder:text-portal-muted focus:outline-none focus:border-portal-accent transition-colors"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {[
                        { id: 'all', label: 'Todos' },
                        { id: 'gobierno', label: 'Gobierno' },
                        { id: 'privado', label: 'Privado' },
                      ].map((opt) => {
                        const active = infraScope === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setInfraScope(opt.id)}
                            className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                              active
                                ? 'bg-portal-accent text-portal-on-accent border-portal-accent font-bold'
                                : 'bg-portal-inner text-portal-muted border-portal-inner-border hover:text-portal-text hover:border-portal-accent'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {filteredInfra.length === 0 ? (
                    <EmptyBox
                      icon="factory"
                      title="Sin edificios coincidentes"
                      subtitle="Prueba cambiando el filtro o limpiando la búsqueda."
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 h-auto min-w-0">
                      {filteredInfra.map(
                        (
                          {
                            ed,
                            soloGobierno,
                            resourceCosts,
                            hasCoinsCost,
                            costoCoins,
                            evalRes,
                            reqInfo,
                            canAfford,
                          },
                          idx
                        ) => {
                          const produccionText = formatProduccion(ed);
                          const consumoPasivoText = formatConsumoPasivo(ed);
                          const consumoEnergia = ed.consumo_energia ?? ed.energia ?? 0;
                          const mantDiarioNum = Number(ed.mantenimiento_diario ?? 0);
                          const hasMantDiario = Number.isFinite(mantDiarioNum) && mantDiarioNum > 0;

                          return (
                            <article
                              key={ed.id ?? `${ed.nombre}-${idx}`}
                              className="bg-portal-inner border border-portal-inner-border rounded-xl p-4 h-auto min-w-0 flex flex-col gap-3"
                            >
                              {/* Cabecera: #ID + Nombre + Badge de tipo */}
                              <div className="flex items-start justify-between gap-2 min-w-0">
                                <div className="flex items-start gap-1.5 min-w-0">
                                  <IdBadge id={ed.id} />
                                  <h3 className="text-sm font-bold text-portal-text break-words min-w-0 leading-snug">
                                    {fmtText(ed.nombre, 'Edificio')}
                                  </h3>
                                </div>
                                <span
                                  className={`font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full border shrink-0 whitespace-nowrap ${
                                    soloGobierno
                                      ? 'bg-portal-surface border-portal-accent/35 text-portal-accent'
                                      : 'bg-amber-500/10 border-amber-500/35 text-amber-300'
                                  }`}
                                >
                                  {soloGobierno ? 'Solo Gobierno' : 'Gobierno / Empresa'}
                                </span>
                              </div>

                              {canAfford && (
                                <div className="flex items-center">
                                  <AvailableBadge />
                                </div>
                              )}

                              {ed.descripcion && (
                                <p className="text-xs text-portal-muted leading-relaxed">
                                  {ed.descripcion}
                                </p>
                              )}

                              {/* Producción por hora y consumo energético */}
                              <dl className="flex flex-col gap-2 text-[11px] font-portal-mono min-w-0">
                                <div className="bg-portal-surface border border-portal-border rounded-lg px-2.5 py-2 min-w-0">
                                  <dt className="text-[10px] text-portal-muted uppercase">
                                    Prod. / h
                                  </dt>
                                  <dd className="text-portal-success font-bold tabular-nums break-words leading-snug mt-0.5">
                                    {produccionText}
                                  </dd>
                                </div>

                                <div
                                  className={`grid gap-2 min-w-0 ${
                                    hasMantDiario ? 'grid-cols-2' : 'grid-cols-1'
                                  }`}
                                >
                                  <div className="bg-portal-surface border border-portal-border rounded-lg px-2.5 py-1.5 min-w-0">
                                    <dt className="text-[10px] text-portal-muted uppercase">
                                      Consumo energía
                                    </dt>
                                    <dd className="text-portal-text font-bold tabular-nums mt-0.5">
                                      {fmtDec(consumoEnergia)} ⚡
                                    </dd>
                                  </div>

                                  {hasMantDiario && (
                                    <div className="bg-portal-surface border border-portal-border rounded-lg px-2.5 py-1.5 min-w-0">
                                      <dt className="text-[10px] text-portal-muted uppercase">
                                        Mant. diario
                                      </dt>
                                      <dd className="text-amber-300 font-bold tabular-nums break-words mt-0.5">
                                        {fmtNum(mantDiarioNum)} coins/día
                                      </dd>
                                    </div>
                                  )}
                                </div>

                                {consumoPasivoText && (
                                  <div className="bg-portal-danger/10 border border-portal-danger/30 rounded-lg px-2.5 py-1.5 min-w-0">
                                    <dt className="text-[10px] text-portal-danger/80 uppercase">
                                      Consumo pasivo / h
                                    </dt>
                                    <dd className="text-portal-danger font-bold tabular-nums break-words leading-snug mt-0.5">
                                      {consumoPasivoText}
                                    </dd>
                                  </div>
                                )}
                              </dl>

                              {/* Costos completos de construcción */}
                              <div className="flex flex-col gap-1.5 min-w-0">
                                <span className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                  Costo de construcción
                                </span>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {hasCoinsCost && (
                                    <CostChip
                                      label="coins"
                                      value={costoCoins}
                                      isCoins
                                      check={evalRes.checks.__coins__ ?? null}
                                      defaultAccent
                                    />
                                  )}
                                  {resourceCosts.map((c) => (
                                    <CostChip
                                      key={c.key}
                                      label={c.label}
                                      value={c.value}
                                      isCoins={normalizeResourceKey(c.key || c.label) === 'coins'}
                                      check={evalRes.checks[c.key] ?? null}
                                    />
                                  ))}
                                </div>
                              </div>

                              {/* Requisito legible (resuelve #id -> nombre del edificio y estado en Mi Nación) */}
                              {reqInfo && (
                                <div
                                  className={`pt-2 border-t border-portal-border flex items-start gap-1.5 text-[11px] min-w-0 ${
                                    reqInfo.fulfilled ? 'text-portal-success' : 'text-portal-muted'
                                  }`}
                                >
                                  <span
                                    className={`material-symbols-outlined text-[15px] shrink-0 mt-0.5 ${
                                      reqInfo.fulfilled ? 'text-portal-success' : 'text-amber-300'
                                    }`}
                                    aria-hidden="true"
                                  >
                                    {reqInfo.fulfilled ? 'lock_open' : 'lock'}
                                  </span>
                                  <span className="break-words leading-snug">
                                    <strong
                                      className={`font-medium ${
                                        reqInfo.fulfilled ? 'text-portal-success' : 'text-portal-text'
                                      }`}
                                    >
                                      Requiere:
                                    </strong>{' '}
                                    {reqInfo.displayText}
                                  </span>
                                </div>
                              )}
                            </article>
                          );
                        }
                      )}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* ===============================================================
                PESTAÑA 5: SUBASTAS
               =============================================================== */}
            {activeTab === 'subastas' && (
              <section
                id="cat-panel-subastas"
                role="tabpanel"
                aria-labelledby="cat-tab-subastas"
                className="flex flex-col gap-4 h-auto min-w-0"
              >
                {catalogos.subastas.length === 0 ? (
                  <div className="bg-portal-surface border border-portal-border rounded-2xl p-6 sm:p-8 h-auto min-w-0">
                    <EmptyBox
                      icon="gavel"
                      title="No hay subastas activas en este momento"
                      subtitle="Los jugadores pueden iniciar subastas de artículos transferibles con /subastar en el bot."
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-auto min-w-0">
                    {catalogos.subastas.map((sub, idx) => {
                      const remaining = formatCountdown(sub.tiempo_fin, nowMs);
                      const isFinished = remaining === 'Finalizada';
                      const pujaActual = sub.puja_actual ?? sub.precio_actual;
                      const precioBase = sub.precio_base;

                      return (
                        <article
                          key={sub.id ?? `${sub.item ?? sub.nombre}-${idx}`}
                          className="bg-portal-surface border border-portal-border rounded-2xl p-5 h-auto min-w-0 flex flex-col gap-3.5"
                        >
                          <header className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <span className="font-portal-mono text-[10px] uppercase text-portal-muted block">
                                Subasta #{fmtNum(sub.id ?? idx + 1)}
                              </span>
                              <h2 className="font-display text-base sm:text-lg font-bold text-portal-text break-words">
                                {fmtText(sub.item ?? sub.nombre, 'Artículo')}
                              </h2>
                            </div>

                            <span
                              className={`inline-flex items-center gap-1 font-portal-mono text-[11px] px-2.5 py-1 rounded-full border shrink-0 tabular-nums ${
                                isFinished
                                  ? 'bg-portal-inner border-portal-inner-border text-portal-muted'
                                  : 'bg-portal-inner border-portal-accent/40 text-portal-accent'
                              }`}
                            >
                              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                timer
                              </span>
                              <span>{remaining}</span>
                            </span>
                          </header>

                          <dl className="grid grid-cols-2 gap-2.5 text-xs">
                            <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 min-w-0">
                              <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                Puja actual
                              </dt>
                              <dd className="font-display text-base font-bold text-portal-accent tabular-nums mt-0.5 truncate">
                                {hasVal(pujaActual) ? fmtNum(pujaActual) : fmtNum(precioBase)}
                              </dd>
                            </div>
                            <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 min-w-0">
                              <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                Precio base
                              </dt>
                              <dd className="font-display text-base font-bold text-portal-text tabular-nums mt-0.5 truncate">
                                {fmtNum(precioBase)}
                              </dd>
                            </div>
                            <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 min-w-0">
                              <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                Vendedor
                              </dt>
                              <dd className="text-portal-text font-medium mt-0.5 truncate">
                                {fmtText(sub.vendedor, 'Anónimo')}
                              </dd>
                            </div>
                            <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 min-w-0">
                              <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                Mejor postor
                              </dt>
                              <dd className="text-portal-text font-medium mt-0.5 truncate">
                                {fmtText(sub.mejor_postor, 'Sin pujas')}
                              </dd>
                            </div>
                          </dl>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default Catalogos;
