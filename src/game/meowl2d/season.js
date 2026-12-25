export const SEASON_META = {
  none: {
    id: 'none',
    label: 'Normal',
    shortLabel: 'Estándar',
  },
  christmas: {
    id: 'christmas',
    label: 'Navidad en Salvatierra',
    shortLabel: 'Navidad',
  },
};

/**
 * Detecta la temporada festiva actual en horario de México (America/Mexico_City):
 * - Del 15 de diciembre al 6 de enero (inclusive) => 'christmas'
 * - Resto del año => 'none'
 */
export const resolveMexicoSeason = (now = new Date()) => {
  let month = now.getMonth() + 1;
  let day = now.getDate();

  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Mexico_City',
      month: 'numeric',
      day: 'numeric',
    });
    const parts = formatter.formatToParts(now);
    let parsedMonth = null;
    let parsedDay = null;

    for (let i = 0; i < parts.length; i++) {
      if (parts[i].type === 'month') {
        parsedMonth = parseInt(parts[i].value, 10);
      } else if (parts[i].type === 'day') {
        parsedDay = parseInt(parts[i].value, 10);
      }
    }

    if (Number.isFinite(parsedMonth)) month = parsedMonth;
    if (Number.isFinite(parsedDay)) day = parsedDay;
  } catch {
    // Fallback automático a fecha local
  }

  if ((month === 12 && day >= 15) || (month === 1 && day <= 6)) {
    return 'christmas';
  }

  return 'none';
};

/**
 * Lee una sobrecarga opcional de URL (?season=christmas | ?season=none).
 */
export const readSeasonUrlOverride = (search = '') => {
  if (!search) return null;
  try {
    const params = new URLSearchParams(search);
    const val = (params.get('season') || '').toLowerCase().trim();
    if (val === 'christmas' || val === 'none') return val;
  } catch {
    // Ignorar query malformada
  }
  return null;
};

/**
 * Resuelve la temporada efectiva priorizando:
 * 1) Query param ?season=christmas|none (si viene en URL)
 * 2) Preferencia manual en Controles ('christmas' | 'none')
 * 3) Detección automática en America/Mexico_City ('auto')
 */
export const resolveEffectiveSeason = ({ pref = 'auto', search = '', now = new Date() } = {}) => {
  const urlOverride = readSeasonUrlOverride(search);
  if (urlOverride) return urlOverride;
  if (pref === 'christmas' || pref === 'none') return pref;
  return resolveMexicoSeason(now);
};
