import { Link } from 'react-router-dom';
import { fmtNum } from '../meowlUiUtils';

/**
 * Modal de solo lectura con la mochila y mascota reales de /api/meowl/perfil.
 */
const BackpackModal = ({ playerSummary, onClose }) => (
  <>
    <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
      <div>
        <span className="font-portal-mono text-[10px] uppercase text-portal-accent">
          Solo lectura · Datos en vivo
        </span>
        <h2 className="font-display text-lg font-bold text-portal-text">Mochila y Mascota</h2>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar mochila"
        className="w-8 h-8 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text flex items-center justify-center shrink-0"
      >
        <span className="material-symbols-outlined text-[18px]">close</span>
      </button>
    </header>

    {!playerSummary.vinculado ? (
      <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-4 text-xs text-portal-muted flex flex-col gap-2">
        <p>
          Inicia sesión y vincula tu WhatsApp en{' '}
          <Link to="/perfil" className="text-portal-accent underline">
            Mi Perfil
          </Link>{' '}
          para consultar tu mochila y mascota reales aquí.
        </p>
      </div>
    ) : (
      <div className="flex flex-col gap-3">
        {/* Mascota activa */}
        <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="material-symbols-outlined text-[20px] text-portal-accent shrink-0"
              aria-hidden="true"
            >
              pets
            </span>
            <div className="min-w-0">
              <span className="font-display font-bold text-portal-text block truncate">
                {playerSummary.mascota
                  ? playerSummary.mascota.nombre || playerSummary.mascota.tipo || 'Mascota'
                  : 'Sin mascota'}
              </span>
              <span className="font-portal-mono text-[10px] text-portal-muted block truncate">
                {playerSummary.mascota
                  ? [
                      playerSummary.mascota.tipo,
                      playerSummary.mascota.nivel !== undefined &&
                      playerSummary.mascota.nivel !== null
                        ? `Nv. ${fmtNum(playerSummary.mascota.nivel)}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Compañero activo'
                  : 'Usa /incubar en Meowl'}
              </span>
            </div>
          </div>
          {playerSummary.mascota && (
            <span className="font-portal-mono text-[10px] px-2 py-0.5 rounded-full bg-portal-surface border border-portal-border text-portal-success shrink-0 tabular-nums">
              Hambre {fmtNum(playerSummary.mascota.hambre ?? 0)}%
            </span>
          )}
        </div>

        {/* Inventario */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[10px] font-portal-mono uppercase text-portal-muted">
            <span>Ítems en mochila</span>
            <span>{fmtNum(playerSummary.inventoryItems.length)} tipos</span>
          </div>

          {playerSummary.inventoryItems.length === 0 ? (
            <p className="text-xs text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl px-3 py-2.5">
              Tu mochila está vacía por ahora.
            </p>
          ) : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
              {playerSummary.inventoryItems.map((item) => (
                <li
                  key={item.key}
                  className="bg-portal-inner border border-portal-inner-border rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-portal-text truncate">{item.nombre}</span>
                  <span className="font-portal-mono text-[11px] font-bold text-portal-accent shrink-0 tabular-nums">
                    x{fmtNum(item.cantidad)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    )}
  </>
);

export default BackpackModal;
