import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Lock,
  ExternalLink,
  ArrowRight,
  MousePointer2,
  Pause,
  Play,
  Loader2,
  FolderGit2,
  GitPullRequest,
  Sparkles,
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
    subtitle: 'Hover and pick any missing GitHub trophy from your cabinet.',
  },
  {
    id: 1,
    number: '02',
    title: 'Click Claim & Run',
    subtitle: 'GitGlow spins up an isolated sandbox and runs every git step automatically.',
  },
  {
    id: 2,
    number: '03',
    title: 'Claimed on Profile',
    subtitle: 'Verified by GitHub and awarded permanently to your account.',
  },
];

// Fine-grained continuous timeline beats:
// 0: Hover Pull Shark (left card)
// 1: Sweep hover to YOLO (right card)
// 2: Sweep hover to Quickdraw (center card)
// 3: Click Quickdraw & morph into active card
// 4: Background sandbox work running (live multi-step pipeline)
// 5: Claimed & awarded on profile
const BEAT_DURATIONS_MS = [750, 750, 700, 950, 2600, 2400];

const MINI_CARDS = [
  {
    id: 'pull-shark',
    name: 'Pull Shark',
    img: '/images/badges/pull-shark.webp',
    beatHover: 0,
    cursorX: -138,
  },
  {
    id: 'quickdraw',
    name: 'Quickdraw',
    img: '/images/badges/quickdraw.webp',
    beatHover: 2,
    cursorX: 0,
  },
  {
    id: 'yolo',
    name: 'YOLO',
    img: '/images/badges/yolo.webp',
    beatHover: 1,
    cursorX: 138,
  },
];

export const GitGlowTrustSection: React.FC = () => {
  const [beat, setBeat] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  // Sync 6 animation beats smoothly to the 3 sleek left steps
  const activeStep = beat <= 2 ? 0 : beat <= 4 ? 1 : 2;

  useEffect(() => {
    if (!isPlaying) return;

    const timeout = window.setTimeout(() => {
      setBeat((prev) => (prev + 1) % BEAT_DURATIONS_MS.length);
    }, BEAT_DURATIONS_MS[beat]);

    return () => window.clearTimeout(timeout);
  }, [beat, isPlaying]);

  const jumpToStep = (stepIdx: number) => {
    if (stepIdx === 0) setBeat(0);
    else if (stepIdx === 1) setBeat(4);
    else setBeat(5);
  };

  // Percentage-based cursor X so it hits exact card centers at any width
  const cursorLeft =
    beat === 0 ? '18%' : beat === 1 ? '82%' : '50%';
  const cursorTop = beat === 3 ? '64%' : '54%';

  return (
    <section
      id="trust"
      className="relative overflow-hidden scroll-mt-20 sm:scroll-mt-24 py-16 md:py-24 bg-background text-foreground border-t border-border/40"
    >
      {/* Ambient Light Orbs */}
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
              Pick a badge, click Claim, and watch the automated sandbox earn it on your profile.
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* BLOCK A (5 Cols): Sleek Minimal Apple-Style Steps */}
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
                    {isActive && (
                      <motion.div
                        layoutId="appleStepBar"
                        transition={{ duration: 0.35, ease: EASING.PREMIUM }}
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

          {/* BLOCK B (7 Cols): ONE Continuous Morphing Motion Canvas */}
          <Card className="lg:col-span-7 relative overflow-hidden rounded-3xl bg-transparent gitglow-glass-panel p-0 gap-0 min-h-[400px] sm:min-h-[430px] flex flex-col justify-between">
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

            {/* Motion Stage */}
            <div className="relative flex-1 p-6 sm:p-8 flex items-center justify-center overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 50% 45%, rgba(209, 243, 77, 0.06) 0%, transparent 65%)',
                }}
              />

              <AnimatePresence mode="wait">
                {/* ─── BEATS 0..3: Cursor Sweeps Cards, Hovers Each, Clicks Quickdraw ─── */}
                {beat <= 3 ? (
                  <motion.div
                    key="stage-select"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.02 }}
                    transition={{ duration: 0.25, ease: EASING.PREMIUM }}
                    className="relative w-full max-w-md grid grid-cols-3 gap-3 z-10"
                  >
                    {MINI_CARDS.map((card) => {
                      const isQuickdraw = card.id === 'quickdraw';
                      const isHovered =
                        beat === card.beatHover || (isQuickdraw && beat === 3);
                      const isClicked = isQuickdraw && beat === 3;
                      const isDimmed = beat === 3 && !isQuickdraw;

                      return (
                        <motion.div
                          key={card.id}
                          animate={{
                            scale: isClicked
                              ? 0.94
                              : isHovered
                                ? 1.05
                                : isDimmed
                                  ? 0.94
                                  : 1,
                            y: isHovered && !isClicked ? -6 : 0,
                            opacity: isDimmed ? 0.25 : 1,
                          }}
                          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                          className={`relative p-4 rounded-2xl border flex flex-col items-center text-center gap-2.5 transition-colors duration-200 will-change-transform ${
                            isHovered
                              ? 'bg-primary/[0.09] border-primary/75 shadow-[0_14px_34px_-10px_rgba(209,243,77,0.32)]'
                              : 'bg-white/[0.035] border-white/10'
                          }`}
                        >
                          <motion.div
                            animate={{ scale: isHovered ? 1.08 : 1 }}
                            transition={{ duration: 0.22, ease: EASING.PREMIUM }}
                            className="size-12 rounded-full gitglow-medal-stage flex items-center justify-center"
                          >
                            <img
                              src={card.img}
                              alt={card.name}
                              className="size-9 object-contain"
                            />
                          </motion.div>
                          <div className="text-xs font-bold font-heading text-foreground">
                            {card.name}
                          </div>
                          <div
                            className={`w-full py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-colors duration-200 ${
                              isHovered
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-white/[0.07] text-foreground/85'
                            }`}
                          >
                            {isClicked ? 'Starting…' : 'Claim It'}
                          </div>
                        </motion.div>
                      );
                    })}

                    {/* Animated Pointer Sweeping Across All 3 Cards & Clicking Quickdraw */}
                    <motion.div
                      aria-hidden="true"
                      initial={{ left: '18%', top: '54%', opacity: 0 }}
                      animate={{
                        left: cursorLeft,
                        top: cursorTop,
                        scale: beat === 3 ? [1, 0.78, 1] : 1,
                        opacity: 1,
                      }}
                      transition={{ type: 'spring', stiffness: 210, damping: 24 }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30 will-change-transform"
                    >
                      {beat === 3 && (
                        <motion.span
                          initial={{ scale: 0.4, opacity: 0.9 }}
                          animate={{ scale: 2.6, opacity: 0 }}
                          transition={{ duration: 0.5, ease: 'easeOut' }}
                          className="absolute -inset-2 rounded-full border-2 border-primary"
                        />
                      )}
                      <MousePointer2 className="size-5 text-white fill-black drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]" />
                    </motion.div>
                  </motion.div>
                ) : (
                  /* ─── BEATS 4..5: Live Background Execution Pipeline → Claimed ─── */
                  <motion.div
                    key="stage-process-claim"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.25, ease: EASING.PREMIUM }}
                    className={`relative w-full max-w-md p-6 rounded-3xl border transition-colors duration-300 z-10 will-change-transform ${
                      beat === 5
                        ? 'bg-primary/[0.08] border-primary/70 shadow-[0_20px_50px_-14px_rgba(209,243,77,0.3)]'
                        : 'bg-white/[0.045] border-white/15 shadow-2xl'
                    }`}
                  >
                    {/* Card Header */}
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <motion.div
                          animate={{ scale: beat === 5 ? [1, 1.1, 1] : 1 }}
                          transition={{ duration: 0.45, ease: EASING.BOUNCE }}
                          className="relative size-14 rounded-full gitglow-medal-stage flex items-center justify-center shrink-0"
                        >
                          <img
                            src="/images/badges/quickdraw.webp"
                            alt="Quickdraw badge"
                            className="size-11 object-contain"
                          />
                          {beat === 5 && (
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
                            {beat === 4
                              ? 'Automated sandbox running in background…'
                              : 'Claimed & visible on your profile'}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {beat === 4 ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-white/12 text-[11px] font-code text-primary">
                            <Loader2 className="size-3 animate-spin" />
                            <span>Running</span>
                          </span>
                        ) : (
                          <motion.span
                            initial={{ scale: 0.82, opacity: 0 }}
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
                    <div className="mt-4 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <motion.div
                        initial={{ width: '8%' }}
                        animate={{ width: beat === 4 ? '86%' : '100%' }}
                        transition={{ duration: beat === 4 ? 2.2 : 0.35, ease: EASING.PREMIUM }}
                        className="h-full rounded-full bg-primary shadow-[0_0_12px_rgba(209,243,77,0.65)]"
                      />
                    </div>

                    {/* Live Animated Background Execution Steps */}
                    <div className="mt-4 flex flex-col gap-2">
                      {beat === 4 ? (
                        <>
                          {[
                            {
                              icon: FolderGit2,
                              label: 'Creating isolated gitglow-sandbox repo',
                              status: 'Done',
                              delay: 0.1,
                              done: true,
                            },
                            {
                              icon: GitPullRequest,
                              label: 'Opening & closing issue #1 (< 5m)',
                              status: '14s',
                              delay: 0.75,
                              done: true,
                            },
                            {
                              icon: Sparkles,
                              label: 'Verifying achievement with GitHub',
                              status: 'Live…',
                              delay: 1.4,
                              done: false,
                            },
                          ].map((task) => {
                            const Icon = task.icon;
                            return (
                              <motion.div
                                key={task.label}
                                initial={{ opacity: 0, x: -8 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{
                                  delay: task.delay,
                                  duration: 0.28,
                                  ease: EASING.PREMIUM,
                                }}
                                className="relative overflow-hidden px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="flex items-center gap-2 text-foreground/90 min-w-0">
                                  <Icon className="size-3.5 text-primary shrink-0" />
                                  <span className="truncate font-code text-[11px]">
                                    {task.label}
                                  </span>
                                </span>
                                <span
                                  className={`font-code text-[10px] font-semibold shrink-0 flex items-center gap-1 ${
                                    task.done ? 'text-emerald-300' : 'text-primary'
                                  }`}
                                >
                                  {task.done ? (
                                    <>
                                      <CheckCircle2 className="size-3" />
                                      <span>{task.status}</span>
                                    </>
                                  ) : (
                                    <>
                                      <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                                      <span>{task.status}</span>
                                    </>
                                  )}
                                </span>
                              </motion.div>
                            );
                          })}
                        </>
                      ) : (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, ease: EASING.PREMIUM }}
                          className="px-4 py-3 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-between text-xs"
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

            {/* Footer */}
            <div className="px-5 py-3 border-t border-white/10 bg-black/20 flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-code text-[11px]">
                {beat <= 2
                  ? 'Choosing badge…'
                  : beat === 3
                    ? 'Clicking Claim It…'
                    : beat === 4
                      ? 'Background sandbox working…'
                      : 'Claimed & verified'}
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
