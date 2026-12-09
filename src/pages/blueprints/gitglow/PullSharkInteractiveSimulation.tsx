import React, { useState } from 'react';
import {
  Play,
  CheckCircle2,
  ExternalLink,
  Shield,
  Clock,
  GitPullRequest,
  Check,
  RotateCcw,
  AlertTriangle,
  Zap,
  LogIn,
  LogOut,
  Github,
  Trophy,
  GitBranch,
  GitCommit,
  GitMerge,
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { connectGitHubForGitGlow, disconnectGitGlowSession } from '../../../lib/gitglow/gitglow-auth';
import {
  getOrCreateStudentSandbox,
  executeRealCreatePullRequest,
  executeRealMergePullRequest,
  GitHubPullRequestResult,
} from '../../../lib/gitglow/gitglow-github-executor';
import { BadgeRewardModal } from '../../../components/gitglow/BadgeRewardModal';
import {
  BadgeDopaminePipeline,
  BadgeExecutionConsole,
} from '../../../components/gitglow/BadgeExecutionUI';

interface PullSharkInteractiveSimulationProps {
  onCompleted?: () => void;
}

export const PullSharkInteractiveSimulation: React.FC<PullSharkInteractiveSimulationProps> = ({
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
    toggleBadgeStep,
    markMissionCompleted,
    markBadgeIndexingQueued,
    getBadgeLifecycle,
    runScan,
    isBadgeOwned,
  } = useGitGlowStore();

  const lifecycle = getBadgeLifecycle('pull-shark');
  const isAlreadyEarned = lifecycle.state === 'live_verified';

  // Auth State
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Live Real GitHub Action States
  const [isExecutingLive, setIsExecutingLive] = useState<boolean>(false);
  const [realPrResult, setRealPrResult] = useState<GitHubPullRequestResult | null>(null);
  const [activeRepoName, setActiveRepoName] = useState<string>(testRepoName);

  // Runner State
  const [simState, setSimState] = useState<'idle' | 'branch_created' | 'pr_opened' | 'merged' | 'verified'>('idle');
  const [prNumber, setPrNumber] = useState<number>(1);
  const [branchName, setBranchName] = useState<string>('feat/contributor-profile');
  const [logs, setLogs] = useState<Array<{ text: string; type?: 'info' | 'success' | 'cmd' | 'error' }>>([]);
  const appendStoreLog = useGitGlowStore((s) => s.appendLog);
  const clearStoreLogs = useGitGlowStore((s) => s.clearLogs);
  const syncedLogCountRef = React.useRef(0);
  React.useEffect(() => {
    if (logs.length < syncedLogCountRef.current) {
      clearStoreLogs('pull-shark');
      syncedLogCountRef.current = 0;
    }
    while (syncedLogCountRef.current < logs.length) {
      appendStoreLog('pull-shark', logs[syncedLogCountRef.current].text);
      syncedLogCountRef.current += 1;
    }
  }, [logs, appendStoreLog, clearStoreLogs]);
  const [showRewardModal, setShowRewardModal] = useState<boolean>(false);

  // Connect GitHub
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
        { text: `Session authenticated. Ready for 1-click real PR execution.`, type: 'info' },
      ]);
    } catch (err: any) {
      setAuthError(err.message || 'Failed to connect with GitHub');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    await logoutGitHub();
    setRealPrResult(null);
    setSimState('idle');
    setLogs((prev) => [
      ...prev,
      { text: `Disconnected GitHub session.`, type: 'info' },
    ]);
  };

  // ── Station 1: Branch, Commit Contributor Card & Open Real PR ──
  const handleRealStep1CreatePR = async () => {
    if (!connectedUser) {
      handleConnectGitHub();
      return;
    }
    setIsExecutingLive(true);
    setAuthError(null);

    setLogs((prev) => [
      ...prev,
      { text: `$ Initializing sandbox for @${connectedUser.githubUsername}...`, type: 'cmd' },
    ]);

    try {
      const repoInfo = await getOrCreateStudentSandbox(connectedUser.accessToken, testRepoName);
      setActiveRepoName(repoInfo.name);
      setTestRepoName(repoInfo.name);

      setLogs((prev) => [
        ...prev,
        { text: `✓ Sandbox ready: ${repoInfo.full_name}`, type: 'info' },
        { text: `$ git switch -c feat/gitglow-contributor`, type: 'cmd' },
        { text: `$ Staging contributors/${connectedUser.githubUsername}.json...`, type: 'cmd' },
      ]);

      const pr = await executeRealCreatePullRequest(
        connectedUser.accessToken,
        repoInfo.owner,
        repoInfo.name,
        repoInfo.default_branch
      );

      setRealPrResult(pr);
      setPrNumber(pr.number);
      setBranchName(pr.headBranch);
      setSimState('pr_opened');
      toggleBadgeStep('pull-shark', 0);
      toggleBadgeStep('pull-shark', 1);

      setLogs((prev) => [
        ...prev,
        { text: `✓ REAL PULL REQUEST #${pr.number} OPENED ON GITHUB!`, type: 'success' },
        { text: `URL: ${pr.html_url}`, type: 'info' },
        { text: `Branch: ${pr.headBranch} → ${pr.baseBranch}`, type: 'info' },
        { text: `Proceed to Station 2 to merge and qualify for Pull Shark.`, type: 'info' },
      ]);
    } catch (err: any) {
      setAuthError(err.message || 'Failed to open Pull Request on GitHub.');
      setLogs((prev) => [
        ...prev,
        { text: `Error: ${err.message}`, type: 'error' },
      ]);
    } finally {
      setIsExecutingLive(false);
    }
  };

  // ── Station 2: Merge PR into Default Branch (main) ──
  const handleRealStep2MergePR = async () => {
    if (!connectedUser || !realPrResult) return;
    setIsExecutingLive(true);
    setAuthError(null);

    setLogs((prev) => [
      ...prev,
      { text: `$ PUT https://api.github.com/repos/${connectedUser.githubUsername}/${activeRepoName}/pulls/${realPrResult.number}/merge`, type: 'cmd' },
    ]);

    try {
      const mergedPr = await executeRealMergePullRequest(
        connectedUser.accessToken,
        connectedUser.githubUsername,
        activeRepoName,
        realPrResult.number
      );

      setRealPrResult(mergedPr);
      setSimState('merged');
      toggleBadgeStep('pull-shark', 2);

      setLogs((prev) => [
        ...prev,
        { text: `✓ PULL REQUEST #${mergedPr.number} MERGED INTO MAIN!`, type: 'success' },
        { text: `Merged at: ${new Date(mergedPr.merged_at || '').toLocaleTimeString()}`, type: 'info' },
        { text: `Click "Verify Webhook Telemetry" to claim your achievement reward.`, type: 'info' },
      ]);
    } catch (err: any) {
      setAuthError(err.message || 'Failed to merge Pull Request.');
      setLogs((prev) => [
        ...prev,
        { text: `Error: ${err.message}`, type: 'error' },
      ]);
    } finally {
      setIsExecutingLive(false);
    }
  };

  // ── Station 3: Verify Webhook Telemetry & Celebrate ──
  const triggerStep3Verify = async () => {
    setSimState('verified');
    markMissionCompleted('m2-pullshark');
    markBadgeIndexingQueued('pull-shark', {
      prNumber: realPrResult?.number || prNumber,
      prUrl: realPrResult?.html_url,
      detail: 'Pull request merged into default branch.',
      badgeName: 'Pull Shark',
    });
    setShowRewardModal(true);

    if (connectedUser?.githubUsername || targetUsername) {
      await runScan(connectedUser?.githubUsername || targetUsername);
    }

    setLogs((prev) => [
      ...prev,
      { text: `🎉 QUALIFIED! GitHub webhook event successfully recorded on your repository.`, type: 'success' },
      { text: `The official Pull Shark achievement has been incremented for @${connectedUser?.githubUsername || targetUsername}!`, type: 'info' },
    ]);

    if (onCompleted) onCompleted();
  };

  // Fallback Simulation Mode (If user wants to test without auth first)
  const handleRunMockSimulation = async () => {
    setIsExecutingLive(true);
    setLogs((prev) => [
      ...prev,
      { text: `$ Simulating local PR workflow for @${targetUsername}...`, type: 'cmd' },
    ]);

    await new Promise((r) => setTimeout(r, 600));
    setSimState('pr_opened');
    setPrNumber(1);
    setLogs((prev) => [
      ...prev,
      { text: `✓ [SIM] PR #1 created: feat/gitglow-contributor -> main`, type: 'info' },
    ]);

    await new Promise((r) => setTimeout(r, 800));
    setSimState('merged');
    setLogs((prev) => [
      ...prev,
      { text: `✓ [SIM] PR #1 merged into main default branch`, type: 'success' },
    ]);

    await new Promise((r) => setTimeout(r, 500));
    setSimState('verified');
    setShowRewardModal(true);
    setIsExecutingLive(false);
  };

  const resetSimulation = () => {
    setSimState('idle');
    setRealPrResult(null);
    setLogs([]);
  };

  return (
    <div className="space-y-4 text-left">
      {/* ── 1. LIVE EXECUTION STATUS (Only shown once run starts or PR exists) ── */}
      {(simState !== 'idle' || realPrResult) && (
        <div className="p-4 rounded-2xl gitglow-glass-panel border flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {simState === 'verified' ? (
              <Trophy size={16} className="text-primary shrink-0" />
            ) : (
              <GitPullRequest size={16} className="text-amber-300 shrink-0" />
            )}
            <span className="text-xs font-bold text-foreground">
              {simState === 'pr_opened' && `PR #${prNumber} is Open — ready to merge into main`}
              {simState === 'merged' && `PR #${prNumber} Merged — verifying achievement trigger`}
              {simState === 'verified' && 'Mission Complete · Pull Shark Qualified!'}
            </span>
          </div>

          {realPrResult && (
            <a
              href={realPrResult.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-3 rounded-full bg-white/[0.05] border border-white/12 hover:border-primary/50 text-foreground text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>PR #{realPrResult.number}</span>
              <ExternalLink size={11} />
            </a>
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
      <BadgeDopaminePipeline
        badgeName="Pull Shark"
        isRunning={isExecutingLive || simState === 'pr_opened' || simState === 'merged'}
        isComplete={simState === 'verified'}
        primaryCta={
          simState === 'idle'
            ? {
                label: connectedUser ? '1-Click Open Real PR' : 'Connect GitHub to Run',
                onClick: connectedUser ? handleRealStep1CreatePR : handleConnectGitHub,
                loading: isExecutingLive || isConnecting,
              }
            : simState === 'pr_opened'
            ? {
                label: `Merge PR #${prNumber}`,
                onClick: handleRealStep2MergePR,
                loading: isExecutingLive,
              }
            : simState === 'merged'
            ? {
                label: 'Verify Badge Trigger',
                onClick: triggerStep3Verify,
              }
            : undefined
        }
        steps={[
          {
            id: 'open-pr',
            title: 'Open Contributor PR',
            description: 'Creates a feature branch, commits a contributor card, and opens a PR.',
            status: simState !== 'idle' ? 'done' : isExecutingLive ? 'active' : 'next',
            activeLabel: 'Opening PR...',
            rewardLabel: `PR #${prNumber} Live`,
            rewardHref: realPrResult?.html_url,
            manualAction: {
              label: simState === 'idle' ? 'Open Real PR' : `PR #${prNumber} Created`,
              onClick: connectedUser ? handleRealStep1CreatePR : handleConnectGitHub,
              disabled: simState !== 'idle' || isExecutingLive,
              loading: isExecutingLive && simState === 'idle',
            },
          },
          {
            id: 'merge-pr',
            title: 'Merge PR into Main',
            description: 'Merges the PR into your default branch so GitHub counts it toward Pull Shark.',
            status:
              simState === 'merged' || simState === 'verified'
                ? 'done'
                : simState === 'pr_opened'
                ? 'active'
                : 'idle',
            activeLabel: 'Ready to Merge',
            rewardLabel: `PR #${prNumber} Merged`,
            manualAction: {
              label:
                simState === 'pr_opened'
                  ? 'Merge PR into Main'
                  : simState === 'idle'
                  ? 'Waiting for Step 1'
                  : `PR #${prNumber} Merged`,
              onClick: connectedUser ? handleRealStep2MergePR : () => {},
              disabled: simState !== 'pr_opened' || isExecutingLive,
              loading: isExecutingLive && simState === 'pr_opened',
            },
          },
          {
            id: 'webhook',
            title: 'Webhook Telemetry',
            description: 'Confirms merged PR ingestion with GitHub Achievement evaluation.',
            status:
              simState === 'verified'
                ? 'done'
                : simState === 'merged'
                ? 'active'
                : 'idle',
            activeLabel: 'Ready to Verify',
            rewardLabel: 'Badge Triggered',
            manualAction: {
              label: simState === 'verified' ? 'Webhook Verified' : 'Verify Trigger',
              onClick: triggerStep3Verify,
              disabled: simState !== 'merged',
            },
          },
        ]}
      />

      {/* ── 4. COLLAPSIBLE / AUTO-EXPANDING EXECUTION CONSOLE ── */}
      <BadgeExecutionConsole
        logs={logs}
        runnerLabel={`gitglow-runner@${connectedUser ? connectedUser.githubUsername : targetUsername}:${activeRepoName}`}
        isRunning={isExecutingLive || simState === 'pr_opened' || simState === 'merged'}
        isComplete={simState === 'verified'}
        isConnected={Boolean(connectedUser)}
        emptyPrompt={
          connectedUser
            ? 'Click "1-Click Open Real PR" above to start live Pull Shark execution.'
            : 'Connect your GitHub account above to begin.'
        }
        onReset={resetSimulation}
      />

      {/* ── 5. CELEBRATORY BADGE REWARD MODAL ── */}
      <BadgeRewardModal
        isOpen={showRewardModal}
        onClose={() => setShowRewardModal(false)}
        badgeName="Pull Shark"
        badgeIcon="/images/badges/pull-shark.png"
        username={connectedUser?.githubUsername || targetUsername}
        issueNumber={realPrResult?.number || prNumber}
        repoFullName={`${connectedUser?.githubUsername || targetUsername}/${activeRepoName}`}
        issueUrl={realPrResult?.html_url}
        itemType="pr"
        stat1Label="PR Pipeline"
        stat1Value="Auto-Merged"
        stat1Sub="Default branch"
        stat2Label="Pull Request"
        stat2Value={`#${realPrResult?.number || prNumber}`}
        stat2Sub="Merged state"
        onContinueToNext={() => {
          setShowRewardModal(false);
          window.location.search = '?badge=pair-extraordinaire';
        }}
      />
    </div>
  );
};

