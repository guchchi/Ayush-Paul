import type { VercelRequest, VercelResponse } from '@vercel/node';

const achievementsCache = new Map<string, { achievements: string[]; timestamp: number }>();

/**
 * Vercel Serverless Function: GET /api/gitglow/achievements/:username
 * Fetches live achievement slugs from a GitHub user's profile achievements tab.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (process.env.SITE_TARGET && process.env.SITE_TARGET !== 'gitglow') {
    return res.status(404).json({ error: 'Not Found', achievements: [] });
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const rawUsername = Array.isArray(req.query.username)
      ? req.query.username[0]
      : req.query.username;

    if (!rawUsername || typeof rawUsername !== 'string') {
      return res.status(400).json({ error: 'Missing username parameter', achievements: [] });
    }

    const clean = rawUsername.trim().replace(/^@/, '').toLowerCase();
    const cached = achievementsCache.get(clean);
    if (cached && Date.now() - cached.timestamp < 5 * 60 * 1000) {
      res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
      return res.status(200).json({ username: clean, achievements: cached.achievements });
    }

    const ghRes = await fetch(`https://github.com/${encodeURIComponent(clean)}?tab=achievements`, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!ghRes.ok) {
      return res.status(ghRes.status).json({ achievements: [] });
    }

    const html = await ghRes.text();
    const slugMatches = Array.from(html.matchAll(/data-achievement-slug="([^"]+)"/g)).map((m) => m[1]);
    const queryMatches = Array.from(html.matchAll(/[?&]achievement=([a-z0-9-]+)/gi)).map((m) => m[1].toLowerCase());
    const unique = Array.from(new Set([...slugMatches, ...queryMatches]));

    achievementsCache.set(clean, { achievements: unique, timestamp: Date.now() });
    res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
    return res.status(200).json({ username: clean, achievements: unique });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Internal error', achievements: [] });
  }
}
