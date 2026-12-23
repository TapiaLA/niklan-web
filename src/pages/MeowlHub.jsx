import { useState, useEffect, useMemo } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { MEOWL_CATEGORIES, MEOWL_COMMANDS } from '../data/meowlCommands';
import { useAuth } from '../context/authContext';
import { getVinculacionEstado } from '../services/meowlApi';
import { usePageMeta } from '../hooks/usePageMeta';

const MEOWL_GROUP_URL =
  import.meta.env.VITE_MEOWL_GROUP_URL ||
  'https://chat.whatsapp.com/GfMThwPm12eCFudGGHXKNN';

const CATALOG_HIGHLIGHTS = [
  { id: 'naciones', label: 'Naciones', subtitle: 'Capital y soberanas', icon: 'flag' },
  { id: 'tiendas', label: 'Tiendas', subtitle: 'Mercado, VIP y Gacha', icon: 'storefront' },
  { id: 'propiedades', label: 'Propiedades', subtitle: 'Casas y edificios', icon: 'home_work' },
];

const MeowlHub = () => {
  usePageMeta({
    title: 'Meowl RPG · Hub del Ecosistema — Niklan (niklan.org)',
    description:
      'Portal oficial de Meowl RPG en WhatsApp: únete al grupo, consulta el estado del servidor y accede a catálogos, comandos y tu perfil.',
    canonicalPath: '/juegos/meowl',
  });

  const { hash } = useLocation();
  const { session, user, loading: authLoading } = useAuth();
  const [serverState, setServerState] = useState(null); // 'online' | 'offline' | null

  const accessToken = session?.access_token ?? null;

  // Consulta real y ligera de disponibilidad contra api.niklan.org cuando hay sesión activa
  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;

    const loadQuickStatus = async () => {
      try {
        await getVinculacionEstado(accessToken);
        if (!cancelled) {
          setServerState('online');
        }
      } catch {
        if (!cancelled) {
          setServerState('offline');
        }
      }
    };

    loadQuickStatus();
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const activeModules = useMemo(() => {
    const counts = {};
    MEOWL_COMMANDS.forEach((cmd) => {
      counts[cmd.category] = (counts[cmd.category] || 0) + 1;
    });

    return MEOWL_CATEGORIES.map((cat) => ({
      id: cat.id,
      label: cat.label,
      icon: cat.icon,
      count: counts[cat.id] || 0,
    }));
  }, []);

  // Compatibilidad con enlaces antiguos hacia /juegos/meowl#cuenta-meowl
  if (hash === '#cuenta-meowl' && !authLoading) {
    return <Navigate to={user ? '/perfil' : '/login'} replace />;
  }

  const effectiveServerState = accessToken ? serverState : null;

  const statusBadge = authLoading
    ? {
        label: 'Verificando',
        dotCls: 'bg-portal-muted animate-pulse',
        cls: 'bg-portal-inner border-portal-inner-border text-portal-muted',
      }
    : effectiveServerState === 'online'
      ? {
          label: 'En línea',
          dotCls: 'bg-portal-success',
          cls: 'bg-portal-success-bg border-portal-success-border text-portal-success',
        }
      : effectiveServerState === 'offline'
        ? {
            label: 'En pausa',
            dotCls: 'bg-portal-muted',
            cls: 'bg-portal-inner border-portal-inner-border text-portal-muted',
          }
        : accessToken
          ? {
              label: 'Verificando',
              dotCls: 'bg-portal-accent animate-pulse',
              cls: 'bg-portal-inner border-portal-inner-border text-portal-muted',
            }
          : {
              label: 'Bot en WhatsApp',
              dotCls: 'bg-portal-accent',
              cls: 'bg-portal-inner border-portal-inner-border text-portal-accent',
            };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
      <div className="flex flex-col gap-6">
        {/* Hero limpio + estado del servidor + CTA real de WhatsApp */}
        <section aria-labelledby="hero-heading">
          <article className="bg-portal-surface border border-portal-border rounded-2xl p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex flex-col gap-2.5 max-w-xl min-w-0">
              <div className="flex items-center justify-between gap-3 md:justify-start">
                <span className="font-portal-mono text-[11px] uppercase tracking-wider text-portal-accent">
                  ECOSISTEMA RPG
                </span>
                {/* Badge de estado visible en la esquina superior en móvil */}
                <span
                  role="status"
                  className={`md:hidden inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-portal-mono text-[11px] shrink-0 ${statusBadge.cls}`}
                >
                  <span className={`inline-block w-2 h-2 rounded-full ${statusBadge.dotCls}`} />
                  <span>{statusBadge.label}</span>
                </span>
              </div>

              <h1
                id="hero-heading"
                className="font-display text-[28px] lg:text-[32px] font-bold leading-tight tracking-tight text-portal-text"
              >
                Meowl Labs
              </h1>
              <p className="text-sm text-portal-muted leading-relaxed">
                Bot interactivo de economía, naciones, tienda, mascotas, propiedades, casino y PvP en WhatsApp.
              </p>
            </div>

            <div className="flex flex-col items-stretch md:items-end gap-3 shrink-0">
              {/* Badge de estado en escritorio */}
              <span
                role="status"
                className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-portal-mono text-[11px] ${statusBadge.cls}`}
              >
                <span className={`inline-block w-2 h-2 rounded-full ${statusBadge.dotCls}`} />
                <span>{statusBadge.label}</span>
              </span>

              <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row gap-2.5 w-full md:w-auto">
                <Link
                  to="/juegos/meowl-2d"
                  className="w-full md:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-portal-inner border border-portal-accent/50 hover:border-portal-accent text-portal-accent font-display text-sm font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
                >
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                    sports_esports
                  </span>
                  <span>Meowl 2D</span>
                  <span className="font-portal-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-portal-accent/15 border border-portal-accent/35 text-portal-accent">
                    Alpha
                  </span>
                </Link>

                <a
                  href={MEOWL_GROUP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full md:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-portal-accent text-portal-on-accent font-display text-sm font-bold whitespace-nowrap hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
                >
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                    groups
                  </span>
                  <span>Unirse al grupo de Meowl</span>
                </a>
              </div>
            </div>
          </article>
        </section>

        {/* Resumen real del ecosistema (sin enlaces rotos ni métricas inventadas) */}
        <section aria-labelledby="ecosystem-heading" className="flex flex-col gap-3.5">
          <h2 id="ecosystem-heading" className="font-display text-base font-bold text-portal-text">
            Resumen del ecosistema
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 items-stretch h-auto min-w-0">
            {/* Tarjeta 1: Catálogos del Mundo (enlace interactivo real a /catalogos) */}
            <Link
              to="/catalogos"
              className="bg-portal-surface border border-portal-border hover:border-portal-accent rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex flex-col gap-5 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
            >
              <header className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-portal-inner border border-portal-inner-border text-portal-accent flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      public
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base sm:text-lg font-bold text-portal-text group-hover:text-portal-accent transition-colors">
                      Catálogos del Mundo
                    </h3>
                    <p className="text-xs text-portal-muted mt-0.5">
                      Directorio en vivo de naciones, tiendas, automotriz, propiedades y subastas
                    </p>
                  </div>
                </div>
                <span
                  className="material-symbols-outlined text-portal-muted group-hover:text-portal-accent group-hover:translate-x-0.5 transition-all shrink-0"
                  aria-hidden="true"
                >
                  chevron_right
                </span>
              </header>

              <div className="grid grid-cols-3 gap-2.5">
                {CATALOG_HIGHLIGHTS.map((slot) => (
                  <div
                    key={slot.id}
                    className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 flex flex-col gap-2 min-w-0"
                  >
                    <span
                      className="material-symbols-outlined text-[18px] text-portal-accent"
                      aria-hidden="true"
                    >
                      {slot.icon}
                    </span>
                    <div className="min-w-0">
                      <span className="block text-xs font-medium text-portal-text truncate">
                        {slot.label}
                      </span>
                      <span className="block text-[10px] text-portal-muted mt-0.5 truncate">
                        {slot.subtitle}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Link>

            {/* Tarjeta 2: Sistemas activos del bot (datos reales de meowlCommands.js) */}
            <article className="bg-portal-surface border border-portal-border rounded-2xl p-5 sm:p-6 h-auto min-w-0 flex flex-col gap-4">
              <header className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="material-symbols-outlined text-portal-accent text-[21px] shrink-0"
                    aria-hidden="true"
                  >
                    hub
                  </span>
                  <h3 className="font-display text-base sm:text-lg font-bold text-portal-text truncate">
                    Sistemas activos
                  </h3>
                </div>
                <span className="font-portal-mono text-[11px] text-portal-accent bg-portal-inner border border-portal-inner-border px-2.5 py-0.5 rounded shrink-0 tabular-nums">
                  {MEOWL_COMMANDS.length} cmds · {MEOWL_CATEGORIES.length} áreas
                </span>
              </header>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeModules.map((mod) => (
                  <li
                    key={mod.id}
                    className="flex items-center justify-between gap-2 bg-portal-inner border border-portal-inner-border rounded-xl px-3 py-2 min-w-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="material-symbols-outlined text-[16px] text-portal-accent shrink-0"
                        aria-hidden="true"
                      >
                        {mod.icon}
                      </span>
                      <span className="text-xs text-portal-text truncate">{mod.label}</span>
                    </div>
                    <span className="font-portal-mono text-[11px] text-portal-muted shrink-0 tabular-nums">
                      {mod.count}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="pt-2 border-t border-portal-border flex items-center justify-between gap-2 text-[11px] text-portal-muted">
                <span>Eventos en vivo del bot</span>
                <span className="font-portal-mono uppercase text-[10px] px-2 py-0.5 rounded-full bg-portal-inner border border-portal-inner-border">
                  Próximamente
                </span>
              </div>
            </article>
          </div>
        </section>
      </div>
    </div>
  );
};

export default MeowlHub;
