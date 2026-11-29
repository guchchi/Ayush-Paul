import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Lock,
  ExternalLink,
  Search,
  FolderGit2,
  GitPullRequest,
  Github,
  ArrowRight,
  MousePointer2,
  Pause,
  Play,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { EASING, DURATION } from '../../lib/motion-presets';

interface WalkthroughStep {
  id: number;
  number: string;
  tag: string;
  title: string;
  description: string;
  ctaLabel: string;
}

const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: 0,
    number: '01',
    tag: '3-Sec Audit',
    title: 'Scan Any Public GitHub Profile',
    description:
      'Enter your GitHub handle. GitGlow reads public profile APIs to detect which achievements you already own and which ones are claimable.',
    ctaLabel: 'Try live audit above ↑',
  },
  {
    id: 1,
    number: '02',
    tag: 'Isolated Sandbox',
    title: 'Spin Up a Clean Temporary Repo',
    description:
      'Click Claim It on any badge. GitGlow isolates all git activity inside a fresh gitglow-sandbox repository — your real projects stay untouched.',
    ctaLabel: 'Inspect security docs →',
  },
  {
    id: 2,
    number: '03',
    tag: 'Verified Unlock',
    title: 'Execute Real Git Events & Earn',
    description:
      'Genuine branches, merged pull requests, or co-authored commits run seamlessly. GitHub’s own backend verifies the event and awards your badge.',
    ctaLabel: 'See badge tracks ↑',
  },
];

const STEP_DURATION_MS = 4800;

export const GitGlowTrustSection: React.FC = () => {
  const [activeStep, setActiveStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isHovering, setIsHovering] = useState<boolean>(false);

  // Auto-cycle steps seamlessly unless paused or hovered by user
  useEffect(() => {
    if (!isPlaying || isHovering) return;

    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % WALKTHROUGH_STEPS.length);
    }, STEP_DURATION_MS);

    return () => window.clearInterval(timer);
  }, [isPlaying, isHovering]);

  const handleSelectStep = (idx: number) => {
    setActiveStep(idx);
  };

  return (
    <section
      id="trust"
      className="relative overflow-hidden scroll-mt-20 sm:scroll-mt-24 py-16 md:py-24 bg-background text-foreground border-t border-border/40"
    >
      {/* Subtle Ambient Light Orbs for Glassmorphism Depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-12 right-[4%] w-[560px] h-[420px] rounded-full opacity-70 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 55% 45%, oklch(0.895 0.165 122 / 0.15) 0%, oklch(0.895 0.165 122 / 0.04) 48%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 left-[6%] w-[480px] h-[340px] rounded-full opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 45% 55%, oklch(0.62 0.16 250 / 0.12) 0%, transparent 72%)',
        }}
      />

      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col gap-10">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/25 text-[10px] font-bold uppercase tracking-[0.2em] w-fit">
              <ShieldCheck className="size-3" />
              <span>How It Works</span>
            </span>
            <h2 className="text-3xl sm:text-[36px] lg:text-[42px] font-extrabold font-heading tracking-tight text-foreground leading-[1.1]">
              Watch GitGlow{' '}
              <span className="font-editorial-serif italic font-normal text-primary">
                Work Live
              </span>
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground font-normal leading-relaxed">
              Interactive walkthrough: click any step on the left to inspect how badges are
              audited, isolated, and verified in seconds.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-end">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/12 text-xs font-semibold text-foreground/85 transition-colors cursor-pointer"
            >
              {isPlaying ? <Pause className="size-3.5 text-primary" /> : <Play className="size-3.5 text-primary" />}
              <span>{isPlaying ? 'Pause loop' : 'Resume loop'}</span>
            </button>
          </div>
        </div>

        {/* Interactive Split Walkthrough (Block A: Steps · Block B: Looping Animated Canvas) */}
        <div
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
        >
          {/* BLOCK A (5 Cols): Typebot-Style Clickable Walkthrough Accordion */}
          <div className="lg:col-span-5 flex flex-col gap-3.5 justify-between">
            <div className="flex flex-col gap-3">
              {WALKTHROUGH_STEPS.map((step, index) => {
                const isActive = activeStep === index;

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => handleSelectStep(index)}
                    className={`group relative overflow-hidden text-left w-full p-5 rounded-2xl border transition-[transform,border-color,background-color,box-shadow] duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isActive
                        ? 'gitglow-glass-panel border-primary/55 shadow-[0_18px_40px_-16px_rgba(209,243,77,0.18)]'
                        : 'bg-white/[0.02] hover:bg-white/[0.045] border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex items-center justify-center size-7 rounded-lg font-code text-xs font-bold transition-colors ${
                            isActive
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-white/[0.06] text-muted-foreground group-hover:text-foreground'
                          }`}
                        >
                          {step.number}
                        </span>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-primary/90">
                          {step.tag}
                        </span>
                      </div>

                      {isActive && (
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-code uppercase tracking-wider text-primary">
                          <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                          Playing
                        </span>
                      )}
                    </div>

                    <h3
                      className={`mt-3 text-base sm:text-lg font-bold font-heading tracking-tight transition-colors ${
                        isActive ? 'text-foreground' : 'text-foreground/80 group-hover:text-foreground'
                      }`}
                    >
                      {step.title}
                    </h3>

                    <AnimatePresence initial={false}>
                      {isActive && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: DURATION.NORMAL, ease: EASING.PREMIUM }}
                          className="overflow-hidden"
                        >
                          <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                            {step.description}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Auto-advance step timer progress bar */}
                    {isActive && (
                      <div className="mt-4 h-0.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <motion.div
                          key={`progress-${activeStep}-${isPlaying}-${isHovering}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: isPlaying && !isHovering ? 1 : 0.35 }}
                          transition={{
                            duration: isPlaying && !isHovering ? STEP_DURATION_MS / 1000 : 0.3,
                            ease: 'linear',
                          }}
                          style={{ transformOrigin: 'left center' }}
                          className="h-full bg-primary"
                        />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Concise Safety Anchor Bar */}
            <div className="px-4 py-3 rounded-2xl bg-white/[0.025] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="size-3.5 text-primary shrink-0" />
                <span>Zero password · Revoke OAuth anytime</span>
              </span>
              <a
                href="https://github.com/settings/applications"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline inline-flex items-center gap-1 font-semibold"
              >
                <span>GitHub Settings</span>
                <ExternalLink className="size-3" />
              </a>
            </div>
          </div>

          {/* BLOCK B (7 Cols): Live Looping Motion Stage + Animated Cursor (Synthesia / Autorouter vibe) */}
          <Card className="lg:col-span-7 relative overflow-hidden rounded-3xl bg-transparent gitglow-glass-panel p-0 gap-0 min-h-[420px] sm:min-h-[450px] flex flex-col justify-between">
            {/* Subtle Studio Window Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-black/25">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-rose-500/75" />
                  <span className="size-2.5 rounded-full bg-amber-500/75" />
                  <span className="size-2.5 rounded-full bg-emerald-500/75" />
                </div>
                <span className="ml-2 px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-[11px] font-code text-muted-foreground">
                  gitglow.app/sandbox · interactive preview
                </span>
              </div>

              {/* Quick Step Dots */}
              <div className="flex items-center gap-1.5">
                {WALKTHROUGH_STEPS.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectStep(i)}
                    aria-label={`Preview step ${s.number}: ${s.title}`}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      activeStep === i ? 'w-6 bg-primary' : 'w-2 bg-white/20 hover:bg-white/40'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Interactive Motion Viewport */}
            <div className="relative flex-1 p-5 sm:p-8 flex items-center justify-center overflow-hidden">
              {/* Subtle Radial Mesh Background Inside Stage */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-70"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.06) 1px, transparent 0)',
                  backgroundSize: '28px 28px',
                }}
              />

              <AnimatePresence mode="wait">
                {activeStep === 0 && (
                  <motion.div
                    key="scene-scan"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35, ease: EASING.PREMIUM }}
                    className="relative w-full max-w-lg flex flex-col gap-5 z-10"
                  >
                    {/* Animated Search Input Bar */}
                    <div className="relative p-2 pl-4 rounded-full bg-background/90 border border-white/15 shadow-xl flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Github className="size-4 text-primary shrink-0" />
                        <motion.span
                          initial={{ opacity: 0.5 }}
                          animate={{ opacity: [0.55, 1, 1] }}
                          transition={{ duration: 1.4, times: [0, 0.3, 1] }}
                          className="font-code text-xs sm:text-sm text-foreground truncate"
                        >
                          github.com/
                          <span className="text-primary font-semibold">torvalds</span>
                        </motion.span>
                      </div>

                      <motion.div
                        animate={{
                          scale: [1, 0.94, 1],
                          boxShadow: [
                            '0 0 0px rgba(209,243,77,0)',
                            '0 0 24px rgba(209,243,77,0.55)',
                            '0 0 12px rgba(209,243,77,0.2)',
                          ],
                        }}
                        transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.2 }}
                        className="px-4 h-9 rounded-full bg-primary text-primary-foreground font-bold text-[11px] uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0"
                      >
                        <Search className="size-3.5" />
                        <span>Check</span>
                      </motion.div>

                      {/* Looping Auto Cursor clicking CHECK */}
                      <motion.div
                        aria-hidden="true"
                        initial={{ x: -80, y: 46, opacity: 0 }}
                        animate={{
                          x: [-80, 0, 0, -30],
                          y: [46, 8, 8, 28],
                          scale: [1, 1, 0.85, 1],
                          opacity: [0, 1, 1, 0.85],
                        }}
                        transition={{
                          duration: 3.4,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="pointer-events-none absolute right-6 top-6 z-30 flex items-center"
                      >
                        <span className="absolute -inset-2 rounded-full bg-primary/35 animate-ping" />
                        <MousePointer2 className="size-5 text-white fill-black drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]" />
                      </motion.div>
                    </div>

                    {/* Staggered Audit Output Results */}
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        {
                          name: 'Pull Shark',
                          img: '/images/badges/pull-shark.webp',
                          status: 'Earned',
                          earned: true,
                        },
                        {
                          name: 'Quickdraw',
                          img: '/images/badges/quickdraw.webp',
                          status: 'Claimable',
                          earned: false,
                        },
                        {
                          name: 'YOLO',
                          img: '/images/badges/yolo.webp',
                          status: 'Claimable',
                          earned: false,
                        },
                      ].map((item, idx) => (
                        <motion.div
                          key={item.name}
                          initial={{ opacity: 0, y: 14, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ delay: 0.35 + idx * 0.18, duration: 0.4, ease: EASING.PREMIUM }}
                          className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col items-center text-center gap-2"
                        >
                          <img
                            src={item.img}
                            alt={item.name}
                            className={`size-11 object-contain ${item.earned ? 'opacity-100' : 'opacity-75 grayscale-[20%]'}`}
                          />
                          <div className="text-xs font-bold text-foreground font-heading">
                            {item.name}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                              item.earned
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
                                : 'bg-primary/15 text-primary border-primary/30'
                            }`}
                          >
                            {item.status}
                          </span>
                        </motion.div>
                      ))}
                    </div>

                    {/* Live Audit Score Output Bar */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.85, duration: 0.4 }}
                      className="px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs"
                    >
                      <span className="text-muted-foreground">Public API check completed</span>
                      <span className="font-code text-primary font-bold">2 Claimable Found</span>
                    </motion.div>
                  </motion.div>
                )}

                {activeStep === 1 && (
                  <motion.div
                    key="scene-sandbox"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35, ease: EASING.PREMIUM }}
                    className="relative w-full max-w-lg flex flex-col gap-5 z-10"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center relative">
                      {/* Existing Real Repos (Protected) */}
                      <div className="p-4 rounded-2xl bg-white/[0.025] border border-white/10 flex flex-col gap-2.5 opacity-80">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                          <span>Your Existing Repos</span>
                          <Lock className="size-3.5 text-emerald-400" />
                        </div>
                        {['company-webapp', 'portfolio-v2'].map((repo) => (
                          <div
                            key={repo}
                            className="px-3 py-2 rounded-lg bg-background/70 border border-white/5 flex items-center justify-between text-xs font-code"
                          >
                            <span className="text-muted-foreground truncate">{repo}</span>
                            <span className="text-[10px] text-emerald-400 font-sans font-semibold">
                              Untouched
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Isolated Sandbox Target Node */}
                      <motion.div
                        animate={{
                          borderColor: [
                            'rgba(209,243,77,0.3)',
                            'rgba(209,243,77,0.75)',
                            'rgba(209,243,77,0.3)',
                          ],
                        }}
                        transition={{ duration: 2.6, repeat: Infinity }}
                        className="relative p-4 rounded-2xl bg-primary/[0.07] border border-primary/50 flex flex-col gap-3 shadow-[0_0_32px_rgba(209,243,77,0.12)]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground font-code">
                            <FolderGit2 className="size-4 text-primary" />
                            gitglow-sandbox
                          </span>
                          <Badge variant="outline" className="text-[10px] border-primary/40 text-primary">
                            Isolated
                          </Badge>
                        </div>

                        <p className="text-[11px] text-muted-foreground leading-snug">
                          Dedicated public repo for 1-click PRs &amp; badge commits. Delete anytime.
                        </p>

                        <motion.div
                          animate={{ scale: [1, 0.96, 1] }}
                          transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 0.8 }}
                          className="h-8 px-3 rounded-full bg-primary text-primary-foreground text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
                        >
                          <Sparkles className="size-3" />
                          <span>Stage Safe Sandbox</span>
                        </motion.div>

                        {/* Animated Cursor hovering/clicking Stage Safe Sandbox */}
                        <motion.div
                          aria-hidden="true"
                          initial={{ x: -30, y: 40, opacity: 0 }}
                          animate={{
                            x: [-30, 8, 8, -10],
                            y: [40, 4, 4, 24],
                            scale: [1, 1, 0.86, 1],
                            opacity: [0, 1, 1, 0.8],
                          }}
                          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                          className="pointer-events-none absolute right-8 bottom-3 z-30"
                        >
                          <span className="absolute -inset-2 rounded-full bg-primary/35 animate-ping" />
                          <MousePointer2 className="size-5 text-white fill-black drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]" />
                        </motion.div>
                      </motion.div>
                    </div>

                    {/* OAuth Scopes Bar */}
                    <div className="px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Scope boundary</span>
                      <span className="font-code text-emerald-300">Zero access to existing code</span>
                    </div>
                  </motion.div>
                )}

                {activeStep === 2 && (
                  <motion.div
                    key="scene-unlock"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35, ease: EASING.PREMIUM }}
                    className="relative w-full max-w-lg flex flex-col gap-5 z-10"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                      {/* Left: Clean Git Execution Stream */}
                      <div className="sm:col-span-7 p-4 rounded-2xl bg-black/45 border border-white/10 font-code text-[11px] flex flex-col gap-2">
                        <div className="flex items-center gap-1.5 text-muted-foreground pb-1.5 border-b border-white/10">
                          <Terminal className="size-3.5 text-primary" />
                          <span>sandbox-events.log</span>
                        </div>
                        <motion.div
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.1 }}
                          className="text-foreground/90"
                        >
                          <span className="text-primary">$</span> git checkout -b feat/quickdraw
                        </motion.div>
                        <motion.div
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.3 }}
                          className="text-foreground/90"
                        >
                          <span className="text-primary">$</span> gh issue close #1 (14s)
                        </motion.div>
                        <motion.div
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.55 }}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/25 text-emerald-300"
                        >
                          ✓ GitHub indexed &amp; verified event
                        </motion.div>
                      </div>

                      {/* Right: Official Badge Unlock Reveal */}
                      <motion.div
                        initial={{ scale: 0.92, opacity: 0.6 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.65, duration: 0.45, ease: EASING.BOUNCE }}
                        className="sm:col-span-5 relative p-4 rounded-2xl bg-primary/[0.08] border border-primary/60 flex flex-col items-center text-center gap-2.5 shadow-[0_14px_34px_-10px_rgba(209,243,77,0.28)]"
                      >
                        <div className="relative size-16 rounded-full gitglow-medal-stage flex items-center justify-center">
                          <img
                            src="/images/badges/quickdraw.webp"
                            alt="Quickdraw badge unlocked"
                            className="size-13 object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.6)]"
                          />
                          <span className="absolute -top-0.5 -right-0.5 size-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow">
                            <CheckCircle2 className="size-3.5" />
                          </span>
                        </div>
                        <div className="text-sm font-extrabold font-heading text-foreground">
                          Quickdraw
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                          Unlocked · +15 pts
                        </span>

                        {/* Animated Cursor resting/clicking on unlocked badge */}
                        <motion.div
                          aria-hidden="true"
                          initial={{ x: 40, y: 30, opacity: 0 }}
                          animate={{
                            x: [40, 0, 0],
                            y: [30, 0, 0],
                            scale: [1, 1, 0.88],
                            opacity: [0, 1, 1],
                          }}
                          transition={{ duration: 2.8, repeat: Infinity, repeatDelay: 0.6 }}
                          className="pointer-events-none absolute right-5 bottom-4 z-30"
                        >
                          <MousePointer2 className="size-5 text-white fill-black drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]" />
                        </motion.div>
                      </motion.div>
                    </div>

                    <div className="px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Official GitHub Badge</span>
                      <span className="font-code text-primary font-semibold">Appears permanently on profile</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Canvas Bottom Footer Bar */}
            <div className="px-5 py-3 border-t border-white/10 bg-black/20 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <GitPullRequest className="size-3.5 text-primary" />
                <span>Step {WALKTHROUGH_STEPS[activeStep].number} of 03</span>
              </span>
              <Link
                to="/blueprints/gitglow/how-it-works"
                className="text-primary hover:underline inline-flex items-center gap-1 font-semibold"
              >
                <span>Full Security Architecture</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </Card>
        </div>

        {/* Slim Guardrails Comparison Matrix (Does vs Never Does) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-5 sm:p-6 gap-3 rounded-2xl bg-transparent gitglow-glass-card border-[var(--success-border)]">
            <div className="flex items-center gap-2 text-[var(--success)] font-bold text-sm font-heading">
              <CheckCircle2 className="size-4 shrink-0" />
              <span>What GitGlow Does</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <span className="flex items-start gap-1.5">
                <span className="text-[var(--success)] font-bold">✓</span>
                <span>
                  Creates an isolated <code className="text-foreground">gitglow-sandbox</code> repo
                </span>
              </span>
              <span className="flex items-start gap-1.5">
                <span className="text-[var(--success)] font-bold">✓</span>
                Runs valid branches &amp; PR merges cleanly
              </span>
              <span className="flex items-start gap-1.5">
                <span className="text-[var(--success)] font-bold">✓</span>
                Lets you inspect or delete repo anytime
              </span>
              <span className="flex items-start gap-1.5">
                <span className="text-[var(--success)] font-bold">✓</span>
                Provides manual CLI steps for zero-auth runs
              </span>
            </div>
          </Card>

          <Card className="p-5 sm:p-6 gap-3 rounded-2xl bg-transparent gitglow-glass-card border-destructive/25">
            <div className="flex items-center gap-2 text-rose-400 font-bold text-sm font-heading">
              <XCircle className="size-4 shrink-0" />
              <span>What It Never Does</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <span className="flex items-start gap-1.5">
                <span className="text-rose-400 font-bold">✗</span>
                Never modifies your existing repos or code
              </span>
              <span className="flex items-start gap-1.5">
                <span className="text-rose-400 font-bold">✗</span>
                Never asks for your password or private PATs
              </span>
              <span className="flex items-start gap-1.5">
                <span className="text-rose-400 font-bold">✗</span>
                Never generates fake commits or bot stars
              </span>
              <span className="flex items-start gap-1.5">
                <span className="text-rose-400 font-bold">✗</span>
                Never locks OAuth — revoke in 1 click
              </span>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
};
