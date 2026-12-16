import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const scrollToTarget = () => {
        const target = document.getElementById(targetId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return true;
        }
        return false;
      };

      if (scrollToTarget()) return;

      let retryTimerId = null;
      const rafId = window.requestAnimationFrame(() => {
        if (!scrollToTarget()) {
          retryTimerId = window.setTimeout(scrollToTarget, 120);
        }
      });

      return () => {
        window.cancelAnimationFrame(rafId);
        if (retryTimerId) window.clearTimeout(retryTimerId);
      };
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash]);

  return null;
};

export default ScrollToTop;
