import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import { getMeowlPerfil, MeowlApiError } from '../services/meowlApi';
import VincularWhatsAppCard from '../components/VincularWhatsAppCard';
import MeowlPerfilDashboard from '../components/MeowlPerfilDashboard';
import SeguridadCuentaCard from '../components/SeguridadCuentaCard';
import { usePageMeta } from '../hooks/usePageMeta';

const Perfil = () => {
  usePageMeta({
    title: 'Mi Perfil · Portal Meowl — Niklan (niklan.org)',
    description:
      'Gestiona tu cuenta Niklan ID, vinculación de WhatsApp, seguridad y progreso en vivo dentro de Meowl RPG.',
    canonicalPath: '/perfil',
  });

  const navigate = useNavigate();
  const { session, user, loading: authLoading, signOut } = useAuth();
  const accessToken = session?.access_token ?? null;

  const [reloadTick, setReloadTick] = useState(0);
  const [waLinkOverride, setWaLinkOverride] = useState({ token: null, vinculado: false });
  const [recoveryBanner, setRecoveryBanner] = useState({
    token: null,
    requiresNewPassword: false,
    notice: '',
  });
  const [perfilState, setPerfilState] = useState({
    token: null,
    tick: -1,
    data: null,
    isOffline: false,
    error: '',
  });

  const handleUnauthorized = useCallback(async () => {
    await signOut();
    navigate('/login', { replace: true });
  }, [signOut, navigate]);

  const handleRefreshPerfil = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  const handleWaStatusChange = useCallback(
    (vinculado) => {
      setWaLinkOverride({ token: accessToken, vinculado: Boolean(vinculado) });
    },
    [accessToken]
  );

  const handleLinked = useCallback(
    (info) => {
      setWaLinkOverride({ token: accessToken, vinculado: true });
      if (info?.requiereNuevaPassword || info?.mensaje) {
        setRecoveryBanner({
          token: accessToken,
          requiresNewPassword: Boolean(info?.requiereNuevaPassword),
          notice: info?.mensaje || '',
        });
      }
      setReloadTick((prev) => prev + 1);
    },
    [accessToken]
  );

  const handlePasswordSaved = useCallback(() => {
    setRecoveryBanner({ token: accessToken, requiresNewPassword: false, notice: '' });
    setReloadTick((prev) => prev + 1);
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;

    const loadMeowlPerfil = async () => {
      try {
        const data = await getMeowlPerfil(accessToken);
        if (!cancelled) {
          setPerfilState({
            token: accessToken,
            tick: reloadTick,
            data,
            isOffline: false,
            error: '',
          });
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof MeowlApiError) {
          if (err.status === 401) {
            await handleUnauthorized();
            return;
          }
          if (err.code === 'SERVER_OFFLINE') {
            setPerfilState({
              token: accessToken,
              tick: reloadTick,
              data: null,
              isOffline: true,
              error: '',
            });
            return;
          }
          setPerfilState({
            token: accessToken,
            tick: reloadTick,
            data: null,
            isOffline: false,
            error: err.message,
          });
          return;
        }

        setPerfilState({
          token: accessToken,
          tick: reloadTick,
          data: null,
          isOffline: true,
          error: '',
        });
      }
    };

    loadMeowlPerfil();
    return () => {
      cancelled = true;
    };
  }, [accessToken, reloadTick, handleUnauthorized]);

  const userDisplayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'Jugador';
  const authProvider = user?.app_metadata?.provider === 'google' ? 'GOOGLE' : 'CORREO';

  const isPerfilLoading =
    Boolean(accessToken) && (perfilState.token !== accessToken || perfilState.tick !== reloadTick);
  const effectivePerfilData = perfilState.token === accessToken ? perfilState.data : null;
  const effectivePerfilOffline = perfilState.token === accessToken ? perfilState.isOffline : false;
  const effectivePerfilError = perfilState.token === accessToken ? perfilState.error : '';

  const cuentaInfo =
    effectivePerfilData?.cuenta || effectivePerfilData?.perfil?.cuenta || null;
  const effectiveWaLinked =
    waLinkOverride.token === accessToken ? waLinkOverride.vinculado : false;
  const isVinculado = Boolean(effectivePerfilData?.vinculado || effectiveWaLinked);
  const effectiveRequiresNewPassword =
    recoveryBanner.token === accessToken ? recoveryBanner.requiresNewPassword : false;
  const effectiveRecoveryNotice =
    recoveryBanner.token === accessToken ? recoveryBanner.notice : '';
  const tienePasswordRecuperacion = Boolean(
    cuentaInfo?.tiene_password_recuperacion ??
      effectivePerfilData?.tiene_password_recuperacion
  );
  const recoveryUpdatedAt =
    cuentaInfo?.recovery_updated_at ?? effectivePerfilData?.recovery_updated_at ?? null;

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
      {authLoading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-portal-muted">
          <div className="w-8 h-8 border-2 border-portal-border border-t-portal-accent rounded-full animate-spin" />
          <span className="text-xs">Cargando tu perfil...</span>
        </div>
      ) : !user ? (
        /* Invitación limpia si no hay sesión activa */
        <div className="max-w-md mx-auto my-8 bg-portal-surface border border-portal-border rounded-2xl p-6 sm:p-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-portal-inner border border-portal-inner-border text-portal-accent flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-[30px]" aria-hidden="true">
              person
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold text-portal-text">Tu cuenta Niklan</h1>
          <p className="text-sm text-portal-muted mt-2 leading-relaxed">
            Inicia sesión para vincular tu WhatsApp con Meowl, consultar tu progreso y acceder a tus espacios de Niklan.
          </p>
          <div className="mt-6">
            <Link
              to="/login"
              className="w-full min-h-[46px] bg-portal-accent text-portal-on-accent rounded-lg font-display text-sm font-bold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                login
              </span>
              <span>Iniciar sesión</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6 min-w-0">
          {/* Cabecera limpia */}
          <header className="flex flex-col gap-1 min-w-0">
            <h1 className="font-display text-[28px] lg:text-[32px] font-bold leading-tight tracking-tight text-portal-text">
              Mi Perfil
            </h1>
            <p className="text-xs sm:text-sm text-portal-muted">Cuenta unificada de Niklan</p>
          </header>

          {/* Aviso de recuperación exitosa si aplica */}
          {effectiveRecoveryNotice && (
            <div
              role="status"
              className="p-3.5 rounded-2xl bg-portal-success-bg border border-portal-success-border text-portal-success text-xs sm:text-sm flex items-start justify-between gap-3 fade-in"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                  verified
                </span>
                <span className="leading-relaxed">
                  {effectiveRecoveryNotice}
                  {effectiveRequiresNewPassword
                    ? ' Te recomendamos configurar ahora tu nueva contraseña de respaldo de 8+ caracteres en la tarjeta de Seguridad de Cuenta.'
                    : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setRecoveryBanner((prev) => ({ ...prev, notice: '' }))
                }
                aria-label="Cerrar aviso"
                className="text-portal-success/80 hover:text-portal-success p-0.5 rounded shrink-0"
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          )}

          {/* Fila superior: Tarjeta de Identidad (SIN Cerrar Sesión) + Tarjeta WhatsApp · Meowl */}
          <section
            aria-label="Identidad y vínculo de WhatsApp"
            className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 items-stretch h-auto min-w-0"
          >
            {/* Columna izquierda: Identidad */}
            <article className="bg-portal-surface border border-portal-border rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex items-center gap-4">
              {user.user_metadata?.avatar_url ? (
                <img
                  src={user.user_metadata.avatar_url}
                  alt={userDisplayName}
                  className="w-14 h-14 rounded-full border border-portal-border object-cover shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-portal-inner border border-portal-inner-border flex items-center justify-center text-portal-accent shrink-0">
                  <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                    person
                  </span>
                </div>
              )}

              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-portal-text truncate">
                    {userDisplayName}
                  </h2>
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-portal-inner border border-portal-inner-border font-portal-mono text-[11px] text-portal-accent uppercase tracking-wider shrink-0">
                    {authProvider}
                  </span>
                </div>
                <p className="font-portal-mono text-xs sm:text-[13px] text-portal-muted break-all">
                  {user.email}
                </p>
              </div>
            </article>

            {/* Columna derecha: Vinculación WhatsApp · Meowl (con Relevo y Recuperación) */}
            {accessToken && (
              <VincularWhatsAppCard
                key={user.id}
                accessToken={accessToken}
                userEmail={user.email || ''}
                onUnauthorized={handleUnauthorized}
                onLinked={handleLinked}
                onStatusChange={handleWaStatusChange}
              />
            )}
          </section>

          {/* Tarjeta Seguridad de Cuenta (visible cuando el usuario está vinculado) */}
          {isVinculado && accessToken && (
            <SeguridadCuentaCard
              key={`sec-${user.id}`}
              accessToken={accessToken}
              tienePasswordRecuperacion={tienePasswordRecuperacion}
              recoveryUpdatedAt={recoveryUpdatedAt}
              requiresNewPassword={effectiveRequiresNewPassword}
              onUnauthorized={handleUnauthorized}
              onPasswordSaved={handlePasswordSaved}
            />
          )}

          {/* Sección hidratada: Tu progreso en Meowl (píldoras, 4 KPIs y 4 mini-pestañas) */}
          <MeowlPerfilDashboard
            perfilRaw={effectivePerfilData}
            loading={isPerfilLoading}
            isOffline={effectivePerfilOffline}
            errorMsg={effectivePerfilError}
            onRetry={handleRefreshPerfil}
          />

          {/* Sección: Espacios en Niklan (solo rutas reales o tarjetas informativas Próximamente) */}
          <section aria-labelledby="spaces-heading" className="flex flex-col gap-3.5 h-auto min-w-0">
            <h2 id="spaces-heading" className="font-display text-base font-bold text-portal-text">
              Espacios en Niklan
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 items-stretch h-auto min-w-0">
              {/* Ruta real activa: /profile */}
              <Link
                to="/profile"
                className="bg-portal-surface border border-portal-border hover:border-portal-accent rounded-2xl p-4 sm:p-5 h-auto min-w-0 flex items-center justify-between gap-3 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-portal-inner border border-portal-inner-border text-portal-accent flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      palette
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-bold text-portal-text group-hover:text-portal-accent transition-colors truncate">
                      Niklan Arts · Adquisiciones
                    </h3>
                    <p className="text-xs text-portal-muted truncate mt-0.5">
                      Descargas y activos vinculados a tu cuenta
                    </p>
                  </div>
                </div>
                <span
                  className="material-symbols-outlined text-portal-muted group-hover:text-portal-accent group-hover:translate-x-0.5 transition-all shrink-0"
                  aria-hidden="true"
                >
                  chevron_right
                </span>
              </Link>

              {/* Ruta real activa: /catalogos */}
              <Link
                to="/catalogos"
                className="bg-portal-surface border border-portal-border hover:border-portal-accent rounded-2xl p-4 sm:p-5 h-auto min-w-0 flex items-center justify-between gap-3 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-portal-inner border border-portal-inner-border text-portal-accent flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      public
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-bold text-portal-text group-hover:text-portal-accent transition-colors truncate">
                      Catálogos del Mundo
                    </h3>
                    <p className="text-xs text-portal-muted truncate mt-0.5">
                      Naciones, tiendas, automotriz, propiedades y subastas
                    </p>
                  </div>
                </div>
                <span
                  className="material-symbols-outlined text-portal-muted group-hover:text-portal-accent group-hover:translate-x-0.5 transition-all shrink-0"
                  aria-hidden="true"
                >
                  chevron_right
                </span>
              </Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default Perfil;
