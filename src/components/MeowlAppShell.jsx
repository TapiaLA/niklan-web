import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/authContext';

const MEOWL_APP_NAV = [
  { to: '/juegos/meowl', label: 'Hub', mobileLabel: 'Meowl', icon: 'smart_toy' },
  { to: '/catalogos', label: 'Catálogos', mobileLabel: 'Mundo', icon: 'public' },
  { to: '/help', label: 'Comandos', mobileLabel: 'Comandos', icon: 'terminal' },
  { to: '/perfil', label: 'Mi Perfil', mobileLabel: 'Perfil', icon: 'person' },
];

const ECOSYSTEM_NAV = [
  { to: '/sandbox', label: 'Proyectos', icon: 'school' },
  { to: '/manuales', label: 'Manuales', icon: 'menu_book' },
  { to: '/arts', label: 'Galería', icon: 'photo_library' },
];

const isPathActive = (pathname, target) => {
  if (pathname === target) return true;
  if (target === '/sandbox' || target === '/manuales') {
    return pathname.startsWith(`${target}/`);
  }
  return false;
};

const MeowlAppShell = () => {
  const { pathname } = useLocation();
  const { user, signOut } = useAuth();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const userDisplayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'Jugador';

  const visibleEcosystemNav = ECOSYSTEM_NAV;

  // Cierre del drawer móvil con Escape y bloqueo de scroll mientras está abierto
  useEffect(() => {
    if (!isDrawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsDrawerOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDrawerOpen]);

  const closeDrawer = () => setIsDrawerOpen(false);

  const handleLogout = async () => {
    setIsDrawerOpen(false);
    await signOut();
  };

  return (
    <div className="min-h-screen bg-portal-grid text-portal-text font-portal-body antialiased selection:bg-portal-accent selection:text-portal-on-accent flex flex-col">
      {/* =====================================================================
          ESCRITORIO (lg+): Sidebar lateral colapsable flotante estilo Supabase
         ===================================================================== */}
      <aside
        aria-label="Navegación principal"
        className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-16 hover:w-60 focus-within:w-60 bg-portal-sidebar border-r border-portal-border flex-col justify-between overflow-hidden transition-all duration-200 ease-out hover:shadow-[12px_0_32px_rgba(0,0,0,0.55)] focus-within:shadow-[12px_0_32px_rgba(0,0,0,0.55)] group/sidebar"
      >
        {/* Cabecera + Grupos de navegación */}
        <div className="flex flex-col flex-1 min-h-0">
          {/* Logo NIKLAN */}
          <Link
            to="/"
            title="Ir al inicio de Niklan"
            className="h-16 shrink-0 border-b border-portal-border px-3 flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-portal-accent"
          >
            <span className="w-10 h-10 shrink-0 rounded-lg bg-portal-surface border border-portal-border flex items-center justify-center">
              <img
                src="/niklanlogo.png"
                alt="Logo Niklan"
                className="h-6 w-auto object-contain"
              />
            </span>
            <span className="font-display font-bold text-lg tracking-wider text-portal-text uppercase whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100 transition-opacity duration-150">
              NIKLAN
            </span>
          </Link>

          {/* Navegación desplazable verticalmente si la pantalla es corta */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar py-3 flex flex-col gap-3">
            {/* Grupo 1: APP MEOWL */}
            <nav aria-label="App Meowl" className="flex flex-col gap-1">
              <span className="px-4 h-5 flex items-center font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100 transition-opacity duration-150">
                APP MEOWL
              </span>
              <ul className="flex flex-col gap-1 px-2">
                {MEOWL_APP_NAV.map((item) => {
                  const isActive = pathname === item.to;
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        title={item.label}
                        aria-current={isActive ? 'page' : undefined}
                        className={`h-11 rounded-xl px-1 flex items-center justify-between border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
                          isActive
                            ? 'bg-portal-surface border-portal-border text-portal-accent'
                            : 'border-transparent text-portal-muted hover:text-portal-text hover:bg-portal-surface/80'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-10 h-10 shrink-0 flex items-center justify-center">
                            <span
                              className={`material-symbols-outlined text-[21px] ${
                                isActive ? 'material-symbol-filled' : ''
                              }`}
                              aria-hidden="true"
                            >
                              {item.icon}
                            </span>
                          </span>
                          <span className="text-sm font-medium whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100 transition-opacity duration-150">
                            {item.label}
                          </span>
                        </div>
                        {isActive && (
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-portal-accent mr-2.5 shrink-0 opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100 transition-opacity duration-150"
                            aria-hidden="true"
                          />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Divisor sutil */}
            <div className="mx-3 border-t border-portal-border" />

            {/* Grupo 2: ECOSISTEMA (solo rutas reales del sitio) */}
            <nav aria-label="Ecosistema Niklan" className="flex flex-col gap-1">
              <span className="px-4 h-5 flex items-center font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100 transition-opacity duration-150">
                ECOSISTEMA
              </span>
              <ul className="flex flex-col gap-0.5 px-2">
                {visibleEcosystemNav.map((item) => {
                  const isActive = isPathActive(pathname, item.to);
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        title={item.label}
                        aria-current={isActive ? 'page' : undefined}
                        className={`h-10 rounded-xl px-1 flex items-center justify-between border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
                          isActive
                            ? 'bg-portal-surface border-portal-border text-portal-accent'
                            : 'border-transparent text-portal-muted hover:text-portal-text hover:bg-portal-surface/80'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-10 h-10 shrink-0 flex items-center justify-center">
                            <span
                              className={`material-symbols-outlined text-[19px] ${
                                isActive ? 'material-symbol-filled' : ''
                              }`}
                              aria-hidden="true"
                            >
                              {item.icon}
                            </span>
                          </span>
                          <span className="text-[13px] whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100 transition-opacity duration-150">
                            {item.label}
                          </span>
                        </div>
                        {isActive && (
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-portal-accent mr-2.5 shrink-0 opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100 transition-opacity duration-150"
                            aria-hidden="true"
                          />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </div>

        {/* Pie fijo del Sidebar: Usuario + Cerrar Sesión / Iniciar Sesión */}
        <div className="shrink-0 border-t border-portal-border py-3 px-2 flex flex-col gap-1.5">
          {user ? (
            <>
              <div
                title={userDisplayName}
                className="h-11 rounded-xl px-1 bg-portal-surface/70 border border-portal-border/80 flex items-center gap-2.5 overflow-hidden"
              >
                <span className="w-10 h-10 shrink-0 flex items-center justify-center">
                  {user.user_metadata?.avatar_url ? (
                    <img
                      src={user.user_metadata.avatar_url}
                      alt={userDisplayName}
                      className="w-7 h-7 rounded-full object-cover border border-portal-border"
                    />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-portal-inner border border-portal-inner-border text-portal-accent flex items-center justify-center">
                      <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                        person
                      </span>
                    </span>
                  )}
                </span>
                <div className="flex flex-col min-w-0 pr-2 opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100 transition-opacity duration-150">
                  <span className="font-display text-xs font-bold text-portal-text truncate">
                    {userDisplayName}
                  </span>
                  <span className="font-portal-mono text-[10px] text-portal-accent uppercase tracking-wider truncate">
                    NIKLAN ID
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                title="Cerrar Sesión"
                className="w-full h-10 rounded-xl px-1 flex items-center gap-2.5 text-portal-danger hover:bg-portal-danger/10 transition-colors duration-150 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-danger"
              >
                <span className="w-10 h-10 shrink-0 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                    logout
                  </span>
                </span>
                <span className="text-[13px] font-medium whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100 transition-opacity duration-150">
                  Cerrar Sesión
                </span>
              </button>
            </>
          ) : (
            <Link
              to="/login"
              title="Iniciar Sesión"
              className="w-full h-11 rounded-xl px-1 bg-portal-surface border border-portal-border hover:border-portal-accent text-portal-accent flex items-center gap-2.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
            >
              <span className="w-10 h-10 shrink-0 flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  login
                </span>
              </span>
              <span className="text-sm font-medium whitespace-nowrap opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100 transition-opacity duration-150">
                Iniciar Sesión
              </span>
            </Link>
          )}
        </div>
      </aside>

      {/* =====================================================================
          MÓVIL (< lg): Header superior minimalista
         ===================================================================== */}
      <header className="lg:hidden sticky top-0 z-30 w-full bg-portal-bg/85 backdrop-blur-md border-b border-portal-border">
        <div className="h-14 px-4 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
          >
            <span className="w-8 h-8 rounded-lg bg-portal-surface border border-portal-border flex items-center justify-center shrink-0">
              <img
                src="/niklanlogo.png"
                alt="Logo Niklan"
                className="h-5 w-auto object-contain"
              />
            </span>
            <span className="font-display font-bold text-lg tracking-wider text-portal-text uppercase">
              NIKLAN
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            aria-label="Abrir menú de navegación"
            aria-expanded={isDrawerOpen}
            aria-controls="mobile-ecosystem-drawer"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-accent hover:border-portal-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              menu
            </span>
          </button>
        </div>
      </header>

      {/* =====================================================================
          MÓVIL (< lg): Drawer deslizable desde el borde derecho (80%)
         ===================================================================== */}
      {isDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación de NIKLAN"
          onClick={closeDrawer}
          className="lg:hidden fixed inset-0 z-50 bg-portal-bg/70 backdrop-blur-md flex justify-end"
        >
          <aside
            id="mobile-ecosystem-drawer"
            onClick={(e) => e.stopPropagation()}
            className="w-4/5 max-w-[320px] h-full bg-portal-surface border-l border-portal-border flex flex-col justify-between overflow-y-auto shadow-2xl"
          >
            {/* Parte superior: Usuario + Ecosistema */}
            <div className="flex flex-col">
              <header className="px-4 py-3.5 border-b border-portal-border flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {user?.user_metadata?.avatar_url ? (
                    <img
                      src={user.user_metadata.avatar_url}
                      alt={userDisplayName}
                      className="w-9 h-9 rounded-full object-cover border border-portal-border shrink-0"
                    />
                  ) : (
                    <span className="w-9 h-9 rounded-full bg-portal-inner border border-portal-inner-border text-portal-accent flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        person
                      </span>
                    </span>
                  )}
                  <div className="flex flex-col min-w-0">
                    <span className="font-display text-sm font-bold text-portal-text truncate">
                      {user ? userDisplayName : 'Cuenta Niklan'}
                    </span>
                    <span className="font-portal-mono text-[11px] text-portal-accent uppercase tracking-wider truncate">
                      {user ? 'NIKLAN ID' : 'Invitado'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Cerrar menú"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-text hover:border-portal-accent hover:text-portal-accent transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </header>

              <nav aria-label="Ecosistema Niklan" className="p-3">
                <span className="block px-3 pb-2 font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted">
                  ECOSISTEMA
                </span>
                <ul className="flex flex-col gap-1">
                  {visibleEcosystemNav.map((item) => {
                    const isActive = isPathActive(pathname, item.to);
                    return (
                      <li key={item.to}>
                        <Link
                          to={item.to}
                          onClick={closeDrawer}
                          aria-current={isActive ? 'page' : undefined}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
                            isActive
                              ? 'bg-portal-inner border-portal-border text-portal-accent'
                              : 'border-transparent text-portal-text hover:bg-portal-inner'
                          }`}
                        >
                          <span
                            className={`material-symbols-outlined text-[19px] ${
                              isActive ? 'text-portal-accent material-symbol-filled' : 'text-portal-muted'
                            }`}
                            aria-hidden="true"
                          >
                            {item.icon}
                          </span>
                          <span className="text-sm font-medium">{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </div>

            {/* Pie fijo del Drawer: Cerrar Sesión / Iniciar Sesión */}
            <div className="border-t border-portal-border p-3">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-portal-danger hover:bg-portal-danger/10 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-danger"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    logout
                  </span>
                  <span className="text-sm font-medium">Cerrar Sesión</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={closeDrawer}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-portal-accent text-portal-on-accent font-display text-sm font-bold hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
                >
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                    login
                  </span>
                  <span>Iniciar Sesión</span>
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* =====================================================================
          CONTENIDO PRINCIPAL (lg:pl-16 fijo para no moverse con sidebar flotante)
         ===================================================================== */}
      <main className="flex-grow basis-auto w-full min-w-0 lg:pl-16 pb-20 lg:pb-10">
        <Outlet />
      </main>

      {/* =====================================================================
          MÓVIL (< lg): Barra de navegación inferior fija con glassmorphism
         ===================================================================== */}
      <nav
        aria-label="Navegación principal de Meowl"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-portal-bg/85 backdrop-blur-md border-t border-portal-border"
      >
        <div className="max-w-lg mx-auto grid grid-cols-4 h-16">
          {MEOWL_APP_NAV.map((item) => {
            const isActive = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 px-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-portal-accent ${
                  isActive ? 'text-portal-accent' : 'text-portal-muted hover:text-portal-text'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[21px] ${
                    isActive ? 'material-symbol-filled' : ''
                  }`}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default MeowlAppShell;
