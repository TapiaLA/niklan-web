import { useState, useEffect, useCallback, useRef } from 'react';
import {
  getVinculacionEstado,
  generarCodigoVinculacion,
  MeowlApiError,
} from '../services/meowlApi';

const POLL_INTERVAL_MS = 10_000;
const WHATSAPP_BOT_NUMBER = '524661257031';

const copyText = async (text) => {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback abajo
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
};

const formatTimer = (totalSeconds) => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const formatFechaVinculacion = (rawDate) => {
  if (!rawDate) return 'Fecha registrada';
  const normalized =
    typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(rawDate)
      ? `${rawDate.replace(' ', 'T')}Z`
      : rawDate;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return String(rawDate);

  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
};

/**
 * Módulo de Vinculación Web ↔ WhatsApp para Meowl.
 * Se monta con `key={user.id}` para reiniciar el estado limpiamente al cambiar de cuenta.
 */
const VincularWhatsAppCard = ({ accessToken, userEmail, onUnauthorized }) => {
  const [statusLoading, setStatusLoading] = useState(true);
  const [linkStatus, setLinkStatus] = useState(null); // { vinculado, email, vinculado_en, whatsapp_mascara }
  const [isOffline, setIsOffline] = useState(false);
  const [apiError, setApiError] = useState('');
  const [verifyFeedback, setVerifyFeedback] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [pollingPaused, setPollingPaused] = useState(false);

  const [activeCode, setActiveCode] = useState(null); // { codigo, command, totalSeconds, expiresAtMs }
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [codeExpired, setCodeExpired] = useState(false);
  const [copiedCommand, setCopiedCommand] = useState(false);

  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleApiError = useCallback(
    async (err, { silent = false } = {}) => {
      if (err instanceof MeowlApiError) {
        if (err.status === 401) {
          setActiveCode(null);
          setSecondsLeft(0);
          setPollingPaused(true);
          await onUnauthorized();
          return;
        }
        if (err.code === 'SERVER_OFFLINE') {
          if (!silent) {
            setIsOffline(true);
            setApiError('');
          }
          setPollingPaused(true);
          return;
        }
        if (err.status === 429) {
          setPollingPaused(true);
          if (!silent) {
            setIsOffline(false);
            setApiError(
              err.retryAfter
                ? `Demasiadas solicitudes seguidas. Espera ${err.retryAfter} segundos e intenta de nuevo.`
                : err.message
            );
          }
          return;
        }
        if (!silent) {
          setIsOffline(false);
          setApiError(err.message);
        }
        return;
      }

      if (!silent) {
        setIsOffline(true);
        setApiError('');
      }
    },
    [onUnauthorized]
  );

  const consultarEstado = useCallback(
    async ({ silent = false, fromManualVerify = false } = {}) => {
      if (!accessToken) return null;

      if (!silent) {
        setStatusLoading(true);
        setApiError('');
        setIsOffline(false);
      }
      if (fromManualVerify) {
        setIsVerifying(true);
        setVerifyFeedback('');
      }

      try {
        const data = await getVinculacionEstado(accessToken);
        const vinculado = Boolean(data?.vinculado);
        const nextStatus = {
          vinculado,
          email: data?.email || userEmail,
          vinculado_en: data?.vinculado_en || null,
          whatsapp_mascara: data?.whatsapp_mascara || null,
        };
        setLinkStatus(nextStatus);
        setIsOffline(false);
        setApiError('');

        if (vinculado) {
          setActiveCode(null);
          setSecondsLeft(0);
          setCodeExpired(false);
          setVerifyFeedback('');
        } else if (fromManualVerify) {
          setVerifyFeedback(
            'Aún no detectamos tu vinculación. Envía el comando al bot por privado y vuelve a verificar.'
          );
        }

        return nextStatus;
      } catch (err) {
        await handleApiError(err, { silent });
        return null;
      } finally {
        if (!silent) setStatusLoading(false);
        if (fromManualVerify) setIsVerifying(false);
      }
    },
    [accessToken, userEmail, handleApiError]
  );

  // Consulta inicial automática al montar
  useEffect(() => {
    let cancelled = false;

    const loadInitialStatus = async () => {
      try {
        const data = await getVinculacionEstado(accessToken);
        if (cancelled) return;
        setLinkStatus({
          vinculado: Boolean(data?.vinculado),
          email: data?.email || userEmail,
          vinculado_en: data?.vinculado_en || null,
          whatsapp_mascara: data?.whatsapp_mascara || null,
        });
        setIsOffline(false);
        setApiError('');
      } catch (err) {
        if (!cancelled) {
          await handleApiError(err);
        }
      } finally {
        if (!cancelled) setStatusLoading(false);
      }
    };

    loadInitialStatus();
    return () => {
      cancelled = true;
    };
  }, [accessToken, userEmail, handleApiError]);

  // Temporizador regresivo 5:00 -> 0:00
  useEffect(() => {
    if (!activeCode) return;

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((activeCode.expiresAtMs - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        setCodeExpired(true);
        setActiveCode(null);
        setVerifyFeedback('');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeCode]);

  // Polling ligero cada 10s mientras el código esté vigente
  useEffect(() => {
    if (!activeCode || secondsLeft <= 0 || linkStatus?.vinculado || pollingPaused) {
      return;
    }

    const pollInterval = setInterval(() => {
      consultarEstado({ silent: true });
    }, POLL_INTERVAL_MS);

    return () => clearInterval(pollInterval);
  }, [activeCode, secondsLeft, linkStatus?.vinculado, pollingPaused, consultarEstado]);

  const handleGenerarCodigo = async () => {
    if (!accessToken || isGenerating) return;

    setIsGenerating(true);
    setApiError('');
    setIsOffline(false);
    setVerifyFeedback('');
    setCodeExpired(false);
    setPollingPaused(false);

    try {
      const data = await generarCodigoVinculacion(accessToken);

      if (data?.status === 'ya_vinculado' || data?.vinculado === true) {
        setActiveCode(null);
        setSecondsLeft(0);
        setLinkStatus({
          vinculado: true,
          email: data?.email || userEmail,
          vinculado_en: data?.vinculado_en || null,
          whatsapp_mascara: data?.whatsapp_mascara || null,
        });
        if (!data?.vinculado_en || !data?.whatsapp_mascara) {
          await consultarEstado({ silent: true });
        }
        return;
      }

      if (!data?.codigo) {
        setApiError('No se pudo generar el código. Intenta de nuevo en unos momentos.');
        return;
      }

      let secs = Number(data.segundos_restantes);
      if (!Number.isFinite(secs) || secs <= 0) {
        if (data.expira_en) {
          const expMs = Date.parse(data.expira_en);
          secs = Number.isFinite(expMs) ? Math.max(1, Math.ceil((expMs - Date.now()) / 1000)) : 300;
        } else {
          secs = 300;
        }
      }

      setActiveCode({
        codigo: data.codigo,
        command: `/vincular ${data.codigo}`,
        totalSeconds: secs,
        expiresAtMs: Date.now() + secs * 1000,
      });
      setSecondsLeft(secs);
      setCopiedCommand(false);
    } catch (err) {
      await handleApiError(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyCommand = async () => {
    if (!activeCode?.command) return;
    const ok = await copyText(activeCode.command);
    if (ok) {
      setCopiedCommand(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedCommand(false), 2000);
    }
  };

  const handleRetry = () => {
    setPollingPaused(false);
    setIsOffline(false);
    setApiError('');
    consultarEstado();
  };

  const progressPct =
    activeCode && activeCode.totalSeconds > 0
      ? Math.min(100, Math.max(0, (secondsLeft / activeCode.totalSeconds) * 100))
      : 0;

  // Badge de cabecera consistente sin contradicciones
  const headerBadge = linkStatus?.vinculado
    ? { label: 'Vinculada', cls: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30' }
    : isOffline && !linkStatus
      ? { label: 'Fuera de línea', cls: 'text-zinc-400 bg-white/5 border-white/10' }
      : statusLoading && !linkStatus
        ? { label: 'Verificando', cls: 'text-zinc-400 bg-white/5 border-white/10' }
        : { label: 'Sin vincular', cls: 'text-amber-300 bg-amber-500/10 border-amber-500/30' };

  return (
    <section className="bg-surface-container-low border border-white/10 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10 mb-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-primary-fixed">chat</span>
            <h2 className="text-base sm:text-lg font-bold text-white truncate">
              WhatsApp · Meowl
            </h2>
          </div>
          <span
            className={`text-[10px] font-label-caps uppercase px-2.5 py-1 rounded-full border shrink-0 ${headerBadge.cls}`}
          >
            {headerBadge.label}
          </span>
        </div>

        {/* Estado 1: Cargando inicial */}
        {statusLoading && !linkStatus ? (
          <div className="py-10 flex flex-col items-center justify-center gap-3 text-zinc-400">
            <div className="w-7 h-7 border-2 border-white/10 border-t-primary-fixed rounded-full animate-spin"></div>
            <span className="text-xs">Consultando estado de vinculación...</span>
          </div>
        ) : linkStatus?.vinculado ? (
          /* Estado 2: Confirmado vinculado (sin alertas contradictorias encima) */
          <div className="space-y-4 fade-in">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
              <span className="material-symbols-outlined text-emerald-400 text-2xl shrink-0">
                verified
              </span>
              <div className="min-w-0">
                <h3 className="text-emerald-300 font-bold text-sm sm:text-base">
                  Cuenta vinculada con WhatsApp
                </h3>
                <p className="text-xs text-zinc-300 mt-0.5 leading-relaxed">
                  Tu cuenta de Niklan está conectada con el bot de Meowl.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {linkStatus.whatsapp_mascara && (
                <div className="sm:col-span-2 p-3.5 rounded-xl bg-surface-container-lowest border border-emerald-500/20 flex items-center justify-between gap-3 min-w-0">
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="material-symbols-outlined text-emerald-400 text-base">
                      chat
                    </span>
                    <span className="text-[10px] font-label-caps uppercase text-zinc-500">
                      WhatsApp
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm font-mono text-emerald-300 tracking-wider break-all text-right">
                    {linkStatus.whatsapp_mascara}
                  </span>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-white/5 min-w-0">
                <span className="text-[10px] font-label-caps uppercase text-zinc-500 block">
                  Correo
                </span>
                <span className="text-xs font-mono text-white break-all mt-1 block">
                  {linkStatus.email || userEmail}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-white/5 min-w-0">
                <span className="text-[10px] font-label-caps uppercase text-zinc-500 block">
                  Vinculada el
                </span>
                <span className="text-xs font-mono text-white mt-1 block">
                  {formatFechaVinculacion(linkStatus.vinculado_en)}
                </span>
              </div>
            </div>
          </div>
        ) : isOffline && !linkStatus ? (
          /* Estado 3: Servidor de Meowl apagado / fuera de línea (vista única limpia) */
          <div className="p-5 rounded-xl bg-surface-container-lowest border border-white/10 text-center space-y-3.5">
            <div className="w-11 h-11 rounded-full bg-white/5 border border-white/10 text-zinc-400 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-2xl">cloud_off</span>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Servidor de Meowl fuera de línea por el momento
              </h3>
              <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto leading-relaxed">
                El servicio puede encontrarse en pausa nocturna o mantenimiento. Puedes seguir explorando los comandos y reintentar más tarde.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="min-h-[42px] px-5 py-2 rounded-lg bg-white/5 border border-white/15 hover:border-primary-fixed hover:text-primary-fixed text-white text-xs font-label-caps uppercase font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span className="material-symbols-outlined text-base">refresh</span>
              <span>Reintentar</span>
            </button>
          </div>
        ) : (
          /* Estado 4: No vinculado (listo para generar código) */
          <div className="space-y-4">
            {/* Aviso único de offline o error de API si ocurrió durante una acción */}
            {(isOffline || apiError) && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-surface-container-lowest border border-amber-500/35 text-amber-200 text-xs sm:text-sm flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="material-symbols-outlined text-base text-amber-400 shrink-0 mt-0.5">
                    {isOffline ? 'cloud_off' : 'info'}
                  </span>
                  <span className="break-words">
                    {isOffline ? 'Servidor de Meowl fuera de línea por el momento.' : apiError}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="text-[11px] font-label-caps uppercase text-primary-fixed hover:underline shrink-0"
                >
                  Reintentar
                </button>
              </div>
            )}

            {codeExpired && !activeCode && (
              <div
                role="status"
                className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2.5"
              >
                <span className="material-symbols-outlined text-base shrink-0 mt-0.5">
                  timer_off
                </span>
                <span>Tu código anterior expiró (00:00). Genera uno nuevo para continuar.</span>
              </div>
            )}

            {activeCode ? (
              <div className="space-y-3.5 fade-in">
                <div className="p-4 sm:p-5 rounded-xl bg-black/55 border border-primary-fixed/40">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-zinc-400 mb-3">
                    <span>COMANDO DE VINCULACIÓN</span>
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        secondsLeft <= 60 ? 'text-error' : 'text-tertiary-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-sm">timer</span>
                      {formatTimer(secondsLeft)}
                    </span>
                  </div>

                  <div className="bg-surface-container-lowest border border-white/10 rounded-lg px-4 py-3 text-center mb-3 overflow-x-auto">
                    <code className="font-mono text-lg sm:text-xl font-black text-primary-fixed tracking-wider break-all">
                      {activeCode.command}
                    </code>
                  </div>

                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mb-4">
                    <div
                      className={`h-full transition-all duration-1000 ease-linear ${
                        secondsLeft <= 60 ? 'bg-error' : 'bg-primary-fixed'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    ></div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <a
                      href={`https://wa.me/${WHATSAPP_BOT_NUMBER}?text=${encodeURIComponent(activeCode.command)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-h-[46px] px-4 py-2.5 rounded-lg font-label-caps uppercase text-xs font-bold inline-flex items-center justify-center gap-2 border border-emerald-400 bg-emerald-500 text-black hover:bg-emerald-400 transition-all"
                    >
                      <span className="material-symbols-outlined text-base">chat</span>
                      <span>Abrir en WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={handleCopyCommand}
                      className={`flex-1 min-h-[46px] px-4 py-2.5 rounded-lg font-label-caps uppercase text-xs font-bold inline-flex items-center justify-center gap-2 border transition-all ${
                        copiedCommand
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400'
                          : 'bg-primary-fixed/15 text-primary-fixed border-primary-fixed/45 hover:bg-primary-fixed hover:text-black'
                      }`}
                    >
                      <span className="material-symbols-outlined text-base">
                        {copiedCommand ? 'check' : 'content_copy'}
                      </span>
                      <span>{copiedCommand ? '¡Copiado!' : 'Copiar comando'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => consultarEstado({ fromManualVerify: true })}
                    disabled={isVerifying}
                    className={`mt-2.5 w-full min-h-[42px] px-4 py-2 rounded-lg font-label-caps uppercase text-xs font-bold inline-flex items-center justify-center gap-2 border border-white/15 bg-white/5 text-white transition-all ${
                      isVerifying
                        ? 'opacity-60 cursor-wait'
                        : 'hover:border-primary-fixed hover:text-primary-fixed'
                    }`}
                  >
                    {isVerifying ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white/25 border-t-primary-fixed rounded-full animate-spin"></span>
                        <span>Verificando...</span>
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-base">sync</span>
                        <span>Verificar vinculación</span>
                      </>
                    )}
                  </button>

                  <p className="mt-3 pt-3 border-t border-white/10 text-[11px] text-zinc-400 leading-relaxed flex items-start gap-2">
                    <span className="material-symbols-outlined text-sm text-primary-fixed shrink-0 mt-0.5">
                      lock
                    </span>
                    <span>
                      Envíalo por <strong className="text-zinc-200">mensaje privado al bot</strong> (no en grupos) para validar tu número real.
                    </span>
                  </p>
                </div>

                {verifyFeedback && (
                  <p className="text-xs text-zinc-300 bg-white/5 border border-white/10 rounded-lg px-3.5 py-2.5">
                    {verifyFeedback}
                  </p>
                )}

                <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0"></span>
                  <span>
                    {pollingPaused
                      ? 'Verificación automática en pausa. Usa "Verificar vinculación".'
                      : 'Detectando confirmación automáticamente...'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  Vincula tu número de WhatsApp para conectar tu progreso de Meowl con tu cuenta Niklan.
                </p>

                <button
                  type="button"
                  onClick={handleGenerarCodigo}
                  disabled={isGenerating}
                  className={`w-full min-h-[46px] bg-primary-fixed text-black rounded-lg font-label-caps uppercase text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                    isGenerating
                      ? 'opacity-60 cursor-wait'
                      : 'hover:bg-white hover:shadow-[0_0_18px_rgba(0,240,255,0.3)]'
                  }`}
                >
                  {isGenerating ? (
                    <>
                      <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin"></span>
                      <span>Generando código...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-base">vpn_key</span>
                      <span>
                        {codeExpired
                          ? 'Generar nuevo código'
                          : 'Generar código de vinculación'}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => consultarEstado({ fromManualVerify: true })}
                  disabled={isVerifying}
                  className="w-full min-h-[40px] bg-white/5 border border-white/10 hover:border-white/25 text-zinc-300 hover:text-white rounded-lg font-label-caps uppercase text-xs inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span className="material-symbols-outlined text-sm">sync</span>
                  <span>{isVerifying ? 'Verificando...' : 'Verificar vinculación'}</span>
                </button>

                {verifyFeedback && (
                  <p className="text-xs text-zinc-400 text-center">{verifyFeedback}</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default VincularWhatsAppCard;
