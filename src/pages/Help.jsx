import { useState, useMemo, useRef, useEffect } from 'react';
import { MEOWL_CATEGORIES, MEOWL_COMMANDS } from '../data/meowlCommands';
import MeowlSubnav from '../components/MeowlSubnav';

const copyToClipboard = async (text) => {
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

/**
 * Tarjeta compacta de comando: muestra nombre, descripción concisa (2 líneas),
 * botón rápido de copiar y abre detalle al tocar la tarjeta.
 */
const CommandCard = ({ cmd, isCopied, onCopy, onSelect, className = '' }) => {
  return (
    <article
      onClick={() => onSelect(cmd)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(cmd);
        }
      }}
      className={`bg-surface-container-low border border-white/10 hover:border-primary-fixed/45 rounded-xl p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all group min-w-0 select-none ${className}`}
    >
      <div className="space-y-2 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <code className="text-sm sm:text-base font-mono font-bold text-primary-fixed block truncate">
              {cmd.command}
            </code>
            {cmd.badge && (
              <span className="inline-block mt-1 text-[10px] font-label-caps uppercase text-tertiary-container bg-tertiary-container/10 border border-tertiary-container/25 px-1.5 py-0.5 rounded">
                {cmd.badge}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCopy(cmd.id, cmd.copyText || cmd.command);
            }}
            aria-label={`Copiar ${cmd.command}`}
            title={isCopied ? '¡Copiado!' : `Copiar ${cmd.command}`}
            className={`w-9 h-9 rounded-lg border inline-flex items-center justify-center shrink-0 transition-all ${
              isCopied
                ? 'bg-emerald-500 text-black border-emerald-400'
                : 'bg-white/5 text-zinc-300 border-white/10 hover:bg-primary-fixed hover:text-black hover:border-primary-fixed'
            }`}
          >
            <span className="material-symbols-outlined text-base">
              {isCopied ? 'check' : 'content_copy'}
            </span>
          </button>
        </div>

        <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed line-clamp-2 break-words">
          {cmd.description}
        </p>
      </div>

      <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-500 group-hover:text-primary-fixed transition-colors">
        <span className="font-label-caps uppercase">Ver ejemplo</span>
        <span className="material-symbols-outlined text-sm group-hover:translate-x-0.5 transition-transform">
          chevron_right
        </span>
      </div>
    </article>
  );
};

/**
 * Carrusel horizontal estilo Netflix para una categoría de comandos.
 */
const CategoryCarousel = ({ section, copiedKey, onCopy, onSelect }) => {
  const trackRef = useRef(null);

  const scrollTrack = (direction) => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({
      left: direction * 320,
      behavior: 'smooth',
    });
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-primary-fixed/10 border border-primary-fixed/25 text-primary-fixed flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-lg">{section.icon}</span>
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <span className="truncate">{section.label}</span>
              <span className="text-[11px] font-mono text-zinc-400 bg-white/5 px-2 py-0.5 rounded-full border border-white/5 shrink-0">
                {section.commands.length}
              </span>
            </h2>
          </div>
        </div>

        {/* Flechas de desplazamiento en escritorio */}
        <div className="hidden md:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => scrollTrack(-1)}
            aria-label={`Desplazar ${section.label} a la izquierda`}
            className="w-8 h-8 rounded-lg bg-surface-container-low border border-white/10 text-zinc-300 hover:border-primary-fixed hover:text-primary-fixed inline-flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-lg">chevron_left</span>
          </button>
          <button
            type="button"
            onClick={() => scrollTrack(1)}
            aria-label={`Desplazar ${section.label} a la derecha`}
            className="w-8 h-8 rounded-lg bg-surface-container-low border border-white/10 text-zinc-300 hover:border-primary-fixed hover:text-primary-fixed inline-flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-lg">chevron_right</span>
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-2 -mx-4 px-4 md:mx-0 md:px-0"
      >
        {section.commands.map((cmd) => (
          <CommandCard
            key={cmd.id}
            cmd={cmd}
            isCopied={copiedKey === cmd.id}
            onCopy={onCopy}
            onSelect={onSelect}
            className="snap-start shrink-0 w-[252px] sm:w-[276px]"
          />
        ))}
      </div>
    </section>
  );
};

const Help = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCommand, setSelectedCommand] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Cierre del modal de detalle con tecla Escape
  useEffect(() => {
    if (!selectedCommand) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedCommand(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCommand]);

  const categoryMap = useMemo(() => {
    const map = {};
    MEOWL_CATEGORIES.forEach((cat) => {
      map[cat.id] = cat;
    });
    return map;
  }, []);

  const countsByCategory = useMemo(() => {
    const counts = { all: MEOWL_COMMANDS.length };
    MEOWL_CATEGORIES.forEach((cat) => {
      counts[cat.id] = 0;
    });
    MEOWL_COMMANDS.forEach((cmd) => {
      if (counts[cmd.category] !== undefined) {
        counts[cmd.category] += 1;
      }
    });
    return counts;
  }, []);

  const query = searchTerm.trim().toLowerCase();
  const isSearching = query.length > 0;

  const filteredCommands = useMemo(() => {
    return MEOWL_COMMANDS.filter((cmd) => {
      const matchesCategory = selectedCategory === 'all' || cmd.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;

      return (
        cmd.command.toLowerCase().includes(query) ||
        cmd.syntax.toLowerCase().includes(query) ||
        cmd.description.toLowerCase().includes(query) ||
        cmd.example.toLowerCase().includes(query) ||
        cmd.aliases.some((alias) => alias.toLowerCase().includes(query))
      );
    });
  }, [query, selectedCategory]);

  const carouselSections = useMemo(() => {
    return MEOWL_CATEGORIES.map((cat) => ({
      ...cat,
      commands: filteredCommands.filter((cmd) => cmd.category === cat.id),
    })).filter((section) => section.commands.length > 0);
  }, [filteredCommands]);

  const handleCopy = async (key, text) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedKey(null);
      }, 2000);
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
  };

  return (
    <div className="min-h-screen bg-surface-dim pt-24 md:pt-28 px-4 md:px-8 pb-20 bg-grid overflow-x-hidden">
      <div className="max-w-[1280px] mx-auto">
        <MeowlSubnav />

        {/* Encabezado compacto */}
        <header className="mb-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-h1 text-h1 text-white tracking-tight">Comandos de Meowl</h1>
              <p className="text-on-surface-variant text-xs sm:text-sm mt-1.5">
                Desliza cada categoría, toca cualquier comando para ver su ejemplo o cópialo en un toque.
              </p>
            </div>
            <span className="text-xs font-mono text-zinc-400 bg-surface-container-low border border-white/10 px-3 py-1 rounded-full shrink-0">
              {MEOWL_COMMANDS.length} comandos
            </span>
          </div>
        </header>

        {/* Barra superior de búsqueda + chips de categoría */}
        <section className="mb-8 space-y-3">
          <div className="relative w-full">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 text-xl pointer-events-none">
              search
            </span>
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar comando, alias o tema (ej. /vincular, mochila, casino)..."
              aria-label="Buscar comandos de Meowl"
              className="w-full min-h-[46px] bg-surface-container-low border border-white/15 rounded-xl pl-11 pr-11 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-primary-fixed transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            )}
          </div>

          {/* Chips rápidos de categoría */}
          <div className="flex gap-2 overflow-x-auto md:flex-wrap pb-1 -mx-4 px-4 md:mx-0 md:px-0 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-label-caps uppercase inline-flex items-center gap-1.5 border transition-all ${
                selectedCategory === 'all'
                  ? 'bg-primary-fixed text-black border-primary-fixed font-bold'
                  : 'bg-surface-container-low text-zinc-300 border-white/10 hover:border-white/25 hover:text-white'
              }`}
            >
              <span>Todas</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                  selectedCategory === 'all' ? 'bg-black/15 text-black' : 'bg-white/5 text-zinc-400'
                }`}
              >
                {countsByCategory.all}
              </span>
            </button>

            {MEOWL_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`shrink-0 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-label-caps uppercase inline-flex items-center gap-1.5 border transition-all ${
                    isSelected
                      ? 'bg-primary-fixed text-black border-primary-fixed font-bold'
                      : 'bg-surface-container-low text-zinc-300 border-white/10 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {(isSearching || selectedCategory !== 'all') && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
              <span>
                <strong className="text-white">{filteredCommands.length}</strong>{' '}
                {filteredCommands.length === 1 ? 'resultado' : 'resultados'}
                {selectedCategory !== 'all' && categoryMap[selectedCategory] && (
                  <>
                    {' '}
                    en <strong className="text-primary-fixed">{categoryMap[selectedCategory].label}</strong>
                  </>
                )}
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="text-primary-fixed hover:underline font-label-caps uppercase text-[11px]"
              >
                Limpiar filtros
              </button>
            </div>
          )}
        </section>

        {/* RESULTADOS: Cuadrícula compacta con búsqueda activa | Carruseles estilo Netflix sin búsqueda */}
        {filteredCommands.length === 0 ? (
          <div className="bg-surface-container-low border border-white/10 rounded-2xl p-8 sm:p-10 text-center max-w-md mx-auto my-10">
            <span className="material-symbols-outlined text-4xl text-zinc-500 mb-2">
              search_off
            </span>
            <h2 className="text-white text-base font-bold">Sin coincidencias</h2>
            <p className="text-zinc-400 text-xs sm:text-sm mt-1.5">
              No encontramos comandos para &quot;{searchTerm}&quot;.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 min-h-[40px] px-4 py-2 bg-primary-fixed/15 text-primary-fixed border border-primary-fixed/35 rounded-lg text-xs font-label-caps uppercase font-bold hover:bg-primary-fixed hover:text-black transition-all"
            >
              Ver todos los comandos
            </button>
          </div>
        ) : isSearching ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {filteredCommands.map((cmd) => (
              <CommandCard
                key={cmd.id}
                cmd={cmd}
                isCopied={copiedKey === cmd.id}
                onCopy={handleCopy}
                onSelect={setSelectedCommand}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-8">
            {carouselSections.map((section) => (
              <CategoryCarousel
                key={section.id}
                section={section}
                copiedKey={copiedKey}
                onCopy={handleCopy}
                onSelect={setSelectedCommand}
              />
            ))}
          </div>
        )}
      </div>

      {/* MODAL LIGERO DE DETALLE DE COMANDO */}
      {selectedCommand && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Detalle del comando ${selectedCommand.command}`}
          onClick={() => setSelectedCommand(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-zinc-950 border-t sm:border border-white/15 rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 fade-in max-h-[88vh] overflow-y-auto"
          >
            {/* Cabecera del modal */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  {categoryMap[selectedCommand.category] && (
                    <span className="text-[10px] font-label-caps uppercase text-zinc-400 bg-white/5 border border-white/10 px-2 py-0.5 rounded-full">
                      {categoryMap[selectedCommand.category].label}
                    </span>
                  )}
                  {selectedCommand.badge && (
                    <span className="text-[10px] font-label-caps uppercase text-tertiary-container bg-tertiary-container/10 border border-tertiary-container/25 px-2 py-0.5 rounded-full">
                      {selectedCommand.badge}
                    </span>
                  )}
                </div>
                <h2 className="font-mono text-xl sm:text-2xl font-black text-primary-fixed break-words">
                  {selectedCommand.command}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCommand(null)}
                aria-label="Cerrar detalle"
                className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 text-zinc-300 hover:text-white flex items-center justify-center shrink-0 transition-colors"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            {/* Descripción completa */}
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {selectedCommand.description}
            </p>

            {/* Sintaxis */}
            <div className="bg-surface-container-lowest border border-white/10 rounded-xl px-3.5 py-2.5 overflow-x-auto">
              <span className="text-[10px] font-label-caps uppercase text-zinc-500 block mb-1">
                Sintaxis
              </span>
              <code className="text-xs sm:text-sm font-mono text-zinc-100 whitespace-pre-wrap break-words">
                {selectedCommand.syntax}
              </code>
            </div>

            {/* Alias */}
            {selectedCommand.aliases && selectedCommand.aliases.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-label-caps uppercase text-zinc-500 mr-1">
                  Alias:
                </span>
                {selectedCommand.aliases.map((alias) => (
                  <code
                    key={alias}
                    className="text-xs font-mono bg-white/5 text-cyan-300 border border-white/10 px-2 py-0.5 rounded"
                  >
                    {alias}
                  </code>
                ))}
              </div>
            )}

            {/* Ejemplo */}
            <div className="bg-black/60 border border-white/10 rounded-xl px-3.5 py-2.5 overflow-x-auto">
              <span className="text-[10px] font-label-caps uppercase text-zinc-500 block mb-1">
                Ejemplo de uso
              </span>
              <code className="text-xs sm:text-sm font-mono text-emerald-300 whitespace-pre-wrap break-words">
                {selectedCommand.example}
              </code>
            </div>

            {/* Botones de copia rápida */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    `modal-cmd-${selectedCommand.id}`,
                    selectedCommand.copyText || selectedCommand.command
                  )
                }
                className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-xl font-label-caps uppercase text-xs font-bold inline-flex items-center justify-center gap-2 border transition-all ${
                  copiedKey === `modal-cmd-${selectedCommand.id}`
                    ? 'bg-emerald-500 text-black border-emerald-400'
                    : 'bg-primary-fixed text-black border-primary-fixed hover:bg-white'
                }`}
              >
                <span className="material-symbols-outlined text-base">
                  {copiedKey === `modal-cmd-${selectedCommand.id}` ? 'check' : 'content_copy'}
                </span>
                <span>
                  {copiedKey === `modal-cmd-${selectedCommand.id}`
                    ? '¡Copiado!'
                    : 'Copiar comando'}
                </span>
              </button>

              {selectedCommand.example &&
                selectedCommand.example !== (selectedCommand.copyText || selectedCommand.command) && (
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(`modal-ex-${selectedCommand.id}`, selectedCommand.example)
                    }
                    className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-xl font-label-caps uppercase text-xs font-bold inline-flex items-center justify-center gap-2 border transition-all ${
                      copiedKey === `modal-ex-${selectedCommand.id}`
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400'
                        : 'bg-white/5 text-white border-white/15 hover:border-primary-fixed hover:text-primary-fixed'
                    }`}
                  >
                    <span className="material-symbols-outlined text-base">
                      {copiedKey === `modal-ex-${selectedCommand.id}` ? 'check' : 'content_copy'}
                    </span>
                    <span>
                      {copiedKey === `modal-ex-${selectedCommand.id}`
                        ? '¡Copiado!'
                        : 'Copiar ejemplo'}
                    </span>
                  </button>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Help;
