import { useState, useMemo, useRef, useEffect } from 'react';
import { MEOWL_CATEGORIES, MEOWL_COMMANDS } from '../data/meowlCommands';
import { usePageMeta } from '../hooks/usePageMeta';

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

const buildDownloadableGuideText = () => {
  const lines = [
    '============================================================',
    'MEOWL LABS — GUÍA DE COMANDOS (https://niklan.org/help)',
    `Total: ${MEOWL_COMMANDS.length} comandos en ${MEOWL_CATEGORIES.length} categorías`,
    '============================================================',
    '',
  ];

  MEOWL_CATEGORIES.forEach((cat) => {
    const cmds = MEOWL_COMMANDS.filter((cmd) => cmd.category === cat.id);
    if (cmds.length === 0) return;

    lines.push(`[${cat.label.toUpperCase()}] (${cmds.length} comandos)`);
    if (cat.description) {
      lines.push(cat.description);
    }
    lines.push('------------------------------------------------------------');

    cmds.forEach((cmd) => {
      lines.push(cmd.command);
      lines.push(`  Descripción: ${cmd.description}`);
      if (cmd.syntax && cmd.syntax !== cmd.command) {
        lines.push(`  Sintaxis:    ${cmd.syntax}`);
      }
      if (cmd.example) {
        lines.push(`  Ejemplo:     ${cmd.example}`);
      }
      if (cmd.aliases && cmd.aliases.length > 0) {
        lines.push(`  Alias:       ${cmd.aliases.join(', ')}`);
      }
      lines.push('');
    });
  });

  return lines.join('\n').trimEnd() + '\n';
};

const buildCompactGuideText = () => {
  const lines = [
    `GUÍA DE COMANDOS — MEOWL LABS (${MEOWL_COMMANDS.length} comandos · niklan.org/help)`,
    '',
  ];

  MEOWL_CATEGORIES.forEach((cat) => {
    const cmds = MEOWL_COMMANDS.filter((cmd) => cmd.category === cat.id);
    if (cmds.length === 0) return;

    lines.push(`== ${cat.label} ==`);
    cmds.forEach((cmd) => {
      const exampleSuffix =
        cmd.example && cmd.example !== cmd.command ? ` | Ej: ${cmd.example}` : '';
      lines.push(`• ${cmd.command} — ${cmd.description}${exampleSuffix}`);
    });
    lines.push('');
  });

  return lines.join('\n').trimEnd();
};

/**
 * Tarjeta compacta de comando: muestra nombre, descripción concisa (2 líneas),
 * botón rápido de copiar y abre el modal de detalle al tocar la tarjeta.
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
      className={`bg-portal-surface border border-portal-border hover:border-portal-accent rounded-2xl p-4 flex flex-col justify-between gap-3.5 cursor-pointer transition-colors group min-w-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${className}`}
    >
      <div className="space-y-2 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <code className="text-sm sm:text-[15px] font-portal-mono font-bold text-portal-accent block truncate">
              {cmd.command}
            </code>
            {cmd.badge && (
              <span className="inline-block mt-1 font-portal-mono text-[10px] uppercase tracking-wider text-portal-success bg-portal-success-bg border border-portal-success-border px-2 py-0.5 rounded-full">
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
            className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
              isCopied
                ? 'bg-portal-success-bg text-portal-success border-portal-success-border'
                : 'bg-portal-inner text-portal-muted border-portal-inner-border hover:text-portal-accent hover:border-portal-accent'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {isCopied ? 'check' : 'content_copy'}
            </span>
          </button>
        </div>

        <p className="text-xs sm:text-[13px] text-portal-muted leading-relaxed line-clamp-2 break-words">
          {cmd.description}
        </p>
      </div>

      <div className="pt-2 border-t border-portal-border/70 flex items-center justify-between text-xs text-portal-accent">
        <span className="font-medium group-hover:underline">Ver ejemplo</span>
        <span
          className="material-symbols-outlined text-[16px] group-hover:translate-x-0.5 transition-transform"
          aria-hidden="true"
        >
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
    <section aria-labelledby={`cat-${section.id}`} className="flex flex-col gap-3 min-w-0">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-accent flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {section.icon}
            </span>
          </div>
          <h2
            id={`cat-${section.id}`}
            className="font-display text-base sm:text-lg font-bold text-portal-text flex items-center gap-2 min-w-0"
          >
            <span className="truncate">{section.label}</span>
            <span className="font-portal-mono text-[11px] font-normal text-portal-muted tabular-nums shrink-0">
              {section.commands.length} cmds
            </span>
          </h2>
        </div>

        {/* Flechas de desplazamiento en escritorio */}
        <div className="hidden md:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => scrollTrack(-1)}
            aria-label={`Desplazar ${section.label} a la izquierda`}
            className="w-8 h-8 rounded-full bg-portal-surface border border-portal-border text-portal-muted hover:border-portal-accent hover:text-portal-accent inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              chevron_left
            </span>
          </button>
          <button
            type="button"
            onClick={() => scrollTrack(1)}
            aria-label={`Desplazar ${section.label} a la derecha`}
            className="w-8 h-8 rounded-full bg-portal-surface border border-portal-border text-portal-muted hover:border-portal-accent hover:text-portal-accent inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              chevron_right
            </span>
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0"
      >
        {section.commands.map((cmd) => (
          <CommandCard
            key={cmd.id}
            cmd={cmd}
            isCopied={copiedKey === cmd.id}
            onCopy={onCopy}
            onSelect={onSelect}
            className="snap-start shrink-0 w-[256px] sm:w-[280px]"
          />
        ))}
      </div>
    </section>
  );
};

const Help = () => {
  usePageMeta({
    title: 'Guía de Comandos (/help) · Meowl RPG — Niklan (niklan.org)',
    description:
      'Buscador y guía completa de comandos de Meowl RPG para WhatsApp: economía, naciones, inventario, mascotas, trabajos y más. Descargable en texto plano.',
    canonicalPath: '/help',
  });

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

  // Cierre del modal con Escape y bloqueo de scroll mientras está abierto
  useEffect(() => {
    if (!selectedCommand) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedCommand(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedCommand]);

  const categoryMap = useMemo(() => {
    const map = {};
    MEOWL_CATEGORIES.forEach((cat) => {
      map[cat.id] = cat;
    });
    return map;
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

  const handleDownloadGuide = () => {
    const content = buildDownloadableGuideText();
    const blob = new Blob([`\uFEFF${content}`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'meowl-comandos.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyGuide = () => {
    handleCopy('guide-compact', buildCompactGuideText());
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
  };

  const isGuideCopied = copiedKey === 'guide-compact';

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 overflow-x-hidden">
      <div className="flex flex-col gap-6">
        {/* Cabecera + Buscador */}
        <header className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <h1 className="font-display text-[26px] lg:text-[32px] font-bold leading-tight tracking-tight text-portal-text">
                Comandos de Meowl
              </h1>
              <span
                role="status"
                className="inline-flex items-center px-2.5 py-1 rounded bg-portal-inner border border-portal-inner-border font-portal-mono text-[11px] text-portal-accent tabular-nums shrink-0"
              >
                {MEOWL_COMMANDS.length} comandos
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyGuide}
                className={`min-h-[34px] px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
                  isGuideCopied
                    ? 'bg-portal-success-bg border-portal-success-border text-portal-success'
                    : 'bg-portal-inner border-portal-inner-border text-portal-muted hover:text-portal-accent hover:border-portal-accent'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {isGuideCopied ? 'check' : 'content_copy'}
                </span>
                <span>{isGuideCopied ? 'Copiado' : 'Copiar guía'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadGuide}
                className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-accent hover:border-portal-accent text-xs font-medium inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  download
                </span>
                <span>Descargar .txt</span>
              </button>
            </div>
          </div>

          <div className="relative w-full">
            <label htmlFor="meowl-command-search" className="sr-only">
              Buscar comandos de Meowl
            </label>
            <span
              className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-portal-muted text-[20px] pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id="meowl-command-search"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar comando, alias o función (ej. /vincular, mochila, casino)..."
              className="w-full min-h-[44px] bg-portal-inner border border-portal-inner-border rounded-xl pl-11 pr-10 py-2.5 text-sm text-portal-text placeholder:text-portal-muted focus:outline-none focus:border-portal-accent focus:ring-1 focus:ring-portal-accent transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-portal-muted hover:text-portal-text hover:bg-portal-surface flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </div>
        </header>

        {/* Chips de categoría */}
        <section aria-label="Categorías de comandos" className="flex flex-col gap-3 min-w-0">
          <div className="flex items-center gap-2 overflow-x-auto lg:flex-wrap pb-1 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 no-scrollbar">
            <button
              type="button"
              aria-pressed={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 whitespace-nowrap min-h-[34px] px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
                selectedCategory === 'all'
                  ? 'bg-portal-accent text-portal-on-accent border-portal-accent font-bold'
                  : 'bg-portal-surface text-portal-muted border-portal-border hover:text-portal-text hover:border-portal-accent'
              }`}
            >
              Todas
            </button>

            {MEOWL_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`shrink-0 whitespace-nowrap min-h-[34px] px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
                    isSelected
                      ? 'bg-portal-accent text-portal-on-accent border-portal-accent font-bold'
                      : 'bg-portal-surface text-portal-muted border-portal-border hover:text-portal-text hover:border-portal-accent'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {(isSearching || selectedCategory !== 'all') && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-portal-muted">
              <span>
                <strong className="text-portal-text tabular-nums">{filteredCommands.length}</strong>{' '}
                {filteredCommands.length === 1 ? 'resultado' : 'resultados'}
                {selectedCategory !== 'all' && categoryMap[selectedCategory] && (
                  <>
                    {' '}
                    en{' '}
                    <strong className="text-portal-accent">
                      {categoryMap[selectedCategory].label}
                    </strong>
                  </>
                )}
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="font-portal-mono text-[11px] uppercase text-portal-accent hover:underline"
              >
                Limpiar filtros
              </button>
            </div>
          )}
        </section>

        {/* Resultados: Cuadrícula con búsqueda activa | Carruseles horizontales sin búsqueda */}
        {filteredCommands.length === 0 ? (
          <div className="bg-portal-surface border border-portal-border rounded-2xl p-8 text-center max-w-md mx-auto my-8">
            <span
              className="material-symbols-outlined text-[40px] text-portal-muted mb-2"
              aria-hidden="true"
            >
              search_off
            </span>
            <h2 className="font-display text-base font-bold text-portal-text">Sin coincidencias</h2>
            <p className="text-xs sm:text-sm text-portal-muted mt-1.5">
              No encontramos comandos para &quot;{searchTerm}&quot;.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 min-h-[40px] px-4 py-2 rounded-lg bg-portal-accent text-portal-on-accent font-display text-xs font-bold hover:opacity-90 transition-opacity"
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
          <div className="flex flex-col gap-7">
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

      {/* MODAL DE DETALLE: Bottom-sheet en móvil / Centrado en escritorio con backdrop-blur */}
      {selectedCommand && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-command-title"
          onClick={() => setSelectedCommand(null)}
          className="fixed inset-0 z-50 bg-portal-bg/75 backdrop-blur-xl flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <section
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-portal-surface border-t sm:border border-portal-border rounded-t-3xl sm:rounded-2xl px-5 sm:px-6 pt-3 sm:pt-6 pb-6 shadow-2xl flex flex-col gap-4 fade-in max-h-[88vh] overflow-y-auto"
          >
            {/* Indicador superior de bottom-sheet (solo móvil) */}
            <div
              className="sm:hidden w-10 h-1 rounded-full bg-portal-border mx-auto mb-1"
              aria-hidden="true"
            />

            {/* Cabecera */}
            <header className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-2 min-w-0">
                <h2
                  id="modal-command-title"
                  className="font-portal-mono text-xl sm:text-2xl font-bold text-portal-accent break-words"
                >
                  {selectedCommand.command}
                </h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  {categoryMap[selectedCommand.category] && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-portal-inner border border-portal-inner-border font-portal-mono text-[11px] text-portal-accent uppercase">
                      {categoryMap[selectedCommand.category].label}
                    </span>
                  )}
                  {selectedCommand.badge && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-portal-success-bg border border-portal-success-border font-portal-mono text-[11px] text-portal-success uppercase">
                      {selectedCommand.badge}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCommand(null)}
                aria-label="Cerrar detalle de comando"
                className="w-9 h-9 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-text hover:border-portal-accent hover:text-portal-accent flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            {/* Descripción */}
            <p className="text-sm text-portal-muted leading-relaxed">
              {selectedCommand.description}
            </p>

            {/* Caja de SINTAXIS */}
            <div className="flex flex-col gap-1.5">
              <span className="font-portal-mono text-[11px] uppercase tracking-wider text-portal-muted">
                SINTAXIS
              </span>
              <div className="bg-portal-inner border border-portal-inner-border rounded-xl px-3.5 py-2.5 overflow-x-auto">
                <code className="font-portal-mono text-xs sm:text-[13px] text-portal-text whitespace-pre-wrap break-words">
                  {selectedCommand.syntax}
                </code>
              </div>
            </div>

            {/* Alias (si existen) */}
            {selectedCommand.aliases && selectedCommand.aliases.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-portal-mono text-[11px] uppercase tracking-wider text-portal-muted mr-1">
                  ALIAS:
                </span>
                {selectedCommand.aliases.map((alias) => (
                  <code
                    key={alias}
                    className="font-portal-mono text-xs bg-portal-inner text-portal-accent border border-portal-inner-border px-2 py-0.5 rounded"
                  >
                    {alias}
                  </code>
                ))}
              </div>
            )}

            {/* Caja de EJEMPLO DE USO */}
            <div className="flex flex-col gap-1.5">
              <span className="font-portal-mono text-[11px] uppercase tracking-wider text-portal-muted">
                EJEMPLO DE USO
              </span>
              <div className="bg-portal-inner border border-portal-inner-border rounded-xl px-3.5 py-2.5 overflow-x-auto">
                <code className="font-portal-mono text-xs sm:text-[13px] text-portal-accent whitespace-pre-wrap break-words">
                  {selectedCommand.example}
                </code>
              </div>
            </div>

            {/* Botones de copia rápida */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    `modal-cmd-${selectedCommand.id}`,
                    selectedCommand.copyText || selectedCommand.command
                  )
                }
                className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 border transition-all ${
                  copiedKey === `modal-cmd-${selectedCommand.id}`
                    ? 'bg-portal-success text-portal-on-accent border-portal-success'
                    : 'bg-portal-accent text-portal-on-accent border-portal-accent hover:opacity-90'
                }`}
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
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
                    className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wide inline-flex items-center justify-center gap-2 border transition-colors ${
                      copiedKey === `modal-ex-${selectedCommand.id}`
                        ? 'bg-portal-success-bg text-portal-success border-portal-success-border'
                        : 'bg-portal-inner text-portal-text border-portal-inner-border hover:border-portal-accent hover:text-portal-accent'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                      {copiedKey === `modal-ex-${selectedCommand.id}` ? 'check' : 'terminal'}
                    </span>
                    <span>
                      {copiedKey === `modal-ex-${selectedCommand.id}`
                        ? '¡Copiado!'
                        : 'Copiar ejemplo'}
                    </span>
                  </button>
                )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default Help;
