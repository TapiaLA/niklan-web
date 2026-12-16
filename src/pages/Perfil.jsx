import { useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import MeowlSubnav from '../components/MeowlSubnav';
import VincularWhatsAppCard from '../components/VincularWhatsAppCard';

const MEOWL_PROGRESS_SLOTS = [
  {
    id: 'coins',
    label: 'Coins',
    value: '—',
    caption: 'Saldo y bóveda',
    icon: 'payments',
    accent: 'text-primary-fixed',
  },
  {
    id: 'rango',
    label: 'Rango / Nivel',
    value: 'Nv. —',
    caption: 'Experiencia',
    icon: 'military_tech',
    accent: 'text-tertiary-container',
  },
  {
    id: 'inventario',
    label: 'Inventario',
    value: '— ítems',
    caption: 'Mochila activa',
    icon: 'backpack',
    accent: 'text-cyan-300',
  },
  {
    id: 'mascotas',
    label: 'Mascotas',
    value: '—',
    caption: 'Compañero actual',
    icon: 'pets',
    accent: 'text-emerald-300',
  },
];

const Perfil = () => {
  const navigate = useNavigate();
  const { session, user, loading: authLoading, signOut } = useAuth();

  const handleUnauthorized = useCallback(async () => {
    await signOut();
    navigate('/login', { replace: true });
  }, [signOut, navigate]);

  const handleLogout = async () => {
    await signOut();
  };

  const userDisplayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'Jugador';
  const authProvider = user?.app_metadata?.provider === 'google' ? 'Google' : 'Correo';

  return (
    <div className="min-h-screen bg-surface-dim pt-24 md:pt-28 pb-20 px-4 md:px-8 bg-grid overflow-x-hidden">
      <div className="max-w-[1120px] mx-auto">
        <MeowlSubnav />

        {authLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-zinc-400">
            <div className="w-8 h-8 border-2 border-white/10 border-t-primary-fixed rounded-full animate-spin"></div>
            <span className="text-xs">Cargando tu perfil...</span>
          </div>
        ) : !user ? (
          /* Invitación limpia si no hay sesión activa */
          <div className="max-w-md mx-auto my-8 bg-surface-container-low border border-white/10 rounded-2xl p-6 sm:p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary-fixed/10 border border-primary-fixed/25 text-primary-fixed flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-3xl">person</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white">Tu cuenta Niklan</h1>
            <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
              Inicia sesión para vincular tu WhatsApp con Meowl, consultar tu progreso y acceder a tus proyectos de Niklan.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                to="/login"
                className="w-full min-h-[46px] bg-primary-fixed text-black rounded-xl font-label-caps uppercase text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-white transition-colors"
              >
                <span className="material-symbols-outlined text-base">login</span>
                <span>Iniciar sesión</span>
              </Link>
              <Link
                to="/juegos/meowl"
                className="w-full min-h-[42px] bg-white/5 border border-white/10 text-zinc-300 hover:text-white rounded-xl font-label-caps uppercase text-xs inline-flex items-center justify-center transition-colors"
              >
                Volver a Meowl
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* 1. CABECERA DE CUENTA NIKLAN */}
            <header className="bg-surface-container-low border border-white/10 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                {user.user_metadata?.avatar_url ? (
                  <img
                    src={user.user_metadata.avatar_url}
                    alt={userDisplayName}
                    className="w-14 h-14 rounded-full border border-primary-fixed/60 object-cover shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-primary-fixed/15 border border-primary-fixed/30 flex items-center justify-center text-primary-fixed shrink-0">
                    <span className="material-symbols-outlined text-3xl">person</span>
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-lg sm:text-xl font-black text-white truncate">
                      {userDisplayName}
                    </h1>
                    <span className="text-[10px] font-label-caps uppercase px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-zinc-300 shrink-0">
                      {authProvider}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-mono text-zinc-400 break-all mt-0.5">
                    {user.email}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="self-start sm:self-center min-h-[40px] px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-zinc-300 hover:border-error/50 hover:text-error text-xs font-label-caps uppercase inline-flex items-center gap-1.5 transition-colors shrink-0"
              >
                <span className="material-symbols-outlined text-base">logout</span>
                <span>Cerrar sesión</span>
              </button>
            </header>

            {/* 2. GRID PRINCIPAL: VINCULACIÓN + ECOSISTEMA */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Bloque Vinculación WhatsApp (Meowl) */}
              {session?.access_token && (
                <VincularWhatsAppCard
                  key={user.id}
                  accessToken={session.access_token}
                  userEmail={user.email || ''}
                  onUnauthorized={handleUnauthorized}
                />
              )}

              {/* Bloque Extensible: Proyectos Niklan */}
              <section className="bg-surface-container-low border border-white/10 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-primary-fixed">hub</span>
                    <h2 className="text-base sm:text-lg font-bold text-white">
                      Tus espacios en Niklan
                    </h2>
                  </div>
                </div>

                <div className="space-y-3">
                  <Link
                    to="/help"
                    className="p-4 rounded-xl bg-surface-container-lowest border border-white/5 hover:border-primary-fixed/40 flex items-center justify-between gap-3 transition-all group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-primary-fixed/10 text-primary-fixed flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-xl">terminal</span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white group-hover:text-primary-fixed transition-colors">
                          Comandos de Meowl
                        </div>
                        <div className="text-xs text-zinc-400 truncate">
                          Guía rápida con buscador y copia al instante
                        </div>
                      </div>
                    </div>
                    <span className="material-symbols-outlined text-zinc-500 group-hover:text-primary-fixed group-hover:translate-x-0.5 transition-all shrink-0">
                      chevron_right
                    </span>
                  </Link>

                  <Link
                    to="/profile"
                    className="p-4 rounded-xl bg-surface-container-lowest border border-white/5 hover:border-primary-fixed/40 flex items-center justify-between gap-3 transition-all group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-xl">memory</span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                          Niklan Arts · Adquisiciones
                        </div>
                        <div className="text-xs text-zinc-400 truncate">
                          Descargas y activos vinculados a tu cuenta
                        </div>
                      </div>
                    </div>
                    <span className="material-symbols-outlined text-zinc-500 group-hover:text-emerald-300 group-hover:translate-x-0.5 transition-all shrink-0">
                      chevron_right
                    </span>
                  </Link>

                  <div className="p-4 rounded-xl bg-surface-container-lowest/60 border border-dashed border-white/10 flex items-center justify-between gap-3 opacity-75">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-white/5 text-zinc-400 flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-xl">sports_esports</span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-zinc-200">Meowl 2D & Web Apps</div>
                        <div className="text-xs text-zinc-500 truncate">
                          Próximos proyectos sincronizados con tu cuenta
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-label-caps uppercase text-zinc-500 bg-white/5 px-2 py-1 rounded shrink-0">
                      Pronto
                    </span>
                  </div>
                </div>
              </section>
            </div>

            {/* 3. SECCIÓN MODULAR: TU PROGRESO EN MEOWL */}
            <section className="bg-surface-container-low border border-white/10 rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/10 mb-5">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-primary-fixed">insights</span>
                  <h2 className="text-base sm:text-lg font-bold text-white">
                    Tu progreso en Meowl
                  </h2>
                </div>
                <span className="text-[10px] font-label-caps uppercase px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-400">
                  Próximamente · Sincronización en vivo
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {MEOWL_PROGRESS_SLOTS.map((slot) => (
                  <div
                    key={slot.id}
                    className="p-4 rounded-xl bg-surface-container-lowest border border-white/5 flex flex-col justify-between gap-3 min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-label-caps uppercase text-zinc-400 truncate">
                        {slot.label}
                      </span>
                      <span className={`material-symbols-outlined text-lg shrink-0 ${slot.accent}`}>
                        {slot.icon}
                      </span>
                    </div>
                    <div>
                      <div className="text-xl sm:text-2xl font-black font-mono text-zinc-200">
                        {slot.value}
                      </div>
                      <div className="text-[11px] text-zinc-500 mt-0.5 truncate">{slot.caption}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};

export default Perfil;
