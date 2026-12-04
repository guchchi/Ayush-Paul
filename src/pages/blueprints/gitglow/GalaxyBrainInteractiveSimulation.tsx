import React, { useState, useEffect } from 'react';
import {
  Brain,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  Sparkles,
  Copy,
  Check,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  Play,
  RotateCcw,
  Zap,
  LogIn,
  LogOut,
  Github,
  Trophy,
  Clock,
  HelpCircle,
  FileCode2,
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { connectGitHubForGitGlow, disconnectGitGlowSession } from '../../../lib/gitglow/gitglow-auth';
import { fetchGitGlowBotConfig, GitGlowBotConfig } from '../../../lib/gitglow/bot-config';
import {
  createRealGalaxyDiscussion,
  postDiscussionAnswerComment,
  markRealDiscussionAnswer,
  GalaxyDiscussionResult,
} from '../../../lib/gitglow/gitglow-github-executor';
import { BadgeRewardModal } from '../../../components/gitglow/BadgeRewardModal';
import {
  BadgeDopaminePipeline,
  BadgeExecutionConsole,
} from '../../../components/gitglow/BadgeExecutionUI';

interface GalaxyBrainInteractiveSimulationProps {
  onCompleted?: () => void;
  onOpenLearnModal?: () => void;
}

export const GalaxyBrainInteractiveSimulation: React.FC<GalaxyBrainInteractiveSimulationProps> = ({
  onCompleted,
  onOpenLearnModal,
}) => {
  const {
    connectedUser,
    setConnectedUser,
    logoutGitHub,
    targetUsername,
    isBadgeOwned,
    completedMissionIds,
    markMissionCompleted,
    markBadgeIndexingQueued,
    getBadgeLifecycle,
    toggleBadgeStep,
    runScan,
    refreshLiveAchievements,
  } = useGitGlowStore();

  const lifecycle = getBadgeLifecycle('galaxy-brain');
  const isAlreadyEarned = lifecycle.state === 'live_verified';
  const isMissionCompleted = completedMissionIds.includes('m6-discussion-mastery') || isAlreadyEarned;

  // Interactive Pipeline State
  const [acceptedCount, setAcceptedCount] = useState<number>(isAlreadyEarned || isMissionCompleted ? 2 : 0);
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [simState, setSimState] = useState<'idle' | 'discussion_created' | 'answer_submitted' | 'answer_accepted' | 'verified'>(
    isAlreadyEarned || isMissionCompleted ? 'verified' : 'idle'
  );
  const [activeDiscussion, setActiveDiscussion] = useState<GalaxyDiscussionResult | null>(null);
  const [userAnswerText, setUserAnswerText] = useState<string>('');
  const [commentResult, setCommentResult] = useState<{ commentId: string; commentUrl: string } | null>(null);
  const [logs, setLogs] = useState<Array<{ text: string; type?: 'info' | 'success' | 'cmd' | 'error' }>>([]);
  const appendStoreLog = useGitGlowStore((s) => s.appendLog);
  const clearStoreLogs = useGitGlowStore((s) => s.clearLogs);
  const syncedLogCountRef = React.useRef(0);
  React.useEffect(() => {
    if (logs.length < syncedLogCountRef.current) {
      clearStoreLogs('galaxy-brain');
      syncedLogCountRef.current = 0;
    }
    while (syncedLogCountRef.current < logs.length) {
      appendStoreLog('galaxy-brain', logs[syncedLogCountRef.current].text);
      syncedLogCountRef.current += 1;
    }
  }, [logs, appendStoreLog, clearStoreLogs]);
  const [isExecutingLive, setIsExecutingLive] = useState<boolean>(false);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showRewardModal, setShowRewardModal] = useState<boolean>(false);
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);
  const [botConfig, setBotConfig] = useState<GitGlowBotConfig | null>(null);
  const [showGuidedFallback, setShowGuidedFallback] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    fetchGitGlowBotConfig().then((cfg) => {
      if (!mounted) return;
      setBotConfig(cfg);
      if (!cfg.botAvailable) {
        setShowGuidedFallback(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const activeBotHandle = botConfig?.botHandle || 'gitglow-agent';
  const communityRepoFullName = botConfig?.communityRepoFullName || 'gitglow-agent/gitglow-community-hub';
  const discussionsUrl = `https://github.com/${communityRepoFullName}/discussions`;

  // Connect GitHub
  const handleConnectGitHub = async () => {
    setIsConnecting(true);
    setAuthError(null);
    try {
      const user = await connectGitHubForGitGlow();
      setConnectedUser(user);
      setLogs((prev) => [
        ...prev,
        { text: `✓ Authenticated as @${user.githubUsername}`, type: 'success' },
        { text: `Ready to submit discussion answers to GitHub Community Hub.`, type: 'info' },
      ]);
    } catch (err: any) {
      setAuthError(err.message || 'Failed to authenticate with GitHub');
    } finally {
      setIsConnecting(false);
    }
  };

  // Station 1: Bot Creates Discussion on Community Hub
  const handleCreateDiscussion = async () => {
    setIsExecutingLive(true);
    setAuthError(null);
    const roundIdx = acceptedCount; // 0 for Round 1, 1 for Round 2

    setLogs((prev) => [
      ...prev,
      { text: `$ POST https://api.github.com/graphql (mutation: createDiscussion)`, type: 'cmd' },
      { text: `[1/3] Bot @${activeBotHandle} opening technical Q&A discussion for Round ${roundIdx + 1}/2...`, type: 'info' },
    ]);

    try {
      const discussion = await createRealGalaxyDiscussion(
        connectedUser?.githubUsername || targetUsername,
        roundIdx
      );

      setActiveDiscussion(discussion);
      setUserAnswerText(discussion.suggestedAnswer);
      setSimState('discussion_created');
      toggleBadgeStep('galaxy-brain', 0);

      setLogs((prev) => [
        ...prev,
        { text: `✓ Discussion #${discussion.discussionNumber} created on GitHub: "${discussion.title}"`, type: 'success' },
        { text: `URL: ${discussion.discussionUrl}`, type: 'info' },
        { text: `Proceed to Station 2: Review and submit your solution.`, type: 'info' },
      ]);
    } catch (err: any) {
      const msg = err?.message || 'Failed to create discussion.';
      if (msg.toLowerCase().includes('cooling down') || msg.toLowerCase().includes('unavailable') || msg.toLowerCase().includes('limit')) {
        setShowGuidedFallback(true);
        setLogs((prev) => [...prev, { text: `ℹ Switched to Guided Community / Friend Q&A mode: ${msg}`, type: 'info' }]);
      } else {
        setAuthError(msg);
        setLogs((prev) => [...prev, { text: `Error: ${msg}`, type: 'error' }]);
      }
    } finally {
      setIsExecutingLive(false);
    }
  };

  // Station 2: Submit Solution Comment to Discussion
  const handleSubmitAnswer = async () => {
    if (!activeDiscussion) return;
    if (!connectedUser) {
      setAuthError('Please connect your GitHub account to post your answer from your profile.');
      return;
    }

    setIsExecutingLive(true);
    setAuthError(null);

    setLogs((prev) => [
      ...prev,
      { text: `$ POST https://api.github.com/graphql (mutation: addDiscussionComment)`, type: 'cmd' },
      { text: `[2/3] Submitting technical solution as @${connectedUser.githubUsername}...`, type: 'info' },
    ]);

    try {
      const comment = await postDiscussionAnswerComment(
        connectedUser.accessToken,
        activeDiscussion.discussionId,
        userAnswerText
      );

      setCommentResult(comment);
      setSimState('answer_submitted');
      toggleBadgeStep('galaxy-brain', 1);

      setLogs((prev) => [
        ...prev,
        { text: `✓ Solution posted successfully on GitHub by @${connectedUser.githubUsername}!`, type: 'success' },
        { text: `Comment URL: ${comment.commentUrl}`, type: 'info' },
        { text: `Proceed to Station 3: Bot will mark your solution as the official Accepted Answer.`, type: 'info' },
      ]);
    } catch (err: any) {
      setAuthError(err.message || 'Failed to post answer.');
      setLogs((prev) => [...prev, { text: `Error: ${err.message}`, type: 'error' }]);
    } finally {
      setIsExecutingLive(false);
    }
  };

  // Station 3: Bot Marks Answer as Accepted
  const handleMarkAccepted = async () => {
    if (!commentResult) return;
    setIsExecutingLive(true);
    setAuthError(null);

    setLogs((prev) => [
      ...prev,
      { text: `$ POST https://api.github.com/graphql (mutation: markDiscussionCommentAsAnswer)`, type: 'cmd' },
      { text: `[3/3] Bot @${activeBotHandle} marking comment ${commentResult.commentId} as official Answer...`, type: 'info' },
    ]);

    try {
      await markRealDiscussionAnswer(commentResult.commentId);
      const newCount = acceptedCount + 1;
      setAcceptedCount(newCount);

      setLogs((prev) => [
        ...prev,
        { text: `✓ OFFICIAL ACCEPTED ANSWER VERIFIED ON GITHUB!`, type: 'success' },
        { text: `Progress: ${newCount}/2 Accepted Answers earned.`, type: 'info' },
      ]);

      if (newCount >= 2) {
        setSimState('verified');
        markMissionCompleted('m6-discussion-mastery');
        markBadgeIndexingQueued('galaxy-brain', {
          prNumber: activeDiscussion?.discussionNumber,
          prUrl: activeDiscussion?.discussionUrl,
          detail: '2/2 Accepted answers verified in GitHub Discussions via GraphQL.',
          badgeName: 'Galaxy Brain',
        });
        toggleBadgeStep('galaxy-brain', 2);
        setShowRewardModal(true);

        if (connectedUser?.githubUsername || targetUsername) {
          await runScan(connectedUser?.githubUsername || targetUsername);
        }

        setLogs((prev) => [
          ...prev,
          { text: `🎉 GALAXY BRAIN QUALIFIED! 2/2 Accepted answers recorded on GitHub Discussions!`, type: 'success' },
          { text: `Your official Galaxy Brain badge is indexed for @${connectedUser?.githubUsername || targetUsername}.`, type: 'info' },
        ]);

        if (onCompleted) onCompleted();
      } else {
        setSimState('answer_accepted');
        setLogs((prev) => [
          ...prev,
          { text: `Great job! Click "Start Solution 2" below to complete your second required answer.`, type: 'info' },
        ]);
      }
    } catch (err: any) {
      setAuthError(err.message || 'Failed to mark answer as accepted.');
      setLogs((prev) => [...prev, { text: `Error: ${err.message}`, type: 'error' }]);
    } finally {
      setIsExecutingLive(false);
    }
  };

  // Start Second Round (To get 2/2)
  const handleStartRound2 = () => {
    setCurrentRound(2);
    setSimState('idle');
    setActiveDiscussion(null);
    setCommentResult(null);
    setUserAnswerText('');
    setLogs((prev) => [
      ...prev,
      { text: `--- ROUND 2 OF 2: INITIATING SECOND ACCEPTED ANSWER ---`, type: 'info' },
    ]);
  };

  // Reset Simulation
  const handleReset = () => {
    setSimState('idle');
    setActiveDiscussion(null);
    setCommentResult(null);
    setLogs([]);
    setAuthError(null);
  };

  const handleCopyAnswer = () => {
    if (!userAnswerText) return;
    navigator.clipboard.writeText(userAnswerText);
    setCopiedSnippet('answer');
    setTimeout(() => setCopiedSnippet(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* ── 1. ACTIVE BADGE BANNER & AUTH HEADER ── */}
      <div className="p-6 rounded-3xl bg-white/[0.04] border border-white/10 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#EDE9FE] border border-[#DDD6FE] p-2 flex items-center justify-center shrink-0">
              <img
                src="/images/badges/galaxy-brain.png"
                alt="Galaxy Brain Badge"
                className="w-full h-full object-contain filter drop-shadow-xs"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-foreground">Galaxy Brain</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-[#EDE9FE] text-[#7C3AED] border border-[#DDD6FE] text-[10px] font-black uppercase tracking-wider">
                  {acceptedCount}/2 Accepted Answers
                </span>
                {acceptedCount >= 2 && (
                  <span className="px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                    QUALIFIED
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Earned when your technical answers in GitHub Discussions are marked as official accepted solutions.
              </p>
            </div>
          </div>

          {/* GitHub Connection Badge */}
          <div className="flex items-center gap-2">
            {connectedUser ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white/[0.03] border border-white/10 text-xs font-mono">
                <img
                  src={connectedUser.avatarUrl || `https://github.com/${connectedUser.githubUsername}.png`}
                  alt={connectedUser.githubUsername}
                  className="w-5 h-5 rounded-full"
                />
                <span className="font-bold text-foreground">@{connectedUser.githubUsername}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                <button
                  onClick={logoutGitHub}
                  title="Disconnect session"
                  className="ml-1 text-muted-foreground hover:text-[#EF4444] cursor-pointer"
                >
                  <LogOut size={12} />
                </button>
              </div>
            ) : (
              <button
                onClick={handleConnectGitHub}
                disabled={isConnecting}
                className="px-4 py-2 rounded-2xl bg-[#101114] hover:bg-[#202228] text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs disabled:opacity-50"
              >
                <Github size={14} />
                <span>{isConnecting ? 'Connecting...' : 'Connect GitHub'}</span>
              </button>
            )}

            <a
              href={discussionsUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-1.5 rounded-xl bg-white/[0.03] border border-white/10 hover:border-[#7C3AED] text-muted-foreground hover:text-foreground text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs"
            >
              <span>Community Hub</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </div>

        {/* Progress Bar (0/2 → 1/2 → 2/2) */}
        <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <Brain size={15} className="text-[#7C3AED]" />
            <span>Galaxy Brain Progress:</span>
            <span className="font-mono text-[#7C3AED]">{acceptedCount} of 2 Accepted Solutions</span>
          </div>

          <div className="flex-1 max-w-xs h-2 rounded-full bg-white/[0.03] border border-white/10 overflow-hidden">
            <div
              className="h-full bg-[#7C3AED] transition-all duration-500 rounded-full"
              style={{ width: `${Math.min(100, (acceptedCount / 2) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {showGuidedFallback && (
        <div className="p-4 rounded-2xl bg-[#7C3AED]/10 border border-[#7C3AED]/30 text-xs text-[#eef2f7] space-y-2">
          <div className="font-bold text-[#c4b5fd]">
            Guided Friend / Community Q&amp;A Mode (Bot Cooling Down)
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            The shared companion bot is currently resting to stay within GitHub rate limits. You can still earn Galaxy Brain in 2 minutes with a friend or second GitHub account:
          </p>
          <ol className="list-decimal list-inside space-y-1 text-[11px] text-[#eef2f7]/90">
            <li>Ask a friend (or use a second GitHub account) to enable <strong>Discussions</strong> on a public repo (Settings → Features → Discussions).</li>
            <li>Have them post 2 Q&amp;A questions, and post a helpful answer from your account on both.</li>
            <li>Have them click <strong>Mark as answer</strong> on your 2 replies — GitHub awards Galaxy Brain automatically.</li>
          </ol>
        </div>
      )}

      {authError && (
        <div className="p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#DC2626] font-medium flex items-center gap-2">
          <span className="font-bold">Notice:</span> {authError}
        </div>
      )}

      {/* ── 2. THREE-STATION AUTOMATED PIPELINE ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Station 1: Q&A Discussion Generation */}
        <div
          className={cn(
            'p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4',
            ['discussion_created', 'answer_submitted', 'answer_accepted', 'verified'].includes(simState)
              ? 'bg-[#F5F3FF] border-[#7C3AED]'
              : 'bg-white/[0.04] border-white/10'
          )}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="w-6 h-6 rounded-full bg-black/55 text-foreground flex items-center justify-center text-[11px] font-mono font-bold">
                1
              </span>
              {['discussion_created', 'answer_submitted', 'answer_accepted', 'verified'].includes(simState) && (
                <CheckCircle2 size={18} className="text-[#7C3AED]" />
              )}
            </div>
            <h4 className="text-xs font-bold text-foreground">Station 1: Bot Creates Q&amp;A</h4>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Bot @{activeBotHandle} posts a technical question on the Community Hub under the Q&amp;A category.
            </p>
          </div>

          <div className="pt-2 border-t border-white/10">
            {activeDiscussion ? (
              <a
                href={activeDiscussion.discussionUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[10px] font-mono text-[#7C3AED] hover:underline flex items-center gap-1 font-bold truncate"
              >
                Discussion #{activeDiscussion.discussionNumber} on GitHub <ExternalLink size={10} />
              </a>
            ) : (
              <span className="text-[10px] font-mono text-muted-foreground">
                Target: gitglow-community-hub
              </span>
            )}
          </div>
        </div>

        {/* Station 2: Submit Solution */}
        <div
          className={cn(
            'p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4',
            ['answer_submitted', 'answer_accepted', 'verified'].includes(simState)
              ? 'bg-[#F5F3FF] border-[#7C3AED]'
              : 'bg-white/[0.04] border-white/10'
          )}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="w-6 h-6 rounded-full bg-black/55 text-foreground flex items-center justify-center text-[11px] font-mono font-bold">
                2
              </span>
              {['answer_submitted', 'answer_accepted', 'verified'].includes(simState) && (
                <CheckCircle2 size={18} className="text-[#7C3AED]" />
              )}
            </div>
            <h4 className="text-xs font-bold text-foreground">Station 2: Post Verified Solution</h4>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Submit your technical answer to the discussion. Authenticated via your personal GitHub account.
            </p>
          </div>

          <div className="pt-2 border-t border-white/10">
            {commentResult ? (
              <a
                href={commentResult.commentUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[10px] font-mono text-[#7C3AED] hover:underline flex items-center gap-1 font-bold"
              >
                Answer Comment on GitHub <ExternalLink size={10} />
              </a>
            ) : (
              <span className="text-[10px] font-mono text-muted-foreground">
                Author: @{connectedUser?.githubUsername || 'connected-user'}
              </span>
            )}
          </div>
        </div>

        {/* Station 3: Bot Accepts Answer */}
        <div
          className={cn(
            'p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4',
            ['answer_accepted', 'verified'].includes(simState)
              ? 'bg-primary/[0.08] border-primary/60'
              : 'bg-white/[0.04] border-white/10'
          )}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="w-6 h-6 rounded-full bg-black/55 text-foreground flex items-center justify-center text-[11px] font-mono font-bold">
                3
              </span>
              {['answer_accepted', 'verified'].includes(simState) && (
                <CheckCircle2 size={18} className="text-primary" />
              )}
            </div>
            <h4 className="text-xs font-bold text-foreground">Station 3: Mark as Answer</h4>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Bot maintainer marks your comment as the official Accepted Solution via GitHub GraphQL.
            </p>
          </div>

          <div className="pt-2 border-t border-white/10">
            <span className="text-[10px] font-mono text-muted-foreground block">
              Result: {acceptedCount}/2 Accepted Answers
            </span>
          </div>
        </div>
      </div>

      {/* ── 3. INTERACTIVE WORKSPACE & SOLUTION EDITOR ── */}
      {simState === 'discussion_created' && activeDiscussion && (
        <div className="p-6 rounded-3xl bg-white/[0.04] border border-white/10 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
            <div>
              <span className="text-[10px] font-mono text-[#7C3AED] uppercase font-bold">
                Active GitHub Discussion #{activeDiscussion.discussionNumber}
              </span>
              <h4 className="text-sm font-bold text-foreground mt-0.5">{activeDiscussion.title}</h4>
            </div>

            <a
              href={activeDiscussion.discussionUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-bold text-[#7C3AED] hover:underline flex items-center gap-1 shrink-0"
            >
              <span>View on GitHub</span>
              <ExternalLink size={12} />
            </a>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <FileCode2 size={13} className="text-primary" />
                <span>Verified Solution (Ready to submit to GitHub)</span>
              </label>
              <button
                onClick={handleCopyAnswer}
                className="text-[11px] font-mono text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer"
              >
                {copiedSnippet === 'answer' ? <Check size={12} className="text-primary" /> : <Copy size={12} />}
                <span>{copiedSnippet === 'answer' ? 'Copied' : 'Copy Snippet'}</span>
              </button>
            </div>

            <textarea
              rows={6}
              value={userAnswerText}
              onChange={(e) => setUserAnswerText(e.target.value)}
              className="w-full p-3 rounded-2xl bg-white/[0.03] border border-white/10 text-xs font-mono text-foreground focus:outline-hidden focus:border-[#7C3AED]"
            />
          </div>
        </div>
      )}

      {/* ── 4. CONNECTED DOPAMINE PIPELINE ── */}
      <BadgeDopaminePipeline
        badgeName="Galaxy Brain"
        isRunning={isExecutingLive || simState !== 'idle'}
        isComplete={simState === 'verified'}
        headerMeta={
          <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-[10px] font-mono font-bold text-violet-300">
            {acceptedCount}/2 Accepted
          </span>
        }
        primaryCta={
          simState === 'idle'
            ? {
                label: isExecutingLive
                  ? 'Creating Discussion...'
                  : `1-Click Create Q&A (${acceptedCount + 1}/2)`,
                onClick: handleCreateDiscussion,
                loading: isExecutingLive,
              }
            : simState === 'discussion_created'
            ? {
                label: isExecutingLive ? 'Submitting...' : 'Submit Verified Solution',
                onClick: handleSubmitAnswer,
                loading: isExecutingLive,
              }
            : simState === 'answer_submitted'
            ? {
                label: isExecutingLive ? 'Marking Answer...' : '1-Click Bot Accepts Answer',
                onClick: handleMarkAccepted,
                loading: isExecutingLive,
              }
            : simState === 'answer_accepted' && acceptedCount < 2
            ? {
                label: 'Start Solution 2 (Qualify)',
                onClick: handleStartRound2,
              }
            : {
                label: 'Claim & View Certificate',
                onClick: () => setShowRewardModal(true),
              }
        }
        steps={[
          {
            id: 'open-qa',
            title: 'Open Q&A Discussion',
            description: 'Bot opens a real technical question on the community hub.',
            status:
              simState !== 'idle'
                ? 'done'
                : isExecutingLive
                ? 'active'
                : 'next',
            activeLabel: 'Creating...',
            rewardLabel: activeDiscussion
              ? `#${activeDiscussion.discussionNumber} Live`
              : 'Opened',
            rewardHref: activeDiscussion?.discussionUrl,
          },
          {
            id: 'submit-answer',
            title: 'Submit Solution',
            description: 'Posts your verified technical solution to the discussion.',
            status:
              simState === 'answer_submitted' ||
              simState === 'answer_accepted' ||
              simState === 'verified'
                ? 'done'
                : simState === 'discussion_created'
                ? 'active'
                : 'idle',
            activeLabel: 'Ready to Post',
            rewardLabel: 'Posted',
          },
          {
            id: 'accept-answer',
            title: 'Accepted Answer',
            description: 'Bot marks your answer as Accepted (2 rounds unlock Galaxy Brain).',
            status:
              simState === 'verified'
                ? 'done'
                : simState === 'answer_submitted' || simState === 'answer_accepted'
                ? 'active'
                : 'idle',
            activeLabel:
              simState === 'answer_accepted' ? '1/2 Accepted' : 'Ready to Accept',
            rewardLabel: '2/2 Accepted',
          },
        ]}
      />

      {/* ── 5. CLEAN REASSURING DELIVERY NOTICE (When Verified) ── */}
      {simState === 'verified' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-violet-500/10 border border-violet-500/25 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="size-10 rounded-2xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
              <CheckCircle2 size={20} />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm font-extrabold text-foreground">All Done! 2/2 Solutions Accepted</h4>
                <span className="px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-200 border border-violet-500/30 text-[10px] font-mono font-bold uppercase">
                  Galaxy Brain Qualified
                </span>
              </div>
              <p className="text-xs text-foreground/85 leading-relaxed max-w-xl">
                Aapke dono technical answers GitHub Discussions me officially <strong>Accepted Answers</strong> mark ho chuke hain! GitHub ka background worker verify karke <strong>24 se 72 hours ke andar</strong> Galaxy Brain badge aapke profile par araam se display kar dega.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            <a
              href={discussionsUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-foreground font-bold text-xs flex items-center gap-1.5 transition-all shadow-2xs border border-white/10"
            >
              <span>View Discussions on GitHub</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      )}

      {/* ── 6. COLLAPSIBLE / AUTO-EXPANDING EXECUTION CONSOLE ── */}
      <BadgeExecutionConsole
        logs={logs}
        runnerLabel="gitglow-galaxy-terminal · graphql-discussions"
        isRunning={isExecutingLive}
        isComplete={simState === 'verified'}
        isConnected={Boolean(connectedUser)}
        emptyPrompt='Click "1-Click Create Q&A (1/2)" above to begin Round 1.'
        onReset={handleReset}
      />

      {/* ── 7. REWARD CELEBRATION MODAL ── */}
      <BadgeRewardModal
        isOpen={showRewardModal}
        onClose={() => setShowRewardModal(false)}
        badgeName="Galaxy Brain"
        badgeIcon="/images/badges/galaxy-brain.png"
        username={connectedUser?.githubUsername || targetUsername}
        durationSeconds={45}
        issueNumber={activeDiscussion?.discussionNumber || 1}
        itemType="discussion"
        repoFullName={communityRepoFullName}
        issueUrl={activeDiscussion?.discussionUrl}
        stat1Label="Accepted Solutions"
        stat1Value="2 Answers"
        stat1Sub="100% Qualified"
        stat2Label="Category"
        stat2Value="Community Q&A"
        stat2Sub="GraphQL Verified"
        isAsyncIndexerBadge={true}
        slaTime="24–72 Hours"
        onContinueToNext={() => {
          setShowRewardModal(false);
          if (onCompleted) onCompleted();
        }}
      />
    </div>
  );
};
