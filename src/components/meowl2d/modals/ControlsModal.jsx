import { SEASON_OPTIONS } from '../meowlUiUtils';

/**
 * Guía de controles (PC y móvil) + selector discreto de previsualización de Temporada Festiva.
 */
const ControlsModal = ({
  sceneMode,
  seasonPref,
  seasonUrlOverride,
  activeSeasonMeta,
  onSelectSeason,
  blurAndFocusCanvas,
  onClose,
}) => (
  <>
    <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
      <h2 className="font-display text-lg font-bold text-portal-text">Controles de Meowl 2D</h2>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar controles"
        className="w-8 h-8 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text flex items-center justify-center shrink-0"
      >
        <span className="material-symbols-outlined text-[18px]">close</span>
      </button>
    </header>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
      <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 flex flex-col gap-1.5">
        <span className="font-portal-mono text-[10px] uppercase text-portal-accent">
          Escritorio (Teclado)
        </span>
        <p className="text-portal-text">
          • <strong>WASD / Flechas:</strong> Moverse
        </p>
        <p className="text-portal-text">
          • <strong>Shift:</strong> Correr (Plaza) / Dash (Arcade)
        </p>
        <p className="text-portal-text">
          • <strong>E / Espacio:</strong> Interactuar / Pulso
        </p>
        <p className="text-portal-text">
          • <strong>T / I:</strong> Chat y Mochila (Plaza)
        </p>
        <p className="text-portal-text">
          • <strong>Escape:</strong> Cerrar / Salir fullscreen
        </p>
      </div>
      <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 flex flex-col gap-1.5">
        <span className="font-portal-mono text-[10px] uppercase text-portal-accent">
          Móvil (Táctil)
        </span>
        <p className="text-portal-text">
          • <strong>Mitad izquierda:</strong> Joystick flotante 360°
        </p>
        <p className="text-portal-text">
          • <strong>Botón A:</strong> Interactuar (Plaza) / Pulso (Arcade)
        </p>
        <p className="text-portal-text">
          • <strong>Botón B:</strong> Correr (Plaza) / Dash (Arcade)
        </p>
        <p className="text-portal-text">
          • <strong>Chat / Mochila:</strong> Iconos arriba a la derecha
        </p>
      </div>
    </div>

    {/* Toggle discreto de Temporada Festiva (Auto por defecto) */}
    <div className="pt-2.5 border-t border-portal-border flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-portal-mono text-[10px] uppercase text-portal-muted">
          Temporada Festiva
        </span>
        <span className="font-portal-mono text-[10px] text-portal-accent">
          {seasonUrlOverride ? `URL: ${activeSeasonMeta.shortLabel}` : activeSeasonMeta.label}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {SEASON_OPTIONS.map((opt) => {
          const selected = !seasonUrlOverride && seasonPref === opt.id;
          const isDisabled = sceneMode === 'arcade' || Boolean(seasonUrlOverride);
          return (
            <button
              key={opt.id}
              type="button"
              disabled={isDisabled}
              aria-pressed={selected}
              onClick={(e) => {
                onSelectSeason(opt.id);
                blurAndFocusCanvas(e);
              }}
              className={`min-h-[34px] px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                selected
                  ? 'bg-portal-accent text-portal-on-accent border-portal-accent font-bold'
                  : 'bg-portal-inner border-portal-inner-border text-portal-muted hover:text-portal-text hover:border-portal-accent'
              } ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-portal-muted">
        En modo <strong>Auto</strong>, Navidad se activa automáticamente del 15 de diciembre al 6
        de enero (hora de México).
      </p>
    </div>
  </>
);

export default ControlsModal;
