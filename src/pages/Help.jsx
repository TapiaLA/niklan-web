import { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MEOWL_CATEGORIES, MEOWL_COMMANDS } from '../data/meowlCommands';

const copyToClipboard = async (text) => {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Continúa al fallback clásico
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

const Help = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [copiedId, setCopiedId] = useState(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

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

  const filteredCommands = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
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
  }, [searchTerm, selectedCategory]);

  // Agrupación en el orden oficial de MEOWL_CATEGORIES
  const groupedSections = useMemo(() => {
    return MEOWL_CATEGORIES.map((cat) => ({
      ...cat,
      commands: filteredCommands.filter((cmd) => cmd.category === cat.id),
    })).filter((section) => section.commands.length > 0);
  }, [filteredCommands]);

  const handleCopy = async (cmd) => {
    const textToCopy = cmd.copyText || cmd.command;
    const copied = await copyToClipboard(textToCopy);
    if (copied) {
      setCopiedId(cmd.id);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedId(null);
      }, 2000);
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
  };

  return (
    <div className="min-h-screen bg-surface-dim pt-28 md:pt-32 px-4 md:px-8 pb-20 bg-grid overflow-x-hidden">
      <div className="max-w-[1280px] mx-auto">
        {/* Encabezado */}
        <header className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <Link
              to="/juegos/meowl"
              className="text-primary-fixed hover:text-white inline-flex items-center gap-2 text-sm font-label-caps uppercase transition-colors"
            >
              <span className="material-symbols-outlined text-sm">arrow_back</span> Volver a Meowl Labs
            </Link>

            <span className="text-xs font-mono text-zinc-400 bg-surface-container-low border border-white/10 px-3 py-1 rounded-full">
              {MEOWL_COMMANDS.length} comandos registrados
            </span>
          </div>

          <div className="pb-6 border-b border-white/10">
            <div className="flex items-center gap-2 text-primary-fixed text-xs font-label-caps uppercase tracking-widest mb-2">
              <span className="w-2 h-2 rounded-full bg-primary-fixed animate-pulse shrink-0"></span>
              Guía Interactiva // Meowl Bot
            </div>
            <h1 className="font-h1 text-h1 text-white tracking-tight">Comandos de Meowl</h1>
            <p className="text-on-surface-variant max-w-2xl mt-3 text-sm sm:text-base leading-relaxed">
              Busca cualquier comando por nombre, alias o descripción y cópialo con un toque para pegarlo directamente en el chat.
            </p>
          </div>
        </header>

        {/* Buscador y Filtros de Categoría */}
        <section className="mb-10 space-y-4">
          {/* Input de búsqueda a ancho completo en móvil */}
          <div className="relative w-full">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 text-xl pointer-events-none">
              search
            </span>
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar comando, alias o palabra clave (ej. /vincular, tienda, casino)..."
              aria-label="Buscar comandos de Meowl"
              className="w-full min-h-[48px] bg-surface-container-low border border-white/15 rounded-xl pl-11 pr-11 py-3 text-sm sm:text-base text-white placeholder-zinc-500 focus:outline-none focus:border-primary-fixed transition-colors"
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

          {/* Chips de categorías: scroll horizontal suave en celular, wrap en tablet/PC */}
          <div className="flex gap-2 overflow-x-auto md:flex-wrap pb-2 -mx-4 px-4 md:mx-0 md:px-0 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-label-caps uppercase inline-flex items-center gap-2 border transition-all ${
                selectedCategory === 'all'
                  ? 'bg-primary-fixed text-black border-primary-fixed font-bold shadow-[0_0_12px_rgba(125,244,255,0.35)]'
                  : 'bg-surface-container-low text-zinc-300 border-white/10 hover:border-white/25 hover:text-white'
              }`}
            >
              <span className="material-symbols-outlined text-base">apps</span>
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
                  className={`shrink-0 min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-label-caps uppercase inline-flex items-center gap-2 border transition-all ${
                    isSelected
                      ? 'bg-primary-fixed text-black border-primary-fixed font-bold shadow-[0_0_12px_rgba(125,244,255,0.35)]'
                      : 'bg-surface-container-low text-zinc-300 border-white/10 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">{cat.icon}</span>
                  <span>{cat.label}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                      isSelected ? 'bg-black/15 text-black' : 'bg-white/5 text-zinc-400'
                    }`}
                  >
                    {countsByCategory[cat.id] || 0}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Indicador de resultados */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
            <span>
              Mostrando <strong className="text-white">{filteredCommands.length}</strong> de{' '}
              {MEOWL_COMMANDS.length} comandos
              {selectedCategory !== 'all' && categoryMap[selectedCategory] && (
                <>
                  {' '}
                  en <strong className="text-primary-fixed">{categoryMap[selectedCategory].label}</strong>
                </>
              )}
            </span>

            {(searchTerm || selectedCategory !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-primary-fixed hover:underline font-label-caps uppercase text-[11px]"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        </section>

        {/* Listado de Comandos Agrupados por Categoría */}
        {groupedSections.length > 0 ? (
          <div className="space-y-10">
            {groupedSections.map((section) => (
              <section key={section.id} className="space-y-4">
                <div className="flex items-start sm:items-center gap-3 pb-3 border-b border-white/10">
                  <div className="w-10 h-10 rounded-lg bg-primary-fixed/10 border border-primary-fixed/25 text-primary-fixed flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-xl">{section.icon}</span>
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-xl font-bold text-white flex flex-wrap items-center gap-2">
                      <span>{section.label}</span>
                      <span className="text-xs font-mono text-zinc-400 bg-white/5 px-2 py-0.5 rounded border border-white/5">
                        {section.commands.length}
                      </span>
                    </h2>
                    <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">{section.description}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
                  {section.commands.map((cmd) => {
                    const isCopied = copiedId === cmd.id;
                    return (
                      <article
                        key={cmd.id}
                        className="bg-surface-container-low border border-white/10 rounded-xl p-4 sm:p-5 hover:border-primary-fixed/40 transition-all flex flex-col justify-between gap-4 min-w-0"
                      >
                        <div className="space-y-3 min-w-0">
                          {/* Cabecera del comando + badge opcional de rol o fase */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <code className="text-base sm:text-lg font-mono font-bold text-primary-fixed break-words">
                              {cmd.command}
                            </code>
                            {cmd.badge && (
                              <span className="text-[10px] font-mono uppercase text-tertiary-container bg-tertiary-container/10 border border-tertiary-container/25 px-2 py-0.5 rounded shrink-0">
                                {cmd.badge}
                              </span>
                            )}
                          </div>

                          {/* Sintaxis con scroll horizontal contenido si es muy larga */}
                          <div className="bg-surface-container-lowest border border-white/10 rounded-lg px-3 py-2 overflow-x-auto max-w-full">
                            <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-0.5">
                              Sintaxis
                            </span>
                            <code className="text-xs sm:text-sm font-mono text-zinc-100 whitespace-pre-wrap break-words">
                              {cmd.syntax}
                            </code>
                          </div>

                          {/* Descripción */}
                          <p className="text-sm text-on-surface-variant leading-relaxed break-words">
                            {cmd.description}
                          </p>

                          {/* Alias */}
                          {cmd.aliases && cmd.aliases.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] text-zinc-500 font-label-caps uppercase mr-1">
                                Alias:
                              </span>
                              {cmd.aliases.map((alias) => (
                                <code
                                  key={alias}
                                  className="text-xs font-mono bg-white/5 text-cyan-300 border border-white/10 px-2 py-0.5 rounded break-all"
                                >
                                  {alias}
                                </code>
                              ))}
                            </div>
                          )}

                          {/* Ejemplo real */}
                          <div className="bg-black/40 border border-white/5 rounded-lg px-3 py-2 overflow-x-auto max-w-full">
                            <span className="text-[10px] font-mono uppercase text-zinc-500 block mb-0.5">
                              Ejemplo
                            </span>
                            <code className="text-xs font-mono text-emerald-300 whitespace-pre-wrap break-words">
                              {cmd.example}
                            </code>
                          </div>
                        </div>

                        {/* Botón grande táctil para copiar */}
                        <div className="pt-2 border-t border-white/5 flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => handleCopy(cmd)}
                            aria-label={`Copiar comando ${cmd.command}`}
                            className={`w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-lg font-label-caps uppercase text-xs font-bold inline-flex items-center justify-center gap-2 border transition-all ${
                              isCopied
                                ? 'bg-emerald-500 text-black border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                                : 'bg-primary-fixed/10 text-primary-fixed border-primary-fixed/35 hover:bg-primary-fixed hover:text-black'
                            }`}
                          >
                            <span className="material-symbols-outlined text-base">
                              {isCopied ? 'check' : 'content_copy'}
                            </span>
                            <span>{isCopied ? '¡Copiado!' : 'Copiar comando'}</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="bg-surface-container-low border border-white/10 rounded-2xl p-8 sm:p-12 text-center max-w-lg mx-auto my-12">
            <span className="material-symbols-outlined text-4xl text-zinc-500 mb-3">
              search_off
            </span>
            <h2 className="text-white text-lg font-bold">No se encontraron comandos</h2>
            <p className="text-zinc-400 text-sm mt-2 leading-relaxed">
              No hay coincidencias para &quot;{searchTerm}&quot;. Prueba con otro término o selecciona otra categoría.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 min-h-[44px] px-5 py-2.5 bg-primary-fixed/15 text-primary-fixed border border-primary-fixed/35 rounded-lg text-xs font-label-caps uppercase font-bold hover:bg-primary-fixed hover:text-black transition-all"
            >
              Ver todos los comandos
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Help;
