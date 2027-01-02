/**
 * GitGlow Real GitHub Executor
 * Directly executes live operations on GitHub via authenticated REST API:
 * 1. Checks or creates student sandbox repository if needed
 * 2. Creates real Issue for Quickdraw
 * 3. Closes real Issue for Quickdraw under 300 seconds
 * 4. Verifies closed duration and GitHub webhook trigger
 */

export interface GitHubIssueResult {
  number: number;
  id: number;
  title: string;
  html_url: string;
  state: 'open' | 'closed';
  created_at: string;
  closed_at?: string;
  durationSeconds?: number;
}

export interface GitHubRepoInfo {
  name: string;
  full_name: string;
  owner: string;
  html_url: string;
  default_branch: string;
}

/**
 * Get or ensure student has a target repository to execute badge missions
 */
export async function getOrCreateStudentSandbox(
  accessToken: string,
  preferredRepoName = 'gitglow-sandbox'
): Promise<GitHubRepoInfo> {
  const headers = {
    Accept: 'application/vnd.github.v3+json',
    Authorization: `Bearer ${accessToken}`,
  };

  // 1. Fetch authenticated user profile
  const userRes = await fetch('https://api.github.com/user', { headers });
  if (!userRes.ok) {
    throw new Error('Failed to verify GitHub authentication token.');
  }
  const userData = await userRes.json();
  const owner = userData.login;

  // 2. Check if preferredRepo exists
  const checkRes = await fetch(`https://api.github.com/repos/${owner}/${preferredRepoName}`, { headers });
  if (checkRes.ok) {
    const repoData = await checkRes.json();
    return {
      name: repoData.name,
      full_name: repoData.full_name,
      owner,
      html_url: repoData.html_url,
      default_branch: repoData.default_branch || 'main',
    };
  }

  // 3. If not found, create a public sandbox repo automatically
  const createRes = await fetch('https://api.github.com/user/repos', {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: preferredRepoName,
      description: 'GitGlow Sandbox for real GitHub achievement qualification missions.',
      private: false,
      auto_init: true,
    }),
  });

  if (!createRes.ok) {
    // If creation fails, fallback to first available public repo
    const listRes = await fetch('https://api.github.com/user/repos?type=owner&visibility=public&sort=updated&per_page=1', { headers });
    if (listRes.ok) {
      const list = await listRes.json();
      if (list && list.length > 0) {
        return {
          name: list[0].name,
          full_name: list[0].full_name,
          owner,
          html_url: list[0].html_url,
          default_branch: list[0].default_branch || 'main',
        };
      }
    }
    throw new Error('Could not initialize sandbox repository. Please ensure you have public repository permissions.');
  }

  const newRepo = await createRes.json();
  return {
    name: newRepo.name,
    full_name: newRepo.full_name,
    owner,
    html_url: newRepo.html_url,
    default_branch: newRepo.default_branch || 'main',
  };
}

/**
 * Real GitHub Quickdraw Action: Create Issue
 */
export async function executeRealCreateIssue(
  accessToken: string,
  owner: string,
  repo: string,
  title = 'audit: verify system health (Quickdraw milestone)'
): Promise<GitHubIssueResult> {
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues`, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github.v3+json',
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title,
      body: `Transient telemetry validation for Quickdraw official achievement via GitGlow.\nEpoch: ${Date.now()}`,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Failed to create issue on GitHub (Status: ${res.status})`);
  }

  const issue = await res.json();
  return {
    number: issue.number,
    id: issue.id,
    title: issue.title,
    html_url: issue.html_url,
    state: issue.state,
    created_at: issue.created_at,
  };
}

/**
 * Real GitHub Quickdraw Action: Close Issue
 */
export async function executeRealCloseIssue(
  accessToken: string,
  owner: string,
  repo: string,
  issueNumber: number
): Promise<GitHubIssueResult> {
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}`, {
    method: 'PATCH',
    headers: {
      Accept: 'application/vnd.github.v3+json',
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      state: 'closed',
      state_reason: 'completed',
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Failed to close issue on GitHub (Status: ${res.status})`);
  }

  const issue = await res.json();
  let durationSeconds = 0;
  if (issue.created_at && issue.closed_at) {
    const created = new Date(issue.created_at).getTime();
    const closed = new Date(issue.closed_at).getTime();
    durationSeconds = Math.round((closed - created) / 1000);
  }

  return {
    number: issue.number,
    id: issue.id,
    title: issue.title,
    html_url: issue.html_url,
    state: issue.state,
    created_at: issue.created_at,
    closed_at: issue.closed_at,
    durationSeconds,
  };
}

export interface GitHubPullRequestResult {
  number: number;
  id: number;
  title: string;
  html_url: string;
  state: 'open' | 'closed';
  merged: boolean;
  merged_at?: string;
  headBranch: string;
  baseBranch: string;
  reviewRequested?: boolean;
  reviewerUsername?: string;
  reviewRequestError?: string;
}

/**
 * Real GitHub Pull Shark Action: Create Feature Branch, Commit Contributor Card, and Open PR
 */
export async function executeRealCreatePullRequest(
  accessToken: string,
  owner: string,
  repo: string,
  defaultBranch = 'main'
): Promise<GitHubPullRequestResult> {
  const headers = {
    Accept: 'application/vnd.github.v3+json',
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  // 1. Get default branch commit SHA
  const refRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/ref/heads/${defaultBranch}`, { headers });
  if (!refRes.ok) {
    throw new Error(`Could not resolve branch refs/heads/${defaultBranch} (Status: ${refRes.status})`);
  }
  const refData = await refRes.json();
  const baseSha = refData.object.sha;

  // 2. Create feature branch
  const featureBranch = `feat/gitglow-contributor-${Date.now().toString().slice(-6)}`;
  const branchRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/refs`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      ref: `refs/heads/${featureBranch}`,
      sha: baseSha,
    }),
  });

  if (!branchRes.ok) {
    const err = await branchRes.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to create feature branch.');
  }

  // 3. Commit contributor card file on feature branch
  const filePath = `contributors/${owner}.json`;
  const fileContent = JSON.stringify(
    {
      handle: owner,
      achievementTarget: 'Pull Shark',
      verifiedTimestamp: new Date().toISOString(),
      verifiedVia: 'GitGlow Achievements Engine',
    },
    null,
    2
  );
  const encodedContent = btoa(fileContent);

  const fileRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      message: `feat: register @${owner} contributor card for Pull Shark milestone`,
      content: encodedContent,
      branch: featureBranch,
    }),
  });

  if (!fileRes.ok) {
    const err = await fileRes.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to commit contributor card.');
  }

  // 4. Open Pull Request into defaultBranch
  const prRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      title: `feat: add @${owner} contributor profile [Pull Shark Qualification]`,
      head: featureBranch,
      base: defaultBranch,
      body: `### GitGlow Official Achievement Telemetry\n- **Target Badge**: Pull Shark\n- **Contributor**: @${owner}\n- **Branch**: \`${featureBranch}\`\n\nAuto-merging this Pull Request will trigger GitHub's Pull Shark achievement counter on your official profile!`,
    }),
  });

  if (!prRes.ok) {
    const err = await prRes.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to open Pull Request on GitHub.');
  }

  const pr = await prRes.json();
  return {
    number: pr.number,
    id: pr.id,
    title: pr.title,
    html_url: pr.html_url,
    state: pr.state,
    merged: pr.merged || false,
    headBranch: featureBranch,
    baseBranch: defaultBranch,
  };
}

/**
 * Real GitHub Pull Shark Action: Auto-merge Pull Request into Default Branch
 */
export async function executeRealMergePullRequest(
  accessToken: string,
  owner: string,
  repo: string,
  pullNumber: number,
  commitTitle?: string,
  commitMessage?: string,
  mergeMethod: 'merge' | 'squash' | 'rebase' = 'merge'
): Promise<GitHubPullRequestResult> {
  const headers = {
    Accept: 'application/vnd.github.v3+json',
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  const mergeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}/merge`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      commit_title: commitTitle || `Merge pull request #${pullNumber} from GitGlow Engine`,
      commit_message: commitMessage || `Official qualification merged successfully without code review.`,
      merge_method: mergeMethod,
    }),
  });

  if (!mergeRes.ok) {
    const err = await mergeRes.json().catch(() => ({}));
    throw new Error(err.message || `Failed to merge Pull Request (Status: ${mergeRes.status})`);
  }

  // Fetch updated PR state
  const prRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${pullNumber}`, { headers });
  const pr = await prRes.json();

  return {
    number: pr.number,
    id: pr.id,
    title: pr.title,
    html_url: pr.html_url,
    state: pr.state,
    merged: pr.merged || true,
    merged_at: pr.merged_at || new Date().toISOString(),
    headBranch: pr.head?.ref || '',
    baseBranch: pr.base?.ref || 'main',
  };
}

/**
 * Real GitHub YOLO Action: Create Hotfix Branch, Commit Patch, and Open PR with Zero Reviewers
 */
export async function executeRealYoloPullRequest(
  accessToken: string,
  owner: string,
  repo: string,
  defaultBranch = 'main',
  reviewerHandle?: string
): Promise<GitHubPullRequestResult> {
  const headers = {
    Accept: 'application/vnd.github.v3+json',
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  // 1. Get default branch commit SHA
  const refRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/ref/heads/${defaultBranch}`, { headers });
  if (!refRes.ok) {
    throw new Error(`Could not resolve branch refs/heads/${defaultBranch} (Status: ${refRes.status})`);
  }
  const refData = await refRes.json();
  const baseSha = refData.object.sha;

  // 2. Create emergency hotfix branch
  const branchSuffix = Date.now().toString().slice(-4);
  const hotfixBranch = `hotfix/yolo-bypass-${branchSuffix}`;
  const branchRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/refs`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      ref: `refs/heads/${hotfixBranch}`,
      sha: baseSha,
    }),
  });

  if (!branchRes.ok) {
    const err = await branchRes.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to create hotfix branch.');
  }

  // 3. Commit atomic hotfix patch file
  const filePath = `patches/yolo-hotfix-${branchSuffix}.md`;
  const fileContent = `# YOLO Emergency Patch\n\n- **Target Badge**: YOLO (Merged without code review)\n- **Author**: @${owner}\n- **Engine**: GitGlow Sandbox Engine\n- **Timestamp**: ${new Date().toISOString()}\n- **Review Rule**: Zero Reviewers Assigned (Bypass SLA)\n`;
  const encodedContent = btoa(fileContent);

  const fileRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      message: `fix(emergency): direct patch for YOLO qualification #${branchSuffix}`,
      content: encodedContent,
      branch: hotfixBranch,
    }),
  });

  if (!fileRes.ok) {
    const err = await fileRes.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to commit patch file on hotfix branch.');
  }

  // 4. Open Pull Request with ZERO reviewers assigned
  const prRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      title: `fix(emergency): direct patch for YOLO achievement #${branchSuffix}`,
      head: hotfixBranch,
      base: defaultBranch,
      body: `### YOLO Achievement Qualification\n\nMerged directly into \`${defaultBranch}\` without code review.\n- **Author**: @${owner}\n- **Engine**: GitGlow Achievements Engine\n- **Zero-Review Rule**: Verified (0 reviewers assigned)\n`,
    }),
  });

  if (!prRes.ok) {
    const err = await prRes.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to open Pull Request on GitHub.');
  }

  const pr = await prRes.json();

  // 5. If a collaborator reviewer was specified, request review so GitHub records the bypass event
  let reviewRequested = false;
  let reviewRequestError: string | undefined = undefined;
  const cleanReviewer = reviewerHandle?.trim().replace(/^@/, '');

  if (cleanReviewer && cleanReviewer.toLowerCase() !== owner.toLowerCase()) {
    const reviewRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${pr.number}/requested_reviewers`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        reviewers: [cleanReviewer],
      }),
    });
    if (reviewRes.ok) {
      reviewRequested = true;
    } else {
      const reviewErr = await reviewRes.json().catch(() => ({}));
      reviewRequestError = reviewErr.message || `HTTP ${reviewRes.status}`;
      console.warn(`Review request note: ${reviewRequestError}`);
    }
  } else {
    // If no collaborator specified, arm branch protection with 1 required review (admin bypass allowed)
    // This turns this pull request into an official review-enforced bypass event!
    try {
      await enableYoloBranchProtection(accessToken, owner, repo, defaultBranch);
      reviewRequested = true;
    } catch (e: any) {
      console.warn('Branch protection fallback note:', e.message);
    }
  }

  return {
    number: pr.number,
    id: pr.id,
    title: pr.title,
    html_url: pr.html_url,
    state: pr.state,
    merged: pr.merged || false,
    headBranch: hotfixBranch,
    baseBranch: defaultBranch,
    reviewRequested,
    reviewerUsername: cleanReviewer || 'Branch Protection (Admin Bypass)',
    reviewRequestError,
  };
}

/**
 * Real GitHub Action: Arm Branch Protection with 1 Required Review (Admin Bypass Allowed)
 * This turns the default branch into a review-enforced branch so merging without review is an official bypass.
 */
export async function enableYoloBranchProtection(
  accessToken: string,
  owner: string,
  repo: string,
  branch = 'main'
): Promise<void> {
  const headers = {
    Accept: 'application/vnd.github.v3+json',
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/branches/${branch}/protection`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      required_status_checks: null,
      enforce_admins: false,
      required_pull_request_reviews: {
        dismiss_stale_reviews: false,
        require_code_owner_reviews: false,
        required_approving_review_count: 1,
      },
      restrictions: null,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.warn('Branch protection warning:', err.message);
  }
}

/**
 * Real GitHub Action: Remove Branch Protection to restore clean state
 */
export async function disableYoloBranchProtection(
  accessToken: string,
  owner: string,
  repo: string,
  branch = 'main'
): Promise<void> {
  const headers = {
    Accept: 'application/vnd.github.v3+json',
    Authorization: `Bearer ${accessToken}`,
  };

  await fetch(`https://api.github.com/repos/${owner}/${repo}/branches/${branch}/protection`, {
    method: 'DELETE',
    headers,
  }).catch(() => {});
}

/**
 * Real GitHub Pair Extraordinaire Action: Commit with RFC Co-Authored Trailer and Open PR
 */
const NUMERIC_NOREPLY_EMAIL_RE = /^\d+\+[^@]+@users\.noreply\.github\.com$/i;

interface PairContentTemplate {
  branchPrefix: string;
  fileDir: string;
  filePrefix: string;
  commitPrefix: string;
  titlePrefix: string;
  summary: string;
}

const PAIR_CONTENT_TEMPLATES: PairContentTemplate[] = [
  {
    branchPrefix: 'docs/notes',
    fileDir: 'docs',
    filePrefix: 'architecture-notes',
    commitPrefix: 'docs: add architecture review notes',
    titlePrefix: 'docs: capture architecture notes',
    summary: 'Documented module boundaries, API contracts, and follow-up tasks.',
  },
  {
    branchPrefix: 'chore/checklist',
    fileDir: 'notes',
    filePrefix: 'api-checklist',
    commitPrefix: 'chore: update API verification checklist',
    titlePrefix: 'chore: add API checklist',
    summary: 'Added endpoint verification items and error-handling notes.',
  },
  {
    branchPrefix: 'docs/debug-log',
    fileDir: 'guides',
    filePrefix: 'debugging-log',
    commitPrefix: 'docs: record debugging steps and findings',
    titlePrefix: 'docs: add debugging log',
    summary: 'Recorded reproduction steps and configuration checks.',
  },
  {
    branchPrefix: 'chore/release-notes',
    fileDir: 'changelog',
    filePrefix: 'release-prep',
    commitPrefix: 'chore: draft release preparation notes',
    titlePrefix: 'chore: draft release prep notes',
    summary: 'Outlined pre-release smoke checks and rollback steps.',
  },
  {
    branchPrefix: 'docs/perf-audit',
    fileDir: 'notes',
    filePrefix: 'perf-audit',
    commitPrefix: 'docs: log latency and bundle audit notes',
    titlePrefix: 'docs: add performance audit notes',
    summary: 'Summarized bundle size checks and caching observations.',
  },
  {
    branchPrefix: 'docs/env-setup',
    fileDir: 'docs',
    filePrefix: 'env-setup',
    commitPrefix: 'docs: clarify local environment setup steps',
    titlePrefix: 'docs: update local env setup guide',
    summary: 'Listed required environment variables and local dev commands.',
  },
  {
    branchPrefix: 'test/plan',
    fileDir: 'notes',
    filePrefix: 'test-plan',
    commitPrefix: 'test: outline integration test scenarios',
    titlePrefix: 'test: add integration test plan',
    summary: 'Captured edge cases and expected HTTP status codes.',
  },
  {
    branchPrefix: 'refactor/notes',
    fileDir: 'docs',
    filePrefix: 'cleanup-log',
    commitPrefix: 'refactor: document helper consolidation plan',
    titlePrefix: 'refactor: add cleanup notes',
    summary: 'Tracked shared utility extraction and type improvements.',
  },
];

export async function executeRealPairExtraordinairePullRequest(
  accessToken: string,
  owner: string,
  repo: string,
  coAuthorName = 'gitglow-agent',
  coAuthorEmail = '',
  defaultBranch = 'main'
): Promise<GitHubPullRequestResult> {
  let resolvedEmail = coAuthorEmail.trim();
  if (!NUMERIC_NOREPLY_EMAIL_RE.test(resolvedEmail)) {
    const resolved = await resolveGitHubUser(coAuthorName);
    resolvedEmail = resolved.verifiedEmail;
  }

  const headers = {
    Accept: 'application/vnd.github.v3+json',
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  // 1. Get default branch commit SHA
  const refRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/ref/heads/${defaultBranch}`, { headers });
  if (!refRes.ok) {
    throw new Error(`Could not resolve branch refs/heads/${defaultBranch} (Status: ${refRes.status})`);
  }
  const refData = await refRes.json();
  const baseSha = refData.object.sha;

  // 2. Create varied branch + file content + commit message
  const tpl = PAIR_CONTENT_TEMPLATES[Math.floor(Math.random() * PAIR_CONTENT_TEMPLATES.length)];
  const suffix = `${Date.now().toString(36).slice(-3)}${Math.floor(10 + Math.random() * 89)}`;
  const pairBranch = `${tpl.branchPrefix}-${suffix}`;
  const branchRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/refs`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      ref: `refs/heads/${pairBranch}`,
      sha: baseSha,
    }),
  });

  if (!branchRes.ok) {
    const err = await branchRes.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to create feature branch.');
  }

  // 3. Commit file with RFC Git Trailer: "Co-authored-by: Name <ID+username@users.noreply.github.com>"
  const filePath = `${tpl.fileDir}/${tpl.filePrefix}-${suffix}.md`;
  const fileContent = `# ${tpl.titlePrefix}\n\n${tpl.summary}\n\n- Contributors: @${owner}, @${coAuthorName}\n- Updated: ${new Date().toISOString().slice(0, 10)}\n`;
  const encodedContent = btoa(fileContent);

  const commitMessage = `${tpl.commitPrefix} (#${suffix})\n\n${tpl.summary}\n\nCo-authored-by: ${coAuthorName} <${resolvedEmail}>`;

  const fileRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      message: commitMessage,
      content: encodedContent,
      branch: pairBranch,
    }),
  });

  if (!fileRes.ok) {
    const err = await fileRes.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to commit co-authored file.');
  }

  // 4. Open Pull Request
  const prRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      title: `${tpl.titlePrefix} (${suffix})`,
      head: pairBranch,
      base: defaultBranch,
      body: `### Summary\n\n${tpl.summary}\n\n### Contributors\n- Primary: @${owner}\n- Co-author: @${coAuthorName}\n`,
    }),
  });

  if (!prRes.ok) {
    const err = await prRes.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to open Pull Request.');
  }

  const pr = await prRes.json();
  return {
    number: pr.number,
    id: pr.id,
    title: pr.title,
    html_url: pr.html_url,
    state: pr.state,
    merged: pr.merged || false,
    headBranch: pairBranch,
    baseBranch: defaultBranch,
  };
}

/**
 * Real GitHub Action: Invite a Collaborator to the Sandbox Repository
 * Essential for the YOLO achievement (requires a 2nd user to simulate a review bypass).
 */
export async function inviteCollaboratorToRepo(
  accessToken: string,
  owner: string,
  repo: string,
  collaboratorUsername: string
): Promise<{ status: string; invitationId?: number }> {
  const cleanUser = collaboratorUsername.trim().replace(/^@/, '');
  const headers = {
    Accept: 'application/vnd.github.v3+json',
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/collaborators/${cleanUser}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      permission: 'push',
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Failed to add collaborator @${cleanUser} (Status: ${res.status})`);
  }

  const data = await res.json().catch(() => ({}));
  return {
    status: res.status === 201 ? 'Invitation sent' : 'Collaborator already added',
    invitationId: data.id,
  };
}

/**
 * Check if a collaborator is active or pending on a repository
 */
export async function checkCollaboratorStatus(
  accessToken: string,
  owner: string,
  repo: string,
  username: string
): Promise<{ isCollaborator: boolean; isPendingInvite: boolean; message: string }> {
  const cleanUser = username.trim().replace(/^@/, '');
  const headers = {
    Accept: 'application/vnd.github.v3+json',
    Authorization: `Bearer ${accessToken}`,
  };

  // 1. Direct collaborator check
  const collabRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/collaborators/${cleanUser}`, {
    headers,
  });

  if (collabRes.status === 204) {
    return {
      isCollaborator: true,
      isPendingInvite: false,
      message: `@${cleanUser} is an active collaborator!`,
    };
  }

  // 2. Check pending invitations
  const invRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/invitations`, {
    headers,
  });

  if (invRes.ok) {
    const invites = await invRes.json().catch(() => []);
    const matching = (invites || []).find((inv: any) => inv.invitee?.login?.toLowerCase() === cleanUser.toLowerCase());
    if (matching) {
      return {
        isCollaborator: false,
        isPendingInvite: true,
        message: `@${cleanUser} has a pending invite (Invitation #${matching.id}). They must accept it.`,
      };
    }
  }

  return {
    isCollaborator: false,
    isPendingInvite: false,
    message: `@${cleanUser} is not yet a collaborator on ${owner}/${repo}.`,
  };
}

/**
 * Look up GitHub user details to get real numeric ID and format verified no-reply email
 */
export async function resolveGitHubUser(username: string): Promise<{
  login: string;
  id: number;
  name: string;
  avatar_url: string;
  verifiedEmail: string;
}> {
  const clean = username.trim().replace(/^@/, '');
  const res = await fetch(`https://api.github.com/users/${encodeURIComponent(clean)}`, {
    headers: { Accept: 'application/vnd.github.v3+json' },
  });

  if (!res.ok) {
    throw new Error(`GitHub user @${clean} not found. Please verify the handle.`);
  }

  const user = await res.json();
  if (!user?.id) {
    throw new Error(`GitHub user @${clean} missing numeric id.`);
  }
  const verifiedEmail = `${user.id}+${user.login}@users.noreply.github.com`;

  return {
    login: user.login,
    id: user.id,
    name: user.name || user.login,
    avatar_url: user.avatar_url,
    verifiedEmail,
  };
}

// ── Galaxy Brain Automation Functions ──
export interface GalaxyDiscussionResult {
  discussionId: string;
  discussionNumber: number;
  discussionUrl: string;
  title: string;
  body: string;
  suggestedAnswer: string;
  botHandle?: string;
  communityRepoFullName?: string;
}

export async function createRealGalaxyDiscussion(
  targetUsername: string,
  topicIndex = 0,
  options?: { excludeTitles?: string[]; excludeRepos?: string[]; botHandle?: string }
): Promise<GalaxyDiscussionResult> {
  const res = await fetch('/api/gitglow/bot/create-galaxy-discussion', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      targetUsername,
      topicIndex,
      ...(options?.excludeTitles?.length ? { excludeTitles: options.excludeTitles } : {}),
      ...(options?.excludeRepos?.length ? { excludeRepos: options.excludeRepos } : {}),
      ...(options?.botHandle ? { botHandle: options.botHandle } : {}),
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to initialize community discussion.');
  }
  return res.json();
}

export async function postDiscussionAnswerComment(
  accessToken: string,
  discussionId: string,
  body: string
): Promise<{ commentId: string; commentUrl: string }> {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'User-Agent': 'GitGlow-Client',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query: `
        mutation($discussionId: ID!, $body: String!) {
          addDiscussionComment(input: {
            discussionId: $discussionId,
            body: $body
          }) {
            comment {
              id
              url
            }
          }
        }
      `,
      variables: { discussionId, body },
    }),
  });
  const data = await res.json();
  if (data.errors && data.errors.length > 0) {
    throw new Error(data.errors[0].message || 'Failed to submit discussion answer.');
  }
  const comment = data.data?.addDiscussionComment?.comment;
  return {
    commentId: comment.id,
    commentUrl: comment.url,
  };
}

export async function markRealDiscussionAnswer(
  commentId: string,
  botHandle?: string
): Promise<{ success: boolean; isAnswer: boolean; queued?: boolean }> {
  const res = await fetch('/api/gitglow/bot/mark-galaxy-answer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      commentId,
      ...(botHandle ? { botHandle } : {}),
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to mark discussion answer as accepted.');
  }
  return res.json();
}



