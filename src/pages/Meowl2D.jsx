import { Component, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  finalizarJuego,
  getJuegoEstado,
  getMeowlCatalogos,
  getMeowlPerfil,
  iniciarJuego,
  MeowlApiError,
} from '../services/meowlApi';
import { createMeowl2DGame, isMobileOrIOSDevice } from '../game/meowl2d/createGame';
import { getThemePalette, resolveMexicoTimeTheme } from '../game/meowl2d/palette';
import {
  readSeasonUrlOverride,
  resolveEffectiveSeason,
  SEASON_META,
} from '../game/meowl2d/season';
import VirtualJoystick from '../components/VirtualJoystick';

const THEME_STORAGE_KEY = 'meowl2d_theme_pref';
const SEASON_STORAGE_KEY = 'meowl2d_season_pref';

const intFmt = new Intl.NumberFormat('es-MX');
const fmtNum = (val) => {
  if (val === null || val === undefined || val === '') return '0';
  const n = Number(val);
  return Number.isFinite(n) ? intFmt.format(n) : String(val);
};

const TOUCH_LOCK_STYLE = {
  touchAction: 'none',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTouchCallout: 'none',
};

const readStoredThemePref = () => {
  try {
    const val = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (
      val === 'auto' ||
      val === 'morning' ||
      val === 'day' ||
      val === 'sunset' ||
      val === 'night'
    ) {
      return val;
    }
  } catch {
    // Modo privado de Safari u storage restringido
  }
  return 'auto';
};

const writeStoredThemePref = (pref) => {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch {
    // Ignorar silenciosamente
  }
};

const readStoredSeasonPref = () => {
  try {
    const val = window.localStorage.getItem(SEASON_STORAGE_KEY);
    if (val === 'auto' || val === 'christmas' || val === 'none') return val;
  } catch {
    // Modo privado de Safari u storage restringido
  }
  return 'auto';
};

const writeStoredSeasonPref = (pref) => {
  try {
    window.localStorage.setItem(SEASON_STORAGE_KEY, pref);
  } catch {
    // Ignorar silenciosamente
  }
};

// ErrorBoundary local para impedir pantallas negras ante fallos de renderizado en iOS
class GameErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Error inesperado al renderizar Meowl 2D.',
    };
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    if (this.props.onReset) this.props.onReset();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full min-h-[360px] rounded-2xl bg-portal-surface border border-portal-danger/40 p-6 flex flex-col items-center justify-center gap-3 text-center">
          <span
            className="material-symbols-outlined text-[34px] text-portal-danger"
            aria-hidden="true"
          >
            error
          </span>
          <h2 className="font-display text-base font-bold text-portal-text">
            No se pudo mostrar Meowl 2D
          </h2>
          <p className="font-portal-mono text-xs text-portal-muted max-w-md break-words">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-portal-accent text-portal-on-accent font-display text-xs font-bold hover:opacity-90"
          >
            Reintentar
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

const extractPlayerSummary = (perfilRaw, user) => {
  const fallbackAlias =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'Visitante';

  if (!perfilRaw || typeof perfilRaw !== 'object') {
    return {
      vinculado: false,
      alias: 'Visitante',
      nivel: 1,
      rango: '',
      esPresidente: false,
      coins: null,
      mascota: null,
      inventoryItems: [],
    };
  }

  const vinculado = Boolean(perfilRaw.vinculado);
  const tienePerfil =
    perfilRaw.tiene_perfil !== undefined ? Boolean(perfilRaw.tiene_perfil) : vinculado;

  if (!vinculado || !tienePerfil) {
    return {
      vinculado: false,
      alias: fallbackAlias,
      nivel: 1,
      rango: '',
      esPresidente: false,
      coins: null,
      mascota: null,
      inventoryItems: [],
    };
  }

  const root =
    perfilRaw.perfil && typeof perfilRaw.perfil === 'object' && !Array.isArray(perfilRaw.perfil)
      ? { ...perfilRaw, ...perfilRaw.perfil }
      : perfilRaw;

  const identidad = root.identidad || {};
  const finanzas = root.finanzas || root.economia || {};
  const nacion = root.nacion || {};
  const rawMascota = root.mascota;
  const hasMascota = Boolean(
    rawMascota &&
      typeof rawMascota === 'object' &&
      rawMascota.tiene !== false &&
      rawMascota.activa !== false &&
      (rawMascota.nombre || rawMascota.tipo || rawMascota.especie)
  );

  const efectivo = Number(finanzas.efectivo ?? finanzas.en_mano ?? finanzas.monedas ?? 0) || 0;
  const banco = Number(finanzas.banco ?? finanzas.boveda ?? 0) || 0;
  const coins = Number.isFinite(Number(finanzas.patrimonio_neto))
    ? Number(finanzas.patrimonio_neto)
    : Number.isFinite(Number(finanzas.total_coins))
      ? Number(finanzas.total_coins)
      : efectivo + banco;

  const inventarioRaw = root.inventario || {};
  const rawItems = Array.isArray(inventarioRaw.items)
    ? inventarioRaw.items
    : Array.isArray(root.items)
      ? root.items
      : [];
  const inventoryItems = rawItems
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => ({
      key: `${item.id ?? item.nombre ?? 'item'}-${idx}`,
      nombre: String(item.nombre ?? item.item ?? item.id ?? 'Objeto'),
      cantidad: Number(item.cantidad ?? item.qty ?? 1) || 1,
      origen: String(item.origen ?? '').toLowerCase(),
      tipo: String(item.tipo ?? ''),
    }));

  return {
    vinculado: true,
    alias: String(identidad.alias ?? identidad.nombre ?? root.alias ?? fallbackAlias).trim(),
    nivel: Number(identidad.nivel ?? root.nivel ?? 1) || 1,
    rango: String(identidad.rango ?? root.rango ?? '').trim(),
    esPresidente: Boolean(nacion.es_presidente ?? root.es_presidente),
    coins,
    mascota: hasMascota ? rawMascota : null,
    inventoryItems,
  };
};

const normalizeJuegoEstado = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const root = raw.estado && typeof raw.estado === 'object' ? { ...raw, ...raw.estado } : raw;

  const rankingRaw = Array.isArray(root.ranking)
    ? root.ranking
    : Array.isArray(root.top_10)
      ? root.top_10
      : Array.isArray(root.leaderboard)
        ? root.leaderboard
        : [];

  return {
    topeDiario: Number(root.tope_diario_coins ?? root.tope_diario ?? 0) || 0,
    ganadoHoy: Number(root.ganado_hoy ?? 0) || 0,
    restanteHoy:
      root.restante_hoy !== undefined && root.restante_hoy !== null
        ? Number(root.restante_hoy) || 0
        : Math.max(
            0,
            (Number(root.tope_diario_coins ?? 0) || 0) - (Number(root.ganado_hoy ?? 0) || 0)
          ),
    mejorPuntaje: Number(root.mejor_puntaje ?? root.record_personal ?? 0) || 0,
    ranking: rankingRaw.slice(0, 10),
  };
};

const getViewportSize = () => ({
  w: typeof window !== 'undefined' ? window.innerWidth : 390,
  h: typeof window !== 'undefined' ? window.innerHeight : 720,
});

const getNativeFullscreenElement = () =>
  typeof document !== 'undefined'
    ? document.fullscreenElement || document.webkitFullscreenElement || null
    : null;

const THEME_OPTIONS = [
  { id: 'auto', label: 'Auto', icon: 'schedule' },
  { id: 'morning', label: 'Mañana', icon: 'wb_twilight' },
  { id: 'day', label: 'Día', icon: 'light_mode' },
  { id: 'sunset', label: 'Atardecer', icon: 'wb_sunny' },
  { id: 'night', label: 'Noche', icon: 'dark_mode' },
];

const SEASON_OPTIONS = [
  { id: 'auto', label: 'Auto (México)' },
  { id: 'christmas', label: 'Navidad' },
  { id: 'none', label: 'Normal' },
];

const QUICK_CHAT_PRESETS = ['¡Hola Salvatierra!', '¿Vamos al Arcade?', '¡Felices fiestas!'];

const Meowl2D = () => {
  usePageMeta({
    title: 'Meowl 2D (Alpha 0.1) — Plaza de Salvatierra & Cacería Arcade | Niklan',
    description:
      'Explora la Plaza de Salvatierra en pixel-art 2D con tu personaje y mascota de Meowl RPG y compite en el modo Cacería Arcade.',
    canonicalPath: '/juegos/meowl-2d',
  });

  const location = useLocation();
  const { session, user, loading: authLoading } = useAuth();
  const accessToken = user && session?.access_token ? session.access_token : null;

  // Ciclo de 4 fases (Auto / Mañana / Día / Atardecer / Noche)
  const [themePref, setThemePref] = useState(readStoredThemePref);
  const activeTheme = themePref === 'auto' ? resolveMexicoTimeTheme() : themePref;
  const activePalette = getThemePalette(activeTheme);

  // Temporada Festiva automática (15 dic – 6 ene en México, o ?season=... / Controles)
  const [seasonPref, setSeasonPref] = useState(readStoredSeasonPref);
  const seasonUrlOverride = readSeasonUrlOverride(location.search);
  const activeSeason = resolveEffectiveSeason({
    pref: seasonPref,
    search: location.search,
  });
  const activeSeasonMeta = SEASON_META[activeSeason] || SEASON_META.none;

  // Datos vivos del servidor
  const [worldData, setWorldData] = useState({
    loaded: false,
    perfilRaw: null,
    catalogosRaw: null,
    juegoEstadoRaw: null,
  });
  // Delta optimista sumado al total del HUD al cobrar (se reinicia al refrescar getMeowlPerfil)
  const [coinsBonus, setCoinsBonus] = useState(0);

  // Estado del motor KAPLAY, errores visibles y UI
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const activeRunRef = useRef({ runId: null, isPractice: true });

  const [remountTick, setRemountTick] = useState(0);
  const [readyMountKey, setReadyMountKey] = useState('');
  const [runtimeError, setRuntimeError] = useState('');

  // Auto Viewport Fullscreen en móvil desde el arranque; en PC vista normal con teclado inmediato
  const [isFullscreen, setIsFullscreen] = useState(() => isMobileOrIOSDevice());
  const [viewport, setViewport] = useState(getViewportSize);
  const isTouchDevice = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
  }, []);

  const [sceneMode, setSceneMode] = useState('plaza'); // 'plaza' | 'arcade'
  const [nearbyLandmark, setNearbyLandmark] = useState(null);
  const [activeDialog, setActiveDialog] = useState(null);
  const [isPracticeRun, setIsPracticeRun] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [sprintPressed, setSprintPressed] = useState(false);

  const [arcadeHud, setArcadeHud] = useState({
    lives: 3,
    score: 0,
    coins: 0,
    elapsedSec: 0,
    wave: 1,
    canRetire: false,
    pulseCd: 0,
    dashCd: 0,
  });

  // Inicio y cierre de partidas anti-cheat
  const [startingArcade, setStartingArcade] = useState(false);
  const [startError, setStartError] = useState('');
  const [arcadeResult, setArcadeResult] = useState(null);

  const playerSummary = useMemo(
    () => extractPlayerSummary(worldData.perfilRaw, user),
    [worldData.perfilRaw, user]
  );

  const juegoEstado = useMemo(
    () => normalizeJuegoEstado(worldData.juegoEstadoRaw),
    [worldData.juegoEstadoRaw]
  );

  const displayCoins =
    playerSummary.coins !== null ? playerSummary.coins + coinsBonus : null;

  const blurAndFocusCanvas = useCallback((event) => {
    if (event?.currentTarget && typeof event.currentTarget.blur === 'function') {
      event.currentTarget.blur();
    }
    gameRef.current?.focusCanvas();
  }, []);

  const handleSelectTheme = (nextPref, event) => {
    if (sceneMode === 'arcade') return;
    setThemePref(nextPref);
    writeStoredThemePref(nextPref);
    setRuntimeError('');
    blurAndFocusCanvas(event);
  };

  const handleSelectSeason = (nextSeasonPref, event) => {
    if (sceneMode === 'arcade') return;
    setSeasonPref(nextSeasonPref);
    writeStoredSeasonPref(nextSeasonPref);
    setRuntimeError('');
    blurAndFocusCanvas(event);
  };

  const handleRetryEngine = useCallback(() => {
    setRuntimeError('');
    setSceneMode('plaza');
    setNearbyLandmark(null);
    setRemountTick((prev) => prev + 1);
  }, []);

  const refreshServerProgress = useCallback(async () => {
    const [perfilRes, estadoRes] = await Promise.allSettled([
      accessToken ? getMeowlPerfil(accessToken) : Promise.resolve(null),
      getJuegoEstado(accessToken, 'alpha_arcade'),
    ]);

    setWorldData((prev) => ({
      ...prev,
      perfilRaw:
        perfilRes.status === 'fulfilled' && perfilRes.value ? perfilRes.value : prev.perfilRaw,
      juegoEstadoRaw:
        estadoRes.status === 'fulfilled' && estadoRes.value
          ? estadoRes.value
          : prev.juegoEstadoRaw,
    }));

    if (perfilRes.status === 'fulfilled' && perfilRes.value) {
      setCoinsBonus(0);
    }
  }, [accessToken]);

  // 1. Carga inicial silenciosa de perfil, catálogos y estado del minijuego
  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;

    const loadAll = async () => {
      const [perfilRes, catalogosRes, estadoRes] = await Promise.allSettled([
        accessToken ? getMeowlPerfil(accessToken) : Promise.resolve(null),
        getMeowlCatalogos(),
        getJuegoEstado(accessToken, 'alpha_arcade'),
      ]);

      if (cancelled) return;

      setWorldData({
        loaded: true,
        perfilRaw: perfilRes.status === 'fulfilled' ? perfilRes.value : null,
        catalogosRaw: catalogosRes.status === 'fulfilled' ? catalogosRes.value : null,
        juegoEstadoRaw: estadoRes.status === 'fulfilled' ? estadoRes.value : null,
      });
      setCoinsBonus(0);
    };

    loadAll();
    return () => {
      cancelled = true;
    };
  }, [authLoading, accessToken]);

  // 2. Listeners temporales de errores de runtime / promesas rechazadas en este visor
  useEffect(() => {
    const onWindowError = (event) => {
      const msg = event?.error?.message || event?.message;
      if (msg) {
        setRuntimeError(String(msg));
      }
    };
    const onUnhandledRejection = (event) => {
      const reason = event?.reason;
      const msg =
        reason instanceof Error
          ? reason.message
          : typeof reason === 'string'
            ? reason
            : '';
      // Solo mostrar errores inesperados del motor/canvas (no errores HTTP ya manejados)
      if (msg && !(reason instanceof MeowlApiError)) {
        setRuntimeError(msg);
      }
    };

    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => {
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  // Finalizar partida y validar contra el backend anti-cheat
  const handleArcadeEnd = useCallback(
    async (summary) => {
      const runInfo = activeRunRef.current;

      if (runInfo.isPractice || !runInfo.runId || !accessToken) {
        setArcadeResult({
          submitting: false,
          summary,
          response: null,
          error: '',
          isPractice: true,
        });
        return;
      }

      setArcadeResult({
        submitting: true,
        summary,
        response: null,
        error: '',
        isPractice: false,
      });

      try {
        const res = await finalizarJuego(accessToken, {
          run_id: runInfo.runId,
          puntaje: summary.puntaje,
          monedas: summary.monedas,
          duracion_cliente_seg: summary.duracion_cliente_seg,
          checkpoints: summary.checkpoints,
        });

        activeRunRef.current = { runId: null, isPractice: false };

        const isOk = res?.status === 'ok' || res?.recompensa_otorgada !== undefined;
        if (isOk) {
          const reward = Number(res?.recompensa_otorgada ?? 0) || 0;
          if (reward > 0) {
            setCoinsBonus((prev) => prev + reward);
          }

          // Actualizar inmediatamente restante_hoy, ganado_hoy y mejor_puntaje en memoria
          setWorldData((prev) => {
            const curEstado = prev.juegoEstadoRaw;
            if (!curEstado || typeof curEstado !== 'object') return prev;
            const inner =
              curEstado.estado && typeof curEstado.estado === 'object'
                ? curEstado.estado
                : curEstado;
            const prevBest = Number(inner.mejor_puntaje ?? inner.record_personal ?? 0) || 0;
            const nextBest = Math.max(prevBest, Number(summary.puntaje ?? 0) || 0);
            const nextGanado = (Number(inner.ganado_hoy ?? 0) || 0) + reward;
            const nextRestante =
              res?.restante_hoy !== undefined && res?.restante_hoy !== null
                ? Number(res.restante_hoy) || 0
                : Math.max(0, (Number(inner.tope_diario_coins ?? 0) || 0) - nextGanado);

            return {
              ...prev,
              juegoEstadoRaw: {
                ...curEstado,
                ...(curEstado.estado
                  ? {
                      estado: {
                        ...curEstado.estado,
                        ganado_hoy: nextGanado,
                        restante_hoy: nextRestante,
                        mejor_puntaje: nextBest,
                      },
                    }
                  : {
                      ganado_hoy: nextGanado,
                      restante_hoy: nextRestante,
                      mejor_puntaje: nextBest,
                    }),
              },
            };
          });
        }

        setArcadeResult({
          submitting: false,
          summary,
          response: res,
          error: '',
          isPractice: false,
        });

        // Sincronizar perfil completo y ranking Top 10 en segundo plano
        refreshServerProgress();
      } catch (err) {
        activeRunRef.current = { runId: null, isPractice: false };
        const msg =
          err instanceof MeowlApiError
            ? err.message
            : 'No se pudo validar la partida con el servidor.';

        setArcadeResult({
          submitting: false,
          summary,
          response: null,
          error: msg,
          isPractice: false,
        });
      }
    },
    [accessToken, refreshServerProgress]
  );

  const handleArcadeEndRef = useRef(handleArcadeEnd);
  useEffect(() => {
    handleArcadeEndRef.current = handleArcadeEnd;
  }, [handleArcadeEnd]);

  // 3. Montaje y limpieza estricta de KAPLAY sobre <canvas> explícito (StrictMode + Safari iOS 15 safe)
  const petKey = playerSummary.mascota
    ? `${playerSummary.mascota.tipo || ''}:${playerSummary.mascota.nombre || ''}`
    : '';
  const engineMountKey = `${worldData.loaded ? '1' : '0'}|${activeTheme}|${activeSeason}|${remountTick}|${playerSummary.vinculado ? '1' : '0'}|${playerSummary.alias}|${playerSummary.nivel}|${playerSummary.rango}|${playerSummary.esPresidente ? '1' : '0'}|${petKey}`;
  const gameReady = readyMountKey === engineMountKey && !runtimeError;

  useEffect(() => {
    if (!worldData.loaded || !canvasRef.current || !containerRef.current) return;

    let controller = null;
    try {
      controller = createMeowl2DGame({
        canvasEl: canvasRef.current,
        containerEl: containerRef.current,
        profile: playerSummary,
        theme: activeTheme,
        season: activeSeason,
        onReady: () => setReadyMountKey(engineMountKey),
        onError: (msg) => setRuntimeError(msg),
        onInteract: (landmarkId) => {
          setStartError('');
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

  // Sincronizar bloqueo de movimiento cuando haya diálogo o modal abierto
  const isModalOpen = Boolean(activeDialog || arcadeResult || runtimeError);
  useEffect(() => {
    gameRef.current?.setDialogOpen(isModalOpen);
  }, [isModalOpen]);

  // Seguimiento responsivo del viewport real (window.innerHeight) con debounce 150ms
  useEffect(() => {
    let timer = null;
    const handleViewportChange = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = null;
        setViewport(getViewportSize());
        gameRef.current?.syncViewport();
      }, 150);
    };

    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('orientationchange', handleViewportChange);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('orientationchange', handleViewportChange);
    };
  }, []);

  // Bloqueo de scroll del body en pantalla completa + sincronización con API Fullscreen nativa
  useEffect(() => {
    if (!isFullscreen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const syncTimer = window.setTimeout(() => {
      setViewport(getViewportSize());
      gameRef.current?.syncViewport();
    }, 80);

    const handleFsChange = () => {
      if (!getNativeFullscreenElement()) {
        // Si el usuario salió con Esc desde Fullscreen nativo en PC/Android
        setIsFullscreen(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);

    return () => {
      window.clearTimeout(syncTimer);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, [isFullscreen]);

  const enterFullscreen = useCallback(() => {
    setViewport(getViewportSize());
    setIsFullscreen(true);

    const el = containerRef.current;
    if (el) {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (typeof req === 'function') {
        try {
          const maybePromise = req.call(el);
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {
              // Safari iOS o restricciones de gesto: mantiene el modo viewport fullscreen CSS
            });
          }
        } catch {
          // Modo viewport fullscreen CSS sigue activo
        }
      }
    }
  }, []);

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    if (getNativeFullscreenElement()) {
      const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
      if (typeof exitFn === 'function') {
        try {
          const maybePromise = exitFn.call(document);
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {});
          }
        } catch {
          // Ignorar
        }
      }
    }
    window.setTimeout(() => {
      setViewport(getViewportSize());
      gameRef.current?.syncViewport();
    }, 100);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (isFullscreen) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  }, [isFullscreen, enterFullscreen, exitFullscreen]);

  // Atajos de teclado globales del visor: Escape (cerrar / salir fullscreen), T (Chat) e I (Mochila) en Plaza
  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = event.target?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA';

      if (event.key === 'Escape') {
        if (activeDialog) {
          setActiveDialog(null);
        } else if (isFullscreen) {
          exitFullscreen();
        }
        return;
      }

      if (isTyping || sceneMode !== 'plaza' || arcadeResult || runtimeError) return;

      const lower = event.key.toLowerCase();
      if (lower === 't') {
        event.preventDefault();
        setActiveDialog((prev) => (prev === 'chat' ? null : 'chat'));
      } else if (lower === 'i') {
        event.preventDefault();
        setActiveDialog((prev) => (prev === 'backpack' ? null : 'backpack'));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDialog, isFullscreen, exitFullscreen, sceneMode, arcadeResult, runtimeError]);

  const handleSendLocalBubble = (textToSend) => {
    const clean = String(textToSend || '').trim();
    if (!clean) return;
    gameRef.current?.showChatBubble(clean);
    setChatDraft('');
    setActiveDialog(null);
  };

  // Iniciar Cacería Arcade (con backend si vinculado, o Modo Práctica si invitado)
  const handleStartArcade = async () => {
    if (startingArcade) return;
    setStartError('');

    const canEarn = Boolean(accessToken && playerSummary.vinculado);

    if (!canEarn) {
      activeRunRef.current = { runId: null, isPractice: true };
      setIsPracticeRun(true);
      setArcadeResult(null);
      setActiveDialog(null);
      setSceneMode('arcade');
      gameRef.current?.goToArcade();
      return;
    }

    setStartingArcade(true);
    try {
      const res = await iniciarJuego(accessToken, 'alpha_arcade');
      const runId = res?.run_id ?? res?.id ?? null;

      if (!runId) {
        throw new Error('El servidor no devolvió un identificador de partida válido.');
      }

      activeRunRef.current = { runId, isPractice: false };
      setIsPracticeRun(false);
      setArcadeResult(null);
      setActiveDialog(null);
      setSceneMode('arcade');
      gameRef.current?.goToArcade();
    } catch (err) {
      const msg =
        err instanceof MeowlApiError
          ? err.message
          : err?.message || 'No se pudo iniciar la partida en el servidor.';
      setStartError(msg);
    } finally {
      setStartingArcade(false);
    }
  };

  const handleBackToPlaza = () => {
    activeRunRef.current = { runId: null, isPractice: true };
    setArcadeResult(null);
    setActiveDialog(null);
    setSceneMode('plaza');
    setIsPracticeRun(false);
    gameRef.current?.goToPlaza();
  };

  const handleAnalogChange = useCallback((vec) => {
    gameRef.current?.setAnalogInput(vec);
  }, []);

  const handleTouchAction = useCallback(() => {
    gameRef.current?.triggerAction();
  }, []);

  const isLandscapeCompact = viewport.h < 500 && viewport.w > viewport.h;
  const isCompactHud = isFullscreen || isLandscapeCompact;
  const showTouchControls = isTouchDevice || viewport.w < 1024;

  // Altura explícita segura (nunca depende solo de 100dvh para Safari iOS 15.0–15.3)
  const containerInlineStyle = isFullscreen
    ? {
        '--meowl-vh': `${viewport.h}px`,
        height: `${viewport.h}px`,
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }
    : {
        '--meowl-vh': `${viewport.h}px`,
        height: isLandscapeCompact
          ? `${Math.max(250, viewport.h - 124)}px`
          : `${Math.min(680, Math.max(360, Math.round(viewport.h * 0.66)))}px`,
      };

  // Datos extraídos para diálogos de Palacio y Mercado Negro
  const capitalInfo = worldData.catalogosRaw?.naciones?.capital ?? null;
  const soberanasCount = Array.isArray(worldData.catalogosRaw?.naciones?.soberanas)
    ? worldData.catalogosRaw.naciones.soberanas.length
    : 0;
  const mercadoNegro =
    worldData.catalogosRaw?.tiendas?.mercado_negro ??
    worldData.catalogosRaw?.mercado_negro ??
    null;
  const mercadoNegroItems = Array.isArray(mercadoNegro?.items) ? mercadoNegro.items : [];

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 lg:py-6 overflow-x-hidden">
      <div className="flex flex-col gap-3 h-auto min-w-0">
        {/* Encabezado compacto + Selector Auto / Día / Noche */}
        <header className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="font-display text-lg sm:text-2xl font-bold text-portal-text truncate">
              Meowl 2D
            </h1>
            <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-portal-inner border border-portal-accent/40 text-portal-accent shrink-0">
              Alpha 0.1
            </span>
            <span className="hidden md:inline font-portal-mono text-[11px] text-portal-muted truncate">
              {sceneMode === 'plaza' ? 'Plaza de Salvatierra' : 'Arena · Cacería Arcade'}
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
                    onClick={(e) => handleSelectTheme(opt.id, e)}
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
                toggleFullscreen();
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
                setActiveDialog((prev) => (prev === 'controls' ? null : 'controls'));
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

        {/* Visor del juego envuelto en ErrorBoundary local */}
        <GameErrorBoundary onReset={handleRetryEngine}>
          <section
            ref={containerRef}
            aria-label="Viewport del juego Meowl 2D"
            style={containerInlineStyle}
            className={
              isFullscreen
                ? 'fixed inset-0 z-[100] w-full bg-[#0D0E10] overflow-hidden'
                : 'relative w-full rounded-2xl overflow-hidden bg-[#0D0E10] border border-portal-border shadow-2xl'
            }
          >
            {/* <canvas> explícito con tabIndex=0 para foco inmediato en PC */}
            <canvas
              key={engineMountKey}
              ref={canvasRef}
              tabIndex={0}
              aria-label="Lienzo interactivo de Meowl 2D"
              className="block w-full h-full outline-none"
              style={TOUCH_LOCK_STYLE}
            />

            {/* Overlay de carga inicial */}
            {(!worldData.loaded || !gameReady) && !runtimeError && (
              <div className="absolute inset-0 z-20 bg-portal-bg flex flex-col items-center justify-center gap-3 p-4 text-center">
                <div className="w-9 h-9 rounded-full border-2 border-portal-border border-t-portal-accent animate-spin" />
                <p className="font-portal-mono text-xs text-portal-muted">
                  Cargando Salvatierra ({activePalette.label})...
                </p>
              </div>
            )}

            {/* Red de seguridad visible ante cualquier fallo WebGL / iOS 15 */}
            {runtimeError && (
              <div
                role="alert"
                className="absolute inset-0 z-50 bg-portal-bg/95 backdrop-blur-md p-5 flex items-center justify-center"
              >
                <div className="w-full max-w-md bg-portal-surface border border-portal-danger/45 rounded-2xl p-5 shadow-2xl flex flex-col items-center text-center gap-3">
                  <span
                    className="material-symbols-outlined text-[34px] text-portal-danger"
                    aria-hidden="true"
                  >
                    warning
                  </span>
                  <h2 className="font-display text-base font-bold text-portal-text">
                    El motor gráfico encontró un problema
                  </h2>
                  <p className="font-portal-mono text-xs text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl p-3 w-full break-words leading-relaxed">
                    {runtimeError}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleRetryEngine}
                      className="min-h-[40px] px-5 py-2 rounded-xl bg-portal-accent text-portal-on-accent font-display text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        refresh
                      </span>
                      <span>Reintentar</span>
                    </button>
                    <Link
                      to="/juegos/meowl"
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-portal-inner border border-portal-inner-border text-portal-text text-xs font-medium inline-flex items-center"
                    >
                      Volver al Hub
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* =================================================================
                HUD MINIMALISTA SUPERIOR EN REACT (compacto 1 línea en fullscreen/landscape)
               ================================================================= */}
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

                {juegoEstado && sceneMode === 'plaza' && !isCompactHud && (
                  <div className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-portal-bg/85 backdrop-blur-md border border-portal-border font-portal-mono text-[11px] text-portal-muted tabular-nums">
                    <span>Arcade hoy:</span>
                    <strong className="text-portal-success">
                      {fmtNum(juegoEstado.restanteHoy)}
                    </strong>
                    <span>/ {fmtNum(juegoEstado.topeDiario)}</span>
                  </div>
                )}
              </div>

              {/* HUD de Arcade + Botón Pantalla Completa dentro del HUD */}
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
                      <span className="text-portal-accent font-bold">
                        {fmtNum(arcadeHud.score)} pts
                      </span>
                      <span className="text-amber-300 font-bold">
                        +{fmtNum(arcadeHud.coins)}c
                      </span>
                      <span className="text-portal-muted hidden sm:inline">
                        {arcadeHud.elapsedSec}s · O{arcadeHud.wave}
                      </span>
                    </div>

                    {!arcadeResult && !showTouchControls && (
                      <button
                        type="button"
                        disabled={!arcadeHud.canRetire}
                        onClick={() => gameRef.current?.retireArcade()}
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
                      toggleFullscreen();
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

            {/* =================================================================
                BOTONES DE UTILIDAD SUPERIOR DERECHA (Solo en la Plaza: Chat y Mochila)
               ================================================================= */}
            {!isModalOpen && gameReady && sceneMode === 'plaza' && (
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
                    setActiveDialog('chat');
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
                    setActiveDialog('backpack');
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

            {/* =================================================================
                JOYSTICK FLOTANTE DINÁMICO (mitad izquierda, oculto en reposo)
               ================================================================= */}
            {!isModalOpen && gameReady && showTouchControls && (
              <VirtualJoystick
                onChange={handleAnalogChange}
                disabled={isModalOpen}
                topInset={isCompactHud ? 44 : 52}
              />
            )}

            {/* =================================================================
                CLÚSTER ERGONÓMICO INFERIOR DERECHO (Arco B + A + Retirarse)
               ================================================================= */}
            {!isModalOpen && gameReady && showTouchControls && (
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
                {/* Etiqueta de edificio cercano (Plaza) o botón rápido Retirarse (Arcade) */}
                {sceneMode === 'plaza' && nearbyLandmark && (
                  <span className="font-portal-mono text-[10px] px-2.5 py-0.5 rounded-full bg-portal-bg/85 border border-portal-accent/55 text-portal-accent max-w-[150px] truncate shadow">
                    {nearbyLandmark.label}
                  </span>
                )}

                {sceneMode === 'arcade' && !arcadeResult && (
                  <button
                    type="button"
                    disabled={!arcadeHud.canRetire}
                    aria-label={isPracticeRun ? 'Terminar práctica' : 'Retirarse y cobrar'}
                    style={TOUCH_LOCK_STYLE}
                    onClick={() => {
                      if (arcadeHud.canRetire) {
                        gameRef.current?.retireArcade();
                      }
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
                <div
                  className="pointer-events-auto flex items-end gap-3"
                  style={TOUCH_LOCK_STYLE}
                >
                  {/* Botón B (Mediano): Correr en Plaza / Dash direccional en Arcade */}
                  <button
                    type="button"
                    aria-label={sceneMode === 'plaza' ? 'Correr (B)' : 'Dash evasivo (B)'}
                    style={TOUCH_LOCK_STYLE}
                    onPointerDown={() => {
                      if (sceneMode === 'plaza') {
                        setSprintPressed(true);
                        gameRef.current?.setSprintHeld(true);
                      } else {
                        gameRef.current?.triggerDash();
                      }
                    }}
                    onPointerUp={() => {
                      if (sceneMode === 'plaza') {
                        setSprintPressed(false);
                        gameRef.current?.setSprintHeld(false);
                      }
                    }}
                    onPointerCancel={() => {
                      setSprintPressed(false);
                      gameRef.current?.setSprintHeld(false);
                    }}
                    onPointerLeave={() => {
                      if (sprintPressed) {
                        setSprintPressed(false);
                        gameRef.current?.setSprintHeld(false);
                      }
                    }}
                    onContextMenu={(e) => e.preventDefault()}
                    className={`relative mb-1 w-12 h-12 rounded-full border-2 flex flex-col items-center justify-center shadow-xl transition-colors ${
                      sceneMode === 'plaza'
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

                  {/* Botón A (Grande, contextual): Interactuar en Plaza / Pulso en Arcade */}
                  <button
                    type="button"
                    aria-label={sceneMode === 'plaza' ? 'Interactuar (A)' : 'Ataque de pulso (A)'}
                    style={TOUCH_LOCK_STYLE}
                    onPointerDown={() => {
                      handleTouchAction();
                    }}
                    onContextMenu={(e) => e.preventDefault()}
                    className={`relative w-16 h-16 rounded-full border-2 flex flex-col items-center justify-center shadow-xl transition-colors ${
                      sceneMode === 'plaza'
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
                        {sceneMode === 'plaza' ? 'touch_app' : 'bolt'}
                      </span>
                    )}
                    <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-portal-bg border border-portal-border font-portal-mono text-[10px] font-bold text-portal-accent flex items-center justify-center">
                      A
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* =================================================================
                DIÁLOGOS RPG DE LA PLAZA + CONTROLES
               ================================================================= */}
            {activeDialog && !runtimeError && (
              <div
                role="dialog"
                aria-modal="true"
                onClick={() => setActiveDialog(null)}
                className="absolute inset-0 z-30 bg-portal-bg/75 backdrop-blur-md p-3 sm:p-5 flex items-end sm:items-center justify-center overflow-y-auto"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-lg max-h-[90%] overflow-y-auto bg-portal-surface border border-portal-border rounded-2xl p-4 sm:p-5 shadow-2xl flex flex-col gap-3.5"
                >
                  {/* 1. Kiosco y Fuente */}
                  {activeDialog === 'kiosco' && (
                    <>
                      <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
                        <div>
                          <span className="font-portal-mono text-[10px] uppercase text-portal-accent">
                            Centro de Salvatierra
                          </span>
                          <h2 className="font-display text-lg font-bold text-portal-text">
                            Kiosco y Fuente Colonial
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveDialog(null)}
                          aria-label="Cerrar diálogo"
                          className="w-8 h-8 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text flex items-center justify-center shrink-0"
                        >
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </header>

                      <p className="text-xs sm:text-sm text-portal-muted leading-relaxed">
                        Bienvenido a la <strong className="text-portal-text">Plaza de Salvatierra</strong>,
                        corazón de Meowl 2D. Desde aquí puedes caminar al Norte hacia el{' '}
                        <strong className="text-portal-text">Palacio de Gobierno</strong>, al Oeste al{' '}
                        <strong className="text-portal-text">Callejón del Mercado Negro</strong> o al Este
                        hacia el <strong className="text-portal-accent">Portal de Cacería Arcade</strong>.
                      </p>

                      <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                        <span className="text-portal-muted">Hub social multijugador</span>
                        <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-portal-surface border border-portal-border text-portal-accent">
                          Preparado Alpha 0.2
                        </span>
                      </div>
                    </>
                  )}

                  {/* 2. Palacio de Gobierno */}
                  {activeDialog === 'palacio' && (
                    <>
                      <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
                        <div>
                          <span className="font-portal-mono text-[10px] uppercase text-amber-300">
                            Norte · Sede de Gobierno
                          </span>
                          <h2 className="font-display text-lg font-bold text-portal-text">
                            Palacio de Gobierno
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveDialog(null)}
                          aria-label="Cerrar diálogo"
                          className="w-8 h-8 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text flex items-center justify-center shrink-0"
                        >
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </header>

                      {capitalInfo ? (
                        <div className="flex flex-col gap-3">
                          <dl className="grid grid-cols-2 gap-2.5 text-xs">
                            <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                              <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                Capital
                              </dt>
                              <dd className="font-display font-bold text-portal-text mt-0.5">
                                {capitalInfo.nombre || 'Salvatierra'}
                              </dd>
                            </div>
                            <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                              <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                Presidente actual
                              </dt>
                              <dd className="font-display font-bold text-amber-300 mt-0.5 truncate">
                                {capitalInfo.presidente || 'Sin presidente'}
                              </dd>
                            </div>
                            <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                              <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                Gobierno
                              </dt>
                              <dd className="text-portal-text font-medium mt-0.5">
                                {capitalInfo.tipo_gobierno || 'República'}
                              </dd>
                            </div>
                            <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                              <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                Fondos públicos
                              </dt>
                              <dd className="font-portal-mono font-bold text-portal-accent tabular-nums mt-0.5">
                                {fmtNum(
                                  capitalInfo.fondos_publicos ?? capitalInfo.arca_publica ?? 0
                                )}{' '}
                                coins
                              </dd>
                            </div>
                            <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                              <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                Ciudadanos
                              </dt>
                              <dd className="font-portal-mono font-bold text-portal-text tabular-nums mt-0.5">
                                {fmtNum(capitalInfo.ciudadanos ?? 0)}
                              </dd>
                            </div>
                            <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                              <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                                Naciones soberanas
                              </dt>
                              <dd className="font-portal-mono font-bold text-portal-text tabular-nums mt-0.5">
                                {fmtNum(soberanasCount)}
                              </dd>
                            </div>
                          </dl>

                          {capitalInfo.lema && (
                            <p className="text-xs italic text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl px-3 py-2">
                              &ldquo;{capitalInfo.lema}&rdquo;
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs sm:text-sm text-portal-muted">
                          El registro diplomático está en pausa nocturna por el momento.
                        </p>
                      )}

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <Link
                          to="/catalogos"
                          className="min-h-[38px] px-3.5 py-2 rounded-xl bg-portal-inner border border-portal-accent/40 text-portal-accent text-xs font-medium inline-flex items-center gap-1.5 hover:border-portal-accent"
                        >
                          <span>Ver Naciones en Catálogos</span>
                          <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                        </Link>
                      </div>
                    </>
                  )}

                  {/* 3. Callejón del Mercado Negro */}
                  {activeDialog === 'mercado_negro' && (
                    <>
                      <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
                        <div>
                          <span className="font-portal-mono text-[10px] uppercase text-portal-accent">
                            Oeste · Comercio Clandestino
                          </span>
                          <h2 className="font-display text-lg font-bold text-portal-text">
                            Callejón del Mercado Negro
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveDialog(null)}
                          aria-label="Cerrar diálogo"
                          className="w-8 h-8 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text flex items-center justify-center shrink-0"
                        >
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </header>

                      {mercadoNegroItems.length > 0 ? (
                        <div className="flex flex-col gap-2.5">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-portal-mono">
                            <span className="px-2 py-0.5 rounded-full bg-portal-inner border border-portal-inner-border text-portal-muted">
                              {fmtNum(mercadoNegroItems.length)} artículos activos
                            </span>
                            {Boolean(mercadoNegro?.caos_activo) && (
                              <span className="px-2 py-0.5 rounded-full bg-portal-danger/15 border border-portal-danger/40 text-portal-danger uppercase">
                                Caos activo
                              </span>
                            )}
                          </div>

                          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {mercadoNegroItems.slice(0, 6).map((item, idx) => (
                              <li
                                key={item.id ?? `${item.nombre}-${idx}`}
                                className="bg-portal-inner border border-portal-inner-border rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="text-portal-text truncate">
                                  {item.id !== undefined ? `#${item.id} ` : ''}
                                  {item.nombre || 'Artículo'}
                                </span>
                                <span className="font-portal-mono font-bold text-portal-accent shrink-0 tabular-nums">
                                  {fmtNum(item.precio_actual ?? item.precio ?? 0)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <p className="text-xs sm:text-sm text-portal-muted">
                          El callejón está tranquilo ahora mismo o el servidor se encuentra en pausa nocturna.
                        </p>
                      )}

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <Link
                          to="/catalogos"
                          className="min-h-[38px] px-4 py-2 rounded-xl bg-portal-accent text-portal-on-accent font-display text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90"
                        >
                          <span>Abrir Catálogos completos</span>
                          <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                        </Link>
                      </div>
                    </>
                  )}

                  {/* 4. Portal de Cacería (Modo alpha_arcade + Ranking Top 10) */}
                  {activeDialog === 'portal_arcade' && (
                    <>
                      <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
                        <div>
                          <span className="font-portal-mono text-[10px] uppercase text-portal-success">
                            Este · Modo alpha_arcade
                          </span>
                          <h2 className="font-display text-lg font-bold text-portal-text">
                            Portal de Cacería Arcade
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveDialog(null)}
                          aria-label="Cerrar diálogo"
                          className="w-8 h-8 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text flex items-center justify-center shrink-0"
                        >
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </header>

                      <p className="text-xs text-portal-muted leading-relaxed">
                        Recolecta Meowl Coins en la arena esquivando las patrullas sombrías.
                        Tienes 3 vidas y puedes retirarte a partir de los 5 segundos para cobrar tus ganancias.
                      </p>

                      {!playerSummary.vinculado && (
                        <div className="bg-amber-500/10 border border-amber-500/35 rounded-xl p-3 text-xs text-amber-200 flex flex-col gap-1.5">
                          <strong className="font-display">Modo Práctica disponible</strong>
                          <span>
                            Inicia sesión y vincula tu WhatsApp en{' '}
                            <Link to="/perfil" className="underline text-portal-accent">
                              Mi Perfil
                            </Link>{' '}
                            para acreditar Meowl Coins reales y aparecer en el Ranking Top 10.
                          </span>
                        </div>
                      )}

                      {juegoEstado && (
                        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-2.5">
                            <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                              Tope diario
                            </dt>
                            <dd className="font-portal-mono font-bold text-portal-text tabular-nums mt-0.5">
                              {fmtNum(juegoEstado.topeDiario)}
                            </dd>
                          </div>
                          <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-2.5">
                            <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                              Ganado hoy
                            </dt>
                            <dd className="font-portal-mono font-bold text-portal-accent tabular-nums mt-0.5">
                              {fmtNum(juegoEstado.ganadoHoy)}
                            </dd>
                          </div>
                          <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-2.5">
                            <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                              Restante hoy
                            </dt>
                            <dd className="font-portal-mono font-bold text-portal-success tabular-nums mt-0.5">
                              {fmtNum(juegoEstado.restanteHoy)}
                            </dd>
                          </div>
                          <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-2.5">
                            <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                              Tu récord
                            </dt>
                            <dd className="font-portal-mono font-bold text-amber-300 tabular-nums mt-0.5">
                              {fmtNum(juegoEstado.mejorPuntaje)} pts
                            </dd>
                          </div>
                        </dl>
                      )}

                      <div className="flex flex-col gap-2">
                        <span className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted">
                          Ranking Top 10 · Cacería Arcade
                        </span>
                        {juegoEstado && juegoEstado.ranking.length > 0 ? (
                          <ol className="flex flex-col gap-1 max-h-40 overflow-y-auto pr-1">
                            {juegoEstado.ranking.map((entry, idx) => (
                              <li
                                key={`${entry.alias ?? entry.nombre ?? idx}-${idx}`}
                                className="bg-portal-inner border border-portal-inner-border rounded-lg px-3 py-1.5 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`font-portal-mono text-[11px] font-bold w-6 shrink-0 ${
                                      idx === 0
                                        ? 'text-amber-300'
                                        : idx === 1
                                          ? 'text-portal-accent'
                                          : idx === 2
                                            ? 'text-portal-success'
                                            : 'text-portal-muted'
                                    }`}
                                  >
                                    #{idx + 1}
                                  </span>
                                  <span className="text-portal-text truncate">
                                    {entry.alias || entry.nombre || entry.jugador || 'Jugador'}
                                  </span>
                                </div>
                                <span className="font-portal-mono font-bold text-portal-accent tabular-nums shrink-0">
                                  {fmtNum(entry.mejor_puntaje ?? entry.puntaje ?? entry.score ?? 0)} pts
                                </span>
                              </li>
                            ))}
                          </ol>
                        ) : (
                          <p className="text-xs text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl px-3 py-2.5">
                            Aún no hay puntuaciones registradas en el ranking. ¡Sé el primero!
                          </p>
                        )}
                      </div>

                      {startError && (
                        <div
                          role="alert"
                          className="p-3 rounded-xl bg-portal-danger/10 border border-portal-danger/35 text-xs text-portal-danger"
                        >
                          {startError}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setActiveDialog(null)}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text text-xs font-medium"
                        >
                          Cerrar
                        </button>
                        <button
                          type="button"
                          disabled={startingArcade}
                          onClick={handleStartArcade}
                          className="min-h-[40px] px-5 py-2 rounded-xl bg-portal-accent text-portal-on-accent font-display text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-60"
                        >
                          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                            play_arrow
                          </span>
                          <span>
                            {startingArcade
                              ? 'Iniciando...'
                              : playerSummary.vinculado
                                ? 'Iniciar Cacería'
                                : 'Jugar en Modo Práctica'}
                          </span>
                        </button>
                      </div>
                    </>
                  )}

                  {/* 5. Chat de la Plaza (Vista previa Alpha 0.2 + burbuja local) */}
                  {activeDialog === 'chat' && (
                    <>
                      <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
                        <div>
                          <span className="font-portal-mono text-[10px] uppercase text-portal-accent">
                            Social · Vista Previa
                          </span>
                          <h2 className="font-display text-lg font-bold text-portal-text">
                            Chat de la Plaza
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveDialog(null)}
                          aria-label="Cerrar chat"
                          className="w-8 h-8 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text flex items-center justify-center shrink-0"
                        >
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </header>

                      <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 text-xs text-portal-muted flex items-center justify-between gap-2">
                        <span>Chat multijugador en tiempo real</span>
                        <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-portal-surface border border-portal-border text-portal-accent shrink-0">
                          Próximamente Alpha 0.2
                        </span>
                      </div>

                      <div className="flex flex-col gap-2">
                        <span className="font-portal-mono text-[10px] uppercase text-portal-muted">
                          Probar burbuja local sobre tu personaje
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {QUICK_CHAT_PRESETS.map((msg) => (
                            <button
                              key={msg}
                              type="button"
                              onClick={() => handleSendLocalBubble(msg)}
                              className="px-2.5 py-1.5 rounded-lg bg-portal-inner border border-portal-inner-border hover:border-portal-accent text-xs text-portal-text transition-colors"
                            >
                              {msg}
                            </button>
                          ))}
                        </div>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleSendLocalBubble(chatDraft);
                          }}
                          className="flex items-center gap-2 pt-1"
                        >
                          <input
                            type="text"
                            maxLength={36}
                            value={chatDraft}
                            onChange={(e) => setChatDraft(e.target.value)}
                            placeholder="Escribe una burbuja local..."
                            className="flex-1 min-w-0 min-h-[38px] bg-portal-inner border border-portal-inner-border rounded-xl px-3 py-1.5 text-xs text-portal-text placeholder:text-portal-muted focus:outline-none focus:border-portal-accent"
                          />
                          <button
                            type="submit"
                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-portal-accent text-portal-on-accent font-display text-xs font-bold shrink-0 hover:opacity-90"
                          >
                            Decir
                          </button>
                        </form>
                      </div>
                    </>
                  )}

                  {/* 6. Mochila rápida de solo lectura (inventario + mascota reales) */}
                  {activeDialog === 'backpack' && (
                    <>
                      <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
                        <div>
                          <span className="font-portal-mono text-[10px] uppercase text-portal-accent">
                            Solo lectura · Datos en vivo
                          </span>
                          <h2 className="font-display text-lg font-bold text-portal-text">
                            Mochila y Mascota
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveDialog(null)}
                          aria-label="Cerrar mochila"
                          className="w-8 h-8 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text flex items-center justify-center shrink-0"
                        >
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </header>

                      {!playerSummary.vinculado ? (
                        <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-4 text-xs text-portal-muted flex flex-col gap-2">
                          <p>
                            Inicia sesión y vincula tu WhatsApp en{' '}
                            <Link to="/perfil" className="text-portal-accent underline">
                              Mi Perfil
                            </Link>{' '}
                            para consultar tu mochila y mascota reales aquí.
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3">
                          {/* Mascota activa */}
                          <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="material-symbols-outlined text-[20px] text-portal-accent shrink-0"
                                aria-hidden="true"
                              >
                                pets
                              </span>
                              <div className="min-w-0">
                                <span className="font-display font-bold text-portal-text block truncate">
                                  {playerSummary.mascota
                                    ? playerSummary.mascota.nombre ||
                                      playerSummary.mascota.tipo ||
                                      'Mascota'
                                    : 'Sin mascota'}
                                </span>
                                <span className="font-portal-mono text-[10px] text-portal-muted block truncate">
                                  {playerSummary.mascota
                                    ? [
                                        playerSummary.mascota.tipo,
                                        playerSummary.mascota.nivel !== undefined &&
                                        playerSummary.mascota.nivel !== null
                                          ? `Nv. ${fmtNum(playerSummary.mascota.nivel)}`
                                          : null,
                                      ]
                                        .filter(Boolean)
                                        .join(' · ') || 'Compañero activo'
                                    : 'Usa /incubar en Meowl'}
                                </span>
                              </div>
                            </div>
                            {playerSummary.mascota && (
                              <span className="font-portal-mono text-[10px] px-2 py-0.5 rounded-full bg-portal-surface border border-portal-border text-portal-success shrink-0 tabular-nums">
                                Hambre {fmtNum(playerSummary.mascota.hambre ?? 0)}%
                              </span>
                            )}
                          </div>

                          {/* Inventario */}
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between text-[10px] font-portal-mono uppercase text-portal-muted">
                              <span>Ítems en mochila</span>
                              <span>{fmtNum(playerSummary.inventoryItems.length)} tipos</span>
                            </div>

                            {playerSummary.inventoryItems.length === 0 ? (
                              <p className="text-xs text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl px-3 py-2.5">
                                Tu mochila está vacía por ahora.
                              </p>
                            ) : (
                              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                                {playerSummary.inventoryItems.map((item) => (
                                  <li
                                    key={item.key}
                                    className="bg-portal-inner border border-portal-inner-border rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs"
                                  >
                                    <span className="text-portal-text truncate">{item.nombre}</span>
                                    <span className="font-portal-mono text-[11px] font-bold text-portal-accent shrink-0 tabular-nums">
                                      x{fmtNum(item.cantidad)}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* 7. Ayuda de Controles */}
                  {activeDialog === 'controls' && (
                    <>
                      <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
                        <h2 className="font-display text-lg font-bold text-portal-text">
                          Controles de Meowl 2D
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveDialog(null)}
                          aria-label="Cerrar controles"
                          className="w-8 h-8 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text flex items-center justify-center shrink-0"
                        >
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </header>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 flex flex-col gap-1.5">
                          <span className="font-portal-mono text-[10px] uppercase text-portal-accent">
                            Escritorio (Teclado)
                          </span>
                          <p className="text-portal-text">• <strong>WASD / Flechas:</strong> Moverse</p>
                          <p className="text-portal-text">• <strong>Shift:</strong> Correr (Plaza) / Dash (Arcade)</p>
                          <p className="text-portal-text">• <strong>E / Espacio:</strong> Interactuar / Pulso</p>
                          <p className="text-portal-text">• <strong>T / I:</strong> Chat y Mochila (Plaza)</p>
                          <p className="text-portal-text">• <strong>Escape:</strong> Cerrar / Salir fullscreen</p>
                        </div>
                        <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 flex flex-col gap-1.5">
                          <span className="font-portal-mono text-[10px] uppercase text-portal-accent">
                            Móvil (Táctil)
                          </span>
                          <p className="text-portal-text">
                            • <strong>Mitad izquierda:</strong> Joystick flotante 360°
                          </p>
                          <p className="text-portal-text">
                            • <strong>Botón A:</strong> Interactuar (Plaza) / Pulso (Arcade)
                          </p>
                          <p className="text-portal-text">
                            • <strong>Botón B:</strong> Correr (Plaza) / Dash (Arcade)
                          </p>
                          <p className="text-portal-text">
                            • <strong>Chat / Mochila:</strong> Iconos arriba a la derecha
                          </p>
                        </div>
                      </div>

                      {/* Toggle discreto de Temporada Festiva (Auto por defecto) */}
                      <div className="pt-2.5 border-t border-portal-border flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-portal-mono text-[10px] uppercase text-portal-muted">
                            Temporada Festiva
                          </span>
                          <span className="font-portal-mono text-[10px] text-portal-accent">
                            {seasonUrlOverride
                              ? `URL: ${activeSeasonMeta.shortLabel}`
                              : activeSeasonMeta.label}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {SEASON_OPTIONS.map((opt) => {
                            const selected = !seasonUrlOverride && seasonPref === opt.id;
                            const isDisabled = sceneMode === 'arcade' || Boolean(seasonUrlOverride);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                disabled={isDisabled}
                                aria-pressed={selected}
                                onClick={(e) => handleSelectSeason(opt.id, e)}
                                className={`min-h-[34px] px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                                  selected
                                    ? 'bg-portal-accent text-portal-on-accent border-portal-accent font-bold'
                                    : 'bg-portal-inner border-portal-inner-border text-portal-muted hover:text-portal-text hover:border-portal-accent'
                                } ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-[11px] text-portal-muted">
                          En modo <strong>Auto</strong>, Navidad se activa automáticamente del 15 de
                          diciembre al 6 de enero (hora de México).
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* =================================================================
                MODAL DE RESULTADO DE CACERÍA ARCADE
               ================================================================= */}
            {arcadeResult && !runtimeError && (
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
                          onClick={handleBackToPlaza}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-portal-inner border border-portal-inner-border hover:border-portal-accent text-portal-text text-xs font-medium"
                        >
                          Volver a la Plaza
                        </button>
                        <button
                          type="button"
                          disabled={startingArcade}
                          onClick={handleStartArcade}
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
            )}
          </section>
        </GameErrorBoundary>

        {/* Barra inferior de pistas rápidas en escritorio */}
        <footer className="hidden lg:flex items-center justify-between gap-4 text-[11px] font-portal-mono text-portal-muted px-1">
          <span>
            WASD: mover · Shift: correr/dash · E/Espacio: interactuar/pulso · T: chat · I: mochila
          </span>
          <span>
            {activePalette.label}
            {activeSeason === 'christmas' ? ' · Navidad' : ''} (
            {themePref === 'auto' ? 'Auto · México' : 'Manual'})
          </span>
        </footer>
      </div>
    </div>
  );
};

export default Meowl2D;
