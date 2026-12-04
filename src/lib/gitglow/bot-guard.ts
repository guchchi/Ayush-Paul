/**
 * Shared rate-limit, per-user cooldown, and circuit-breaker guardrails
 * for GitGlow's shared bot account (gitglow-agent) and waitlist endpoint.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const CIRCUIT_COOLDOWN_MS = 15 * 60 * 1000;
const BURST_MIN_GAP_MS = 2500;
const MAX_DAILY_BOT_RUNS = 40;
const WAITLIST_WINDOW_MS = 10 * 60 * 1000;
const WAITLIST_MAX_PER_WINDOW = 5;

export type BotActionKind = 'pair' | 'galaxy';

interface UserWindowRecord {
  timestamps: number[];
}

const userUsageMap = new Map<string, UserWindowRecord>();
const waitlistIpMap = new Map<string, number[]>();
const botCooldownUntilMap = new Map<string, number>();

let circuitBreakerUntil = 0;
let lastBotMutationAt = 0;
let dailyCounter = { date: new Date().toISOString().slice(0, 10), count: 0 };

/**
 * Mark a specific bot handle as temporarily unavailable (401 suspended/revoked or 403/429 rate-limited).
 */
export function markBotUnhealthy(botHandle: string, status: number, reason?: string): void {
  const key = (botHandle || 'default').toLowerCase();
  // 401 = revoked/suspended (cool down 6 hours); 403/429 = rate limit (cool down 15 min)
  const durationMs = status === 401 ? 6 * 60 * 60 * 1000 : CIRCUIT_COOLDOWN_MS;
  botCooldownUntilMap.set(key, Date.now() + durationMs);
  console.warn(`[GitGlow BotGuard] Bot @${key} marked unhealthy (${status}):`, reason || 'unavailable');
}

/**
 * Check if a specific bot handle is currently healthy (not in cooldown).
 */
export function isBotHealthy(botHandle: string): boolean {
  const key = (botHandle || 'default').toLowerCase();
  const until = botCooldownUntilMap.get(key) || 0;
  if (until > Date.now()) {
    return false;
  }
  if (until > 0) {
    botCooldownUntilMap.delete(key);
  }
  return true;
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface GuardResult {
  allowed: boolean;
  status?: number;
  error?: string;
}

/**
 * Check if the shared bot is currently in a 15-minute rate-limit cooldown.
 */
export function checkBotCircuitBreaker(): GuardResult {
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

/**
 * Trip the global circuit breaker when GitHub returns 403/429 or secondary rate limit.
 */
export function tripBotCircuitBreaker(reason?: string): void {
  circuitBreakerUntil = Date.now() + CIRCUIT_COOLDOWN_MS;
  console.warn('[GitGlow BotGuard] Circuit breaker tripped for 15 min:', reason || 'GitHub rate limit');
}

/**
 * Check GitHub HTTP status or message and trip circuit breaker if rate-limited.
 */
export function maybeTripOnGitHubStatus(status: number, message?: string): void {
  const lower = (message || '').toLowerCase();
  if (
    status === 429 ||
    (status === 403 &&
      (lower.includes('rate limit') ||
        lower.includes('secondary') ||
        lower.includes('abuse')))
  ) {
    tripBotCircuitBreaker(`HTTP ${status}: ${message || 'rate limit'}`);
  }
}

/**
 * Enforce burst spacing, global daily cap, and per-user 24h limits
 * for Pair Extraordinaire (1/day) and Galaxy Brain (2/day).
 */
export function checkAndRecordBotUsage(
  kind: BotActionKind,
  userKeyRaw: string
): GuardResult {
  const cb = checkBotCircuitBreaker();
  if (!cb.allowed) return cb;

  const now = Date.now();

  // 1. Minimum burst spacing across all users
  if (now - lastBotMutationAt < BURST_MIN_GAP_MS) {
    return {
      allowed: false,
      status: 429,
      error: 'Another workflow just started. Please wait 3 seconds and try again.',
    };
  }

  // 2. Global daily cap on shared bot token
  const today = getTodayKey();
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

  // 3. Per-user 24h cap (Pair: 1/24h, Galaxy: 2/24h)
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
          ? `Pair Extraordinaire bot limit reached (1 per 24h for @${cleanUser}). Use the CLI guide in Docs for extra runs.`
          : `Galaxy Brain bot limit reached (2 discussions per 24h for @${cleanUser}).`,
    };
  }

  // Record usage
  recent.push(now);
  userUsageMap.set(mapKey, { timestamps: recent });
  lastBotMutationAt = now;
  dailyCounter.count += 1;

  return { allowed: true };
}

/**
 * Rate-limit waitlist submissions to 5 requests per IP per 10 minutes.
 */
export function checkWaitlistIpLimit(ipRaw: string): GuardResult {
  const now = Date.now();
  const ip = (ipRaw || 'unknown').trim();
  const existing = waitlistIpMap.get(ip) || [];
  const recent = existing.filter((ts) => now - ts < WAITLIST_WINDOW_MS);

  if (recent.length >= WAITLIST_MAX_PER_WINDOW) {
    return {
      allowed: false,
      status: 429,
      error: 'Too many waitlist requests. Please wait a few minutes before trying again.',
    };
  }

  recent.push(now);
  waitlistIpMap.set(ip, recent);
  return { allowed: true };
}
