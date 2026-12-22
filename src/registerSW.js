/**
 * Registro limpio del Service Worker con autoUpdate en producción.
 */
export const registerServiceWorker = () => {
  if (!import.meta.env.PROD) return;
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((registration) => {
        // Revisa actualizaciones automáticamente al volver a primer plano
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            registration.update().catch(() => {});
          }
        });
      })
      .catch(() => {
        // Fallo silencioso en entornos restringidos (ej. navegación privada estricta)
      });
  });
};
