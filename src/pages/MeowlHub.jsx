import { useState, useEffect } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { MEOWL_CATEGORIES, MEOWL_COMMANDS } from '../data/meowlCommands';
import { useAuth } from '../context/authContext';
import { getVinculacionEstado } from '../services/meowlApi';
import MeowlSubnav from '../components/MeowlSubnav';

const MeowlHub = () => {
  const { hash } = useLocation();
  const { session, user, loading: authLoading } = useAuth();
  const [waState, setWaState] = useState(null); // { vinculado, whatsapp_mascara } | 'offline' | null

  const accessToken = session?.access_token ?? null;

  // Consulta ligera y silenciosa del estado de WhatsApp solo para el badge de cabecera
  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;

    const loadQuickStatus = async () => {
      try {
        const data = await getVinculacionEstado(accessToken);
        if (!cancelled) {
          setWaState({
            vinculado: Boolean(data?.vinculado),
            whatsapp_mascara: data?.whatsapp_mascara || null,
          });
        }
      } catch {
        if (!cancelled) {
          setWaState('offline');
        }
      }
    };

    loadQuickStatus();
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  // Compatibilidad con enlaces antiguos hacia /juegos/meowl#cuenta-meowl
  if (hash === '#cuenta-meowl' && !authLoading) {
    return <Navigate to={user ? '/perfil' : '/login'} replace />;
  }

  const userDisplayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'Jugador';

  const quickStatus = accessToken ? waState : null;

  return (
    <div className="min-h-screen bg-surface-dim pt-24 md:pt-28 pb-20 px-4 md:px-8 bg-grid overflow-x-hidden">
      <div className="max-w-[1120px] mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <Link
            to="/juegos"
            className="text-zinc-400 hover:text-primary-fixed inline-flex items-center gap-1.5 text-xs font-label-caps uppercase transition-colors"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span> Juegos
          </Link>
        </div>

        <MeowlSubnav />

        {/* Cabecera compacta de Meowl + estado rápido del usuario */}
        <section className="bg-surface-container-low border border-white/10 rounded-2xl p-5 sm:p-7 mb-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary-fixed via-cyan-400/50 to-transparent"></div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 text-primary-fixed text-[11px] font-label-caps uppercase tracking-widest mb-2">
                <span className="w-2 h-2 rounded-full bg-primary-fixed animate-pulse shrink-0"></span>
                Ecosistema Meowl
              </div>
              <h1 className="font-h1 text-h1 text-white tracking-tight">Meowl Labs</h1>
              <p className="text-on-surface-variant text-sm sm:text-base mt-2.5 max-w-xl leading-relaxed">
                Bot interactivo de economía, naciones, tienda, mascotas, casino y PvP en WhatsApp.
              </p>
            </div>

            {/* Bloque compacto de estado de cuenta */}
            <div className="md:w-[320px] shrink-0">
              {authLoading ? (
                <div className="p-4 rounded-xl bg-surface-container-lowest border border-white/10 flex items-center gap-3 text-xs text-zinc-400">
                  <span className="w-4 h-4 border-2 border-white/10 border-t-primary-fixed rounded-full animate-spin shrink-0"></span>
                  <span>Verificando tu cuenta...</span>
                </div>
              ) : user ? (
                <div className="p-4 rounded-xl bg-surface-container-lowest border border-white/10 space-y-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {user.user_metadata?.avatar_url ? (
                      <img
                        src={user.user_metadata.avatar_url}
                        alt={userDisplayName}
                        className="w-10 h-10 rounded-full border border-primary-fixed/50 object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-primary-fixed/15 text-primary-fixed flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-xl">person</span>
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{userDisplayName}</div>
                      <div className="mt-0.5">
                        {quickStatus === 'offline' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-zinc-500"></span>
                            Servidor en pausa
                          </span>
                        ) : quickStatus?.vinculado ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                            WhatsApp vinculado
                          </span>
                        ) : quickStatus && !quickStatus.vinculado ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                            WhatsApp sin vincular
                          </span>
                        ) : (
                          <span className="text-[11px] text-zinc-500">Cuenta activa</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <Link
                    to="/perfil"
                    className="w-full min-h-[40px] bg-primary-fixed text-black rounded-lg font-label-caps uppercase text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-white transition-colors"
                  >
                    <span className="material-symbols-outlined text-base">person</span>
                    <span>Ir a Mi Perfil</span>
                  </Link>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-surface-container-lowest border border-white/10 space-y-3">
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Inicia sesión con tu cuenta Niklan para vincular tu número de WhatsApp con Meowl.
                  </p>
                  <Link
                    to="/login"
                    className="w-full min-h-[44px] bg-primary-fixed text-black rounded-lg font-label-caps uppercase text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-white transition-colors"
                  >
                    <span className="material-symbols-outlined text-base">login</span>
                    <span>Iniciar sesión / Vincular</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Accesos rápidos tipo app */}
        <section aria-label="Accesos rápidos de Meowl" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* 1. Mi Perfil */}
          <Link
            to={user ? '/perfil' : '/login'}
            className="bg-surface-container-low border border-white/10 hover:border-primary-fixed/50 hover:glow-cyan rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all group"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-11 h-11 rounded-xl bg-primary-fixed/10 border border-primary-fixed/25 text-primary-fixed flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-2xl">person</span>
              </div>
              <span className="material-symbols-outlined text-zinc-500 group-hover:text-primary-fixed group-hover:translate-x-0.5 transition-all">
                arrow_forward
              </span>
            </div>
            <div>
              <h2 className="text-base font-bold text-white group-hover:text-primary-fixed transition-colors">
                Mi Perfil
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1 leading-relaxed">
                Gestiona tu cuenta Niklan, vincula WhatsApp y revisa tu progreso.
              </p>
            </div>
          </Link>

          {/* 2. Comandos (/help) */}
          <Link
            to="/help"
            className="bg-surface-container-low border border-white/10 hover:border-primary-fixed/50 hover:glow-cyan rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all group"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-2xl">terminal</span>
              </div>
              <span className="text-[11px] font-mono text-zinc-400 bg-white/5 px-2 py-0.5 rounded-full border border-white/5">
                {MEOWL_COMMANDS.length} cmds
              </span>
            </div>
            <div>
              <h2 className="text-base font-bold text-white group-hover:text-primary-fixed transition-colors">
                Guía de Comandos
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1 leading-relaxed">
                {MEOWL_CATEGORIES.length} categorías en carruseles interactivos con buscador y copia rápida.
              </p>
            </div>
          </Link>

          {/* 3. Catálogos (reservado) */}
          <div className="bg-surface-container-low/75 border border-dashed border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="w-11 h-11 rounded-xl bg-tertiary-container/10 border border-tertiary-container/25 text-tertiary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-2xl">explore</span>
              </div>
              <span className="text-[10px] font-label-caps uppercase text-zinc-400 bg-white/5 px-2.5 py-1 rounded-full border border-white/10">
                Próximamente
              </span>
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-200">Catálogos del Mundo</h2>
              <p className="text-xs sm:text-sm text-zinc-500 mt-1 leading-relaxed">
                Directorio visual de naciones, tiendas, propiedades y artículos del ecosistema.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default MeowlHub;
