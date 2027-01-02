export interface GitGlowBotConfig {
  botConfigured: boolean;
  botAvailable: boolean;
  pairAvailable?: boolean;
  botHandle: string;
  botEmail: string;
  communityRepoOwner: string;
  communityRepoName: string;
  communityRepoFullName: string;
  poolSize: number;
  healthyCount: number;
  message: string;
}

const DEFAULT_BOT_CONFIG: GitGlowBotConfig = {
  botConfigured: false,
  botAvailable: false,
  pairAvailable: true,
  botHandle: 'gitglow-agent',
  botEmail: '',
  communityRepoOwner: 'GitGlow-Community',
  communityRepoName: 'community-hub',
  communityRepoFullName: 'GitGlow-Community/community-hub',
  poolSize: 0,
  healthyCount: 0,
  message: 'Checking companion bot status...',
};

let cachedConfig: GitGlowBotConfig | null = null;
let cachedAt = 0;
const CACHE_TTL_MS = 60 * 1000;

/**
 * Fetch live bot handle, email, community hub repo, and availability from /api/gitglow/bot/status.
 */
export async function fetchGitGlowBotConfig(forceRefresh = false): Promise<GitGlowBotConfig> {
  const now = Date.now();
  if (!forceRefresh && cachedConfig && now - cachedAt < CACHE_TTL_MS) {
    return cachedConfig;
  }

  try {
    const res = await fetch('/api/gitglow/bot/status');
    if (!res.ok) {
      return {
        ...DEFAULT_BOT_CONFIG,
        botAvailable: false,
        message:
          res.status === 503 || res.status === 429
            ? `Companion bot returned ${res.status} (unavailable / cooling down).`
            : DEFAULT_BOT_CONFIG.message,
      };
    }
    const data = await res.json();
    const handle = (data.botHandle || DEFAULT_BOT_CONFIG.botHandle).trim();
    const communityRepoOwner = (data.communityRepoOwner || DEFAULT_BOT_CONFIG.communityRepoOwner).trim();
    const communityRepoName = (data.communityRepoName || DEFAULT_BOT_CONFIG.communityRepoName).trim();
    const normalized: GitGlowBotConfig = {
      botConfigured: Boolean(data.botConfigured),
      botAvailable: typeof data.botAvailable === 'boolean' ? data.botAvailable : Boolean(data.botConfigured),
      pairAvailable: typeof data.pairAvailable === 'boolean' ? data.pairAvailable : true,
      botHandle: handle,
      botEmail: (data.botEmail || '').trim(),
      communityRepoOwner,
      communityRepoName,
      communityRepoFullName: (data.communityRepoFullName || `${communityRepoOwner}/${communityRepoName}`).trim(),
      poolSize: Number(data.poolSize ?? (data.botConfigured ? 1 : 0)),
      healthyCount: Number(data.healthyCount ?? (data.botConfigured ? 1 : 0)),
      message: data.message || '',
    };
    cachedConfig = normalized;
    cachedAt = now;
    return normalized;
  } catch {
    return cachedConfig || DEFAULT_BOT_CONFIG;
  }
}

/**
 * Reserve a rotated co-author identity for Pair Extraordinaire (numeric-ID noreply email).
 * Uses zero bot write quota because the user's own OAuth token executes the PR and merge.
 */
export async function reservePairCoauthor(
  userLogin: string
): Promise<{ botHandle: string; botEmail: string }> {
  const res = await fetch('/api/gitglow/bot/reserve-pair-coauthor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userLogin }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.botHandle || !data?.botEmail) {
    throw new Error(
      data?.error ||
        `Companion co-author lookup returned ${res.status} (temporarily unavailable).`
    );
  }

  return {
    botHandle: String(data.botHandle).trim(),
    botEmail: String(data.botEmail).trim(),
  };
}

/**
 * Ask the companion bot to cleanly leave a user's sandbox repository after mission completion.
 */
export async function leaveBotFromRepo(owner: string, repo: string, botHandle?: string): Promise<void> {
  try {
    await fetch('/api/gitglow/bot/leave-repo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner, repo, botHandle }),
    });
  } catch {
    // Non-fatal cleanup
  }
}
