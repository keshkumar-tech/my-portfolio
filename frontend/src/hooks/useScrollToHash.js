import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Scrolls to and briefly highlights the element matching the URL hash
 * (e.g. coming from a Home page card link like /projects#project-5).
 * Call this after your list data has loaded, passing the loaded list as
 * a dependency so it waits for the DOM elements to actually exist.
 */
export default function useScrollToHash(dependency) {
  const location = useLocation();
  const [highlightId, setHighlightId] = useState(null);

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace('#', '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightId(id);
      const timer = setTimeout(() => setHighlightId(null), 2000);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.hash, dependency]);

  return highlightId;
}