import React, { createContext, useContext } from 'react';
import { IS_GITGLOW_SITE } from '../config/site';

export interface SEOData {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  noindex?: boolean;
  schema?: Record<string, any>;
}

export type SSRHostType = 'gitglow' | 'portfolio';

export interface SEOContextType {
  isClient: boolean;
  seoData: SEOData | null;
  ssrHost?: SSRHostType;
}

export const SEOContext = createContext<SEOContextType | null>(null);

export const SEOProvider: React.FC<{
  children: React.ReactNode;
  isClient?: boolean;
  contextData?: SEOContextType;
  ssrHost?: SSRHostType;
}> = ({
  children,
  isClient = true,
  contextData,
  ssrHost,
}) => {
  // If contextData is provided (SSR), use it. Otherwise create a dummy one for client
  const value = contextData || { isClient, seoData: null, ssrHost };
  return (
    <SEOContext.Provider value={value}>
      {children}
    </SEOContext.Provider>
  );
};

export const useIsGitGlowHost = (): boolean => {
  const context = useContext(SEOContext);
  if (IS_GITGLOW_SITE || context?.ssrHost === 'gitglow') return true;
  if (typeof window !== 'undefined') {
    return (
      window.location.hostname === 'gitglow.in' ||
      window.location.hostname === 'www.gitglow.in'
    );
  }
  return false;
};
