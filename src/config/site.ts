export type SiteTarget = 'gitglow' | 'portfolio';

const rawTarget =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SITE_TARGET) ||
  (typeof process !== 'undefined' ? process.env.SITE_TARGET : undefined);

export const SITE_TARGET: SiteTarget = rawTarget === 'gitglow' ? 'gitglow' : 'portfolio';
export const IS_GITGLOW_SITE = SITE_TARGET === 'gitglow';

const rawSiteUrl =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_SITE_URL) ||
  (typeof process !== 'undefined' ? process.env.SITE_URL : undefined);

const DEFAULT_GITGLOW_URL = 'https://gitglow.in';
const DEFAULT_PORTFOLIO_URL = 'https://ayushpaul.vercel.app';

export const SITE_URL = (
  rawSiteUrl || (IS_GITGLOW_SITE ? DEFAULT_GITGLOW_URL : DEFAULT_PORTFOLIO_URL)
).replace(/\/+$/, '');

export const SITE_BRAND = IS_GITGLOW_SITE
  ? {
      name: 'GitGlow',
      shortName: 'GitGlow',
      defaultTitle: 'GitGlow — Free GitHub Badges Scanner & How to Claim Achievements (2026)',
      defaultDescription:
        'GitGlow helps students claim GitHub achievement badges. Scan any public GitHub profile free and claim Pull Shark, Quickdraw, YOLO, Pair Extraordinaire, and Galaxy Brain.',
      defaultKeywords:
        'gitglow, github badges, how to get github badges, github achievements, pull shark, quickdraw, yolo, pair extraordinaire, galaxy brain, starstruck',
      defaultImage: '/images/gitglow/og-gitglow.png',
    }
  : {
      name: 'PaulX',
      shortName: 'Ayush Paul',
      defaultTitle: 'Ayush Paul | AI Developer, Systems Builder & Digital Creator',
      defaultDescription:
        'Premium blueprints, AI automation workflows, and engineering systems for builders who ship.',
      defaultKeywords:
        'Ayush Paul, PaulX, Blueprint OS, AI Developer, Systems Builder, Full Stack Engineer, Automation Workflows',
      defaultImage: '/og-image.png',
    };
