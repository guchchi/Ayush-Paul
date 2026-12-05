import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { useDialogAccessibility } from '../../lib/gitglow/use-dialog-a11y';
import { 
  X, 
  Clock, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  ArrowRight, 
  Terminal, 
  ExternalLink,
  Lock,
  GitBranch,
  Sparkles,
  Share2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { GITHUB_BADGES } from '../../data/gitglow/github-badges';
import { Badge } from '../ui/badge';

interface GitGlowMissionDrawerProps {
  badgeId: string | null;
  isOpen: boolean;
  onClose: () => void;
  isLoggedIn: boolean;
  onLogin: () => void;
  onRunBot: (badgeId: string) => void;
  isRunningBot: boolean;
  botStep: string;
  isEarned: boolean;
  isProcessing: boolean;
}

export const GitGlowMissionDrawer: React.FC<GitGlowMissionDrawerProps> = ({
  badgeId,
  isOpen,
  onClose,
  isLoggedIn,
  onLogin,
  onRunBot,
  isRunningBot,
  botStep,
  isEarned,
  isProcessing,
}) => {
  // Sync URL query string when open
  useEffect(() => {
    if (isOpen && badgeId) {
      const url = new URL(window.location.href);
      url.searchParams.set('badge', badgeId);
      window.history.replaceState({}, '', url.toString());
    } else {
      const url = new URL(window.location.href);
      if (url.searchParams.has('badge')) {
        url.searchParams.delete('badge');
        window.history.replaceState({}, '', url.toString());
      }
    }
  }, [isOpen, badgeId]);

  // Lock background page scroll while drawer is open
  useEffect(() => {
    if (!isOpen || !badgeId) return;
    const scrollY = window.scrollY;
    const prevPosition = document.body.style.position;
    const prevTop = document.body.style.top;
    const prevLeft = document.body.style.left;
    const prevRight = document.body.style.right;
    const prevWidth = document.body.style.width;
    const prevOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.position = prevPosition;
      document.body.style.top = prevTop;
      document.body.style.left = prevLeft;
      document.body.style.right = prevRight;
      document.body.style.width = prevWidth;
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.scrollTo({ top: scrollY, behavior: 'instant' as ScrollBehavior });
    };
  }, [isOpen, badgeId]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  const drawerRef = useRef<HTMLDivElement>(null);
  useDialogAccessibility(isOpen && Boolean(badgeId), drawerRef, onClose);

  if (!isOpen || !badgeId) return null;

  const badge = GITHUB_BADGES.find((b) => b.id === badgeId) || {
    id: badgeId,
    name: badgeId.replace('-', ' ').toUpperCase(),
    image: '',
    tagline: 'Official GitHub Achievement',
    difficulty: 'Easy' as const,
    category: 'beginner' as const,
    status: 'obtainable' as const,
    statusLabel: 'Obtainable',
    isObtainable: true,
    isRecommendedStarter: true,
    howToGet: 'Perform qualified git activity on a public repository.',
    blueprintStrategy: 'Run automated 1-click sandbox repository events.',
    requirements: ['Perform verified git activity on a public repository.'],
    gotchas: ['Do not delete repository immediately after running.'],
  };

  return createPortal(
    <div
      data-lenis-prevent
      className="gitglow-theme fixed inset-0 z-[1100] overflow-hidden"
    >
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
      />

      {/* Drawer Container (Desktop: Right 460px Slide-in, Mobile: Bottom-Sheet 85%) */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 md:pl-10 pointer-events-none">
        <motion.div
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${badge.name} mission drawer`}
          tabIndex={-1}
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          className="pointer-events-auto w-screen max-w-md md:max-w-[460px] h-full min-h-0 bg-[#0d111a]/95 backdrop-blur-xl border-l border-white/12 shadow-2xl flex flex-col justify-between overflow-hidden"
        >
          {/* Header */}
          <div className="p-6 border-b border-white/10 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="size-12 rounded-full gitglow-medal-stage flex items-center justify-center shrink-0">
                <picture className="size-full flex items-center justify-center">
                  <source type="image/webp" srcSet={`/images/badges/${badge.id}.webp`} />
                  <img
                    src={`/images/badges/${badge.id}.png`}
                    alt={`GitHub ${badge.name} Achievement Badge`}
                    width={40}
                    height={40}
                    loading="lazy"
                    decoding="async"
                    className="size-10 object-contain drop-shadow-sm"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                    }}
                  />
                </picture>
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground font-heading">{badge.name}</h3>
                <span className="text-xs text-muted-foreground">{badge.difficulty} · ~2–5 Mins</span>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Close drawer"
              className="p-2 rounded-lg bg-secondary hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Drawer Body (Scrollable, overscroll-contained) */}
          <div className="p-6 overflow-y-auto overscroll-contain flex flex-col gap-6 flex-1 min-h-0 text-sm text-muted-foreground">
            
            {/* Tagline / Overview */}
            <div className="p-4 rounded-2xl bg-white/[0.035] border border-white/10">
              <div className="text-[11px] font-semibold text-primary uppercase tracking-wider mb-1">Objective</div>
              <p className="text-xs text-foreground font-normal leading-relaxed">{badge.tagline}</p>
            </div>

            {/* Qualification Rules */}
            <div className="flex flex-col gap-2">
              <h4 className="text-xs font-semibold text-foreground font-heading uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-primary" />
                <span>Qualification Requirements</span>
              </h4>
              <ul className="flex flex-col gap-1.5 text-xs">
                {badge.requirements.map((req, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Gotchas & Failure Modes */}
            <div className="flex flex-col gap-2">
              <h4 className="text-xs font-semibold text-amber-400 font-heading uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle className="size-4 text-amber-400" />
                <span>Common Gotchas</span>
              </h4>
              <ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                {badge.gotchas.map((gotcha, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-amber-400 font-bold">!</span>
                    <span>{gotcha}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* What the Bot Does (Full Transparency) */}
            <div className="p-4 rounded-xl bg-background border border-border flex flex-col gap-2">
              <h4 className="text-xs font-semibold text-foreground font-heading uppercase tracking-wider flex items-center gap-1.5">
                <GitBranch className="size-4 text-[var(--info)]" />
                <span>What The 1-Click Bot Does</span>
              </h4>
              <div className="flex flex-col gap-1.5 text-xs">
                <p className="text-xs text-muted-foreground font-normal">1. Creates a temporary public sandbox repo in your account.</p>
                <p className="text-xs text-muted-foreground font-normal">2. Stages standard RFC git commits / pull requests.</p>
                <p className="text-xs text-muted-foreground font-normal">3. Merges the branch cleanly and triggers GitHub&apos;s official event.</p>
                <p className="text-[11px] text-[var(--success)] font-normal pt-1">✓ Your existing repos, stars, and tokens are never touched.</p>
              </div>
            </div>

            {/* Live Bot Execution Log (If Running) */}
            {isRunningBot && (
              <div className="p-4 rounded-xl bg-background border border-primary/40 font-code text-xs flex flex-col gap-2">
                <div className="flex items-center justify-between text-primary font-semibold">
                  <span>Running Sandbox Automation...</span>
                  <div className="size-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
                <div className="text-muted-foreground text-[11px]">{botStep || 'Initializing GitHub API credentials...'}</div>
              </div>
            )}

            {/* Link to Dedicated SEO Guide Page */}
            <div className="pt-1">
              <Link
                to={`/blueprints/gitglow/engine?badge=${badge.id}`}
                className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
              >
                <span>Open in Engine workspace</span>
                <ExternalLink className="size-3.5" />
              </Link>
            </div>
          </div>

          {/* Drawer Footer (Sticky Primary Action) */}
          <div className="p-6 border-t border-border bg-card flex flex-col gap-3">
            {isEarned ? (
              <div className="flex flex-col gap-2">
                <Badge variant="success" className="w-full py-2.5 justify-center text-xs font-medium rounded-xl">
                  Achievement Already On Your Profile ✓
                </Badge>
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.share) {
                      navigator.share({
                        title: `I unlocked the ${badge.name} badge on GitHub!`,
                        text: `Check out my GitHub achievements on GitGlow:`,
                        url: window.location.href,
                      }).catch(() => {});
                    } else {
                      navigator.clipboard.writeText(window.location.href);
                      alert('Share link copied to clipboard!');
                    }
                  }}
                  className="w-full py-3 rounded-xl bg-secondary hover:bg-accent border border-border text-foreground font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Share2 className="size-4" />
                  <span>Share Achievement Card</span>
                </button>
              </div>
            ) : isProcessing ? (
              <Badge variant="info" className="w-full py-2.5 justify-center text-xs font-medium rounded-xl animate-pulse">
                Action Completed! Waiting for GitHub indexing (hours to days).
              </Badge>
            ) : !isLoggedIn ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={onLogin}
                  className="w-full py-3.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <span>Connect GitHub to Claim</span>
                  <ArrowRight className="size-4" />
                </button>
                <div className="text-[11px] leading-relaxed text-muted-foreground text-center">
                  By connecting, you agree to our{' '}
                  <Link
                    to={
                      typeof window !== 'undefined' &&
                      (window.location.hostname === 'gitglow.in' ||
                        window.location.hostname === 'www.gitglow.in')
                        ? '/privacy'
                        : '/blueprints/gitglow/privacy'
                    }
                    onClick={onClose}
                    className="text-foreground underline underline-offset-2 hover:text-primary"
                  >
                    Privacy Policy
                  </Link>
                  . GitGlow only touches one sandbox repo in your account.{' '}
                  <Link
                    to={
                      typeof window !== 'undefined' &&
                      (window.location.hostname === 'gitglow.in' ||
                        window.location.hostname === 'www.gitglow.in')
                        ? '/learn'
                        : '/blueprints/gitglow/learn'
                    }
                    onClick={onClose}
                    className="text-primary hover:underline whitespace-nowrap"
                  >
                    Learn more →
                  </Link>
                </div>
              </div>
            ) : (
              <Link
                to={`/blueprints/gitglow/engine?badge=${badge.id}`}
                onClick={onClose}
                className="w-full py-3.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <span>Claim {badge.name} in 1-Click</span>
                <ArrowRight className="size-4" />
              </Link>
            )}

            {/* CLI Manual Fallback Link */}
            <div className="text-center">
              <Link
                to={`/blueprints/gitglow/engine?badge=${badge.id}`}
                onClick={onClose}
                className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
              >
                Prefer using the terminal? Open Interactive CLI Engine →
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </div>,
    document.body
  );
};
