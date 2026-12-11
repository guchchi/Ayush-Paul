import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  X,
  ExternalLink,
  Sparkles,
  ArrowRight,
  Check,
} from 'lucide-react';
import { GitHubBadge } from '../../data/gitglow/github-badges';
import { BadgePedagogy } from '../../data/gitglow/badge-curriculum';
import { BadgeCurriculumView } from '../../pages/blueprints/gitglow/BadgeCurriculumView';
import { useGitGlowStore } from '../../lib/gitglow/gitglow-store';
import { isGitGlowHost } from '../../lib/domain';

interface BadgeLearningModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeBadge: GitHubBadge;
  pedagogy?: BadgePedagogy;
  onGoToExecution: () => void;
}

export const BadgeLearningModal: React.FC<BadgeLearningModalProps> = ({
  isOpen,
  onClose,
  activeBadge,
  pedagogy,
  onGoToExecution,
}) => {
  const { isBadgeOwned } = useGitGlowStore();
  const isOwned = isBadgeOwned(activeBadge.id);

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleOpenStandaloneTab = () => {
    const learnPath = isGitGlowHost()
      ? `/learn?badge=${activeBadge.id}`
      : `/blueprints/gitglow/learn?badge=${activeBadge.id}`;
    window.open(learnPath, '_blank');
  };

  return (
    <AnimatePresence>
      <div
        data-lenis-prevent
        className="gitglow-theme fixed inset-0 z-[1100] flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 14 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-4xl max-h-[90vh] rounded-3xl bg-[#0d111a]/95 backdrop-blur-xl border border-white/14 shadow-[0_24px_60px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden text-left"
        >
          {/* Dark Glass Header Bar */}
          <div className="px-5 sm:px-6 py-4 border-b border-white/10 bg-white/[0.03] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-10 rounded-full gitglow-medal-stage p-1.5 flex items-center justify-center shrink-0">
                <img
                  src={activeBadge.image}
                  alt={activeBadge.name}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-extrabold text-foreground truncate">
                    {activeBadge.name} · Visual Simulator
                  </h3>
                  {isOwned ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[9.5px] font-code font-bold uppercase flex items-center gap-1">
                      <Check size={9} strokeWidth={3} />
                      Live
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30 text-[10px] font-code font-bold uppercase">
                      Interactive Guide
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  Visual flow, core rules &amp; quick check
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleOpenStandaloneTab}
                title="Open in a dedicated tab"
                className="h-8 px-3 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 text-foreground text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="hidden sm:inline">Full Page</span>
                <ExternalLink size={12} />
              </button>

              <button
                type="button"
                onClick={onClose}
                className="size-8 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/12 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6">
            {pedagogy ? (
              <BadgeCurriculumView
                pedagogy={pedagogy}
                onGoToExecution={() => {
                  onClose();
                  onGoToExecution();
                }}
              />
            ) : (
              <div className="p-12 text-center text-xs text-muted-foreground space-y-3">
                <BookOpen size={28} className="mx-auto text-muted-foreground/60" />
                <p>Interactive simulator for {activeBadge.name} is being prepared.</p>
              </div>
            )}
          </div>

          {/* Sticky Dark Glass Footer */}
          <div className="px-5 sm:px-6 py-3.5 border-t border-white/10 bg-white/[0.02] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Sparkles size={14} className="text-primary shrink-0" />
              <span className="hidden sm:inline">Ready to run this for real?</span>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToExecution();
              }}
              className="h-9 px-5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Open Live Engine</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
