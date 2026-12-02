import type { VercelRequest, VercelResponse } from '@vercel/node';
import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import { Resend } from 'resend';
import {
  checkAndRecordBotUsage,
  checkBotCircuitBreaker,
  checkWaitlistIpLimit,
  maybeTripOnGitHubStatus,
} from '../../src/lib/gitglow/bot-guard';

function getServerDb() {
  if (admin.apps.length === 0) {
    admin.initializeApp({
      projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    });
  }
  return getFirestore(admin.app(), process.env.VITE_FIREBASE_FIRESTORE_DB_ID);
}

const GALAXY_BRAIN_REPO_ID = 'R_kgDOVvDYUg';
const GALAXY_BRAIN_CATEGORY_ID = 'DIC_kwDOVvDYUs4DLLMD';

const GALAXY_QUESTION_POOL = [
  {
    title:
      "How to resolve TypeScript 'Type is not assignable to type never' in generic conditional types?",
    body: 'I am writing a generic utility helper in TypeScript 5+ and running into `Type is not assignable to never` when filtering union types.\n\n```ts\ntype NonNullable<T> = T extends null | undefined ? never : T;\n```\n\nWhat is the standard and type-safe way to distribute unions or prevent unwanted never reduction?',
    solution:
      'In TypeScript, conditional types distribute over union types automatically when the type parameter is naked. To prevent distribution or enforce tuple matching, wrap both sides in square brackets:\n\n```ts\ntype SafeMatch<T> = [T] extends [never] ? true : false;\n```\n\nAdditionally, ensure your tsconfig enables `strictNullChecks: true` to prevent `never` from being accidentally coerced during type widening.',
  },
  {
    title:
      'What is the optimal caching strategy for TanStack Query v5 with React 19 Server Components?',
    body: 'With React 19 server components and TanStack Query v5, how should `staleTime` and `gcTime` be tuned to avoid duplicate network waterfalls during client hydration?',
    solution:
      "In TanStack Query v5, set `staleTime: 60 * 1000` (1 minute) and `gcTime: 5 * 60 * 1000` so queries don't refetch on initial client hydration.\n\n```tsx\n// query-client.ts\nexport const queryClient = new QueryClient({\n  defaultOptions: {\n    queries: {\n      staleTime: 60 * 1000,\n      gcTime: 10 * 60 * 1000,\n      refetchOnWindowFocus: false,\n    },\n  },\n});\n```\n\nWrap server fetching in `dehydrate(queryClient)` so the client automatically reuses the server-rendered snapshot.",
  },
  {
    title: 'How to prevent race conditions during asynchronous batch updates in Zustand 5?',
    body: 'When two asynchronous actions update the same nested Zustand store slice simultaneously, how do you ensure sequential consistency without corrupting localStorage persistence?',
    solution:
      'Always use functional state updates inside `set((state) => ({ ... }))` instead of reading from `get()` beforehand. For concurrent async actions, wrap with an `AbortController` or a sequencing promise queue:\n\n```ts\nconst useStore = create<State>((set) => ({\n  counter: 0,\n  incrementSafe: async () => {\n    set((state) => ({ counter: state.counter + 1 }));\n  },\n}));\n```\n\nThis guarantees atomicity across asynchronous microtask intervals.',
  },
];

async function handleStatus(_req: VercelRequest, res: VercelResponse) {
  const hasToken = Boolean(process.env.GITGLOW_BOT_TOKEN);
  return res.status(200).json({
    botConfigured: hasToken,
    botHandle: process.env.GITGLOW_BOT_USERNAME || 'gitglow-agent',
    message: hasToken
      ? 'Automated companion bot active.'
      : 'Bot token not configured in environment. Using 1-Click Branch Protection Override mode.',
  });
}

async function handleAcceptInvite(req: VercelRequest, res: VercelResponse) {
  const { invitationId, owner, repo } = req.body || {};
  const botToken = process.env.GITGLOW_BOT_TOKEN;
  if (!botToken) {
    return res.status(503).json({
      error: 'GITGLOW_BOT_TOKEN not configured in server environment.',
    });
  }

  let targetInviteId = invitationId;

  if (!targetInviteId && owner && repo) {
    const listRes = await fetch('https://api.github.com/user/repository_invitations', {
      headers: {
        Accept: 'application/vnd.github.v3+json',
        Authorization: `Bearer ${botToken}`,
      },
    });
    if (listRes.ok) {
      const invites = await listRes.json();
      const match =
        Array.isArray(invites) &&
        invites.find(
          (inv: any) =>
            inv.repository?.owner?.login?.toLowerCase() === owner.toLowerCase() &&
            inv.repository?.name?.toLowerCase() === repo.toLowerCase()
        );
      if (match) {
        targetInviteId = match.id;
      }
    }
  }

  if (!targetInviteId) {
    if (owner && repo) {
      const botUser = process.env.GITGLOW_BOT_USERNAME || 'gitglow-agent';
      const checkRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/collaborators/${encodeURIComponent(botUser)}`,
        {
          headers: {
            Accept: 'application/vnd.github.v3+json',
            Authorization: `Bearer ${botToken}`,
          },
        }
      );
      if (checkRes.status === 204) {
        return res
          .status(200)
          .json({ success: true, message: 'Bot is already an active collaborator on repository' });
      }
    }
    return res.status(400).json({ error: 'Missing invitationId or matching repository invitation' });
  }

  const patchRes = await fetch(
    `https://api.github.com/user/repository_invitations/${encodeURIComponent(targetInviteId)}`,
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/vnd.github.v3+json',
        Authorization: `Bearer ${botToken}`,
      },
    }
  );

  if (!patchRes.ok) {
    const err = await patchRes.json().catch(() => ({}));
    return res
      .status(patchRes.status)
      .json({ error: err.message || 'Failed to accept repository invitation' });
  }

  return res.status(200).json({ success: true, message: 'Invitation accepted by GitGlow Companion Bot' });
}

async function handleLeaveRepo(req: VercelRequest, res: VercelResponse) {
  const { owner, repo } = req.body || {};
  const botToken = process.env.GITGLOW_BOT_TOKEN;
  const botUser = process.env.GITGLOW_BOT_USERNAME || 'gitglow-agent';
  if (!botToken || !owner || !repo) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  await fetch(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/collaborators/${encodeURIComponent(botUser)}`,
    {
      method: 'DELETE',
      headers: {
        Accept: 'application/vnd.github.v3+json',
        Authorization: `Bearer ${botToken}`,
      },
    }
  );

  return res
    .status(200)
    .json({ success: true, message: `GitGlow Bot @${botUser} cleanly left repository ${owner}/${repo}` });
}

async function handleCreateCoauthoredPr(req: VercelRequest, res: VercelResponse) {
  const { owner, repo, userName, userEmail, userLogin, defaultBranch = 'main' } = req.body || {};
  const botToken = process.env.GITGLOW_BOT_TOKEN;
  const botUser = process.env.GITGLOW_BOT_USERNAME || 'gitglow-agent';

  if (!botToken || !owner || !repo) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  const guard = checkAndRecordBotUsage('pair', userLogin || owner);
  if (!guard.allowed) {
    return res.status(guard.status || 429).json({ error: guard.error });
  }

  const headers = {
    Accept: 'application/vnd.github.v3+json',
    Authorization: `Bearer ${botToken}`,
    'Content-Type': 'application/json',
  };

  const refRes = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodeURIComponent(defaultBranch)}`,
    { headers }
  );
  if (!refRes.ok) {
    maybeTripOnGitHubStatus(refRes.status);
    return res.status(refRes.status).json({ error: `Could not resolve branch refs/heads/${defaultBranch}` });
  }
  const refData = await refRes.json();
  const baseSha = refData.object.sha;

  const branchSuffix = Date.now().toString().slice(-4);
  const pairBranch = `feat/pair-with-${owner.toLowerCase()}-${branchSuffix}`;
  const branchRes = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/refs`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ref: `refs/heads/${pairBranch}`,
        sha: baseSha,
      }),
    }
  );

  if (!branchRes.ok) {
    const err = await branchRes.json().catch(() => ({}));
    return res.status(branchRes.status).json({ error: err.message || 'Bot failed to create pair branch' });
  }

  const resolvedUserName = userName || userLogin || owner;
  const resolvedUserEmail = userEmail || `${owner}@users.noreply.github.com`;

  const file1Path = `pair-sessions/user-${branchSuffix}.md`;
  const file1Content = Buffer.from(
    `# Pair Programming Sprint\n\n- Primary Author: @${owner}\n- Partner: @${botUser}\n- Timestamp: ${new Date().toISOString()}\n`
  ).toString('base64');
  const commit1Message = `feat(collab): initiate pairing session #${branchSuffix}\n\nCo-authored-by: ${botUser} <356865526+${botUser}@users.noreply.github.com>`;

  const file1Res = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(file1Path)}`,
    {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: commit1Message,
        content: file1Content,
        branch: pairBranch,
        author: { name: resolvedUserName, email: resolvedUserEmail },
        committer: { name: resolvedUserName, email: resolvedUserEmail },
      }),
    }
  );

  if (!file1Res.ok) {
    const err = await file1Res.json().catch(() => ({}));
    return res.status(file1Res.status).json({ error: err.message || 'Failed to commit user pairing patch' });
  }

  const file2Path = `pair-sessions/partner-${branchSuffix}.md`;
  const file2Content = Buffer.from(
    `# Partner Collaboration Record\n\n- Verified Partner: @${botUser}\n- Co-Author: @${owner}\n- Timestamp: ${new Date().toISOString()}\n`
  ).toString('base64');
  const commit2Message = `feat(collab): partner signoff #${branchSuffix}\n\nCo-authored-by: ${resolvedUserName} <${resolvedUserEmail}>`;

  const file2Res = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(file2Path)}`,
    {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: commit2Message,
        content: file2Content,
        branch: pairBranch,
        author: { name: botUser, email: `356865526+${botUser}@users.noreply.github.com` },
        committer: { name: botUser, email: `356865526+${botUser}@users.noreply.github.com` },
      }),
    }
  );

  if (!file2Res.ok) {
    const err = await file2Res.json().catch(() => ({}));
    return res
      .status(file2Res.status)
      .json({ error: err.message || 'Failed to commit partner co-authored patch' });
  }

  const prRes = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        title: `feat(collab): pair programming session with @${owner} #${branchSuffix}`,
        head: pairBranch,
        base: defaultBranch,
        body: `### Pair Extraordinaire Qualification\n\nThis pull request is created by **@${botUser}** and officially co-authored by **@${owner}** via RFC Git trailer:\n\`\`\`\nCo-authored-by: ${resolvedUserName} <${resolvedUserEmail}>\n\`\`\`\n\nMerging this PR qualifies **@${owner}** for the official GitHub **Pair Extraordinaire** achievement!`,
      }),
    }
  );

  if (!prRes.ok) {
    const err = await prRes.json().catch(() => ({}));
    return res.status(prRes.status).json({ error: err.message || 'Bot failed to open Pull Request' });
  }

  const pr = await prRes.json();
  return res.status(200).json({
    success: true,
    number: pr.number,
    id: pr.id,
    title: pr.title,
    html_url: pr.html_url,
    headBranch: pairBranch,
    baseBranch: defaultBranch,
    primaryAuthor: botUser,
    coAuthorName: resolvedUserName,
    coAuthorEmail: resolvedUserEmail,
  });
}

async function handleCreateGalaxyDiscussion(req: VercelRequest, res: VercelResponse) {
  const { topicIndex = 0, targetUsername = 'developer' } = req.body || {};
  const botToken = process.env.GITGLOW_BOT_TOKEN;
  if (!botToken) {
    return res.status(503).json({ error: 'GITGLOW_BOT_TOKEN not configured.' });
  }

  const guard = checkAndRecordBotUsage('galaxy', targetUsername);
  if (!guard.allowed) {
    return res.status(guard.status || 429).json({ error: guard.error });
  }

  const selected = GALAXY_QUESTION_POOL[topicIndex % GALAXY_QUESTION_POOL.length];
  const titleWithTag = `${selected.title} [Session #${Date.now().toString().slice(-4)}]`;

  const gqlRes = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${botToken}`,
      'User-Agent': 'GitGlow-Engine',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query: `
        mutation($repositoryId: ID!, $categoryId: ID!, $title: String!, $body: String!) {
          createDiscussion(input: {
            repositoryId: $repositoryId,
            categoryId: $categoryId,
            title: $title,
            body: $body
          }) {
            discussion {
              id
              number
              url
            }
          }
        }
      `,
      variables: {
        repositoryId: GALAXY_BRAIN_REPO_ID,
        categoryId: GALAXY_BRAIN_CATEGORY_ID,
        title: titleWithTag,
        body: `### Community Technical Question\n\n${selected.body}\n\n*Targeted for discussion by @${targetUsername} on GitGlow Community Hub.*`,
      },
    }),
  });

  const data = await gqlRes.json();
  if (data.errors && data.errors.length > 0) {
    maybeTripOnGitHubStatus(gqlRes.status, data.errors[0].message);
    return res.status(400).json({ error: data.errors[0].message });
  }

  const discussion = data.data?.createDiscussion?.discussion;
  return res.status(200).json({
    success: true,
    discussionId: discussion.id,
    discussionNumber: discussion.number,
    discussionUrl: discussion.url,
    title: titleWithTag,
    body: selected.body,
    suggestedAnswer: selected.solution,
  });
}

async function handleMarkGalaxyAnswer(req: VercelRequest, res: VercelResponse) {
  const { commentId } = req.body || {};
  const botToken = process.env.GITGLOW_BOT_TOKEN;
  if (!botToken || !commentId) {
    return res.status(400).json({ error: 'Missing required commentId or botToken' });
  }
  const cb = checkBotCircuitBreaker();
  if (!cb.allowed) {
    return res.status(cb.status || 503).json({ error: cb.error });
  }

  const gqlRes = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${botToken}`,
      'User-Agent': 'GitGlow-Engine',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query: `
        mutation($commentId: ID!) {
          markDiscussionCommentAsAnswer(input: {
            id: $commentId
          }) {
            discussion {
              id
              answer {
                id
                isAnswer
              }
            }
          }
        }
      `,
      variables: { commentId },
    }),
  });

  const data = await gqlRes.json();
  if (data.errors && data.errors.length > 0) {
    maybeTripOnGitHubStatus(gqlRes.status, data.errors[0].message);
    return res.status(400).json({ error: data.errors[0].message });
  }

  return res.status(200).json({
    success: true,
    isAnswer: data.data?.markDiscussionCommentAsAnswer?.discussion?.answer?.isAnswer ?? true,
  });
}

async function handleWaitlist(req: VercelRequest, res: VercelResponse) {
  const forwarded = req.headers['x-forwarded-for'];
  const clientIp =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  const ipGuard = checkWaitlistIpLimit(clientIp);
  if (!ipGuard.allowed) {
    return res.status(ipGuard.status || 429).json({ error: ipGuard.error });
  }

  const { badgeName, email, githubUsername } = req.body || {};
  const cleanBadge = typeof badgeName === 'string' ? badgeName.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanGithub = typeof githubUsername === 'string' ? githubUsername.trim().replace(/^@/, '') : '';

  if (!cleanBadge) {
    return res.status(400).json({ error: 'Badge name is required.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const db = getServerDb();
  const docId = `${cleanBadge.toLowerCase().replace(/[^a-z0-9]+/g, '-')}__${cleanEmail.replace(/[^a-z0-9@._-]/g, '_')}`;
  await db.collection('gitglow_waitlist').doc(docId).set(
    {
      badgeName: cleanBadge,
      email: cleanEmail,
      githubUsername: cleanGithub || null,
      source: 'gitglow-roadmap',
      updatedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    },
    { merge: true }
  );

  let emailSent = false;
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const resend = new Resend(resendKey);
      await resend.emails.send({
        from: process.env.RESEND_FROM_EMAIL || 'GitGlow <hello@ayushpaul.in>',
        to: cleanEmail,
        subject: `You're on the GitGlow waitlist for ${cleanBadge}`,
        html: `<p>You're on the list for <strong>${cleanBadge}</strong>. We'll notify you as soon as it's ready.</p>`,
      });
      emailSent = true;
    } catch (mailErr) {
      console.warn('[GitGlow Waitlist] Resend confirmation skipped:', mailErr);
    }
  }

  return res.status(200).json({ ok: true, emailSent });
}

/**
 * Consolidated Vercel Serverless Function for all /api/gitglow/bot/* and waitlist routes.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const action = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;

  try {
    if (req.method === 'GET' && action === 'status') {
      return await handleStatus(req, res);
    }
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    switch (action) {
      case 'accept-invite':
        return await handleAcceptInvite(req, res);
      case 'leave-repo':
        return await handleLeaveRepo(req, res);
      case 'create-coauthored-pr':
        return await handleCreateCoauthoredPr(req, res);
      case 'create-galaxy-discussion':
        return await handleCreateGalaxyDiscussion(req, res);
      case 'mark-galaxy-answer':
        return await handleMarkGalaxyAnswer(req, res);
      case 'waitlist':
        return await handleWaitlist(req, res);
      default:
        return res.status(404).json({ error: `Unknown bot action: ${action}` });
    }
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Internal server error' });
  }
}
