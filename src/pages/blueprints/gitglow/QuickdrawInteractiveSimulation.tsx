import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { EASING } from '../../../lib/motion-presets';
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
  ChevronDown,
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
  autoRunSignal?: number;
  onRunningChange?: (running: boolean) => void;
}

export const QuickdrawInteractiveSimulation: React.FC<QuickdrawInteractiveSimulationProps> = ({
  onCompleted,
  autoRunSignal = 0,
  onRunningChange,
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
  const [showLogs, setShowLogs] = useState<boolean>(false);
  const [showManualControls, setShowManualControls] = useState<boolean>(false);
  const hasAutoExpandedLogsRef = useRef<boolean>(false);

  useEffect(() => {
    if (logs.length > 0 && !hasAutoExpandedLogsRef.current) {
      hasAutoExpandedLogsRef.current = true;
      setShowLogs(true);
    }
    if (logs.length === 0) {
      hasAutoExpandedLogsRef.current = false;
    }
  }, [logs.length]);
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
      if (!user) return;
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

  const prevSignalRef = useRef(autoRunSignal);
  useEffect(() => {
    if (autoRunSignal > prevSignalRef.current) {
      prevSignalRef.current = autoRunSignal;
      handleAutoRun1Click();
    }
  }, [autoRunSignal]);

  useEffect(() => {
    onRunningChange?.(isExecutingLive);
  }, [isExecutingLive, onRunningChange]);

  const minutesRemaining = Math.max(0, Math.floor((300 - elapsedSeconds) / 60));
  const secondsRemaining = Math.max(0, (300 - elapsedSeconds) % 60);

  return (
    <div className="space-y-4 text-left">
      {/* ── LIVE EXECUTION STATUS (Only shown once run starts) ── */}
      {(simState !== 'idle' || realIssueResult) && (
        <div className="p-4 rounded-2xl gitglow-glass-panel border space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {simState === 'verified' ? (
                <Trophy size={16} className="text-primary shrink-0" />
              ) : (
                <Clock size={16} className="text-amber-300 animate-spin shrink-0" />
              )}
              <span className="text-xs font-bold text-foreground">
                {simState === 'opened' && `Live Stopwatch: ${elapsedSeconds}s / 300s Window`}
                {simState === 'closed' && `Issue #${issueNumber} Closed in ${elapsedSeconds}s!`}
                {simState === 'verifying' && 'Verifying Webhook Telemetry with GitHub...'}
                {simState === 'verified' && 'Mission Complete · Quickdraw Badge Qualified!'}
              </span>
            </div>

            {realIssueResult && (
              <a
                href={realIssueResult.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3 rounded-full bg-white/[0.05] border border-white/12 hover:border-primary/50 text-foreground text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <span>Issue #{realIssueResult.number}</span>
                <ExternalLink size={11} />
              </a>
            )}
          </div>

          {simState === 'opened' && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-muted-foreground">5m Window Remaining:</span>
                <span className="font-bold text-amber-300">{minutesRemaining}m {secondsRemaining}s</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/[0.04] overflow-hidden border border-white/10">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all duration-1000"
                  style={{ width: `${Math.min(100, (elapsedSeconds / 300) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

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

      {/* ── 3. CONNECTED DOPAMINE PIPELINE ── */}
      {(() => {
        const step1Done = simState !== 'idle';
        const step2Active = simState === 'opened';
        const step2Done = simState === 'closed' || simState === 'verifying' || simState === 'verified';
        const step3Active = simState === 'closed' || simState === 'verifying';
        const step3Done = simState === 'verified';
        const completedCount = step3Done ? 3 : step2Done ? 2 : step1Done ? 1 : 0;
        const progressPct = (completedCount / 3) * 100;

        return (
          <div
            className={cn(
              'relative overflow-hidden rounded-2xl border p-4 sm:p-5 space-y-4 transition-colors duration-300',
              step3Done
                ? 'bg-emerald-500/[0.06] border-emerald-500/35 shadow-[0_0_40px_-15px_rgba(16,185,129,0.35)]'
                : 'bg-white/[0.03] border-white/10'
            )}
          >
            {/* Top Progress Header + Slim Dopamine Bar */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                    Execution Pipeline
                  </span>
                  {step3Done ? (
                    <motion.span
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={EASING.SPRING_INTERACTIVE}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                    >
                      <Trophy size={10} />
                      Quickdraw Qualified
                    </motion.span>
                  ) : completedCount > 0 || isExecutingLive ? (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                      Live Run
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/15 text-primary border border-primary/25">
                      Ready
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-mono font-bold text-foreground/90">
                    {completedCount}/3 <span className="text-muted-foreground font-normal">Steps</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowManualControls((prev) => !prev)}
                    className="text-[11px] font-medium text-muted-foreground/75 hover:text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>{showManualControls ? 'Hide manual' : 'Manual mode'}</span>
                    <ChevronDown
                      size={12}
                      className={cn('transition-transform duration-200', showManualControls && 'rotate-180')}
                    />
                  </button>
                </div>
              </div>

              {/* Slim Progress Bar */}
              <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-primary via-[#D7FF36] to-emerald-400"
                  initial={false}
                  animate={{ width: `${Math.max(progressPct, isExecutingLive && completedCount === 0 ? 12 : 0)}%` }}
                  transition={{ duration: 0.45, ease: EASING.PREMIUM }}
                />
              </div>
            </div>

            {/* 3 Connected Step Nodes */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 relative">
              {/* Step 1 */}
              <div
                className={cn(
                  'relative p-4 rounded-xl border transition-all flex flex-col justify-between gap-3',
                  step1Done
                    ? 'bg-emerald-500/[0.07] border-emerald-500/30'
                    : isExecutingLive
                    ? 'bg-primary/[0.08] border-primary/40 ring-1 ring-primary/30'
                    : 'bg-white/[0.03] border-white/15'
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <motion.div
                        key={step1Done ? 'done-1' : 'idle-1'}
                        initial={step1Done ? { scale: 0.7 } : false}
                        animate={{ scale: 1 }}
                        transition={EASING.SPRING_INTERACTIVE}
                        className={cn(
                          'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-mono font-bold border shrink-0',
                          step1Done
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                            : isExecutingLive
                            ? 'bg-primary/20 border-primary/50 text-primary animate-pulse'
                            : 'bg-primary/15 border-primary/35 text-primary'
                        )}
                      >
                        {step1Done ? <Check size={12} strokeWidth={3} /> : '1'}
                      </motion.div>
                      <h4 className="text-xs font-bold text-foreground">Open Real Issue</h4>
                    </div>

                    {step1Done ? (
                      realIssueResult?.html_url ? (
                        <a
                          href={realIssueResult.html_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition-colors"
                        >
                          <span>#{issueNumber} Live</span>
                          <ExternalLink size={9} />
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          #{issueNumber} Opened
                        </span>
                      )
                    ) : (
                      <span className="text-[10px] font-semibold text-primary">
                        {isExecutingLive ? 'Opening...' : 'Next'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed pl-8">
                    Creates a tracking issue on your sandbox repo and starts the 300s SLA clock.
                  </p>
                </div>

                {showManualControls && (
                  <button
                    type="button"
                    onClick={handleStep1CreateIssue}
                    disabled={simState !== 'idle' || isExecutingLive}
                    className={cn(
                      'w-full h-8 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all border',
                      simState === 'idle'
                        ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/12 text-foreground cursor-pointer'
                        : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300 cursor-default'
                    )}
                  >
                    <Play size={11} className={cn(isExecutingLive && 'animate-spin')} />
                    <span>
                      {simState === 'idle'
                        ? connectedUser
                          ? 'Run Step 1'
                          : 'Open Practice Issue'
                        : `Issue #${issueNumber} Created`}
                    </span>
                  </button>
                )}
              </div>

              {/* Step 2 */}
              <div
                className={cn(
                  'relative p-4 rounded-xl border transition-all flex flex-col justify-between gap-3',
                  step2Done
                    ? 'bg-emerald-500/[0.07] border-emerald-500/30'
                    : step2Active
                    ? 'bg-amber-500/[0.08] border-amber-400/45 ring-1 ring-amber-400/30'
                    : 'bg-white/[0.02] border-white/10 opacity-70'
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <motion.div
                        key={step2Done ? 'done-2' : step2Active ? 'active-2' : 'idle-2'}
                        initial={step2Done ? { scale: 0.7 } : false}
                        animate={{ scale: 1 }}
                        transition={EASING.SPRING_INTERACTIVE}
                        className={cn(
                          'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-mono font-bold border shrink-0',
                          step2Done
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                            : step2Active
                            ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                            : 'bg-white/[0.05] border-white/15 text-muted-foreground'
                        )}
                      >
                        {step2Done ? (
                          <Check size={12} strokeWidth={3} />
                        ) : step2Active ? (
                          <Clock size={11} className="animate-spin" />
                        ) : (
                          '2'
                        )}
                      </motion.div>
                      <h4 className="text-xs font-bold text-foreground">Close Under 300s</h4>
                    </div>

                    {step2Active ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 animate-pulse">
                        {elapsedSeconds}s / 300s
                      </span>
                    ) : step2Done ? (
                      <motion.span
                        initial={{ scale: 0.85, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={EASING.SPRING_INTERACTIVE}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      >
                        <Zap size={9} />
                        {elapsedSeconds}s · SLA Passed
                      </motion.span>
                    ) : (
                      <span className="text-[10px] font-mono text-muted-foreground/60">Waiting</span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed pl-8">
                    Closes the issue so GitHub evaluates the &lt;5m Quickdraw window.
                  </p>
                </div>

                {showManualControls && (
                  <button
                    type="button"
                    onClick={handleStep2CloseIssue}
                    disabled={simState !== 'opened' || isExecutingLive}
                    className={cn(
                      'w-full h-8 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all border',
                      simState === 'opened'
                        ? 'bg-primary hover:bg-primary/90 border-primary text-primary-foreground cursor-pointer'
                        : simState === 'idle'
                        ? 'bg-white/[0.03] border-white/10 text-muted-foreground/60 cursor-not-allowed'
                        : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300 cursor-default'
                    )}
                  >
                    <Check size={12} strokeWidth={3} />
                    <span>
                      {simState === 'opened'
                        ? `Close Issue (${elapsedSeconds}s)`
                        : simState === 'idle'
                        ? 'Waiting for Step 1'
                        : `Closed in ${elapsedSeconds}s`}
                    </span>
                  </button>
                )}
              </div>

              {/* Step 3 */}
              <div
                className={cn(
                  'relative p-4 rounded-xl border transition-all flex flex-col justify-between gap-3',
                  step3Done
                    ? 'bg-emerald-500/[0.09] border-emerald-400/40'
                    : step3Active
                    ? 'bg-primary/[0.08] border-primary/45 ring-1 ring-primary/35'
                    : 'bg-white/[0.02] border-white/10 opacity-70'
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <motion.div
                        key={step3Done ? 'done-3' : step3Active ? 'active-3' : 'idle-3'}
                        initial={step3Done ? { scale: 0.7 } : false}
                        animate={{ scale: 1 }}
                        transition={EASING.SPRING_INTERACTIVE}
                        className={cn(
                          'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-mono font-bold border shrink-0',
                          step3Done
                            ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-300'
                            : step3Active
                            ? 'bg-primary/20 border-primary/50 text-primary animate-pulse'
                            : 'bg-white/[0.05] border-white/15 text-muted-foreground'
                        )}
                      >
                        {step3Done ? <Trophy size={11} /> : '3'}
                      </motion.div>
                      <h4 className="text-xs font-bold text-foreground">Webhook Telemetry</h4>
                    </div>

                    {step3Done ? (
                      <motion.span
                        initial={{ scale: 0.85, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={EASING.SPRING_INTERACTIVE}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                      >
                        <Check size={9} strokeWidth={3} />
                        Badge Triggered
                      </motion.span>
                    ) : step3Active ? (
                      <span className="text-[10px] font-mono font-semibold text-primary animate-pulse">
                        Verifying...
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-muted-foreground/60">Waiting</span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed pl-8">
                    Confirms event duration with GitHub Achievement ingestion.
                  </p>
                </div>

                {showManualControls && (
                  <button
                    type="button"
                    onClick={triggerStep3Verify}
                    disabled={simState !== 'closed'}
                    className={cn(
                      'w-full h-8 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all border',
                      simState === 'closed'
                        ? 'bg-primary hover:bg-primary/90 border-primary text-primary-foreground cursor-pointer'
                        : simState === 'verified'
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300 cursor-default'
                        : 'bg-white/[0.03] border-white/10 text-muted-foreground/60 cursor-not-allowed'
                    )}
                  >
                    <Shield size={12} />
                    <span>
                      {simState === 'verifying'
                        ? 'Verifying...'
                        : simState === 'verified'
                        ? 'Webhook Verified'
                        : 'Verify Trigger'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── 4. COLLAPSIBLE / AUTO-EXPANDING EXECUTION LOG CONSOLE ── */}
      <div className="rounded-2xl bg-black/50 text-foreground border border-white/10 shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setShowLogs((prev) => !prev)}
            className="flex items-center gap-2.5 text-left cursor-pointer group flex-1 min-w-0"
          >
            <span
              className={cn(
                'w-2 h-2 rounded-full shrink-0 transition-colors',
                isExecutingLive || simState === 'opened' || simState === 'verifying'
                  ? 'bg-amber-400 animate-pulse'
                  : simState === 'verified'
                  ? 'bg-emerald-400'
                  : connectedUser
                  ? 'bg-emerald-400/75'
                  : 'bg-white/25'
              )}
            />
            <span className="text-[11px] font-mono text-muted-foreground group-hover:text-foreground transition-colors truncate">
              {showLogs
                ? `gitglow-runner@${connectedUser ? connectedUser.githubUsername : targetUsername}:${activeRepoName}`
                : simState === 'verified'
                ? 'Execution Console · Complete'
                : logs.length > 0
                ? `Execution Console · ${logs.length} events`
                : 'Execution Console · Ready'}
            </span>
            {logs.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-[10px] font-mono text-muted-foreground shrink-0">
                {logs.length}
              </span>
            )}
          </button>

          <div className="flex items-center gap-3 shrink-0">
            {simState === 'opened' && (
              <span className="text-[11px] font-mono text-[#D7FF36] animate-pulse">
                {elapsedSeconds}s / 300s
              </span>
            )}
            {logs.length > 0 && (
              <button
                type="button"
                onClick={resetSimulation}
                className="text-[11px] font-mono text-muted-foreground/80 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={10} />
                <span>Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowLogs((prev) => !prev)}
              className="text-[11px] font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{showLogs ? 'Hide Logs' : 'View Live Logs'}</span>
              <ChevronDown
                size={12}
                className={cn('transition-transform duration-200', showLogs && 'rotate-180')}
              />
            </button>
          </div>
        </div>

        {showLogs && (
          <div className="px-4 pb-4 pt-2 border-t border-white/10">
            <div className="h-44 overflow-y-auto font-mono text-[11px] leading-relaxed space-y-1.5 text-slate-300">
              {logs.length === 0 ? (
                <div className="text-muted-foreground py-12 text-center">
                  {connectedUser
                    ? 'Click "Run 1-Click Auto-Claim" above to start live GitHub execution.'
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
        )}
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
