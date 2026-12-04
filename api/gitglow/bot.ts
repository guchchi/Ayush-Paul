import type { VercelRequest, VercelResponse } from '@vercel/node';
import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import { Resend } from 'resend';

// Self-contained rate-limit, cooldown, and circuit-breaker guardrails (no relative imports for Vercel ESM)
const DAY_MS = 24 * 60 * 60 * 1000;
const CIRCUIT_COOLDOWN_MS = 15 * 60 * 1000;
const BURST_MIN_GAP_MS = 2500;
const MAX_DAILY_BOT_RUNS = 40;
const WAITLIST_WINDOW_MS = 10 * 60 * 1000;
const WAITLIST_MAX_PER_WINDOW = 5;

const userUsageMap = new Map<string, { timestamps: number[] }>();
const waitlistIpMap = new Map<string, number[]>();
const botCooldownUntilMap = new Map<string, number>();

let circuitBreakerUntil = 0;
let lastBotMutationAt = 0;
let dailyCounter = { date: new Date().toISOString().slice(0, 10), count: 0 };

function markBotUnhealthy(botHandle: string, status: number, reason?: string): void {
  const key = (botHandle || 'default').toLowerCase();
  const durationMs = status === 401 ? 6 * 60 * 60 * 1000 : CIRCUIT_COOLDOWN_MS;
  botCooldownUntilMap.set(key, Date.now() + durationMs);
  console.warn(`[GitGlow BotGuard] Bot @${key} marked unhealthy (${status}):`, reason || 'unavailable');
}

function isBotHealthy(botHandle: string): boolean {
  const key = (botHandle || 'default').toLowerCase();
  const until = botCooldownUntilMap.get(key) || 0;
  if (until > Date.now()) return false;
  if (until > 0) botCooldownUntilMap.delete(key);
  return true;
}

function checkBotCircuitBreaker(): { allowed: boolean; status?: number; error?: string } {
  const now = Date.now();
  if (circuitBreakerUntil > now) {
    const minsLeft = Math.max(1, Math.ceil((circuitBreakerUntil - now) / 60000));
    return {
      allowed: false,
      status: 503,
      error: `Shared bot is cooling down (~${minsLeft} min left) to respect GitHub rate limits. You can run the manual CLI steps in Docs anytime.`,
    };
  }
  return { allowed: true };
}

function maybeTripOnGitHubStatus(status: number, message?: string): void {
  const lower = (message || '').toLowerCase();
  if (
    status === 429 ||
    (status === 403 &&
      (lower.includes('rate limit') || lower.includes('secondary') || lower.includes('abuse')))
  ) {
    circuitBreakerUntil = Date.now() + CIRCUIT_COOLDOWN_MS;
    console.warn('[GitGlow BotGuard] Circuit breaker tripped for 15 min:', message || status);
  }
}

function checkAndRecordBotUsage(
  kind: 'pair' | 'galaxy',
  userKeyRaw: string
): { allowed: boolean; status?: number; error?: string } {
  const cb = checkBotCircuitBreaker();
  if (!cb.allowed) return cb;

  const now = Date.now();
  if (now - lastBotMutationAt < BURST_MIN_GAP_MS) {
    return {
      allowed: false,
      status: 429,
      error: 'Another workflow just started. Please wait 3 seconds and try again.',
    };
  }

  const today = new Date().toISOString().slice(0, 10);
  if (dailyCounter.date !== today) {
    dailyCounter = { date: today, count: 0 };
  }
  if (dailyCounter.count >= MAX_DAILY_BOT_RUNS) {
    return {
      allowed: false,
      status: 429,
      error: 'Daily shared bot capacity reached to keep the bot account safe. Use the manual CLI commands in Docs.',
    };
  }

  const cleanUser = (userKeyRaw || 'anonymous').trim().toLowerCase().replace(/^@/, '');
  const mapKey = `${kind}:${cleanUser}`;
  const maxAllowed = kind === 'pair' ? 1 : 2;
  const existing = userUsageMap.get(mapKey)?.timestamps || [];
  const recent = existing.filter((ts) => now - ts < DAY_MS);

  if (recent.length >= maxAllowed) {
    return {
      allowed: false,
      status: 429,
      error:
        kind === 'pair'
          ? `Pair Extraordinaire bot limit reached (1 per 24h for @${cleanUser}). Use the Friend / CLI guide for extra runs.`
          : `Galaxy Brain bot limit reached (2 discussions per 24h for @${cleanUser}).`,
    };
  }

  recent.push(now);
  userUsageMap.set(mapKey, { timestamps: recent });
  lastBotMutationAt = now;
  dailyCounter.count += 1;
  return { allowed: true };
}

function checkWaitlistIpLimit(ipRaw: string): { allowed: boolean; status?: number; error?: string } {
  const now = Date.now();
  const ip = (ipRaw || 'unknown').trim();
  const existing = waitlistIpMap.get(ip) || [];
  const recent = existing.filter((ts) => now - ts < WAITLIST_WINDOW_MS);

  if (recent.length >= WAITLIST_MAX_PER_WINDOW) {
    return {
      allowed: false,
      status: 429,
      error: 'Too many waitlist requests. Please wait a few minutes and try again.',
    };
  }

  recent.push(now);
  waitlistIpMap.set(ip, recent);
  return { allowed: true };
}

interface BotIdentity {
  handle: string;
  token: string;
  email: string;
}

function defaultBotEmail(handle: string): string {
  if (handle.toLowerCase() === 'gitglow-agent') {
    return '356865526+gitglow-agent@users.noreply.github.com';
  }
  return `${handle}@users.noreply.github.com`;
}

function getBotPool(): BotIdentity[] {
  const pool: BotIdentity[] = [];
  const seen = new Set<string>();

  const pushBot = (handleRaw?: string, tokenRaw?: string, emailRaw?: string) => {
    const token = tokenRaw?.trim();
    const handle = handleRaw?.trim();
    if (!token || !handle) return;
    const key = handle.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    pool.push({
      handle,
      token,
      email: emailRaw?.trim() || defaultBotEmail(handle),
    });
  };

  if (process.env.GITGLOW_BOT_POOL) {
    try {
      const parsed = JSON.parse(process.env.GITGLOW_BOT_POOL);
      if (Array.isArray(parsed)) {
        parsed.forEach((item: any) => pushBot(item?.handle, item?.token, item?.email));
      }
    } catch (e) {
      console.warn('[GitGlow Bot] Invalid GITGLOW_BOT_POOL JSON:', e);
    }
  }

  pushBot(
    process.env.GITGLOW_BOT_USERNAME || 'gitglow-agent',
    process.env.GITGLOW_BOT_TOKEN,
    process.env.GITGLOW_BOT_EMAIL
  );
  pushBot(
    process.env.GITGLOW_BOT_USERNAME_2,
    process.env.GITGLOW_BOT_TOKEN_2,
    process.env.GITGLOW_BOT_EMAIL_2
  );
  pushBot(
    process.env.GITGLOW_BOT_USERNAME_3,
    process.env.GITGLOW_BOT_TOKEN_3,
    process.env.GITGLOW_BOT_EMAIL_3
  );

  return pool;
}

function getHealthyBots(preferredHandle?: string): BotIdentity[] {
  const pool = getBotPool().filter((b) => isBotHealthy(b.handle));
  if (!preferredHandle) return pool;
  const idx = pool.findIndex((b) => b.handle.toLowerCase() === preferredHandle.toLowerCase());
  if (idx <= 0) return pool;
  return [pool[idx], ...pool.slice(0, idx), ...pool.slice(idx + 1)];
}

function getCommunityHubConfig() {
  const owner = (process.env.GITGLOW_COMMUNITY_REPO_OWNER || 'GitGlow-Community').trim();
  const name = (process.env.GITGLOW_COMMUNITY_REPO_NAME || 'community-hub').trim();
  return {
    owner,
    name,
    fullName: `${owner}/${name}`,
    repoId: (process.env.GITGLOW_COMMUNITY_REPO_ID || 'R_kgDOWGt8Qg').trim(),
    categoryId: (process.env.GITGLOW_COMMUNITY_CATEGORY_ID || 'DIC_kwDOWGt8Qs4DMpZ_').trim(),
  };
}

function shouldFailoverBot(status: number, message?: string): boolean {
  if (status === 401 || status === 429) return true;
  if (status === 403) {
    const lower = (message || '').toLowerCase();
    return (
      lower.includes('rate limit') ||
      lower.includes('secondary') ||
      lower.includes('abuse') ||
      lower.includes('suspended') ||
      lower.includes('blocked')
    );
  }
  return false;
}

function getServerDb() {
  if (admin.apps.length === 0) {
    admin.initializeApp({
      projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    });
  }
  return getFirestore(admin.app(), process.env.VITE_FIREBASE_FIRESTORE_DB_ID);
}

const GALAXY_QUESTION_POOL = [
  {
    title: "How to resolve TypeScript 'Type is not assignable to type never' in generic conditional types?",
    body: 'I am writing a generic utility helper in TypeScript 5+ and running into `Type is not assignable to never` when filtering union types.\n\n```ts\ntype NonNullable<T> = T extends null | undefined ? never : T;\n```\n\nWhat is the standard and type-safe way to distribute unions or prevent unwanted never reduction?',
    solution:
      'In TypeScript, conditional types distribute over union types automatically when the type parameter is naked. To prevent distribution or enforce tuple matching, wrap both sides in square brackets:\n\n```ts\ntype SafeMatch<T> = [T] extends [never] ? true : false;\n```\n\nAdditionally, ensure your tsconfig enables `strictNullChecks: true` to prevent `never` from being accidentally coerced during type widening.',
  },
  {
    title: 'What is the optimal caching strategy for TanStack Query v5 with React 19 Server Components?',
    body: 'With React 19 server components and TanStack Query v5, how should `staleTime` and `gcTime` be tuned to avoid duplicate network waterfalls during client hydration?',
    solution:
      "In TanStack Query v5, set `staleTime: 60 * 1000` (1 minute) and `gcTime: 5 * 60 * 1000` so queries don't refetch on initial client hydration.\n\n```tsx\nexport const queryClient = new QueryClient({\n  defaultOptions: {\n    queries: {\n      staleTime: 60 * 1000,\n      gcTime: 10 * 60 * 1000,\n      refetchOnWindowFocus: false,\n    },\n  },\n});\n```\n\nWrap server fetching in `dehydrate(queryClient)` so the client automatically reuses the server-rendered snapshot.",
  },
  {
    title: 'How to prevent race conditions during asynchronous batch updates in Zustand 5?',
    body: 'When two asynchronous actions update the same nested Zustand store slice simultaneously, how do you ensure sequential consistency without corrupting localStorage persistence?',
    solution:
      'Always use functional state updates inside `set((state) => ({ ... }))` instead of reading from `get()` beforehand. For concurrent async actions, wrap with an `AbortController` or a sequencing promise queue to guarantee atomicity across microtask intervals.',
  },
  {
    title: 'Why does PostgreSQL skip a B-tree index on ILIKE queries and how to fix it?',
    body: 'We have a standard B-tree index on `users(email)` but case-insensitive `ILIKE \'%foo%\'` queries still trigger a sequential scan on 2M rows. What is the recommended indexing approach?',
    solution:
      'Standard B-tree indexes cannot accelerate leading-wildcard `ILIKE` queries. Enable `pg_trgm` and create a GIN trigram index:\n\n```sql\nCREATE EXTENSION IF NOT EXISTS pg_trgm;\nCREATE INDEX idx_users_email_trgm ON users USING gin (email gin_trgm_ops);\n```\n\nFor prefix-only case-insensitive lookups, `LOWER(email) text_pattern_ops` works without extra extensions.',
  },
  {
    title: 'Best practice for graceful shutdown of Node.js HTTP servers in containers?',
    body: 'During rolling deployments on Kubernetes/Docker, in-flight requests occasionally fail with 502s when SIGTERM arrives. How should connection draining be wired?',
    solution:
      'Listen for `SIGTERM`, call `server.close()` immediately to stop accepting new connections while letting active requests finish, close DB pools inside the `close` callback, and set a hard timeout just below the orchestrator grace period (e.g., 25s for a 30s terminationGracePeriodSeconds).',
  },
  {
    title: 'When should CSS `content-visibility: auto` be used for long lists vs virtualization?',
    body: 'For a feed with 300–500 variable-height cards, is `content-visibility: auto` enough or is DOM virtualization still necessary?',
    solution:
      'Up to ~500 medium cards, `content-visibility: auto` paired with `contain-intrinsic-size` skips layout and paint for offscreen items with zero JS overhead. Beyond ~1,000+ interactive nodes or heavy event listeners, windowing/virtualization is still better for memory and input latency.',
  },
  {
    title: 'How to safely rotate JWT refresh tokens without breaking concurrent tabs?',
    body: 'With refresh token rotation enabled, two open browser tabs sometimes fire `/refresh` simultaneously, causing the second request to trigger reuse detection and log the user out.',
    solution:
      'Use a short grace window (e.g. 5–10 seconds) on the server for the previous refresh token hash, or coordinate refresh calls on the client using `navigator.locks.request("auth_refresh", ...)` so only one tab refreshes at a time.',
  },
  {
    title: 'Why do GitHub Actions matrix jobs re-download dependencies despite `actions/cache`?',
    body: 'Our CI workflow uses `actions/cache@v4` with `hashFiles("package-lock.json")`, yet matrix OS runners occasionally miss the cache. What causes this?',
    solution:
      'Include `${{ runner.os }}-${{ matrix.node }}` in the cache key prefix and verify that cache writes happen on the default branch (`main`) since PRs cannot share caches created on other feature branches.',
  },
  {
    title: 'How to avoid hydration mismatches with `localStorage` state in React?',
    body: 'Reading `localStorage` inside `useState` causes SSR/CSR mismatch warnings. What is the cleanest pattern without a visible flash?',
    solution:
      'Initialize state with a deterministic default on both server and first client render, hydrate inside `useEffect` (or `useSyncExternalStore` with `getServerSnapshot`), and apply any critical pre-paint styling via a small synchronous inline script in `<head>`.',
  },
  {
    title: 'How to structure idempotency keys for webhook and payment APIs?',
    body: 'Clients occasionally retry POST mutations on flaky mobile networks. How should idempotency keys be stored and scoped?',
    solution:
      'Accept an `Idempotency-Key` header (UUIDv4), store `(tenant_id, endpoint, key) -> { request_hash, status, response_body }` with a 24h TTL, return `409/422` if the same key is reused with a different payload hash, and replay the stored response on exact retries.',
  },
];

const PAIR_TEMPLATE_POOL = [
  {
    branchPrefix: 'docs/collab-notes',
    fileDir: 'docs',
    userFilePrefix: 'architecture-notes',
    partnerFilePrefix: 'review-summary',
    commit1Title: 'docs: add initial architecture notes',
    commit2Title: 'docs: add peer review summary and checklist',
    prTitlePrefix: 'docs: collaborative architecture & review notes',
  },
  {
    branchPrefix: 'chore/dev-setup',
    fileDir: 'notes',
    userFilePrefix: 'local-setup',
    partnerFilePrefix: 'env-verification',
    commit1Title: 'chore: document local environment setup',
    commit2Title: 'chore: verify setup checklist with peer',
    prTitlePrefix: 'chore: update local developer setup notes',
  },
  {
    branchPrefix: 'docs/api-guide',
    fileDir: 'guides',
    userFilePrefix: 'endpoint-draft',
    partnerFilePrefix: 'examples-review',
    commit1Title: 'docs: draft API usage notes',
    commit2Title: 'docs: refine examples and edge cases',
    prTitlePrefix: 'docs: refine API usage guide',
  },
  {
    branchPrefix: 'chore/sprint-log',
    fileDir: 'changelog',
    userFilePrefix: 'sprint-tasks',
    partnerFilePrefix: 'qa-signoff',
    commit1Title: 'chore: log sprint task breakdown',
    commit2Title: 'chore: add QA verification signoff',
    prTitlePrefix: 'chore: sprint task & QA log update',
  },
  {
    branchPrefix: 'docs/testing-notes',
    fileDir: 'notes',
    userFilePrefix: 'test-plan',
    partnerFilePrefix: 'coverage-notes',
    commit1Title: 'docs: outline integration test plan',
    commit2Title: 'docs: append edge-case coverage notes',
    prTitlePrefix: 'docs: integration test plan & coverage notes',
  },
];

function sleepJitter(minMs = 700, maxMs = 1500): Promise<void> {
  const ms = minMs + Math.floor(Math.random() * (maxMs - minMs));
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function checkAccountTrust(
  username: string,
  token: string
): Promise<{ trusted: boolean; reason?: string }> {
  if (!username) return { trusted: true };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers: {
        Accept: 'application/vnd.github.v3+json',
        Authorization: `Bearer ${token}`,
        'User-Agent': 'GitGlow-Collab',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { trusted: true };
    const profile = await res.json();
    const createdAt = profile?.created_at ? new Date(profile.created_at).getTime() : 0;
    const ageDays = createdAt ? (Date.now() - createdAt) / (1000 * 60 * 60 * 24) : 999;
    const publicRepos = Number(profile?.public_repos ?? 0);
    if (ageDays < 7 && publicRepos === 0) {
      return {
        trusted: false,
        reason:
          'New GitHub accounts (< 7 days old with 0 public repos) should use Friend / Guided mode first to avoid automated spam flags.',
      };
    }
    return { trusted: true };
  } catch {
    return { trusted: true };
  }
}

async function checkPersistentBotUsage(
  kind: 'pair' | 'galaxy',
  userKeyRaw: string
): Promise<{ allowed: boolean; status?: number; error?: string }> {
  const mem = checkAndRecordBotUsage(kind, userKeyRaw);
  if (!mem.allowed) return mem;

  const isProd = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';

  if (!process.env.VITE_FIREBASE_PROJECT_ID) {
    if (isProd) {
      return {
        allowed: false,
        status: 503,
        error: 'Rate-limit store not configured in production. Use Friend / Guided mode.',
      };
    }
    return { allowed: true };
  }

  try {
    const db = getServerDb();
    const cleanUser = (userKeyRaw || 'anonymous').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const today = new Date().toISOString().slice(0, 10);
    const maxAllowed = kind === 'pair' ? 1 : 2;
    const maxDailyGlobal = Math.max(25, Number(process.env.GITGLOW_MAX_DAILY_BOT_RUNS || 35));
    const docRef = db.collection('gitglow_bot_usage').doc(`${today}__${kind}__${cleanUser}`);
    const globalRef = db.collection('gitglow_bot_usage').doc(`${today}__global`);

    const result = await db.runTransaction(async (tx) => {
      const [snap, globalSnap] = await Promise.all([tx.get(docRef), tx.get(globalRef)]);
      const globalCount = globalSnap.exists ? Number(globalSnap.data()?.count || 0) : 0;
      if (globalCount >= maxDailyGlobal) {
        return {
          allowed: false,
          status: 429,
          error: 'Daily shared bot capacity reached to keep accounts safe. Use Friend / Guided mode.',
        };
      }
      const count = snap.exists ? Number(snap.data()?.count || 0) : 0;
      if (count >= maxAllowed) {
        return {
          allowed: false,
          status: 429,
          error:
            kind === 'pair'
              ? `Pair Extraordinaire bot limit reached (1 per 24h for @${cleanUser}). Use the Friend / CLI guide for extra runs.`
              : `Galaxy Brain bot limit reached (2 discussions per 24h for @${cleanUser}).`,
        };
      }
      tx.set(
        docRef,
        {
          kind,
          user: cleanUser,
          date: today,
          count: count + 1,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      tx.set(
        globalRef,
        {
          kind: 'global',
          date: today,
          count: globalCount + 1,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      return { allowed: true };
    });

    return result;
  } catch (err) {
    console.warn('[GitGlow BotGuard] Persistent check failed:', (err as any)?.message || err);
    if (isProd) {
      return {
        allowed: false,
        status: 503,
        error: 'Rate-limit verification temporarily unavailable. Use Friend / Guided mode.',
      };
    }
    // Fail open only in local dev when Firestore Admin credentials are unavailable
    return { allowed: true };
  }
}

async function handleStatus(_req: VercelRequest, res: VercelResponse) {
  const pool = getBotPool();
  const healthy = getHealthyBots();
  const cb = checkBotCircuitBreaker();
  const hub = getCommunityHubConfig();
  const primary = healthy[0] || pool[0] || null;
  const botAvailable = Boolean(primary && healthy.length > 0 && cb.allowed);

  return res.status(200).json({
    botConfigured: pool.length > 0,
    botAvailable,
    botHandle: primary?.handle || process.env.GITGLOW_BOT_USERNAME || 'gitglow-agent',
    botEmail: primary?.email || defaultBotEmail(process.env.GITGLOW_BOT_USERNAME || 'gitglow-agent'),
    communityRepoOwner: hub.owner,
    communityRepoName: hub.name,
    communityRepoFullName: hub.fullName,
    poolSize: pool.length,
    healthyCount: healthy.length,
    message: botAvailable
      ? `Automated companion bot active (${healthy.length}/${pool.length} healthy).`
      : !cb.allowed
      ? cb.error
      : pool.length === 0
      ? 'Bot token not configured in environment. Fallback / guided mode active.'
      : 'All companion bots are currently cooling down. Fallback / guided mode active.',
  });
}

async function handleAcceptInvite(req: VercelRequest, res: VercelResponse) {
  const { invitationId, owner, repo, botHandle: preferredHandle } = req.body || {};
  const bots = getHealthyBots(preferredHandle);
  if (bots.length === 0) {
    return res.status(503).json({
      error: 'No healthy GitGlow companion bot is currently available. Use Friend / Guided mode.',
      fallbackRecommended: true,
    });
  }

  let lastErr: { status: number; message: string } = {
    status: 400,
    message: 'Missing invitationId or matching repository invitation',
  };

  for (const bot of bots) {
    let targetInviteId = invitationId;

    if (!targetInviteId && owner && repo) {
      const listRes = await fetch('https://api.github.com/user/repository_invitations', {
        headers: {
          Accept: 'application/vnd.github.v3+json',
          Authorization: `Bearer ${bot.token}`,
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
      } else if (shouldFailoverBot(listRes.status)) {
        markBotUnhealthy(bot.handle, listRes.status, 'list invitations failed');
        lastErr = { status: listRes.status, message: 'Bot unavailable, failing over' };
        continue;
      }
    }

    if (!targetInviteId && owner && repo) {
      const checkRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/collaborators/${encodeURIComponent(bot.handle)}`,
        {
          headers: {
            Accept: 'application/vnd.github.v3+json',
            Authorization: `Bearer ${bot.token}`,
          },
        }
      );
      if (checkRes.status === 204) {
        return res.status(200).json({
          success: true,
          botHandle: bot.handle,
          botEmail: bot.email,
          message: `Bot @${bot.handle} is already an active collaborator on repository`,
        });
      }
      lastErr = { status: 400, message: 'Missing invitationId or matching repository invitation' };
      continue;
    }

    if (!targetInviteId) {
      return res.status(400).json({ error: 'Missing invitationId or matching repository invitation' });
    }

    const patchRes = await fetch(
      `https://api.github.com/user/repository_invitations/${encodeURIComponent(targetInviteId)}`,
      {
        method: 'PATCH',
        headers: {
          Accept: 'application/vnd.github.v3+json',
          Authorization: `Bearer ${bot.token}`,
        },
      }
    );

    if (patchRes.ok) {
      return res.status(200).json({
        success: true,
        botHandle: bot.handle,
        botEmail: bot.email,
        message: `Invitation accepted by @${bot.handle}`,
      });
    }

    const err = await patchRes.json().catch(() => ({}));
    if (shouldFailoverBot(patchRes.status, err.message)) {
      markBotUnhealthy(bot.handle, patchRes.status, err.message);
      lastErr = { status: patchRes.status, message: err.message || 'Bot failed over' };
      continue;
    }
    return res
      .status(patchRes.status)
      .json({ error: err.message || 'Failed to accept repository invitation' });
  }

  return res.status(lastErr.status).json({ error: lastErr.message, fallbackRecommended: true });
}

async function handleLeaveRepo(req: VercelRequest, res: VercelResponse) {
  const { owner, repo, botHandle: preferredHandle } = req.body || {};
  const pool = getBotPool();
  if (pool.length === 0 || !owner || !repo) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  const targets = preferredHandle
    ? pool.filter((b) => b.handle.toLowerCase() === preferredHandle.toLowerCase())
    : pool;
  const botsToClean = targets.length > 0 ? targets : pool;

  await Promise.allSettled(
    botsToClean.map((bot) =>
      fetch(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/collaborators/${encodeURIComponent(bot.handle)}`,
        {
          method: 'DELETE',
          headers: {
            Accept: 'application/vnd.github.v3+json',
            Authorization: `Bearer ${bot.token}`,
          },
        }
      )
    )
  );

  return res.status(200).json({
    success: true,
    message: `GitGlow Bot cleanly left repository ${owner}/${repo}`,
  });
}

async function handleCreateCoauthoredPr(req: VercelRequest, res: VercelResponse) {
  const {
    owner,
    repo,
    userName,
    userEmail,
    userLogin,
    defaultBranch = 'main',
    botHandle: preferredHandle,
  } = req.body || {};

  if (!owner || !repo) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  const bots = getHealthyBots(preferredHandle);
  if (bots.length === 0) {
    return res.status(503).json({
      error: 'No healthy GitGlow companion bot is currently available. Use Friend / Guided mode.',
      fallbackRecommended: true,
    });
  }

  const guard = await checkPersistentBotUsage('pair', userLogin || owner);
  if (!guard.allowed) {
    return res.status(guard.status || 429).json({ error: guard.error });
  }

  let lastErr: { status: number; message: string } = {
    status: 503,
    message: 'All companion bots unavailable.',
  };

  for (const bot of bots) {
    const botToken = bot.token;
    const botUser = bot.handle;
    const botEmail = bot.email;
    const headers = {
      Accept: 'application/vnd.github.v3+json',
      Authorization: `Bearer ${botToken}`,
      'User-Agent': 'GitGlow-Collab',
      'Content-Type': 'application/json',
    };

    const trust = await checkAccountTrust(userLogin || owner, botToken);
    if (!trust.trusted) {
      return res.status(403).json({ error: trust.reason, fallbackRecommended: true });
    }

    const refRes = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodeURIComponent(defaultBranch)}`,
      { headers }
    );
    if (!refRes.ok) {
      if (shouldFailoverBot(refRes.status)) {
        markBotUnhealthy(botUser, refRes.status, 'resolve branch failed');
        lastErr = { status: refRes.status, message: `Bot @${botUser} unavailable, failing over` };
        continue;
      }
      maybeTripOnGitHubStatus(refRes.status);
      return res.status(refRes.status).json({ error: `Could not resolve branch refs/heads/${defaultBranch}` });
    }
    const refData = await refRes.json();
    const baseSha = refData.object.sha;

    const tpl = PAIR_TEMPLATE_POOL[Math.floor(Math.random() * PAIR_TEMPLATE_POOL.length)];
    const branchSuffix = `${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 89)}`;
    const pairBranch = `${tpl.branchPrefix}-${branchSuffix}`;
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
      if (shouldFailoverBot(branchRes.status, err.message)) {
        markBotUnhealthy(botUser, branchRes.status, err.message);
        lastErr = { status: branchRes.status, message: err.message || 'Bot failed over' };
        continue;
      }
      return res.status(branchRes.status).json({ error: err.message || 'Bot failed to create pair branch' });
    }

    const resolvedUserName = userName || userLogin || owner;
    const resolvedUserEmail = userEmail || `${owner}@users.noreply.github.com`;

    await sleepJitter(600, 1200);

    const file1Path = `${tpl.fileDir}/${tpl.userFilePrefix}-${branchSuffix}.md`;
    const file1Content = Buffer.from(
      `# Collaborative Notes\n\n- Author: @${owner}\n- Reviewer: @${botUser}\n- Updated: ${new Date().toISOString().slice(0, 10)}\n`
    ).toString('base64');
    const commit1Message = `${tpl.commit1Title}\n\nCo-authored-by: ${botUser} <${botEmail}>`;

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
      if (shouldFailoverBot(file1Res.status, err.message)) {
        markBotUnhealthy(botUser, file1Res.status, err.message);
        lastErr = { status: file1Res.status, message: err.message || 'Bot failed over' };
        continue;
      }
      return res.status(file1Res.status).json({ error: err.message || 'Failed to commit user pairing patch' });
    }

    await sleepJitter(600, 1200);

    const file2Path = `${tpl.fileDir}/${tpl.partnerFilePrefix}-${branchSuffix}.md`;
    const file2Content = Buffer.from(
      `# Review Checklist\n\n- Reviewed by: @${botUser}\n- Co-author: @${owner}\n- Date: ${new Date().toISOString().slice(0, 10)}\n`
    ).toString('base64');
    const commit2Message = `${tpl.commit2Title}\n\nCo-authored-by: ${resolvedUserName} <${resolvedUserEmail}>`;

    const file2Res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(file2Path)}`,
      {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: commit2Message,
          content: file2Content,
          branch: pairBranch,
          author: { name: botUser, email: botEmail },
          committer: { name: botUser, email: botEmail },
        }),
      }
    );

    if (!file2Res.ok) {
      const err = await file2Res.json().catch(() => ({}));
      if (shouldFailoverBot(file2Res.status, err.message)) {
        markBotUnhealthy(botUser, file2Res.status, err.message);
        lastErr = { status: file2Res.status, message: err.message || 'Bot failed over' };
        continue;
      }
      return res
        .status(file2Res.status)
        .json({ error: err.message || 'Failed to commit partner co-authored patch' });
    }

    await sleepJitter(500, 1000);

    const prRes = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/pulls`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: `${tpl.prTitlePrefix} (#${branchSuffix})`,
          head: pairBranch,
          base: defaultBranch,
          body: `### Collaborative Update\n\nChanges prepared with **@${owner}** and **@${botUser}**.\n\nCo-authored-by: ${resolvedUserName} <${resolvedUserEmail}>`,
        }),
      }
    );

    if (!prRes.ok) {
      const err = await prRes.json().catch(() => ({}));
      if (shouldFailoverBot(prRes.status, err.message)) {
        markBotUnhealthy(botUser, prRes.status, err.message);
        lastErr = { status: prRes.status, message: err.message || 'Bot failed over' };
        continue;
      }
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
      botHandle: botUser,
      botEmail,
      coAuthorName: resolvedUserName,
      coAuthorEmail: resolvedUserEmail,
    });
  }

  return res.status(lastErr.status).json({ error: lastErr.message, fallbackRecommended: true });
}

async function handleCreateGalaxyDiscussion(req: VercelRequest, res: VercelResponse) {
  const { topicIndex = 0, targetUsername = 'developer', botHandle: preferredHandle } = req.body || {};
  const bots = getHealthyBots(preferredHandle);
  if (bots.length === 0) {
    return res.status(503).json({
      error: 'No healthy GitGlow companion bot is currently available. Use Guided Community mode.',
      fallbackRecommended: true,
    });
  }

  const guard = await checkPersistentBotUsage('galaxy', targetUsername);
  if (!guard.allowed) {
    return res.status(guard.status || 429).json({ error: guard.error });
  }

  const hub = getCommunityHubConfig();
  const randomOffset = Math.floor(Math.random() * GALAXY_QUESTION_POOL.length);
  const selected = GALAXY_QUESTION_POOL[(Number(topicIndex) + randomOffset) % GALAXY_QUESTION_POOL.length];
  const discussionTitle = selected.title;

  let lastErr: { status: number; message: string } = {
    status: 503,
    message: 'Failed to create discussion with any companion bot.',
  };

  for (const bot of bots) {
    const trust = await checkAccountTrust(targetUsername, bot.token);
    if (!trust.trusted) {
      return res.status(403).json({ error: trust.reason, fallbackRecommended: true });
    }

    await sleepJitter(500, 1200);

    const gqlRes = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${bot.token}`,
        'User-Agent': 'GitGlow-Collab',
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
          repositoryId: hub.repoId,
          categoryId: hub.categoryId,
          title: discussionTitle,
          body: `${selected.body}\n\nLooking for practical patterns or edge cases to watch out for.`,
        },
      }),
    });

    const data = await gqlRes.json().catch(() => ({}));
    if (data.errors && data.errors.length > 0) {
      const msg = data.errors[0].message;
      if (shouldFailoverBot(gqlRes.status, msg)) {
        markBotUnhealthy(bot.handle, gqlRes.status || 403, msg);
        lastErr = { status: gqlRes.status || 403, message: msg };
        continue;
      }
      maybeTripOnGitHubStatus(gqlRes.status, msg);
      return res.status(400).json({ error: msg });
    }

    if (!gqlRes.ok) {
      if (shouldFailoverBot(gqlRes.status, data?.message)) {
        markBotUnhealthy(bot.handle, gqlRes.status, data?.message);
        lastErr = { status: gqlRes.status, message: data?.message || 'Bot unavailable' };
        continue;
      }
      return res.status(gqlRes.status).json({ error: data?.message || 'GitHub GraphQL error' });
    }

    const discussion = data.data?.createDiscussion?.discussion;
    return res.status(200).json({
      success: true,
      botHandle: bot.handle,
      communityRepoFullName: hub.fullName,
      discussionId: discussion.id,
      discussionNumber: discussion.number,
      discussionUrl: discussion.url,
      title: discussionTitle,
      body: selected.body,
      suggestedAnswer: selected.solution,
    });
  }

  return res.status(lastErr.status).json({ error: lastErr.message, fallbackRecommended: true });
}

async function handleMarkGalaxyAnswer(req: VercelRequest, res: VercelResponse) {
  const { commentId, botHandle: preferredHandle } = req.body || {};
  if (!commentId) {
    return res.status(400).json({ error: 'Missing required commentId' });
  }
  const cb = checkBotCircuitBreaker();
  if (!cb.allowed) {
    return res.status(cb.status || 503).json({ error: cb.error, fallbackRecommended: true });
  }

  const bots = getHealthyBots(preferredHandle);
  if (bots.length === 0) {
    return res.status(503).json({
      error: 'No healthy GitGlow companion bot is currently available.',
      fallbackRecommended: true,
    });
  }

  let lastErr: { status: number; message: string } = {
    status: 503,
    message: 'Failed to mark discussion answer.',
  };

  for (const bot of bots) {
    await sleepJitter(700, 1400);
    const gqlRes = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${bot.token}`,
        'User-Agent': 'GitGlow-Collab',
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

    const data = await gqlRes.json().catch(() => ({}));
    if (data.errors && data.errors.length > 0) {
      const msg = data.errors[0].message;
      if (shouldFailoverBot(gqlRes.status, msg)) {
        markBotUnhealthy(bot.handle, gqlRes.status || 403, msg);
        lastErr = { status: gqlRes.status || 403, message: msg };
        continue;
      }
      maybeTripOnGitHubStatus(gqlRes.status, msg);
      return res.status(400).json({ error: msg });
    }

    if (!gqlRes.ok) {
      if (shouldFailoverBot(gqlRes.status, data?.message)) {
        markBotUnhealthy(bot.handle, gqlRes.status, data?.message);
        lastErr = { status: gqlRes.status, message: data?.message || 'Bot unavailable' };
        continue;
      }
      return res.status(gqlRes.status).json({ error: data?.message || 'GitHub GraphQL error' });
    }

    return res.status(200).json({
      success: true,
      botHandle: bot.handle,
      isAnswer: data.data?.markDiscussionCommentAsAnswer?.discussion?.answer?.isAnswer ?? true,
    });
  }

  return res.status(lastErr.status).json({ error: lastErr.message, fallbackRecommended: true });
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
