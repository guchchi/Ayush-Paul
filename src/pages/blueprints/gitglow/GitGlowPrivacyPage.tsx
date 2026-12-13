import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Lock, Shield, Trash2 } from 'lucide-react';
import { useSEO } from '../../../hooks/useSEO';
import { isGitGlowHost as checkGitGlowHost } from '../../../lib/domain';
import { GitGlowFooter } from '../../../components/gitglow/GitGlowFooter';
import { GitGlowNavbar } from '../../../components/gitglow/GitGlowNavbar';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { connectGitHubForGitGlow } from '../../../lib/gitglow/gitglow-auth';
import '../../../components/gitglow/gitglow-theme.css';

export const GitGlowPrivacyPage: React.FC = () => {
  const isGitGlowHost = checkGitGlowHost();
  const homePath = isGitGlowHost ? '/' : '/blueprints/gitglow';

  useSEO({
    title: 'GitGlow Privacy Policy',
    description:
      'How GitGlow handles your GitHub OAuth session, public profile scans, sandbox repository actions, and waitlist emails.',
    url: 'https://gitglow.in/privacy',
    image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
  });

  const { connectedUser, setConnectedUser } = useGitGlowStore();

  return (
    <div className="gitglow-theme min-h-screen bg-background text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-hidden">
      <GitGlowNavbar
        connectedUser={
          connectedUser
            ? { username: connectedUser.githubUsername, avatarUrl: connectedUser.avatarUrl || undefined }
            : null
        }
        onConnectGitHub={async () => {
          try {
            const user = await connectGitHubForGitGlow();
            setConnectedUser(user);
          } catch {}
        }}
      />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-12 pb-16 flex flex-col gap-10">
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-white/10 pb-8">
          <Link
            to={homePath}
            className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back to GitGlow</span>
          </Link>
          <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 text-primary border border-primary/25 text-xs font-code font-semibold">
            <Shield size={12} />
            <span>Last updated: December 2026</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-heading tracking-tight text-foreground">
            Privacy Policy —{' '}
            <span className="font-editorial-serif italic font-normal text-primary">GitGlow</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
            Plain-English summary of what data GitGlow accesses, what we never touch, and how you can revoke access anytime.
          </p>
        </div>

        {/* Sections */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <section className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-3">
            <h2 className="text-lg font-bold font-heading text-foreground">1. What We Collect</h2>
            <ul className="flex flex-col gap-2 text-sm text-muted-foreground leading-relaxed">
              <li>• <strong className="text-foreground">Public GitHub profile:</strong> Username, avatar, and public PR/issue/achievement counts when you run a scan.</li>
              <li>• <strong className="text-foreground">GitHub OAuth token:</strong> Only when you click Connect GitHub, used strictly to run your requested sandbox actions.</li>
              <li>• <strong className="text-foreground">Email address:</strong> Only if you voluntarily submit your email for &ldquo;Notify Me When Ready&rdquo; waitlist updates.</li>
            </ul>
          </section>

          <section className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-3">
            <h2 className="text-lg font-bold font-heading text-foreground">2. What We Never Do</h2>
            <ul className="flex flex-col gap-2 text-sm text-muted-foreground leading-relaxed">
              <li>• We <strong className="text-foreground">never</strong> ask for your GitHub password (standard GitHub OAuth only).</li>
              <li>• We <strong className="text-foreground">never</strong> sell, rent, or trade your data or tokens to third parties.</li>
              <li>• We <strong className="text-foreground">never</strong> touch your existing repositories, organizations, or private code.</li>
              <li>• <strong className="text-foreground">OAuth Scope Note:</strong> Due to GitHub&apos;s OAuth limitations, we must request broad repository permissions (<code className="font-code text-xs">repo</code>). However, GitGlow&apos;s code only accesses the single isolated sandbox repository (e.g. <code className="font-code text-primary">dev-sandbox-*</code>, customizable by you) it creates for you — we do not read, write, or store data from any other repository in your account.</li>
            </ul>
          </section>

          <section className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-3">
            <h2 className="text-lg font-bold font-heading text-foreground">3. What the Bot &amp; Pair Flow Do</h2>
            <ul className="flex flex-col gap-2 text-sm text-muted-foreground leading-relaxed">
              <li>• Creates or reuses one isolated public sandbox repo on your account (never touches your existing repos).</li>
              <li>• Opens/merges pull requests or closes issues inside that sandbox repo using your explicit OAuth session.</li>
              <li>• <strong className="text-foreground">Pair Extraordinaire data flow:</strong> Your browser requests a rotated companion bot handle &amp; public noreply email (<code className="font-code text-xs">ID+username@users.noreply.github.com</code>) from <code className="font-code text-xs">/api/gitglow/bot/reserve-pair-coauthor</code> (or resolves a friend/2nd-account handle you enter via GitHub&apos;s public <code className="font-code text-xs">/users</code> API), adds a <code className="font-code text-xs">Co-authored-by</code> trailer in your sandbox commit, and merges the PR after a short review delay.</li>
              <li>• <strong className="text-foreground">Galaxy Brain:</strong> Uses our companion bot pool in <code className="font-code text-primary">GitGlow-Community</code> public discussion repos only.</li>
            </ul>
          </section>

          <section className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-3">
            <h2 className="text-lg font-bold font-heading text-foreground">4. Where Data Is Stored</h2>
            <ul className="flex flex-col gap-2 text-sm text-muted-foreground leading-relaxed">
              <li>• <strong className="text-foreground">Browser session:</strong> Your OAuth token, scan cache, custom sandbox repo name, and claim progress stay in your browser&apos;s <code className="font-code text-xs">localStorage</code>.</li>
              <li>• <strong className="text-foreground">Firebase Auth &amp; Firestore:</strong> Used for GitHub OAuth sign-in, waitlist email requests, daily per-user/per-bot rate-limit counters (handle + date only), and the delayed Galaxy Brain accept queue.</li>
            </ul>
          </section>
        </div>

        {/* User Rights & Third-Party */}
        <section className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Lock size={16} className="text-primary shrink-0" />
            <h2 className="text-lg font-bold font-heading text-foreground">5. Your Rights &amp; Third-Party Services</h2>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            GitGlow relies on the <strong className="text-foreground">GitHub API</strong> and <strong className="text-foreground">Firebase</strong>. You can revoke GitGlow&apos;s access at any time from your GitHub account settings or by clicking Disconnect in the top-right menu.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="https://github.com/settings/applications"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Revoke on GitHub</span>
              <ExternalLink size={12} />
            </a>
            <a
              href="mailto:support@gitglow.in?subject=GitGlow%20Data%20Deletion%20Request"
              className="min-h-[44px] px-4 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 transition-colors"
            >
              <Trash2 size={12} />
              <span>Request Data Deletion (support@gitglow.in)</span>
            </a>
          </div>
        </section>
      </main>

      <GitGlowFooter />
    </div>
  );
};
