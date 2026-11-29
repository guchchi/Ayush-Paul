import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Terminal,
  Play,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Shield,
  ArrowLeft,
  RefreshCw,
  GitPullRequest,
  CheckCheck,
  Sparkles,
  BookOpen,
  AlertTriangle,
  Zap,
  Clock,
  X,
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { GITHUB_BADGES } from '../../../data/gitglow/github-badges';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { BADGE_AUTOMATION_BLUEPRINTS } from '../../../lib/gitglow/gitglow-community-pr';
import { BADGE_CURRICULUM } from '../../../data/gitglow/badge-curriculum';
import { QuickdrawInteractiveSimulation } from './QuickdrawInteractiveSimulation';
import { PullSharkInteractiveSimulation } from './PullSharkInteractiveSimulation';
import { YoloInteractiveSimulation } from './YoloInteractiveSimulation';
import { PairExtraordinaireInteractiveSimulation } from './PairExtraordinaireInteractiveSimulation';
import { GalaxyBrainInteractiveSimulation } from './GalaxyBrainInteractiveSimulation';
import { StarstruckInteractiveSimulation } from './StarstruckInteractiveSimulation';
import { PublicSponsorInteractiveSimulation } from './PublicSponsorInteractiveSimulation';
import { BadgeLearningModal } from '../../../components/gitglow/BadgeLearningModal';
import { GitGlowLogo } from '../../../components/gitglow/GitGlowLogo';
import '../../../components/gitglow/gitglow-theme.css';

export const GitGlowEnginePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const badgeQuery = searchParams.get('badge') || 'quickdraw';

  const {
    targetUsername,
    setTargetUsername,
    testRepoName,
    runScan,
    refreshLiveAchievements,
    isScanning,
    scanAnalysis,
    badgeStepStatus,
    toggleBadgeStep,
    setAllStepsForBadge,
    executionLogs,
    appendLog,
    clearLogs,
    getBadgeLifecycle,
    toggleBadgeOwnership,
    connectedUser,
  } = useGitGlowStore();

  const [activeTab, setActiveTab] = useState<'sandbox' | 'terminal' | 'actions' | 'console' | 'security'>('sandbox');
  const [showLearnModal, setShowLearnModal] = useState<boolean>(false);
  const [showSlaInfoModal, setShowSlaInfoModal] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isRunningSim, setIsRunningSim] = useState<boolean>(false);

  const AUTOMATED_BADGE_IDS = ['quickdraw', 'pull-shark', 'yolo', 'pair-extraordinaire', 'galaxy-brain'];

  const activeBadge = GITHUB_BADGES.find((b) => b.id === badgeQuery) || GITHUB_BADGES[0];
  const automationBlueprint = BADGE_AUTOMATION_BLUEPRINTS[activeBadge.id];
  const pedagogy = BADGE_CURRICULUM[activeBadge.id];
  const badgeSteps = badgeStepStatus[activeBadge.id] || [false, false, false];
  const activeLifecycle = getBadgeLifecycle(activeBadge.id);
  const activeLogs = executionLogs[activeBadge.id] || [];

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSelectBadge = (badgeId: string) => {
    setSearchParams({ badge: badgeId });
  };

  useEffect(() => {
    const isLegacyOrStale =
      !scanAnalysis ||
      !Array.isArray(scanAnalysis.liveEarnedAchievements) ||
      !scanAnalysis.scannedAt ||
      Date.now() - new Date(scanAnalysis.scannedAt).getTime() > 10 * 60 * 1000;

    const userToScan = connectedUser?.githubUsername || targetUsername || 'guchchi';
    if (isLegacyOrStale && userToScan) {
      runScan(userToScan);
    }
  }, [connectedUser?.githubUsername, targetUsername]);

  const runSimulatedAutomation = async () => {
    if (isRunningSim) return;
    setIsRunningSim(true);
    clearLogs(activeBadge.id);

    appendLog(activeBadge.id, `Starting automation engine for "${activeBadge.name}"...`);
    appendLog(activeBadge.id, `Target user: @${targetUsername} | Sandbox: ${testRepoName}`);

    await new Promise((r) => setTimeout(r, 700));
    toggleBadgeStep(activeBadge.id, 0);
    appendLog(activeBadge.id, `[STATION 1] Branch created: feat/gitglow-${activeBadge.id}`);

    await new Promise((r) => setTimeout(r, 900));
    toggleBadgeStep(activeBadge.id, 1);
    appendLog(activeBadge.id, `[STATION 2] Artifact staged & verified commit generated.`);

    await new Promise((r) => setTimeout(r, 1100));
    toggleBadgeStep(activeBadge.id, 2);
    appendLog(activeBadge.id, `[STATION 3] Pull request auto-merged into default branch.`);
    appendLog(activeBadge.id, `✓ SUCCESS: Webhook telemetry triggered. Profile badge is qualifying!`);

    setIsRunningSim(false);
  };

  const currentEval = scanAnalysis?.badgeEvaluations[activeBadge.id];
  const totalLiveCount = GITHUB_BADGES.filter((b) => getBadgeLifecycle(b.id).state === 'live_verified').length;
  const automatedLiveCount = GITHUB_BADGES.filter(
    (b) => AUTOMATED_BADGE_IDS.includes(b.id) && getBadgeLifecycle(b.id).state === 'live_verified'
  ).length;

  return (
    <div className="gitglow-theme relative min-h-screen bg-background text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-hidden">
      {/* Ambient Refraction Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-24 right-[-6%] w-[640px] h-[440px] rounded-full opacity-75 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 60% 40%, oklch(0.895 0.165 122 / 0.14) 0%, oklch(0.895 0.165 122 / 0.04) 48%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 left-[-4%] w-[520px] h-[360px] rounded-full opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 40% 60%, oklch(0.62 0.16 250 / 0.12) 0%, transparent 72%)',
        }}
      />

      {/* Top Glass Engine Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-white/10 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/blueprints/gitglow"
            className="size-9 rounded-full bg-white/[0.06] border border-white/12 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/60 transition-colors shrink-0 group"
            title="Return to GitGlow Overview"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Link to="/blueprints/gitglow" title="GitGlow Home" className="transition-transform hover:scale-[1.02]">
                <GitGlowLogo size={28} showWordmark theme="dark" subtitle="Engine" />
              </Link>
              <span className="px-2.5 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30 text-[10px] font-code font-bold uppercase tracking-wider">
                {activeBadge.name}
              </span>
              {AUTOMATED_BADGE_IDS.includes(activeBadge.id) && (
                <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-primary text-[10px] font-code font-semibold uppercase tracking-wider items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                  1-Click Live
                </span>
              )}
            </div>
          </div>
        </div>

        {/* User Handle & Sync Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {connectedUser ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25">
              <span className="size-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span className="text-xs font-code font-bold text-foreground truncate max-w-[120px]">
                @{connectedUser.githubUsername}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-code font-bold uppercase">
                Auth
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.05] border border-white/12 text-xs font-code">
              <span className="text-muted-foreground hidden sm:inline">@</span>
              <input
                type="text"
                value={targetUsername}
                onChange={(e) => setTargetUsername(e.target.value)}
                placeholder="github-username"
                className="bg-transparent border-none text-foreground font-semibold focus:outline-none w-24 sm:w-28 text-xs placeholder:text-muted-foreground/60"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowSlaInfoModal(true)}
            className="h-9 px-3.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 text-foreground/85 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="GitHub 24h-72h Indexing SLA Explained"
          >
            <Clock size={13} className="text-primary" />
            <span className="hidden sm:inline">24h–72h SLA</span>
          </button>

          <button
            type="button"
            onClick={() => runScan(connectedUser?.githubUsername || targetUsername)}
            disabled={isScanning}
            className="h-9 px-4 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_0_20px_rgba(209,243,77,0.22)] active:scale-95 disabled:opacity-60"
            title="Rescan GitHub Profile for Achievements"
          >
            <RefreshCw size={12} className={cn(isScanning && 'animate-spin')} />
            <span>{isScanning ? 'Syncing…' : 'Sync'}</span>
          </button>
        </div>
      </header>

      {/* Main 2-Column Workspace (Left 3 cols: Badge Switcher & Profile | Right 9 cols: Spacious Engine Stage) */}
      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ─── LEFT SIDEBAR (3 Cols) ─── */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="p-4 rounded-3xl gitglow-glass-panel border space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <span className="text-[11px] font-code font-bold uppercase tracking-wider text-muted-foreground">
                Badge Catalog
              </span>
              <span className="text-xs font-code font-bold text-primary">
                {totalLiveCount}/{GITHUB_BADGES.length} Live
              </span>
            </div>

            {/* 5 Automated 1-Click Bots */}
            <div className="space-y-1.5">
              <div className="px-1 pb-1 flex items-center justify-between text-[11px] font-code font-semibold text-foreground/80">
                <span className="flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                  5 Automated Bots
                </span>
                <span className="text-primary">{automatedLiveCount}/5</span>
              </div>

              {GITHUB_BADGES.filter((b) => AUTOMATED_BADGE_IDS.includes(b.id)).map((badge) => {
                const isSelected = badge.id === activeBadge.id;
                const evalData = scanAnalysis?.badgeEvaluations[badge.id];
                const lifecycle = getBadgeLifecycle(badge.id);
                const isOwned = lifecycle.state === 'live_verified';
                const isQueued = lifecycle.state === 'indexing_queued';

                return (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={() => handleSelectBadge(badge.id)}
                    className={cn(
                      'w-full text-left p-2.5 rounded-2xl border transition-all flex items-center justify-between gap-2 group cursor-pointer',
                      isSelected
                        ? 'bg-primary/[0.12] border-primary/65 shadow-[0_0_24px_rgba(209,243,77,0.12)]'
                        : isOwned
                        ? 'bg-emerald-500/[0.06] border-emerald-500/20 hover:border-emerald-500/40'
                        : 'bg-white/[0.025] border-white/8 hover:bg-white/[0.06] hover:border-white/20'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative size-9 rounded-full gitglow-medal-stage flex items-center justify-center shrink-0">
                        <img
                          src={badge.image}
                          alt={badge.name}
                          className="size-7 object-contain"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                        {isOwned && (
                          <span className="absolute -top-0.5 -right-0.5 size-3.5 rounded-full bg-emerald-400 text-background flex items-center justify-center text-[8px] font-black">
                            ✓
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-foreground truncate">{badge.name}</div>
                        <div className="text-[10px] text-muted-foreground truncate">
                          {isOwned
                            ? 'On Profile'
                            : isQueued
                            ? 'Queued (24–72h)'
                            : evalData
                            ? evalData.statusLabel
                            : badge.difficulty}
                        </div>
                      </div>
                    </div>

                    {isOwned ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 text-[9px] font-code font-bold uppercase shrink-0">
                        Live
                      </span>
                    ) : isQueued ? (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/25 text-[9px] font-code font-bold uppercase shrink-0">
                        Queued
                      </span>
                    ) : (
                      <Zap
                        size={12}
                        className={cn(
                          'shrink-0',
                          isSelected ? 'text-primary fill-primary/30' : 'text-muted-foreground/60'
                        )}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Community Guides */}
            <div className="space-y-1.5 pt-3 border-t border-white/10">
              <div className="px-1 pb-1 flex items-center justify-between text-[10px] font-code font-semibold uppercase tracking-wider text-muted-foreground">
                <span>Community Guides</span>
                <span>Manual</span>
              </div>
              {GITHUB_BADGES.filter((b) => !AUTOMATED_BADGE_IDS.includes(b.id)).map((badge) => {
                const isSelected = badge.id === activeBadge.id;
                const isOwned = getBadgeLifecycle(badge.id).state === 'live_verified';
                return (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={() => handleSelectBadge(badge.id)}
                    className={cn(
                      'w-full text-left p-2 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer',
                      isSelected
                        ? 'bg-primary/[0.12] border-primary/65 text-foreground'
                        : 'bg-white/[0.02] border-white/8 hover:bg-white/[0.05] text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img src={badge.image} alt={badge.name} className="size-5 object-contain shrink-0" />
                      <span className="text-xs font-semibold truncate">{badge.name}</span>
                    </div>
                    <span className="text-[10px] font-code text-muted-foreground">
                      {isOwned ? '✓' : 'Guide'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Profile Insight Glass Card */}
          {scanAnalysis && (
            <div className="p-4 rounded-3xl gitglow-glass-card border space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={scanAnalysis.user.avatar_url}
                    alt={scanAnalysis.user.login}
                    className="size-9 rounded-full border border-white/15 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-foreground truncate">
                      {scanAnalysis.user.name || `@${scanAnalysis.user.login}`}
                    </div>
                    <div className="text-[10px] font-code text-muted-foreground">
                      @{scanAnalysis.user.login}
                    </div>
                  </div>
                </div>
                <a
                  href={`https://github.com/${scanAnalysis.user.login}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-full bg-white/[0.06] border border-white/10 text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
                  title="View Profile on GitHub"
                >
                  <ExternalLink size={12} />
                </a>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center pt-2 border-t border-white/10">
                <div className="p-2 rounded-xl bg-white/[0.03] border border-white/5">
                  <span className="text-[10px] text-muted-foreground block">Merged PRs</span>
                  <span className="text-sm font-extrabold text-foreground tabular-nums">
                    {scanAnalysis.totalMergedPrs}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-white/[0.03] border border-white/5">
                  <span className="text-[10px] text-muted-foreground block">Public Repos</span>
                  <span className="text-sm font-extrabold text-foreground tabular-nums">
                    {scanAnalysis.user.public_repos}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Community Sandbox Card */}
          <div className="p-4 rounded-3xl gitglow-glass-card border space-y-2.5">
            <div className="flex items-center gap-2">
              <GitPullRequest size={14} className="text-primary" />
              <h3 className="text-[11px] font-code font-bold text-foreground uppercase tracking-wider">
                Community Sandbox
              </h3>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Fork our open-source sandbox repo for zero-risk automated PR tests.
            </p>
            <a
              href="https://github.com/guchchi"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-8.5 rounded-full bg-white/[0.06] hover:bg-primary hover:text-primary-foreground border border-white/12 text-foreground text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-all"
            >
              <span>View on GitHub</span>
              <ExternalLink size={11} />
            </a>
          </div>
        </aside>

        {/* ─── MAIN WORKSPACE (9 Cols) ─── */}
        <main className="lg:col-span-9 space-y-6">
          {/* Active Badge Hero Glass Card */}
          <div className="p-6 rounded-3xl gitglow-glass-panel border space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="size-16 rounded-full gitglow-medal-stage flex items-center justify-center shrink-0">
                  <img
                    src={activeBadge.image}
                    alt={activeBadge.name}
                    className="size-12 object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.5)]"
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-foreground tracking-tight">
                      {activeBadge.name}{' '}
                      <span className="font-editorial-serif italic font-normal text-primary">
                        Engine
                      </span>
                    </h1>
                    {activeLifecycle.state === 'live_verified' ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-code font-bold uppercase tracking-wider flex items-center gap-1">
                        <Check size={11} strokeWidth={3} />
                        Live on Profile
                      </span>
                    ) : activeLifecycle.state === 'indexing_queued' ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-code font-bold uppercase tracking-wider flex items-center gap-1">
                        <Clock size={11} />
                        Queued (24–72h)
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/25 text-[10px] font-code font-bold uppercase tracking-wider">
                        {activeBadge.statusLabel}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">{activeBadge.tagline}</p>
                </div>
              </div>

              {/* Progress Indicator */}
              <div className="sm:text-right shrink-0">
                <span className="text-xs font-code font-bold text-primary">
                  {activeLifecycle.state === 'live_verified'
                    ? '100% Verified Live'
                    : activeLifecycle.state === 'indexing_queued'
                    ? 'Merged · Ingesting'
                    : currentEval
                    ? `${currentEval.progressPercent}% Qualification`
                    : 'Ready to Run'}
                </span>
                <div className="w-28 h-1.5 rounded-full bg-white/10 mt-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary shadow-[0_0_10px_rgba(209,243,77,0.5)] transition-all duration-500"
                    style={{
                      width: `${
                        activeLifecycle.state === 'live_verified'
                          ? 100
                          : activeLifecycle.state === 'indexing_queued'
                          ? 85
                          : currentEval?.progressPercent || 20
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* 3-Tier Status Banner */}
            {activeLifecycle.state === 'live_verified' ? (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="size-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                    <CheckCircle2 size={18} />
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                      Live on Your GitHub Profile
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Verified for @{connectedUser?.githubUsername || targetUsername}. You can still test workflows below.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`https://github.com/${connectedUser?.githubUsername || targetUsername}?tab=achievements`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 hover:bg-primary/90"
                  >
                    <span>View on GitHub</span>
                    <ExternalLink size={10} />
                  </a>
                  <button
                    type="button"
                    onClick={() => toggleBadgeOwnership(activeBadge.id)}
                    className="text-xs font-semibold text-muted-foreground hover:text-foreground underline cursor-pointer px-2"
                  >
                    Toggle
                  </button>
                </div>
              </div>
            ) : activeLifecycle.state === 'indexing_queued' ? (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="size-9 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
                    <Clock size={18} />
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Action Merged &amp; Queued (24h–72h SLA)
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Qualifying action verified for @{connectedUser?.githubUsername || targetUsername}. GitHub indexing in progress.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => refreshLiveAchievements(connectedUser?.githubUsername || targetUsername)}
                    className="px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-foreground font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw size={12} className={cn(isScanning && 'animate-spin')} />
                    <span>Check Live</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBadgeOwnership(activeBadge.id)}
                    className="text-xs font-semibold text-amber-300/80 hover:text-amber-200 underline cursor-pointer px-1"
                  >
                    Toggle
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground">Already unlocked this badge on GitHub earlier?</span>
                <button
                  type="button"
                  onClick={() => toggleBadgeOwnership(activeBadge.id)}
                  className="px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-primary hover:text-primary-foreground border border-white/12 text-foreground font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Check size={12} strokeWidth={2.5} />
                  <span>I Have This Badge</span>
                </button>
              </div>
            )}

            {/* Learning Guide & Evaluation Recommendation */}
            <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowLearnModal(true)}
                  className="h-9 px-4 rounded-full bg-primary/10 hover:bg-primary/20 border border-primary/25 text-primary text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <BookOpen size={14} />
                  <span>Open Learning Guide</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.open(`/blueprints/gitglow/learn?badge=${activeBadge.id}`, '_blank')}
                  className="h-9 px-3.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 text-muted-foreground hover:text-foreground text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Popout</span>
                  <ExternalLink size={12} />
                </button>
              </div>

              {currentEval && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Sparkles size={14} className="text-primary shrink-0" />
                  <span className="truncate max-w-md">{currentEval.detail}</span>
                </div>
              )}
            </div>
          </div>

          {/* Pill Navigation Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-full bg-white/[0.04] border border-white/10 w-fit max-w-full overflow-x-auto">
            {[
              { id: 'sandbox', label: '1-Click Sandbox' },
              { id: 'terminal', label: 'Terminal CLI' },
              { id: 'actions', label: 'GitHub Action' },
              { id: 'console', label: `Live Console${activeLogs.length ? ` (${activeLogs.length})` : ''}` },
              { id: 'security', label: 'Security & Rules' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={cn(
                  'px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap',
                  activeTab === tab.id
                    ? 'bg-primary text-primary-foreground shadow-[0_0_16px_rgba(209,243,77,0.28)]'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* ─── TAB 1: Interactive Sandbox ─── */}
          {activeTab === 'sandbox' && (
            <div className="space-y-4">
              {activeBadge.id === 'quickdraw' ? (
                <QuickdrawInteractiveSimulation />
              ) : activeBadge.id === 'pull-shark' ? (
                <PullSharkInteractiveSimulation />
              ) : activeBadge.id === 'yolo' ? (
                <YoloInteractiveSimulation
                  onOpenLearnModal={() => setShowLearnModal(true)}
                  onCompleted={() => handleSelectBadge('pair-extraordinaire')}
                />
              ) : activeBadge.id === 'pair-extraordinaire' ? (
                <PairExtraordinaireInteractiveSimulation
                  onOpenLearnModal={() => setShowLearnModal(true)}
                  onCompleted={() => handleSelectBadge('galaxy-brain')}
                />
              ) : activeBadge.id === 'galaxy-brain' ? (
                <GalaxyBrainInteractiveSimulation
                  onOpenLearnModal={() => setShowLearnModal(true)}
                  onCompleted={() => handleSelectBadge('starstruck')}
                />
              ) : activeBadge.id === 'starstruck' ? (
                <StarstruckInteractiveSimulation
                  onOpenLearnModal={() => setShowLearnModal(true)}
                  onCompleted={() => handleSelectBadge('public-sponsor')}
                />
              ) : activeBadge.id === 'public-sponsor' ? (
                <PublicSponsorInteractiveSimulation
                  onOpenLearnModal={() => setShowLearnModal(true)}
                  onCompleted={() => handleSelectBadge('quickdraw')}
                />
              ) : (
                <div className="p-6 rounded-3xl gitglow-glass-panel border space-y-4">
                  <div className="flex items-center gap-2">
                    <Zap size={16} className="text-primary" />
                    <h2 className="text-xs font-code font-bold text-foreground uppercase tracking-wider">
                      3-Station Qualification Recipe for {activeBadge.name}
                    </h2>
                  </div>
                  <div className="space-y-2.5">
                    {[
                      {
                        idx: 0,
                        title: 'Station 1: Feature Branch & Contributor Staging',
                        desc: `Switch to branch feat/gitglow-${activeBadge.id} and stage the required file.`,
                      },
                      {
                        idx: 1,
                        title: 'Station 2: Verified Commit & PR Creation',
                        desc: 'Generate signed/attributed git commit and open the Pull Request.',
                      },
                      {
                        idx: 2,
                        title: 'Station 3: Default Branch Merge & Ingestion',
                        desc: 'Merge into default branch (main). GitHub triggers profile webhook in 10-30 mins.',
                      },
                    ].map((step) => {
                      const isDone = badgeSteps[step.idx];
                      return (
                        <div
                          key={step.idx}
                          onClick={() => toggleBadgeStep(activeBadge.id, step.idx)}
                          className={cn(
                            'p-4 rounded-2xl border transition-all flex items-start gap-3.5 cursor-pointer',
                            isDone
                              ? 'bg-emerald-500/10 border-emerald-500/25'
                              : 'bg-white/[0.03] border-white/10 hover:border-primary/50'
                          )}
                        >
                          <div
                            className={cn(
                              'size-6 rounded-full flex items-center justify-center shrink-0 border text-xs font-bold mt-0.5',
                              isDone
                                ? 'bg-primary border-primary text-primary-foreground'
                                : 'bg-white/[0.06] border-white/15 text-muted-foreground'
                            )}
                          >
                            {isDone ? <Check size={14} strokeWidth={3} /> : step.idx + 1}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-foreground">{step.title}</div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">{step.desc}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={runSimulatedAutomation}
                      disabled={isRunningSim}
                      className="h-10 px-5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Play size={13} className={cn(isRunningSim && 'animate-spin')} />
                      <span>{isRunningSim ? 'Executing…' : 'Run Local Simulation'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAllStepsForBadge(activeBadge.id, true)}
                      className="h-10 px-4 rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/12 text-foreground text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCheck size={14} />
                      <span>Mark Completed</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── TAB 2: Terminal Script ─── */}
          {activeTab === 'terminal' && (
            <div className="p-6 rounded-3xl gitglow-glass-panel border space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  Run directly in terminal (requires Git and GitHub CLI):
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      automationBlueprint?.terminalScript(targetUsername, testRepoName) || '',
                      'termScript'
                    )
                  }
                  className="px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-xs font-bold text-primary inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'termScript' ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedKey === 'termScript' ? 'Copied!' : 'Copy Script'}</span>
                </button>
              </div>
              <pre className="p-4 rounded-2xl bg-black/55 border border-white/10 text-emerald-300 font-code text-xs leading-relaxed overflow-x-auto select-all">
                {automationBlueprint?.terminalScript(targetUsername, testRepoName) ||
                  `# Standard Git Flow\ngit switch -c feat/${activeBadge.id}\ngit commit -m "feat: complete ${activeBadge.name}"\ngh pr merge --auto --merge`}
              </pre>
            </div>
          )}

          {/* ─── TAB 3: GitHub Action YAML ─── */}
          {activeTab === 'actions' && (
            <div className="p-6 rounded-3xl gitglow-glass-panel border space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  Workflow path:{' '}
                  <code className="font-code text-foreground">
                    {automationBlueprint?.actionFile || '.github/workflows/auto-merge.yml'}
                  </code>
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(automationBlueprint?.actionCode || '', 'yamlScript')}
                  className="px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-xs font-bold text-primary inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'yamlScript' ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedKey === 'yamlScript' ? 'Copied!' : 'Copy YAML'}</span>
                </button>
              </div>
              <pre className="p-4 rounded-2xl bg-black/55 border border-white/10 text-foreground/90 font-code text-xs leading-relaxed overflow-x-auto select-all">
                {automationBlueprint?.actionCode || '# No custom Action required for this badge.'}
              </pre>
            </div>
          )}

          {/* ─── TAB 4: Live Execution Console ─── */}
          {activeTab === 'console' && (
            <div className="p-5 rounded-3xl bg-black/60 border border-white/12 space-y-3 font-code">
              <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Terminal size={14} className="text-primary" />
                  <span className="text-xs text-muted-foreground">runner@gitglow:~</span>
                </div>
                <button
                  type="button"
                  onClick={() => clearLogs(activeBadge.id)}
                  className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <div className="h-72 text-xs leading-relaxed text-muted-foreground overflow-y-auto space-y-1 select-all">
                <div className="text-muted-foreground/60">
                  # GitGlow Live Execution Console
                  <br /># Ready for badge recipe trigger.
                </div>
                {activeLogs.map((log, i) => (
                  <div key={i} className={cn(log.includes('✓') ? 'text-emerald-300 font-bold' : 'text-foreground/90')}>
                    {log}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ─── TAB 5: Security & Rules ─── */}
          {activeTab === 'security' && (
            <div className="p-6 rounded-3xl gitglow-glass-panel border space-y-5">
              <div className="space-y-2.5">
                <h2 className="text-xs font-code font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Shield size={14} className="text-primary" />
                  <span>Security &amp; Automation Boundaries</span>
                </h2>
                <ul className="space-y-2">
                  {(automationBlueprint?.securityChecks || [
                    'Only runs locally on developer machine or sandbox repository',
                    'No elevated OAuth tokens stored or shared',
                    'Strict separation of personal repositories and community sandboxes',
                  ]).map((chk, i) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-center gap-2">
                      <span className="size-1.5 rounded-full bg-primary shrink-0" />
                      <span>{chk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-white/10">
                <h3 className="text-xs font-code font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle size={14} className="text-amber-400" />
                  <span>GitHub Ingestion Gotchas</span>
                </h3>
                <ul className="space-y-2">
                  {activeBadge.gotchas.map((gotcha, i) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                      <span className="text-amber-400 font-bold shrink-0">!</span>
                      <span>{gotcha}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Learning Modal */}
      <BadgeLearningModal
        isOpen={showLearnModal}
        onClose={() => setShowLearnModal(false)}
        activeBadge={activeBadge}
        pedagogy={pedagogy}
        onGoToExecution={() => {
          setShowLearnModal(false);
          setActiveTab('sandbox');
        }}
      />

      {/* Dark Glass 24h–72h SLA Dialog */}
      {showSlaInfoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-lg my-auto rounded-3xl gitglow-glass-panel border border-white/15 p-5 sm:p-7 shadow-2xl text-left space-y-5 max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain">
            <button
              type="button"
              onClick={() => setShowSlaInfoModal(false)}
              className="absolute top-4 right-4 z-20 size-8 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/12 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label="Close dialog"
            >
              <X className="size-4" />
            </button>

            <div className="space-y-1.5 pr-8">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 border border-primary/25 text-[11px] font-semibold text-primary">
                <Clock size={12} />
                <span>GitHub Telemetry Standard</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold font-heading text-foreground tracking-tight">
                24h–72h Indexing SLA
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Why does GitHub take 24 to 72 hours to render certain profile badges?
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
                <div className="font-bold flex items-center gap-2 text-foreground">
                  <span className="size-1.5 rounded-full bg-primary shrink-0" />
                  1. Git Tree Verification (Immediate)
                </div>
                <p className="text-muted-foreground text-[11px] pl-3.5 leading-relaxed">
                  Commit trailers, discussion solutions, or webhooks are sealed in GitHub&apos;s Git tree immediately.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
                <div className="font-bold flex items-center gap-2 text-foreground">
                  <span className="size-1.5 rounded-full bg-primary shrink-0" />
                  2. Asynchronous Queue Processing (12h–48h)
                </div>
                <p className="text-muted-foreground text-[11px] pl-3.5 leading-relaxed">
                  GitHub runs background cron workers across accounts in scheduled batches.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
                <div className="font-bold flex items-center gap-2 text-foreground">
                  <span className="size-1.5 rounded-full bg-primary shrink-0" />
                  3. Official Profile Unfurl (24h–72h)
                </div>
                <p className="text-muted-foreground text-[11px] pl-3.5 leading-relaxed">
                  Once verified, GitHub displays the trophy at{' '}
                  <span className="font-code text-foreground font-semibold">
                    github.com/&#123;username&#125;?tab=achievements
                  </span>
                  .
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3 border-t border-white/10">
              <span className="text-[11px] text-emerald-300 font-code font-bold">
                ✓ 100% Genuine Webhook Ingestion
              </span>
              <button
                type="button"
                onClick={() => setShowSlaInfoModal(false)}
                className="h-9 px-5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold cursor-pointer transition-colors"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
