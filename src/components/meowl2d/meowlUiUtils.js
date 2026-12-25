const intFmt = new Intl.NumberFormat('es-MX');

export const fmtNum = (val) => {
  if (val === null || val === undefined || val === '') return '0';
  const n = Number(val);
  return Number.isFinite(n) ? intFmt.format(n) : String(val);
};

export const TOUCH_LOCK_STYLE = {
  touchAction: 'none',
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTouchCallout: 'none',
};

export const THEME_OPTIONS = [
  { id: 'auto', label: 'Auto', icon: 'schedule' },
  { id: 'morning', label: 'Mañana', icon: 'wb_twilight' },
  { id: 'day', label: 'Día', icon: 'light_mode' },
  { id: 'sunset', label: 'Atardecer', icon: 'wb_sunny' },
  { id: 'night', label: 'Noche', icon: 'dark_mode' },
];

export const SEASON_OPTIONS = [
  { id: 'auto', label: 'Auto (México)' },
  { id: 'christmas', label: 'Navidad' },
  { id: 'none', label: 'Normal' },
];

export const QUICK_CHAT_PRESETS = [
  '¡Hola Salvatierra!',
  '¿Vamos al Arcade?',
  '¡Felices fiestas!',
];
