import { Link } from 'react-router-dom';
import { fmtNum } from '../meowlUiUtils';

const CloseButton = ({ onClose, label = 'Cerrar diálogo' }) => (
  <button
    type="button"
    onClick={onClose}
    aria-label={label}
    className="w-8 h-8 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text flex items-center justify-center shrink-0"
  >
    <span className="material-symbols-outlined text-[18px]">close</span>
  </button>
);

/**
 * Diálogos RPG de los puntos interactivos de la Plaza:
 * Kiosco, Palacio de Gobierno, Callejón del Mercado Negro y Portal de Cacería Arcade.
 */
const LandmarkModal = ({
  landmarkId,
  capitalInfo,
  soberanasCount,
  mercadoNegro,
  mercadoNegroItems,
  playerSummary,
  juegoEstado,
  startingArcade,
  startError,
  onStartArcade,
  onClose,
}) => {
  if (landmarkId === 'kiosco') {
    return (
      <>
        <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
          <div>
            <span className="font-portal-mono text-[10px] uppercase text-portal-accent">
              Centro de Salvatierra
            </span>
            <h2 className="font-display text-lg font-bold text-portal-text">
              Kiosco y Fuente Colonial
            </h2>
          </div>
          <CloseButton onClose={onClose} />
        </header>

        <p className="text-xs sm:text-sm text-portal-muted leading-relaxed">
          Bienvenido a la <strong className="text-portal-text">Plaza de Salvatierra</strong>,
          corazón de Meowl 2D. Desde aquí puedes caminar al Norte hacia el{' '}
          <strong className="text-portal-text">Palacio de Gobierno</strong>, al Oeste al{' '}
          <strong className="text-portal-text">Callejón del Mercado Negro</strong> o al Este hacia
          el <strong className="text-portal-accent">Portal de Cacería Arcade</strong>.
        </p>

        <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
          <span className="text-portal-muted">Hub social multijugador</span>
          <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-portal-surface border border-portal-border text-portal-accent">
            Preparado Alpha 0.2
          </span>
        </div>
      </>
    );
  }

  if (landmarkId === 'palacio') {
    return (
      <>
        <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
          <div>
            <span className="font-portal-mono text-[10px] uppercase text-amber-300">
              Norte · Sede de Gobierno
            </span>
            <h2 className="font-display text-lg font-bold text-portal-text">
              Palacio de Gobierno
            </h2>
          </div>
          <CloseButton onClose={onClose} />
        </header>

        {capitalInfo ? (
          <div className="flex flex-col gap-3">
            <dl className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">Capital</dt>
                <dd className="font-display font-bold text-portal-text mt-0.5">
                  {capitalInfo.nombre || 'Salvatierra'}
                </dd>
              </div>
              <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                  Presidente actual
                </dt>
                <dd className="font-display font-bold text-amber-300 mt-0.5 truncate">
                  {capitalInfo.presidente || 'Sin presidente'}
                </dd>
              </div>
              <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                  Gobierno
                </dt>
                <dd className="text-portal-text font-medium mt-0.5">
                  {capitalInfo.tipo_gobierno || 'República'}
                </dd>
              </div>
              <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                  Fondos públicos
                </dt>
                <dd className="font-portal-mono font-bold text-portal-accent tabular-nums mt-0.5">
                  {fmtNum(capitalInfo.fondos_publicos ?? capitalInfo.arca_publica ?? 0)} coins
                </dd>
              </div>
              <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                  Ciudadanos
                </dt>
                <dd className="font-portal-mono font-bold text-portal-text tabular-nums mt-0.5">
                  {fmtNum(capitalInfo.ciudadanos ?? 0)}
                </dd>
              </div>
              <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3">
                <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                  Naciones soberanas
                </dt>
                <dd className="font-portal-mono font-bold text-portal-text tabular-nums mt-0.5">
                  {fmtNum(soberanasCount)}
                </dd>
              </div>
            </dl>

            {capitalInfo.lema && (
              <p className="text-xs italic text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl px-3 py-2">
                &ldquo;{capitalInfo.lema}&rdquo;
              </p>
            )}
          </div>
        ) : (
          <p className="text-xs sm:text-sm text-portal-muted">
            El registro diplomático está en pausa nocturna por el momento.
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Link
            to="/catalogos"
            className="min-h-[38px] px-3.5 py-2 rounded-xl bg-portal-inner border border-portal-accent/40 text-portal-accent text-xs font-medium inline-flex items-center gap-1.5 hover:border-portal-accent"
          >
            <span>Ver Naciones en Catálogos</span>
            <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
          </Link>
        </div>
      </>
    );
  }

  if (landmarkId === 'mercado_negro') {
    return (
      <>
        <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
          <div>
            <span className="font-portal-mono text-[10px] uppercase text-portal-accent">
              Oeste · Comercio Clandestino
            </span>
            <h2 className="font-display text-lg font-bold text-portal-text">
              Callejón del Mercado Negro
            </h2>
          </div>
          <CloseButton onClose={onClose} />
        </header>

        {mercadoNegroItems.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-portal-mono">
              <span className="px-2 py-0.5 rounded-full bg-portal-inner border border-portal-inner-border text-portal-muted">
                {fmtNum(mercadoNegroItems.length)} artículos activos
              </span>
              {Boolean(mercadoNegro?.caos_activo) && (
                <span className="px-2 py-0.5 rounded-full bg-portal-danger/15 border border-portal-danger/40 text-portal-danger uppercase">
                  Caos activo
                </span>
              )}
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {mercadoNegroItems.slice(0, 6).map((item, idx) => (
                <li
                  key={item.id ?? `${item.nombre}-${idx}`}
                  className="bg-portal-inner border border-portal-inner-border rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-portal-text truncate">
                    {item.id !== undefined ? `#${item.id} ` : ''}
                    {item.nombre || 'Artículo'}
                  </span>
                  <span className="font-portal-mono font-bold text-portal-accent shrink-0 tabular-nums">
                    {fmtNum(item.precio_actual ?? item.precio ?? 0)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-xs sm:text-sm text-portal-muted">
            El callejón está tranquilo ahora mismo o el servidor se encuentra en pausa nocturna.
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Link
            to="/catalogos"
            className="min-h-[38px] px-4 py-2 rounded-xl bg-portal-accent text-portal-on-accent font-display text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90"
          >
            <span>Abrir Catálogos completos</span>
            <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
          </Link>
        </div>
      </>
    );
  }

  if (landmarkId === 'portal_arcade') {
    return (
      <>
        <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
          <div>
            <span className="font-portal-mono text-[10px] uppercase text-portal-success">
              Este · Modo alpha_arcade
            </span>
            <h2 className="font-display text-lg font-bold text-portal-text">
              Portal de Cacería Arcade
            </h2>
          </div>
          <CloseButton onClose={onClose} />
        </header>

        <p className="text-xs text-portal-muted leading-relaxed">
          Recolecta Meowl Coins en la arena esquivando las patrullas sombrías. Tienes 3 vidas y
          puedes retirarte a partir de los 5 segundos para cobrar tus ganancias.
        </p>

        {!playerSummary.vinculado && (
          <div className="bg-amber-500/10 border border-amber-500/35 rounded-xl p-3 text-xs text-amber-200 flex flex-col gap-1.5">
            <strong className="font-display">Modo Práctica disponible</strong>
            <span>
              Inicia sesión y vincula tu WhatsApp en{' '}
              <Link to="/perfil" className="underline text-portal-accent">
                Mi Perfil
              </Link>{' '}
              para acreditar Meowl Coins reales y aparecer en el Ranking Top 10.
            </span>
          </div>
        )}

        {juegoEstado && (
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-2.5">
              <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                Tope diario
              </dt>
              <dd className="font-portal-mono font-bold text-portal-text tabular-nums mt-0.5">
                {fmtNum(juegoEstado.topeDiario)}
              </dd>
            </div>
            <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-2.5">
              <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                Ganado hoy
              </dt>
              <dd className="font-portal-mono font-bold text-portal-accent tabular-nums mt-0.5">
                {fmtNum(juegoEstado.ganadoHoy)}
              </dd>
            </div>
            <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-2.5">
              <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">
                Restante hoy
              </dt>
              <dd className="font-portal-mono font-bold text-portal-success tabular-nums mt-0.5">
                {fmtNum(juegoEstado.restanteHoy)}
              </dd>
            </div>
            <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-2.5">
              <dt className="font-portal-mono text-[10px] uppercase text-portal-muted">Tu récord</dt>
              <dd className="font-portal-mono font-bold text-amber-300 tabular-nums mt-0.5">
                {fmtNum(juegoEstado.mejorPuntaje)} pts
              </dd>
            </div>
          </dl>
        )}

        <div className="flex flex-col gap-2">
          <span className="font-portal-mono text-[10px] uppercase tracking-wider text-portal-muted">
            Ranking Top 10 · Cacería Arcade
          </span>
          {juegoEstado && juegoEstado.ranking.length > 0 ? (
            <ol className="flex flex-col gap-1 max-h-40 overflow-y-auto pr-1">
              {juegoEstado.ranking.map((entry, idx) => (
                <li
                  key={`${entry.alias ?? entry.nombre ?? idx}-${idx}`}
                  className="bg-portal-inner border border-portal-inner-border rounded-lg px-3 py-1.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`font-portal-mono text-[11px] font-bold w-6 shrink-0 ${
                        idx === 0
                          ? 'text-amber-300'
                          : idx === 1
                            ? 'text-portal-accent'
                            : idx === 2
                              ? 'text-portal-success'
                              : 'text-portal-muted'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <span className="text-portal-text truncate">
                      {entry.alias || entry.nombre || entry.jugador || 'Jugador'}
                    </span>
                  </div>
                  <span className="font-portal-mono font-bold text-portal-accent tabular-nums shrink-0">
                    {fmtNum(entry.mejor_puntaje ?? entry.puntaje ?? entry.score ?? 0)} pts
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-xs text-portal-muted bg-portal-inner border border-portal-inner-border rounded-xl px-3 py-2.5">
              Aún no hay puntuaciones registradas en el ranking. ¡Sé el primero!
            </p>
          )}
        </div>

        {startError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-portal-danger/10 border border-portal-danger/35 text-xs text-portal-danger"
          >
            {startError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text text-xs font-medium"
          >
            Cerrar
          </button>
          <button
            type="button"
            disabled={startingArcade}
            onClick={onStartArcade}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-portal-accent text-portal-on-accent font-display text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              play_arrow
            </span>
            <span>
              {startingArcade
                ? 'Iniciando...'
                : playerSummary.vinculado
                  ? 'Iniciar Cacería'
                  : 'Jugar en Modo Práctica'}
            </span>
          </button>
        </div>
      </>
    );
  }

  return null;
};

export default LandmarkModal;
