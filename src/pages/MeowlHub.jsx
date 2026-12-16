import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { MEOWL_CATEGORIES, MEOWL_COMMANDS } from '../data/meowlCommands';
import { useAuth } from '../context/authContext';
import {
  getVinculacionEstado,
  generarCodigoVinculacion,
  MeowlApiError,
} from '../services/meowlApi';

const HIGHLIGHTS = [
  {
    icon: 'menu_book',
    title: `${MEOWL_CATEGORIES.length} Categorías · ${MEOWL_COMMANDS.length} Comandos`,
    desc: 'Consulta sintaxis, alias y ejemplos listos para copiar desde cualquier celular o PC.',
  },
  {
    icon: 'link',
    title: 'Vinculación /vincular',
    desc: 'Conecta tu cuenta del bot con niklan.org mediante códigos temporales de 5 minutos.',
  },
  {
    icon: 'devices',
    title: 'Diseño Mobile-First',
    desc: 'Pensado para jugadores en WhatsApp y navegador sin desbordamientos ni menús rotos.',
  },
];

const POLL_INTERVAL_MS = 10_000;

const copyText = async (text) => {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback clásico abajo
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
 * Panel autenticado de vinculación Web ↔ WhatsApp.
 * Se monta con `key={user.id}` para reiniciar estado automáticamente al cerrar o cambiar de sesión.
 */
const VincularWhatsAppPanel = ({ accessToken, userEmail, onUnauthorized }) => {
  const [statusLoading, setStatusLoading] = useState(true);
  const [linkStatus, setLinkStatus] = useState(null); // { vinculado, email, vinculado_en }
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
    async (err, { silentNetwork = false } = {}) => {
      if (err instanceof MeowlApiError) {
        if (err.status === 401) {
          setApiError('Tu sesión expiró. Inicia sesión nuevamente para continuar.');
          setActiveCode(null);
          setSecondsLeft(0);
          setPollingPaused(true);
          await onUnauthorized();
          return;
        }
        if (err.status === 429) {
          setPollingPaused(true);
          setApiError(
            err.retryAfter
              ? `Demasiadas peticiones seguidas. Espera ${err.retryAfter} segundos e intenta de nuevo.`
              : err.message
          );
          return;
        }
        if (silentNetwork && err.code === 'NETWORK_ERROR') {
          return;
        }
        setApiError(err.message);
        return;
      }

      if (!silentNetwork) {
        setApiError('Ocurrió un error inesperado al consultar api.niklan.org.');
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
        setApiError('');

        if (vinculado) {
          setActiveCode(null);
          setSecondsLeft(0);
          setCodeExpired(false);
          setVerifyFeedback('');
        } else if (fromManualVerify) {
          setVerifyFeedback(
            'Aún no detectamos tu vinculación. Envía el comando en el chat de Meowl y vuelve a verificar en unos segundos.'
          );
        }

        return nextStatus;
      } catch (err) {
        await handleApiError(err, { silentNetwork: silent });
        return null;
      } finally {
        if (!silent) setStatusLoading(false);
        if (fromManualVerify) setIsVerifying(false);
      }
    },
    [accessToken, userEmail, handleApiError]
  );

  // Consulta inicial automática al detectar sesión activa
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

  // Temporizador regresivo exacto basado en expiresAtMs (5:00 -> 0:00)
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

  // Polling ligero cada 10s mientras el código esté vigente (<= 6 req/min, límite 30/min)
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
        setApiError('La respuesta del servidor no incluyó un código válido. Intenta de nuevo.');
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

      const comandoListo = `/vincular ${data.codigo}`;
      setActiveCode({
        codigo: data.codigo,
        command: comandoListo,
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

  const progressPct =
    activeCode && activeCode.totalSeconds > 0
      ? Math.min(100, Math.max(0, (secondsLeft / activeCode.totalSeconds) * 100))
      : 0;

  return (
    <div className="bg-surface-container-low border border-white/10 rounded-2xl p-5 sm:p-6 md:p-8 flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10 mb-6">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary-fixed">vpn_key</span>
            <h3 className="text-lg font-bold text-white">Vinculación con WhatsApp</h3>
          </div>
          <span
            className={`text-[10px] font-mono uppercase px-2.5 py-1 rounded border ${
              linkStatus?.vinculado
                ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30'
                : 'text-cyan-300 bg-cyan-500/10 border-cyan-500/30'
            }`}
          >
            {linkStatus?.vinculado ? 'Vinculada' : 'Listo para vincular'}
          </span>
        </div>

        {/* Error de API */}
        {apiError && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-error/10 border border-error/40 text-error text-xs sm:text-sm flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="material-symbols-outlined text-base shrink-0 mt-0.5">wifi_off</span>
              <span className="break-words">{apiError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setPollingPaused(false);
                consultarEstado();
              }}
              className="text-[11px] font-label-caps uppercase underline shrink-0 hover:text-white"
            >
              Reintentar
            </button>
          </div>
        )}

        {statusLoading && !linkStatus ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3 text-zinc-400">
            <div className="w-8 h-8 border-2 border-white/10 border-t-primary-fixed rounded-full animate-spin"></div>
            <span className="text-xs font-mono">Consultando estado en api.niklan.org...</span>
          </div>
        ) : linkStatus?.vinculado ? (
          /* --- ESTADO CONFIRMADO: VINCULADA --- */
          <div className="space-y-5 fade-in">
            <div className="p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 flex items-start gap-3.5">
              <span className="material-symbols-outlined text-emerald-400 text-3xl shrink-0">
                verified
              </span>
              <div className="min-w-0">
                <h4 className="text-emerald-300 font-bold text-base">
                  Cuenta vinculada con WhatsApp
                </h4>
                <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                  Tu cuenta de Niklan ya está sincronizada con Meowl Bot. Ya no necesitas generar códigos adicionales.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-white/5 min-w-0">
                <span className="text-[10px] font-label-caps uppercase text-zinc-500 block">
                  Correo vinculado
                </span>
                <span className="text-xs font-mono text-white break-all mt-1 block">
                  {linkStatus.email || userEmail}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-white/5 min-w-0">
                <span className="text-[10px] font-label-caps uppercase text-zinc-500 block">
                  Fecha de vinculación
                </span>
                <span className="text-xs font-mono text-white mt-1 block">
                  {formatFechaVinculacion(linkStatus.vinculado_en)}
                </span>
              </div>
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
            </div>

            <Link
              to="/help"
              className="w-full min-h-[46px] bg-primary-fixed/10 border border-primary-fixed/35 text-primary-fixed hover:bg-primary-fixed hover:text-black rounded-lg font-label-caps uppercase text-xs font-bold inline-flex items-center justify-center gap-2 transition-all"
            >
              <span className="material-symbols-outlined text-base">terminal</span>
              <span>Explorar los {MEOWL_COMMANDS.length} comandos en /help</span>
            </Link>
          </div>
        ) : (
          /* --- ESTADO NO VINCULADO --- */
          <div className="space-y-5">
            <div className="p-4 rounded-xl bg-surface-container-lowest border border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0"></span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">
                    Estado: Pendiente de vinculación
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Genera tu código temporal y envíalo en WhatsApp a Meowl.
                  </div>
                </div>
              </div>
              <span className="material-symbols-outlined text-amber-400 shrink-0">link_off</span>
            </div>

            {codeExpired && !activeCode && (
              <div
                role="status"
                className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-amber-300 text-xs sm:text-sm flex items-start gap-2.5"
              >
                <span className="material-symbols-outlined text-base shrink-0 mt-0.5">
                  timer_off
                </span>
                <span>
                  Tu código anterior expiró (00:00). Genera un código nuevo para completar la vinculación.
                </span>
              </div>
            )}

            {activeCode ? (
              <div className="space-y-4 fade-in">
                <div className="p-4 sm:p-5 rounded-xl bg-black/60 border border-primary-fixed/40 shadow-[0_0_25px_rgba(0,240,255,0.08)]">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-zinc-400 mb-3">
                    <span>ENVÍA ESTE COMANDO EN WHATSAPP</span>
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        secondsLeft <= 60 ? 'text-error' : 'text-tertiary-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-sm">timer</span>
                      {formatTimer(secondsLeft)}
                    </span>
                  </div>

                  <div className="bg-surface-container-lowest border border-white/10 rounded-lg px-4 py-3.5 text-center mb-3 overflow-x-auto">
                    <code className="font-mono text-lg sm:text-2xl font-black text-primary-fixed tracking-wider break-all">
                      {activeCode.command}
                    </code>
                  </div>

                  {/* Barra de progreso de expiración */}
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
                      href={`https://wa.me/524661257031?text=${encodeURIComponent('/vincular ' + activeCode.codigo)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-h-[46px] px-4 py-2.5 rounded-lg font-label-caps uppercase text-xs font-bold inline-flex items-center justify-center gap-2 border border-emerald-400 bg-emerald-500 text-black hover:bg-emerald-400 hover:shadow-[0_0_16px_rgba(16,185,129,0.4)] transition-all"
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
                          : 'bg-primary-fixed/15 text-primary-fixed border-primary-fixed/50 hover:bg-primary-fixed hover:text-black'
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
                    className={`mt-2.5 w-full min-h-[44px] px-4 py-2.5 rounded-lg font-label-caps uppercase text-xs font-bold inline-flex items-center justify-center gap-2 border border-white/15 bg-white/5 text-white transition-all ${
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
                      Envía el comando por <strong className="text-zinc-200">mensaje privado al bot</strong> (no en grupos) para validar tu número real de WhatsApp.
                    </span>
                  </p>
                </div>

                {verifyFeedback && (
                  <p className="text-xs text-zinc-300 bg-white/5 border border-white/10 rounded-lg px-3.5 py-2.5">
                    {verifyFeedback}
                  </p>
                )}

                <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-500">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0"></span>
                  <span>
                    {pollingPaused
                      ? 'Verificación automática en pausa. Usa "Verificar vinculación".'
                      : 'Comprobando automáticamente cada 10 segundos...'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={handleGenerarCodigo}
                  disabled={isGenerating}
                  className={`w-full min-h-[48px] bg-primary-fixed text-black rounded-lg font-label-caps uppercase text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                    isGenerating
                      ? 'opacity-60 cursor-wait'
                      : 'hover:bg-white hover:shadow-[0_0_20px_rgba(0,240,255,0.35)]'
                  }`}
                >
                  {isGenerating ? (
                    <>
                      <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin"></span>
                      <span>Generando código...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-base">autorenew</span>
                      <span>
                        {codeExpired
                          ? 'Generar nuevo código de vinculación'
                          : 'Generar código de vinculación'}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => consultarEstado({ fromManualVerify: true })}
                  disabled={isVerifying}
                  className="w-full min-h-[42px] bg-white/5 border border-white/10 hover:border-white/25 text-zinc-300 hover:text-white rounded-lg font-label-caps uppercase text-xs inline-flex items-center justify-center gap-2 transition-colors"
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

      <p className="text-[11px] text-zinc-500 font-mono mt-6 pt-4 border-t border-white/5">
        Validación JWT en API Flask (api.niklan.org). Códigos de un solo uso (5 min).
      </p>
    </div>
  );
};

const MeowlHub = () => {
  const {
    session,
    user,
    loading: authLoading,
    isConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signOut,
  } = useAuth();

  // --- Estados del formulario de autenticación ---
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (authSubmitting) return;

    setAuthError('');
    setAuthInfo('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setAuthError('Ingresa tu correo electrónico.');
      return;
    }
    if (password.length < 6) {
      setAuthError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setAuthSubmitting(true);
    try {
      if (authMode === 'login') {
        const res = await signInWithEmail(cleanEmail, password);
        if (!res.ok) {
          setAuthError(res.error);
        } else {
          setPassword('');
        }
      } else {
        const res = await signUpWithEmail(cleanEmail, password);
        if (!res.ok) {
          setAuthError(res.error);
        } else {
          setPassword('');
          if (res.requiresConfirmation) {
            setAuthInfo(res.message);
            setAuthMode('login');
          }
        }
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (googleSubmitting) return;
    setAuthError('');
    setAuthInfo('');
    setGoogleSubmitting(true);

    const res = await signInWithGoogle();
    if (!res.ok) {
      setAuthError(res.error);
      setGoogleSubmitting(false);
    }
  };

  const handleUnauthorized = useCallback(async () => {
    setAuthError('Tu sesión expiró. Inicia sesión nuevamente para continuar.');
    await signOut();
  }, [signOut]);

  const userDisplayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'Jugador';
  const authProvider = user?.app_metadata?.provider === 'google' ? 'Google' : 'Correo y contraseña';

  return (
    <div className="min-h-screen bg-surface-dim pt-28 md:pt-32 px-4 md:px-8 pb-20 bg-grid overflow-x-hidden">
      <div className="max-w-[1280px] mx-auto">
        {/* Breadcrumb */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/juegos"
            className="text-primary-fixed hover:text-white inline-flex items-center gap-2 text-sm font-label-caps uppercase tracking-wider transition-colors"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span> Volver a Juegos
          </Link>

          <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            MEOWL LABS // HUB OFICIAL
          </div>
        </div>

        {/* Hero / Presentación de Meowl */}
        <section className="bg-surface-container-low border border-white/10 rounded-2xl p-6 sm:p-8 md:p-10 mb-10 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary-fixed via-cyan-400/50 to-transparent"></div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="bg-primary-fixed/15 text-primary-fixed border border-primary-fixed/30 text-[11px] font-label-caps uppercase px-3 py-1 rounded-full">
                  Ecosistema Meowl & IA
                </span>
                <span className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-mono px-3 py-1 rounded-full">
                  Vinculación Activa
                </span>
              </div>

              <h1 className="font-h1 text-h1 text-white tracking-tight">Meowl Labs</h1>
              <p className="text-on-surface-variant text-sm sm:text-base md:text-lg leading-relaxed mt-4 max-w-2xl">
                Centro oficial de Meowl: un ecosistema interactivo con economía, tienda, naciones, casino, PvP, gobierno y utilidades multimedia. Consulta todos los comandos en segundos y vincula tu cuenta de Niklan con WhatsApp.
              </p>

              {/* CTA Principal hacia /help */}
              <div className="mt-7 flex flex-col sm:flex-row gap-3">
                <Link
                  to="/help"
                  className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-primary-fixed text-black font-label-caps uppercase text-xs font-bold px-6 py-3.5 rounded-lg hover:bg-white hover:shadow-[0_0_20px_rgba(0,240,255,0.35)] transition-all"
                >
                  <span className="material-symbols-outlined text-lg">terminal</span>
                  <span>Explorar Guía de Comandos (/help)</span>
                </Link>

                <a
                  href="#cuenta-meowl"
                  className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white/5 border border-white/15 text-zinc-200 hover:border-primary-fixed hover:text-primary-fixed font-label-caps uppercase text-xs px-6 py-3.5 rounded-lg transition-all"
                >
                  <span className="material-symbols-outlined text-lg">key</span>
                  <span>{user ? 'Gestionar /vincular' : 'Iniciar Sesión / Vincular'}</span>
                </a>
              </div>
            </div>

            {/* Panel visual compacto */}
            <div className="lg:col-span-4">
              <div className="bg-surface-container-lowest border border-zinc-800 rounded-xl p-4 font-mono text-xs space-y-2.5">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <span className="text-zinc-500 text-[10px]">meowl@niklan:~</span>
                  <span className="text-emerald-400 text-[10px]">● ONLINE</span>
                </div>
                <p className="text-primary-fixed break-words">&gt; /help</p>
                <p className="text-zinc-400 break-words">
                  [Meowl] {MEOWL_COMMANDS.length} comandos en {MEOWL_CATEGORIES.length} categorías listos en niklan.org/help
                </p>
                <p className="text-tertiary-container break-words">&gt; /vincular MWL-XXXX</p>
                <p className="text-emerald-400/90 break-words">
                  [API] Conectado con Supabase Auth + api.niklan.org
                </p>
              </div>
            </div>
          </div>

          {/* 3 tarjetas resumen */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-8 border-t border-white/10">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                className="bg-surface-container-lowest/70 border border-white/5 rounded-xl p-4 flex items-start gap-3"
              >
                <span className="material-symbols-outlined text-primary-fixed text-xl shrink-0 mt-0.5">
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <h2 className="text-white font-bold text-sm">{item.title}</h2>
                  <p className="text-zinc-400 text-xs leading-relaxed mt-1">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECCIÓN CUENTA Y VINCULACIÓN REAL */}
        <section id="cuenta-meowl" className="scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 bg-primary-fixed/10 text-primary-fixed border border-primary-fixed/30 text-[11px] font-label-caps uppercase px-3 py-1 rounded-full mb-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-fixed animate-pulse"></span>
                Portal de Cuenta Niklan
              </div>
              <h2 className="font-h2 text-h2 text-white">Cuenta Niklan & Código /vincular</h2>
              <p className="text-zinc-400 text-sm mt-1">
                Inicia sesión con tu correo o Google y vincula tu perfil web con tu cuenta de Meowl en WhatsApp.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
            {/* PANEL A: AUTENTICACIÓN SUPABASE */}
            <div className="bg-surface-container-low border border-white/10 rounded-2xl p-5 sm:p-6 md:p-8 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10 mb-6">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary-fixed">
                      account_circle
                    </span>
                    <h3 className="text-lg font-bold text-white">
                      {user ? 'Sesión Activa' : 'Acceso a tu Cuenta'}
                    </h3>
                  </div>
                  <span
                    className={`text-[10px] font-mono uppercase px-2.5 py-1 rounded border ${
                      user
                        ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30'
                        : 'text-zinc-400 bg-white/5 border-white/10'
                    }`}
                  >
                    {user ? 'Autenticado' : 'Supabase Auth'}
                  </span>
                </div>

                {authLoading ? (
                  <div className="py-12 flex flex-col items-center justify-center gap-3 text-zinc-400">
                    <div className="w-8 h-8 border-2 border-white/10 border-t-primary-fixed rounded-full animate-spin"></div>
                    <span className="text-xs font-mono">Verificando sesión...</span>
                  </div>
                ) : !isConfigured ? (
                  <div className="p-4 rounded-xl bg-error/10 border border-error/30 text-sm text-error">
                    Faltan las variables de entorno de Supabase (VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY).
                  </div>
                ) : user ? (
                  <div className="space-y-5">
                    <div className="p-4 rounded-xl bg-surface-container-lowest border border-white/10 flex items-center gap-4">
                      {user.user_metadata?.avatar_url ? (
                        <img
                          src={user.user_metadata.avatar_url}
                          alt="Avatar de usuario"
                          className="w-12 h-12 rounded-full border border-primary-fixed/60 shrink-0 object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-primary-fixed/15 border border-primary-fixed/30 flex items-center justify-center text-primary-fixed shrink-0">
                          <span className="material-symbols-outlined text-2xl">person</span>
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-white font-bold text-base truncate">
                          {userDisplayName}
                        </div>
                        <div className="text-xs font-mono text-zinc-400 break-all">
                          {user.email}
                        </div>
                        <span className="inline-block mt-1.5 text-[10px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded">
                          Acceso vía {authProvider}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Tu sesión se mantiene activa en todo el ecosistema de{' '}
                      <strong className="text-zinc-200">niklan.org</strong>. Puedes generar o verificar tu vinculación con WhatsApp en el panel contiguo.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-3 pt-2">
                      <Link
                        to="/profile"
                        className="flex-1 min-h-[44px] bg-white/5 border border-white/10 hover:border-primary-fixed hover:text-primary-fixed text-zinc-200 rounded-lg font-label-caps uppercase text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <span className="material-symbols-outlined text-base">memory</span>
                        <span>Mi Perfil</span>
                      </Link>
                      <button
                        type="button"
                        onClick={signOut}
                        className="flex-1 min-h-[44px] bg-error/10 border border-error/40 text-error hover:bg-error hover:text-black rounded-lg font-label-caps uppercase text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <span className="material-symbols-outlined text-base">logout</span>
                        <span>Cerrar sesión</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="grid grid-cols-2 gap-2 p-1 bg-surface-container-lowest rounded-lg border border-white/10 mb-6">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('login');
                          setAuthError('');
                          setAuthInfo('');
                        }}
                        className={`min-h-[42px] rounded-md text-xs font-label-caps uppercase transition-all ${
                          authMode === 'login'
                            ? 'bg-primary-fixed text-black font-bold shadow-[0_0_12px_rgba(125,244,255,0.3)]'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        Iniciar Sesión
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('register');
                          setAuthError('');
                          setAuthInfo('');
                        }}
                        className={`min-h-[42px] rounded-md text-xs font-label-caps uppercase transition-all ${
                          authMode === 'register'
                            ? 'bg-primary-fixed text-black font-bold shadow-[0_0_12px_rgba(125,244,255,0.3)]'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        Crear Cuenta
                      </button>
                    </div>

                    {authError && (
                      <div
                        role="alert"
                        className="mb-4 p-3.5 rounded-lg bg-error/10 border border-error/40 text-error text-xs sm:text-sm flex items-start gap-2.5"
                      >
                        <span className="material-symbols-outlined text-base shrink-0 mt-0.5">
                          error
                        </span>
                        <span>{authError}</span>
                      </div>
                    )}

                    {authInfo && (
                      <div
                        role="status"
                        className="mb-4 p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm flex items-start gap-2.5"
                      >
                        <span className="material-symbols-outlined text-base shrink-0 mt-0.5">
                          mark_email_read
                        </span>
                        <span>{authInfo}</span>
                      </div>
                    )}

                    <form onSubmit={handleAuthSubmit} className="space-y-4">
                      <div>
                        <label
                          htmlFor="meowl-email"
                          className="block text-xs font-label-caps uppercase text-zinc-400 mb-1.5"
                        >
                          Correo electrónico
                        </label>
                        <input
                          id="meowl-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="tu-correo@ejemplo.com"
                          className="w-full min-h-[44px] bg-surface-container-lowest border border-white/15 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-primary-fixed transition-colors"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="meowl-password"
                          className="block text-xs font-label-caps uppercase text-zinc-400 mb-1.5"
                        >
                          Contraseña
                        </label>
                        <div className="relative">
                          <input
                            id="meowl-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete={
                              authMode === 'login' ? 'current-password' : 'new-password'
                            }
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Mínimo 6 caracteres"
                            className="w-full min-h-[44px] bg-surface-container-lowest border border-white/15 rounded-lg pl-4 pr-11 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-primary-fixed transition-colors"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1"
                          >
                            <span className="material-symbols-outlined text-lg">
                              {showPassword ? 'visibility_off' : 'visibility'}
                            </span>
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={authSubmitting || googleSubmitting}
                        className={`w-full min-h-[46px] bg-primary-fixed text-black rounded-lg font-label-caps uppercase text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                          authSubmitting || googleSubmitting
                            ? 'opacity-60 cursor-wait'
                            : 'hover:bg-white hover:shadow-[0_0_16px_rgba(0,240,255,0.35)]'
                        }`}
                      >
                        {authSubmitting ? (
                          <>
                            <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin"></span>
                            <span>
                              {authMode === 'login' ? 'Iniciando sesión...' : 'Creando cuenta...'}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="material-symbols-outlined text-base">
                              {authMode === 'login' ? 'login' : 'person_add'}
                            </span>
                            <span>{authMode === 'login' ? 'Iniciar Sesión' : 'Crear Cuenta'}</span>
                          </>
                        )}
                      </button>
                    </form>

                    <div className="relative flex items-center py-4">
                      <div className="flex-grow border-t border-white/10"></div>
                      <span className="mx-3 text-[11px] text-zinc-500 uppercase font-mono">o</span>
                      <div className="flex-grow border-t border-white/10"></div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleLogin}
                      disabled={authSubmitting || googleSubmitting}
                      className={`w-full min-h-[46px] bg-white/5 border border-white/15 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2.5 transition-all ${
                        googleSubmitting
                          ? 'opacity-60 cursor-wait'
                          : 'hover:bg-white/10 hover:border-white/30'
                      }`}
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#EA4335"
                          d="M12 10.2v3.9h5.5c-.2 1.2-1.4 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3 14.7 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-1.7H12z"
                        />
                      </svg>
                      <span>
                        {googleSubmitting ? 'Redirigiendo a Google...' : 'Continuar con Google'}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              <p className="text-[11px] text-zinc-500 font-mono mt-6 pt-4 border-t border-white/5">
                Auth unificado vía Supabase (Correo/Contraseña + Google OAuth).
              </p>
            </div>

            {/* PANEL B: VINCULACIÓN WEB ↔ WHATSAPP */}
            {user && session?.access_token ? (
              <VincularWhatsAppPanel
                key={user.id}
                accessToken={session.access_token}
                userEmail={user.email || ''}
                onUnauthorized={handleUnauthorized}
              />
            ) : (
              <div className="bg-surface-container-low border border-white/10 rounded-2xl p-5 sm:p-6 md:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10 mb-6">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary-fixed">vpn_key</span>
                      <h3 className="text-lg font-bold text-white">Vinculación con WhatsApp</h3>
                    </div>
                    <span className="text-[10px] font-mono uppercase text-zinc-400 bg-white/5 border border-white/10 px-2.5 py-1 rounded">
                      Requiere sesión
                    </span>
                  </div>

                  <div className="space-y-5">
                    <div className="p-4 rounded-xl bg-surface-container-lowest border border-white/5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-zinc-600 shrink-0"></span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-zinc-200">
                            Inicia sesión para continuar
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            Consultaremos automáticamente si tu cuenta ya está vinculada.
                          </div>
                        </div>
                      </div>
                      <span className="material-symbols-outlined text-zinc-600 shrink-0">lock</span>
                    </div>

                    <ol className="space-y-3 text-xs sm:text-sm text-zinc-400">
                      <li className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-primary-fixed/15 text-primary-fixed font-mono text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                          1
                        </span>
                        <span>Inicia sesión o crea tu cuenta con correo o Google.</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-primary-fixed/15 text-primary-fixed font-mono text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                          2
                        </span>
                        <span>Genera un código temporal de un solo uso válido por 5 minutos.</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-primary-fixed/15 text-primary-fixed font-mono text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                          3
                        </span>
                        <span>
                          Copia y envía <code className="text-primary-fixed">/vincular MWL-XXXX</code> en el chat de Meowl para confirmar tu vínculo.
                        </span>
                      </li>
                    </ol>
                  </div>
                </div>

                <p className="text-[11px] text-zinc-500 font-mono mt-6 pt-4 border-t border-white/5">
                  Validación JWT en API Flask (api.niklan.org). Códigos de un solo uso (5 min).
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default MeowlHub;
