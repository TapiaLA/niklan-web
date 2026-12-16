import { useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import VincularWhatsAppCard from '../components/VincularWhatsAppCard';

const MEOWL_PROGRESS_SLOTS = [
  {
    id: 'coins',
    label: 'Meowl Coins',
    value: '—',
    caption: 'Saldo y bóveda',
    icon: 'monetization_on',
  },
  {
    id: 'rango',
    label: 'Rango / Nivel',
    value: 'Nv. —',
    caption: 'Experiencia',
    icon: 'military_tech',
  },
  {
    id: 'inventario',
    label: 'Inventario',
    value: '— ítems',
    caption: 'Mochila activa',
    icon: 'backpack',
  },
  {
    id: 'mascotas',
    label: 'Mascotas',
    value: '—',
    caption: 'Compañero actual',
    icon: 'pets',
  },
];

const Perfil = () => {
  const navigate = useNavigate();
  const { session, user, loading: authLoading, signOut } = useAuth();

  const handleUnauthorized = useCallback(async () => {
    await signOut();
    navigate('/login', { replace: true });
  }, [signOut, navigate]);

  const userDisplayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'Jugador';
  const authProvider = user?.app_metadata?.provider === 'google' ? 'GOOGLE' : 'CORREO';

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

            {/* Columna derecha: Vinculación WhatsApp · Meowl */}
            {session?.access_token && (
              <VincularWhatsAppCard
                key={user.id}
                accessToken={session.access_token}
                userEmail={user.email || ''}
                onUnauthorized={handleUnauthorized}
              />
            )}
          </section>

          {/* Sección modular: Tu progreso en Meowl (2x2 móvil / 4 cols PC, sin datos falsos) */}
          <section aria-labelledby="progress-heading" className="flex flex-col gap-3.5 h-auto min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="progress-heading"
                className="font-display text-base font-bold text-portal-text"
              >
                Tu progreso en Meowl
              </h2>
              <span className="font-portal-mono text-[11px] text-portal-muted bg-portal-inner border border-portal-inner-border px-2.5 py-0.5 rounded-full">
                Próximamente · Sincronización en vivo
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-stretch h-auto min-w-0">
              {MEOWL_PROGRESS_SLOTS.map((slot) => (
                <article
                  key={slot.id}
                  className="bg-portal-surface border border-portal-border rounded-2xl p-4 sm:p-5 h-auto min-w-0 flex flex-col gap-4"
                >
                  <header className="flex items-center justify-between gap-2">
                    <span className="text-xs text-portal-muted truncate">{slot.label}</span>
                    <span
                      className="material-symbols-outlined text-[19px] text-portal-accent shrink-0"
                      aria-hidden="true"
                    >
                      {slot.icon}
                    </span>
                  </header>
                  <div>
                    <p className="font-display text-xl font-bold text-portal-text tabular-nums">
                      {slot.value}
                    </p>
                    <p className="text-[11px] text-portal-muted mt-0.5 truncate">{slot.caption}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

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

              {/* Tarjeta informativa no interactiva: Catálogos del Mundo */}
              <article className="bg-portal-surface/70 border border-dashed border-portal-border rounded-2xl p-4 sm:p-5 h-auto min-w-0 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-portal-inner border border-portal-inner-border text-portal-muted flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      public
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-bold text-portal-text/80 truncate">
                      Catálogos del Mundo
                    </h3>
                    <p className="text-xs text-portal-muted truncate mt-0.5">
                      Naciones, tiendas y propiedades del ecosistema
                    </p>
                  </div>
                </div>
                <span className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted bg-portal-inner border border-portal-inner-border px-2.5 py-1 rounded-full shrink-0">
                  Próximamente
                </span>
              </article>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default Perfil;
