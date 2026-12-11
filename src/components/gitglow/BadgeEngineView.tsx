import React, { useEffect, useRef, useState } from 'react';
import { useDialogAccessibility } from '../../lib/gitglow/use-dialog-a11y';
import {
  Bell,
  BellRing,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FolderGit2,
  GitPullRequest,
  Lock,
  MessageSquare,
  Pencil,
  RefreshCw,
  Share2,
  Shield,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { isGitGlowHost } from '../../lib/domain';
import { GitHubBadge } from '../../data/gitglow/github-badges';
import { useGitGlowStore } from '../../lib/gitglow/gitglow-store';
import {
  BADGE_ENGINE_SPECS,
  runBadgeClaimJob,
  runPairWithFriendJob,
} from '../../lib/gitglow/gitglow-job-runner';
import { OAuthConnectPopover } from './OAuthConnectPopover';

interface BadgeEngineViewProps {
  badge: GitHubBadge;
  onOpenManualGuide: () => void;
  onConnectGitHub: () => void;
  isConnecting?: boolean;
}

type SixEngineState =
  | 'available'
  | 'running'
  | 'processing'
  | 'earned'
  | 'failed'
  | 'not_your_account';

/**
 * Clean, trust-first 6-state badge execution view matching the senior-dev spec:
 * Summary -> 3 Real Steps + Target Repo -> Permission Line -> Action CTA -> Live Log.
 */
export const BadgeEngineView: React.FC<BadgeEngineViewProps> = ({
  badge,
  onOpenManualGuide,
  onConnectGitHub,
  isConnecting = false,
}) => {
  const {
    connectedUser,
    targetUsername,
    testRepoName,
    setTestRepoName,
    badgeJobs,
    getBadgeLifecycle,
    toggleNotifyWhenShown,
    resetBadgeJob,
  } = useGitGlowStore();

  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedReadme, setCopiedReadme] = useState(false);
  const [friendHandle, setFriendHandle] = useState('');
  const [isEditingRepo, setIsEditingRepo] = useState(false);
  const [repoDraft, setRepoDraft] = useState(testRepoName);
  const [isConnectPopoverOpen, setIsConnectPopoverOpen] = useState(false);
  const permissionsModalRef = useRef<HTMLDivElement>(null);
  const connectBoxRef = useRef<HTMLDivElement>(null);
  useDialogAccessibility(showPermissionsModal, permissionsModalRef, () =>
    setShowPermissionsModal(false)
  );

  useEffect(() => {
    setIsConnectPopoverOpen(false);
  }, [badge.id, connectedUser]);

  const spec = BADGE_ENGINE_SPECS[badge.id] || {
    id: badge.id,
    timeLabel: '~2 min',
    difficulty: 'Easy' as const,
    whatItProves: badge.tagline,
    steps: [
      'Create a practice repo in your account',
      'Complete the qualifying GitHub action',
      'GitHub verifies it and awards the badge',
    ] as [string, string, string],
    usesPracticeRepo: true,
    permissionSummary:
      'Creates a repo in your account. Collaboration is done by the GitGlow agent account.',
    permissionDetails: ['public_repo: Create or reuse your practice sandbox repo'],
  };

  const lifecycle = getBadgeLifecycle(badge.id);
  const job = badgeJobs[badge.id];

  const cleanTarget = targetUsername.trim().toLowerCase();
  const cleanConnected = connectedUser?.githubUsername?.trim().toLowerCase() || '';
  const isWrongAccount = Boolean(
    connectedUser && cleanTarget && cleanTarget !== cleanConnected
  );

  let uiState: SixEngineState = 'available';
  if (isWrongAccount) {
    uiState = 'not_your_account';
  } else if (lifecycle.state === 'live_verified') {
    uiState = 'earned';
  } else if (job?.status === 'running') {
    uiState = 'running';
  } else if (job?.status === 'failed') {
    uiState = 'failed';
  } else if (job?.status === 'processing' || lifecycle.state === 'indexing_queued') {
    uiState = 'processing';
  }

  const displayUsername = connectedUser?.githubUsername || targetUsername || 'your-account';
  const activeRepoName = testRepoName || 'dev-sandbox';
  const targetRepoFull = `${displayUsername}/${activeRepoName}`;

  const stateBadgeMeta: Record<
    SixEngineState,
    { label: string; className: string }
  > = {
    available: {
      label: 'Available',
      className: 'bg-primary/15 text-primary border-primary/30',
    },
    running: {
      label: 'Running',
      className: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    },
    processing: {
      label: 'Processing',
      className: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    },
    earned: {
      label: 'Earned',
      className: 'bg-amber-400/15 text-amber-300 border-amber-400/35',
    },
    failed: {
      label: 'Failed',
      className: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    },
    not_your_account: {
      label: 'Not your account',
      className: 'bg-white/[0.06] text-muted-foreground border-white/15',
    },
  };

  const handleShare = async () => {
    const shareUrl = isGitGlowHost()
      ? `https://gitglow.in/engine?badge=${badge.id}`
      : `${window.location.origin}/blueprints/gitglow/engine?badge=${badge.id}`;
    try {
      await navigator.clipboard.writeText(
        `I earned the ${badge.name} GitHub Achievement! ${shareUrl}`
      );
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // Clipboard blocked; no-op
    }
  };

  const handleCopyReadmeBadge = async () => {
    const encodedName = encodeURIComponent(badge.name.replace(/-/g, '--'));
    const markdown = `[![${badge.name}](https://img.shields.io/badge/GitHub%20Achievement-${encodedName}-D7FF36?style=flat-square&logo=github)](https://gitglow.in)`;
    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedReadme(true);
      setTimeout(() => setCopiedReadme(false), 2000);
    } catch {
      // Clipboard blocked; no-op
    }
  };

  const handlePrimaryClick = () => {
    if (!connectedUser) {
      setIsConnectPopoverOpen((prev) => !prev);
      return;
    }
    void runBadgeClaimJob(badge.id);
  };

  const logs = job?.logs || [];
  const hasLogs = logs.length > 0;

  return (
    <div className="space-y-4 text-left pb-24 sm:pb-6">
      {/* ── 1. BADGE SUMMARY CARD ── */}
      <section className="p-5 sm:p-6 rounded-2xl gitglow-glass-panel border border-white/10 space-y-4">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/10 p-2 flex items-center justify-center shrink-0">
            <img
              src={badge.image}
              alt={badge.name}
              className="w-full h-full object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
                {badge.name}
              </h1>
              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-full text-[11px] font-semibold border',
                  stateBadgeMeta[uiState].className
                )}
              >
                {stateBadgeMeta[uiState].label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Clock size={12} />
                Time: <strong className="text-foreground font-medium">{spec.timeLabel}</strong>
              </span>
              <span>·</span>
              <span>
                Difficulty:{' '}
                <strong className="text-foreground font-medium">{spec.difficulty}</strong>
              </span>
            </div>

            <p className="text-xs sm:text-sm text-foreground/90 pt-0.5">
              <span className="text-muted-foreground">What it proves: </span>
              {spec.whatItProves}
            </p>
          </div>
        </div>
      </section>

      {/* ── 2. WHAT THE BOT WILL DO (Hidden once badge is earned) ── */}
      {uiState !== 'earned' && (
        <section className="p-5 sm:p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              What the bot will do
            </h2>
            {spec.usesPracticeRepo && (
              isEditingRepo ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const cleaned = repoDraft.trim().replace(/[^a-zA-Z0-9._-]/g, '-');
                    if (cleaned) setTestRepoName(cleaned);
                    setIsEditingRepo(false);
                  }}
                  className="inline-flex items-center gap-1.5"
                >
                  <span className="text-[11px] font-mono text-muted-foreground hidden sm:inline">
                    {displayUsername}/
                  </span>
                  <input
                    type="text"
                    value={repoDraft}
                    onChange={(e) => setRepoDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setRepoDraft(activeRepoName);
                        setIsEditingRepo(false);
                      }
                    }}
                    aria-label="Sandbox repository name"
                    className="h-7 w-36 sm:w-44 px-2 rounded-lg bg-white/[0.06] border border-primary/50 text-[11px] font-mono text-foreground focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="h-7 px-2.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold cursor-pointer"
                  >
                    Save
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setRepoDraft(activeRepoName);
                    setIsEditingRepo(true);
                  }}
                  title="Rename sandbox repository"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] font-mono text-foreground/90 cursor-pointer transition-colors"
                >
                  <FolderGit2 size={12} className="text-primary shrink-0" />
                  <span className="truncate max-w-[200px] sm:max-w-none">{targetRepoFull}</span>
                  <Pencil size={10} className="text-muted-foreground shrink-0" />
                </button>
              )
            )}
          </div>

          <ol className="space-y-2.5">
            {spec.steps.map((stepText, idx) => {
              const stepState =
                uiState === 'processing'
                  ? 'done'
                  : job?.steps[idx] || 'pending';

              return (
                <li
                  key={idx}
                  className={cn(
                    'flex items-start gap-3 p-3 rounded-xl border text-xs sm:text-sm transition-colors',
                    stepState === 'done'
                      ? 'bg-primary/[0.07] border-primary/25 text-foreground'
                      : stepState === 'active'
                      ? 'bg-sky-500/[0.08] border-sky-500/30 text-foreground'
                      : stepState === 'failed'
                      ? 'bg-rose-500/[0.08] border-rose-500/30 text-rose-200'
                      : 'bg-white/[0.02] border-white/10 text-muted-foreground'
                  )}
                >
                  <span className="mt-0.5 shrink-0 font-mono text-xs">
                    {stepState === 'done'
                      ? '✅'
                      : stepState === 'active'
                      ? '🔵'
                      : stepState === 'failed'
                      ? '❌'
                      : `${idx + 1}.`}
                  </span>
                  <span className="leading-snug">{stepText}</span>
                </li>
              );
            })}
          </ol>

          <p className="text-xs text-muted-foreground">
            Only in your account. Nothing on main repos.
          </p>

          {/* ── 3. PERMISSION LINE ── */}
          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground inline-flex items-center gap-1.5">
              <Shield size={13} className="text-primary shrink-0" />
              <span>{spec.permissionSummary}</span>
            </span>
            <button
              type="button"
              onClick={() => setShowPermissionsModal(true)}
              className="text-primary hover:underline font-semibold cursor-pointer shrink-0"
            >
              See exact permissions
            </button>
          </div>
        </section>
      )}

      {/* ── 4. STATE-SPECIFIC STATUS & PRIMARY ACTION ── */}
      {uiState === 'not_your_account' && (
        <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/15 flex items-center gap-3 text-xs sm:text-sm text-foreground">
          <Lock size={16} className="text-muted-foreground shrink-0" />
          <span>
            Log in as <strong>@{targetUsername}</strong> to claim this badge.
          </span>
        </div>
      )}

      {uiState === 'running' && (
        <div className="space-y-3">
          <button
            type="button"
            disabled
            className="w-full h-12 rounded-xl bg-primary/60 text-primary-foreground text-sm font-bold inline-flex items-center justify-center gap-2 cursor-not-allowed"
          >
            <RefreshCw size={15} className="animate-spin" />
            <span>Running…</span>
          </button>
          <p className="text-xs text-center text-sky-300">
            Running in background. We&apos;ll update your shelf.
          </p>
        </div>
      )}

      {uiState === 'processing' && (
        <div className="p-5 rounded-2xl bg-sky-500/[0.08] border border-sky-500/30 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-sm font-bold text-foreground">
                🔵 Done on your side. Waiting for GitHub (hours to days).
              </div>
              <p className="text-xs text-muted-foreground">
                You can close this tab or switch badges — GitHub updates your profile automatically.
              </p>
            </div>
            {(job?.resultUrl || lifecycle.prUrl) && (
              <a
                href={job?.resultUrl || lifecycle.prUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-xs font-semibold text-foreground inline-flex items-center gap-1.5"
              >
                <span>View on GitHub</span>
                <ExternalLink size={11} />
              </a>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => toggleNotifyWhenShown(badge.id)}
              className={cn(
                'h-9 px-4 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer',
                job?.notifyWhenShown
                  ? 'bg-primary/15 border-primary/40 text-primary'
                  : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/15 text-foreground'
              )}
            >
              {job?.notifyWhenShown ? <BellRing size={13} /> : <Bell size={13} />}
              <span>
                {job?.notifyWhenShown
                  ? 'We will notify you when shown ✓'
                  : "Notify me when it's shown"}
              </span>
            </button>
          </div>
        </div>
      )}

      {uiState === 'earned' && (
        <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center shrink-0">
              <svg
                viewBox="0 0 48 48"
                className="size-7 drop-shadow-[0_4px_10px_rgba(251,191,36,0.35)]"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="gg-3d-gold-outer" x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FDE68A" />
                    <stop offset="45%" stopColor="#FBBF24" />
                    <stop offset="100%" stopColor="#B45309" />
                  </linearGradient>
                  <linearGradient id="gg-3d-gold-inner" x1="12" y1="10" x2="36" y2="38" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FEF3C7" />
                    <stop offset="55%" stopColor="#F59E0B" />
                    <stop offset="100%" stopColor="#92400E" />
                  </linearGradient>
                  <linearGradient id="gg-3d-check" x1="17" y1="18" x2="31" y2="31" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#FFFBEB" />
                    <stop offset="100%" stopColor="#FDE68A" />
                  </linearGradient>
                </defs>
                {/* 3D extruded base */}
                <circle cx="24" cy="25.5" r="19" fill="#78350F" opacity="0.7" />
                {/* Main 3D sphere/medallion */}
                <circle cx="24" cy="23.5" r="19" fill="url(#gg-3d-gold-outer)" />
                <circle cx="24" cy="23.5" r="15.5" fill="url(#gg-3d-gold-inner)" />
                {/* Specular top highlight */}
                <ellipse cx="20" cy="14.5" rx="8.5" ry="4" fill="#FFFBEB" opacity="0.32" transform="rotate(-18 20 14.5)" />
                {/* 3D Checkmark */}
                <path
                  d="M16.5 24.2L21.5 29.2L32 18.7"
                  fill="none"
                  stroke="#78350F"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.45"
                  transform="translate(0 1.2)"
                />
                <path
                  d="M16.5 24.2L21.5 29.2L32 18.7"
                  fill="none"
                  stroke="url(#gg-3d-check)"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-foreground">On your profile</div>
              <p className="text-xs text-muted-foreground">
                Verified on your GitHub Achievements tab.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyReadmeBadge}
              className="h-9 px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedReadme ? <Check size={12} className="text-primary" /> : <Copy size={12} />}
              <span>{copiedReadme ? 'Copied README Badge!' : 'Copy README Badge'}</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="h-9 px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 size={12} />
              <span>{copiedShare ? 'Copied!' : 'Share'}</span>
            </button>
            <a
              href={`https://github.com/${encodeURIComponent(displayUsername)}?tab=achievements`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-foreground inline-flex items-center gap-1.5"
            >
              <span>View on GitHub</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      )}

      {uiState === 'failed' && (() => {
        const isBotUnavailable = Boolean(
          job?.botUnavailable ||
            (job?.errorMessage &&
              /503|429|cooling down|unavailable|capacity reached|rate-limit/i.test(
                job.errorMessage
              ))
        );

        return (
          <div className="p-5 rounded-2xl bg-rose-500/[0.08] border border-rose-500/30 space-y-4">
            <div className="text-sm font-bold text-rose-300">
              ❌ {job?.errorMessage || 'Something went wrong while running this job.'}
            </div>

            {isBotUnavailable && badge.id === 'pair-extraordinaire' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!friendHandle.trim()) return;
                  void runPairWithFriendJob(friendHandle);
                }}
                className="p-4 rounded-xl bg-[#0B0E11]/85 border border-primary/30 space-y-3"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-primary">
                  <Users size={14} className="shrink-0" />
                  <span>Use a Friend or 2nd GitHub Account (1-Click Fallback)</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Enter any friend&apos;s or second GitHub username below. GitGlow resolves their verified noreply email and opens + merges the co-authored PR in your sandbox repo.
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={friendHandle}
                    onChange={(e) => setFriendHandle(e.target.value)}
                    placeholder="e.g. friend-username or 2nd-account"
                    aria-label="Friend or second GitHub username"
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white/[0.04] border border-white/15 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/60"
                  />
                  <button
                    type="submit"
                    disabled={!friendHandle.trim()}
                    className="min-h-[44px] w-full sm:w-auto px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0 transition-colors"
                  >
                    <GitPullRequest size={14} />
                    <span>Create Co-Authored PR</span>
                  </button>
                </div>
              </form>
            )}

            {isBotUnavailable && badge.id === 'galaxy-brain' && (
              <div className="p-4 rounded-xl bg-[#0B0E11]/85 border border-white/15 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-primary">
                  <MessageSquare size={14} className="shrink-0" />
                  <span>Guided Friend / 2nd-Account Q&amp;A (3 Steps)</span>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  The shared companion bot is currently unavailable. You can still earn Galaxy Brain in ~2 minutes with a friend or second GitHub account:
                </p>
                <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-foreground/90 leading-relaxed">
                  <li>
                    Ask a friend (or use a second GitHub account) to enable{' '}
                    <strong>Discussions</strong> on a public repo (Settings → Features → Discussions).
                  </li>
                  <li>
                    Have them post 2 Q&amp;A questions, and post a helpful answer from your account on both.
                  </li>
                  <li>
                    Have them click <strong>Mark as answer</strong> on your 2 replies — GitHub awards Galaxy Brain automatically.
                  </li>
                </ol>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  resetBadgeJob(badge.id);
                  handlePrimaryClick();
                }}
                className="min-h-[44px] w-full sm:w-auto px-5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <RefreshCw size={14} />
                <span>Try again</span>
              </button>
              <button
                type="button"
                onClick={onOpenManualGuide}
                className="min-h-[44px] px-2 text-xs sm:text-sm font-semibold text-muted-foreground hover:text-foreground underline-offset-4 hover:underline cursor-pointer"
              >
                Do it manually
              </button>
            </div>
          </div>
        );
      })()}

      {/* Primary Button (Available state — sticky at bottom on mobile) */}
      {uiState === 'available' && (
        <div className="flex flex-col gap-3">
          <div className="fixed bottom-3 left-3 right-3 z-30 sm:static sm:z-auto">
            <div ref={connectBoxRef} className="relative">
              <button
                type="button"
                onClick={handlePrimaryClick}
                disabled={isConnecting}
                aria-expanded={!connectedUser ? isConnectPopoverOpen : undefined}
                aria-haspopup={!connectedUser ? 'true' : undefined}
                className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-[0_8px_30px_rgba(209,243,77,0.28)] disabled:opacity-50"
              >
                <Zap size={15} />
                <span>
                  {isConnecting
                    ? 'Connecting GitHub…'
                    : connectedUser
                    ? 'Claim with 1-Click Bot'
                    : 'Connect GitHub & Claim with 1-Click Bot'}
                </span>
              </button>

              {!connectedUser && (
                <OAuthConnectPopover
                  open={isConnectPopoverOpen}
                  onClose={() => setIsConnectPopoverOpen(false)}
                  onConfirm={onConnectGitHub}
                  containerRef={connectBoxRef}
                  isConnecting={isConnecting}
                  placement="top"
                  align="center"
                />
              )}
            </div>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={onOpenManualGuide}
              className="text-xs font-medium text-muted-foreground hover:text-foreground underline-offset-4 hover:underline cursor-pointer"
            >
              Do it manually
            </button>
          </div>
        </div>
      )}

      {/* ── 5. LIVE LOG PANEL (Only appears after click) ── */}
      {hasLogs && (
        <section className="p-4 rounded-2xl bg-[#0B0E11]/85 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground border-b border-white/10 pb-2">
            <span>Live log</span>
            <span>{logs.length} events</span>
          </div>
          <div className="font-mono text-xs leading-relaxed space-y-1.5 max-h-60 overflow-y-auto overflow-x-hidden">
            {logs.map((entry) => (
              <div
                key={entry.id}
                className="flex items-start gap-2 whitespace-pre-wrap break-words"
              >
                <span className="text-muted-foreground/70 shrink-0">[{entry.timestamp}]</span>
                <span className="shrink-0">
                  {entry.status === 'done'
                    ? '✅'
                    : entry.status === 'failed'
                    ? '❌'
                    : '🔵'}
                </span>
                <span
                  className={cn(
                    'min-w-0 flex-1 break-words',
                    entry.status === 'failed'
                      ? 'text-rose-300'
                      : entry.status === 'done'
                      ? 'text-foreground'
                      : 'text-foreground'
                  )}
                >
                  {entry.text}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── EXACT PERMISSIONS MODAL ── */}
      {showPermissionsModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0B0E11]/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setShowPermissionsModal(false)}
        >
          <div
            ref={permissionsModalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Exact GitHub Permissions"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#0B0E11] border border-white/15 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground inline-flex items-center gap-2">
                <Shield size={15} className="text-primary" />
                Exact GitHub Permissions
              </h3>
              <button
                type="button"
                onClick={() => setShowPermissionsModal(false)}
                className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label="Close permissions dialog"
              >
                <X size={14} />
              </button>
            </div>

            <ul className="space-y-2 text-xs text-muted-foreground">
              {spec.permissionDetails.map((item, i) => (
                <li
                  key={i}
                  className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-foreground/90"
                >
                  {item}
                </li>
              ))}
            </ul>

            <p className="text-[11px] text-muted-foreground">
              Tokens stay in your browser session and are never stored on our servers.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
