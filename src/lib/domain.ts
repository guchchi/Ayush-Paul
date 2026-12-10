import { IS_GITGLOW_SITE, SITE_URL } from '../config/site';

/**
 * Domain handling utility isolated per deployment target (SITE_TARGET).
 * Project A (SITE_TARGET=gitglow):   https://gitglow.in
 * Project B (SITE_TARGET=portfolio): https://ayushpaul.vercel.app (or SITE_URL override)
 */
export const DOMAINS = {
  PRIMARY: SITE_URL,
  GITGLOW: 'https://gitglow.in',
  PORTFOLIO: 'https://ayushpaul.vercel.app',
};

/**
 * Gets the current base URL based on the environment.
 * Use this for dynamic logic that needs the current origin.
 */
export const getCurrentOrigin = () => {
  if (typeof window === 'undefined') return SITE_URL;
  return window.location.origin;
};

/**
 * Normalizes a path to an absolute URL on the active project's canonical domain.
 */
export const getCanonicalUrl = (path: string = '') => {
  if (!path) return `${SITE_URL}/`;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${cleanPath}`;
};

/**
 * Returns true when running under the GitGlow deployment target.
 */
export const isPrimaryDomain = () => {
  return IS_GITGLOW_SITE;
};

/**
 * Detects if the current domain is a Vercel preview or backup domain.
 */
export const isVercelDomain = () => {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.endsWith('.vercel.app');
};
