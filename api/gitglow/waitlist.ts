import type { VercelRequest, VercelResponse } from '@vercel/node';
import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import { Resend } from 'resend';
import { checkWaitlistIpLimit } from '../../src/lib/gitglow/bot-guard';

function getServerDb() {
  if (admin.apps.length === 0) {
    admin.initializeApp({
      projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    });
  }
  return getFirestore(admin.app(), process.env.VITE_FIREBASE_FIRESTORE_DB_ID);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  const ipGuard = checkWaitlistIpLimit(clientIp);
  if (!ipGuard.allowed) {
    return res.status(ipGuard.status || 429).json({ error: ipGuard.error });
  }

  try {
    const { badgeName, email, githubUsername } = req.body || {};
    const cleanBadge = typeof badgeName === 'string' ? badgeName.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanGithub = typeof githubUsername === 'string' ? githubUsername.trim().replace(/^@/, '') : '';

    if (!cleanBadge) {
      return res.status(400).json({ error: 'Badge name is required.' });
    }
    if (!EMAIL_RE.test(cleanEmail)) {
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
          html: `
            <div style="font-family:Inter,system-ui,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0a0a0c;color:#f4f4f5;border-radius:16px;">
              <h2 style="margin:0 0 12px;color:#d7ff36;">GitGlow Waitlist Confirmed</h2>
              <p style="margin:0 0 12px;line-height:1.6;color:#d4d4d8;">
                You're on the list for <strong>${cleanBadge}</strong>${cleanGithub ? ` (@${cleanGithub})` : ''}.
              </p>
              <p style="margin:0;line-height:1.6;color:#a1a1aa;font-size:14px;">
                We'll send you one email when automation &amp; walkthrough support for this badge goes live.
              </p>
            </div>
          `,
        });
        emailSent = true;
      } catch (mailErr) {
        console.warn('[GitGlow Waitlist] Resend confirmation skipped:', mailErr);
      }
    }

    return res.status(200).json({ ok: true, emailSent });
  } catch (err: any) {
    console.error('[GitGlow Waitlist] Error:', err);
    return res.status(500).json({ error: err?.message || 'Could not save notification request.' });
  }
}
