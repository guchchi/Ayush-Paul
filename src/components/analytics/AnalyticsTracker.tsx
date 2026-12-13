import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { initGA, trackPageView } from '../../lib/ga';

/**
 * Routes that should never be reported to Google Analytics: internal tooling and
 * authenticated dashboards would otherwise pollute public traffic reports.
 */
const EXCLUDED_PREFIXES = ['/admin', '/dashboard', '/dev'];

/**
 * Boots GA4 once and reports a `page_view` for every client-side navigation.
 * Must be rendered inside the router.
 */
export const AnalyticsTracker = () => {
  const location = useLocation();

  useEffect(() => {
    initGA();
  }, []);

  useEffect(() => {
    if (EXCLUDED_PREFIXES.some((prefix) => location.pathname.startsWith(prefix))) {
      return;
    }

    // Let the page's own effects update document.title before we read it.
    const frame = requestAnimationFrame(() => {
      trackPageView(location.pathname, document.title);
    });

    return () => cancelAnimationFrame(frame);
  }, [location.pathname]);

  return null;
};
