import React, { useState, useEffect, useRef } from 'react';
import { useDialogAccessibility } from '../../../lib/gitglow/use-dialog-a11y';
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
  Code2,
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { GITHUB_BADGES } from '../../../data/gitglow/github-badges';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { connectGitHubForGitGlow, disconnectGitGlowSession } from '../../../lib/gitglow/gitglow-auth';
import { SwitchAccountModal } from '../../../components/gitglow/SwitchAccountModal';
import { OAuthConnectPopover } from '../../../components/gitglow/OAuthConnectPopover';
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
import { BadgeEngineView } from '../../../components/gitglow/BadgeEngineView';
import { GitGlowLogo } from '../../../components/gitglow/GitGlowLogo';
import { useSEO } from '../../../hooks/useSEO';
import { isGitGlowHost as checkGitGlowHost } from '../../../lib/domain';
import '../../../components/gitglow/gitglow-theme.css';

export const GitGlowEnginePage: React.FC = () => {
  const isGitGlowHost = checkGitGlowHost();
  const homePath = isGitGlowHost ? '/' : '/blueprints/gitglow';
  const learnPath = isGitGlowHost ? '/learn' : '/blueprints/gitglow/learn';
  useSEO({
    title: 'GitGlow Engine — 1-Click GitHub Badges Sandbox',
    description:
      'Execute official git workflows inside your isolated sandbox repository or copy CLI commands.',
    url: 'https://gitglow.in/engine',
    image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
    noindex: true,
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const badgeQuery = searchParams.get('badge') || 'quickdraw';

  const {
    targetUsername,
    setTargetUsername,
    testRepoName,
    runScan,
    refreshLiveAchievements,
    isScanning,
    scanError,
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
    badgeJobs,
  } = useGitGlowStore();

  const [isConnectingGitHub, setIsConnectingGitHub] = useState<boolean>(false);

  const [showCliDrawer, setShowCliDrawer] = useState<boolean>(false);
  const [cliDrawerTab, setCliDrawerTab] = useState<'terminal' | 'actions'>('terminal');
  const [showLearnModal, setShowLearnModal] = useState<boolean>(false);
  const [showSlaInfoModal, setShowSlaInfoModal] = useState<boolean>(false);
  const cliDrawerRef = useRef<HTMLDivElement>(null);
  const slaModalRef = useRef<HTMLDivElement>(null);
  useDialogAccessibility(showCliDrawer, cliDrawerRef, () => setShowCliDrawer(false));
  useDialogAccessibility(showSlaInfoModal, slaModalRef, () => setShowSlaInfoModal(false));
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isRunningSim, setIsRunningSim] = useState<boolean>(false);
  const [quickdrawRunTrigger, setQuickdrawRunTrigger] = useState<number>(0);
  const [quickdrawRunning, setQuickdrawRunning] = useState<boolean>(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState<boolean>(false);
  const [isHeaderConnectOpen, setIsHeaderConnectOpen] = useState<boolean>(false);
  const [isSwitchModalOpen, setIsSwitchModalOpen] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gitglow-engine-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [isMobileCatalogOpen, setIsMobileCatalogOpen] = useState<boolean>(false);
  const [isMobileBadgePickerOpen, setIsMobileBadgePickerOpen] = useState<boolean>(false);
  const accountMenuRef = React.useRef<HTMLDivElement>(null);
  const headerConnectRef = React.useRef<HTMLDivElement>(null);
  const mobileBadgePickerRef = React.useRef<HTMLDivElement>(null);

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
    if (!isAccountMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAccountMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [isAccountMenuOpen]);

  useEffect(() => {
    if (!isMobileBadgePickerOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (mobileBadgePickerRef.current && !mobileBadgePickerRef.current.contains(e.target as Node)) {
        setIsMobileBadgePickerOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileBadgePickerOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [isMobileBadgePickerOpen]);

  const handleDirectConnect = async () => {
    setIsConnectingGitHub(true);
    try {
      const user = await connectGitHubForGitGlow();
      if (!user) return;
      setConnectedUser(user);
    } catch (err: any) {
      console.error('[GitGlow Auth Error]', err);
      alert(err.message || 'Failed to connect GitHub account.');
    } finally {
      setIsConnectingGitHub(false);
    }
  };

  const handleSwitchAccount = () => {
    setIsAccountMenuOpen(false);
    setIsSwitchModalOpen(true);
  };

  const handleConfirmSwitchAccount = async () => {
    setIsConnectingGitHub(true);
    try {
      await disconnectGitGlowSession();
      logoutGitHub();
      const user = await connectGitHubForGitGlow();
      if (!user) return;
      setConnectedUser(user);
    } catch (err: any) {
      console.error('[GitGlow Auth Error]', err);
      alert(err.message || 'Failed to connect GitHub account.');
    } finally {
      setIsConnectingGitHub(false);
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
  const effectiveUsername = connectedUser?.githubUsername || targetUsername || '';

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

    // Auto-scan only for a connected user or when refreshing an already-scanned profile;
    // never fall back to a hardcoded username or fire on every keystroke before scan.
    const userToScan =
      connectedUser?.githubUsername ||
      (scanAnalysis?.user?.login ? targetUsername : '');
    if (isLegacyOrStale && userToScan) {
      runScan(userToScan);
    }
  }, [connectedUser?.githubUsername]);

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
    appendLog(activeBadge.id, `✓ SUCCESS: GitHub event recorded. Badge is processing.`);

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

      {/* Floating Glass Capsule Engine Header (Exact .gitglow-glass-panel glassmorphism) */}
      <header className="sticky top-0 z-40 pt-3 sm:pt-4 px-3 sm:px-6 lg:px-8 pointer-events-none">
        <div className="pointer-events-auto max-w-[1280px] mx-auto h-12 sm:h-13 px-2.5 sm:px-4 rounded-full gitglow-glass-panel border flex items-center justify-between gap-2 sm:gap-3">
          {/* Left Zone: Clean Single-Baseline Breadcrumb */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0">
            <Link
              to={homePath}
              className="size-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-white/[0.08] transition-colors shrink-0 group"
              title="Return to GitGlow Overview"
            >
              <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
            </Link>

            <Link to={homePath} title="GitGlow Home" className="inline-flex items-center shrink-0">
              <span className="sm:hidden inline-flex items-center">
                <GitGlowLogo size={22} showWordmark={!connectedUser} theme="dark" />
              </span>
              <span className="hidden sm:inline-flex items-center">
                <GitGlowLogo size={20} showWordmark theme="dark" />
              </span>
            </Link>

            <span className="hidden sm:inline text-white/20 text-sm font-light select-none">/</span>
            <span className="hidden sm:inline text-xs font-semibold text-foreground/85 truncate max-w-[160px]">
              {activeBadge.name}
            </span>
          </div>

          {/* Right Zone: Uniform Pill Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 sm:flex-none justify-end">
            <button
              type="button"
              onClick={() => runScan(connectedUser?.githubUsername || targetUsername)}
              disabled={isScanning || !(connectedUser?.githubUsername || targetUsername.trim())}
              aria-label={isScanning ? 'Scanning GitHub profile' : 'Rescan GitHub profile'}
              className={cn(
                'size-8 sm:w-auto sm:h-8 sm:px-3 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 hover:border-white/20 text-foreground/90 text-xs font-medium items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 shrink-0',
                connectedUser ? 'flex' : 'hidden sm:flex'
              )}
              title={
                scanAnalysis?.scannedAt
                  ? `Last scanned: ${new Date(scanAnalysis.scannedAt).toLocaleTimeString()}`
                  : 'Rescan GitHub Profile for Achievements'
              }
            >
              <RefreshCw size={12} className={cn('text-muted-foreground shrink-0', isScanning && 'animate-spin text-primary')} />
              <span className="hidden sm:inline">{isScanning ? 'Scanning…' : 'Rescan'}</span>
            </button>

            {connectedUser ? (
              <div ref={accountMenuRef} className="relative min-w-0">
                <button
                  type="button"
                  onClick={() => setIsAccountMenuOpen((prev) => !prev)}
                  aria-expanded={isAccountMenuOpen}
                  aria-haspopup="menu"
                  className="h-8 px-2.5 sm:px-3 rounded-full bg-white/[0.06] hover:bg-white/[0.11] border border-white/12 hover:border-white/25 flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer max-w-[175px] sm:max-w-none"
                >
                  {connectedUser.avatarUrl ? (
                    <img
                      src={connectedUser.avatarUrl}
                      alt={connectedUser.githubUsername}
                      className="size-4 rounded-full border border-white/20 shrink-0"
                    />
                  ) : (
                    <span className="size-2 rounded-full bg-primary shrink-0" />
                  )}
                  <span className="text-xs font-code font-medium text-foreground truncate min-w-0 max-w-[120px] sm:max-w-[140px]">
                    @{connectedUser.githubUsername}
                  </span>
                  <ChevronDown className={cn('size-3 text-muted-foreground shrink-0 transition-transform', isAccountMenuOpen && 'rotate-180')} />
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
                      <a
                        href="https://github.com/settings/applications"
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => setIsAccountMenuOpen(false)}
                        role="menuitem"
                        className="w-full px-3 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-white/[0.08] flex items-center justify-between transition-colors"
                      >
                        <span>Revoke access on GitHub</span>
                        <ExternalLink size={12} />
                      </a>
                      <button
                        type="button"
                        onClick={handleLogout}
                        role="menuitem"
                        className="w-full px-3 py-2 rounded-xl text-xs font-medium text-rose-300 hover:bg-rose-500/15 flex items-center gap-2 transition-colors cursor-pointer text-left"
                      >
                        <LogOut size={13} />
                        <span>Disconnect GitHub</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 min-w-0 sm:flex-none justify-end">
                {/* Mobile logged-out: single calm Docs link (no dead Rescan, no competing CTA or blank input) */}
                <Link
                  to={learnPath}
                  className="sm:hidden h-8 px-3 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-foreground/90 inline-flex items-center gap-1.5 transition-colors shrink-0"
                >
                  <BookOpen size={13} className="text-primary" />
                  <span>Docs</span>
                </Link>

                <div className="hidden sm:flex h-8 items-center gap-1 px-2.5 rounded-full bg-white/[0.05] border border-white/10 text-xs font-code">
                  <span className="text-muted-foreground shrink-0">@</span>
                  <input
                    type="text"
                    value={targetUsername}
                    onChange={(e) => setTargetUsername(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && targetUsername.trim() && !isScanning) {
                        runScan(targetUsername);
                      }
                    }}
                    placeholder="username"
                    className="bg-transparent border-none text-foreground font-medium focus:outline-none w-28 text-xs leading-none placeholder:text-muted-foreground/60"
                  />
                </div>
                <div ref={headerConnectRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setIsHeaderConnectOpen((prev) => !prev)}
                    disabled={isConnectingGitHub}
                    aria-expanded={isHeaderConnectOpen}
                    aria-haspopup="true"
                    className="hidden sm:inline-flex h-8 px-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-foreground items-center transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isConnectingGitHub ? 'Connecting...' : 'Connect'}
                  </button>

                  <OAuthConnectPopover
                    open={isHeaderConnectOpen}
                    onClose={() => setIsHeaderConnectOpen(false)}
                    onConfirm={handleDirectConnect}
                    containerRef={headerConnectRef}
                    isConnecting={isConnectingGitHub}
                    placement="bottom"
                    align="right"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main 2-Column Workspace (Mobile: Engine First | Desktop: Collapsible SaaS Rail + Expanding Engine) */}
      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col lg:flex-row gap-6 items-start">
        {/* ─── LEFT SIDEBAR (Desktop: Expandable 272px / Mini 68px Icon Rail; hidden on mobile in favor of top picker) ─── */}
        <aside
          className={cn(
            'hidden lg:block w-full shrink-0 order-2 lg:order-1 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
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
                    {automatedLiveCount}/5 Live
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
                      {automatedLiveCount}/5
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
                    {automatedLiveCount}/5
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
                              ? 'bg-primary/[0.12] border-primary/60 shadow-[0_0_18px_rgba(209,243,77,0.12)]'
                              : 'bg-white/[0.025] border-white/10 hover:bg-white/[0.06] hover:border-white/20'
                          )}
                        >
                          <img src={badge.image} alt={badge.name} className="size-7 object-contain" />
                          {isOwned && (
                            <span className="absolute -top-1 -right-1 size-3.5 rounded-full bg-amber-400 text-[#0B0E11] flex items-center justify-center text-[8px] font-black shadow">
                              ✓
                            </span>
                          )}
                          {isQueued && !isOwned && (
                            <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-amber-400 animate-pulse" />
                          )}
                          {/* SaaS Hover Tooltip */}
                          <span className="pointer-events-none absolute left-full ml-3 px-2.5 py-1.5 rounded-xl bg-[#131923]/95 border border-white/15 shadow-xl text-xs font-semibold text-foreground whitespace-nowrap opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all z-50">
                            {badge.name}{' '}
                            <span className={cn('ml-1 text-[10px] font-code', isOwned ? 'text-foreground/80' : 'text-primary')}>
                              {isOwned ? '· Earned' : isQueued ? '· Queued' : '· Ready'}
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
                            ? 'bg-primary/[0.1] border-primary/55 shadow-[0_0_20px_rgba(209,243,77,0.1)]'
                            : 'bg-white/[0.02] border-white/8 hover:bg-white/[0.05] hover:border-white/20'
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
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-foreground truncate">{badge.name}</div>
                            <div className="text-[10px] text-muted-foreground truncate">
                              {isOwned
                                ? 'On Profile'
                                : isQueued
                                ? 'Processing'
                                : evalData
                                ? evalData.statusLabel
                                : badge.difficulty}
                            </div>
                          </div>
                        </div>

                        {isOwned ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 text-[9px] font-code font-semibold inline-flex items-center gap-1 shrink-0">
                            <Check size={9} strokeWidth={3} />
                            Earned
                          </span>
                        ) : isQueued ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/12 text-amber-300 border border-amber-500/25 text-[9px] font-code font-semibold uppercase shrink-0">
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
                {GITHUB_BADGES.filter((b) => !AUTOMATED_BADGE_IDS.includes(b.id) && b.id !== 'starstruck').map((badge) => {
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
                            <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[7px] font-black">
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
        <main className="flex-1 min-w-0 w-full order-1 lg:order-2 space-y-4">
          {scanError && (
            <div className="p-3.5 rounded-2xl bg-rose-500/[0.08] border border-rose-500/30 text-xs text-rose-200 flex items-center justify-between gap-3">
              <span>❌ {scanError}</span>
              <button
                type="button"
                onClick={() => runScan(connectedUser?.githubUsername || targetUsername)}
                className="h-7 px-3 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-[11px] font-semibold text-foreground shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}
          {/* Mobile Single-Row Badge Switcher + CLI Trigger (replaces 3 duplicate badge lists) */}
          <div className="flex sm:hidden items-center justify-between gap-2">
            <div ref={mobileBadgePickerRef} className="relative min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setIsMobileBadgePickerOpen((prev) => !prev)}
                aria-expanded={isMobileBadgePickerOpen}
                aria-haspopup="listbox"
                className="w-full h-11 px-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/12 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <img
                    src={activeBadge.image}
                    alt=""
                    className="size-5 object-contain shrink-0"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <span className="text-sm font-semibold text-foreground truncate">
                    {activeBadge.name}
                  </span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[11px] font-code text-primary font-semibold">
                    {connectedUser ? `Switch · ${automatedLiveCount}/5` : 'Switch badge'}
                  </span>
                  <ChevronDown
                    size={15}
                    className={cn(
                      'text-muted-foreground transition-transform duration-200',
                      isMobileBadgePickerOpen && 'rotate-180'
                    )}
                  />
                </span>
              </button>

              {isMobileBadgePickerOpen && (
                <div
                  role="listbox"
                  aria-label="Choose GitHub badge"
                  className="absolute left-0 right-0 top-full mt-2 rounded-2xl bg-[#101620]/98 backdrop-blur-xl border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.65)] p-1.5 z-50 flex flex-col gap-0.5 max-h-[65dvh] overflow-y-auto"
                >
                  <div className="px-3 pt-2 pb-1 text-[10px] font-code font-bold uppercase tracking-wider text-muted-foreground">
                    Achievable Badges (5)
                  </div>
                  {GITHUB_BADGES.filter((b) => AUTOMATED_BADGE_IDS.includes(b.id)).map((b) => {
                    const isSelected = b.id === activeBadge.id;
                    const isOwned = getBadgeLifecycle(b.id).state === 'live_verified';
                    const jobStatus = badgeJobs[b.id]?.status;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          handleSelectBadge(b.id);
                          setIsMobileBadgePickerOpen(false);
                        }}
                        className={cn(
                          'w-full min-h-[44px] px-3 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer',
                          isSelected
                            ? 'bg-primary/15 text-foreground border border-primary/35'
                            : 'hover:bg-white/[0.06] text-foreground/85 border border-transparent'
                        )}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <img src={b.image} alt="" className="size-5 object-contain shrink-0" />
                          <span className="text-sm font-medium truncate">{b.name}</span>
                        </span>
                        {jobStatus === 'running' ? (
                          <span className="text-[10px] font-code font-semibold text-sky-300 shrink-0">
                            Running
                          </span>
                        ) : isOwned ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-code font-semibold text-amber-300 shrink-0">
                            <Check size={11} strokeWidth={3} />
                            Earned
                          </span>
                        ) : isSelected ? (
                          <span className="size-1.5 rounded-full bg-primary shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}

                  <div className="my-1 border-t border-white/10" />
                  <div className="px-3 pt-1 pb-1 text-[10px] font-code font-bold uppercase tracking-wider text-muted-foreground">
                    Guided Badges
                  </div>
                  {GITHUB_BADGES.filter((b) => ['starstruck', 'public-sponsor'].includes(b.id)).map((b) => {
                    const isSelected = b.id === activeBadge.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          handleSelectBadge(b.id);
                          setIsMobileBadgePickerOpen(false);
                        }}
                        className={cn(
                          'w-full min-h-[44px] px-3 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer',
                          isSelected
                            ? 'bg-primary/15 text-foreground border border-primary/35'
                            : 'hover:bg-white/[0.06] text-muted-foreground border border-transparent'
                        )}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <img src={b.image} alt="" className="size-5 object-contain shrink-0" />
                          <span className="text-sm font-medium truncate">{b.name}</span>
                        </span>
                        <span className="text-[10px] font-code text-muted-foreground shrink-0">Guide</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setCliDrawerTab('terminal');
                setShowCliDrawer(true);
              }}
              aria-label="Open CLI and GitHub Action scripts"
              className="h-11 px-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/12 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
            >
              <Code2 size={14} className="text-primary" />
              <span>CLI</span>
            </button>
          </div>

          {/* Desktop Switcher Chips: Other 4 active badges */}
          <div className="hidden sm:flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {GITHUB_BADGES.filter(
                (b) => AUTOMATED_BADGE_IDS.includes(b.id) && b.id !== activeBadge.id
              ).map((b) => {
                const jobStatus = badgeJobs[b.id]?.status;
                const isOwned = getBadgeLifecycle(b.id).state === 'live_verified';
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleSelectBadge(b.id)}
                    className="h-11 sm:h-8 px-3 rounded-full bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <img src={b.image} alt={b.name} className="size-4 object-contain" />
                    <span>{b.name}</span>
                    {jobStatus === 'running' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] text-sky-300 font-semibold">
                        <span className="size-1.5 rounded-full bg-sky-400 animate-pulse" />
                        <span>Running</span>
                      </span>
                    ) : isOwned ? (
                      <span className="text-[10px] text-amber-300 font-bold" aria-label="Earned">✓</span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setCliDrawerTab('terminal');
                setShowCliDrawer(true);
              }}
              className="px-3 py-1 rounded-full bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-[11px] font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Code2 size={12} className="text-primary/80" />
              <span>CLI &amp; Action</span>
            </button>
          </div>

          {AUTOMATED_BADGE_IDS.includes(activeBadge.id) ? (
            <BadgeEngineView
              badge={activeBadge}
              onOpenManualGuide={() => setShowLearnModal(true)}
              onConnectGitHub={handleDirectConnect}
              isConnecting={isConnectingGitHub}
            />
          ) : (
            <>
              {/* Compact Active Badge Hero Glass Card (Non-automated guide badges) */}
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
                        <span className="font-heading text-primary">
                          Engine
                        </span>
                      </h1>
                      {activeLifecycle.state === 'live_verified' ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/35 text-[10px] font-code font-bold uppercase tracking-wider flex items-center gap-1">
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
                  {activeLifecycle.state === 'live_verified' && (
                    <a
                      href={`https://github.com/${effectiveUsername}?tab=achievements`}
                      target="_blank"
                      rel="noreferrer"
                      className="h-8 px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-foreground text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>View on GitHub</span>
                      <ExternalLink size={11} />
                    </a>
                  )}

                  {activeLifecycle.state === 'unclaimed' && (
                    <button
                      type="button"
                      onClick={() => setShowLearnModal(true)}
                      className="h-9 px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-foreground text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Play size={11} className="text-primary" />
                      <span>Visual Guide</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Non-automated Badge Views */}
              <div className="space-y-4">
                {activeBadge.id === 'starstruck' ? (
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
                                ? 'bg-primary/10 border-primary/25'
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
                  </div>
                )}
              </div>
            </>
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
        }}
      />

      {/* Developer CLI & GitHub Action Drawer */}
      {showCliDrawer && (
        <div
          className="fixed inset-0 z-50 bg-[#0B0E11]/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setShowCliDrawer(false)}
        >
          <div
            ref={cliDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Developer execution for ${activeBadge.name}`}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl bg-[#0B0E11]/95 border border-white/12 shadow-2xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-primary/15 border border-primary/30 text-primary flex items-center justify-center">
                  <Terminal size={15} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    Developer Execution · {activeBadge.name}
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Prefer running locally or via CI? Copy and run in your sandbox repo.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCliDrawer(false)}
                className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-muted-foreground hover:text-foreground flex items-center justify-center cursor-pointer"
                aria-label="Close developer drawer"
              >
                <X size={14} />
              </button>
            </div>

            {/* Mode Switcher inside Drawer */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="inline-flex items-center gap-1 p-0.5 rounded-full bg-white/[0.04] border border-white/10">
                <button
                  type="button"
                  onClick={() => setCliDrawerTab('terminal')}
                  className={cn(
                    'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer',
                    cliDrawerTab === 'terminal'
                      ? 'bg-white/12 text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Terminal CLI
                </button>
                {automationBlueprint?.actionCode && (
                  <button
                    type="button"
                    onClick={() => setCliDrawerTab('actions')}
                    className={cn(
                      'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer',
                      cliDrawerTab === 'actions'
                        ? 'bg-white/12 text-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    GitHub Action
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    cliDrawerTab === 'terminal'
                      ? automationBlueprint?.terminalScript(effectiveUsername, testRepoName) ||
                          `# Standard Git Flow\ngit switch -c feat/${activeBadge.id}\ngit commit -m "feat: complete ${activeBadge.name}"\ngh pr merge --auto --merge`
                      : automationBlueprint?.actionCode || '',
                    cliDrawerTab === 'terminal' ? 'termScript' : 'yamlScript'
                  )
                }
                className="h-8 px-3.5 rounded-full bg-primary/15 hover:bg-primary/25 border border-primary/30 text-xs font-bold text-primary inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {copiedKey === (cliDrawerTab === 'terminal' ? 'termScript' : 'yamlScript') ? (
                  <>
                    <Check size={13} />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>{cliDrawerTab === 'terminal' ? 'Copy CLI Script' : 'Copy YAML'}</span>
                  </>
                )}
              </button>
            </div>

            {cliDrawerTab === 'actions' && automationBlueprint?.actionFile && (
              <div className="text-[11px] text-muted-foreground">
                Save to{' '}
                <code className="px-1.5 py-0.5 rounded bg-white/[0.06] font-code text-foreground">
                  {automationBlueprint.actionFile}
                </code>
              </div>
            )}

            <pre className="p-4 rounded-2xl bg-[#0B0E11]/90 border border-white/10 text-primary/90 font-code text-xs leading-relaxed overflow-x-auto max-h-72 select-all">
              {cliDrawerTab === 'terminal'
                ? automationBlueprint?.terminalScript(effectiveUsername, testRepoName) ||
                  `# Standard Git Flow\ngit switch -c feat/${activeBadge.id}\ngit commit -m "feat: complete ${activeBadge.name}"\ngh pr merge --auto --merge`
                : automationBlueprint?.actionCode || '# No custom Action required for this badge.'}
            </pre>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-white/10">
              <span className="text-[11px] text-muted-foreground">
                Requires Git &amp; GitHub CLI (<code className="font-code text-foreground/80">gh</code>)
              </span>
              <button
                type="button"
                onClick={() => {
                  setAllStepsForBadge(activeBadge.id, true);
                  setShowCliDrawer(false);
                }}
                className="h-9 px-4 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <CheckCheck size={13} />
                <span>I ran it — Mark Completed</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dark Glass 24h–72h SLA Dialog */}
      {showSlaInfoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0B0E11]/80 backdrop-blur-md overflow-y-auto">
          <div
            ref={slaModalRef}
            role="dialog"
            aria-modal="true"
            aria-label="GitHub achievement indexing details"
            tabIndex={-1}
            className="relative w-full max-w-lg my-auto rounded-3xl gitglow-glass-panel border border-white/15 p-5 sm:p-7 shadow-2xl text-left space-y-5 max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain"
          >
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
              <span className="text-[11px] text-amber-300 font-code font-bold">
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
      <SwitchAccountModal
        isOpen={isSwitchModalOpen}
        onClose={() => setIsSwitchModalOpen(false)}
        currentUsername={connectedUser?.githubUsername}
        onContinueConnect={handleConfirmSwitchAccount}
      />
    </div>
  );
};
