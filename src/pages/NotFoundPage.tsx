import React from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { Home, ArrowLeft, Ghost } from 'lucide-react';
import { useSEO } from '../hooks/useSEO';
import { IS_GITGLOW_SITE } from '../config/site';
import { getCanonicalUrl } from '../lib/domain';
import { MagneticButton } from '../components/ui/MagneticButton';

export const NotFoundPage = () => {
  useSEO({
    title: IS_GITGLOW_SITE
      ? "404 — Page Not Found | GitGlow"
      : "404 — Page Not Found | Ayush Paul",
    description: IS_GITGLOW_SITE
      ? "The page you are looking for does not exist or has been moved. Return to GitGlow to scan your GitHub profile."
      : "The page you are looking for does not exist or has been moved. Return to Ayush Paul's portfolio.",
    url: getCanonicalUrl('/404'),
    noindex: true,
  });
  return (
    <div className="min-h-screen bg-[#0a0e14] flex items-center justify-center p-6 overflow-hidden relative text-[#eef2f7]">
      {/* Background Decor */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-[#D7FF36]/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-emerald-500/10 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-2xl w-full text-center relative z-10 space-y-10">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="relative inline-block"
        >
          <div className="text-[10rem] md:text-[15rem] font-display font-black text-white/[0.06] leading-none select-none">
            404
          </div>
          <motion.div 
            animate={{ 
              y: [0, -16, 0],
              rotate: [0, 5, -5, 0]
            }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[#D7FF36]"
          >
            <Ghost size={96} strokeWidth={1.5} className="drop-shadow-sm" />
          </motion.div>
        </motion.div>

        <div className="space-y-4">
          <motion.h1 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-3xl md:text-5xl font-extrabold tracking-tight text-[#eef2f7]"
          >
            Page Not <span className="text-[#D7FF36]">Found</span>
          </motion.h1>
          <motion.p 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-[#8B949E] text-base md:text-lg font-medium max-w-md mx-auto"
          >
            {IS_GITGLOW_SITE
              ? 'The URL you entered does not exist or has been moved. Return to GitGlow to scan your GitHub achievements.'
              : 'The URL you entered does not exist or has been moved. Return to the home page to explore blueprints and engineering systems.'}
          </motion.p>
        </div>

        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <MagneticButton>
            <Link 
              to="/" 
              className="flex items-center gap-2.5 px-7 py-3 bg-[#D7FF36] hover:bg-[#cbf42e] text-[#0D1117] rounded-full font-bold text-xs uppercase tracking-wider transition-all shadow-sm h-11"
            >
              <Home size={14} /> Return Home
            </Link>
          </MagneticButton>
          
          <button 
            onClick={() => window.history.back()}
            className="flex items-center gap-2 px-6 py-3 text-[#8B949E] hover:text-[#eef2f7] transition-colors text-xs font-bold uppercase tracking-wider cursor-pointer bg-white/[0.04] border border-white/10 rounded-full h-11"
          >
            <ArrowLeft size={14} /> Go Back
          </button>
        </motion.div>
      </div>

      {/* Subtle Grid Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.04)_1px,transparent_0)] bg-[size:40px_40px] pointer-events-none" />
    </div>
  );
};

export default NotFoundPage;
