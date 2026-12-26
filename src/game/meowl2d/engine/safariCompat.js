/**
 * Polyfill mínimo para Array.prototype.at (usado internamente por KAPLAY v3001;
 * Safari iOS 15.0–15.3 no lo incluye nativamente).
 */
export const ensureSafari15Compatibility = () => {
  if (typeof Array.prototype.at !== 'function') {
    Object.defineProperty(Array.prototype, 'at', {
      value(index) {
        const len = this.length >>> 0;
        const rel = Number(index) || 0;
        const k = rel >= 0 ? rel : len + rel;
        if (k < 0 || k >= len) return undefined;
        return this[k];
      },
      writable: true,
      enumerable: false,
      configurable: true,
    });
  }
};

/**
 * Detecta iOS / dispositivos móviles para fijar pixelDensity: 1
 * y activar viewport fullscreen automático en móviles.
 */
export const isMobileOrIOSDevice = () => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
  const isMobile = /Android|webOS|Mobile|Opera Mini|IEMobile/i.test(ua);
  const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 1024;
  return isIOS || isMobile || isSmallScreen;
};
