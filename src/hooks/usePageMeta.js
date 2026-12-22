import { useEffect } from 'react';

const SITE_ORIGIN = 'https://niklan.org';

const upsertMeta = (selector, attributes) => {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement('meta');
    document.head.appendChild(element);
  }
  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value);
  });
};

const upsertCanonical = (href) => {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
};

/**
 * Actualiza dinámicamente document.title, meta[name="description"],
 * link[rel="canonical"] y OpenGraph/Twitter en navegación SPA.
 */
export const usePageMeta = ({ title, description, canonicalPath = '/' }) => {
  useEffect(() => {
    const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
    const canonicalUrl = `${SITE_ORIGIN}${normalizedPath}`;

    if (title) {
      document.title = title;
      upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title });
      upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title });
    }

    if (description) {
      upsertMeta('meta[name="description"]', { name: 'description', content: description });
      upsertMeta('meta[property="og:description"]', {
        property: 'og:description',
        content: description,
      });
      upsertMeta('meta[name="twitter:description"]', {
        name: 'twitter:description',
        content: description,
      });
    }

    upsertCanonical(canonicalUrl);
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
  }, [title, description, canonicalPath]);
};
