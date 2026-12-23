import { Link } from 'react-router-dom';
import { juegos } from '../data/juegosData';

const Juegos = () => {
  const activosCount = juegos.filter((j) => j.status === 'activo').length;

  return (
    <div className="h-auto min-w-0 py-6 lg:py-8 px-4 sm:px-6 lg:px-8 overflow-x-hidden">
      <div className="max-w-[1440px] mx-auto">
        {/* Encabezado de Sección */}
        <header className="mb-10 md:mb-12">
          <Link
            to="/"
            className="text-primary-fixed hover:text-white inline-flex items-center gap-2 mb-6 transition-colors w-fit text-sm font-label-caps uppercase"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span> Volver al inicio
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-white/10">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-primary-fixed text-xs font-label-caps uppercase tracking-widest mb-2">
                <span className="w-2 h-2 rounded-full bg-primary-fixed animate-pulse shrink-0"></span>
                Ecosistema Interactivo Niklan
              </div>
              <h1 className="font-h1 text-h1 text-white tracking-tight">Juegos & Labs</h1>
              <p className="text-on-surface-variant max-w-2xl mt-4 text-sm sm:text-base md:text-lg leading-relaxed">
                Bots jugables, ecosistemas sociales con IA y futuras experiencias web interactivas desarrolladas por Niklan.
              </p>
            </div>

            {/* Contador */}
            <div className="flex items-center gap-4 bg-surface-container-low border border-white/10 px-5 py-3 rounded-lg self-start md:self-auto shrink-0">
              <span className="material-symbols-outlined text-primary-fixed text-2xl">
                sports_esports
              </span>
              <div>
                <div className="text-xl font-bold text-white leading-none">
                  {activosCount} / {juegos.length}
                </div>
                <div className="text-[10px] uppercase font-label-caps text-on-surface-variant tracking-wider mt-0.5">
                  Activos en catálogo
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Grid Responsivo de Juegos */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {juegos.map((juego) => {
            const isActive = juego.status === 'activo' && Boolean(juego.route);
            const isCyan = juego.accent === 'cyan';

            return (
              <article
                key={juego.id}
                className={`bg-surface-container-low border rounded-xl overflow-hidden flex flex-col transition-all duration-300 min-w-0 ${
                  isActive
                    ? 'border-white/10 hover:border-primary-fixed/50 hover:glow-cyan group'
                    : 'border-white/5 opacity-80'
                }`}
              >
                {/* Franja superior visual */}
                <div className="relative p-6 pb-5 bg-surface-container-lowest border-b border-white/5 overflow-hidden">
                  <div
                    className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${
                      isCyan
                        ? 'from-primary-fixed to-transparent'
                        : 'from-tertiary-container to-transparent'
                    } opacity-60`}
                  ></div>

                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center border shrink-0 ${
                        isCyan
                          ? 'bg-primary-fixed/10 border-primary-fixed/30 text-primary-fixed'
                          : 'bg-tertiary-container/10 border-tertiary-container/30 text-tertiary-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-2xl">{juego.icon}</span>
                    </div>

                    <span
                      className={`text-[10px] font-label-caps uppercase px-2.5 py-1 rounded-full border shrink-0 ${
                        isActive
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-white/5 text-zinc-400 border-white/10'
                      }`}
                    >
                      {juego.badge}
                    </span>
                  </div>

                  <div className="mt-5">
                    <span className="text-[11px] font-mono text-zinc-400 block">
                      {juego.platform}
                    </span>
                    <h2
                      className={`text-2xl font-black text-white mt-1 ${
                        isActive ? 'group-hover:text-primary-fixed transition-colors' : ''
                      }`}
                    >
                      {juego.title}
                    </h2>
                    <p
                      className={`text-xs font-medium mt-1 ${
                        isCyan ? 'text-cyan-400' : 'text-tertiary-container'
                      }`}
                    >
                      {juego.subtitle}
                    </p>
                  </div>
                </div>

                {/* Cuerpo de tarjeta */}
                <div className="p-6 flex flex-col flex-grow">
                  <div className="text-[11px] uppercase font-label-caps text-zinc-500 tracking-wider mb-2">
                    {juego.genre}
                  </div>
                  <p className="text-on-surface-variant text-sm leading-relaxed flex-grow">
                    {juego.desc}
                  </p>

                  {/* Chips de características */}
                  <div className="flex flex-wrap gap-1.5 mt-5">
                    {juego.features.map((feat, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] bg-white/5 text-zinc-300 px-2.5 py-1 rounded border border-white/5"
                      >
                        {feat}
                      </span>
                    ))}
                  </div>

                  {/* Botones de acción (sin enlaces anidados) */}
                  <div className="mt-6 pt-4 border-t border-white/10 flex flex-col sm:flex-row gap-2.5">
                    {isActive ? (
                      <>
                        <Link
                          to={juego.route}
                          className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 bg-primary-fixed text-black font-label-caps uppercase text-xs font-bold px-4 py-2.5 rounded-lg hover:bg-white transition-colors"
                        >
                          <span>{juego.primaryActionLabel || 'Entrar a Meowl'}</span>
                          <span className="material-symbols-outlined text-base">arrow_forward</span>
                        </Link>

                        {juego.secondaryAction && (
                          <Link
                            to={juego.secondaryAction.to}
                            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-white/5 border border-white/10 text-zinc-200 hover:border-primary-fixed hover:text-primary-fixed font-label-caps uppercase text-xs px-4 py-2.5 rounded-lg transition-colors"
                          >
                            <span className="material-symbols-outlined text-sm">menu_book</span>
                            <span>{juego.secondaryAction.label || '/help'}</span>
                          </Link>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-white/5 border border-white/10 text-zinc-500 font-label-caps uppercase text-xs px-4 py-2.5 rounded-lg cursor-not-allowed"
                      >
                        <span className="material-symbols-outlined text-sm">schedule</span>
                        <span>Próximamente</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Juegos;
