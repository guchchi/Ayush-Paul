import { SITE_BRAND, SITE_URL } from './site';

export const defaultSEO = {
  siteName: SITE_BRAND.name,
  title: SITE_BRAND.defaultTitle,
  description: SITE_BRAND.defaultDescription,
  keywords: SITE_BRAND.defaultKeywords,
  image: SITE_BRAND.defaultImage,
  url: `${SITE_URL}/`,
};
