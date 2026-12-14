import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CommandPalette } from './CommandPalette';
import { SocialProofTicker } from '../components/ui/SocialProofTicker';
import { SmoothScrollProvider } from '../components/ui/motion/SmoothScroll';
import { isGitGlowHost as checkGitGlowHost } from '../lib/domain';

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout = ({ children }: MainLayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest('a');
      
      if (!anchor || !anchor.href || e.defaultPrevented || anchor.hasAttribute('download')) return;

      try {
        const url = new URL(anchor.href);
        const isInternal = url.origin === window.location.origin;
        const isExternal = !isInternal || anchor.target === '_blank';

        if (isExternal) {
          // Force external links to open if they have target="_blank"
          // This ensures they work even if some other logic tries to block them
          if (anchor.target === '_blank') {
            e.preventDefault();
            window.open(anchor.href, '_blank', 'noopener,noreferrer');
          }
          return;
        }

        // Handle Internal SPA Navigation
        e.preventDefault();
        const path = anchor.pathname + anchor.search + anchor.hash;
        
        if (anchor.hash && anchor.pathname === location.pathname) {
          const id = anchor.hash.substring(1);
          const element = document.getElementById(id);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth' });
            window.history.pushState(null, '', path);
          }
        } else {
          navigate(path);
        }
      } catch (err) {
        console.warn("Global click interceptor error:", err);
      }
    };

    document.addEventListener('click', handleGlobalClick, true); // Use capture phase
    return () => document.removeEventListener('click', handleGlobalClick, true);
  }, [navigate, location.pathname]);

  const isGitGlowPath =
    location.pathname === '/' ||
    location.pathname === '/404' ||
    location.pathname === '/badges' ||
    location.pathname.startsWith('/badges/') ||
    location.pathname === '/how-it-works' ||
    location.pathname === '/learn' ||
    location.pathname === '/privacy' ||
    location.pathname === '/terms' ||
    location.pathname === '/engine' ||
    location.pathname.startsWith('/blueprints/gitglow');

  const isGitGlowHost = typeof window !== 'undefined' && checkGitGlowHost();
  const isGitGlowPage =
    typeof window === 'undefined' ? isGitGlowPath : isGitGlowHost || location.pathname.startsWith('/blueprints/gitglow');

  return (
    <SmoothScrollProvider>
      {!isGitGlowPage && <CommandPalette />}
      {!isGitGlowPage && import.meta.env.VITE_FEATURE_FLAG_SOCIAL_PROOF === 'true' && <SocialProofTicker />}
      <Navbar />
      
      <main className="w-full relative z-[10]">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ 
              duration: 0.6, 
              ease: [0.22, 1, 0.36, 1] 
            }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
      
      {!isGitGlowPage && <Footer />}
    </SmoothScrollProvider>
  );
};
