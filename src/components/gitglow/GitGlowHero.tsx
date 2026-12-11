import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  Lock,
  Search,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Award,
  Github,
} from 'lucide-react';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { OAuthInlineNotice } from './OAuthInlineNotice';

interface GitGlowHeroProps {
  onScan: (username: string) => void;
  isScanning: boolean;
  initialUsername?: string;
  scannedUser?: {
    username: string;
    avatarUrl?: string;
    score: number;
    earnedBadgeIds: string[];
    processingBadgeIds: string[];
  } | null;
}

const HERO_BADGES = [
  {
    id: 'pull-shark',
    name: 'Pull Shark',
    tier: '×2',
    criteria: '2 merged PRs (~3 min)',
    webp: '/images/badges/pull-shark.webp',
    png: '/images/badges/pull-shark.png',
    alt: 'GitHub Pull Shark Achievement Badge',
  },
  {
    id: 'quickdraw',
    name: 'Quickdraw',
    tier: null,
    criteria: 'Close issue < 5m (~2 min)',
    webp: '/images/badges/quickdraw.webp',
    png: '/images/badges/quickdraw.png',
    alt: 'GitHub Quickdraw Achievement Badge',
  },
  {
    id: 'yolo',
    name: 'YOLO',
    tier: null,
    criteria: 'Merge own PR (~2 min)',
    webp: '/images/badges/yolo.webp',
    png: '/images/badges/yolo.png',
    alt: 'GitHub YOLO Achievement Badge',
  },
  {
    id: 'pair-extraordinaire',
    name: 'Pair Extraordinaire',
    tier: null,
    criteria: 'Co-authored PR (~3 min)',
    webp: '/images/badges/pair-extraordinaire.webp',
    png: '/images/badges/pair-extraordinaire.png',
    alt: 'GitHub Pair Extraordinaire Achievement Badge',
  },
  {
    id: 'galaxy-brain',
    name: 'Galaxy Brain',
    tier: null,
    criteria: 'Accepted discussion answer',
    webp: '/images/badges/galaxy-brain.webp',
    png: '/images/badges/galaxy-brain.png',
    alt: 'GitHub Galaxy Brain Achievement Badge',
  },
];

const CONTRIB_CELLS = [1, 3, 2, 0, 4, 2, 3, 1, 2, 4, 3, 2, 1, 4] as const;
const CONTRIB_AFTER_COLORS = [
  'bg-secondary',
  'bg-[#0E4429]',
  'bg-[#006D32]',
  'bg-[#26A641]',
  'bg-[#39D353]',
];

export const GitGlowHero: React.FC<GitGlowHeroProps> = ({
  onScan,
  isScanning,
  initialUsername = '',
  scannedUser = null,
}) => {
  const [usernameInput, setUsernameInput] = useState(initialUsername);
  const [errorMsg, setErrorMsg] = useState('');
  const [previewMode, setPreviewMode] = useState<'after' | 'before'>('after');
  const [isAutoPaused, setIsAutoPaused] = useState(false);
  const [hoveredBadgeId, setHoveredBadgeId] = useState<string | null>(null);

  useEffect(() => {
    setUsernameInput(initialUsername);
  }, [initialUsername]);

  useEffect(() => {
    if (scannedUser || isScanning || isAutoPaused) return;
    const timer = setInterval(() => {
      setPreviewMode((prev) => (prev === 'after' ? 'before' : 'after'));
    }, 4500);
    return () => clearInterval(timer);
  }, [scannedUser, isScanning, isAutoPaused]);

  const handleToggleMode = (mode: 'after' | 'before') => {
    setPreviewMode(mode);
    setIsAutoPaused(true);
  };

  const cleanUsername = (raw: string): string => {
    let cleaned = raw.trim();
    cleaned = cleaned.replace(/^https?:\/\/(www\.)?github\.com\//i, '');
    cleaned = cleaned.replace(/^@/, '');
    cleaned = cleaned.split('/')[0].split('?')[0];
    return cleaned;
  };

  const liveTypedHandle = cleanUsername(usernameInput);
  const displayHandle = scannedUser ? scannedUser.username : liveTypedHandle || 'you';
  const isLitState = Boolean(scannedUser) || previewMode === 'after';
  const hoveredBadge = HERO_BADGES.find((b) => b.id === hoveredBadgeId) || null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cleanUsername(usernameInput);
    if (!cleaned) {
      setErrorMsg('Please enter a valid GitHub username.');
      return;
    }
    setErrorMsg('');
    onScan(cleaned);
  };

  const handleQuickTry = (handle: string) => {
    setUsernameInput(handle);
    setErrorMsg('');
    onScan(handle);
  };

  return (
    <section className="relative lg:min-h-[100svh] flex flex-col justify-center pt-28 pb-12 sm:pt-32 sm:pb-16 lg:pt-32 lg:pb-14 overflow-hidden bg-background text-foreground">
      {/* Matching Multi-Layer Ambient Refraction Orbs (identical to Cabinet & How It Works) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-16 right-[-4%] w-[620px] h-[460px] rounded-full blur-3xl transition-opacity duration-500 ${
          isLitState ? 'opacity-80' : 'opacity-40'
        }`}
        style={{
          background:
            'radial-gradient(circle at 60% 45%, oklch(0.895 0.165 122 / 0.18) 0%, oklch(0.895 0.165 122 / 0.05) 48%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 left-[4%] w-[520px] h-[360px] rounded-full opacity-65 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 45% 55%, oklch(0.62 0.16 250 / 0.13) 0%, transparent 72%)',
        }}
      />

      <div className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: High-Desire Copy & Scan Box */}
          <div className="lg:col-span-7 max-w-2xl mx-auto lg:mx-0 lg:max-w-none text-left">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/25 text-[10px] font-bold uppercase tracking-[0.2em]">
              <Sparkles className="size-3 shrink-0" />
              <span>Free GitHub Audit · Zero Private Access</span>
            </span>

            <h1 className="mt-5 sm:mt-6 text-[32px] sm:text-5xl lg:text-[46px] xl:text-[52px] font-extrabold font-heading tracking-tight text-foreground leading-[1.08]">
              Claim Official GitHub Badges.{' '}
              <br className="hidden sm:inline" />
              <span className="font-editorial-serif italic font-normal text-primary">
                Make Your Profile <span className="sm:whitespace-nowrap">Stand Out.</span>
              </span>
            </h1>

            <p className="mt-5 text-sm sm:text-base md:text-lg text-muted-foreground font-medium leading-relaxed max-w-xl">
              Most developers leave their GitHub Achievements tab empty. Check which official
              medals you’re missing in 3 seconds, earn them naturally in ~2 minutes, and keep them
              on your profile forever.
            </p>

            {/* Primary Scan Box (Curvy Pill Form matching localhost:3000) */}
            <div className="mt-7 sm:mt-8">
              <form
                onSubmit={handleSubmit}
                className="flex flex-col sm:flex-row items-stretch gap-3 max-w-xl"
              >
                <div className="relative flex-1">
                  <label htmlFor="hero-github-handle" className="sr-only">
                    GitHub username or profile URL
                  </label>
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-muted-foreground">
                    <Search className="size-4" />
                  </div>
                  <input
                    id="hero-github-handle"
                    type="text"
                    value={usernameInput}
                    onChange={(e) => {
                      setUsernameInput(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="github.com/your-username"
                    className="w-full h-13 pl-11 pr-5 bg-white/[0.05] border border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] focus:border-primary/70 focus:ring-1 focus:ring-ring text-foreground placeholder:text-muted-foreground rounded-full text-base sm:text-sm transition-colors duration-200 outline-none backdrop-blur-md"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck="false"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isScanning}
                  className="h-13 px-7 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-full text-xs uppercase tracking-widest transition-all duration-150 flex items-center justify-center gap-2 shrink-0 active:scale-[0.98] disabled:opacity-50 cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {isScanning ? (
                    <>
                      <div className="size-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                      <span>Auditing...</span>
                    </>
                  ) : (
                    <>
                      <span>See Missing Badges</span>
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </button>
              </form>

              {errorMsg && <p className="mt-2.5 text-xs text-rose-400 font-medium">{errorMsg}</p>}

              <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground font-medium">
                <span>Quick try:</span>
                <button
                  type="button"
                  onClick={() => handleQuickTry('octocat')}
                  className="px-3.5 py-1.5 rounded-full bg-white/[0.045] hover:bg-white/[0.1] border border-white/12 text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  @octocat
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickTry('torvalds')}
                  className="px-3.5 py-1.5 rounded-full bg-white/[0.045] hover:bg-white/[0.1] border border-white/12 text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  @torvalds
                </button>
              </div>
            </div>

            {/* Trust Signals */}
            <div className="mt-5 sm:mt-6 flex flex-wrap items-center gap-y-2.5 gap-x-6 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-[var(--success)]" />
                <span>100% Official &amp; Permanent</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Lock className="size-4 text-[var(--success)]" />
                <span>Zero Password Needed</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-[var(--success)]" />
                <span>Safe Isolated Workflow</span>
              </div>
            </div>

            <OAuthInlineNotice className="mt-3" />
          </div>

          {/* Right Column: Interactive Before / After Transformation */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <Card
              onMouseEnter={() => setIsAutoPaused(true)}
              onMouseLeave={() => {
                setIsAutoPaused(false);
                setHoveredBadgeId(null);
              }}
              className={`relative w-full max-w-md py-0 gap-0 rounded-3xl overflow-hidden bg-transparent gitglow-glass-panel transition-all duration-500 ${
                isLitState
                  ? 'hover:border-primary/40 shadow-[0_24px_60px_rgba(0,0,0,0.55)]'
                  : 'opacity-90'
              }`}
            >
              {/* Subtle top hairline accent */}
              <div
                className={`h-px w-full transition-opacity duration-500 bg-gradient-to-r from-transparent via-primary/50 to-transparent ${
                  isLitState ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {/* Top Bar */}
              <div
                className={`px-4 py-3 border-b flex items-center justify-between gap-2 transition-colors duration-500 ${
                  isLitState ? 'bg-black/25 border-white/10' : 'bg-black/35 border-white/10'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {scannedUser?.avatarUrl ? (
                    <img
                      src={scannedUser.avatarUrl}
                      alt={scannedUser.username}
                      width={26}
                      height={26}
                      className="size-6 rounded-full border border-border object-cover shrink-0"
                    />
                  ) : (
                    <div
                      className={`size-6 rounded-full border flex items-center justify-center shrink-0 transition-colors duration-300 ${
                        liveTypedHandle
                          ? 'bg-primary/15 border-primary/40 text-primary'
                          : 'bg-secondary border-border text-foreground'
                      }`}
                    >
                      <Github className="size-3.5" />
                    </div>
                  )}
                  <span className="text-xs font-semibold truncate transition-colors duration-200">
                    <span className="text-muted-foreground">github.com/</span>
                    <span className={liveTypedHandle && !scannedUser ? 'text-primary' : 'text-foreground'}>
                      {displayHandle}
                    </span>
                  </span>
                </div>

                {scannedUser || isScanning ? (
                  <Badge variant="outline" className="gap-1.5 text-[10px] font-semibold text-foreground shrink-0">
                    <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                    <span>{isScanning ? 'AUDITING' : 'LIVE AUDIT'}</span>
                  </Badge>
                ) : (
                  <div
                    role="tablist"
                    aria-label="Compare GitHub profile before and after GitGlow"
                    className="relative inline-flex items-center p-0.5 rounded-full bg-background border border-border text-[11px] shrink-0 overflow-hidden"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewMode === 'before'}
                      onClick={() => handleToggleMode('before')}
                      className={`relative z-10 px-3 py-1 rounded-full font-medium transition-all cursor-pointer ${
                        previewMode === 'before'
                          ? 'bg-secondary text-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Before
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewMode === 'after'}
                      onClick={() => handleToggleMode('after')}
                      className={`relative z-10 px-3 py-1 rounded-full font-bold transition-all cursor-pointer ${
                        previewMode === 'after'
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      After GitGlow
                    </button>

                    {!isAutoPaused && (
                      <motion.div
                        key={previewMode}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 4.5, ease: 'linear' }}
                        style={{ transformOrigin: 'left' }}
                        className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-primary/60 pointer-events-none"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className="p-4 sm:p-5 flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-foreground font-heading truncate">
                        @{displayHandle}
                      </span>
                      <div className="hidden sm:flex items-center gap-[2px]" aria-hidden="true">
                        {CONTRIB_CELLS.map((level, i) => (
                          <span
                            key={i}
                            className={`size-[5px] rounded-[1px] transition-colors duration-500 ${
                              isLitState ? CONTRIB_AFTER_COLORS[level] : 'bg-secondary'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="text-xs sm:text-[13px] font-semibold font-heading mt-1 tabular-nums">
                      {scannedUser ? (
                        <span className="text-foreground">
                          {scannedUser.earnedBadgeIds.length} of 5 Official Badges Earned
                        </span>
                      ) : previewMode === 'after' ? (
                        <span className="text-foreground">
                          <span className="line-through text-muted-foreground/50 mr-1.5 font-medium">
                            0
                          </span>
                          <span className="text-primary">→ 5</span> Official Badges
                        </span>
                      ) : (
                        <span className="text-muted-foreground">0 Official Badges</span>
                      )}
                    </div>
                  </div>

                  {scannedUser ? (
                    <div className="text-right shrink-0">
                      <span className="text-xl font-bold font-heading text-foreground tabular-nums">
                        {scannedUser.score}
                      </span>
                      <span className="text-xs text-muted-foreground"> / 100</span>
                    </div>
                  ) : (
                    <Badge
                      variant={previewMode === 'after' ? 'success' : 'outline'}
                      className="text-[11px] font-medium shrink-0"
                    >
                      {previewMode === 'after' ? '5 / 5 Unlocked' : 'Empty Shelf'}
                    </Badge>
                  )}
                </div>

                {/* Inner Showcase Shelf */}
                <div
                  className={`relative p-3.5 sm:p-4 rounded-2xl border transition-colors duration-500 overflow-hidden ${
                    isLitState ? 'bg-white/[0.035] border-white/10' : 'bg-white/[0.02] border-white/8'
                  }`}
                >
                  <div
                    className={`relative z-10 flex items-center justify-between mb-3`}
                  >
                    <span className="text-xs font-medium text-foreground flex items-center gap-1.5">
                      <Award
                        className={`size-3.5 transition-colors duration-300 ${
                          isLitState ? 'text-primary' : 'text-muted-foreground/60'
                        }`}
                      />
                      <span>Achievements</span>
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {scannedUser
                        ? 'Verified via GitHub API'
                        : previewMode === 'after'
                          ? 'Hover any medal to inspect'
                          : 'Default GitHub view'}
                    </span>
                  </div>

                  <div className="relative z-10">
                    {scannedUser ? (
                      <div className="grid grid-cols-5 gap-1.5 sm:gap-2 py-1">
                        {HERO_BADGES.map((badge, idx) => {
                          const isEarned = scannedUser.earnedBadgeIds.includes(badge.id);
                          const isPending = scannedUser.processingBadgeIds.includes(badge.id);

                          return (
                            <motion.div
                              key={badge.id}
                              initial={{ opacity: 0, y: 8, scale: 0.9 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              transition={{ duration: 0.25, delay: idx * 0.05 }}
                              className="flex flex-col items-center text-center group/badge"
                            >
                              <div
                                className={`relative size-10 sm:size-12 rounded-full flex items-center justify-center transition-all ${
                                  isEarned
                                    ? 'ring-2 ring-[var(--success)]/70'
                                    : isPending
                                      ? 'ring-2 ring-[var(--info)]/70'
                                      : 'opacity-30 grayscale'
                                }`}
                              >
                                <picture>
                                  <source type="image/webp" srcSet={badge.webp} />
                                  <img
                                    src={badge.png}
                                    alt={badge.alt}
                                    width={44}
                                    height={44}
                                    loading="eager"
                                    decoding="async"
                                    className="size-9 sm:size-11 object-contain"
                                  />
                                </picture>
                              </div>
                              <span className="mt-1.5 text-[10px] font-medium text-foreground leading-tight">
                                {badge.name}
                              </span>
                              <span
                                className={`text-[9px] mt-0.5 font-medium ${
                                  isEarned
                                    ? 'text-[var(--success)]'
                                    : isPending
                                      ? 'text-[var(--info)]'
                                      : 'text-muted-foreground'
                                }`}
                              >
                                {isEarned ? 'Earned' : isPending ? 'Pending' : 'Missing'}
                              </span>
                            </motion.div>
                          );
                        })}
                      </div>
                    ) : (
                      <AnimatePresence mode="wait">
                        {previewMode === 'after' ? (
                          <motion.div
                            key="after"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.18 }}
                          >
                            <div className="grid grid-cols-5 gap-1.5 sm:gap-2 py-1">
                              {HERO_BADGES.map((badge, idx) => {
                                const isHovered = hoveredBadgeId === badge.id;
                                return (
                                  <motion.button
                                    key={badge.id}
                                    type="button"
                                    onMouseEnter={() => setHoveredBadgeId(badge.id)}
                                    onFocus={() => setHoveredBadgeId(badge.id)}
                                    onClick={() => setHoveredBadgeId(isHovered ? null : badge.id)}
                                    initial={{ opacity: 0, y: 10, scale: 0.85 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    transition={{
                                      duration: 0.28,
                                      delay: idx * 0.06,
                                      ease: [0.22, 1, 0.36, 1],
                                    }}
                                    className="flex flex-col items-center text-center cursor-pointer outline-none group/medal"
                                  >
                                    <div
                                      className={`relative size-10 sm:size-12 rounded-full flex items-center justify-center bg-card transition-all duration-200 ${
                                        isHovered
                                          ? '-translate-y-1 scale-110 ring-2 ring-primary'
                                          : 'ring-1 ring-border group-hover/medal:ring-foreground/30 group-hover/medal:-translate-y-0.5'
                                      }`}
                                    >
                                      <picture>
                                        <source type="image/webp" srcSet={badge.webp} />
                                        <img
                                          src={badge.png}
                                          alt={badge.alt}
                                          width={44}
                                          height={44}
                                          loading="eager"
                                          decoding="async"
                                          className="size-9 sm:size-11 object-contain"
                                        />
                                      </picture>
                                      {badge.tier && (
                                        <span className="absolute -bottom-0.5 -right-1 px-1 py-px rounded-full bg-primary text-primary-foreground text-[9px] font-bold leading-none shadow-xs">
                                          {badge.tier}
                                        </span>
                                      )}
                                    </div>
                                    <span
                                      className={`mt-1.5 text-[10px] font-medium leading-tight transition-colors ${
                                        isHovered ? 'text-primary' : 'text-foreground'
                                      }`}
                                    >
                                      {badge.name}
                                    </span>
                                  </motion.button>
                                );
                              })}
                            </div>

                            {/* Tactile Inspect Bar */}
                            <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between text-[11px] min-h-[28px]">
                              {hoveredBadge ? (
                                <span className="flex items-center gap-1.5 font-medium text-primary">
                                  <Sparkles className="size-3.5 shrink-0" />
                                  <span>
                                    {hoveredBadge.name}: {hoveredBadge.criteria}
                                  </span>
                                </span>
                              ) : (
                                <span className="flex items-center gap-1.5 font-medium text-[var(--success)]">
                                  <CheckCircle2 className="size-3.5 shrink-0" />
                                  <span>Awarded natively on github.com</span>
                                </span>
                              )}
                              <span className="text-muted-foreground text-[10px] shrink-0">
                                Permanent
                              </span>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="before"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.18 }}
                          >
                            <div className="grid grid-cols-5 gap-1.5 sm:gap-2 py-1">
                              {HERO_BADGES.map((badge) => (
                                <div key={badge.id} className="flex flex-col items-center text-center">
                                  <div className="size-10 sm:size-12 rounded-full border border-dashed border-border bg-secondary/40 flex items-center justify-center">
                                    <Lock className="size-4 text-muted-foreground/60" />
                                  </div>
                                  <span className="mt-1.5 text-[10px] font-medium text-muted-foreground/70 leading-tight">
                                    {badge.name}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="mt-3 pt-2.5 border-t border-border/70 flex items-center justify-between text-[11px] text-muted-foreground min-h-[28px]">
                              <span>Overlooked in a 6-sec recruiter scan</span>
                              <button
                                type="button"
                                onClick={() => handleToggleMode('after')}
                                className="text-primary font-semibold hover:underline cursor-pointer shrink-0"
                              >
                                See After →
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    )}
                  </div>
                </div>
              </div>

              {/* Ownership Footer */}
              <div
                className={`px-4 sm:px-5 py-2.5 border-t flex items-center justify-between text-[11px] transition-colors duration-500 ${
                  isLitState
                    ? 'bg-black/20 border-white/10 text-muted-foreground'
                    : 'bg-black/30 border-white/10 text-muted-foreground/80'
                }`}
              >
                <span className="truncate pr-2">
                  Visible on <span className="text-foreground font-medium">github.com/{displayHandle}</span>
                </span>
                <span className="text-foreground font-medium shrink-0">
                  {scannedUser
                    ? `${Math.max(0, 5 - scannedUser.earnedBadgeIds.length)} claimable below`
                    : isLitState
                      ? 'Yours permanently'
                      : '3-sec free check'}
                </span>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};
