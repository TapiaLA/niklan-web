import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../../context/authContext';
import {
  finalizarJuego,
  getJuegoEstado,
  getMeowlCatalogos,
  getMeowlPerfil,
  iniciarJuego,
  MeowlApiError,
} from '../../../services/meowlApi';
import { getThemePalette, resolveMexicoTimeTheme } from '../palette';
import { readSeasonUrlOverride, resolveEffectiveSeason, SEASON_META } from '../season';
import {
  extractPlayerSummary,
  normalizeJuegoEstado,
  readStoredSeasonPref,
  readStoredThemePref,
  writeStoredSeasonPref,
  writeStoredThemePref,
} from '../sessionHelpers';

/**
 * Centraliza la sesión RPG del jugador, carga/sincronización de perfil/catálogos/juegoEstado,
 * preferencias de ciclo 4 fases y temporada festiva, y flujo anti-cheat de Arcade.
 */
export const useMeowlSession = ({
  gameRef,
  sceneMode,
  setSceneMode,
  setActiveDialog,
  onClearError,
}) => {
  const location = useLocation();
  const { session, user, loading: authLoading } = useAuth();
  const accessToken = user && session?.access_token ? session.access_token : null;

  // Tema de 4 fases y Temporada festiva
  const [themePref, setThemePref] = useState(readStoredThemePref);
  const activeTheme = themePref === 'auto' ? resolveMexicoTimeTheme() : themePref;
  const activePalette = getThemePalette(activeTheme);

  const [seasonPref, setSeasonPref] = useState(readStoredSeasonPref);
  const seasonUrlOverride = readSeasonUrlOverride(location.search);
  const activeSeason = resolveEffectiveSeason({
    pref: seasonPref,
    search: location.search,
  });
  const activeSeasonMeta = SEASON_META[activeSeason] || SEASON_META.none;

  // Datos vivos de la API
  const [worldData, setWorldData] = useState({
    loaded: false,
    perfilRaw: null,
    catalogosRaw: null,
    juegoEstadoRaw: null,
  });
  const [coinsBonus, setCoinsBonus] = useState(0);

  // Estado anti-cheat de partidas Arcade
  const activeRunRef = useRef({ runId: null, isPractice: true });
  const [isPracticeRun, setIsPracticeRun] = useState(false);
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

  // Carga inicial silenciosa en paralelo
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

  const handleSelectTheme = useCallback(
    (nextPref) => {
      if (sceneMode === 'arcade') return;
      setThemePref(nextPref);
      writeStoredThemePref(nextPref);
      if (onClearError) onClearError();
    },
    [sceneMode, onClearError]
  );

  const handleSelectSeason = useCallback(
    (nextSeasonPref) => {
      if (sceneMode === 'arcade') return;
      setSeasonPref(nextSeasonPref);
      writeStoredSeasonPref(nextSeasonPref);
      if (onClearError) onClearError();
    },
    [sceneMode, onClearError]
  );

  const handleArcadeStart = useCallback(async () => {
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
  }, [startingArcade, accessToken, playerSummary.vinculado, setActiveDialog, setSceneMode, gameRef]);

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

  const applyCoinsDelta = useCallback((delta) => {
    const num = Number(delta);
    if (!Number.isFinite(num) || num === 0) return;
    setCoinsBonus((prev) => prev + num);
  }, []);

  const handleBackToPlaza = useCallback(() => {
    activeRunRef.current = { runId: null, isPractice: true };
    setArcadeResult(null);
    setActiveDialog(null);
    setSceneMode('plaza');
    setIsPracticeRun(false);
    gameRef.current?.goToPlaza({ spawnId: 'portal_exit' });
  }, [setActiveDialog, setSceneMode, gameRef]);

  // Datos extraídos para los diálogos de la Plaza y el Callejón
  const capitalInfo = worldData.catalogosRaw?.naciones?.capital ?? null;
  const soberanasCount = Array.isArray(worldData.catalogosRaw?.naciones?.soberanas)
    ? worldData.catalogosRaw.naciones.soberanas.length
    : 0;
  const mercadoNegro =
    worldData.catalogosRaw?.tiendas?.mercado_negro ??
    worldData.catalogosRaw?.mercado_negro ??
    null;
  const mercadoNegroItems = Array.isArray(mercadoNegro?.items) ? mercadoNegro.items : [];
  const subastasActivas = Array.isArray(worldData.catalogosRaw?.subastas)
    ? worldData.catalogosRaw.subastas
    : [];

  return {
    loaded: worldData.loaded,
    accessToken,
    playerSummary,
    displayCoins,
    juegoEstado,
    capitalInfo,
    soberanasCount,
    mercadoNegro,
    mercadoNegroItems,
    subastasActivas,
    themePref,
    activeTheme,
    activePalette,
    handleSelectTheme,
    seasonPref,
    seasonUrlOverride,
    activeSeason,
    activeSeasonMeta,
    handleSelectSeason,
    isPracticeRun,
    startingArcade,
    startError,
    setStartError,
    arcadeResult,
    handleArcadeStart,
    handleArcadeEnd,
    handleBackToPlaza,
    applyCoinsDelta,
    refreshServerProgress,
  };
};
