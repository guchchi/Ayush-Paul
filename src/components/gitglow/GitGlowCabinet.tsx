import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Trophy,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  GitPullRequest,
  FolderGit2,
  MessageSquare,
  Search,
  Zap,
  Github,
  BarChart3,
  Lightbulb,
  Copy,
  Check,
} from 'lucide-react';
import { BadgeStatusEvaluation } from '../../lib/gitglow/gitglow-api';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs';
import { Skeleton } from '../ui/skeleton';
import { Separator } from '../ui/separator';

export interface BadgeSlotState {
  id: string;
  name: string;
  icon: string;
  estimatedTime: string;
  difficulty: string;
  status: 'earned' | 'processing' | 'available';
  statusLabel: string;
}

interface GitGlowCabinetProps {
  isScanning?: boolean;
  scanError?: string | null;
  connectedUsername?: string | null;
  onAuditUsername?: (username: string) => void;
  scannedUser: {
    username: string;
    avatarUrl?: string;
    score: number;
    potentialScore?: number;
    earnedBadgeIds: string[];
    processingBadgeIds: string[];
    publicRepos?: number;
    totalMergedPrs?: number;
    totalIssuesClosed?: number;
    pullSharkTier?: string;
    badgeEvaluations?: Record<string, BadgeStatusEvaluation>;
  } | null;
  onSelectBadge: (badgeId: string) => void;
  onClaimRecommended?: (badgeId: string) => void;
}

const AUTOMATED_BADGES: {
  id: string;
  name: string;
  image: string;
  webpImage: string;
  alt: string;
  time: string;
  minutes: number;
  difficulty: string;
  description: string;
}[] = [
  {
    id: 'pull-shark',
    name: 'Pull Shark',
    image: '/images/badges/pull-shark.png',
    webpImage: '/images/badges/pull-shark.webp',
    alt: 'GitHub Pull Shark Achievement Badge - Merged Pull Requests Trophy',
    time: '~5 min',
    minutes: 5,
    difficulty: 'Easy',
    description: 'Merge 2+ PRs in a public repo.',
  },
  {
    id: 'quickdraw',
    name: 'Quickdraw',
    image: '/images/badges/quickdraw.png',
    webpImage: '/images/badges/quickdraw.webp',
    alt: 'GitHub Quickdraw Achievement Badge - Closed in under 5 minutes Trophy',
    time: '~2 min',
    minutes: 2,
    difficulty: 'Very Easy',
    description: 'Close an issue within 5 minutes.',
  },
  {
    id: 'yolo',
    name: 'YOLO',
    image: '/images/badges/yolo.png',
    webpImage: '/images/badges/yolo.webp',
    alt: 'GitHub YOLO Achievement Badge - Merge Without Code Review Trophy',
    time: '~2 min',
    minutes: 2,
    difficulty: 'Easy',
    description: 'Merge a PR without code review.',
  },
  {
    id: 'pair-extraordinaire',
    name: 'Pair Extraordinaire',
    image: '/images/badges/pair-extraordinaire.png',
    webpImage: '/images/badges/pair-extraordinaire.webp',
    alt: 'GitHub Pair Extraordinaire Achievement Badge - Co-authored Commit Trophy',
    time: '~5 min',
    minutes: 5,
    difficulty: 'Medium',
    description: 'Co-author a merged pull request.',
  },
  {
    id: 'galaxy-brain',
    name: 'Galaxy Brain',
    image: '/images/badges/galaxy-brain.png',
    webpImage: '/images/badges/galaxy-brain.webp',
    alt: 'GitHub Galaxy Brain Achievement Badge - Accepted Discussion Answer Trophy',
    time: '~5 min',
    minutes: 5,
    difficulty: 'Medium',
    description: 'Get an accepted discussion answer.',
  },
];

const QUICK_WIN_ORDER = ['quickdraw', 'yolo', 'pull-shark', 'pair-extraordinaire', 'galaxy-brain'];

function formatShortTier(tier?: string): string | null {
  if (!tier || tier === 'None' || tier === 'Default (Unlocked)') return null;
  if (tier.includes('x4')) return '×4';
  if (tier.includes('x3')) return '×3';
  if (tier.includes('x2')) return '×2';
  return null;
}

export const GitGlowCabinet: React.FC<GitGlowCabinetProps> = ({
  isScanning = false,
  scanError = null,
  connectedUsername = null,
  onAuditUsername,
  scannedUser,
  onSelectBadge,
  onClaimRecommended,
}) => {
  const [showFormula, setShowFormula] = useState(false);
  const [filterTab, setFilterTab] = useState<'all' | 'claimable' | 'earned'>('all');
  const [isSwitchingHandle, setIsSwitchingHandle] = useState(false);
  const [switchInput, setSwitchInput] = useState('');
  const [quickAuditInput, setQuickAuditInput] = useState('');
  const [copiedReadmeBadge, setCopiedReadmeBadge] = useState(false);

  const isPreScan = !scannedUser;
  const username = scannedUser ? scannedUser.username : '';
  const score = scannedUser ? scannedUser.score : null;
  const potentialScore = scannedUser?.potentialScore ?? 100;
  const scoreGain = score !== null ? Math.max(0, potentialScore - score) : 0;
  const earnedIds = scannedUser ? scannedUser.earnedBadgeIds : [];
  const processingIds = scannedUser ? scannedUser.processingBadgeIds : [];

  const isViewingAnotherAccount = Boolean(
    !isPreScan &&
      connectedUsername &&
      username.toLowerCase() !== connectedUsername.toLowerCase()
  );

  useEffect(() => {
    setFilterTab('all');
    setIsSwitchingHandle(false);
    setSwitchInput('');
    setCopiedReadmeBadge(false);
  }, [username]);

  const earnedCount = earnedIds.filter((id) => AUTOMATED_BADGES.some((b) => b.id === id)).length;
  const claimableBadges = AUTOMATED_BADGES.filter(
    (b) => !earnedIds.includes(b.id) && !processingIds.includes(b.id)
  );
  const claimableCount = claimableBadges.length;
  const totalClaimMinutes = claimableBadges.reduce((acc, b) => acc + b.minutes, 0);

  const firstAvailableBadge =
    QUICK_WIN_ORDER.map((id) => claimableBadges.find((b) => b.id === id)).find(Boolean) ||
    claimableBadges[0];

  const visibleBadges =
    isPreScan || filterTab === 'all'
      ? AUTOMATED_BADGES
      : filterTab === 'claimable'
        ? AUTOMATED_BADGES.filter((b) => !earnedIds.includes(b.id))
        : AUTOMATED_BADGES.filter((b) => earnedIds.includes(b.id));

  const desktopGridCols =
    visibleBadges.length <= 2
      ? 'md:grid-cols-2 max-w-2xl'
      : visibleBadges.length === 3
        ? 'md:grid-cols-3 max-w-4xl'
        : visibleBadges.length === 4
          ? 'md:grid-cols-4'
          : 'md:grid-cols-5';

  const handleSwitchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAuditUsername) return;
    const cleaned = switchInput
      .trim()
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .replace(/^@/, '')
      .split('/')[0]
      .split('?')[0];
    if (!cleaned) return;
    setIsSwitchingHandle(false);
    setSwitchInput('');
    onAuditUsername(cleaned);
  };

  const handleQuickAuditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAuditUsername) return;
    const cleaned = quickAuditInput
      .trim()
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .replace(/^@/, '')
      .split('/')[0]
      .split('?')[0];
    if (!cleaned) return;
    setQuickAuditInput('');
    onAuditUsername(cleaned);
  };

  const handleCopyReadmeBadge = async () => {
    if (!username) return;
    const markdown = `[![GitHub Badges](https://img.shields.io/badge/GitHub%20Badges-${earnedCount}%2F5%20Unlocked-D7FF36?style=flat-square&logo=github)](https://gitglow.in/?username=${encodeURIComponent(username)})`;
    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedReadmeBadge(true);
      setTimeout(() => setCopiedReadmeBadge(false), 2000);
    } catch {
      // Clipboard blocked; no-op
    }
  };

  const getPersonalizedCardCopy = (badge: typeof AUTOMATED_BADGES[number], isEarned: boolean): string => {
    if (isPreScan) return badge.description;
    const evalData = scannedUser?.badgeEvaluations?.[badge.id];

    if (badge.id === 'pull-shark') {
      const prs = scannedUser?.totalMergedPrs ?? 0;
      const tier = formatShortTier(scannedUser?.pullSharkTier);
      if (isEarned) {
        return tier
          ? `Tier ${tier} active (${prs} merged PRs detected).`
          : `Verified on profile (${prs} merged PRs detected).`;
      }
      if (prs === 1) return '1 of 2 merged PRs detected: 1 more needed.';
      return '0 of 2 merged PRs found: requires 2 merged PRs.';
    }

    if (badge.id === 'quickdraw') {
      const closed = scannedUser?.totalIssuesClosed ?? 0;
      if (isEarned) return evalData?.detail || 'Fast <5 min resolution verified on profile.';
      if (closed > 0) return `${closed} closed issue(s) found, none under 5 min.`;
      return 'No issue closed under 5 min yet.';
    }

    if (isEarned) return 'Verified live on your GitHub profile.';
    return badge.description;
  };

  return (
    <section
      id="cabinet"
      className="relative overflow-hidden scroll-mt-20 sm:scroll-mt-24 py-16 md:py-24 bg-background text-foreground"
    >
      <span id="badges" className="scroll-mt-20 sm:scroll-mt-24 block h-0 w-0 overflow-hidden" aria-hidden="true" />
      {/* Multi-Layer Ambient Refraction Orbs (gives frosted glassmorphism real depth) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-[-6%] w-[680px] h-[480px] rounded-full opacity-80 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 60% 40%, oklch(0.895 0.165 122 / 0.2) 0%, oklch(0.895 0.165 122 / 0.06) 45%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-[8%] w-[560px] h-[360px] rounded-full opacity-75 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 40% 60%, oklch(0.62 0.16 250 / 0.14) 0%, oklch(0.55 0.12 220 / 0.05) 45%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 right-[12%] w-[520px] h-[340px] rounded-full opacity-70 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 55% 55%, oklch(0.895 0.165 122 / 0.12) 0%, transparent 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute top-10 right-[max(2%,calc(50%-640px))] text-primary/[0.055]"
      >
        <Github className="size-56 stroke-[1.25]" />
      </div>

      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col gap-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/25 text-[10px] font-bold uppercase tracking-[0.2em] w-fit">
                <Trophy className="size-3" />
                <span>Achievement Trophies</span>
              </span>
              {!isPreScan && !isScanning && (
                <div className="inline-flex items-center gap-1.5">
                  <Badge variant="success" className="rounded-full px-3 py-1 text-xs font-semibold">
                    {earnedCount} On Profile
                  </Badge>
                  <Badge variant="outline" className="rounded-full px-3 py-1 text-xs font-semibold text-foreground/85">
                    {claimableCount} Claimable
                  </Badge>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-3xl sm:text-[34px] lg:text-[38px] font-extrabold font-heading text-foreground tracking-tight leading-[1.12]">
                {isScanning ? (
                  'Auditing GitHub Profile...'
                ) : isPreScan ? (
                  <>
                    Claim Your Missing{' '}
                    <span className="font-editorial-serif italic font-normal text-primary">
                      GitHub Badges
                    </span>
                  </>
                ) : (
                  <>
                    @{username}’s{' '}
                    <span className="font-editorial-serif italic font-normal text-primary">
                      Achievement
                    </span>{' '}
                    Cabinet
                  </>
                )}
              </h2>

              {!isPreScan && !isScanning && onAuditUsername && !isSwitchingHandle && (
                <button
                  type="button"
                  onClick={() => setIsSwitchingHandle(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[34px] rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/12 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <RefreshCw className="size-3.5" />
                  <span>Switch handle</span>
                </button>
              )}

              {!isPreScan && !isScanning && scannedUser && (
                <button
                  type="button"
                  onClick={handleCopyReadmeBadge}
                  title="Copy Markdown achievement badge for your GitHub README"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[34px] rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/12 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {copiedReadmeBadge ? (
                    <Check className="size-3.5 text-primary" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  <span>{copiedReadmeBadge ? 'Copied README Badge!' : 'Copy README Badge'}</span>
                </button>
              )}
            </div>

            {isSwitchingHandle && (
              <form onSubmit={handleSwitchSubmit} className="flex items-center gap-2 max-w-sm">
                <label htmlFor="cabinet-switch-handle" className="sr-only">
                  Enter GitHub username to audit
                </label>
                <input
                  id="cabinet-switch-handle"
                  type="text"
                  value={switchInput}
                  onChange={(e) => setSwitchInput(e.target.value)}
                  placeholder="Enter your GitHub handle"
                  autoFocus
                  className="flex-1 h-11 sm:h-10 px-3 bg-card border border-input focus:border-ring rounded-lg text-base sm:text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck="false"
                />
                <button
                  type="submit"
                  className="h-11 sm:h-10 px-4 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Audit
                </button>
                <button
                  type="button"
                  onClick={() => setIsSwitchingHandle(false)}
                  className="h-10 px-3 rounded-lg bg-secondary hover:bg-accent border border-border text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Cancel
                </button>
              </form>
            )}

            {/* Personalized Summary + Unified Inline Telemetry */}
            {!isPreScan && !isScanning && scannedUser ? (
              <div className="flex flex-col gap-2.5">
                <p className="text-sm sm:text-base text-muted-foreground max-w-2xl font-normal">
                  {claimableCount > 0 ? (
                    <>
                      Found{' '}
                      <span className="text-foreground font-semibold tabular-nums">
                        {earnedCount} of 5
                      </span>{' '}
                      official tracks earned. Claiming the remaining{' '}
                      <span className="text-foreground font-semibold tabular-nums">
                        {claimableCount}
                      </span>{' '}
                      takes ~{totalClaimMinutes} min
                      {scoreGain > 0
                        ? ` and lifts your score from ${score} to ${potentialScore}`
                        : ''}
                      .
                    </>
                  ) : (
                    <>
                      All 5 automated GitHub tracks are active or queued on{' '}
                      <span className="text-primary font-semibold">@{username}</span>.
                    </>
                  )}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <FolderGit2 className="size-3.5 text-muted-foreground/75" />
                    <span>
                      <strong className="font-semibold text-foreground">
                        {scannedUser.publicRepos ?? 0}
                      </strong>{' '}
                      public repos
                    </span>
                  </span>
                  <Separator orientation="vertical" className="hidden sm:block h-3.5" />
                  <span className="inline-flex items-center gap-1.5">
                    <GitPullRequest className="size-3.5 text-muted-foreground/75" />
                    <span>
                      <strong className="font-semibold text-foreground">
                        {scannedUser.totalMergedPrs ?? 0}
                      </strong>{' '}
                      merged PRs
                    </span>
                  </span>
                  <Separator orientation="vertical" className="hidden sm:block h-3.5" />
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquare className="size-3.5 text-muted-foreground/75" />
                    <span>
                      <strong className="font-semibold text-foreground">
                        {scannedUser.totalIssuesClosed ?? 0}
                      </strong>{' '}
                      closed issues
                    </span>
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-sm sm:text-base text-muted-foreground max-w-xl font-normal mt-0.5">
                Pick any badge below to claim in 1 click, or copy the commands to run locally.
              </p>
            )}
          </div>

          {/* Pre-scan Inline Quick-Check Card OR Audited Profile Score Card */}
          {isPreScan && !isScanning && onAuditUsername ? (
            <Card className="relative p-5 gap-3 shrink-0 rounded-3xl bg-transparent gitglow-glass-panel w-full md:w-[400px]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Search className="size-3.5 text-primary shrink-0" />
                  <span>Check your score in 3s</span>
                </span>
                <span className="text-[11px] text-muted-foreground font-medium">
                  Free · Zero OAuth
                </span>
              </div>
              <form onSubmit={handleQuickAuditSubmit} className="flex items-center gap-2">
                <label htmlFor="cabinet-quick-audit" className="sr-only">
                  GitHub username to audit
                </label>
                <div className="flex-1 min-w-0 flex items-center gap-2 h-11 sm:h-10 px-3.5 bg-background/80 border border-white/10 focus-within:border-primary/70 rounded-full transition-colors">
                  <Github className="size-3.5 text-muted-foreground shrink-0" />
                  <input
                    id="cabinet-quick-audit"
                    type="text"
                    value={quickAuditInput}
                    onChange={(e) => setQuickAuditInput(e.target.value)}
                    placeholder="your-github-handle"
                    className="w-full min-w-0 bg-transparent text-base sm:text-xs text-foreground placeholder:text-muted-foreground/80 outline-none"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck="false"
                  />
                </div>
                <button
                  type="submit"
                  className="h-11 sm:h-10 px-4 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-[11px] uppercase tracking-wider shrink-0 inline-flex items-center gap-1 shadow-[0_0_20px_rgba(209,243,77,0.22)] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>Check</span>
                  <ArrowRight className="size-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onAuditUsername('torvalds')}
                  title="Preview live audit with @torvalds"
                  className="h-10 px-3.5 rounded-full bg-secondary/80 hover:bg-accent border border-white/10 text-xs font-semibold text-muted-foreground hover:text-foreground shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Demo
                </button>
              </form>
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground/80">
                <ShieldCheck className="size-3 text-primary/80 shrink-0" />
                <span>Uses public GitHub API — no password or write token required</span>
              </div>
            </Card>
          ) : (
            <Card className="py-4 px-5 gap-3 shrink-0 rounded-2xl bg-transparent gitglow-glass-panel min-w-[265px]">
              <div className="flex items-center gap-4">
                {scannedUser?.avatarUrl ? (
                  <img
                    src={scannedUser.avatarUrl}
                    alt={username}
                    className="size-11 rounded-full bg-secondary border border-white/15 object-cover shrink-0"
                  />
                ) : (
                  <div className="size-11 rounded-full bg-secondary border border-white/15 flex items-center justify-center shrink-0">
                    <Trophy className="size-4 text-muted-foreground" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider whitespace-nowrap">
                      Profile Score
                    </span>
                    {!isPreScan && !isScanning && scoreGain > 0 && (
                      <Badge variant="success" className="text-[10px] font-medium tabular-nums">
                        +{scoreGain} pts available
                      </Badge>
                    )}
                  </div>
                  <div className="text-2xl font-extrabold font-heading text-foreground tabular-nums leading-none mt-1">
                    {isScanning ? (
                      <Skeleton className="w-12 h-6 align-middle inline-block" />
                    ) : (
                      <>
                        {score !== null ? score : '--'}{' '}
                        <span className="text-xs text-muted-foreground font-normal">/ 100</span>
                      </>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFormula(!showFormula)}
                  className="ml-1 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-muted-foreground hover:text-foreground transition-colors cursor-pointer text-xs flex items-center gap-1 shrink-0"
                  title="How is score calculated?"
                >
                  <HelpCircle className="size-3.5" />
                  <span className="hidden sm:inline text-[11px] font-medium">Formula</span>
                  {showFormula ? (
                    <ChevronUp className="size-3.5" />
                  ) : (
                    <ChevronDown className="size-3.5" />
                  )}
                </button>
              </div>
              {!isScanning && score !== null && (
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary shadow-[0_0_12px_rgba(209,243,77,0.45)] transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                  />
                </div>
              )}
            </Card>
          )}
        </div>

        {/* Formula Accordion */}
        <AnimatePresence>
          {showFormula && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <Card className="py-5 px-5 gap-3 bg-card text-xs text-muted-foreground">
                <div className="font-semibold text-foreground text-sm font-heading flex items-center justify-between">
                  <span>GitGlow Score Calculation (100-Point Formula)</span>
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">
                    Total = 100 pts
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-3 rounded-lg bg-background/60 border border-border">
                    <div className="font-semibold text-foreground">5 Active Badges (50 pts)</div>
                    <div className="text-[11px] mt-1">
                      10 pts for each automated official badge unlocked.
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-background/60 border border-border">
                    <div className="font-semibold text-foreground">Merged PR Activity (20 pts)</div>
                    <div className="text-[11px] mt-1">
                      Pull requests merged cleanly into default branches.
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-background/60 border border-border">
                    <div className="font-semibold text-foreground">
                      Fast Issue Resolution (15 pts)
                    </div>
                    <div className="text-[11px] mt-1">
                      Issues triaged and closed in under 300 seconds.
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-background/60 border border-border">
                    <div className="font-semibold text-foreground">Discussions &amp; Q&amp;A (15 pts)</div>
                    <div className="text-[11px] mt-1">
                      Accepted answers and collaborative community posts.
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scan Error Banner (404 Not Found / 403 Rate Limited) */}
        {!isScanning && scanError && (
          <Card className="py-4 px-5 gap-3 border-rose-500/30 bg-rose-500/[0.08]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs sm:text-sm font-semibold text-rose-200">
                ❌ {scanError}
              </div>
              {onAuditUsername && (
                <button
                  type="button"
                  onClick={() => onAuditUsername(username)}
                  className="h-8 px-3.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-xs font-semibold text-foreground shrink-0 cursor-pointer"
                >
                  Try again
                </button>
              )}
            </div>
          </Card>
        )}

        {/* Private / Empty Profile Notice */}
        {!isScanning &&
          !scanError &&
          !isPreScan &&
          scannedUser &&
          (scannedUser.publicRepos ?? 0) === 0 &&
          (scannedUser.totalMergedPrs ?? 0) === 0 &&
          earnedCount === 0 && (
            <Card className="py-3.5 px-5 gap-2 border-white/12 bg-white/[0.03]">
              <div className="text-xs text-muted-foreground">
                <strong className="text-foreground">Private or empty public profile:</strong>{' '}
                No public repositories or merged PRs found for @{username}. All 5 starter badges are available to earn in a practice repo.
              </div>
            </Card>
          )}

        {/* Recommended Quick Win Banner (Post-Audit State Only — avoids repeating Hero scan CTA) */}
        {isScanning ? (
          <Card className="py-4 px-5 gap-0 flex-row items-center">
            <Skeleton className="size-10 rounded-lg mr-3.5" />
            <div className="flex flex-col gap-2 flex-1">
              <Skeleton className="w-36 h-3" />
              <Skeleton className="w-64 max-w-full h-4" />
            </div>
          </Card>
        ) : isPreScan ? null : isViewingAnotherAccount && connectedUsername && onAuditUsername ? (
          <Card className="py-4 px-5 gap-4 border-[var(--info-border)]">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="size-10 shrink-0 rounded-lg bg-[var(--info-surface)] border border-[var(--info-border)] flex items-center justify-center text-[var(--info)]">
                  <ShieldCheck className="size-5" />
                </div>
                <div>
                  <div className="text-[11px] font-medium text-[var(--info)] uppercase tracking-wider">
                    Read-Only Preview · Signed in as @{connectedUsername}
                  </div>
                  <div className="text-sm font-semibold text-foreground font-heading mt-0.5">
                    Viewing @{username}’s badges. Switch to @{connectedUsername} to claim badges on
                    your profile.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onAuditUsername(connectedUsername)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <span>Audit @{connectedUsername}</span>
                <ArrowRight className="size-3.5" />
              </button>
            </div>
          </Card>
        ) : firstAvailableBadge ? (
          <Card className="p-5 sm:p-6 gap-4 rounded-2xl bg-transparent gitglow-glass-panel">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <picture className="size-12 shrink-0 flex items-center justify-center rounded-full gitglow-medal-stage">
                  <source type="image/webp" srcSet={firstAvailableBadge.webpImage} />
                  <img
                    src={firstAvailableBadge.image}
                    alt={firstAvailableBadge.alt}
                    width={42}
                    height={42}
                    loading="lazy"
                    decoding="async"
                    className="size-10 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
                  />
                </picture>
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                    <span className="size-1.5 rounded-full bg-primary shrink-0" />
                    <span>
                      Recommended Quick Win · {claimableCount}{' '}
                      {claimableCount === 1 ? 'badge' : 'badges'} claimable (~{totalClaimMinutes}{' '}
                      min total)
                    </span>
                  </div>
                  <div className="text-base sm:text-lg font-extrabold text-foreground font-heading mt-0.5">
                    Start with {firstAvailableBadge.name} ({firstAvailableBadge.time})
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-0.5">
                    Opens guided preview &amp; CLI steps: nothing runs without your confirmation.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onClaimRecommended
                    ? onClaimRecommended(firstAvailableBadge.id)
                    : onSelectBadge(firstAvailableBadge.id)
                }
                className="w-full sm:w-auto px-6 py-3 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <span>Preview &amp; Claim</span>
                <ArrowRight className="size-3.5" />
              </button>
            </div>
          </Card>
        ) : (
          <Card className="relative overflow-hidden py-4 px-5 gap-3.5 rounded-2xl bg-gradient-to-r from-[var(--success-surface)] via-white/[0.04] to-primary/[0.14] backdrop-blur-md border-[var(--success-border)] shadow-[0_14px_34px_-16px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.1)]">
            <div
              aria-hidden="true"
              className="pointer-events-none hidden sm:block absolute -right-4 -bottom-6 text-primary/[0.12]"
            >
              <Github className="size-28 stroke-[1.5]" />
            </div>
            <div className="relative flex items-center gap-3.5">
              <div className="size-10 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-[0_0_20px_rgba(209,243,77,0.35)]">
                <CheckCircle2 className="size-5 stroke-[2.25]" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-primary uppercase tracking-wider">
                  All Tracks Complete
                </div>
                <div className="text-sm font-semibold text-foreground font-heading mt-0.5">
                  @{username} already holds or queued all 5 official automated badges!
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Filter Bar + Safety Reassurance (Post-Audit State Only) */}
        {!isPreScan && !isScanning && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <Tabs
              value={filterTab}
              onValueChange={(value) => setFilterTab(value as 'all' | 'claimable' | 'earned')}
            >
              <TabsList
                aria-label="Filter achievement badges"
                className="bg-white/[0.04] border-white/10 backdrop-blur-md p-1 rounded-full"
              >
                <TabsTrigger
                  value="all"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:border-primary data-[state=active]:shadow-[0_0_16px_rgba(209,243,77,0.28)]"
                >
                  All ({AUTOMATED_BADGES.length})
                </TabsTrigger>
                <TabsTrigger
                  value="claimable"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:border-primary data-[state=active]:shadow-[0_0_16px_rgba(209,243,77,0.28)]"
                >
                  Claimable ({claimableCount})
                </TabsTrigger>
                <TabsTrigger
                  value="earned"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:border-primary data-[state=active]:shadow-[0_0_16px_rgba(209,243,77,0.28)]"
                >
                  On Profile ({earnedCount})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-muted-foreground shrink-0" />
              <span>Pick any individual badge to claim or copy manual CLI commands</span>
            </div>
          </div>
        )}

        {/* ─── DESKTOP: Restrained shadcn Gallery Grid ─── */}
        <div className={`hidden md:grid gap-4 ${desktopGridCols}`}>
          {visibleBadges.map((badge) => {
            if (isScanning) {
              return (
                <Card key={badge.id} className="p-5 min-h-[282px] justify-between items-center">
                  <div className="w-full flex justify-between">
                    <Skeleton className="w-12 h-3.5" />
                    <Skeleton className="w-10 h-3.5" />
                  </div>
                  <Skeleton className="size-16 rounded-full" />
                  <div className="w-full flex flex-col gap-2 items-center">
                    <Skeleton className="w-24 h-4" />
                    <Skeleton className="w-32 h-3" />
                    <Skeleton className="w-full h-9 rounded-lg" />
                  </div>
                </Card>
              );
            }

            const isEarned = earnedIds.includes(badge.id);
            const isProcessing = processingIds.includes(badge.id);
            const pullSharkShortTier =
              badge.id === 'pull-shark' ? formatShortTier(scannedUser?.pullSharkTier) : null;
            const cardCopy = getPersonalizedCardCopy(badge, isEarned);

            const isClaimableHoverable = !isEarned && !isProcessing;

            return (
              <Card
                key={badge.id}
                role="button"
                tabIndex={0}
                aria-label={`${badge.name}: ${cardCopy}`}
                onClick={() => onSelectBadge(badge.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectBadge(badge.id);
                  }
                }}
                className={`group relative overflow-hidden p-6 gap-0 justify-between min-h-[308px] rounded-3xl items-center text-center cursor-pointer transition-[transform,border-color,box-shadow,background] duration-300 bg-transparent gitglow-glass-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isEarned
                    ? 'hover:border-primary/65 hover:-translate-y-1 hover:shadow-[0_18px_42px_-12px_rgba(209,243,77,0.16)]'
                    : isProcessing
                      ? 'border-[var(--info-border)]'
                      : 'gitglow-glass-card-claimable hover:-translate-y-1.5'
                }`}
              >
                {/* Top Specular Jewel-Case Rim */}
                <div
                  className={`pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent to-transparent transition-all duration-300 ${
                    isClaimableHoverable
                      ? 'via-white/20 group-hover:via-primary/90'
                      : isEarned
                        ? 'via-[var(--success-border)] group-hover:via-primary/70'
                        : 'via-white/10'
                  }`}
                />

                {/* Top Metadata Strip (Color-coded pill + Verified/1-Click indicator) */}
                <div className="w-full flex items-center justify-between text-xs min-h-[22px]">
                  {isEarned ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                      Earned
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        badge.difficulty === 'Medium'
                          ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                      }`}
                    >
                      {badge.difficulty}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 font-code text-[11px] text-foreground/80">
                    {isEarned ? (
                      <span className="inline-flex items-center gap-1 text-[var(--success)]">
                        <span>Verified</span>
                        <CheckCircle2 className="size-3 shrink-0" />
                      </span>
                    ) : (
                      <>
                        <Zap className="size-3 text-primary fill-primary/25 shrink-0" />
                        <span>1-Click</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Central Official Badge Artwork on Clean Dark Stage (pops forward on hover) */}
                <div
                  className={`relative size-20 rounded-full flex items-center justify-center my-3 transition-transform duration-300 group-hover:scale-110 ${
                    isEarned ? 'gitglow-medal-stage-earned' : 'gitglow-medal-stage'
                  }`}
                >
                  <picture className="size-full flex items-center justify-center">
                    <source type="image/webp" srcSet={badge.webpImage} />
                    <img
                      src={badge.image}
                      alt={badge.alt}
                      width={64}
                      height={64}
                      loading="lazy"
                      decoding="async"
                      className={`size-16 object-contain transition-all duration-300 drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)] group-hover:drop-shadow-[0_12px_24px_rgba(0,0,0,0.65)] ${
                        isEarned
                          ? 'opacity-100'
                          : isProcessing
                            ? 'scale-95 opacity-80'
                            : 'opacity-90 group-hover:opacity-100'
                      }`}
                    />
                  </picture>

                  {isProcessing && (
                    <div className="absolute inset-0 flex items-center justify-center bg-background/60 rounded-full backdrop-blur-xs">
                      <Clock className="size-5 text-[var(--info)] animate-spin" />
                    </div>
                  )}

                  {!isPreScan && isEarned && (
                    <div className="absolute -top-0.5 -right-0.5">
                      {pullSharkShortTier ? (
                        <Badge
                          variant="success"
                          className="rounded-full px-2 py-0.5 text-[11px] font-bold bg-card border-[var(--success-border)] shadow-xs"
                        >
                          {pullSharkShortTier}
                        </Badge>
                      ) : (
                        <div className="size-5 rounded-full bg-card border border-[var(--success-border)] text-[var(--success)] flex items-center justify-center shadow-xs">
                          <CheckCircle2 className="size-3" />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Strong Title Hierarchy, Present-Tense Goal & Lime CTA Snap */}
                <CardContent className="w-full px-0 flex flex-col gap-4">
                  <div>
                    <h3 className="font-extrabold text-lg font-heading text-foreground tracking-tight">
                      {badge.name}
                    </h3>
                    <p className="text-xs font-medium text-muted-foreground mt-1.5 leading-relaxed line-clamp-2 min-h-[36px]">
                      {cardCopy}
                    </p>
                  </div>

                  <div>
                    {isEarned ? (
                      <span className="inline-flex items-center justify-center gap-1.5 w-full h-10 px-4 rounded-full bg-white/[0.05] border border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] text-[11px] font-bold uppercase tracking-widest text-foreground/90 group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-all duration-200">
                        <span>
                          {pullSharkShortTier ? `View Details · ${pullSharkShortTier}` : 'View Details'}
                        </span>
                        <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </span>
                    ) : isProcessing ? (
                      <Badge
                        variant="info"
                        className="w-full h-10 rounded-full text-[11px] font-bold uppercase tracking-wider justify-center animate-pulse"
                      >
                        <span className="size-1.5 rounded-full bg-[var(--info)]" />
                        <span>Indexing (hours)</span>
                      </Badge>
                    ) : isViewingAnotherAccount ? (
                      <span className="inline-flex items-center justify-center gap-1.5 w-full h-10 px-4 rounded-full bg-white/[0.04] border border-white/10 text-[11px] font-bold uppercase tracking-widest text-muted-foreground transition-all duration-200">
                        <span>Preview Only</span>
                        <ArrowRight className="size-3.5" />
                      </span>
                    ) : (
                      <span className="inline-flex items-center justify-center gap-1.5 w-full h-10 px-4 rounded-full bg-white/[0.06] border border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] text-[11px] font-bold uppercase tracking-widest text-foreground group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary group-hover:shadow-[0_0_24px_rgba(209,243,77,0.3)] transition-all duration-200">
                        <span>Claim It</span>
                        <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* ─── MOBILE: Restrained Vertical List ─── */}
        <div className="md:hidden flex flex-col gap-3">
          {visibleBadges.map((badge) => {
            if (isScanning) {
              return (
                <Card key={badge.id} className="p-4 flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <Skeleton className="size-12 rounded-full" />
                    <div className="flex flex-col gap-2">
                      <Skeleton className="w-24 h-4" />
                      <Skeleton className="w-36 h-3" />
                    </div>
                  </div>
                  <Skeleton className="w-16 h-8 rounded-lg" />
                </Card>
              );
            }

            const isEarned = earnedIds.includes(badge.id);
            const isProcessing = processingIds.includes(badge.id);
            const pullSharkShortTier =
              badge.id === 'pull-shark' ? formatShortTier(scannedUser?.pullSharkTier) : null;
            const cardCopy = getPersonalizedCardCopy(badge, isEarned);

            return (
              <Card
                key={badge.id}
                role="button"
                tabIndex={0}
                aria-label={`${badge.name}: ${cardCopy}`}
                onClick={() => onSelectBadge(badge.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectBadge(badge.id);
                  }
                }}
                className={`p-4 rounded-2xl flex-row items-center justify-between gap-3 transition-all duration-150 active:scale-[0.99] cursor-pointer min-h-[64px] bg-transparent gitglow-glass-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isEarned
                    ? 'hover:border-[var(--success-border)]'
                    : isProcessing
                      ? 'border-[var(--info-border)]'
                      : 'gitglow-glass-card-claimable'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`size-13 rounded-full flex items-center justify-center shrink-0 relative ${
                      isEarned ? 'gitglow-medal-stage-earned' : 'gitglow-medal-stage'
                    }`}
                  >
                    <picture className="size-full flex items-center justify-center">
                      <source type="image/webp" srcSet={badge.webpImage} />
                      <img
                        src={badge.image}
                        alt={badge.alt}
                        width={44}
                        height={44}
                        loading="lazy"
                        decoding="async"
                        className={`size-11 object-contain drop-shadow-md ${
                          isEarned
                            ? 'opacity-100'
                            : isProcessing
                              ? 'opacity-85'
                              : isPreScan
                                ? 'opacity-85'
                                : 'opacity-95'
                        }`}
                      />
                    </picture>
                    {isProcessing && (
                      <div className="absolute inset-0 flex items-center justify-center bg-background/60 rounded-full">
                        <Clock className="size-4 text-[var(--info)] animate-spin" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-foreground font-heading truncate flex items-center gap-1.5">
                      <span>{badge.name}</span>
                      {isEarned && pullSharkShortTier && (
                        <Badge variant="success" className="text-[11px] px-1.5 py-0">
                          {pullSharkShortTier}
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground truncate mt-0.5">
                      {cardCopy}
                    </div>
                    <div className="text-xs text-muted-foreground/80 flex items-center gap-1.5 mt-0.5">
                      <span>{badge.difficulty}</span>
                      <span>·</span>
                      <span>{isEarned ? 'Verified' : '1-Click'}</span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  {isEarned ? (
                    <Badge variant="success" className="px-3 h-9 text-xs font-medium">
                      Earned
                    </Badge>
                  ) : isProcessing ? (
                    <Badge variant="info" className="px-3 h-9 text-xs font-medium">
                      Pending
                    </Badge>
                  ) : (
                    <span className="px-3 h-9 rounded-lg bg-secondary border border-border text-foreground font-medium text-xs inline-flex items-center gap-1">
                      <span>Preview</span>
                      <ArrowRight className="size-3.5" />
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>

        {/* Post-Audit Journey Insights Bar (links cleanly to upcoming Roadmap badges) */}
        {!isPreScan && !isScanning && scannedUser && (
          <Card className="p-5 sm:px-6 rounded-2xl bg-transparent gitglow-glass-panel">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="flex items-start sm:items-center gap-3.5 min-w-0 lg:min-w-[270px]">
                <div className="size-10 rounded-xl bg-primary/15 border border-primary/25 text-primary flex items-center justify-center shrink-0">
                  <BarChart3 className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-foreground font-heading">
                    Your GitHub Journey
                  </div>
                  <div className="text-xs text-muted-foreground tabular-nums mt-0.5">
                    {earnedCount}/5 Tracks Completed · {score ?? 0}% Profile Score
                  </div>
                  <div className="w-full max-w-[240px] h-1.5 rounded-full bg-white/10 overflow-hidden mt-2">
                    <div
                      className="h-full rounded-full bg-primary shadow-[0_0_10px_rgba(209,243,77,0.45)] transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.round((earnedCount / 5) * 100))}%` }}
                    />
                  </div>
                </div>
              </div>

              <Separator orientation="vertical" className="hidden lg:block h-10 bg-white/10" />

              <div className="flex items-start gap-2.5 flex-1 min-w-0">
                <Lightbulb className="size-4 text-primary shrink-0 mt-0.5" />
                <div className="text-xs text-muted-foreground leading-relaxed">
                  <span className="font-semibold text-foreground block">
                    {claimableCount === 0 ? 'Next Milestone' : 'Quick Tip'}
                  </span>
                  {claimableCount === 0
                    ? 'All 5 automated badges are verified. Explore Starstruck, Heart On Your Sleeve & roadmap tracks below.'
                    : `Click any remaining track above to inspect the isolated sandbox or copy its git & gh steps.`}
                </div>
              </div>

              <a
                href="#roadmap"
                className="inline-flex items-center justify-center gap-1.5 px-5 h-10 rounded-full bg-white/[0.06] hover:bg-primary border border-white/12 hover:border-primary text-xs font-bold uppercase tracking-wider text-foreground hover:text-primary-foreground transition-all shrink-0"
              >
                <span>Explore More</span>
                <ArrowRight className="size-3.5" />
              </a>
            </div>
          </Card>
        )}
      </div>
    </section>
  );
};
