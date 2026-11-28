import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Trophy,
  Lock,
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
    description: 'Merged 2+ pull requests into public repos.',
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
    description: 'Closed an issue or pull request within 5 minutes.',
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
    description: 'Merged a pull request directly without code review.',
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
    description: 'Co-authored a commit in a merged pull request.',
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
    description: 'Accepted answer on a repository discussion.',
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
      className="scroll-mt-20 sm:scroll-mt-24 py-16 md:py-24 bg-background text-foreground"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col gap-7">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <Trophy className="size-3.5 text-muted-foreground" />
              <span>Achievement Trophies</span>
              {isPreScan && !isScanning && (
                <Badge variant="outline" className="text-[10px] font-medium">
                  Ready to Audit
                </Badge>
              )}
              {!isPreScan && !isScanning && (
                <div className="inline-flex items-center gap-1.5 ml-0.5 normal-case tracking-normal">
                  <Badge variant="success" className="text-[11px] font-medium">
                    {earnedCount} On Profile
                  </Badge>
                  <Badge variant="outline" className="text-[11px] font-medium text-foreground/80">
                    {claimableCount} Claimable
                  </Badge>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold font-heading text-foreground tracking-tight">
                {isScanning
                  ? 'Auditing GitHub Profile...'
                  : isPreScan
                    ? 'Trophy Cabinet (5 Verified Slots)'
                    : `@${username}’s Achievement Cabinet`}
              </h2>

              {!isPreScan && !isScanning && onAuditUsername && !isSwitchingHandle && (
                <button
                  type="button"
                  onClick={() => setIsSwitchingHandle(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-secondary/55 hover:bg-secondary border border-border text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <RefreshCw className="size-3" />
                  <span>Switch handle</span>
                </button>
              )}
            </div>

            {isSwitchingHandle && (
              <form onSubmit={handleSwitchSubmit} className="flex items-center gap-2 max-w-sm">
                <input
                  type="text"
                  value={switchInput}
                  onChange={(e) => setSwitchInput(e.target.value)}
                  placeholder="Enter your GitHub handle"
                  autoFocus
                  className="flex-1 px-3 py-2 bg-card border border-input focus:border-ring rounded-lg text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck="false"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs transition-colors cursor-pointer"
                >
                  Audit
                </button>
                <button
                  type="button"
                  onClick={() => setIsSwitchingHandle(false)}
                  className="px-2.5 py-2 rounded-lg bg-secondary hover:bg-accent border border-border text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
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
                    <>All 5 automated GitHub tracks are active or queued on @{username}.</>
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
              <p className="text-sm sm:text-base text-muted-foreground max-w-xl font-normal">
                Official GitHub achievements verified through transparent git events. Click any
                trophy to inspect requirements or run the 1-click sandbox claim.
              </p>
            )}
          </div>

          {/* Score & Potential Uplift Card */}
          <Card className="py-3.5 px-4 gap-0 shrink-0 rounded-xl shadow-xs">
            <div className="flex items-center gap-4">
              {scannedUser?.avatarUrl ? (
                <img
                  src={scannedUser.avatarUrl}
                  alt={username}
                  className="size-10 rounded-full bg-secondary border border-border object-cover shrink-0"
                />
              ) : (
                <div className="size-10 rounded-full bg-secondary border border-border flex items-center justify-center shrink-0">
                  <Trophy className="size-4 text-muted-foreground" />
                </div>
              )}
              <div className="min-w-0">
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
                <div className="text-2xl font-bold font-heading text-foreground tabular-nums leading-none mt-1">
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
                className="ml-1 px-2.5 py-1.5 rounded-md bg-secondary/70 hover:bg-secondary border border-border text-muted-foreground hover:text-foreground transition-colors cursor-pointer text-xs flex items-center gap-1"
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
          </Card>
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

        {/* Recommended Quick Win Banner */}
        {isScanning ? (
          <Card className="py-4 px-5 gap-0 flex-row items-center">
            <Skeleton className="size-10 rounded-lg mr-3.5" />
            <div className="flex flex-col gap-2 flex-1">
              <Skeleton className="w-36 h-3" />
              <Skeleton className="w-64 max-w-full h-4" />
            </div>
          </Card>
        ) : isPreScan ? (
          <Card className="py-4 px-5 gap-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="size-10 shrink-0 rounded-lg bg-secondary border border-border flex items-center justify-center">
                  <Trophy className="size-4 text-primary" />
                </div>
                <div>
                  <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                    Start Your Free Audit
                  </div>
                  <div className="text-sm font-semibold text-foreground font-heading mt-0.5">
                    Enter your GitHub username above to audit your profile &amp; claim missing
                    badges
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  setTimeout(() => {
                    const input =
                      document.querySelector<HTMLInputElement>('section input[type="text"]');
                    input?.focus();
                  }, 400);
                }}
                className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <span>Audit My Profile</span>
                <ArrowRight className="size-3.5" />
              </button>
            </div>
          </Card>
        ) : isViewingAnotherAccount && connectedUsername && onAuditUsername ? (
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
          <Card className="py-4 px-5 gap-4">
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
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                    <span className="size-1.5 rounded-full bg-primary shrink-0" />
                    <span>
                      Recommended Quick Win · {claimableCount}{' '}
                      {claimableCount === 1 ? 'badge' : 'badges'} claimable (~{totalClaimMinutes}{' '}
                      min total)
                    </span>
                  </div>
                  <div className="text-sm sm:text-base font-semibold text-foreground font-heading mt-0.5">
                    Start with {firstAvailableBadge.name} ({firstAvailableBadge.time})
                  </div>
                  <p className="text-xs text-muted-foreground font-normal mt-0.5">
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
                className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <span>Preview &amp; Claim</span>
                <ArrowRight className="size-3.5" />
              </button>
            </div>
          </Card>
        ) : (
          <Card className="py-4 px-5 gap-3.5 border-[var(--success-border)]">
            <div className="flex items-center gap-3.5">
              <div className="size-10 shrink-0 rounded-lg bg-[var(--success-surface)] border border-[var(--success-border)] flex items-center justify-center text-[var(--success)]">
                <CheckCircle2 className="size-5" />
              </div>
              <div>
                <div className="text-[11px] font-medium text-[var(--success)] uppercase tracking-wider">
                  All Tracks Complete
                </div>
                <div className="text-sm font-semibold text-foreground font-heading">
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
              <TabsList aria-label="Filter achievement badges">
                <TabsTrigger value="all">All ({AUTOMATED_BADGES.length})</TabsTrigger>
                <TabsTrigger value="claimable">Claimable ({claimableCount})</TabsTrigger>
                <TabsTrigger value="earned">On Profile ({earnedCount})</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-muted-foreground shrink-0" />
              <span>Pick any individual badge to claim or copy manual CLI commands</span>
            </div>
          </div>
        )}

        {/* ─── DESKTOP: Restrained shadcn Gallery Grid ─── */}
        <div className="hidden md:grid grid-cols-5 gap-4">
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
                    <Skeleton className="w-full h-8 rounded-lg" />
                  </div>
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
                onClick={() => onSelectBadge(badge.id)}
                className={`group relative p-5 gap-0 justify-between min-h-[282px] items-center text-center cursor-pointer transition-all duration-200 ${
                  isEarned
                    ? 'bg-card/85 border-border hover:border-[var(--success-border)] hover:bg-card'
                    : isProcessing
                      ? 'bg-card border-[var(--info-border)]'
                      : 'bg-card border-border hover:border-foreground/20 hover:bg-accent/35'
                }`}
              >
                {/* Top Metadata Line (Clean typographic contrast — zero extra boxes) */}
                <div className="w-full flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="font-medium">{badge.difficulty}</span>
                  <span className="inline-flex items-center gap-1 font-code tabular-nums">
                    <Clock className="size-3 text-muted-foreground/75" />
                    <span>{badge.time}</span>
                  </span>
                </div>

                {/* Central Official Badge Artwork on Unboxed Radial Stage */}
                <div
                  className={`relative size-20 rounded-full flex items-center justify-center my-2 transition-transform duration-300 group-hover:scale-105 ${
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
                      className={`size-16 object-contain transition-all duration-300 drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)] ${
                        isEarned
                          ? 'opacity-100'
                          : isProcessing
                            ? 'scale-95 opacity-80'
                            : isPreScan
                              ? 'grayscale opacity-75 group-hover:grayscale-0 group-hover:opacity-100'
                              : 'opacity-90 group-hover:opacity-100'
                      }`}
                    />
                  </picture>

                  {isProcessing && (
                    <div className="absolute inset-0 flex items-center justify-center bg-background/60 rounded-full backdrop-blur-xs">
                      <Clock className="size-5 text-[var(--info)] animate-spin" />
                    </div>
                  )}

                  {isPreScan && !isEarned && !isProcessing && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-full bg-background/30 group-hover:bg-transparent transition-colors">
                      <div className="size-7 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground group-hover:text-foreground shadow-xs transition-colors">
                        <Lock className="size-3.5" />
                      </div>
                    </div>
                  )}

                  {!isPreScan && isEarned && (
                    <div className="absolute -top-0.5 -right-0.5">
                      {pullSharkShortTier ? (
                        <Badge
                          variant="success"
                          className="rounded-full px-1.5 py-0.5 text-[10px] font-bold bg-card border-[var(--success-border)] shadow-xs"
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

                {/* Title, Personalized Diagnostic & Calm Footer Action */}
                <CardContent className="w-full px-0 flex flex-col gap-3">
                  <div>
                    <h3 className="font-semibold text-sm font-heading text-foreground tracking-tight">
                      {badge.name}
                    </h3>
                    <p className="text-[11px] text-muted-foreground font-normal mt-1 leading-snug line-clamp-2 min-h-[30px]">
                      {cardCopy}
                    </p>
                  </div>

                  <div>
                    {isEarned ? (
                      <Badge
                        variant="success"
                        className="w-full py-1.5 rounded-lg text-[11px] font-medium justify-center"
                      >
                        <CheckCircle2 className="size-3.5" />
                        <span>
                          {pullSharkShortTier ? `On Profile · ${pullSharkShortTier}` : 'On Profile'}
                        </span>
                      </Badge>
                    ) : isProcessing ? (
                      <Badge
                        variant="info"
                        className="w-full py-1.5 rounded-lg text-[11px] font-medium justify-center animate-pulse"
                      >
                        <span className="size-1.5 rounded-full bg-[var(--info)]" />
                        <span>Indexing (hours)</span>
                      </Badge>
                    ) : isPreScan ? (
                      <span className="inline-flex items-center justify-center gap-1.5 w-full py-1.5 px-3 rounded-lg bg-secondary/45 border border-border text-[11px] font-medium text-muted-foreground group-hover:text-foreground group-hover:bg-secondary transition-colors">
                        <ArrowRight className="size-3" />
                        <span>Inspect ({badge.time})</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-lg bg-secondary/75 border border-border text-xs font-medium text-foreground group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-colors">
                        <span>Preview &amp; Claim</span>
                        <ArrowRight className="size-3" />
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
                  <Skeleton className="w-16 h-7 rounded-md" />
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
                onClick={() => onSelectBadge(badge.id)}
                className={`p-4 flex-row items-center justify-between gap-3 transition-colors duration-150 active:scale-[0.99] cursor-pointer min-h-[56px] ${
                  isEarned
                    ? 'bg-card/85 border-border'
                    : isProcessing
                      ? 'bg-card border-[var(--info-border)]'
                      : 'bg-card border-border hover:bg-accent/35'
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
                                ? 'grayscale opacity-75'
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
                        <Badge variant="success" className="text-[10px] px-1.5 py-0">
                          {pullSharkShortTier}
                        </Badge>
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate mt-0.5">
                      {cardCopy}
                    </div>
                    <div className="text-[10px] text-muted-foreground/80 flex items-center gap-1.5 mt-0.5 tabular-nums">
                      <span>{badge.difficulty}</span>
                      <span>·</span>
                      <span>{badge.time}</span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  {isEarned ? (
                    <Badge variant="success" className="px-2.5 py-1 text-[11px] font-medium">
                      Earned
                    </Badge>
                  ) : isProcessing ? (
                    <Badge variant="info" className="px-2.5 py-1 text-[11px] font-medium">
                      Pending
                    </Badge>
                  ) : (
                    <span className="px-3 py-1.5 rounded-lg bg-secondary border border-border text-foreground font-medium text-[11px] inline-flex items-center gap-1">
                      <span>Preview</span>
                      <ArrowRight className="size-3" />
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};
