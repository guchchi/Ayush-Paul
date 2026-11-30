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
  ChevronDown,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { GITHUB_BADGES } from '../../../data/gitglow/github-badges';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { connectGitHubForGitGlow, disconnectGitGlowSession } from '../../../lib/gitglow/gitglow-auth';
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
    setConnectedUser,
    logoutGitHub,
  } = useGitGlowStore();

  const [activeTab, setActiveTab] = useState<'sandbox' | 'terminal' | 'actions'>('sandbox');
  const [showLearnModal, setShowLearnModal] = useState<boolean>(false);
  const [showSlaInfoModal, setShowSlaInfoModal] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isRunningSim, setIsRunningSim] = useState<boolean>(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState<boolean>(false);
  const [isBadgeSwitcherOpen, setIsBadgeSwitcherOpen] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gitglow-engine-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [isMobileCatalogOpen, setIsMobileCatalogOpen] = useState<boolean>(false);
  const accountMenuRef = React.useRef<HTMLDivElement>(null);
  const badgeSwitcherRef = React.useRef<HTMLDivElement>(null);

  const toggleSidebarCollapsed = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('gitglow-engine-sidebar-collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    if (!isAccountMenuOpen && !isBadgeSwitcherOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setIsAccountMenuOpen(false);
      }
      if (badgeSwitcherRef.current && !badgeSwitcherRef.current.contains(e.target as Node)) {
        setIsBadgeSwitcherOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAccountMenuOpen(false);
        setIsBadgeSwitcherOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [isAccountMenuOpen, isBadgeSwitcherOpen]);

  const handleSwitchAccount = async () => {
    setIsAccountMenuOpen(false);
    try {
      const user = await connectGitHubForGitGlow();
      setConnectedUser(user);
    } catch (err: any) {
      console.error('[GitGlow Auth Error]', err);
      alert(err.message || 'Failed to switch GitHub account.');
    }
  };

  const handleLogout = async () => {
    setIsAccountMenuOpen(false);
    await disconnectGitGlowSession();
    logoutGitHub();
  };

  const AUTOMATED_BADGE_IDS = ['quickdraw', 'pull-shark', 'yolo', 'pair-extraordinaire', 'galaxy-brain'];

  const activeBadge = GITHUB_BADGES.find((b) => b.id === badgeQuery) || GITHUB_BADGES[0];
  const automationBlueprint = BADGE_AUTOMATION_BLUEPRINTS[activeBadge.id];
  const pedagogy = BADGE_CURRICULUM[activeBadge.id];
  const badgeSteps = badgeStepStatus[activeBadge.id] || [false, false, false];
  const activeLifecycle = getBadgeLifecycle(activeBadge.id);
  const activeLogs = executionLogs[activeBadge.id] || [];
  const effectiveUsername = connectedUser?.githubUsername || targetUsername || 'guchchi';

  const currentIdx = GITHUB_BADGES.findIndex((b) => b.id === activeBadge.id);
  const nextUnownedBadge =
    GITHUB_BADGES.find((b) => b.id !== activeBadge.id && getBadgeLifecycle(b.id).state !== 'live_verified') ||
    GITHUB_BADGES[(currentIdx + 1) % GITHUB_BADGES.length];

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
    appendLog(activeBadge.id, `Target user: @${effectiveUsername} | Sandbox: ${testRepoName}`);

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
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-white/10 px-3 sm:px-8 py-3 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left Zone: Back + SaaS Breadcrumb Switcher */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            to="/blueprints/gitglow"
            className="size-8 sm:size-9 rounded-full bg-white/[0.06] border border-white/12 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/60 transition-colors shrink-0 group"
            title="Return to GitGlow Overview"
          >
            <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
          </Link>
          <div className="flex items-center gap-2 min-w-0">
            <Link to="/blueprints/gitglow" title="GitGlow Home" className="transition-transform hover:scale-[1.02] inline-flex items-center shrink-0">
              <GitGlowLogo size={24} showWordmark theme="dark" subtitle="Engine" />
            </Link>

            {/* Vercel-style Badge Breadcrumb Switcher */}
            <div ref={badgeSwitcherRef} className="relative hidden sm:flex items-center gap-2">
              <span className="text-white/20 text-sm font-light select-none">/</span>
              <button
                type="button"
                onClick={() => {
                  setIsAccountMenuOpen(false);
                  setIsBadgeSwitcherOpen((prev) => !prev);
                }}
                aria-expanded={isBadgeSwitcherOpen}
                aria-haspopup="menu"
                className="h-8 px-2.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 hover:border-primary/40 flex items-center gap-2 text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                <img src={activeBadge.image} alt={activeBadge.name} className="size-4 object-contain" />
                <span className="truncate max-w-[130px]">{activeBadge.name}</span>
                <ChevronDown className={cn('size-3 text-muted-foreground transition-transform', isBadgeSwitcherOpen && 'rotate-180')} />
              </button>

              {isBadgeSwitcherOpen && (
                <div
                  role="menu"
                  className="absolute left-4 top-full mt-2 w-60 rounded-2xl bg-[#131923]/95 backdrop-blur-xl border border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.65)] p-1.5 z-50 max-h-80 overflow-y-auto"
                >
                  <div className="px-3 py-1.5 text-[10px] font-code uppercase tracking-wider text-muted-foreground border-b border-white/10 mb-1">
                    Switch Badge ({totalLiveCount}/{GITHUB_BADGES.length} Live)
                  </div>
                  {GITHUB_BADGES.map((badge) => {
                    const isSelected = badge.id === activeBadge.id;
                    const isOwned = getBadgeLifecycle(badge.id).state === 'live_verified';
                    return (
                      <button
                        key={badge.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          handleSelectBadge(badge.id);
                          setIsBadgeSwitcherOpen(false);
                        }}
                        className={cn(
                          'w-full px-2.5 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer text-left',
                          isSelected ? 'bg-primary/15 text-primary font-bold' : 'text-foreground hover:bg-white/[0.08]'
                        )}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <img src={badge.image} alt={badge.name} className="size-4 object-contain shrink-0" />
                          <span className="truncate">{badge.name}</span>
                        </span>
                        {isOwned ? (
                          <span className="text-[10px] font-code text-emerald-300 shrink-0">✓ Live</span>
                        ) : isSelected ? (
                          <Check size={12} className="text-primary shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Zone: Docs + Account Popover + Sync */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <Link
            to={`/blueprints/gitglow/learn?badge=${activeBadge.id}`}
            className="hidden md:inline-flex h-8 px-3 rounded-full text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-white/[0.06] items-center gap-1.5 transition-colors"
          >
            <BookOpen size={13} />
            <span>Docs</span>
          </Link>

          {connectedUser ? (
            <div ref={accountMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsBadgeSwitcherOpen(false);
                  setIsAccountMenuOpen((prev) => !prev);
                }}
                aria-expanded={isAccountMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-full bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/25 transition-colors cursor-pointer"
              >
                {connectedUser.avatarUrl ? (
                  <img
                    src={connectedUser.avatarUrl}
                    alt={connectedUser.githubUsername}
                    className="size-4 rounded-full border border-emerald-400/40 shrink-0"
                  />
                ) : (
                  <span className="size-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                )}
                <span className="text-[11px] sm:text-xs font-code font-bold text-foreground truncate max-w-[85px] sm:max-w-[120px]">
                  @{connectedUser.githubUsername}
                </span>
                <ChevronDown className={cn('size-3 text-emerald-300 transition-transform', isAccountMenuOpen && 'rotate-180')} />
              </button>

              {isAccountMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-2 w-52 rounded-2xl bg-[#131923]/95 backdrop-blur-xl border border-white/12 shadow-[0_16px_40px_rgba(0,0,0,0.6)] p-1.5 z-50"
                >
                  <div className="px-3 py-2 border-b border-white/10">
                    <div className="text-[10px] font-code uppercase tracking-wider text-muted-foreground">
                      Connected GitHub
                    </div>
                    <div className="text-xs font-bold text-foreground truncate mt-0.5">
                      @{connectedUser.githubUsername}
                    </div>
                  </div>
                  <div className="py-1 space-y-0.5">
                    <a
                      href={`https://github.com/${connectedUser.githubUsername}?tab=achievements`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setIsAccountMenuOpen(false)}
                      role="menuitem"
                      className="w-full px-3 py-2 rounded-xl text-xs font-medium text-foreground hover:bg-white/[0.08] flex items-center justify-between transition-colors"
                    >
                      <span>View GitHub Profile</span>
                      <ExternalLink size={12} className="text-muted-foreground" />
                    </a>
                    <button
                      type="button"
                      onClick={handleSwitchAccount}
                      role="menuitem"
                      className="w-full px-3 py-2 rounded-xl text-xs font-medium text-foreground hover:bg-white/[0.08] flex items-center gap-2 transition-colors cursor-pointer text-left"
                    >
                      <RefreshCw size={13} className="text-muted-foreground" />
                      <span>Switch Account</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      role="menuitem"
                      className="w-full px-3 py-2 rounded-xl text-xs font-medium text-rose-300 hover:bg-rose-500/15 flex items-center gap-2 transition-colors cursor-pointer text-left"
                    >
                      <LogOut size={13} />
                      <span>Log out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full bg-white/[0.05] border border-white/12 text-xs font-code">
                <span className="text-muted-foreground hidden sm:inline">@</span>
                <input
                  type="text"
                  value={targetUsername}
                  onChange={(e) => setTargetUsername(e.target.value)}
                  placeholder="username"
                  className="bg-transparent border-none text-foreground font-semibold focus:outline-none w-16 sm:w-28 text-[11px] sm:text-xs placeholder:text-muted-foreground/60"
                />
              </div>
              <button
                type="button"
                onClick={handleSwitchAccount}
                className="hidden sm:inline-flex h-8 sm:h-9 px-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-xs font-semibold text-foreground items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Connect</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => runScan(connectedUser?.githubUsername || targetUsername)}
            disabled={isScanning}
            className="h-8 sm:h-9 px-3 sm:px-4 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_0_20px_rgba(209,243,77,0.22)] active:scale-95 disabled:opacity-60"
            title={
              scanAnalysis?.scannedAt
                ? `Last synced: ${new Date(scanAnalysis.scannedAt).toLocaleTimeString()}`
                : 'Rescan GitHub Profile for Achievements'
            }
          >
            <RefreshCw size={12} className={cn(isScanning && 'animate-spin')} />
            <span>{isScanning ? 'Syncing…' : 'Sync'}</span>
          </button>
        </div>
      </header>

      {/* Main 2-Column Workspace (Mobile: Engine First | Desktop: Collapsible SaaS Rail + Expanding Engine) */}
      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col lg:flex-row gap-6 items-start">
        {/* ─── LEFT SIDEBAR (Desktop: Expandable 272px / Mini 68px Icon Rail | Mobile: Collapsible Accordion) ─── */}
        <aside
          className={cn(
            'w-full shrink-0 order-2 lg:order-1 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
            isSidebarCollapsed ? 'lg:w-[68px]' : 'lg:w-[272px]'
          )}
        >
          <div
            className={cn(
              'rounded-3xl gitglow-glass-panel border transition-all duration-300',
              isSidebarCollapsed ? 'p-4 lg:p-2.5 space-y-3' : 'p-4 space-y-4'
            )}
          >
            {/* Sidebar Header (Desktop Collapse + Mobile Accordion Trigger) */}
            <div
              className={cn(
                'flex items-center pb-2.5 border-b border-white/10',
                isSidebarCollapsed ? 'justify-between lg:justify-center lg:pb-2' : 'justify-between'
              )}
            >
              {/* Mobile Accordion Header */}
              <button
                type="button"
                onClick={() => setIsMobileCatalogOpen((prev) => !prev)}
                aria-expanded={isMobileCatalogOpen}
                className="flex lg:hidden items-center justify-between w-full text-left cursor-pointer"
              >
                <span className="text-[11px] font-code font-bold uppercase tracking-wider text-muted-foreground">
                  Badge Catalog
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-xs font-code font-bold text-primary">
                    {totalLiveCount}/{GITHUB_BADGES.length} Live
                  </span>
                  <ChevronDown
                    size={14}
                    className={cn(
                      'text-muted-foreground transition-transform duration-200',
                      isMobileCatalogOpen && 'rotate-180'
                    )}
                  />
                </span>
              </button>

              {/* Desktop Expanded Header */}
              {!isSidebarCollapsed && (
                <div className="hidden lg:flex items-center justify-between w-full gap-2">
                  <span className="text-[11px] font-code font-bold uppercase tracking-wider text-muted-foreground truncate">
                    Badge Catalog
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-code font-bold text-primary">
                      {totalLiveCount}/{GITHUB_BADGES.length}
                    </span>
                    <button
                      type="button"
                      onClick={toggleSidebarCollapsed}
                      aria-label="Minimize badge catalog"
                      title="Minimize sidebar"
                      className="size-7 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      <PanelLeftClose size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* Desktop Collapsed Header */}
              {isSidebarCollapsed && (
                <div className="hidden lg:flex flex-col items-center gap-1.5 w-full">
                  <button
                    type="button"
                    onClick={toggleSidebarCollapsed}
                    aria-label="Expand badge catalog"
                    title="Expand sidebar"
                    className="size-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 flex items-center justify-center text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                  >
                    <PanelLeftOpen size={15} />
                  </button>
                  <span className="text-[10px] font-code font-bold text-primary">
                    {totalLiveCount}/{GITHUB_BADGES.length}
                  </span>
                </div>
              )}
            </div>

            {/* Catalog Items (Hidden on mobile unless expanded; Compact Icon Rail on desktop when collapsed) */}
            <div className={cn(isMobileCatalogOpen ? 'block space-y-4' : 'hidden lg:block space-y-3')}>
              {/* 5 Automated 1-Click Bots */}
              <div className={cn('space-y-1.5', isSidebarCollapsed && 'lg:flex lg:flex-col lg:items-center')}>
                {!isSidebarCollapsed && (
                  <div className="px-1 pb-1 flex items-center justify-between text-[11px] font-code font-semibold text-foreground/80">
                    <span className="flex items-center gap-1.5">
                      <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                      5 Automated Bots
                    </span>
                    <span className="text-primary">{automatedLiveCount}/5</span>
                  </div>
                )}

                {GITHUB_BADGES.filter((b) => AUTOMATED_BADGE_IDS.includes(b.id)).map((badge) => {
                  const isSelected = badge.id === activeBadge.id;
                  const evalData = scanAnalysis?.badgeEvaluations[badge.id];
                  const lifecycle = getBadgeLifecycle(badge.id);
                  const isOwned = lifecycle.state === 'live_verified';
                  const isQueued = lifecycle.state === 'indexing_queued';

                  return (
                    <React.Fragment key={badge.id}>
                      {isSidebarCollapsed && (
                        <button
                          type="button"
                          onClick={() => handleSelectBadge(badge.id)}
                          title={`${badge.name} · ${isOwned ? 'Live' : isQueued ? 'Queued' : 'Claimable'}`}
                          className={cn(
                            'relative hidden lg:flex size-11 rounded-2xl border items-center justify-center transition-all group cursor-pointer',
                            isSelected
                              ? 'bg-primary/[0.14] border-primary/70 shadow-[0_0_20px_rgba(209,243,77,0.16)]'
                              : isOwned
                              ? 'bg-emerald-500/[0.06] border-emerald-500/25 hover:border-emerald-500/50'
                              : 'bg-white/[0.025] border-white/10 hover:bg-white/[0.07] hover:border-white/25'
                          )}
                        >
                          <img src={badge.image} alt={badge.name} className="size-7 object-contain" />
                          {isOwned && (
                            <span className="absolute -top-1 -right-1 size-3.5 rounded-full bg-emerald-400 text-background flex items-center justify-center text-[8px] font-black shadow">
                              ✓
                            </span>
                          )}
                          {isQueued && !isOwned && (
                            <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-amber-400 animate-pulse" />
                          )}
                          {/* SaaS Hover Tooltip */}
                          <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-xl bg-[#131923]/95 border border-white/15 shadow-xl text-xs font-semibold text-foreground whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all z-50">
                            {badge.name}{' '}
                            <span className={cn('ml-1 text-[10px] font-code', isOwned ? 'text-emerald-300' : 'text-primary')}>
                              {isOwned ? '· Live' : isQueued ? '· Queued' : '· Ready'}
                            </span>
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleSelectBadge(badge.id)}
                        className={cn(
                          'w-full text-left p-2.5 rounded-2xl border transition-all flex items-center justify-between gap-2 group cursor-pointer',
                          isSidebarCollapsed && 'lg:hidden',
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
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Community Guides */}
              <div
                className={cn(
                  'space-y-1.5 pt-3 border-t border-white/10',
                  isSidebarCollapsed && 'lg:flex lg:flex-col lg:items-center lg:pt-2.5'
                )}
              >
                {!isSidebarCollapsed && (
                  <div className="px-1 pb-1 flex items-center justify-between text-[10px] font-code font-semibold uppercase tracking-wider text-muted-foreground">
                    <span>Community Guides</span>
                    <span>Manual</span>
                  </div>
                )}
                {GITHUB_BADGES.filter((b) => !AUTOMATED_BADGE_IDS.includes(b.id)).map((badge) => {
                  const isSelected = badge.id === activeBadge.id;
                  const isOwned = getBadgeLifecycle(badge.id).state === 'live_verified';

                  return (
                    <React.Fragment key={badge.id}>
                      {isSidebarCollapsed && (
                        <button
                          type="button"
                          onClick={() => handleSelectBadge(badge.id)}
                          title={`${badge.name} · ${isOwned ? 'Live' : 'Guide'}`}
                          className={cn(
                            'relative hidden lg:flex size-10 rounded-xl border items-center justify-center transition-all group cursor-pointer',
                            isSelected
                              ? 'bg-primary/[0.14] border-primary/70'
                              : 'bg-white/[0.02] border-white/8 hover:bg-white/[0.07] hover:border-white/20'
                          )}
                        >
                          <img src={badge.image} alt={badge.name} className="size-5 object-contain" />
                          {isOwned && (
                            <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-emerald-400 text-background flex items-center justify-center text-[7px] font-black">
                              ✓
                            </span>
                          )}
                          <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-xl bg-[#131923]/95 border border-white/15 shadow-xl text-xs font-semibold text-foreground whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all z-50">
                            {badge.name} <span className="ml-1 text-[10px] font-code text-muted-foreground">· Guide</span>
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleSelectBadge(badge.id)}
                        className={cn(
                          'w-full text-left p-2 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer',
                          isSidebarCollapsed && 'lg:hidden',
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
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </div>

        </aside>

        {/* ─── MAIN WORKSPACE (Expands smoothly when sidebar collapses) ─── */}
        <main className="flex-1 min-w-0 w-full order-1 lg:order-2 space-y-5">
          {/* Compact Active Badge Hero Glass Card */}
          <div className="p-4 sm:p-5 rounded-3xl gitglow-glass-panel border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="size-12 sm:size-14 rounded-full gitglow-medal-stage flex items-center justify-center shrink-0">
                <img
                  src={activeBadge.image}
                  alt={activeBadge.name}
                  className="size-9 sm:size-10 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-extrabold font-heading text-foreground tracking-tight">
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
                    <button
                      type="button"
                      onClick={() => setShowSlaInfoModal(true)}
                      className="px-2.5 py-0.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[10px] font-code font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                      title="Why does GitHub take 24h-72h?"
                    >
                      <Clock size={11} />
                      <span>Queued (24–72h) ?</span>
                    </button>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/25 text-[10px] font-code font-bold uppercase tracking-wider">
                      {activeBadge.statusLabel}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">{activeBadge.tagline}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {activeLifecycle.state === 'live_verified' ? (
                <a
                  href={`https://github.com/${effectiveUsername}?tab=achievements`}
                  target="_blank"
                  rel="noreferrer"
                  className="h-8 px-3 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>View on GitHub</span>
                  <ExternalLink size={11} />
                </a>
              ) : activeLifecycle.state === 'indexing_queued' ? (
                <button
                  type="button"
                  onClick={() => refreshLiveAchievements(effectiveUsername)}
                  className="h-8 px-3 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw size={11} className={cn(isScanning && 'animate-spin')} />
                  <span>Check Live</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => toggleBadgeOwnership(activeBadge.id)}
                  className="h-8 px-3 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-muted-foreground hover:text-foreground text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Check size={11} />
                  <span>Mark Owned</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowLearnModal(true)}
                className="h-8 px-3 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 text-foreground/85 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <BookOpen size={12} className="text-primary" />
                <span>Guide</span>
              </button>

              {nextUnownedBadge && nextUnownedBadge.id !== activeBadge.id && (
                <button
                  type="button"
                  onClick={() => handleSelectBadge(nextUnownedBadge.id)}
                  className="h-8 px-3.5 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>Next: {nextUnownedBadge.name}</span>
                  <span>→</span>
                </button>
              )}
            </div>
          </div>

          {/* 3 Clean Workspace Tabs + 1-Line Trust Note */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 p-1 rounded-full bg-white/[0.04] border border-white/10 w-fit max-w-full overflow-x-auto">
              {[
                { id: 'sandbox', label: '1-Click Sandbox' },
                { id: 'terminal', label: 'Terminal CLI' },
                { id: 'actions', label: 'GitHub Action' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={cn(
                    'px-3 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap',
                    activeTab === tab.id
                      ? 'bg-primary text-primary-foreground shadow-[0_0_16px_rgba(209,243,77,0.28)]'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-muted-foreground font-code hidden sm:inline-flex items-center gap-1.5">
              <Shield size={12} className="text-primary" />
              Only touches your sandbox repo · No stored tokens
            </span>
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
                      automationBlueprint?.terminalScript(effectiveUsername, testRepoName) || '',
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
                {automationBlueprint?.terminalScript(effectiveUsername, testRepoName) ||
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
