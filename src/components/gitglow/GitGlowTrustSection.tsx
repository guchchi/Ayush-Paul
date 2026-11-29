import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Lock,
  ExternalLink,
  FolderGit2,
  GitPullRequest,
  Github,
  ArrowRight,
  MousePointer2,
  Pause,
  Play,
  Zap,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../ui/card';
import { EASING } from '../../lib/motion-presets';

interface WalkthroughStep {
  id: number;
  number: string;
  tag: string;
  title: string;
  description: string;
}

const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: 0,
    number: '01',
    tag: 'Zero Setup',
    title: 'Pick Any Missing Badge & Click Claim',
    description:
      'No scripts or local git config. Choose a badge and trigger the workflow in 1 click.',
  },
  {
    id: 1,
    number: '02',
    tag: '100% Isolated',
    title: 'Your Real Repos Stay Completely Untouched',
    description:
      'GitGlow creates a separate sandbox repo just for this event — never touching your code.',
  },
  {
    id: 2,
    number: '03',
    tag: 'Permanent Proof',
    title: 'Watch It Land Live on Your GitHub Profile',
    description:
      'Real PRs and commits run automatically. GitHub verifies and awards the official trophy.',
  },
];

const STEP_DURATION_MS = 3200;

export const GitGlowTrustSection: React.FC = () => {
  const [activeStep, setActiveStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isHovering, setIsHovering] = useState<boolean>(false);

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
      {/* Ambient Light Orbs */}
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
              From 1-click claim to permanent GitHub trophy — see how easy, isolated, and automatic it is.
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
            <span>{isPlaying ? 'Pause loop' : 'Resume loop'}</span>
          </button>
        </div>

        {/* Interactive Split Walkthrough (Block A: Steps · Block B: Synced 3.2s Motion Canvas) */}
        <div
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
        >
          {/* BLOCK A (5 Cols): Concise Outcome-First Steps */}
          <div className="lg:col-span-5 flex flex-col gap-3.5 justify-between">
            <div className="flex flex-col gap-3">
              {WALKTHROUGH_STEPS.map((step, index) => {
                const isActive = activeStep === index;

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => handleSelectStep(index)}
                    className={`group relative overflow-hidden text-left w-full p-5 rounded-2xl border transition-[transform,border-color,background-color,box-shadow] duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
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
                          Live
                        </span>
                      )}
                    </div>

                    <h3
                      className={`mt-2.5 text-base sm:text-lg font-bold font-heading tracking-tight transition-colors ${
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
                          transition={{ duration: 0.22, ease: EASING.PREMIUM }}
                          className="overflow-hidden"
                        >
                          <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                            {step.description}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {isActive && (
                      <div className="mt-3.5 h-0.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <motion.div
                          key={`progress-${activeStep}-${isPlaying}-${isHovering}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: isPlaying && !isHovering ? 1 : 0.35 }}
                          transition={{
                            duration: isPlaying && !isHovering ? STEP_DURATION_MS / 1000 : 0.25,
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

          {/* BLOCK B (7 Cols): Synced 3.2s Motion Canvas */}
          <Card className="lg:col-span-7 relative overflow-hidden rounded-3xl bg-transparent gitglow-glass-panel p-0 gap-0 min-h-[410px] sm:min-h-[430px] flex flex-col justify-between">
            {/* Studio Window Chrome */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-black/25">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-rose-500/75" />
                  <span className="size-2.5 rounded-full bg-amber-500/75" />
                  <span className="size-2.5 rounded-full bg-emerald-500/75" />
                </div>
                <span className="ml-2 px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-[11px] font-code text-muted-foreground">
                  gitglow.app/claim · automated flow
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {WALKTHROUGH_STEPS.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectStep(i)}
                    aria-label={`Preview step ${s.number}: ${s.title}`}
                    className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                      activeStep === i ? 'w-6 bg-primary' : 'w-2 bg-white/20 hover:bg-white/40'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Viewport */}
            <div className="relative flex-1 p-5 sm:p-7 flex items-center justify-center overflow-hidden">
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
                {/* ─── SCENE 01: 1-Click Claim (Cursor Clicks → Auto Workflow Starts) ─── */}
                {activeStep === 0 && (
                  <motion.div
                    key="scene-easy-claim"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: EASING.PREMIUM }}
                    className="relative w-full max-w-md flex flex-col gap-4 z-10"
                  >
                    <div className="relative p-5 rounded-3xl bg-white/[0.045] border border-white/12 shadow-2xl flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="size-14 rounded-full gitglow-medal-stage flex items-center justify-center shrink-0">
                          <img
                            src="/images/badges/quickdraw.webp"
                            alt="Quickdraw badge"
                            className="size-11 object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-extrabold font-heading text-foreground">
                              Quickdraw
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-code text-primary">
                              <Zap className="size-2.5 fill-primary/30" />
                              1-Click
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5 truncate">
                            Close an issue within 5 minutes.
                          </div>
                        </div>
                      </div>

                      {/* Button morphing on cursor click */}
                      <motion.div
                        animate={{
                          scale: [1, 1, 0.92, 1, 1],
                          backgroundColor: [
                            'rgba(255,255,255,0.08)',
                            'rgba(255,255,255,0.08)',
                            'oklch(0.895 0.165 122)',
                            'oklch(0.895 0.165 122)',
                            'oklch(0.895 0.165 122)',
                          ],
                          color: [
                            '#f4f6fa',
                            '#f4f6fa',
                            '#111722',
                            '#111722',
                            '#111722',
                          ],
                        }}
                        transition={{ duration: 2.8, times: [0, 0.22, 0.3, 0.65, 1] }}
                        className="relative h-9 px-4 rounded-full border border-white/15 text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0"
                      >
                        <span>Claim It</span>
                        <ArrowRight className="size-3.5" />
                      </motion.div>

                      {/* Synced Cursor moving to Claim It */}
                      <motion.div
                        aria-hidden="true"
                        initial={{ x: -70, y: 42, opacity: 0 }}
                        animate={{
                          x: [-70, -8, -8, -8],
                          y: [42, 6, 6, 6],
                          scale: [1, 1, 0.84, 1],
                          opacity: [0, 1, 1, 0.9],
                        }}
                        transition={{ duration: 1.1, times: [0, 0.5, 0.72, 1], ease: EASING.PREMIUM }}
                        className="pointer-events-none absolute right-8 top-8 z-30"
                      >
                        <motion.span
                          initial={{ scale: 0.4, opacity: 0 }}
                          animate={{ scale: [0.4, 2.2], opacity: [0, 0.7, 0] }}
                          transition={{ delay: 0.65, duration: 0.55 }}
                          className="absolute -inset-1.5 rounded-full border-2 border-primary"
                        />
                        <MousePointer2 className="size-5 text-white fill-black drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]" />
                      </motion.div>
                    </div>

                    {/* Automatic Status Feed triggered right after click */}
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.85, duration: 0.28, ease: EASING.PREMIUM }}
                      className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                          <Sparkles className="size-3.5 text-primary" />
                          <span>Running 1-click workflow automatically…</span>
                        </span>
                        <span className="font-code text-[11px] text-primary">Zero setup</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] font-code">
                        <motion.div
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 1.05, duration: 0.22 }}
                          className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="size-3.5 shrink-0" />
                          <span>OAuth scoped</span>
                        </motion.div>
                        <motion.div
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 1.35, duration: 0.22 }}
                          className="px-3 py-2 rounded-xl bg-primary/10 border border-primary/25 text-primary flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="size-3.5 shrink-0" />
                          <span>Event queued</span>
                        </motion.div>
                      </div>
                    </motion.div>
                  </motion.div>
                )}

                {/* ─── SCENE 02: Strict Sandbox Isolation (Connector Packet Flows ONLY to Sandbox) ─── */}
                {activeStep === 1 && (
                  <motion.div
                    key="scene-sandbox-flow"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: EASING.PREMIUM }}
                    className="relative w-full max-w-lg flex flex-col gap-4 z-10"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-11 gap-3 items-center">
                      {/* Real Repos Wall */}
                      <div className="sm:col-span-5 p-4 rounded-2xl bg-white/[0.025] border border-white/10 flex flex-col gap-2.5">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                          <span>Your Real Repos</span>
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <Lock className="size-3" />
                            Locked
                          </span>
                        </div>
                        {['work-app', 'portfolio'].map((repo) => (
                          <div
                            key={repo}
                            className="px-3 py-2 rounded-lg bg-background/70 border border-white/5 flex items-center justify-between text-xs font-code"
                          >
                            <span className="text-muted-foreground truncate">{repo}</span>
                            <span className="text-[10px] text-emerald-400 font-sans font-semibold">
                              Never Touched
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Animated Isolation Connector Packet */}
                      <div className="sm:col-span-1 flex items-center justify-center py-1">
                        <div className="relative w-full h-0.5 sm:h-auto flex items-center justify-center">
                          <div className="w-10 sm:w-full h-0.5 border-t-2 border-dashed border-primary/40" />
                          <motion.span
                            animate={{ x: [-14, 14], opacity: [0, 1, 0] }}
                            transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }}
                            className="absolute size-2.5 rounded-full bg-primary shadow-[0_0_12px_rgba(209,243,77,0.8)]"
                          />
                        </div>
                      </div>

                      {/* Sandbox Target */}
                      <motion.div
                        initial={{ scale: 0.94, opacity: 0.5 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.35, duration: 0.28, ease: EASING.PREMIUM }}
                        className="sm:col-span-5 relative p-4 rounded-2xl bg-primary/[0.08] border border-primary/55 flex flex-col gap-2.5 shadow-[0_0_28px_rgba(209,243,77,0.14)]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground font-code">
                            <FolderGit2 className="size-4 text-primary" />
                            gitglow-sandbox
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary text-[10px] font-semibold">
                            Isolated
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-snug">
                          Only this temporary repo receives automated badge events.
                        </p>
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.75, duration: 0.22 }}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 text-[11px] font-code flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="size-3.5 shrink-0" />
                          <span>Safe &amp; deletable anytime</span>
                        </motion.div>

                        <motion.div
                          aria-hidden="true"
                          initial={{ x: -30, y: 20, opacity: 0 }}
                          animate={{ x: [-30, 0], y: [20, -2], opacity: [0, 1] }}
                          transition={{ duration: 0.65, ease: EASING.PREMIUM }}
                          className="pointer-events-none absolute right-6 bottom-5 z-30"
                        >
                          <MousePointer2 className="size-5 text-white fill-black drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]" />
                        </motion.div>
                      </motion.div>
                    </div>
                  </motion.div>
                )}

                {/* ─── SCENE 03: Live GitHub Profile Trophy Landing (The Worthiness Payoff) ─── */}
                {activeStep === 2 && (
                  <motion.div
                    key="scene-profile-land"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: EASING.PREMIUM }}
                    className="relative w-full max-w-md flex flex-col gap-3.5 z-10"
                  >
                    {/* Mini GitHub Profile Card */}
                    <div className="p-5 rounded-3xl bg-white/[0.045] border border-white/12 shadow-2xl flex flex-col gap-4">
                      <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-white/10">
                        <div className="flex items-center gap-3">
                          <div className="size-10 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center">
                            <Github className="size-5 text-foreground" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-foreground font-code">
                              github.com/you
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              Public Achievements Shelf
                            </div>
                          </div>
                        </div>

                        <motion.span
                          initial={{ opacity: 0.7 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.8 }}
                          className="px-2.5 py-1 rounded-full bg-primary/15 border border-primary/30 text-[10px] font-bold font-code text-primary"
                        >
                          +15 pts
                        </motion.span>
                      </div>

                      {/* Achievements Shelf where Quickdraw lands */}
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="size-14 rounded-full gitglow-medal-stage-earned flex items-center justify-center opacity-85">
                            <img
                              src="/images/badges/pull-shark.webp"
                              alt="Pull Shark"
                              className="size-10 object-contain"
                            />
                          </div>

                          {/* Newly Awarded Trophy Slot */}
                          <motion.div
                            initial={{ scale: 0.65, opacity: 0.25 }}
                            animate={{ scale: [0.65, 1.12, 1], opacity: 1 }}
                            transition={{ delay: 0.75, duration: 0.45, ease: EASING.BOUNCE }}
                            className="relative size-14 rounded-full gitglow-medal-stage flex items-center justify-center border-2 border-primary shadow-[0_0_24px_rgba(209,243,77,0.45)]"
                          >
                            <img
                              src="/images/badges/quickdraw.webp"
                              alt="Quickdraw unlocked"
                              className="size-11 object-contain"
                            />
                            <motion.span
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ delay: 1.0, duration: 0.25, ease: EASING.BOUNCE }}
                              className="absolute -top-1 -right-1 size-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow"
                            >
                              <CheckCircle2 className="size-3.5" />
                            </motion.span>
                          </motion.div>
                        </div>

                        <motion.div
                          initial={{ opacity: 0, x: 8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.9, duration: 0.25 }}
                          className="text-right"
                        >
                          <div className="text-xs font-extrabold font-heading text-foreground">
                            Quickdraw Earned
                          </div>
                          <div className="text-[11px] text-emerald-300 font-medium mt-0.5">
                            Visible permanently
                          </div>
                        </motion.div>
                      </div>

                      <motion.div
                        aria-hidden="true"
                        initial={{ x: -30, y: 20, opacity: 0 }}
                        animate={{ x: [-30, 8], y: [20, 0], opacity: [0, 1] }}
                        transition={{ delay: 0.3, duration: 0.65, ease: EASING.PREMIUM }}
                        className="pointer-events-none absolute left-36 bottom-10 z-30"
                      >
                        <MousePointer2 className="size-5 text-white fill-black drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]" />
                      </motion.div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Canvas Footer */}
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
