import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Lock,
  ExternalLink,
  GitPullRequest,
  ArrowRight,
  MousePointer2,
  Pause,
  Play,
  Loader2,
  FolderGit2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../ui/card';
import { EASING } from '../../lib/motion-presets';

interface SleekStep {
  id: number;
  number: string;
  title: string;
  subtitle: string;
}

const SLEEK_STEPS: SleekStep[] = [
  {
    id: 0,
    number: '01',
    title: 'Choose a Badge',
    subtitle: 'Pick any missing GitHub trophy from your cabinet.',
  },
  {
    id: 1,
    number: '02',
    title: 'Click Claim & Run',
    subtitle: 'An isolated sandbox executes the workflow automatically.',
  },
  {
    id: 2,
    number: '03',
    title: 'Claimed on Profile',
    subtitle: 'Verified by GitHub and awarded permanently.',
  },
];

// Continuous 4-phase story:
// 0: Choose badge (hover Quickdraw) -> Step 01
// 1: Click Quickdraw & morph into workflow -> Step 02
// 2: Background sandbox task running -> Step 02
// 3: Claimed & verified on profile -> Step 03
const PHASE_DURATIONS_MS = [1900, 1300, 2300, 2500];

const MINI_CARDS = [
  {
    id: 'pull-shark',
    name: 'Pull Shark',
    img: '/images/badges/pull-shark.webp',
    tag: 'Easy',
  },
  {
    id: 'quickdraw',
    name: 'Quickdraw',
    img: '/images/badges/quickdraw.webp',
    tag: 'Very Easy',
  },
  {
    id: 'yolo',
    name: 'YOLO',
    img: '/images/badges/yolo.webp',
    tag: 'Easy',
  },
];

export const GitGlowTrustSection: React.FC = () => {
  const [phase, setPhase] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isHovering, setIsHovering] = useState<boolean>(false);

  // Map 4 animation phases smoothly to the 3 sleek steps on the left
  const activeStep = phase === 0 ? 0 : phase === 1 || phase === 2 ? 1 : 2;

  useEffect(() => {
    if (!isPlaying || isHovering) return;

    const timeout = window.setTimeout(() => {
      setPhase((prev) => (prev + 1) % 4);
    }, PHASE_DURATIONS_MS[phase]);

    return () => window.clearTimeout(timeout);
  }, [phase, isPlaying, isHovering]);

  const jumpToStep = (stepIdx: number) => {
    if (stepIdx === 0) setPhase(0);
    else if (stepIdx === 1) setPhase(2);
    else setPhase(3);
  };

  return (
    <section
      id="trust"
      className="relative overflow-hidden scroll-mt-20 sm:scroll-mt-24 py-16 md:py-24 bg-background text-foreground border-t border-border/40"
    >
      {/* Subtle Ambient Light Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-12 right-[4%] w-[560px] h-[420px] rounded-full opacity-70 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 55% 45%, oklch(0.895 0.165 122 / 0.14) 0%, oklch(0.895 0.165 122 / 0.04) 48%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 left-[6%] w-[480px] h-[340px] rounded-full opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 45% 55%, oklch(0.62 0.16 250 / 0.11) 0%, transparent 72%)',
        }}
      />

      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col gap-10">
        {/* Header */}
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
              One seamless flow from choosing a badge to watching it land permanently on your profile.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/12 text-xs font-semibold text-foreground/85 transition-colors cursor-pointer self-start md:self-end"
          >
            {isPlaying ? (
              <Pause className="size-3.5 text-primary" />
            ) : (
              <Play className="size-3.5 text-primary" />
            )}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
        </div>

        {/* Split Stage: Sleek Left Steps + Continuous Apple-Style Motion Canvas */}
        <div
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
        >
          {/* BLOCK A (5 Cols): Sleek Minimal Apple-Style Step List */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="relative flex flex-col gap-2">
              {SLEEK_STEPS.map((step, idx) => {
                const isActive = activeStep === idx;

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => jumpToStep(idx)}
                    className={`relative text-left pl-5 pr-4 py-4 rounded-2xl transition-colors duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isActive ? 'bg-white/[0.045]' : 'hover:bg-white/[0.025]'
                    }`}
                  >
                    {/* Smooth sliding Apple-style left indicator bar */}
                    {isActive && (
                      <motion.div
                        layoutId="appleStepBar"
                        transition={{ duration: 0.4, ease: EASING.PREMIUM }}
                        className="absolute left-0 top-3 bottom-3 w-[3px] rounded-full bg-primary shadow-[0_0_12px_rgba(209,243,77,0.7)]"
                      />
                    )}

                    <div className="flex items-baseline gap-3">
                      <span
                        className={`font-code text-xs font-bold transition-colors duration-300 ${
                          isActive ? 'text-primary' : 'text-muted-foreground/50'
                        }`}
                      >
                        {step.number}
                      </span>
                      <div className="flex flex-col gap-1">
                        <h3
                          className={`text-base sm:text-lg font-bold font-heading tracking-tight transition-colors duration-300 ${
                            isActive ? 'text-foreground' : 'text-muted-foreground/70'
                          }`}
                        >
                          {step.title}
                        </h3>
                        <p
                          className={`text-xs sm:text-sm leading-relaxed transition-colors duration-300 ${
                            isActive ? 'text-muted-foreground' : 'text-muted-foreground/50'
                          }`}
                        >
                          {step.subtitle}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Quiet Safety Anchor */}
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

          {/* BLOCK B (7 Cols): ONE Continuous Apple-Style Morphing Stage */}
          <Card className="lg:col-span-7 relative overflow-hidden rounded-3xl bg-transparent gitglow-glass-panel p-0 gap-0 min-h-[390px] sm:min-h-[420px] flex flex-col justify-between">
            {/* Minimal Window Top Bar */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-black/25">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-white/15" />
                  <span className="size-2.5 rounded-full bg-white/15" />
                  <span className="size-2.5 rounded-full bg-white/15" />
                </div>
                <span className="ml-2 text-[11px] font-code text-muted-foreground/80">
                  gitglow.app/cabinet
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {SLEEK_STEPS.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => jumpToStep(i)}
                    aria-label={`Jump to step ${s.number}: ${s.title}`}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                      activeStep === i ? 'w-5 bg-primary' : 'w-1.5 bg-white/20 hover:bg-white/40'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Single Persistent Motion Canvas */}
            <div className="relative flex-1 p-6 sm:p-8 flex items-center justify-center overflow-hidden">
              {/* Subtle radial stage light */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 50% 45%, rgba(209, 243, 77, 0.06) 0%, transparent 65%)',
                }}
              />

              {/* PHASE 0 & 1: 3 Badge Cards -> Quickdraw Chosen & Clicked */}
              <AnimatePresence mode="wait">
                {phase <= 1 ? (
                  <motion.div
                    key="stage-select"
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.03, filter: 'blur(6px)' }}
                    transition={{ duration: 0.38, ease: EASING.PREMIUM }}
                    className="relative w-full max-w-md grid grid-cols-3 gap-3 z-10"
                  >
                    {MINI_CARDS.map((card) => {
                      const isQuickdraw = card.id === 'quickdraw';
                      const isHovered = isQuickdraw && phase === 0;
                      const isClicked = isQuickdraw && phase === 1;

                      return (
                        <motion.div
                          key={card.id}
                          animate={{
                            scale: isClicked ? 0.94 : isHovered ? 1.04 : phase === 1 ? 0.94 : 1,
                            opacity: phase === 1 && !isQuickdraw ? 0.35 : 1,
                            y: isHovered ? -4 : 0,
                          }}
                          transition={{ duration: 0.35, ease: EASING.PREMIUM }}
                          className={`relative p-4 rounded-2xl border flex flex-col items-center text-center gap-2.5 transition-colors duration-300 ${
                            isHovered || isClicked
                              ? 'bg-primary/[0.08] border-primary/70 shadow-[0_14px_32px_-10px_rgba(209,243,77,0.28)]'
                              : 'bg-white/[0.035] border-white/10'
                          }`}
                        >
                          <div className="size-12 rounded-full gitglow-medal-stage flex items-center justify-center">
                            <img
                              src={card.img}
                              alt={card.name}
                              className="size-9 object-contain"
                            />
                          </div>
                          <div className="text-xs font-bold font-heading text-foreground">
                            {card.name}
                          </div>
                          <motion.div
                            animate={{
                              backgroundColor:
                                isHovered || isClicked
                                  ? 'oklch(0.895 0.165 122)'
                                  : 'rgba(255,255,255,0.07)',
                              color: isHovered || isClicked ? '#111722' : '#e5e9f0',
                            }}
                            transition={{ duration: 0.25 }}
                            className="w-full py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                          >
                            {isClicked ? 'Starting…' : 'Claim It'}
                          </motion.div>
                        </motion.div>
                      );
                    })}

                    {/* Apple-smooth Pointer Gliding & Clicking Quickdraw */}
                    <motion.div
                      aria-hidden="true"
                      animate={{
                        x: phase === 0 ? [-60, 0] : 0,
                        y: phase === 0 ? [36, 12] : 16,
                        scale: phase === 1 ? 0.85 : 1,
                      }}
                      transition={{ duration: 0.65, ease: EASING.PREMIUM }}
                      className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 z-30"
                    >
                      {phase === 1 && (
                        <motion.span
                          initial={{ scale: 0.4, opacity: 0.85 }}
                          animate={{ scale: 2.5, opacity: 0 }}
                          transition={{ duration: 0.55, ease: 'easeOut' }}
                          className="absolute -inset-2 rounded-full border-2 border-primary"
                        />
                      )}
                      <MousePointer2 className="size-5 text-white fill-black drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]" />
                    </motion.div>
                  </motion.div>
                ) : (
                  /* PHASE 2 & 3: Expanded Quickdraw Card Morphing From Background Task -> Claimed */
                  <motion.div
                    key="stage-process-claim"
                    initial={{ opacity: 0, scale: 0.92, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, scale: 0.96, filter: 'blur(4px)' }}
                    transition={{ duration: 0.4, ease: EASING.PREMIUM }}
                    className={`relative w-full max-w-md p-6 rounded-3xl border transition-colors duration-500 z-10 ${
                      phase === 3
                        ? 'bg-primary/[0.08] border-primary/65 shadow-[0_20px_50px_-14px_rgba(209,243,77,0.28)]'
                        : 'bg-white/[0.045] border-white/15 shadow-2xl'
                    }`}
                  >
                    {/* Card Header */}
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <motion.div
                          animate={{ scale: phase === 3 ? [1, 1.08, 1] : 1 }}
                          transition={{ duration: 0.45, ease: EASING.BOUNCE }}
                          className="relative size-14 rounded-full gitglow-medal-stage flex items-center justify-center shrink-0"
                        >
                          <img
                            src="/images/badges/quickdraw.webp"
                            alt="Quickdraw badge"
                            className="size-11 object-contain"
                          />
                          {phase === 3 && (
                            <motion.span
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ duration: 0.3, ease: EASING.BOUNCE }}
                              className="absolute -top-0.5 -right-0.5 size-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow"
                            >
                              <CheckCircle2 className="size-3.5" />
                            </motion.span>
                          )}
                        </motion.div>
                        <div>
                          <div className="text-base font-extrabold font-heading text-foreground">
                            Quickdraw
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {phase === 2
                              ? 'Running background task in sandbox…'
                              : 'Claimed & visible on your profile'}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {phase === 2 ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[11px] font-code text-foreground/85">
                            <Loader2 className="size-3 text-primary animate-spin" />
                            <span>Working</span>
                          </span>
                        ) : (
                          <motion.span
                            initial={{ scale: 0.85, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.28, ease: EASING.BOUNCE }}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary text-primary-foreground text-[11px] font-bold uppercase tracking-wider"
                          >
                            <CheckCircle2 className="size-3.5" />
                            <span>Claimed</span>
                          </motion.span>
                        )}
                      </div>
                    </div>

                    {/* Smooth Apple Progress Bar */}
                    <div className="mt-5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <motion.div
                        initial={{ width: '12%' }}
                        animate={{ width: phase === 2 ? '78%' : '100%' }}
                        transition={{ duration: phase === 2 ? 1.8 : 0.45, ease: EASING.PREMIUM }}
                        className="h-full rounded-full bg-primary shadow-[0_0_12px_rgba(209,243,77,0.6)]"
                      />
                    </div>

                    {/* Background Task Milestones -> Final Claimed Payoff */}
                    <div className="mt-4">
                      {phase === 2 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.15, duration: 0.3, ease: EASING.PREMIUM }}
                            className="px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center gap-2 text-muted-foreground"
                          >
                            <FolderGit2 className="size-3.5 text-primary shrink-0" />
                            <span className="truncate font-code text-[11px]">
                              gitglow-sandbox ready
                            </span>
                          </motion.div>
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.75, duration: 0.3, ease: EASING.PREMIUM }}
                            className="px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center gap-2 text-muted-foreground"
                          >
                            <GitPullRequest className="size-3.5 text-primary shrink-0" />
                            <span className="truncate font-code text-[11px]">
                              Issue closed in 14s
                            </span>
                          </motion.div>
                        </div>
                      ) : (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, ease: EASING.PREMIUM }}
                          className="px-3.5 py-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-between text-xs"
                        >
                          <span className="text-emerald-300 font-medium">
                            Official badge awarded on github.com
                          </span>
                          <span className="font-code font-bold text-primary">+15 pts</span>
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Subtle Footer Link */}
            <div className="px-5 py-3 border-t border-white/10 bg-black/20 flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-code text-[11px]">
                {phase === 0
                  ? 'Selecting badge…'
                  : phase === 1
                    ? 'Starting workflow…'
                    : phase === 2
                      ? 'Running sandbox task…'
                      : 'Verified on profile'}
              </span>
              <Link
                to="/blueprints/gitglow/how-it-works"
                className="text-primary hover:underline inline-flex items-center gap-1 font-semibold"
              >
                <span>Security Deep Dive</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </Card>
        </div>

        {/* Slim Guardrails Comparison Matrix */}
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
                <span>Runs valid branches &amp; PR merges cleanly</span>
              </span>
              <span className="flex items-start gap-1.5">
                <span className="text-[var(--success)] font-bold">✓</span>
                <span>Lets you inspect or delete repo anytime</span>
              </span>
              <span className="flex items-start gap-1.5">
                <span className="text-[var(--success)] font-bold">✓</span>
                <span>Provides manual CLI steps for zero-auth runs</span>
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
                <span>Never modifies your existing repos or code</span>
              </span>
              <span className="flex items-start gap-1.5">
                <span className="text-rose-400 font-bold">✗</span>
                <span>Never asks for your password or private PATs</span>
              </span>
              <span className="flex items-start gap-1.5">
                <span className="text-rose-400 font-bold">✗</span>
                <span>Never generates fake commits or bot stars</span>
              </span>
              <span className="flex items-start gap-1.5">
                <span className="text-rose-400 font-bold">✗</span>
                <span>Never locks OAuth — revoke in 1 click</span>
              </span>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
};
