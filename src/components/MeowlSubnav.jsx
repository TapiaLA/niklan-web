import { Link, useLocation } from 'react-router-dom';

const TABS = [
  { to: '/juegos/meowl', label: 'Meowl', icon: 'smart_toy' },
  { to: '/perfil', label: 'Perfil', icon: 'person' },
  { to: '/help', label: 'Comandos', icon: 'terminal' },
];

const MeowlSubnav = () => {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Navegación rápida de Meowl"
      className="mb-6 bg-surface-container-low/90 border border-white/10 rounded-xl p-1.5 grid grid-cols-3 sm:inline-grid gap-1.5 w-full sm:w-auto"
    >
      {TABS.map((tab) => {
        const isActive = pathname === tab.to;
        return (
          <Link
            key={tab.to}
            to={tab.to}
            aria-current={isActive ? 'page' : undefined}
            className={`min-h-[40px] px-3 sm:px-5 py-2 rounded-lg text-xs font-label-caps uppercase inline-flex items-center justify-center gap-1.5 transition-all ${
              isActive
                ? 'bg-primary-fixed text-black font-bold shadow-[0_0_12px_rgba(125,244,255,0.28)]'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="material-symbols-outlined text-base shrink-0">{tab.icon}</span>
            <span className="truncate">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};

export default MeowlSubnav;
