import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';
import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import { Resend } from 'resend';

// Self-contained rate-limit, cooldown, and failover guardrails (no relative imports for Vercel ESM)
const DAY_MS = 24 * 60 * 60 * 1000;
const CIRCUIT_COOLDOWN_MS = 15 * 60 * 1000;
const REVOKED_COOLDOWN_MS = 6 * 60 * 60 * 1000;
const PER_BOT_MIN_GAP_MS = 1200;
const MAX_SLOT_WAIT_MS = 2500;
const IP_BURST_WINDOW_MS = 10 * 60 * 1000;
const IP_BURST_MAX_PER_WINDOW = 20;
const WAITLIST_WINDOW_MS = 10 * 60 * 1000;
const WAITLIST_MAX_PER_WINDOW = 5;
const TRUST_CACHE_TTL_MS = 60 * 60 * 1000;
const GALAXY_CLAIM_LEASE_MS = 2 * 60 * 1000;
const GALAXY_MAX_ATTEMPTS = 10;

// Default numeric noreply fallback for the primary public bot identity (zero-auth co-author trailer)
const DEFAULT_NOREPLY_EMAILS: Record<string, string> = {
  'gitglow-agent': '356865526+gitglow-agent@users.noreply.github.com',
};

const userUsageMap = new Map<string, number[]>();
const botDailyUsageMap = new Map<string, { date: string; count: number }>();
const botLastWriteAtMap = new Map<string, number>();
const ipBurstMap = new Map<string, number[]>();
const waitlistIpMap = new Map<string, number[]>();
const botCooldownUntilMap = new Map<string, number>();
const botCooldownStatusMap = new Map<string, number>();
const accountTrustCache = new Map<string, { trusted: boolean; reason?: string; checkedAt: number }>();
const adminAlertSentAtMap = new Map<string, number>();
const ADMIN_ALERT_COOLDOWN_MS = 6 * 60 * 60 * 1000;
const pendingAlertPromises: Promise<void>[] = [];

let pairRoundRobinCursor = 0;
let circuitBreakerUntil = 0;

function escapeAlertHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function queueAdminBotAlert(alertKey: string, subject: string, details: string): void {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const toEmail = (
    process.env.GITGLOW_ADMIN_ALERT_EMAIL ||
    process.env.ADMIN_ALERT_EMAIL ||
    'alerts@gitglow.in'
  ).trim();
  if (!resendKey || !toEmail) return;

  const now = Date.now();
  const lastMem = adminAlertSentAtMap.get(alertKey) || 0;
  if (now - lastMem < ADMIN_ALERT_COOLDOWN_MS) return;
  adminAlertSentAtMap.set(alertKey, now);

  const task = (async () => {
    try {
      // Cross-instance dedupe via Firestore when configured
      if (process.env.VITE_FIREBASE_PROJECT_ID) {
        try {
          const db = getServerDb();
          const safeDocId = alertKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
          const ref = db.collection('gitglow_bot_alerts').doc(safeDocId);
          const snap = await ref.get();
          const prevTs = snap.exists ? Number(snap.data()?.lastSentAtMs || 0) : 0;
          if (now - prevTs < ADMIN_ALERT_COOLDOWN_MS) return;
          await ref.set(
            {
              alertKey,
              subject,
              lastSentAtMs: now,
              lastSentAt: new Date(now).toISOString(),
            },
            { merge: true }
          );
        } catch {
          // If Firestore dedupe fails, still send alert using in-memory guard
        }
      }

      const resend = new Resend(resendKey);
      await resend.emails.send({
        from: process.env.GITGLOW_FROM_EMAIL || process.env.RESEND_FROM_EMAIL || 'GitGlow Alerts <alerts@gitglow.in>',
        to: toEmail,
        subject: `[GitGlow Alert] ${subject}`,
        html: `
          <div style="font-family:system-ui,sans-serif;line-height:1.5;color:#111827">
            <h2 style="margin:0 0 8px">GitGlow Bot Alert</h2>
            <p style="margin:0 0 12px"><strong>${escapeAlertHtml(subject)}</strong></p>
            <pre style="background:#f3f4f6;padding:12px;border-radius:8px;white-space:pre-wrap;font-size:13px">${escapeAlertHtml(details)}</pre>
            <p style="color:#6b7280;font-size:12px;margin-top:12px">Cooldown: max 1 alert per 6h for this issue (${escapeAlertHtml(alertKey)}).</p>
          </div>
        `,
      });
    } catch (err) {
      console.warn('[GitGlow Alert] Failed to send admin email:', (err as any)?.message || err);
    }
  })();

  pendingAlertPromises.push(task);
}

async function flushAdminAlerts(): Promise<void> {
  if (pendingAlertPromises.length === 0) return;
  const batch = pendingAlertPromises.splice(0, pendingAlertPromises.length);
  await Promise.race([
    Promise.allSettled(batch),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ]);
}

function markBotUnhealthy(botHandle: string, status: number, reason?: string): void {
  const key = (botHandle || 'default').toLowerCase();
  const durationMs = status === 401 ? REVOKED_COOLDOWN_MS : CIRCUIT_COOLDOWN_MS;
  botCooldownUntilMap.set(key, Date.now() + durationMs);
  botCooldownStatusMap.set(key, status);
  console.warn(`[GitGlow BotGuard] Bot @${key} marked unhealthy (${status}):`, reason || 'unavailable');
  queueAdminBotAlert(
    `bot:${key}:${status}`,
    `Bot @${key} marked unhealthy (${status})`,
    `Handle: @${key}\nStatus: ${status}\nCooldown: ${Math.round(durationMs / 60000)} minutes\nReason: ${reason || 'unavailable'}\nTime: ${new Date().toISOString()}`
  );
}

function isBotHealthy(botHandle: string): boolean {
  const key = (botHandle || 'default').toLowerCase();
  const until = botCooldownUntilMap.get(key) || 0;
  if (until > Date.now()) return false;
  if (until > 0) {
    botCooldownUntilMap.delete(key);
    botCooldownStatusMap.delete(key);
  }
  return true;
}

function isBotRevoked(botHandle: string): boolean {
  const key = (botHandle || 'default').toLowerCase();
  const until = botCooldownUntilMap.get(key) || 0;
  if (until <= Date.now()) return false;
  return botCooldownStatusMap.get(key) === 401;
}

function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  return (
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown'
  );
}

function getPerUserDailyLimit(kind: 'pair' | 'galaxy'): number {
  const envKey = kind === 'pair' ? 'GITGLOW_PER_USER_PAIR_DAILY_CAP' : 'GITGLOW_PER_USER_GALAXY_DAILY_CAP';
  const raw = Number(process.env[envKey]);
  if (Number.isFinite(raw) && raw > 0) return Math.floor(raw);
  // Default generous enough for 2 required items + retries without 24h lockouts after transient hiccups
  return 6;
}

function getOptionalPerBotDailyCap(): number {
  const raw = Number(process.env.GITGLOW_PER_BOT_DAILY_CAP);
  // Default 0 = no artificial daily cap; rely on real GitHub rate limits, bot rotation, and failover
  if (Number.isFinite(raw) && raw > 0) return Math.floor(raw);
  return 0;
}

function checkIpBurstLimit(kind: 'pair' | 'galaxy', ipRaw: string): { allowed: boolean; status?: number; error?: string } {
  const now = Date.now();
  const key = `${kind}:${(ipRaw || 'unknown').trim()}`;
  const recent = (ipBurstMap.get(key) || []).filter((ts) => now - ts < IP_BURST_WINDOW_MS);
  if (recent.length >= IP_BURST_MAX_PER_WINDOW) {
    return {
      allowed: false,
      status: 429,
      error: 'Too many requests from this network in a short window. Please wait a few minutes and try again.',
    };
  }
  recent.push(now);
  ipBurstMap.set(key, recent);
  return { allowed: true };
}

/**
 * Pace sequential writes per bot handle instead of rejecting callers with a fake 429 burst error.
 */
async function waitForBotSlot(botHandle: string): Promise<void> {
  const key = (botHandle || 'default').toLowerCase();
  const now = Date.now();
  const last = botLastWriteAtMap.get(key) || 0;
  const remaining = PER_BOT_MIN_GAP_MS - (now - last);
  if (remaining > 0) {
    const waitMs = Math.min(remaining, MAX_SLOT_WAIT_MS);
    botLastWriteAtMap.set(key, now + waitMs);
    await new Promise((resolve) => setTimeout(resolve, waitMs));
    return;
  }
  botLastWriteAtMap.set(key, now);
}

function checkBotCircuitBreaker(): { allowed: boolean; status?: number; error?: string } {
  const pool = getBotPool();
  const healthy = pool.filter((b) => isBotHealthy(b.handle));
  // Never trip globally while at least one healthy bot remains in the pool
  if (healthy.length > 0) {
    if (circuitBreakerUntil > 0 && circuitBreakerUntil <= Date.now()) {
      circuitBreakerUntil = 0;
    }
    return { allowed: true };
  }
  const now = Date.now();
  if (circuitBreakerUntil > now) {
    const minsLeft = Math.max(1, Math.ceil((circuitBreakerUntil - now) / 60000));
    return {
      allowed: false,
      status: 503,
      error: `Shared bot is cooling down (~${minsLeft} min left) to respect GitHub rate limits. You can run the Friend / Guided steps anytime.`,
    };
  }
  if (pool.length > 0 && healthy.length === 0) {
    return {
      allowed: false,
      status: 503,
      error: 'All companion bots are currently cooling down to respect GitHub rate limits. Use Friend / Guided mode or retry shortly.',
    };
  }
  return { allowed: true };
}

function isRateLimitSignal(status: number, message?: string, errorType?: string): boolean {
  if (status === 429) return true;
  if (errorType && String(errorType).toUpperCase() === 'RATE_LIMITED') return true;
  const lower = (message || '').toLowerCase();
  return (
    lower.includes('rate limit') ||
    lower.includes('secondary rate') ||
    lower.includes('abuse') ||
    lower.includes('submitted too quickly') ||
    lower.includes('too many requests')
  );
}

function maybeTripOnGitHubStatus(
  status: number,
  message?: string,
  botHandle?: string,
  errorType?: string
): void {
  if (!isRateLimitSignal(status, message, errorType)) return;
  if (botHandle) {
    markBotUnhealthy(botHandle, status === 401 ? 401 : status || 429, message);
  }
  const remainingHealthy = getBotPool().filter((b) => isBotHealthy(b.handle));
  if (remainingHealthy.length === 0) {
    circuitBreakerUntil = Date.now() + CIRCUIT_COOLDOWN_MS;
    console.warn('[GitGlow BotGuard] All bots cooling down; global circuit breaker tripped for 15 min:', message || status);
    queueAdminBotAlert(
      `circuit:${status}`,
      `All companion bots cooling down (${status})`,
      `Status: ${status}\nCooldown: 15 minutes\nMessage: ${message || 'Rate limit / secondary abuse trigger'}\nTime: ${new Date().toISOString()}`
    );
  }
}

/**
 * Read-only per-user 24h precheck. Usage is recorded ONLY after a GitHub write succeeds,
 * preventing failed bot attempts or failover retries from burning the user's quota.
 */
function checkMemoryUserQuota(
  kind: 'pair' | 'galaxy',
  userKeyRaw: string
): { allowed: boolean; status?: number; error?: string } {
  const now = Date.now();
  const cleanUser = (userKeyRaw || 'anonymous').trim().toLowerCase().replace(/^@/, '');
  const mapKey = `${kind}:${cleanUser}`;
  const maxAllowed = getPerUserDailyLimit(kind);
  const recent = (userUsageMap.get(mapKey) || []).filter((ts) => now - ts < DAY_MS);
  userUsageMap.set(mapKey, recent);

  if (recent.length >= maxAllowed) {
    return {
      allowed: false,
      status: 429,
      error:
        kind === 'pair'
          ? `Pair Extraordinaire bot limit reached (${maxAllowed} per 24h for @${cleanUser}). Use Friend / Guided mode for extra runs.`
          : `Galaxy Brain bot limit reached (${maxAllowed} discussions per 24h for @${cleanUser}). Use Friend / Guided mode for extra runs.`,
    };
  }
  return { allowed: true };
}

function recordMemoryUsage(kind: 'pair' | 'galaxy', userKeyRaw: string, botHandle?: string): void {
  const now = Date.now();
  const cleanUser = (userKeyRaw || 'anonymous').trim().toLowerCase().replace(/^@/, '');
  const mapKey = `${kind}:${cleanUser}`;
  const recent = (userUsageMap.get(mapKey) || []).filter((ts) => now - ts < DAY_MS);
  recent.push(now);
  userUsageMap.set(mapKey, recent);

  if (botHandle) {
    const today = new Date().toISOString().slice(0, 10);
    const botKey = botHandle.trim().toLowerCase();
    const prev = botDailyUsageMap.get(botKey);
    const count = prev && prev.date === today ? prev.count + 1 : 1;
    botDailyUsageMap.set(botKey, { date: today, count });
  }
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

const botNoreplyEmailCache = new Map<string, string>();
const NUMERIC_NOREPLY_RE = /^\d+\+[^@]+@users\.noreply\.github\.com$/i;

async function resolveBotNoreplyEmail(bot: BotIdentity): Promise<string> {
  const key = bot.handle.toLowerCase();
  const cached = botNoreplyEmailCache.get(key);
  if (cached) return cached;

  if (bot.email && NUMERIC_NOREPLY_RE.test(bot.email)) {
    botNoreplyEmailCache.set(key, bot.email);
    return bot.email;
  }

  const baseHeaders: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'GitGlow-Bot',
  };
  const authedHeaders = bot.token ? { ...baseHeaders, Authorization: `Bearer ${bot.token}` } : baseHeaders;

  let res = await fetch(`https://api.github.com/users/${encodeURIComponent(bot.handle)}`, {
    headers: authedHeaders,
  });
  // If the bot's own token is revoked/rate-limited, retry unauthenticated (public user profile needs no token)
  if (!res.ok && bot.token && (res.status === 401 || res.status === 403 || res.status === 429)) {
    res = await fetch(`https://api.github.com/users/${encodeURIComponent(bot.handle)}`, {
      headers: baseHeaders,
    });
  }
  if (!res.ok) {
    const knownDefault = DEFAULT_NOREPLY_EMAILS[key];
    if (knownDefault) {
      botNoreplyEmailCache.set(key, knownDefault);
      return knownDefault;
    }
    throw new Error(`Could not resolve numeric GitHub ID for bot @${bot.handle} (Status: ${res.status})`);
  }
  const user = await res.json();
  if (!user?.id) {
    const knownDefault = DEFAULT_NOREPLY_EMAILS[key];
    if (knownDefault) {
      botNoreplyEmailCache.set(key, knownDefault);
      return knownDefault;
    }
    throw new Error(`GitHub user @${bot.handle} response missing numeric id`);
  }
  const resolved = `${user.id}+${user.login || bot.handle}@users.noreply.github.com`;
  botNoreplyEmailCache.set(key, resolved);
  return resolved;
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
      email: emailRaw?.trim() || '',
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

function getHealthyBots(preferredHandle?: string, shuffle = false): BotIdentity[] {
  const pool = getBotPool().filter((b) => isBotHealthy(b.handle));
  if (preferredHandle) {
    const idx = pool.findIndex((b) => b.handle.toLowerCase() === preferredHandle.toLowerCase());
    if (idx > 0) {
      return [pool[idx], ...pool.slice(0, idx), ...pool.slice(idx + 1)];
    }
    return pool;
  }
  if (shuffle && pool.length > 1) {
    const copy = [...pool];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  return pool;
}

interface CommunityHubRepo {
  owner: string;
  name: string;
  fullName: string;
  repoId: string;
  categoryId: string;
}

const DEFAULT_COMMUNITY_REPOS: CommunityHubRepo[] = [
  {
    owner: 'GitGlow-Community',
    name: 'community-hub',
    fullName: 'GitGlow-Community/community-hub',
    repoId: 'R_kgDOWGt8Qg',
    categoryId: 'DIC_kwDOWGt8Qs4DMpZ_',
  },
  {
    owner: 'GitGlow-Community',
    name: 'ts-patterns',
    fullName: 'GitGlow-Community/ts-patterns',
    repoId: 'R_kgDOWGxysA',
    categoryId: 'DIC_kwDOWGxysM4DMptE',
  },
  {
    owner: 'GitGlow-Community',
    name: 'react-notes',
    fullName: 'GitGlow-Community/react-notes',
    repoId: 'R_kgDOWGxzPQ',
    categoryId: 'DIC_kwDOWGxzPc4DMptK',
  },
  {
    owner: 'GitGlow-Community',
    name: 'backend-tips',
    fullName: 'GitGlow-Community/backend-tips',
    repoId: 'R_kgDOWGx9hQ',
    categoryId: 'DIC_kwDOWGx9hc4DMpsy',
  },
];

function getCommunityHubPool(): CommunityHubRepo[] {
  if (process.env.GITGLOW_COMMUNITY_REPOS) {
    try {
      const parsed = JSON.parse(process.env.GITGLOW_COMMUNITY_REPOS);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .filter((r: any) => r?.owner && r?.name && r?.repoId && r?.categoryId)
          .map((r: any) => ({
            owner: String(r.owner).trim(),
            name: String(r.name).trim(),
            fullName: `${String(r.owner).trim()}/${String(r.name).trim()}`,
            repoId: String(r.repoId).trim(),
            categoryId: String(r.categoryId).trim(),
          }));
      }
    } catch (e) {
      console.warn('[GitGlow Bot] Invalid GITGLOW_COMMUNITY_REPOS JSON:', e);
    }
  }
  if (process.env.GITGLOW_COMMUNITY_REPO_OWNER && process.env.GITGLOW_COMMUNITY_REPO_ID) {
    const owner = process.env.GITGLOW_COMMUNITY_REPO_OWNER.trim();
    const name = (process.env.GITGLOW_COMMUNITY_REPO_NAME || 'community-hub').trim();
    return [
      {
        owner,
        name,
        fullName: `${owner}/${name}`,
        repoId: process.env.GITGLOW_COMMUNITY_REPO_ID.trim(),
        categoryId: (process.env.GITGLOW_COMMUNITY_CATEGORY_ID || 'DIC_kwDOWGt8Qs4DMpZ_').trim(),
      },
    ];
  }
  return DEFAULT_COMMUNITY_REPOS;
}

function getCommunityHubConfig(excludeRepos: string[] = []): CommunityHubRepo {
  const pool = getCommunityHubPool();
  const excluded = new Set(excludeRepos.map((r) => String(r || '').trim().toLowerCase()).filter(Boolean));
  const candidates = pool.filter((r) => !excluded.has(r.fullName.toLowerCase()));
  const activePool = candidates.length > 0 ? candidates : pool;
  return activePool[Math.floor(Math.random() * activePool.length)];
}

function shouldFailoverBot(status: number, message?: string, errorType?: string): boolean {
  if (status === 401 || status === 429) return true;
  if (isRateLimitSignal(status, message, errorType)) return true;
  if (status === 403) {
    const lower = (message || '').toLowerCase();
    return lower.includes('suspended') || lower.includes('blocked');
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

interface GalaxyQuestionItem {
  title: string;
  body: string;
  solution?: string;
  solutions?: string[];
}

const GALAXY_QUESTION_POOL: GalaxyQuestionItem[] = [
  {
    title: "How to resolve TypeScript 'Type is not assignable to type never' in generic conditional types?",
    body: 'I am writing a generic utility helper in TypeScript 5+ and running into `Type is not assignable to never` when filtering union types.\n\n```ts\ntype NonNullable<T> = T extends null | undefined ? never : T;\n```\n\nWhat is the standard and type-safe way to distribute unions or prevent unwanted never reduction?',
    solutions: [
      'In TypeScript, conditional types distribute over union types automatically when the type parameter is naked. Wrap both sides in square brackets (`[T] extends [never] ? true : false`) to prevent distribution, and enable `strictNullChecks: true` in tsconfig.',
      'When a naked type parameter hits `never`, distributive conditional types short-circuit and return `never`. Wrapping the check as `[T] extends [never]` disables distribution so the branch evaluates cleanly.',
      'This happens because TypeScript distributes over naked generic parameters, and `never` is an empty union. Tuple-wrap both sides (`[T] extends [U]`) whenever you want to compare the union as a whole.',
    ],
  },
  {
    title: 'What is the optimal caching strategy for TanStack Query v5 with React 19 Server Components?',
    body: 'With React 19 server components and TanStack Query v5, how should `staleTime` and `gcTime` be tuned to avoid duplicate network waterfalls during client hydration?',
    solutions: [
      "Set `staleTime: 60 * 1000` and `gcTime: 10 * 60 * 1000` on the QueryClient so hydrated queries aren't immediately refetched on mount, and pass `dehydrate(queryClient)` down from the server.",
      'To avoid hydration refetches in TanStack Query v5, configure a non-zero `staleTime` (e.g. 60s) and disable `refetchOnWindowFocus` for server-seeded queries.',
      'Keep `staleTime` above 0 (30–60s) when using `HydrationBoundary` with `dehydrate(queryClient)` — otherwise the client treats server-prefetched data as immediately stale and refetches.',
    ],
  },
  {
    title: 'How to prevent race conditions during asynchronous batch updates in Zustand 5?',
    body: 'When two asynchronous actions update the same nested Zustand store slice simultaneously, how do you ensure sequential consistency without corrupting localStorage persistence?',
    solutions: [
      'Always use functional state updates inside `set((state) => ({ ... }))` instead of reading `get()` beforehand. For multi-step async flows, serialize mutations through a lightweight promise queue.',
      'Avoid reading `get()` before an `await` and then calling `set(...)`. Use the updater form `set((prev) => ...)` so Zustand applies each patch against the latest committed state.',
      'Switch to functional updates `set((s) => ({ ...s, ... }))` for atomic merges, and guard overlapping async calls with an `AbortController` or per-key lock.',
    ],
  },
  {
    title: 'Why does PostgreSQL skip a B-tree index on ILIKE queries and how to fix it?',
    body: 'We have a standard B-tree index on `users(email)` but case-insensitive `ILIKE \'%foo%\'` queries still trigger a sequential scan on 2M rows. What is the recommended indexing approach?',
    solutions: [
      'Standard B-tree indexes cannot accelerate leading-wildcard `ILIKE` queries. Enable `pg_trgm` and create a GIN trigram index (`USING gin (email gin_trgm_ops)`).',
      'Leading `%` wildcards bypass B-tree ordering. Install `pg_trgm` (`CREATE EXTENSION IF NOT EXISTS pg_trgm`) and index the column with `gin_trgm_ops` for fast substring matches.',
      'For substring `ILIKE` searches, switch to a `pg_trgm` GIN index. If you only need prefix matches (`foo%`), a functional `LOWER(email) text_pattern_ops` B-tree index works without extensions.',
    ],
  },
  {
    title: 'Best practice for graceful shutdown of Node.js HTTP servers in containers?',
    body: 'During rolling deployments on Kubernetes/Docker, in-flight requests occasionally fail with 502s when SIGTERM arrives. How should connection draining be wired?',
    solutions: [
      'Listen for `SIGTERM`, call `server.close()` immediately to stop accepting new connections while finishing in-flight requests, close DB pools in the callback, and set a hard exit timer just under the pod grace period.',
      'Trap `SIGTERM`, mark your `/health` readiness probe unhealthy so the load balancer stops routing traffic, then drain `server.close()` and close database pools cleanly.',
      'In containerized Node services, call `server.close()` on `SIGTERM` (plus close idle keep-alive sockets if needed) and add a 25s fallback `process.exit(1)` below Kubernetes’s 30s termination grace period.',
    ],
  },
  {
    title: 'When should CSS `content-visibility: auto` be used for long lists vs virtualization?',
    body: 'For a feed with 300–500 variable-height cards, is `content-visibility: auto` enough or is DOM virtualization still necessary?',
    solutions: [
      'Up to ~500 medium cards, `content-visibility: auto` paired with `contain-intrinsic-size` skips layout and paint for offscreen items with zero JS overhead. Beyond ~1,000+ interactive nodes, virtualization is still better.',
      'For 300–500 items, `content-visibility: auto` + `contain-intrinsic-size` usually solves rendering lag without virtualization complexity. Only reach for windowing when DOM node count hurts memory.',
      'Use `content-visibility: auto` first for variable-height feeds under ~500 cards — it avoids scroll-jump math completely while cutting offscreen paint cost.',
    ],
  },
  {
    title: 'How to safely rotate JWT refresh tokens without breaking concurrent tabs?',
    body: 'With refresh token rotation enabled, two open browser tabs sometimes fire `/refresh` simultaneously, causing the second request to trigger reuse detection and log the user out.',
    solutions: [
      'Add a short 5–10s grace window on the server for the previous refresh token hash, or coordinate refreshes on the client with `navigator.locks.request("auth_refresh", ...)` so only one tab rotates at a time.',
      'Use the Web Locks API (`navigator.locks.request`) on the client to serialize `/refresh` calls across tabs, and keep a brief leeway window on the backend for concurrent retries.',
      'Broadcast the new token across tabs via `BroadcastChannel` or `storage` events after acquiring a `navigator.locks` lock so two tabs never race the same refresh token.',
    ],
  },
  {
    title: 'Why do GitHub Actions matrix jobs re-download dependencies despite `actions/cache`?',
    body: 'Our CI workflow uses `actions/cache@v4` with `hashFiles("package-lock.json")`, yet matrix OS runners occasionally miss the cache. What causes this?',
    solutions: [
      'Include `${{ runner.os }}-${{ matrix.node }}` in the cache key prefix and remember that caches created on feature branches are isolated from other branches until `main` writes a baseline cache.',
      'Make sure the cache key scopes by `runner.os` and Node version, and seed the cache from `main` — PR branches can read `main` caches but cannot share caches with unrelated PRs.',
      'Check two things: scope the key with `runner.os` so Linux/Windows runners don’t collide, and ensure `main` has at least one successful run to populate the base cache.',
    ],
  },
  {
    title: 'How to avoid hydration mismatches with `localStorage` state in React?',
    body: 'Reading `localStorage` inside `useState` causes SSR/CSR mismatch warnings. What is the cleanest pattern without a visible flash?',
    solutions: [
      'Initialize state with a deterministic default on both server and first client render, hydrate in `useEffect` (or `useSyncExternalStore` with `getServerSnapshot`), and apply pre-paint theme styles via a tiny inline `<head>` script.',
      'Never read `localStorage` during the initial render pass. Use `useSyncExternalStore` (with a safe `getServerSnapshot`) or `useEffect` after mount, and handle critical background colors in `index.html` `<head>`.',
      'Keep the first client render identical to the SSR HTML, then sync `localStorage` in `useEffect`. For theme/dark mode, set `document.documentElement` styles synchronously in `<head>` before React mounts.',
    ],
  },
  {
    title: 'How to structure idempotency keys for webhook and payment APIs?',
    body: 'Clients occasionally retry POST mutations on flaky mobile networks. How should idempotency keys be stored and scoped?',
    solutions: [
      'Accept an `Idempotency-Key` header (UUIDv4), store `(tenant_id, endpoint, key) -> { request_hash, status, response_body }` with a 24h TTL, return `409/422` if the payload hash differs, and replay the stored response on retries.',
      'Scope idempotency records by `(user_or_tenant, route, key)` in Redis/DB, verify the request body SHA-256 matches on retry, and return the cached status + body without re-executing side effects.',
      'Require a client-generated UUID in `Idempotency-Key`, persist the response alongside a hash of the request payload, and reject mismatched payload reuse with `422`.',
    ],
  },
  {
    title: 'How does `satisfies` in TypeScript differ from `: Type` annotations?',
    body: 'When defining config maps or theme objects, when should `satisfies` be preferred over explicit type annotations?',
    solutions: [
      'Use `satisfies` when you want compile-time validation against a contract while preserving the narrowest literal types of the object properties.',
      '`: Type` widens properties to the annotated type, whereas `satisfies Type` checks compatibility without losing exact literal keys or union inference.',
      'Prefer `satisfies` for config objects where autocomplete and downstream type narrowing need the exact literal values rather than a broad interface.',
    ],
  },
  {
    title: 'Best way to debounce search inputs in React without stale closures?',
    body: 'Using `setTimeout` inside `useEffect` sometimes fires with old filter state. How do you keep debounced queries clean?',
    solutions: [
      'Store the debounced query in state via `useEffect` cleanup (`clearTimeout`), and pass the debounced value directly into your data-fetching key.',
      'Keep raw `input` and `debouncedInput` separate: update `debouncedInput` inside a `useEffect` with `clearTimeout` cleanup so effects only depend on `debouncedInput`.',
      'Avoid mutating a shared timer ref with stale state; let `useEffect` schedule and cancel the timeout cleanly whenever `query` changes.',
    ],
  },
  {
    title: 'How to avoid N+1 queries in GraphQL resolvers without heavy frameworks?',
    body: 'Nested list fields are triggering dozens of identical SQL queries per request. What is the lightest fix?',
    solutions: [
      'Batch child IDs per request tick using DataLoader (or a request-scoped Map cache) and resolve with a single `WHERE id = ANY($1)` query.',
      'Create a per-request DataLoader instance in your GraphQL context so all `user(id)` resolver calls within one tick coalesce into a single batched SQL lookup.',
      'Collect parent IDs at the field-resolver level with a microtask batcher and run one `IN (...)` / `ANY($1)` query instead of firing one query per row.',
    ],
  },
  {
    title: 'Why do Docker builds invalidate `npm ci` cache when editing README.md?',
    body: 'Even a documentation edit forces our container build to reinstall all npm dependencies.',
    solutions: [
      'Copy `package.json` and `package-lock.json` first, run `npm ci`, and only then `COPY . .` so source/doc edits never bust the dependency layer.',
      'Separate dependency installation from source copying in your `Dockerfile` — `COPY package*.json ./` + `RUN npm ci` before `COPY . .`.',
      'Also add `README.md` and `.git` to `.dockerignore` and copy lockfiles before app source so Docker reuses the cached `node_modules` layer.',
    ],
  },
  {
    title: 'How to safely handle `JSON.parse` on untrusted localStorage data?',
    body: 'Corrupted or schema-migrated `localStorage` entries occasionally throw on startup and crash the app.',
    solutions: [
      'Wrap `JSON.parse` in `try/catch`, validate required fields (or parse with Zod), and fall back to a clean default state on mismatch.',
      'Never trust `localStorage.getItem` directly — parse inside `try/catch`, check shape/version, and reset corrupted keys to safe defaults.',
      'Use a small `safeJsonParse(raw, fallback)` helper with runtime schema validation so malformed browser storage never crashes hydration.',
    ],
  },
  {
    title: 'Difference between `AbortController` and `Promise.race` for fetch timeouts?',
    body: 'Using `Promise.race` leaves the underlying HTTP connection open after timeout. How do we cancel it properly?',
    solutions: [
      'Pass `AbortSignal.timeout(ms)` (or an `AbortController` signal) directly to `fetch(url, { signal })` so the browser/runtime aborts the socket.',
      '`Promise.race` only ignores the result; `AbortController` / `AbortSignal.timeout(ms)` actually cancels the underlying network request and frees resources.',
      'Always wire `signal: AbortSignal.timeout(5000)` into `fetch` options so timed-out requests don’t keep sockets open in the background.',
    ],
  },
  {
    title: 'How to type exhaustive `switch` statements over discriminated unions in TS?',
    body: 'When adding a new union member, we want TypeScript to fail the build at every unhandled `switch`.',
    solutions: [
      'Assign the `default` branch to `const _exhaustive: never = value;` so any unhandled variant triggers a compile error.',
      'Add a `default: { const check: never = action; return check; }` guard — TypeScript will immediately flag any missing union case.',
      'Use a tiny `assertNever(x: never): never` helper in the `default` case so adding a new union member breaks the build until handled.',
    ],
  },
  {
    title: 'When to use `useTransition` vs `useDeferredValue` in React 18/19?',
    body: 'Filtering a large table feels sluggish on keystrokes. Which hook fits better when we own the state setter vs receiving a prop?',
    solutions: [
      'Use `useTransition` when wrapping your own `setState` update, and `useDeferredValue` when smoothing a value passed down as props.',
      'If you control the state setter, wrap the heavy update in `startTransition`; if you only receive a prop from a parent, derive a lagged copy with `useDeferredValue`.',
      '`useTransition` marks a state transition you trigger as non-urgent, while `useDeferredValue` defers re-rendering an expensive subtree fed by an incoming value.',
    ],
  },
  {
    title: 'How to prevent CORS preflight bottlenecks on high-traffic APIs?',
    body: 'Every `POST` from the web app triggers an extra `OPTIONS` preflight roundtrip.',
    solutions: [
      'Return `Access-Control-Max-Age: 86400` on `OPTIONS` responses so browsers cache the preflight approval for 24 hours.',
      'Set `Access-Control-Max-Age` (e.g. `86400` seconds) on preflight responses, or serve API routes on the same origin to eliminate preflights altogether.',
      'Cache CORS preflight responses with `Access-Control-Max-Age: 86400` so repeat `POST` calls skip the `OPTIONS` roundtrip.',
    ],
  },
  {
    title: 'Why does `git rebase` sometimes create duplicate commits after a squash merge?',
    body: 'After merging a PR with squash, rebasing a stacked branch replays already-merged commits with conflicts.',
    solutions: [
      'Use `git rebase --onto main <old-base-sha> <branch>` to replay only the commits that belong to the stacked branch.',
      'Because squash-merge creates a brand-new commit SHA on `main`, `git rebase` doesn’t recognize the old commits — run `git rebase --onto main <old-parent> <branch>` instead.',
      'Skip the already-squashed commits explicitly with `git rebase --onto origin/main <base-branch> <feature-branch>`.',
    ],
  },
  {
    title: 'How to enforce CSP headers without breaking inline Vite/React styles?',
    body: 'Strict `style-src \'self\'` blocks third-party widget styles or dynamic motion transforms.',
    solutions: [
      'Prefer CSS classes/variables over inline style tags, use nonces for trusted inline scripts, and audit `connect-src` / `img-src` explicitly.',
      'Move static styles into external CSS chunks, use CSP nonces for any required inline `<script>`, and keep `connect-src` restricted to known API origins.',
      'Avoid `unsafe-eval` in production CSP, use CSS custom properties instead of injected `<style>` blocks, and whitelist only exact CDN/API domains.',
    ],
  },
  {
    title: 'Best practice for indexing JSONB columns in PostgreSQL?',
    body: 'Queries using `@>` on a `metadata` JSONB column are slowing down as the table grows.',
    solutions: [
      'Create a GIN index (`CREATE INDEX idx_meta_gin ON events USING gin (metadata jsonb_path_ops);`) for fast containment queries.',
      'Use `gin (metadata jsonb_path_ops)` for `@>` containment filters — it’s smaller and faster than the default GIN operator class.',
      'For frequent `@>` lookups on JSONB, add a GIN index with `jsonb_path_ops`; for a single hot key, an expression B-tree index on `(metadata->>\'key\')` is even leaner.',
    ],
  },
  {
    title: 'How to handle timezone-safe date comparisons in JavaScript?',
    body: 'Comparing `new Date("2026-12-04")` with local midnight causes off-by-one day bugs across timezones.',
    solutions: [
      'Store and compare UTC ISO strings (`toISOString().slice(0, 10)`) for date-only keys, and format in the user timezone only at render time.',
      'Never mix `new Date("YYYY-MM-DD")` (parsed as UTC) with local `setHours(0,0,0,0)`. Compare `YYYY-MM-DD` strings in UTC and localize only in the UI.',
      'Use UTC date keys (`new Date().toISOString().slice(0, 10)`) for backend buckets and daily limits so server and client never drift by a day.',
    ],
  },
  {
    title: 'Why do Tailwind v4 arbitrary colors sometimes fail inside dynamic template strings?',
    body: 'Building class names like ``bg-[${color}]`` works in dev sometimes but disappears in production.',
    solutions: [
      'Never construct Tailwind classes dynamically; map variants to complete static class strings or bind CSS custom properties via `style`.',
      'Tailwind’s static scanner only extracts full class literals from source files. Use a lookup object of complete classes or pass dynamic values via `style={{ color }}`.',
      'Replace string interpolation like ``bg-[${c}]`` with a `Record<Variant, string>` map of full class names so Purge/Vite keeps them in production.',
    ],
  },
  {
    title: 'How to detect memory leaks from uncleaned `EventSource` or `WebSocket` listeners?',
    body: 'Switching routes repeatedly increases heap usage steadily in Chrome DevTools.',
    solutions: [
      'Always return a cleanup function from `useEffect` that calls `ws.close()` / `removeEventListener` and removes pending timers.',
      'Record a Heap Snapshot before and after 5 route transitions in DevTools; any retained `WebSocket` or `EventSource` points to a missing `useEffect` cleanup.',
      'Tear down sockets, `AbortController`s, and `window` listeners in the `useEffect` return callback so unmounted routes don’t pin closures in memory.',
    ],
  },
  {
    title: 'What is the cleanest way to validate environment variables at server startup?',
    body: 'Missing `.env` keys often fail silently until a specific endpoint is hit in production.',
    solutions: [
      'Parse `process.env` once at boot with a schema validator (like Zod) and fail fast with clear missing-key diagnostics.',
      'Centralize env parsing in a single `env.ts` module using `z.object(...)` so missing or malformed variables throw immediately on startup.',
      'Validate required env vars at module init and log exact missing key names (never values) before accepting traffic.',
    ],
  },
  {
    title: 'How to prevent double-submit on payment or mutation buttons?',
    body: 'Users on slow connections occasionally tap a submit button twice before the modal closes.',
    solutions: [
      'Disable the button immediately using a synchronous `useRef` lock (plus `isSubmitting` state) and enforce idempotency on the server.',
      'React state updates are async, so pair `disabled={isSubmitting}` with a synchronous `inFlightRef.current` guard and an idempotency key on the API.',
      'Guard the click handler with a `useRef` boolean before awaiting anything, and deduplicate duplicate requests server-side.',
    ],
  },
  {
    title: 'When should you use `Map` instead of a plain JS object `{}`?',
    body: 'For an in-memory cache with frequent insertions and deletions, is `Map` measurably better?',
    solutions: [
      'Yes — `Map` avoids prototype-key collisions (`__proto__`, `constructor`), preserves insertion order, has O(1) `.size`, and optimizes frequent deletes.',
      'Use `Map` for dynamic key-value caches: it’s safer against prototype pollution, supports non-string keys, and handles frequent `set`/`delete` churn better than `{}`.',
      'For caches or frequency counters with arbitrary user keys, `Map` prevents `toString`/`__proto__` bugs and gives O(1) `.size` lookups.',
    ],
  },
  {
    title: 'How to keep Zustand `persist` migrations backwards-compatible?',
    body: 'Adding a new required nested field in a store update breaks users who have older localStorage snapshots.',
    solutions: [
      'Increment `version` in `persist` config and implement `migrate(persisted, version)` to backfill defaults for missing fields.',
      'Bump the `version` number in Zustand `persist` and write a `migrate` function that safely merges defaults for any keys added since the previous version.',
      'Always provide defensive defaults in `migrate(state, version)` and `onRehydrateStorage` so returning users with older `localStorage` data never crash.',
    ],
  },
  {
    title: 'How to debug `403` secondary rate limits from the GitHub REST API?',
    body: 'We are well below 5,000 req/hr, yet GitHub occasionally returns 403 secondary rate limit on concurrent writes.',
    solutions: [
      'Serialize mutating requests per token, add 500–1500ms jitter between writes, honor `Retry-After`, and always send a descriptive `User-Agent`.',
      'Secondary rate limits trigger on concurrent bursts rather than hourly quota. Add short jitter between `POST`/`PUT` calls and trip a cooldown when `403`/`429` appears.',
      'Avoid parallelizing write mutations on the same token; queue them sequentially with 500–1500ms spacing and respect `Retry-After` headers.',
    ],
  },
  {
    title: 'How to split large vendor chunks in Vite without circular dependency warnings?',
    body: 'A single 2MB bundle slows down initial mobile load. How should `manualChunks` be structured?',
    solutions: [
      'Use route-level `React.lazy()` for heavy pages/modals first (e.g., PDF/canvas libs) before tuning `manualChunks` for stable vendor libs.',
      'Lazy-load heavy admin/editor routes with `React.lazy()` first; that cuts initial mobile JS far more safely than aggressive `manualChunks` splitting.',
      'Keep `manualChunks` simple (e.g., `react`, `firebase`) and split heavy feature modules at the router boundary with dynamic `import()`.',
    ],
  },
  {
    title: 'Best way to test webhook signature verification locally?',
    body: 'Stripe/GitHub webhooks fail signature checks when body parsers pre-parse JSON.',
    solutions: [
      'Read the raw `Buffer` before `JSON.parse`, verify HMAC with `crypto.timingSafeEqual`, and use the provider CLI to forward signed test events.',
      'Ensure your webhook route reads the raw unparsed body stream — any whitespace/key-order change from `JSON.stringify` breaks HMAC verification.',
      'Use `crypto.timingSafeEqual` against the raw request `Buffer` and forward real signed test payloads via the provider’s local CLI.',
    ],
  },
  {
    title: 'How to prevent layout shift (CLS) when loading custom web fonts?',
    body: 'Text visibly jumps when `Inter` or `Space Grotesk` finishes downloading.',
    solutions: [
      'Self-host WOFF2 subsets (`@fontsource`), use `font-display: swap`, and preload critical weights in `<head>`.',
      'Bundle only needed WOFF2 weights via `@fontsource`, set `font-display: swap`, and keep fallback font metrics close to your web font.',
      'Preload your primary above-the-fold WOFF2 font in `index.html` so it arrives before first paint and avoids CLS.',
    ],
  },
  {
    title: 'How to safely run Firestore transactions for atomic counters?',
    body: 'Two concurrent API requests reading and incrementing a counter occasionally overwrite each other.',
    solutions: [
      'Use `db.runTransaction` (reading inside `tx.get` and writing via `tx.set`/`tx.update`) or `FieldValue.increment(1)`.',
      'Never do `getDoc` followed by `setDoc` outside a transaction — wrap both inside `db.runTransaction` so Firestore retries on contention.',
      'For simple counters, `FieldValue.increment(1)` is atomic; for cap checks + increment together, use `db.runTransaction`.',
    ],
  },
  {
    title: 'Why does `structuredClone` fail on objects containing functions or DOM nodes?',
    body: 'Calling `structuredClone(state)` throws `DataCloneError` on certain React/browser objects.',
    solutions: [
      '`structuredClone` only supports serializable data; clone only plain data slices or strip non-serializable refs before cloning.',
      'Functions, Symbols, and DOM elements are not structured-cloneable — keep them out of state objects you pass to `structuredClone`.',
      'Only pass plain JSON-like data (plus `Date`/`Map`/`Set`) to `structuredClone`, or copy state slices explicitly with object spread.',
    ],
  },
  {
    title: 'How to keep mobile touch targets accessible without bloating desktop UI?',
    body: 'Icon buttons look great at 28px on desktop but are hard to tap on mobile.',
    solutions: [
      'Use responsive sizing (`h-11 sm:h-8`) or expand the hit area with padding while keeping the inner icon compact.',
      'Apply `min-h-[44px] sm:min-h-0` on mobile interactive controls so touch targets meet WCAG guidelines while desktop stays compact.',
      'Keep the visual icon 16px, but give the `<button>` `h-11 sm:h-8` padding on small viewports for comfortable tapping.',
    ],
  },
  {
    title: 'What causes `ERR_MODULE_NOT_FOUND` in Vercel Serverless Functions with ESM?',
    body: 'Code runs locally under `tsx`, but crashes in Vercel production with `FUNCTION_INVOCATION_FAILED`.',
    solutions: [
      'In `"type": "module"` projects, avoid extensionless cross-directory `.ts` imports in `api/` or include explicit `.js` extensions / self-contained handlers.',
      'Vercel’s Node ESM runtime requires explicit extensions or self-contained `api/` files — `tsx` resolves extensionless `.ts` imports locally, masking the issue.',
      'Keep serverless handlers in `api/` self-contained (or use explicit `.js` import specifiers) when `package.json` sets `"type": "module"`.',
    ],
  },
  {
    title: 'How to prevent `useEffect` infinite loops when passing callback props?',
    body: 'Adding a parent callback to a `useEffect` dependency array re-runs the effect on every render.',
    solutions: [
      'Wrap the callback in `useCallback` at the source, or store the latest callback in a `useRef` if the effect should only run on mount.',
      'Memoize the parent handler with `useCallback`, or keep a `callbackRef.current = onChange` inside the child so the effect doesn’t re-fire.',
      'If the effect only needs to run once on mount, store the latest prop callback in a `useRef` instead of putting it in the dependency array.',
    ],
  },
  {
    title: 'How to design a clean circuit breaker for flaky third-party APIs?',
    body: 'When an upstream API goes down, retrying every request wastes latency and quota.',
    solutions: [
      'Track failure timestamps/codes (`401/429/5xx`), open the circuit for a cooldown window (e.g., 15 min), and immediately return a graceful fallback.',
      'Store a `cooldownUntil` timestamp on upstream `401`/`429` errors; while active, short-circuit immediately to your fallback UI instead of hammering the API.',
      'Combine per-endpoint cooldowns with automatic failover to a secondary provider or guided manual mode so users never see raw 500s.',
    ],
  },
  {
    title: 'How to handle `SameSite` and OAuth popup flows across custom domains?',
    body: 'Logging in on `www.example.com` does not carry over to `example.com`.',
    solutions: [
      'Pick one canonical domain with a 301 redirect and register both apex and `www` in your OAuth provider / Firebase Authorized Domains.',
      '`localStorage` and IndexedDB are strictly per-origin (`www` != apex). Redirect one to the other with a 301 so auth state always lives on one host.',
      'Enforce a single canonical host (e.g., `www` → apex) and add both origins to Firebase Authorized Domains during transition.',
    ],
  },
  {
    title: 'Why is `crypto.randomUUID()` preferred over `Math.random()` for IDs?',
    body: 'Using `Math.random().toString(36)` occasionally collides under concurrent serverless bursts.',
    solutions: [
      '`crypto.randomUUID()` uses a CSPRNG (122 bits of entropy) and is natively available in Node 19+ and modern browsers.',
      '`Math.random()` isn’t cryptographically random and has a small state space; `crypto.randomUUID()` is built-in, fast, and collision-resistant.',
      'Use `crypto.randomUUID()` for request/correlation IDs — zero dependencies and safe under high concurrency.',
    ],
  },
  {
    title: 'How to optimize `Promise.all` when only some tasks are allowed to fail?',
    body: 'One failing cleanup API call aborts the whole `Promise.all` batch.',
    solutions: [
      'Use `Promise.allSettled` for non-critical cleanup tasks so every item runs independently without failing the main request.',
      '`Promise.all` short-circuits on the first rejection; switch to `Promise.allSettled` when you want best-effort execution across all items.',
      'Wrap non-fatal side effects in `Promise.allSettled` and inspect `status === "rejected"` only for logging.',
    ],
  },
  {
    title: 'How to prevent Open Redirect vulnerabilities in `redirect` query params?',
    body: 'An auth callback reads `?next=...` and redirects after login.',
    solutions: [
      'Validate that `next` starts with a single `/` (and not `//` or `http:`) before passing it to `navigate()` or `Location`.',
      'Check `next.startsWith("/") && !next.startsWith("//")` so attackers can’t craft `?next=//evil.com` or `?next=https://evil.com`.',
      'Restrict redirect targets to an allowlist of internal paths or verify `new URL(next, origin).origin === origin`.',
    ],
  },
  {
    title: 'Best practice for caching public API responses on Vercel Edge?',
    body: 'We want fresh data for users while protecting upstream APIs from traffic spikes.',
    solutions: [
      'Set `Cache-Control: s-maxage=120, stale-while-revalidate=300` on GET responses so Vercel CDN serves cached hits and refreshes in the background.',
      'Use `s-maxage` + `stale-while-revalidate` on public GET endpoints so edge nodes absorb spikes without hitting your origin on every request.',
      'Pair short `s-maxage` (60–120s) with `stale-while-revalidate` so users get instant edge responses while data stays reasonably fresh.',
    ],
  },
  {
    title: 'How to keep TypeScript `strict: true` happy with `catch (err)`?',
    body: 'Accessing `err.message` inside `catch` fails because `err` is `unknown` in strict TS.',
    solutions: [
      'Use a small type guard (`err instanceof Error ? err.message : String(err)`) instead of casting everything to `any`.',
      'Write a `toErrorMessage(err: unknown)` helper that checks `err instanceof Error` and falls back to `String(err)` cleanly.',
      'Narrow `unknown` in `catch` blocks with `err instanceof Error` — it keeps `strict` mode intact and handles non-Error throws safely.',
    ],
  },
  {
    title: 'How to avoid flash of wrong theme (FOUC) on dark-mode SPAs?',
    body: 'Users see a brief white flash before the React bundle mounts and applies dark classes.',
    solutions: [
      'Add a tiny synchronous inline `<script>` in `index.html` `<head>` that sets `document.documentElement.style.backgroundColor` before first paint.',
      'Set the dark background color synchronously in `<head>` before any CSS/JS loads, and match it on your root React wrapper.',
      'Inline a 5-line `<head>` script checking the route/theme preference so the browser paints `#0a0e14` on frame 1.',
    ],
  },
  {
    title: 'When should you use `React.memo` vs simply lifting state down?',
    body: 'Typing in a search input re-renders an entire heavy list below it.',
    solutions: [
      'Move the input state into a smaller child component first; reach for `React.memo` only when profiling proves props are stable and rendering is costly.',
      'Isolate fast-changing input state in its own leaf component — that eliminates parent re-renders without `React.memo` overhead.',
      'Colocate state closer to where it’s used first; `React.memo` is only needed when a parent genuinely must own state above an expensive subtree.',
    ],
  },
  {
    title: 'How to safely clean up old feature branches in a busy repo?',
    body: 'Dozens of merged branches clutter `git branch -r`.',
    solutions: [
      'Enable "Automatically delete head branches" in GitHub repo settings and run `git fetch --prune` locally.',
      'Turn on auto-delete head branches on merge in GitHub Settings, and prune stale local tracking refs with `git remote prune origin`.',
      'Use GitHub’s "Automatically delete head branches" setting so merged PR branches are cleaned up automatically.',
    ],
  },
  {
    title: 'How to structure structured logging in serverless functions?',
    body: 'Plain `console.log` strings are hard to filter in production logs.',
    solutions: [
      'Log compact JSON objects with `{ event, status, durationMs, requestId }` so log drains can index and alert on error codes.',
      'Emit single-line `JSON.stringify({ level, event, status, ms })` logs instead of interpolated strings for easy filtering in Vercel Logs.',
      'Standardize on structured JSON log lines with consistent `event` and `status` fields (and never log tokens or secrets).',
    ],
  },
  {
    title: 'How to prevent accidental PII leaks in client-side analytics?',
    body: 'Auto-capture tools sometimes record emails or tokens from URLs or inputs.',
    solutions: [
      'Mask sensitive inputs, strip query tokens before pageview capture, and send only anonymized/hashed identifiers in custom events.',
      'Disable auto-capture on auth/form inputs, scrub `?token=` / `?secret=` query params, and only track non-PII funnel event names.',
      'Audit analytics payloads so only event names and coarse metadata (never emails, tokens, or raw URLs with secrets) are sent.',
    ],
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
  const cacheKey = username.trim().toLowerCase().replace(/^@/, '');
  const cached = accountTrustCache.get(cacheKey);
  if (cached && Date.now() - cached.checkedAt < TRUST_CACHE_TTL_MS) {
    return { trusted: cached.trusted, reason: cached.reason };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(cacheKey)}`, {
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
      const result = {
        trusted: false,
        reason:
          'New GitHub accounts (< 7 days old with 0 public repos) should use Friend / Guided mode first to avoid automated spam flags.',
      };
      accountTrustCache.set(cacheKey, { ...result, checkedAt: Date.now() });
      return result;
    }
    accountTrustCache.set(cacheKey, { trusted: true, checkedAt: Date.now() });
    return { trusted: true };
  } catch {
    return { trusted: true };
  }
}

/**
 * Read-only precheck for per-user 24h quota (anti-abuse only).
 * Never mutates counters before a GitHub mutation actually succeeds.
 */
async function checkUserBotQuota(
  kind: 'pair' | 'galaxy',
  userKeyRaw: string
): Promise<{ allowed: boolean; status?: number; error?: string }> {
  const mem = checkMemoryUserQuota(kind, userKeyRaw);
  if (!mem.allowed) return mem;

  if (!process.env.VITE_FIREBASE_PROJECT_ID) {
    return { allowed: true };
  }

  try {
    const db = getServerDb();
    const cleanUser = (userKeyRaw || 'anonymous').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const today = new Date().toISOString().slice(0, 10);
    const maxAllowed = getPerUserDailyLimit(kind);
    const docRef = db.collection('gitglow_bot_usage').doc(`${today}__${kind}__${cleanUser}`);
    const snap = await docRef.get();
    const count = snap.exists ? Number(snap.data()?.count || 0) : 0;
    if (count >= maxAllowed) {
      return {
        allowed: false,
        status: 429,
        error:
          kind === 'pair'
            ? `Pair Extraordinaire bot limit reached (${maxAllowed} per 24h for @${cleanUser}). Use Friend / Guided mode for extra runs.`
            : `Galaxy Brain bot limit reached (${maxAllowed} discussions per 24h for @${cleanUser}). Use Friend / Guided mode for extra runs.`,
      };
    }
    return { allowed: true };
  } catch (err) {
    console.warn('[GitGlow BotGuard] Firestore user precheck unavailable, using in-memory guard:', (err as any)?.message || err);
    queueAdminBotAlert(
      'firestore-ratelimit-error',
      'Firestore rate-limit precheck degraded (using in-memory guard)',
      `Error: ${(err as any)?.message || String(err)}\nTime: ${new Date().toISOString()}`
    );
    return { allowed: true };
  }
}

/**
 * Optional per-bot daily cap check (active only when GITGLOW_PER_BOT_DAILY_CAP > 0).
 * Returning allowed=false skips ONLY this bot so the caller fails over to the next healthy bot.
 */
async function checkSingleBotCap(botHandle: string): Promise<{ allowed: boolean; error?: string }> {
  const cap = getOptionalPerBotDailyCap();
  if (cap <= 0) return { allowed: true };

  const today = new Date().toISOString().slice(0, 10);
  const cleanBot = (botHandle || 'default').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  const mem = botDailyUsageMap.get(cleanBot);
  if (mem && mem.date === today && mem.count >= cap) {
    return { allowed: false, error: `Bot @${cleanBot} reached its configured daily cap (${cap}/day).` };
  }

  if (!process.env.VITE_FIREBASE_PROJECT_ID) {
    return { allowed: true };
  }

  try {
    const db = getServerDb();
    const botRef = db.collection('gitglow_bot_usage').doc(`${today}__bot__${cleanBot}`);
    const snap = await botRef.get();
    const botCount = snap.exists ? Number(snap.data()?.count || 0) : 0;
    if (botCount >= cap) {
      botDailyUsageMap.set(cleanBot, { date: today, count: botCount });
      return { allowed: false, error: `Bot @${cleanBot} reached its configured daily cap (${cap}/day).` };
    }
    return { allowed: true };
  } catch (err) {
    console.warn('[GitGlow BotGuard] Firestore per-bot cap check degraded:', (err as any)?.message || err);
    return { allowed: true };
  }
}

/**
 * Record usage ONLY after the GitHub mutation succeeds.
 * Never throws or fails the user's already-completed request.
 */
async function recordBotWriteUsage(
  kind: 'pair' | 'galaxy',
  userKeyRaw: string,
  botHandle: string
): Promise<void> {
  recordMemoryUsage(kind, userKeyRaw, botHandle);

  if (!process.env.VITE_FIREBASE_PROJECT_ID) return;

  try {
    const db = getServerDb();
    const cleanUser = (userKeyRaw || 'anonymous').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const cleanBot = (botHandle || 'default').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const today = new Date().toISOString().slice(0, 10);
    const docRef = db.collection('gitglow_bot_usage').doc(`${today}__${kind}__${cleanUser}`);
    const botRef = db.collection('gitglow_bot_usage').doc(`${today}__bot__${cleanBot}`);
    const nowIso = new Date().toISOString();

    await Promise.all([
      docRef.set(
        {
          kind,
          user: cleanUser,
          date: today,
          count: admin.firestore.FieldValue.increment(1),
          updatedAt: nowIso,
        },
        { merge: true }
      ),
      botRef.set(
        {
          kind: 'bot',
          bot: cleanBot,
          date: today,
          count: admin.firestore.FieldValue.increment(1),
          updatedAt: nowIso,
        },
        { merge: true }
      ),
    ]);
  } catch (err) {
    console.warn('[GitGlow BotGuard] Usage record skipped:', (err as any)?.message || err);
  }
}

async function handleStatus(_req: VercelRequest, res: VercelResponse) {
  // Opportunistically process up to 3 due Galaxy Brain answers in the background
  await processDueGalaxyAnswers(3).catch(() => {});

  const pool = getBotPool();
  const healthy = getHealthyBots(undefined, true);
  const cb = checkBotCircuitBreaker();
  const hub = getCommunityHubConfig();
  const primary =
    healthy.length > 0
      ? healthy[Math.floor(Math.random() * healthy.length)]
      : pool[0] || null;
  const botAvailable = Boolean(primary && healthy.length > 0 && cb.allowed);

  let resolvedEmail = '';
  if (primary) {
    try {
      resolvedEmail = await resolveBotNoreplyEmail(primary);
    } catch {
      resolvedEmail = primary.email || '';
    }
  }

  return res.status(200).json({
    botConfigured: pool.length > 0,
    botAvailable,
    pairAvailable: true,
    botHandle: primary?.handle || process.env.GITGLOW_BOT_USERNAME || 'gitglow-agent',
    botEmail: resolvedEmail,
    communityRepoOwner: hub.owner,
    communityRepoName: hub.name,
    communityRepoFullName: hub.fullName,
    communityReposCount: getCommunityHubPool().length,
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

  const ipGuard = checkIpBurstLimit('pair', getClientIp(req));
  if (!ipGuard.allowed) {
    return res.status(ipGuard.status || 429).json({ error: ipGuard.error, fallbackRecommended: true });
  }

  const bots = getHealthyBots(preferredHandle, true);
  if (bots.length === 0) {
    return res.status(503).json({
      error: 'No healthy GitGlow companion bot is currently available. Use Friend / Guided mode.',
      fallbackRecommended: true,
    });
  }

  const userKey = userLogin || owner;
  const userGuard = await checkUserBotQuota('pair', userKey);
  if (!userGuard.allowed) {
    return res.status(userGuard.status || 429).json({ error: userGuard.error, fallbackRecommended: true });
  }

  const trust = await checkAccountTrust(userKey, bots[0].token);
  if (!trust.trusted) {
    return res.status(403).json({ error: trust.reason, fallbackRecommended: true });
  }

  let lastErr: { status: number; message: string } = {
    status: 503,
    message: 'All companion bots unavailable.',
  };

  for (const bot of bots) {
    const botCap = await checkSingleBotCap(bot.handle);
    if (!botCap.allowed) {
      lastErr = { status: 429, message: botCap.error || `Bot @${bot.handle} reached daily cap.` };
      continue;
    }

    const botToken = bot.token;
    const botUser = bot.handle;
    let botEmail: string;
    try {
      botEmail = await resolveBotNoreplyEmail(bot);
    } catch (err: any) {
      lastErr = { status: 503, message: err?.message || `Failed to resolve noreply email for @${botUser}` };
      continue;
    }
    const headers = {
      Accept: 'application/vnd.github.v3+json',
      Authorization: `Bearer ${botToken}`,
      'User-Agent': 'GitGlow-Collab',
      'Content-Type': 'application/json',
    };

    await waitForBotSlot(botUser);

    const refRes = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodeURIComponent(defaultBranch)}`,
      { headers }
    );
    if (!refRes.ok) {
      if (shouldFailoverBot(refRes.status)) {
        maybeTripOnGitHubStatus(refRes.status, 'resolve branch failed', botUser);
        lastErr = { status: refRes.status, message: `Bot @${botUser} unavailable, failing over` };
        continue;
      }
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
        maybeTripOnGitHubStatus(branchRes.status, err.message, botUser);
        lastErr = { status: branchRes.status, message: err.message || 'Bot failed over' };
        continue;
      }
      return res.status(branchRes.status).json({ error: err.message || 'Bot failed to create pair branch' });
    }

    const resolvedUserName = userName || userLogin || owner;
    const resolvedUserEmail = userEmail || `${owner}@users.noreply.github.com`;

    await sleepJitter(600, 1200);

    const file1Path = `${tpl.fileDir}/${tpl.userFilePrefix}-${branchSuffix}.md`;
    const file1UrlPath = file1Path.split('/').map(encodeURIComponent).join('/');
    const file1Content = Buffer.from(
      `# Collaborative Notes\n\n- Author: @${owner}\n- Reviewer: @${botUser}\n- Updated: ${new Date().toISOString().slice(0, 10)}\n`
    ).toString('base64');
    const commit1Message = `${tpl.commit1Title}\n\nCo-authored-by: ${botUser} <${botEmail}>`;

    const file1Res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${file1UrlPath}`,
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
        maybeTripOnGitHubStatus(file1Res.status, err.message, botUser);
        lastErr = { status: file1Res.status, message: err.message || 'Bot failed over' };
        continue;
      }
      return res.status(file1Res.status).json({ error: err.message || 'Failed to commit user pairing patch' });
    }

    await sleepJitter(600, 1200);

    const file2Path = `${tpl.fileDir}/${tpl.partnerFilePrefix}-${branchSuffix}.md`;
    const file2UrlPath = file2Path.split('/').map(encodeURIComponent).join('/');
    const file2Content = Buffer.from(
      `# Review Checklist\n\n- Reviewed by: @${botUser}\n- Co-author: @${owner}\n- Date: ${new Date().toISOString().slice(0, 10)}\n`
    ).toString('base64');
    const commit2Message = `${tpl.commit2Title}\n\nCo-authored-by: ${resolvedUserName} <${resolvedUserEmail}>`;

    const file2Res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${file2UrlPath}`,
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
        maybeTripOnGitHubStatus(file2Res.status, err.message, botUser);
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
        maybeTripOnGitHubStatus(prRes.status, err.message, botUser);
        lastErr = { status: prRes.status, message: err.message || 'Bot failed over' };
        continue;
      }
      return res.status(prRes.status).json({ error: err.message || 'Bot failed to open Pull Request' });
    }

    const pr = await prRes.json();
    await recordBotWriteUsage('pair', userKey, botUser);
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

const QUESTION_CLOSERS = [
  'Looking for practical patterns or edge cases to watch out for.',
  'Curious how others handle this cleanly in production.',
  'Any recommended gotchas or cleaner alternatives here?',
  'Would appreciate a quick example of the idiomatic approach.',
];

const ANSWER_OPENERS = [
  '',
  'In practice, the cleanest approach here is:\n\n',
  'Ran into this exact edge case recently — here is what works reliably:\n\n',
  'Usually the best way to handle this is:\n\n',
];

const ANSWER_CLOSERS = [
  '',
  '\n\nHope that helps!',
  '\n\nWorth adding a quick unit test around this case too.',
  '\n\nThat should keep it predictable in production.',
];

function pickVariedGalaxyContent(base: GalaxyQuestionItem): {
  title: string;
  body: string;
  solution: string;
} {
  const qCloser = QUESTION_CLOSERS[Math.floor(Math.random() * QUESTION_CLOSERS.length)];
  const aOpener = ANSWER_OPENERS[Math.floor(Math.random() * ANSWER_OPENERS.length)];
  const aCloser = ANSWER_CLOSERS[Math.floor(Math.random() * ANSWER_CLOSERS.length)];

  const baseSolution =
    Array.isArray(base.solutions) && base.solutions.length > 0
      ? base.solutions[Math.floor(Math.random() * base.solutions.length)]
      : base.solution || '';

  return {
    title: base.title,
    body: `${base.body}\n\n${qCloser}`,
    solution: `${aOpener}${baseSolution}${aCloser}`.trim(),
  };
}

function pickGalaxyQuestion(topicIndex: number, excludeTitles: string[] = []): GalaxyQuestionItem {
  const excluded = new Set(excludeTitles.map((t) => String(t || '').trim().toLowerCase()).filter(Boolean));
  const candidates = GALAXY_QUESTION_POOL.filter((q) => !excluded.has(q.title.trim().toLowerCase()));
  const pool = candidates.length > 0 ? candidates : GALAXY_QUESTION_POOL;
  const randomOffset = Math.floor(Math.random() * pool.length);
  return pool[(Math.max(0, Number(topicIndex) || 0) + randomOffset) % pool.length];
}

async function handleCreateGalaxyDiscussion(req: VercelRequest, res: VercelResponse) {
  const {
    topicIndex = 0,
    targetUsername = 'developer',
    botHandle: preferredHandle,
    excludeTitles = [],
    excludeRepos = [],
  } = req.body || {};

  const ipGuard = checkIpBurstLimit('galaxy', getClientIp(req));
  if (!ipGuard.allowed) {
    return res.status(ipGuard.status || 429).json({ error: ipGuard.error, fallbackRecommended: true });
  }

  const bots = getHealthyBots(preferredHandle, true);
  if (bots.length === 0) {
    return res.status(503).json({
      error: 'No healthy GitGlow companion bot is currently available. Use Guided Community mode.',
      fallbackRecommended: true,
    });
  }

  const trust = await checkAccountTrust(targetUsername, bots[0].token);
  if (!trust.trusted) {
    return res.status(403).json({ error: trust.reason, fallbackRecommended: true });
  }

  const userGuard = await checkUserBotQuota('galaxy', targetUsername);
  if (!userGuard.allowed) {
    return res.status(userGuard.status || 429).json({ error: userGuard.error, fallbackRecommended: true });
  }

  const hub = getCommunityHubConfig(Array.isArray(excludeRepos) ? excludeRepos : []);
  const selected = pickGalaxyQuestion(Number(topicIndex), Array.isArray(excludeTitles) ? excludeTitles : []);
  const varied = pickVariedGalaxyContent(selected);
  const discussionTitle = varied.title;

  let lastErr: { status: number; message: string } = {
    status: 503,
    message: 'Failed to create discussion with any companion bot.',
  };

  for (const bot of bots) {
    const botCap = await checkSingleBotCap(bot.handle);
    if (!botCap.allowed) {
      lastErr = { status: 429, message: botCap.error || `Bot @${bot.handle} reached daily cap.` };
      continue;
    }

    await waitForBotSlot(bot.handle);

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
          body: varied.body,
        },
      }),
    });

    const data = await gqlRes.json().catch(() => ({}));
    if (data.errors && data.errors.length > 0) {
      const firstErr = data.errors[0];
      const msg = firstErr?.message || 'GitHub GraphQL error';
      const errType = firstErr?.type;
      if (shouldFailoverBot(gqlRes.status, msg, errType)) {
        maybeTripOnGitHubStatus(gqlRes.status === 200 ? 429 : gqlRes.status, msg, bot.handle, errType);
        lastErr = { status: gqlRes.status === 200 ? 429 : gqlRes.status || 403, message: msg };
        continue;
      }
      return res.status(400).json({ error: msg });
    }

    if (!gqlRes.ok) {
      if (shouldFailoverBot(gqlRes.status, data?.message)) {
        maybeTripOnGitHubStatus(gqlRes.status, data?.message, bot.handle);
        lastErr = { status: gqlRes.status, message: data?.message || 'Bot unavailable' };
        continue;
      }
      return res.status(gqlRes.status).json({ error: data?.message || 'GitHub GraphQL error' });
    }

    const discussion = data.data?.createDiscussion?.discussion;
    if (!discussion?.id) {
      lastErr = { status: 502, message: 'GitHub did not return a created discussion payload.' };
      continue;
    }

    await recordBotWriteUsage('galaxy', targetUsername, bot.handle);
    return res.status(200).json({
      success: true,
      botHandle: bot.handle,
      communityRepoFullName: hub.fullName,
      discussionId: discussion.id,
      discussionNumber: discussion.number,
      discussionUrl: discussion.url,
      title: discussionTitle,
      body: varied.body,
      suggestedAnswer: varied.solution,
    });
  }

  return res.status(lastErr.status).json({ error: lastErr.message, fallbackRecommended: true });
}

const GALAXY_MIN_DELAY_MS = 5 * 60 * 1000;
const GALAXY_MAX_DELAY_MS = 180 * 60 * 1000;

async function acceptGalaxyCommentNow(
  commentId: string,
  preferredHandle?: string
): Promise<{ ok: boolean; status: number; botHandle?: string; isAnswer?: boolean; error?: string; fallbackRecommended?: boolean }> {
  const cb = checkBotCircuitBreaker();
  if (!cb.allowed) {
    return { ok: false, status: cb.status || 503, error: cb.error, fallbackRecommended: true };
  }

  const bots = getHealthyBots(preferredHandle, !preferredHandle);
  if (bots.length === 0) {
    return {
      ok: false,
      status: 503,
      error: 'No healthy GitGlow companion bot is currently available.',
      fallbackRecommended: true,
    };
  }

  let lastErr: { status: number; message: string } = {
    status: 503,
    message: 'Failed to mark discussion answer.',
  };

  for (const bot of bots) {
    await waitForBotSlot(bot.handle);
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
      const firstErr = data.errors[0];
      const msg = firstErr?.message || 'GitHub GraphQL error';
      const errType = firstErr?.type;
      if (shouldFailoverBot(gqlRes.status, msg, errType)) {
        maybeTripOnGitHubStatus(gqlRes.status === 200 ? 429 : gqlRes.status, msg, bot.handle, errType);
        lastErr = { status: gqlRes.status === 200 ? 429 : gqlRes.status || 403, message: msg };
        continue;
      }
      return { ok: false, status: 400, error: msg };
    }

    if (!gqlRes.ok) {
      if (shouldFailoverBot(gqlRes.status, data?.message)) {
        maybeTripOnGitHubStatus(gqlRes.status, data?.message, bot.handle);
        lastErr = { status: gqlRes.status, message: data?.message || 'Bot unavailable' };
        continue;
      }
      return { ok: false, status: gqlRes.status, error: data?.message || 'GitHub GraphQL error' };
    }

    return {
      ok: true,
      status: 200,
      botHandle: bot.handle,
      isAnswer: data.data?.markDiscussionCommentAsAnswer?.discussion?.answer?.isAnswer ?? true,
    };
  }

  return { ok: false, status: lastErr.status, error: lastErr.message, fallbackRecommended: true };
}

async function processDueGalaxyAnswers(maxBatch = 5): Promise<{ processed: number; accepted: number }> {
  if (!process.env.VITE_FIREBASE_PROJECT_ID) {
    return { processed: 0, accepted: 0 };
  }
  try {
    const db = getServerDb();
    // Fetch broader pending batch and sort in JS so no extra Firestore composite index is required
    const snap = await db
      .collection('gitglow_galaxy_queue')
      .where('status', 'in', ['pending', 'processing'])
      .limit(100)
      .get();

    const now = Date.now();
    const dueDocs = snap.docs
      .filter((d) => {
        const data = d.data();
        const status = data?.status;
        if (status === 'pending') return Number(data?.acceptAt || 0) <= now;
        if (status === 'processing') return now - Number(data?.claimedAtMs || 0) > GALAXY_CLAIM_LEASE_MS;
        return false;
      })
      .sort((a, b) => Number(a.data()?.acceptAt || 0) - Number(b.data()?.acceptAt || 0))
      .slice(0, maxBatch);

    let accepted = 0;
    let processed = 0;
    for (const docSnap of dueDocs) {
      // Atomically claim the doc so concurrent /status or cron calls never double-mark the same comment
      const claimed = await db.runTransaction(async (tx) => {
        const fresh = await tx.get(docSnap.ref);
        if (!fresh.exists) return null;
        const freshData = fresh.data() || {};
        const status = freshData.status;
        const freshNow = Date.now();
        const canClaim =
          (status === 'pending' && Number(freshData.acceptAt || 0) <= freshNow) ||
          (status === 'processing' && freshNow - Number(freshData.claimedAtMs || 0) > GALAXY_CLAIM_LEASE_MS);
        if (!canClaim) return null;
        tx.update(docSnap.ref, {
          status: 'processing',
          claimedAtMs: freshNow,
          updatedAt: new Date(freshNow).toISOString(),
        });
        return freshData;
      });

      if (!claimed) continue;
      processed += 1;

      const commentId = String(claimed?.commentId || '');
      const botHandle = typeof claimed?.botHandle === 'string' ? claimed.botHandle : undefined;
      const attempts = Number(claimed?.attempts || 0) + 1;

      if (!commentId) {
        await docSnap.ref.update({ status: 'skipped', updatedAt: new Date().toISOString() });
        continue;
      }

      const res = await acceptGalaxyCommentNow(commentId, botHandle);
      if (res.ok) {
        accepted += 1;
        await docSnap.ref.update({
          status: 'accepted',
          acceptedBy: res.botHandle || botHandle || null,
          acceptedAt: new Date().toISOString(),
          attempts,
        });
      } else if (res.status === 400 || attempts >= GALAXY_MAX_ATTEMPTS) {
        await docSnap.ref.update({
          status: 'failed',
          error: res.error || 'GraphQL error',
          attempts,
          updatedAt: new Date().toISOString(),
        });
        if (attempts >= GALAXY_MAX_ATTEMPTS) {
          queueAdminBotAlert(
            `galaxy-queue-max:${docSnap.id}`,
            'Galaxy Brain answer hit max retry attempts',
            `Comment: ${commentId}\nAttempts: ${attempts}\nLast error: ${res.error || 'unknown'}`
          );
        }
      } else {
        // Release lock with backoff so the next healthy bot retries cleanly
        await docSnap.ref.update({
          status: 'pending',
          attempts,
          lastError: res.error || `HTTP ${res.status}`,
          acceptAt: Date.now() + 5 * 60 * 1000,
          updatedAt: new Date().toISOString(),
        });
      }
    }

    return { processed, accepted };
  } catch (err) {
    console.warn('[GitGlow GalaxyQueue] processDue skipped:', (err as any)?.message || err);
    return { processed: 0, accepted: 0 };
  }
}

async function handleMarkGalaxyAnswer(req: VercelRequest, res: VercelResponse) {
  const { commentId, botHandle: preferredHandle, delayed = true } = req.body || {};
  if (!commentId) {
    return res.status(400).json({ error: 'Missing required commentId' });
  }

  if (delayed && process.env.VITE_FIREBASE_PROJECT_ID) {
    try {
      const db = getServerDb();
      const delayMs =
        GALAXY_MIN_DELAY_MS + Math.floor(Math.random() * (GALAXY_MAX_DELAY_MS - GALAXY_MIN_DELAY_MS));
      const acceptAt = Date.now() + delayMs;
      const bots = getHealthyBots(preferredHandle, true);
      const assignedBot = bots[0]?.handle || preferredHandle || 'gitglow-agent';
      const docId = Buffer.from(String(commentId)).toString('base64url').slice(0, 64);

      await db.collection('gitglow_galaxy_queue').doc(docId).set({
        commentId: String(commentId),
        botHandle: assignedBot,
        acceptAt,
        status: 'pending',
        attempts: 0,
        createdAt: new Date().toISOString(),
      });

      return res.status(200).json({
        success: true,
        queued: true,
        acceptAt,
        isAnswer: true,
      });
    } catch (err) {
      console.warn('[GitGlow GalaxyQueue] Enqueue failed, falling back to immediate accept:', err);
    }
  }

  const result = await acceptGalaxyCommentNow(String(commentId), preferredHandle);
  if (!result.ok) {
    return res.status(result.status).json({
      error: result.error,
      ...(result.fallbackRecommended ? { fallbackRecommended: true } : {}),
    });
  }
  return res.status(200).json({
    success: true,
    queued: false,
    botHandle: result.botHandle,
    isAnswer: result.isAnswer ?? true,
  });
}

function isCronAuthorized(req: VercelRequest): boolean {
  const expected = (process.env.GITGLOW_CRON_SECRET || process.env.CRON_SECRET || '').trim();
  const isProd = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';

  if (!expected) {
    return !isProd;
  }

  const querySecret = Array.isArray(req.query.secret) ? req.query.secret[0] : req.query.secret;
  const headerSecret = Array.isArray(req.headers['x-cron-secret'])
    ? req.headers['x-cron-secret'][0]
    : req.headers['x-cron-secret'];
  const authHeader = Array.isArray(req.headers.authorization)
    ? req.headers.authorization[0]
    : req.headers.authorization;
  const bearerSecret = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  const provided = String(headerSecret || bearerSecret || querySecret || '').trim();
  if (!provided || provided.length !== expected.length) {
    return false;
  }

  return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
}

async function handleProcessPending(req: VercelRequest, res: VercelResponse) {
  if (!isCronAuthorized(req)) {
    return res.status(401).json({ error: 'Unauthorized cron request' });
  }
  const summary = await processDueGalaxyAnswers(10);
  return res.status(200).json({ ok: true, ...summary });
}

/**
 * Builds the branded dark-theme HTML confirmation email for GitGlow waitlist signups.
 */
function buildWaitlistEmailHtml(badgeName: string): string {
  const safeBadge = escapeAlertHtml(badgeName);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:32px 16px;background-color:#06090e;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#eef2f7;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">You're on the GitGlow waitlist for ${safeBadge} — plus 3 live badges you can claim right now.</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#06090e;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#0d1117;border:1px solid #21262d;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:24px 32px;border-bottom:1px solid #21262d;background-color:#0a0e14;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="left" style="vertical-align:middle;">
                    <span style="display:inline-block;vertical-align:middle;width:28px;height:28px;border-radius:8px;background-color:#161b22;border:1px solid #30363d;text-align:center;line-height:28px;color:#d7ff36;font-weight:800;font-size:15px;">G</span>
                    <span style="display:inline-block;vertical-align:middle;margin-left:10px;font-size:17px;font-weight:700;color:#eef2f7;letter-spacing:-0.02em;">GitGlow</span>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:rgba(215,255,54,0.12);border:1px solid rgba(215,255,54,0.35);color:#d7ff36;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">Waitlist Confirmed</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 32px 24px 32px;">
              <h1 style="margin:0 0 12px 0;font-size:24px;line-height:1.25;font-weight:700;color:#ffffff;letter-spacing:-0.02em;">
                You're on the list for <span style="color:#d7ff36;">${safeBadge}</span>.
              </h1>
              <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#9da7b3;">
                We'll notify you the moment this badge mission opens up. While you wait, you don't have to leave empty-handed — <strong style="color:#eef2f7;">3 GitHub achievements are live</strong> and claimable right now in under 2 minutes.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#131922;border:1px solid #242c37;border-radius:12px;margin-bottom:28px;">
                <tr>
                  <td style="padding:16px 20px;border-bottom:1px solid #21262d;">
                    <span style="font-size:12px;font-weight:700;color:#8b949e;text-transform:uppercase;letter-spacing:0.06em;">Available Now on GitGlow</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 20px;border-bottom:1px solid #1c222b;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="font-size:14px;font-weight:600;color:#eef2f7;">&#9889; Quickdraw <span style="color:#8b949e;font-weight:400;">— Close an issue in &lt; 5 mins</span></td>
                        <td align="right"><span style="font-size:11px;font-weight:700;color:#d7ff36;">LIVE</span></td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 20px;border-bottom:1px solid #1c222b;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="font-size:14px;font-weight:600;color:#eef2f7;">&#129309; Pair Extraordinaire <span style="color:#8b949e;font-weight:400;">— Co-authored PR</span></td>
                        <td align="right"><span style="font-size:11px;font-weight:700;color:#d7ff36;">LIVE</span></td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 20px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="font-size:14px;font-weight:600;color:#eef2f7;">&#129504; Galaxy Brain <span style="color:#8b949e;font-weight:400;">— Accepted Q&amp;A answers</span></td>
                        <td align="right"><span style="font-size:11px;font-weight:700;color:#d7ff36;">LIVE</span></td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center">
                    <a href="https://gitglow.in/engine" style="display:inline-block;padding:14px 28px;background-color:#d7ff36;color:#0a0e14;font-size:15px;font-weight:700;text-decoration:none;border-radius:10px;">
                      Claim Free Badges Now &rarr;
                    </a>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:24px;background-color:rgba(215,255,54,0.05);border:1px solid rgba(215,255,54,0.18);border-radius:10px;">
                <tr>
                  <td style="padding:14px 16px;font-size:13px;line-height:1.5;color:#b8c2cc;">
                    <strong style="color:#d7ff36;">Pro Tip:</strong> Want <strong style="color:#eef2f7;">Pair Extraordinaire</strong> in 60 seconds? Try Companion Bot or team up with a dev friend using Friend Mode inside the Engine.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;background-color:#0a0e14;border-top:1px solid #21262d;font-size:12px;line-height:1.6;color:#6e7681;">
              <p style="margin:0 0 6px 0;">
                Sent by <a href="https://gitglow.in" style="color:#9da7b3;text-decoration:none;">GitGlow</a> &middot; Need help? Just reply to this email or write to <a href="mailto:support@gitglow.in" style="color:#d7ff36;text-decoration:none;">support@gitglow.in</a>.
              </p>
              <p style="margin:0;">
                <a href="https://gitglow.in/privacy" style="color:#6e7681;text-decoration:underline;">Privacy Policy</a>
                &nbsp;&middot;&nbsp;
                <a href="https://gitglow.in/terms" style="color:#6e7681;text-decoration:underline;">Terms of Service</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function handleWaitlist(req: VercelRequest, res: VercelResponse) {
  const clientIp = getClientIp(req);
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
        from: process.env.GITGLOW_FROM_EMAIL || process.env.RESEND_FROM_EMAIL || 'GitGlow <hello@gitglow.in>',
        replyTo: 'support@gitglow.in',
        to: cleanEmail,
        subject: `You're on the GitGlow waitlist for ${cleanBadge}`,
        html: buildWaitlistEmailHtml(cleanBadge),
      });
      emailSent = true;
    } catch (mailErr) {
      console.warn('[GitGlow Waitlist] Resend confirmation skipped:', mailErr);
    }
  }

  return res.status(200).json({ ok: true, emailSent });
}

/**
 * Zero-quota co-author identity rotator for Pair Extraordinaire.
 * Pair Extraordinaire executes all GitHub writes using the user's own OAuth token,
 * so reserving a public numeric noreply email consumes ZERO bot write quota.
 */
async function handleReservePairCoauthor(_req: VercelRequest, res: VercelResponse) {
  const allBots = getBotPool();
  const candidates = allBots.filter((b) => !isBotRevoked(b.handle));

  if (candidates.length === 0) {
    return res.status(200).json({
      ok: true,
      botHandle: 'gitglow-agent',
      botEmail: DEFAULT_NOREPLY_EMAILS['gitglow-agent'],
      zeroQuota: true,
      fallbackIdentity: true,
    });
  }

  const startIdx = pairRoundRobinCursor % candidates.length;
  pairRoundRobinCursor = (pairRoundRobinCursor + 1) % candidates.length;
  const ordered = [...candidates.slice(startIdx), ...candidates.slice(0, startIdx)];

  let lastError = 'Failed to resolve numeric noreply email for configured co-author accounts.';
  for (const bot of ordered) {
    try {
      const botEmail = await resolveBotNoreplyEmail(bot);
      return res.status(200).json({
        ok: true,
        botHandle: bot.handle,
        botEmail,
        zeroQuota: true,
      });
    } catch (err: any) {
      lastError = err?.message || lastError;
    }
  }

  return res.status(200).json({
    ok: true,
    botHandle: 'gitglow-agent',
    botEmail: DEFAULT_NOREPLY_EMAILS['gitglow-agent'],
    zeroQuota: true,
    fallbackIdentity: true,
    note: lastError,
  });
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
    if (action === 'process-pending') {
      return await handleProcessPending(req, res);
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
      case 'reserve-pair-coauthor':
        return await handleReservePairCoauthor(req, res);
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
  } finally {
    await flushAdminAlerts();
  }
}
