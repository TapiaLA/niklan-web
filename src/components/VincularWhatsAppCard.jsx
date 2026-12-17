import { useState, useEffect, useCallback, useRef } from 'react';
import {
  getVinculacionEstado,
  generarCodigoVinculacion,
  generarCodigoRelevo,
  recuperarCuenta,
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

const resolveExpirationSeconds = (data) => {
  let secs = Number(data?.segundos_restantes);
  if (!Number.isFinite(secs) || secs <= 0) {
    if (data?.expira_en) {
      const expMs = Date.parse(data.expira_en);
      secs = Number.isFinite(expMs) ? Math.max(1, Math.ceil((expMs - Date.now()) / 1000)) : 300;
    } else {
      secs = 300;
    }
  }
  return secs;
};

/**
 * Módulo de Vinculación Web ↔ WhatsApp, Relevo de Número y Recuperación de Cuenta para Meowl.
 * Se monta con `key={user.id}` para reiniciar el estado limpiamente al cambiar de cuenta.
 */
const VincularWhatsAppCard = ({
  accessToken,
  userEmail,
  onUnauthorized,
  onLinked,
  onStatusChange,
}) => {
  const [statusLoading, setStatusLoading] = useState(true);
  const [linkStatus, setLinkStatus] = useState(null); // { vinculado, email, vinculado_en, whatsapp_mascara }
  const [isOffline, setIsOffline] = useState(false);
  const [apiError, setApiError] = useState('');
  const [verifyFeedback, setVerifyFeedback] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [pollingPaused, setPollingPaused] = useState(false);

  // Estado de código de vinculación inicial
  const [activeCode, setActiveCode] = useState(null); // { codigo, command, totalSeconds, expiresAtMs }
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [codeExpired, setCodeExpired] = useState(false);
  const [copiedCommand, setCopiedCommand] = useState(false);

  // Estado de relevo de número (cuando ya está vinculado)
  const [relevoCode, setRelevoCode] = useState(null); // { codigo, command, totalSeconds, expiresAtMs, previousMask, previousDate }
  const [relevoSecondsLeft, setRelevoSecondsLeft] = useState(0);
  const [relevoExpired, setRelevoExpired] = useState(false);
  const [isGeneratingRelevo, setIsGeneratingRelevo] = useState(false);
  const [isVerifyingRelevo, setIsVerifyingRelevo] = useState(false);
  const [relevoPollingPaused, setRelevoPollingPaused] = useState(false);
  const [relevoError, setRelevoError] = useState('');
  const [relevoFeedback, setRelevoFeedback] = useState('');
  const [relevoSuccessMsg, setRelevoSuccessMsg] = useState('');
  const [copiedRelevo, setCopiedRelevo] = useState(false);

  // Estado de recuperación de cuenta (cuando NO está vinculado)
  const [isRecoveryOpen, setIsRecoveryOpen] = useState(false);
  const [recoveryIdentificador, setRecoveryIdentificador] = useState('');
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [showRecoveryPassword, setShowRecoveryPassword] = useState(false);
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryError, setRecoveryError] = useState('');

  const copyTimerRef = useRef(null);
  const copyRelevoTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (copyRelevoTimerRef.current) clearTimeout(copyRelevoTimerRef.current);
    };
  }, []);

  const handleApiError = useCallback(
    async (err, { silent = false } = {}) => {
      if (err instanceof MeowlApiError) {
        if (err.status === 401) {
          setActiveCode(null);
          setSecondsLeft(0);
          setPollingPaused(true);
          setRelevoCode(null);
          setRelevoSecondsLeft(0);
          setRelevoPollingPaused(true);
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
    async ({ silent = false, fromManualVerify = false, notifyOnLinked = true } = {}) => {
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
        onStatusChange?.(vinculado);
        setIsOffline(false);
        setApiError('');

        if (vinculado) {
          setActiveCode(null);
          setSecondsLeft(0);
          setCodeExpired(false);
          setVerifyFeedback('');
          setIsRecoveryOpen(false);
          if (notifyOnLinked) {
            onLinked?.();
          }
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
    [accessToken, userEmail, handleApiError, onLinked, onStatusChange]
  );

  // Consulta inicial automática al montar
  useEffect(() => {
    let cancelled = false;

    const loadInitialStatus = async () => {
      try {
        const data = await getVinculacionEstado(accessToken);
        if (cancelled) return;
        const vinculado = Boolean(data?.vinculado);
        setLinkStatus({
          vinculado,
          email: data?.email || userEmail,
          vinculado_en: data?.vinculado_en || null,
          whatsapp_mascara: data?.whatsapp_mascara || null,
        });
        onStatusChange?.(vinculado);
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
  }, [accessToken, userEmail, handleApiError, onStatusChange]);

  // Temporizador regresivo 5:00 -> 0:00 (vinculación inicial)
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

  // Polling ligero cada 10s mientras el código inicial esté vigente
  useEffect(() => {
    if (!activeCode || secondsLeft <= 0 || linkStatus?.vinculado || pollingPaused) {
      return;
    }

    const pollInterval = setInterval(() => {
      consultarEstado({ silent: true });
    }, POLL_INTERVAL_MS);

    return () => clearInterval(pollInterval);
  }, [activeCode, secondsLeft, linkStatus?.vinculado, pollingPaused, consultarEstado]);

  // Verificación de cambio de número (relevo)
  const verificarCambioNumero = useCallback(
    async ({ silent = false, fromManual = false } = {}) => {
      if (!accessToken || !relevoCode) return;

      if (fromManual) {
        setIsVerifyingRelevo(true);
        setRelevoFeedback('');
        setRelevoError('');
      }

      try {
        const data = await getVinculacionEstado(accessToken);
        const nextMask = data?.whatsapp_mascara || null;
        const nextDate = data?.vinculado_en || null;

        const maskChanged =
          Boolean(nextMask) && nextMask !== relevoCode.previousMask;
        const dateChanged =
          Boolean(nextDate) &&
          Boolean(relevoCode.previousDate) &&
          nextDate !== relevoCode.previousDate;

        if (maskChanged || dateChanged) {
          setLinkStatus({
            vinculado: Boolean(data?.vinculado),
            email: data?.email || userEmail,
            vinculado_en: nextDate,
            whatsapp_mascara: nextMask,
          });
          setRelevoCode(null);
          setRelevoSecondsLeft(0);
          setRelevoExpired(false);
          setRelevoFeedback('');
          setRelevoError('');
          setRelevoSuccessMsg('Número de WhatsApp actualizado correctamente.');
          onLinked?.();
        } else if (fromManual) {
          setRelevoFeedback(
            'Aún no detectamos el nuevo número. Envía el comando por privado desde tu nuevo WhatsApp y vuelve a verificar.'
          );
        }
      } catch (err) {
        if (err instanceof MeowlApiError) {
          if (err.status === 401) {
            setRelevoCode(null);
            setRelevoSecondsLeft(0);
            setRelevoPollingPaused(true);
            await onUnauthorized();
            return;
          }
          if (err.code === 'SERVER_OFFLINE') {
            setRelevoPollingPaused(true);
            if (!silent) {
              setRelevoError('Servidor de Meowl fuera de línea por el momento.');
            }
            return;
          }
          if (err.status === 429) {
            setRelevoPollingPaused(true);
            if (!silent) {
              setRelevoError(
                err.retryAfter
                  ? `Demasiadas solicitudes seguidas. Espera ${err.retryAfter} segundos e intenta de nuevo.`
                  : err.message
              );
            }
            return;
          }
          if (!silent) setRelevoError(err.message);
          return;
        }
        setRelevoPollingPaused(true);
        if (!silent) {
          setRelevoError('No se pudo verificar el cambio de número. Intenta de nuevo.');
        }
      } finally {
        if (fromManual) setIsVerifyingRelevo(false);
      }
    },
    [accessToken, relevoCode, userEmail, onLinked, onUnauthorized]
  );

  // Temporizador regresivo 5:00 -> 0:00 (relevo de número)
  useEffect(() => {
    if (!relevoCode) return;

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((relevoCode.expiresAtMs - Date.now()) / 1000));
      setRelevoSecondsLeft(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        setRelevoExpired(true);
        setRelevoCode(null);
        setRelevoFeedback('');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [relevoCode]);

  // Polling ligero cada 10s mientras el código de relevo esté vigente
  useEffect(() => {
    if (!relevoCode || relevoSecondsLeft <= 0 || relevoPollingPaused) {
      return;
    }

    const pollInterval = setInterval(() => {
      verificarCambioNumero({ silent: true });
    }, POLL_INTERVAL_MS);

    return () => clearInterval(pollInterval);
  }, [relevoCode, relevoSecondsLeft, relevoPollingPaused, verificarCambioNumero]);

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
        onStatusChange?.(true);
        onLinked?.();
        if (!data?.vinculado_en || !data?.whatsapp_mascara) {
          await consultarEstado({ silent: true, notifyOnLinked: false });
        }
        return;
      }

      if (!data?.codigo) {
        setApiError('No se pudo generar el código. Intenta de nuevo en unos momentos.');
        return;
      }

      const secs = resolveExpirationSeconds(data);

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

  const handleGenerarRelevo = async () => {
    if (!accessToken || isGeneratingRelevo) return;

    setIsGeneratingRelevo(true);
    setRelevoError('');
    setRelevoFeedback('');
    setRelevoSuccessMsg('');
    setRelevoExpired(false);
    setRelevoPollingPaused(false);

    try {
      const data = await generarCodigoRelevo(accessToken);

      if (!data?.codigo) {
        setRelevoError('No se pudo generar el código de relevo. Intenta de nuevo en unos momentos.');
        return;
      }

      const secs = resolveExpirationSeconds(data);
      setRelevoCode({
        codigo: data.codigo,
        command: `/vincular ${data.codigo}`,
        totalSeconds: secs,
        expiresAtMs: Date.now() + secs * 1000,
        previousMask: linkStatus?.whatsapp_mascara || null,
        previousDate: linkStatus?.vinculado_en || null,
      });
      setRelevoSecondsLeft(secs);
      setCopiedRelevo(false);
    } catch (err) {
      if (err instanceof MeowlApiError) {
        if (err.status === 401) {
          await onUnauthorized();
          return;
        }
        if (err.code === 'SERVER_OFFLINE') {
          setRelevoError('Servidor de Meowl fuera de línea por el momento. Intenta más tarde.');
          return;
        }
        if (err.status === 429) {
          setRelevoError(
            err.retryAfter
              ? `Demasiadas solicitudes seguidas. Espera ${err.retryAfter} segundos e intenta de nuevo.`
              : err.message
          );
          return;
        }
        setRelevoError(err.message);
        return;
      }
      setRelevoError('No se pudo generar el código de relevo. Intenta de nuevo.');
    } finally {
      setIsGeneratingRelevo(false);
    }
  };

  const handleCancelRelevo = () => {
    setRelevoCode(null);
    setRelevoSecondsLeft(0);
    setRelevoExpired(false);
    setRelevoError('');
    setRelevoFeedback('');
    setRelevoPollingPaused(false);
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

  const handleCopyRelevo = async () => {
    if (!relevoCode?.command) return;
    const ok = await copyText(relevoCode.command);
    if (ok) {
      setCopiedRelevo(true);
      if (copyRelevoTimerRef.current) clearTimeout(copyRelevoTimerRef.current);
      copyRelevoTimerRef.current = setTimeout(() => setCopiedRelevo(false), 2000);
    }
  };

  const handleRecoverySubmit = async (event) => {
    event.preventDefault();
    if (isRecovering) return;

    setRecoveryError('');

    const cleanId = recoveryIdentificador.trim();
    if (!cleanId) {
      setRecoveryError('Ingresa tu correo anterior, número de WhatsApp o usuario.');
      return;
    }
    if (!recoveryPassword) {
      setRecoveryError('Ingresa tu contraseña para recuperar la cuenta.');
      return;
    }

    setIsRecovering(true);
    try {
      const res = await recuperarCuenta(accessToken, {
        identificador: cleanId,
        password: recoveryPassword,
      });

      setRecoveryIdentificador('');
      setRecoveryPassword('');
      setShowRecoveryPassword(false);
      setIsRecoveryOpen(false);
      setRecoveryError('');
      setActiveCode(null);
      setSecondsLeft(0);

      await consultarEstado({ silent: true, notifyOnLinked: false });
      onLinked?.({
        requiereNuevaPassword: Boolean(res?.requiere_nueva_password),
        mensaje: res?.mensaje || 'Cuenta recuperada y vinculada correctamente.',
      });
    } catch (err) {
      if (err instanceof MeowlApiError) {
        if (err.status === 401) {
          const backendMsg = err.data?.error || err.data?.mensaje || '';
          const looksLikeExpiredJwt =
            err.data?.code === 'INVALID_TOKEN' ||
            /sesi[oó]n|token|jwt|bearer/i.test(backendMsg);
          if (looksLikeExpiredJwt) {
            await onUnauthorized();
            return;
          }
          setRecoveryError(backendMsg || 'Identificador o contraseña incorrectos.');
          return;
        }
        if (err.status === 429) {
          setRecoveryError(
            err.data?.error ||
              err.data?.mensaje ||
              'Demasiados intentos de recuperación. Espera unos minutos antes de volver a intentar.'
          );
          return;
        }
        if (err.code === 'SERVER_OFFLINE') {
          setRecoveryError('Servidor de Meowl fuera de línea por el momento. Intenta más tarde.');
          return;
        }
        setRecoveryError(err.message);
        return;
      }

      setRecoveryError('No se pudo completar la recuperación. Intenta de nuevo.');
    } finally {
      setIsRecovering(false);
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

  const relevoProgressPct =
    relevoCode && relevoCode.totalSeconds > 0
      ? Math.min(100, Math.max(0, (relevoSecondsLeft / relevoCode.totalSeconds) * 100))
      : 0;

  // Badge de cabecera consistente sin contradicciones
  const headerBadge = linkStatus?.vinculado
    ? {
        label: 'Vinculada',
        cls: 'text-portal-success bg-portal-inner border-portal-success-border',
      }
    : isOffline && !linkStatus
      ? {
          label: 'En pausa',
          cls: 'text-portal-muted bg-portal-inner border-portal-inner-border',
        }
      : statusLoading && !linkStatus
        ? {
            label: 'Verificando',
            cls: 'text-portal-muted bg-portal-inner border-portal-inner-border',
          }
        : {
            label: 'Sin vincular',
            cls: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
          };

  const isLinkedCard = Boolean(linkStatus?.vinculado);

  return (
    <section
      aria-label="Estado de WhatsApp Meowl"
      className={`rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex flex-col border transition-colors ${
        isLinkedCard
          ? 'bg-portal-success-bg border-portal-success-border'
          : 'bg-portal-surface border-portal-border'
      }`}
    >
      <div className="flex flex-col gap-4 min-w-0">
        <header
          className={`flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b ${
            isLinkedCard ? 'border-portal-success-border/80' : 'border-portal-border'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`material-symbols-outlined text-[22px] ${
                isLinkedCard ? 'text-portal-success' : 'text-portal-accent'
              }`}
              aria-hidden="true"
            >
              chat
            </span>
            <h2 className="font-display text-base font-bold text-portal-text truncate">
              WhatsApp · Meowl
            </h2>
          </div>
          <span
            role="status"
            className={`font-portal-mono text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border shrink-0 ${headerBadge.cls}`}
          >
            {headerBadge.label}
          </span>
        </header>

        {/* Estado 1: Cargando inicial */}
        {statusLoading && !linkStatus ? (
          <div className="py-8 flex flex-col items-center justify-center gap-3 text-portal-muted">
            <div className="w-7 h-7 border-2 border-portal-border border-t-portal-accent rounded-full animate-spin"></div>
            <span className="text-xs">Consultando estado de vinculación...</span>
          </div>
        ) : linkStatus?.vinculado ? (
          /* Estado 2: Confirmado vinculado + flujo discreto de Relevo de WhatsApp */
          <div className="flex flex-col gap-3.5 fade-in min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-portal-mono text-sm sm:text-base text-portal-text tabular-nums tracking-wide break-all">
                {linkStatus.whatsapp_mascara || 'Número verificado'}
              </p>
              <div className="inline-flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block w-2 h-2 rounded-full bg-portal-success"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-medium text-portal-success">En línea</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="px-3 py-2.5 rounded-xl bg-portal-inner/80 border border-portal-success-border/70 min-w-0">
                <span className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted block">
                  Cuenta vinculada
                </span>
                <span className="font-portal-mono text-xs text-portal-text break-all mt-0.5 block">
                  {linkStatus.email || userEmail}
                </span>
              </div>

              <div className="px-3 py-2.5 rounded-xl bg-portal-inner/80 border border-portal-success-border/70 min-w-0">
                <span className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted block">
                  Vinculada el
                </span>
                <span className="font-portal-mono text-xs text-portal-text mt-0.5 block">
                  {formatFechaVinculacion(linkStatus.vinculado_en)}
                </span>
              </div>
            </div>

            {relevoSuccessMsg && (
              <div
                role="status"
                className="p-3 rounded-xl bg-portal-inner border border-portal-success-border text-portal-success text-xs flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5" aria-hidden="true">
                  check_circle
                </span>
                <span>{relevoSuccessMsg}</span>
              </div>
            )}

            {relevoError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-portal-inner border border-amber-500/35 text-amber-200 text-xs flex items-start gap-2"
              >
                <span
                  className="material-symbols-outlined text-[16px] text-amber-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  info
                </span>
                <span className="break-words">{relevoError}</span>
              </div>
            )}

            {relevoExpired && !relevoCode && (
              <div
                role="status"
                className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2"
              >
                <span
                  className="material-symbols-outlined text-[16px] shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  timer_off
                </span>
                <span>El código de relevo expiró (00:00). Puedes generar uno nuevo si aún deseas cambiar de número.</span>
              </div>
            )}

            {relevoCode ? (
              /* Panel activo de Relevo de WhatsApp */
              <div className="p-4 rounded-xl bg-portal-inner border border-portal-accent/40 flex flex-col gap-3 fade-in">
                <div className="flex items-center justify-between gap-2 font-portal-mono text-[11px] text-portal-muted">
                  <span>CÓDIGO DE RELEVO</span>
                  <span
                    className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                      relevoSecondsLeft <= 60 ? 'text-portal-danger' : 'text-portal-accent'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      timer
                    </span>
                    {formatTimer(relevoSecondsLeft)}
                  </span>
                </div>

                <div className="bg-portal-bg border border-portal-inner-border rounded-lg px-3.5 py-2.5 text-center overflow-x-auto">
                  <code className="font-portal-mono text-base sm:text-lg font-bold text-portal-accent tracking-wider break-all">
                    {relevoCode.command}
                  </code>
                </div>

                <div className="w-full h-1.5 bg-portal-surface rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-1000 ease-linear ${
                      relevoSecondsLeft <= 60 ? 'bg-portal-danger' : 'bg-portal-accent'
                    }`}
                    style={{ width: `${relevoProgressPct}%` }}
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <a
                    href={`https://wa.me/${WHATSAPP_BOT_NUMBER}?text=${encodeURIComponent(relevoCode.command)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 bg-portal-success text-portal-on-accent hover:opacity-90 transition-opacity"
                  >
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                      chat
                    </span>
                    <span>Abrir en WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyRelevo}
                    className={`flex-1 min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 border transition-colors ${
                      copiedRelevo
                        ? 'bg-portal-success-bg text-portal-success border-portal-success-border'
                        : 'bg-portal-surface text-portal-accent border-portal-border hover:border-portal-accent'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {copiedRelevo ? 'check' : 'content_copy'}
                    </span>
                    <span>{copiedRelevo ? '¡Copiado!' : 'Copiar comando'}</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => verificarCambioNumero({ fromManual: true })}
                    disabled={isVerifyingRelevo}
                    className={`flex-1 min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 border border-portal-inner-border bg-portal-surface text-portal-text transition-colors ${
                      isVerifyingRelevo
                        ? 'opacity-60 cursor-wait'
                        : 'hover:border-portal-accent hover:text-portal-accent'
                    }`}
                  >
                    {isVerifyingRelevo ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-portal-border border-t-portal-accent rounded-full animate-spin" />
                        <span>Verificando...</span>
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          sync
                        </span>
                        <span>Verificar cambio</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCancelRelevo}
                    className="min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-medium border border-portal-inner-border bg-portal-bg text-portal-muted hover:text-portal-text transition-colors"
                  >
                    Cancelar
                  </button>
                </div>

                <p className="pt-2.5 border-t border-portal-inner-border text-[11px] text-portal-muted leading-relaxed flex items-start gap-2">
                  <span
                    className="material-symbols-outlined text-[14px] text-portal-accent shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    swap_horiz
                  </span>
                  <span>
                    Envía este código desde tu <strong className="text-portal-text">nuevo número</strong> por mensaje privado al bot. Tu número anterior quedará revocado automáticamente <strong className="text-portal-text">sin perder tu progreso</strong>.
                  </span>
                </p>

                {relevoFeedback && (
                  <p className="text-xs text-portal-text bg-portal-surface border border-portal-border rounded-lg px-3 py-2">
                    {relevoFeedback}
                  </p>
                )}

                <div className="flex items-center gap-2 text-[11px] text-portal-muted">
                  <span className="w-2 h-2 rounded-full bg-portal-accent animate-pulse shrink-0" />
                  <span>
                    {relevoPollingPaused
                      ? 'Verificación automática en pausa. Usa "Verificar cambio".'
                      : 'Detectando nuevo número automáticamente...'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-end pt-0.5">
                <button
                  type="button"
                  onClick={handleGenerarRelevo}
                  disabled={isGeneratingRelevo}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-portal-inner/80 border border-portal-success-border/80 text-portal-muted hover:text-portal-accent hover:border-portal-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
                    isGeneratingRelevo ? 'opacity-60 cursor-wait' : ''
                  }`}
                >
                  {isGeneratingRelevo ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-portal-border border-t-portal-accent rounded-full animate-spin" />
                      <span>Generando código...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        swap_horiz
                      </span>
                      <span>Cambiar número</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        ) : isOffline && !linkStatus ? (
          /* Estado 3: Servidor de Meowl apagado / pausa nocturna (vista única limpia) */
          <div className="p-4 rounded-xl bg-portal-inner border border-portal-inner-border text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-portal-surface border border-portal-border text-portal-muted flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                cloud_off
              </span>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-portal-text">
                Servidor en pausa nocturna o mantenimiento
              </h3>
              <p className="text-xs text-portal-muted mt-1 max-w-sm mx-auto leading-relaxed">
                No pudimos contactar a api.niklan.org por el momento. Puedes explorar los comandos y reintentar más tarde.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-portal-surface border border-portal-border hover:border-portal-accent hover:text-portal-accent text-portal-text text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                refresh
              </span>
              <span>Reintentar</span>
            </button>
          </div>
        ) : (
          /* Estado 4: No vinculado (código MWL-XXXX principal + Recuperar cuenta discreto) */
          <div className="flex flex-col gap-3.5 min-w-0">
            {/* Aviso único de offline o error de API si ocurrió durante una acción */}
            {(isOffline || apiError) && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-portal-inner border border-amber-500/35 text-amber-200 text-xs flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2 min-w-0">
                  <span
                    className="material-symbols-outlined text-[16px] text-amber-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    {isOffline ? 'cloud_off' : 'info'}
                  </span>
                  <span className="break-words">
                    {isOffline ? 'Servidor de Meowl fuera de línea por el momento.' : apiError}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="font-portal-mono text-[11px] uppercase text-portal-accent hover:underline shrink-0"
                >
                  Reintentar
                </button>
              </div>
            )}

            {codeExpired && !activeCode && (
              <div
                role="status"
                className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2"
              >
                <span
                  className="material-symbols-outlined text-[16px] shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  timer_off
                </span>
                <span>Tu código anterior expiró (00:00). Genera uno nuevo para continuar.</span>
              </div>
            )}

            {activeCode ? (
              <div className="flex flex-col gap-3 fade-in">
                <div className="p-4 rounded-xl bg-portal-inner border border-portal-accent/40">
                  <div className="flex items-center justify-between gap-2 font-portal-mono text-[11px] text-portal-muted mb-2.5">
                    <span>COMANDO DE VINCULACIÓN</span>
                    <span
                      className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                        secondsLeft <= 60 ? 'text-portal-danger' : 'text-portal-accent'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        timer
                      </span>
                      {formatTimer(secondsLeft)}
                    </span>
                  </div>

                  <div className="bg-portal-bg border border-portal-inner-border rounded-lg px-3.5 py-2.5 text-center mb-3 overflow-x-auto">
                    <code className="font-portal-mono text-base sm:text-lg font-bold text-portal-accent tracking-wider break-all">
                      {activeCode.command}
                    </code>
                  </div>

                  <div className="w-full h-1.5 bg-portal-surface rounded-full overflow-hidden mb-3.5">
                    <div
                      className={`h-full transition-all duration-1000 ease-linear ${
                        secondsLeft <= 60 ? 'bg-portal-danger' : 'bg-portal-accent'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <a
                      href={`https://wa.me/${WHATSAPP_BOT_NUMBER}?text=${encodeURIComponent(activeCode.command)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 bg-portal-success text-portal-on-accent hover:opacity-90 transition-opacity"
                    >
                      <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                        chat
                      </span>
                      <span>Abrir en WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={handleCopyCommand}
                      className={`flex-1 min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 border transition-colors ${
                        copiedCommand
                          ? 'bg-portal-success-bg text-portal-success border-portal-success-border'
                          : 'bg-portal-surface text-portal-accent border-portal-border hover:border-portal-accent'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        {copiedCommand ? 'check' : 'content_copy'}
                      </span>
                      <span>{copiedCommand ? '¡Copiado!' : 'Copiar comando'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => consultarEstado({ fromManualVerify: true })}
                    disabled={isVerifying}
                    className={`mt-2 w-full min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 border border-portal-inner-border bg-portal-surface text-portal-text transition-colors ${
                      isVerifying
                        ? 'opacity-60 cursor-wait'
                        : 'hover:border-portal-accent hover:text-portal-accent'
                    }`}
                  >
                    {isVerifying ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-portal-border border-t-portal-accent rounded-full animate-spin" />
                        <span>Verificando...</span>
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          sync
                        </span>
                        <span>Verificar vinculación</span>
                      </>
                    )}
                  </button>

                  <p className="mt-3 pt-2.5 border-t border-portal-inner-border text-[11px] text-portal-muted leading-relaxed flex items-start gap-2">
                    <span
                      className="material-symbols-outlined text-[14px] text-portal-accent shrink-0 mt-0.5"
                      aria-hidden="true"
                    >
                      lock
                    </span>
                    <span>
                      Envíalo por <strong className="text-portal-text">mensaje privado al bot</strong> (no en grupos) para validar tu número real.
                    </span>
                  </p>
                </div>

                {verifyFeedback && (
                  <p className="text-xs text-portal-text bg-portal-inner border border-portal-inner-border rounded-lg px-3 py-2">
                    {verifyFeedback}
                  </p>
                )}

                <div className="flex items-center gap-2 text-[11px] text-portal-muted">
                  <span className="w-2 h-2 rounded-full bg-portal-accent animate-pulse shrink-0" />
                  <span>
                    {pollingPaused
                      ? 'Verificación automática en pausa. Usa "Verificar vinculación".'
                      : 'Detectando confirmación automáticamente...'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <p className="text-xs sm:text-sm text-portal-muted leading-relaxed">
                  Vincula tu número de WhatsApp para conectar tu progreso de Meowl con tu cuenta Niklan.
                </p>

                <button
                  type="button"
                  onClick={handleGenerarCodigo}
                  disabled={isGenerating}
                  className={`w-full min-h-[44px] bg-portal-accent text-portal-on-accent rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-opacity ${
                    isGenerating ? 'opacity-60 cursor-wait' : 'hover:opacity-90'
                  }`}
                >
                  {isGenerating ? (
                    <>
                      <span className="w-4 h-4 border-2 border-portal-on-accent/30 border-t-portal-on-accent rounded-full animate-spin" />
                      <span>Generando código...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                        vpn_key
                      </span>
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
                  className="w-full min-h-[38px] bg-portal-inner border border-portal-inner-border hover:border-portal-accent text-portal-muted hover:text-portal-text rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    sync
                  </span>
                  <span>{isVerifying ? 'Verificando...' : 'Verificar vinculación'}</span>
                </button>

                {verifyFeedback && (
                  <p className="text-xs text-portal-muted text-center">{verifyFeedback}</p>
                )}
              </div>
            )}

            {/* Flujo discreto de Recuperación de Cuenta anterior / legacy */}
            <div className="pt-3 border-t border-portal-border flex flex-col gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setIsRecoveryOpen((prev) => !prev);
                  setRecoveryError('');
                }}
                aria-expanded={isRecoveryOpen}
                className="text-left text-xs text-portal-muted hover:text-portal-accent transition-colors inline-flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent rounded"
              >
                <span>
                  ¿Cambiaste de cuenta o ya tenías registro anterior?{' '}
                  <strong className="text-portal-accent font-medium underline underline-offset-2">
                    Recuperar cuenta
                  </strong>
                </span>
                <span className="material-symbols-outlined text-[17px] shrink-0" aria-hidden="true">
                  {isRecoveryOpen ? 'expand_less' : 'expand_more'}
                </span>
              </button>

              {isRecoveryOpen && (
                <form
                  onSubmit={handleRecoverySubmit}
                  className="bg-portal-inner border border-portal-inner-border rounded-xl p-4 flex flex-col gap-3 fade-in"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-portal-text">
                      Recuperar progreso anterior
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsRecoveryOpen(false);
                        setRecoveryError('');
                      }}
                      aria-label="Cerrar formulario de recuperación"
                      className="text-portal-muted hover:text-portal-text p-0.5 rounded"
                    >
                      <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                        close
                      </span>
                    </button>
                  </div>

                  {recoveryError && (
                    <div
                      role="alert"
                      className="p-2.5 rounded-lg bg-portal-danger/10 border border-portal-danger/35 text-portal-danger text-xs flex items-start gap-2"
                    >
                      <span
                        className="material-symbols-outlined text-[15px] shrink-0 mt-0.5"
                        aria-hidden="true"
                      >
                        error
                      </span>
                      <span className="break-words">{recoveryError}</span>
                    </div>
                  )}

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="recovery-identificador"
                      className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted"
                    >
                      Identificador
                    </label>
                    <input
                      id="recovery-identificador"
                      type="text"
                      required
                      autoComplete="username"
                      value={recoveryIdentificador}
                      onChange={(e) => setRecoveryIdentificador(e.target.value)}
                      placeholder="Correo anterior, número de WhatsApp o usuario"
                      className="w-full min-h-[40px] bg-portal-bg border border-portal-inner-border rounded-lg px-3 py-2 text-xs sm:text-sm text-portal-text placeholder:text-portal-muted focus:outline-none focus:border-portal-accent transition-colors"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="recovery-password"
                      className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted"
                    >
                      Contraseña
                    </label>
                    <div className="relative">
                      <input
                        id="recovery-password"
                        type={showRecoveryPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={recoveryPassword}
                        onChange={(e) => setRecoveryPassword(e.target.value)}
                        placeholder="Tu contraseña anterior o de respaldo"
                        className="w-full min-h-[40px] bg-portal-bg border border-portal-inner-border rounded-lg pl-3 pr-10 py-2 text-xs sm:text-sm text-portal-text placeholder:text-portal-muted focus:outline-none focus:border-portal-accent transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRecoveryPassword((prev) => !prev)}
                        aria-label={
                          showRecoveryPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                        }
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded text-portal-muted hover:text-portal-text flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          {showRecoveryPassword ? 'visibility_off' : 'visibility'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isRecovering}
                    className={`w-full min-h-[40px] px-4 py-2 rounded-lg bg-portal-accent text-portal-on-accent font-display text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-opacity ${
                      isRecovering ? 'opacity-60 cursor-wait' : 'hover:opacity-90'
                    }`}
                  >
                    {isRecovering ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-portal-on-accent/30 border-t-portal-on-accent rounded-full animate-spin" />
                        <span>Recuperando cuenta...</span>
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          history
                        </span>
                        <span>Recuperar cuenta</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default VincularWhatsAppCard;
