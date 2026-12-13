/**
 * Google Analytics 4 (gtag.js) client.
 *
 * Configured entirely through `VITE_GA_ID` (a GA4 measurement ID like `G-XXXXXXX`).
 * When the variable is missing or malformed the whole module becomes a no-op, so the
 * app ships safely to environments where analytics is not configured.
 *
 * Behaviour:
 * - Loads gtag.js lazily, the first time an event is tracked (never during SSR).
 * - Consent Mode v2 defaults are derived from the stored `cookie-consent` preference
 *   and updated live when the user changes it in the cookie banner.
 * - Page views are sent manually (`send_page_view: false`) so SPA navigations are
 *   counted exactly once.
 * - Nothing is sent from `localhost`/`dev` unless `VITE_GA_DEBUG=true`, which keeps
 *   local development out of production reports.
 */

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const RAW_ID = (import.meta.env.VITE_GA_ID as string | undefined) ?? '';
export const GA_MEASUREMENT_ID = RAW_ID.trim();

const GA_ID_PATTERN = /^G-[A-Z0-9]{4,}$/i;

/** True when a usable `VITE_GA_ID` is present. */
export const isGaConfigured = GA_ID_PATTERN.test(GA_MEASUREMENT_ID);

const IS_DEV = import.meta.env.DEV;
const SEND_IN_DEV = import.meta.env.VITE_GA_DEBUG === 'true';

/** Where events actually go out. In dev we swallow them unless explicitly enabled. */
const isActive = () => isGaConfigured && (!IS_DEV || SEND_IN_DEV);

interface CookiePreferences {
  analytics?: boolean;
  [key: string]: unknown;
}

/**
 * Reads the analytics consent flag from the cookie banner preference.
 * Returns `null` when the visitor has not answered yet.
 */
const readConsent = (): boolean | null => {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem('cookie-consent');
    if (!stored) return null;
    const prefs = JSON.parse(stored) as CookiePreferences;
    return prefs.analytics !== false;
  } catch {
    return null;
  }
};

const consentPayload = (granted: boolean) => ({
  ad_storage: 'denied' as const,
  ad_user_data: 'denied' as const,
  ad_personalization: 'denied' as const,
  analytics_storage: granted ? ('granted' as const) : ('denied' as const),
});

let initialized = false;
let consentListenerAttached = false;

const ensureGtagStub = () => {
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
  }
  return window.gtag;
};

/**
 * Injects the gtag.js script and applies configuration. Safe to call repeatedly.
 */
export const initGA = (): void => {
  if (typeof window === 'undefined' || !isGaConfigured) return;

  if (!initialized) {
    initialized = true;

    const gtag = ensureGtagStub();

    // Consent Mode defaults must be pushed before a config/tag fires.
    const granted = readConsent() ?? true;
    gtag('consent', 'default', consentPayload(granted));

    if (!document.querySelector('script[data-ga4="gtag"]')) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
      script.dataset.ga4 = 'gtag';
      document.head.appendChild(script);
    }

    gtag('js', new Date());
    gtag('config', GA_MEASUREMENT_ID, {
      send_page_view: false,
      anonymize_ip: true,
    });
  }

  // React to cookie banner changes (accept / reject / preferences modal).
  if (!consentListenerAttached) {
    consentListenerAttached = true;
    window.addEventListener('cookie-consent-updated', (event) => {
      const detail = (event as CustomEvent<CookiePreferences>).detail;
      if (detail && typeof detail.analytics === 'boolean') {
        setAnalyticsConsent(detail.analytics);
      }
    });
  }
};

/** Updates Consent Mode at runtime when the visitor changes their preference. */
export const setAnalyticsConsent = (granted: boolean): void => {
  if (typeof window === 'undefined' || !isGaConfigured) return;
  ensureGtagStub()('consent', 'update', consentPayload(granted));
};

const send = (command: 'event' | 'set', name: string, params?: Record<string, unknown>) => {
  if (!isActive()) {
    if (IS_DEV && isGaConfigured) {
      console.info('[GA] (dev, not sent)', name, params ?? {});
    }
    return;
  }
  initGA();
  window.gtag!(command, name, params);
};

/** GA4 event names: letters/numbers/underscores, must start with a letter, max 40 chars. */
const normalizeEventName = (name: string): string => {
  const cleaned = name
    .trim()
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
  const safe = /^[a-z]/.test(cleaned) ? cleaned : `e_${cleaned}`;
  return safe.slice(0, 40) || 'event';
};

/**
 * Sends an SPA page view. Call this on every route change.
 */
export const trackPageView = (path: string, title?: string): void => {
  if (typeof window === 'undefined') return;

  const pagePath = path || window.location.pathname + window.location.search;
  send('event', 'page_view', {
    page_path: pagePath,
    page_location: `${window.location.origin}${pagePath}`,
    page_title: title || document.title,
  });
};

/**
 * Sends a custom GA4 event.
 */
export const trackGAEvent = (
  eventName: string,
  params?: Record<string, unknown>,
): void => {
  if (typeof window === 'undefined' || !eventName) return;
  send('event', normalizeEventName(eventName), params);
};
