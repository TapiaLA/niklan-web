import { useState, useEffect, useMemo, useCallback } from 'react';
import { createNpcPortraitDataUrl } from '../../../game/meowl2d/sprites/npcSprites';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Caja de diálogo inferior reutilizable estilo Pokémon con retrato pixel-art,
 * animación rápida de máquina de escribir, botón Skip/Saltar siempre visible
 * y botones de elección rápida RPG.
 */
const NpcDialogModal = ({ npc, onSelectAction, onClose }) => {
  const fullText = npc?.greeting || '';
  const [visibleChars, setVisibleChars] = useState(() =>
    prefersReducedMotion() ? fullText.length : 0
  );

  const portraitUrl = useMemo(() => (npc ? createNpcPortraitDataUrl(npc.id) : ''), [npc]);
  const isFinished = visibleChars >= fullText.length;

  useEffect(() => {
    if (isFinished) return;
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev + 2 >= fullText.length) {
          window.clearInterval(timer);
          return fullText.length;
        }
        return prev + 2;
      });
    }, 18);
    return () => window.clearInterval(timer);
  }, [fullText, isFinished]);

  const handleSkip = useCallback(() => {
    if (!isFinished) {
      setVisibleChars(fullText.length);
      return;
    }
    const primary = (npc?.actions || []).find((a) => a.id !== 'close');
    if (primary) {
      onSelectAction(primary.id);
    } else {
      onClose();
    }
  }, [isFinished, fullText.length, npc, onSelectAction, onClose]);

  // Tecla E o Espacio completa el texto al instante (sin diálogos obligatorios lentos)
  useEffect(() => {
    const onKeyDown = (event) => {
      const code = event.code || '';
      const key = (event.key || '').toLowerCase();
      if (code === 'KeyE' || code === 'Space' || key === 'e' || key === ' ') {
        if (!isFinished) {
          event.preventDefault();
          setVisibleChars(fullText.length);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFinished, fullText.length]);

  if (!npc) return null;

  const shownText = fullText.slice(0, visibleChars);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Diálogo con ${npc.name}`}
      onClick={onClose}
      className="absolute inset-0 z-30 bg-portal-bg/45 backdrop-blur-[2px] p-2.5 sm:p-4 flex items-end justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-portal-surface/95 border-2 border-portal-border rounded-2xl p-3.5 sm:p-4 shadow-2xl flex flex-col gap-3"
      >
        {/* Cabecera estilo RPG: retrato pixel-art + nombre + oficio + botón Skip siempre visible */}
        <div className="flex items-start gap-3">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-portal-inner border border-portal-inner-border overflow-hidden shrink-0 flex items-center justify-center">
            {portraitUrl ? (
              <img
                src={portraitUrl}
                alt={npc.name}
                className="w-full h-full object-contain"
                style={{ imageRendering: 'pixelated' }}
              />
            ) : (
              <span className="material-symbols-outlined text-2xl text-portal-accent">person</span>
            )}
          </div>

          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <h2 className="font-display text-sm sm:text-base font-bold text-portal-text truncate">
                  {npc.name}
                </h2>
                <span
                  className={`font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-portal-inner border border-portal-inner-border ${
                    npc.accentClass || 'text-portal-accent'
                  }`}
                >
                  {npc.role}
                </span>
              </div>

              <button
                type="button"
                onClick={handleSkip}
                className="min-h-[28px] px-2.5 py-0.5 rounded-lg bg-portal-inner border border-portal-accent/45 hover:border-portal-accent text-portal-accent font-portal-mono text-[10px] font-bold uppercase inline-flex items-center gap-1 shrink-0 transition-colors"
              >
                <span>{isFinished ? 'Ir' : 'Saltar / Skip'}</span>
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  fast_forward
                </span>
              </button>
            </div>

            {/* Caja de texto clickable para completar al instante */}
            <div
              onClick={() => {
                if (!isFinished) setVisibleChars(fullText.length);
              }}
              className="min-h-[44px] text-xs sm:text-sm text-portal-text leading-relaxed cursor-pointer select-none"
            >
              {shownText}
              {!isFinished && (
                <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-portal-accent align-middle animate-pulse" />
              )}
            </div>
          </div>
        </div>

        {/* Botones de elección rápida RPG */}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-portal-border">
          {(npc.actions || []).map((action) => {
            const btnStyle =
              action.variant === 'primary'
                ? 'bg-portal-accent text-portal-on-accent font-bold hover:opacity-90'
                : action.variant === 'gold'
                  ? 'bg-amber-400/15 border border-amber-400/50 text-amber-200 hover:bg-amber-400/25 font-bold'
                  : 'bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text hover:border-portal-accent';

            return (
              <button
                key={action.id}
                type="button"
                onClick={() => {
                  if (action.id === 'close') {
                    onClose();
                  } else {
                    onSelectAction(action.id);
                  }
                }}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl font-display text-xs inline-flex items-center gap-1.5 transition-colors ${btnStyle}`}
              >
                {action.icon && (
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {action.icon}
                  </span>
                )}
                <span>{action.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default NpcDialogModal;
