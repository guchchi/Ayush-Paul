import { useGitGlowStore } from './gitglow-store';
import { fetchGitGlowBotConfig, leaveBotFromRepo } from './bot-config';
import {
  getOrCreateStudentSandbox,
  executeRealCreateIssue,
  executeRealCloseIssue,
  executeRealCreatePullRequest,
  executeRealMergePullRequest,
  executeRealYoloPullRequest,
  executeRealPairExtraordinairePullRequest,
  inviteCollaboratorToRepo,
  createRealGalaxyDiscussion,
  postDiscussionAnswerComment,
  markRealDiscussionAnswer,
} from './gitglow-github-executor';

export interface BadgeMetaSpec {
  id: string;
  timeLabel: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  whatItProves: string;
  steps: [string, string, string];
  usesPracticeRepo: boolean;
  permissionSummary: string;
  permissionDetails: string[];
}

export const BADGE_ENGINE_SPECS: Record<string, BadgeMetaSpec> = {
  quickdraw: {
    id: 'quickdraw',
    timeLabel: '~1 min',
    difficulty: 'Easy',
    whatItProves: 'You closed an issue or pull request within 5 minutes of opening it.',
    steps: [
      'Open an issue in your sandbox repo',
      'Close it quickly',
      'GitHub checks the timing and awards the badge',
    ],
    usesPracticeRepo: true,
    permissionSummary:
      'Creates a repo in your account. Opens and closes one practice issue.',
    permissionDetails: [
      'public_repo / repo: Create or reuse your practice sandbox repo',
      'Issues: Open 1 practice issue and immediately close it',
      'Never touches your existing or main repositories',
    ],
  },
  'pull-shark': {
    id: 'pull-shark',
    timeLabel: '~1 min',
    difficulty: 'Easy',
    whatItProves: 'You opened pull requests that were merged into a repository.',
    steps: [
      'Create a practice repo in your account',
      'Open one pull request and merge it',
      'GitHub verifies it and awards the badge',
    ],
    usesPracticeRepo: true,
    permissionSummary:
      'Creates a repo in your account. Opens and merges one practice pull request.',
    permissionDetails: [
      'public_repo / repo: Create or reuse your practice sandbox repo',
      'Pull requests: Create 1 branch, commit a file, open & merge PR',
      'Never touches your existing or main repositories',
    ],
  },
  yolo: {
    id: 'yolo',
    timeLabel: '~2 min',
    difficulty: 'Easy',
    whatItProves: 'You merged a pull request with a pending review request without waiting for approval.',
    steps: [
      'Create a practice repo in your account and invite the GitGlow agent',
      'Open one pull request with review requested and merge it directly',
      'GitHub verifies it and awards the badge',
    ],
    usesPracticeRepo: true,
    permissionSummary:
      'Creates a repo in your account. Collaboration is done by the GitGlow agent account.',
    permissionDetails: [
      'public_repo / repo: Create or reuse your practice sandbox repo',
      'Collaborators: Invite @gitglow-agent as reviewer, then merge without review',
      'Never touches your existing or main repositories',
    ],
  },
  'pair-extraordinaire': {
    id: 'pair-extraordinaire',
    timeLabel: '~2 min',
    difficulty: 'Easy',
    whatItProves: 'You co-authored a commit in a pull request that was merged.',
    steps: [
      'Create a practice repo in your account and add the GitGlow agent',
      'Open one co-authored pull request and merge it',
      'GitHub verifies it and awards the badge',
    ],
    usesPracticeRepo: true,
    permissionSummary:
      'Creates a repo in your account. Collaboration is done by the GitGlow agent account.',
    permissionDetails: [
      'public_repo / repo: Create or reuse your practice sandbox repo',
      'Commits & PRs: Add Co-authored-by trailer with @gitglow-agent and merge PR',
      'Never touches your existing or main repositories',
    ],
  },
  'galaxy-brain': {
    id: 'galaxy-brain',
    timeLabel: '~2 min',
    difficulty: 'Easy',
    whatItProves: 'Two of your answers in GitHub Discussions were marked as accepted.',
    steps: [
      'Open two Q&A discussions in the GitGlow community hub',
      'Answer two discussion questions. The GitGlow agent marks them accepted once reviewed.',
      'GitHub verifies them and awards the badge',
    ],
    usesPracticeRepo: false,
    permissionSummary:
      'Posts two discussion answers from your account. The GitGlow agent marks them accepted.',
    permissionDetails: [
      'write:discussion / public_repo: Post answers on community Q&A discussions',
      'Agent (@gitglow-agent): Creates Q&A threads and marks your answers accepted',
      'Never touches your personal or main repositories',
    ],
  },
  starstruck: {
    id: 'starstruck',
    timeLabel: 'Varies',
    difficulty: 'Medium',
    whatItProves: 'A single public repository you own reached 16 stars.',
    steps: [
      'Pick one public repository in your account',
      'Upgrade its README and topics to attract 16 unique stargazers',
      'GitHub verifies the star count and awards the badge',
    ],
    usesPracticeRepo: false,
    permissionSummary: 'Read-only scan of your public repositories. No writes are performed.',
    permissionDetails: [
      'Public GitHub API: Reads star counts on your public repositories',
      'No repository writes or token scopes required',
    ],
  },
  'public-sponsor': {
    id: 'public-sponsor',
    timeLabel: '~2 min',
    difficulty: 'Easy',
    whatItProves: 'You publicly sponsored an open-source developer or organization on GitHub.',
    steps: [
      'Choose an open-source maintainer on GitHub Sponsors',
      'Complete a $1+ sponsorship with Public visibility enabled',
      'GitHub verifies it and awards the badge',
    ],
    usesPracticeRepo: false,
    permissionSummary: 'External checkout on GitHub Sponsors. No automated actions in your account.',
    permissionDetails: [
      'External link: Opens official github.com/sponsors page',
      'No GitHub token write actions performed by GitGlow',
    ],
  },
};

function toPlainErrorMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || 'Unknown error');
  const lower = msg.toLowerCase();
  if (lower.includes('403') || lower.includes('rate limit') || lower.includes('secondary rate')) {
    return 'GitHub is busy right now. Please retry in 30 seconds.';
  }
  if (lower.includes('401') || lower.includes('bad credentials')) {
    return 'Your GitHub session expired. Disconnect and sign in again.';
  }
  if (lower.includes('gitglow_bot_token')) {
    return 'The GitGlow agent is temporarily unavailable. Try again shortly or use "Do it manually".';
  }
  return msg;
}

/**
 * Runs a 1-click badge claim job in the background, persisting all progress & logs
 * directly in Zustand so switching badges never cancels or loses the active job.
 */
export async function runBadgeClaimJob(badgeId: string): Promise<void> {
  const store = useGitGlowStore.getState();
  const user = store.connectedUser;

  if (!user?.accessToken || !user.githubUsername) {
    store.startBadgeJob(badgeId, 3);
    store.failBadgeJob(badgeId, 'Please connect your GitHub account first.');
    return;
  }

  const cleanTarget = store.targetUsername.trim().toLowerCase();
  const cleanConnected = user.githubUsername.trim().toLowerCase();
  if (cleanTarget && cleanTarget !== cleanConnected) {
    store.startBadgeJob(badgeId, 3);
    store.failBadgeJob(badgeId, `Log in as @${store.targetUsername} to claim this badge.`);
    return;
  }

  const currentJob = store.badgeJobs[badgeId];
  if (currentJob?.status === 'running') {
    return;
  }

  const owner = user.githubUsername;
  const preferredRepo = store.testRepoName || 'gitglow-practice-sandbox';

  store.startBadgeJob(badgeId, 3);
  const log = (status: 'done' | 'active' | 'failed', text: string) =>
    useGitGlowStore.getState().appendBadgeJobLog(badgeId, status, text);
  const setStep = (idx: number, status: 'pending' | 'active' | 'done' | 'failed') =>
    useGitGlowStore.getState().setBadgeJobStep(badgeId, idx, status);

  try {
    if (badgeId === 'quickdraw') {
      log('active', `Checking practice repository ${owner}/${preferredRepo}...`);
      const sandbox = await getOrCreateStudentSandbox(user.accessToken, preferredRepo);
      const repo = sandbox.name;
      useGitGlowStore.getState().setTestRepoName(repo);
      setStep(0, 'done');
      setStep(1, 'active');
      log('done', `Practice repo ready: ${owner}/${repo}`);

      log('active', 'Opening practice issue...');
      const issue = await executeRealCreateIssue(user.accessToken, owner, repo);
      log('done', `Opened issue #${issue.number}`);

      log('active', 'Closing issue within 5-minute window...');
      await executeRealCloseIssue(user.accessToken, owner, repo, issue.number);
      setStep(1, 'done');
      setStep(2, 'active');
      log('done', `Closed issue #${issue.number} cleanly`);

      useGitGlowStore.getState().markBadgeIndexingQueued(badgeId, {
        prNumber: issue.number,
        prUrl: issue.html_url,
        detail: `Issue #${issue.number} opened and closed in ${owner}/${repo}.`,
      });
      useGitGlowStore.getState().setAllStepsForBadge(badgeId, true);
      setStep(2, 'done');
      log('done', 'Done on your side. Waiting for GitHub to award Quickdraw (hours to days).');
      useGitGlowStore.getState().completeBadgeJob(badgeId, issue.html_url);
      return;
    }

    if (badgeId === 'pull-shark') {
      log('active', `Checking practice repository ${owner}/${preferredRepo}...`);
      const sandbox = await getOrCreateStudentSandbox(user.accessToken, preferredRepo);
      const repo = sandbox.name;
      useGitGlowStore.getState().setTestRepoName(repo);
      setStep(0, 'done');
      setStep(1, 'active');
      log('done', `Practice repo ready: ${owner}/${repo}`);

      log('active', 'Creating branch and opening pull request...');
      const pr = await executeRealCreatePullRequest(user.accessToken, owner, repo, sandbox.default_branch);
      log('done', `Opened PR #${pr.number}`);

      log('active', `Merging PR #${pr.number} into ${sandbox.default_branch}...`);
      await executeRealMergePullRequest(user.accessToken, owner, repo, pr.number);
      setStep(1, 'done');
      setStep(2, 'active');
      log('done', `Merged PR #${pr.number}`);

      useGitGlowStore.getState().markBadgeIndexingQueued(badgeId, {
        prNumber: pr.number,
        prUrl: pr.html_url,
        detail: `PR #${pr.number} merged in ${owner}/${repo}.`,
      });
      useGitGlowStore.getState().setAllStepsForBadge(badgeId, true);
      setStep(2, 'done');
      log('done', 'Done on your side. Waiting for GitHub to award Pull Shark (hours to days).');
      useGitGlowStore.getState().completeBadgeJob(badgeId, pr.html_url);
      return;
    }

    if (badgeId === 'yolo') {
      log('active', `Checking practice repository ${owner}/${preferredRepo}...`);
      const sandbox = await getOrCreateStudentSandbox(user.accessToken, preferredRepo);
      const repo = sandbox.name;
      useGitGlowStore.getState().setTestRepoName(repo);

      log('active', 'Checking companion bot status for review request...');
      const botCfg = await fetchGitGlowBotConfig(true);
      const botHandle = botCfg.botHandle;
      if (botCfg.botAvailable) {
        log('active', `Connecting @${botHandle} as collaborator for review request...`);
        const inv = await inviteCollaboratorToRepo(user.accessToken, owner, repo, botHandle);
        await fetch('/api/gitglow/bot/accept-invite', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ invitationId: inv.invitationId, owner, repo, botHandle }),
        });
      }
      setStep(0, 'done');
      setStep(1, 'active');
      log('done', `Practice repo ready: ${owner}/${repo}`);

      log('active', 'Opening PR with review requested...');
      const pr = await executeRealYoloPullRequest(
        user.accessToken,
        owner,
        repo,
        sandbox.default_branch,
        botCfg.botAvailable ? botHandle : undefined
      );
      log('done', `Opened PR #${pr.number}`);

      log('active', 'Merging PR directly without waiting for review...');
      await executeRealMergePullRequest(user.accessToken, owner, repo, pr.number);
      if (botCfg.botAvailable) {
        await leaveBotFromRepo(owner, repo, botHandle);
      }
      setStep(1, 'done');
      setStep(2, 'active');
      log('done', `Merged PR #${pr.number}`);

      useGitGlowStore.getState().markBadgeIndexingQueued(badgeId, {
        prNumber: pr.number,
        prUrl: pr.html_url,
        detail: `PR #${pr.number} merged in ${owner}/${repo}.`,
      });
      useGitGlowStore.getState().setAllStepsForBadge(badgeId, true);
      setStep(2, 'done');
      log('done', 'Done on your side. Waiting for GitHub to award YOLO (hours to days).');
      useGitGlowStore.getState().completeBadgeJob(badgeId, pr.html_url);
      return;
    }

    if (badgeId === 'pair-extraordinaire') {
      log('active', `Checking practice repository ${owner}/${preferredRepo}...`);
      const sandbox = await getOrCreateStudentSandbox(user.accessToken, preferredRepo);
      const repo = sandbox.name;
      useGitGlowStore.getState().setTestRepoName(repo);
      setStep(0, 'done');
      setStep(1, 'active');
      log('done', `Practice repo ready: ${owner}/${repo}`);

      log('active', 'Fetching active GitGlow partner configuration...');
      const botCfg = await fetchGitGlowBotConfig(true);
      if (!botCfg.botAvailable) {
        throw new Error('Shared companion bot is cooling down. Open Engine → Pair Extraordinaire to pair with a friend or second GitHub account.');
      }

      log('active', 'Creating co-authored branch and pull request...');
      const pr = await executeRealPairExtraordinairePullRequest(
        user.accessToken,
        owner,
        repo,
        botCfg.botHandle,
        botCfg.botEmail,
        sandbox.default_branch
      );
      log('done', `Opened co-authored PR #${pr.number}`);

      log('active', `Merging PR #${pr.number} into ${sandbox.default_branch}...`);
      await executeRealMergePullRequest(user.accessToken, owner, repo, pr.number);
      setStep(1, 'done');
      setStep(2, 'active');
      log('done', `Merged PR #${pr.number}`);

      useGitGlowStore.getState().markBadgeIndexingQueued(badgeId, {
        prNumber: pr.number,
        prUrl: pr.html_url,
        detail: `Co-authored PR #${pr.number} merged in ${owner}/${repo}.`,
      });
      useGitGlowStore.getState().setAllStepsForBadge(badgeId, true);
      setStep(2, 'done');
      log('done', 'Done on your side. Waiting for GitHub to award Pair Extraordinaire (hours to days).');
      useGitGlowStore.getState().completeBadgeJob(badgeId, pr.html_url);
      return;
    }

    if (badgeId === 'galaxy-brain') {
      const botCfg = await fetchGitGlowBotConfig(true);
      if (!botCfg.botAvailable) {
        throw new Error('Shared community bot is cooling down. Open Engine → Galaxy Brain for the guided Community / Friend Q&A steps.');
      }

      log('active', `Opening 2 Q&A discussions in ${botCfg.communityRepoFullName}...`);
      const d1 = await createRealGalaxyDiscussion(owner, 0);
      const d2 = await createRealGalaxyDiscussion(owner, 1);
      setStep(0, 'done');
      setStep(1, 'active');
      log('done', `Created discussions #${d1.discussionNumber} and #${d2.discussionNumber}`);

      log('active', 'Posting verified answers from your account...');
      const c1 = await postDiscussionAnswerComment(user.accessToken, d1.discussionId, d1.suggestedAnswer);
      const c2 = await postDiscussionAnswerComment(user.accessToken, d2.discussionId, d2.suggestedAnswer);
      log('done', 'Posted 2 answers');

      log('active', `Having @${botCfg.botHandle} mark both answers as accepted...`);
      await markRealDiscussionAnswer(c1.commentId);
      await markRealDiscussionAnswer(c2.commentId);
      setStep(1, 'done');
      setStep(2, 'active');
      log('done', 'Both answers marked as Accepted');

      useGitGlowStore.getState().markBadgeIndexingQueued(badgeId, {
        prNumber: d2.discussionNumber,
        prUrl: d2.discussionUrl,
        detail: `2 accepted answers in GitGlow Community Hub.`,
      });
      useGitGlowStore.getState().setAllStepsForBadge(badgeId, true);
      setStep(2, 'done');
      log('done', 'Done on your side. Waiting for GitHub to award Galaxy Brain (hours to days).');
      useGitGlowStore.getState().completeBadgeJob(badgeId, d2.discussionUrl);
      return;
    }

    throw new Error('This badge uses a manual checklist rather than the 1-Click Bot.');
  } catch (err) {
    const plain = toPlainErrorMessage(err);
    log('failed', plain);
    useGitGlowStore.getState().failBadgeJob(badgeId, plain);
  }
}
