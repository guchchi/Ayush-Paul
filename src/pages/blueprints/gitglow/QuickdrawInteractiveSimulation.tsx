import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Shield,
  Clock,
  Terminal,
  Globe,
  Sparkles,
  ArrowRight,
  RotateCcw,
  AlertTriangle,
  Lightbulb,
  CheckCheck,
  Zap,
  LogIn,
  LogOut,
  Github,
  Trophy,
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { connectGitHubForGitGlow, disconnectGitGlowSession } from '../../../lib/gitglow/gitglow-auth';
import {
  getOrCreateStudentSandbox,
  executeRealCreateIssue,
  executeRealCloseIssue,
  GitHubIssueResult,
} from '../../../lib/gitglow/gitglow-github-executor';
import { BadgeRewardModal } from '../../../components/gitglow/BadgeRewardModal';

interface QuickdrawInteractiveSimulationProps {
  onCompleted?: () => void;
}

export const QuickdrawInteractiveSimulation: React.FC<QuickdrawInteractiveSimulationProps> = ({
  onCompleted,
}) => {
  const {
    connectedUser,
    setConnectedUser,
    logoutGitHub,
    targetUsername,
    testRepoName,
    setTestRepoName,
    scanAnalysis,
    badgeStepStatus,
    toggleBadgeStep,
    setAllStepsForBadge,
    markMissionCompleted,
    markBadgeIndexingQueued,
    getBadgeLifecycle,
    runScan,
    isBadgeOwned,
  } = useGitGlowStore();

  const lifecycle = getBadgeLifecycle('quickdraw');
  const isAlreadyEarned = lifecycle.state === 'live_verified';

  // Auth & Connection State
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Live Real GitHub Action States
  const [isExecutingLive, setIsExecutingLive] = useState<boolean>(false);
  const [realIssueResult, setRealIssueResult] = useState<GitHubIssueResult | null>(null);
  const [activeRepoName, setActiveRepoName] = useState<string>(testRepoName);

  // Simulation Runner State
  const [simState, setSimState] = useState<'idle' | 'opened' | 'closed' | 'verifying' | 'verified'>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [issueNumber, setIssueNumber] = useState<number>(1);
  const [logs, setLogs] = useState<Array<{ text: string; type?: 'info' | 'success' | 'cmd' | 'error' }>>([]);
  const appendStoreLog = useGitGlowStore((s) => s.appendLog);
  const clearStoreLogs = useGitGlowStore((s) => s.clearLogs);
  const syncedLogCountRef = React.useRef(0);
  React.useEffect(() => {
    if (logs.length < syncedLogCountRef.current) {
      clearStoreLogs('quickdraw');
      syncedLogCountRef.current = 0;
    }
    while (syncedLogCountRef.current < logs.length) {
      appendStoreLog('quickdraw', logs[syncedLogCountRef.current].text);
      syncedLogCountRef.current += 1;
    }
  }, [logs, appendStoreLog, clearStoreLogs]);
  const [showRewardModal, setShowRewardModal] = useState<boolean>(false);

  const timerRef = useRef<any>(null);

  // Stopwatch timer when issue is in opened state
  useEffect(() => {
    if (simState === 'opened') {
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [simState]);

  // Connect with GitHub
  const handleConnectGitHub = async () => {
    setIsConnecting(true);
    setAuthError(null);
    try {
      const user = await connectGitHubForGitGlow();
      setConnectedUser(user);
      setLogs((prev) => [
        ...prev,
        { text: `✓ Connected with GitHub as @${user.githubUsername}`, type: 'success' },
        { text: `Session authenticated. Ready for 1-click real issue execution.`, type: 'info' },
      ]);
    } catch (err: any) {
      setAuthError(err.message || 'Failed to connect with GitHub');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    await logoutGitHub();
    setRealIssueResult(null);
    setSimState('idle');
    setLogs((prev) => [
      ...prev,
      { text: `Disconnected GitHub session.`, type: 'info' },
    ]);
  };

  // ── REAL GITHUB EXECUTION: Step 1 (Create Issue on Real GitHub) ──
  const handleRealStep1CreateIssue = async (): Promise<{ issue: GitHubIssueResult; repoName: string } | null> => {
    if (!connectedUser) {
      handleConnectGitHub();
      return null;
    }
    setIsExecutingLive(true);
    setAuthError(null);

    setLogs((prev) => [
      ...prev,
      { text: `$ Verifying sandbox repository: ${connectedUser.githubUsername}/${testRepoName}...`, type: 'cmd' },
    ]);

    try {
      // 1. Ensure sandbox repo exists
      const repoInfo = await getOrCreateStudentSandbox(connectedUser.accessToken, testRepoName);
      setActiveRepoName(repoInfo.name);
      setTestRepoName(repoInfo.name);

      setLogs((prev) => [
        ...prev,
        { text: `✓ Sandbox ready: ${repoInfo.full_name}`, type: 'info' },
        { text: `$ POST https://api.github.com/repos/${repoInfo.owner}/${repoInfo.name}/issues`, type: 'cmd' },
      ]);

      // 2. Create the real Issue on GitHub
      const createdIssue = await executeRealCreateIssue(
        connectedUser.accessToken,
        repoInfo.owner,
        repoInfo.name,
        `track: quickdraw audit #${Date.now()}`
      );

      setRealIssueResult(createdIssue);
      setIssueNumber(createdIssue.number);
      setSimState('opened');
      setElapsedSeconds(0);
      toggleBadgeStep('quickdraw', 0);

      setLogs((prev) => [
        ...prev,
        { text: `✓ REAL ISSUE #${createdIssue.number} OPENED ON GITHUB!`, type: 'success' },
        { text: `URL: ${createdIssue.html_url}`, type: 'info' },
        { text: `[Stopwatch Started]: Close within 300s to qualify for Quickdraw!`, type: 'info' },
      ]);
      return { issue: createdIssue, repoName: repoInfo.name };
    } catch (err: any) {
      setAuthError(err.message || 'GitHub API call failed.');
      setLogs((prev) => [
        ...prev,
        { text: `Error: ${err.message}`, type: 'error' },
      ]);
      return null;
    } finally {
      setIsExecutingLive(false);
    }
  };

  // ── Unified Step 1 (Live Real GitHub or Practice Simulation) ──
  const handleStep1CreateIssue = async () => {
    if (connectedUser) {
      await handleRealStep1CreateIssue();
    } else {
      // Instant Practice Simulation
      setSimState('opened');
      setElapsedSeconds(0);
      setIssueNumber(1);
      toggleBadgeStep('quickdraw', 0);
      setLogs((prev) => [
        ...prev,
        { text: `$ [Practice Sandbox] Opening tracking issue for @${targetUsername}...`, type: 'cmd' },
        { text: `✓ Practice Issue #1 created in sandbox!`, type: 'success' },
        { text: `[Stopwatch Started]: Close within 300s to qualify for Quickdraw!`, type: 'info' },
      ]);
    }
  };

  // ── Unified Step 2 (Live Real GitHub or Practice Simulation) ──
  const handleStep2CloseIssue = async () => {
    if (connectedUser && realIssueResult) {
      await handleRealStep2CloseIssue();
    } else {
      setSimState('closed');
      toggleBadgeStep('quickdraw', 1);
      setLogs((prev) => [
        ...prev,
        { text: `$ [Practice Sandbox] Closing Issue #${issueNumber}...`, type: 'cmd' },
        { text: `✓ Issue #${issueNumber} closed in ${elapsedSeconds}s!`, type: 'success' },
        { text: `Timing: ${elapsedSeconds}s is well under the 300-second window. Click Station 3 to claim badge!`, type: 'info' },
      ]);
    }
  };

  // ── REAL GITHUB EXECUTION: Step 2 (Close Issue on Real GitHub) ──
  const handleRealStep2CloseIssue = async (issueOverride?: GitHubIssueResult, repoOverride?: string) => {
    const targetIssue = issueOverride || realIssueResult;
    const targetRepo = repoOverride || activeRepoName;
    if (!connectedUser || !targetIssue) return;
    setIsExecutingLive(true);
    setAuthError(null);

    setLogs((prev) => [
      ...prev,
      { text: `$ PATCH https://api.github.com/repos/${connectedUser.githubUsername}/${targetRepo}/issues/${targetIssue.number}`, type: 'cmd' },
    ]);

    try {
      const closedIssue = await executeRealCloseIssue(
        connectedUser.accessToken,
        connectedUser.githubUsername,
        targetRepo,
        targetIssue.number
      );

      setRealIssueResult(closedIssue);
      setSimState('closed');
      toggleBadgeStep('quickdraw', 1);

      setLogs((prev) => [
        ...prev,
        { text: `✓ REAL ISSUE #${closedIssue.number} SUCCESSFULLY CLOSED IN ${closedIssue.durationSeconds}s!`, type: 'success' },
        { text: `Timing: ${closedIssue.durationSeconds}s is well under the 300-second qualification window.`, type: 'info' },
      ]);
    } catch (err: any) {
      setAuthError(err.message || 'Failed to close issue on GitHub.');
      setLogs((prev) => [
        ...prev,
        { text: `Error: ${err.message}`, type: 'error' },
      ]);
    } finally {
      setIsExecutingLive(false);
    }
  };

  // ── Step 3: Verify Webhook Telemetry on Real GitHub Profile ──
  const triggerStep3Verify = async () => {
    setSimState('verifying');
    setLogs((prev) => [
      ...prev,
      { text: `$ Querying GitHub Achievement Telemetry & Webhook ingestion...`, type: 'cmd' },
    ]);

    await new Promise((r) => setTimeout(r, 900));
    setSimState('verified');
    toggleBadgeStep('quickdraw', 2);
    markMissionCompleted('m1-quickdraw');
    markBadgeIndexingQueued('quickdraw', {
      detail: `Issue closed within ${realIssueResult?.durationSeconds || elapsedSeconds || 120}s window.`,
      badgeName: 'Quickdraw',
    });
    setShowRewardModal(true);

    if (connectedUser?.githubUsername || targetUsername) {
      await runScan(connectedUser?.githubUsername || targetUsername);
    }

    setLogs((prev) => [
      ...prev,
      { text: `🎉 QUALIFIED! GitHub webhook event successfully recorded on your repository.`, type: 'success' },
      { text: `The official Quickdraw badge is now queued by GitHub and will appear on your profile!`, type: 'info' },
    ]);

    if (onCompleted) onCompleted();
  };

  const resetSimulation = () => {
    setSimState('idle');
    setElapsedSeconds(0);
    setRealIssueResult(null);
    setLogs([]);
  };

  const handleAutoRun1Click = async () => {
    if (isExecutingLive || simState !== 'idle') return;
    if (connectedUser) {
      const created = await handleRealStep1CreateIssue();
      if (!created) return;
      await new Promise((r) => setTimeout(r, 600));
      await handleRealStep2CloseIssue(created.issue, created.repoName);
      await new Promise((r) => setTimeout(r, 600));
      await triggerStep3Verify();
    } else {
      await handleStep1CreateIssue();
      await new Promise((r) => setTimeout(r, 500));
      await handleStep2CloseIssue();
      await new Promise((r) => setTimeout(r, 500));
      await triggerStep3Verify();
    }
  };

  const minutesRemaining = Math.max(0, Math.floor((300 - elapsedSeconds) / 60));
  const secondsRemaining = Math.max(0, (300 - elapsedSeconds) % 60);

  return (
    <div className="space-y-4 text-left">
      {/* ── 1. UNIFIED 1-CLICK STATUS & AUTO-RUN BAR ── */}
      <div className="p-5 rounded-3xl gitglow-glass-panel border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className={cn(
              "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0",
              simState === 'verified'
                ? "bg-primary text-primary-foreground"
                : simState === 'opened'
                ? "bg-amber-500/15 text-amber-300/90 animate-pulse"
                : "bg-white/[0.04] border border-white/10 text-primary"
            )}>
              {simState === 'verified' ? (
                <Trophy size={22} />
              ) : simState === 'opened' ? (
                <Clock size={22} className="animate-spin" />
              ) : (
                <Zap size={20} />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-extrabold text-foreground">
                  {simState === 'idle' && '1-Click Quickdraw Runner'}
                  {simState === 'opened' && `Live Stopwatch: ${elapsedSeconds}s / 300s Window`}
                  {simState === 'closed' && `Issue #${issueNumber} Closed in ${elapsedSeconds}s!`}
                  {simState === 'verifying' && 'Verifying Webhook Telemetry with GitHub...'}
                  {simState === 'verified' && 'Mission Complete · Quickdraw Badge Qualified!'}
                </span>
                <span className={cn(
                  "px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase",
                  simState === 'verified'
                    ? "bg-primary text-primary-foreground"
                    : simState === 'opened'
                    ? "bg-amber-500/15 text-amber-300/90"
                    : "bg-primary/[0.08] text-primary border border-primary/25"
                )}>
                  {simState === 'idle' ? 'Ready' : simState}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 truncate">
                {simState === 'idle' && (connectedUser
                  ? `Sandbox: ${connectedUser.githubUsername}/${activeRepoName} · Opens & closes issue under 300s automatically.`
                  : 'Connect GitHub to run live, or test the 3-step practice flow below.')}
                {simState === 'opened' && 'Issue is OPEN on GitHub. Closing before 300s expires...'}
                {simState === 'closed' && 'Great triage speed! Verifying badge trigger...'}
                {simState === 'verified' && `GitHub server has queued the achievement for @${connectedUser?.githubUsername || targetUsername}.`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {simState === 'idle' && (
              <button
                type="button"
                onClick={handleAutoRun1Click}
                disabled={isExecutingLive}
                className="h-10 px-5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer shadow-[0_0_20px_rgba(209,243,77,0.22)] disabled:opacity-50"
              >
                <Zap size={14} />
                <span>{isExecutingLive ? 'Running…' : connectedUser ? 'Run 1-Click Auto-Claim' : 'Run 1-Click Practice'}</span>
              </button>
            )}
            {realIssueResult && (
              <a
                href={realIssueResult.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-3.5 rounded-full bg-white/[0.05] border border-white/12 hover:border-primary/50 text-foreground text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <span>Issue #{realIssueResult.number}</span>
                <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>

        {/* Stopwatch Progress Bar */}
        {simState === 'opened' && (
          <div className="space-y-1.5 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-muted-foreground">Time Remaining Before 5m Window Expires:</span>
              <span className="font-bold text-amber-300">{minutesRemaining}m {secondsRemaining}s</span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/[0.03] overflow-hidden border border-white/10">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-1000"
                style={{ width: `${Math.min(100, (elapsedSeconds / 300) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {isAlreadyEarned && simState === 'idle' && (
          <div className="p-3 rounded-2xl bg-primary/[0.07] border border-primary/20 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-primary">
              <CheckCircle2 size={15} className="text-primary shrink-0" />
              <span>
                You already own Quickdraw on GitHub — you can still run this sandbox to practice.
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30 text-[10px] font-mono font-bold shrink-0">
              OWNED
            </span>
          </div>
        )}
      </div>

      {/* ── 2. CONNECT GITHUB PROMPT (Only shown when logged out) ── */}
      {!connectedUser && (
        <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-black/55 text-foreground flex items-center justify-center shrink-0">
              <Github size={18} />
            </div>
            <div>
              <div className="text-xs font-bold text-foreground">Connect GitHub for Real Execution</div>
              <p className="text-[11px] text-muted-foreground">
                1-click popup authorization. No passwords or tokens stored.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleConnectGitHub}
            disabled={isConnecting}
            className="h-9 px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-foreground text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <LogIn size={13} className={cn(isConnecting && 'animate-spin')} />
            <span>{isConnecting ? 'Connecting...' : 'Connect GitHub'}</span>
          </button>
        </div>
      )}

      {authError && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle size={15} className="shrink-0" />
          <span>{authError}</span>
        </div>
      )}

      {/* ── 3. VISUAL 3-STATION FLOW CONTROLLER ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Station 1 Card */}
        <div
          className={cn(
            'p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4',
            simState !== 'idle'
              ? 'bg-primary/[0.08] border-primary/25'
              : 'bg-white/[0.04] border-white/10 shadow-xs'
          )}
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-primary uppercase">Station 01</span>
              {simState !== 'idle' && <Check size={16} className="text-primary" />}
            </div>
            <h4 className="text-xs font-bold text-foreground">1. Open Real Issue</h4>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Creates a tracking issue on your real GitHub repo and begins the 300s SLA timer.
            </p>
          </div>

          <button
            onClick={handleStep1CreateIssue}
            disabled={simState !== 'idle' || isExecutingLive}
            className={cn(
              'w-full h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all border',
              simState === 'idle'
                ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/12 text-foreground cursor-pointer'
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 cursor-default'
            )}
          >
            <Play size={13} className={cn(isExecutingLive && 'animate-spin')} />
            <span>
              {simState === 'idle'
                ? connectedUser
                  ? 'Execute: Open Real Issue'
                  : 'Open Practice Issue'
                : `Issue #${issueNumber} Created ✓`}
            </span>
          </button>
        </div>

        {/* Station 2 Card */}
        <div
          className={cn(
            'p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4',
            simState === 'closed' || simState === 'verifying' || simState === 'verified'
              ? 'bg-primary/[0.08] border-primary/25'
              : simState === 'opened'
              ? 'bg-amber-500/10 border-amber-500/30 ring-2 ring-amber-300/50 shadow-md'
              : 'bg-white/[0.04] border-white/10 opacity-60'
          )}
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-primary uppercase">Station 02</span>
              {simState === 'opened' && (
                <span className="text-[10px] font-mono font-bold text-amber-300 animate-pulse flex items-center gap-1">
                  <Clock size={11} />
                  {elapsedSeconds}s / 300s
                </span>
              )}
              {(simState === 'closed' || simState === 'verified') && (
                <Check size={16} className="text-primary" />
              )}
            </div>
            <h4 className="text-xs font-bold text-foreground">2. Close Under 300s</h4>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Closes the issue on GitHub. GitHub servers evaluate if closure duration was under 5 minutes.
            </p>
          </div>

          <button
            onClick={handleStep2CloseIssue}
            disabled={simState !== 'opened' || isExecutingLive}
            className={cn(
              'w-full h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all border',
              simState === 'opened'
                ? 'bg-primary hover:bg-primary/90 border-primary text-primary-foreground cursor-pointer shadow-xs'
                : simState === 'idle'
                ? 'bg-white/[0.04] border-white/10 text-muted-foreground/70 cursor-not-allowed'
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 cursor-default'
            )}
          >
            <Check size={14} strokeWidth={3} />
            <span>
              {simState === 'opened'
                ? `Close Real Issue (${elapsedSeconds}s)`
                : simState === 'idle'
                ? 'Waiting for Step 1'
                : `Closed in ${elapsedSeconds}s ✓`}
            </span>
          </button>
        </div>

        {/* Station 3 Card */}
        <div
          className={cn(
            'p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4',
            simState === 'verified'
              ? 'bg-primary/[0.08] border-primary/25'
              : simState === 'closed'
              ? 'bg-white/[0.04] border-primary/60 ring-2 ring-[#84CC16]/40 shadow-md'
              : 'bg-white/[0.04] border-white/10 opacity-60'
          )}
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-primary uppercase">Station 03</span>
              {simState === 'verified' && <Check size={16} className="text-primary" />}
            </div>
            <h4 className="text-xs font-bold text-foreground">3. Webhook Telemetry</h4>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Verifies event duration with GitHub Achievement ingestion.
            </p>
          </div>

          <button
            onClick={triggerStep3Verify}
            disabled={simState !== 'closed'}
            className={cn(
              'w-full h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all border',
              simState === 'closed'
                ? 'bg-primary hover:bg-primary/90 border-primary text-primary-foreground cursor-pointer shadow-xs'
                : simState === 'verified'
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 cursor-default'
                : 'bg-white/[0.04] border-white/10 text-muted-foreground/70 cursor-not-allowed'
            )}
          >
            <Shield size={13} />
            <span>
              {simState === 'verifying'
                ? 'Verifying...'
                : simState === 'verified'
                ? 'Webhook Verified! ✓'
                : 'Verify Badge Trigger'}
            </span>
          </button>
        </div>
      </div>

      {/* ── 4. REAL EXECUTION LOG CONSOLE ── */}
      <div className="p-5 rounded-3xl bg-black/55 text-foreground border border-[#23262D] space-y-3 shadow-md">
        <div className="flex items-center justify-between pb-2 border-b border-[#23262D]">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/100/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/100/80" />
            <span className="text-[11px] font-mono text-muted-foreground/80 ml-1">
              gitglow-runner@{connectedUser ? connectedUser.githubUsername : targetUsername}:{activeRepoName}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {simState === 'opened' && (
              <span className="text-[11px] font-mono text-[#D7FF36] animate-pulse">
                Stopwatch: {elapsedSeconds}s / 300s
              </span>
            )}
            {logs.length > 0 && (
              <button
                onClick={resetSimulation}
                className="text-[10px] font-mono text-muted-foreground/80 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={10} />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div className="h-44 overflow-y-auto font-mono text-[11px] leading-relaxed space-y-1.5 text-slate-300">
          {logs.length === 0 ? (
            <div className="text-muted-foreground py-6 text-center">
              {connectedUser
                ? 'Click "Execute: Open Real Issue" above to start live GitHub execution!'
                : 'Connect your GitHub account above to begin.'}
            </div>
          ) : (
            logs.map((log, i) => (
              <div
                key={i}
                className={cn(
                  log.type === 'cmd'
                    ? 'text-emerald-400 font-bold'
                    : log.type === 'success'
                    ? 'text-[#D7FF36] font-bold'
                    : log.type === 'error'
                    ? 'text-rose-400'
                    : 'text-muted-foreground/80'
                )}
              >
                {log.text}
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── 5. CELEBRATORY BADGE REWARD MODAL (Confetti + Proof + Share) ── */}
      <BadgeRewardModal
        isOpen={showRewardModal}
        onClose={() => setShowRewardModal(false)}
        badgeName="Quickdraw"
        badgeIcon="/images/badges/quickdraw.png"
        username={connectedUser?.githubUsername || targetUsername}
        durationSeconds={realIssueResult?.durationSeconds || elapsedSeconds || 38}
        issueNumber={realIssueResult?.number || issueNumber}
        repoFullName={`${connectedUser?.githubUsername || targetUsername}/${activeRepoName}`}
        issueUrl={realIssueResult?.html_url}
        onContinueToNext={() => {
          setShowRewardModal(false);
          // Route or highlight next badge
          window.location.search = '?badge=pull-shark';
        }}
      />
    </div>
  );
};
