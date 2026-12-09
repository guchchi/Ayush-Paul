import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  GitBranch,
  Terminal,
  ExternalLink,
  ChevronRight,
  Key,
} from 'lucide-react';
import { GitGlowNavbar } from '../../../components/gitglow/GitGlowNavbar';
import { GitGlowFooter } from '../../../components/gitglow/GitGlowFooter';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { connectGitHubForGitGlow } from '../../../lib/gitglow/gitglow-auth';
import { useSEO } from '../../../hooks/useSEO';
import '../../../components/gitglow/gitglow-theme.css';

export const GitGlowHowItWorksPage: React.FC = () => {
  useSEO({
    title: 'How GitGlow Works — Security, OAuth Scope & Sandbox Architecture',
    description:
      'Learn how GitGlow scans public GitHub achievements, why it uses an isolated public sandbox repository, and how CLI vs 1-click OAuth workflows stay safe.',
    keywords: 'gitglow how it works, github badges safe, github oauth scope, sandbox repository',
    url: 'https://gitglow.in/how-it-works',
    image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
  });
  const { connectedUser, setConnectedUser, isScanning, setTargetUsername, runScan } = useGitGlowStore();

  const isGitGlowHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'gitglow.in' ||
      window.location.hostname === 'www.gitglow.in');
  const homePath = isGitGlowHost ? '/' : '/blueprints/gitglow';
  const enginePath = isGitGlowHost ? '/engine' : '/blueprints/gitglow/engine';

  return (
    <div className="gitglow-theme min-h-screen bg-background text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-hidden font-sans">
      {/* Navbar */}
      <GitGlowNavbar
        connectedUser={connectedUser ? { username: connectedUser.githubUsername, avatarUrl: connectedUser.avatarUrl || undefined } : null}
        onConnectGitHub={async () => {
          try {
            const user = await connectGitHubForGitGlow();
            if (!user) return;
            setConnectedUser(user);
          } catch (e: any) {
            alert(e.message);
          }
        }}
      />

      {/* Breadcrumb Bar */}
      <div className="border-b border-white/10 bg-white/[0.02]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-2 text-xs text-muted-foreground">
          {!isGitGlowHost && (
            <>
              <Link to="/blueprints" className="hover:text-foreground transition-colors">Blueprints</Link>
              <ChevronRight className="w-3.5 h-3.5" />
            </>
          )}
          <Link to={homePath} className="hover:text-foreground transition-colors">GitGlow</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-primary font-medium">How It Works</span>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-12">
        {/* Header */}
        <div className="space-y-4 text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-xs font-semibold text-primary uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Zero-BS Security &amp; Transparency</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-heading text-foreground tracking-tight leading-[1.12]">
            How GitGlow Works Under the Hood
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Everything you need to know about what GitGlow does, what permissions we ask for, and why your GitHub account remains 100% secure.
          </p>
        </div>

        {/* Section 1: The Core Architecture */}
        <section className="p-6 sm:p-8 rounded-2xl bg-white/[0.03] border border-white/10 space-y-6">
          <h2 className="text-lg sm:text-xl font-bold font-heading text-foreground flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-primary shrink-0" />
            <span>1. The 3-Step Execution Model</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-2">
              <div className="font-bold text-foreground text-sm font-heading">Step 1: Public Read Audit</div>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                We read public GitHub profile endpoints to calculate which achievements are already unlocked. Zero authentication required.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-2">
              <div className="font-bold text-foreground text-sm font-heading">Step 2: Isolated Sandbox Actions</div>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                When you click Claim, the workflow creates an isolated <code className="font-code text-primary">dev-sandbox-*</code> repo in your account (customizable) and triggers genuine git events.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-2">
              <div className="font-bold text-foreground text-sm font-heading">Step 3: GitHub Verification</div>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                GitHub’s own achievement backend evaluates the public git commit/PR event and automatically awards the badge to your profile.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: Two-Column Safety Matrix */}
        <section className="space-y-5">
          <h2 className="text-lg sm:text-xl font-bold font-heading text-foreground">
            2. The Strict Safety Matrix
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-6 rounded-2xl bg-emerald-500/[0.04] border border-emerald-500/25 space-y-4">
              <div className="text-emerald-400 font-bold text-sm font-heading flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>What The Bot Does</span>
              </div>
              <ul className="space-y-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold shrink-0">✓</span>
                  <span>Creates an isolated public sandbox repository (<code className="font-code text-foreground">dev-sandbox-*</code>).</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold shrink-0">✓</span>
                  <span>Stages standard RFC 5118 Git commit trailers (<code className="font-code text-foreground">Co-authored-by</code>).</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold shrink-0">✓</span>
                  <span>Merges feature branches into the default branch via GitHub REST API.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold shrink-0">✓</span>
                  <span>Can be safely deleted by you at any time once badges appear.</span>
                </li>
              </ul>
            </div>

            <div className="p-6 rounded-2xl bg-rose-500/[0.04] border border-rose-500/25 space-y-4">
              <div className="text-rose-400 font-bold text-sm font-heading flex items-center gap-2">
                <XCircle className="w-5 h-5 shrink-0" />
                <span>What It Never Does</span>
              </div>
              <ul className="space-y-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-rose-400 font-bold shrink-0">✗</span>
                  <span>Never touches your existing personal repositories or organizations.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-400 font-bold shrink-0">✗</span>
                  <span>Never asks for passwords or private personal access tokens.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-400 font-bold shrink-0">✗</span>
                  <span>Never generates fake commits, fake green squares, or star swaps.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-400 font-bold shrink-0">✗</span>
                  <span>Never accesses private repositories or internal company code.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Section 3: Exact OAuth Permissions */}
        <section className="p-6 sm:p-8 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
          <h2 className="text-lg sm:text-xl font-bold font-heading text-foreground flex items-center gap-2">
            <Key className="w-5 h-5 text-sky-400 shrink-0" />
            <span>3. Why Does GitGlow Need GitHub OAuth?</span>
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            GitHub does not allow OAuth apps to request single-repo access, so we must request the standard <code className="font-code text-primary">repo</code> scope. However, GitGlow&apos;s code only ever touches your isolated <strong className="text-foreground">sandbox repository</strong> and performs only these exact API actions:
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-muted-foreground">
            <li className="p-3 rounded-xl bg-white/[0.02] border border-white/10">• Create / reuse isolated <code className="font-code text-foreground">dev-sandbox-*</code> repo</li>
            <li className="p-3 rounded-xl bg-white/[0.02] border border-white/10">• Open &amp; close a test issue (Quickdraw)</li>
            <li className="p-3 rounded-xl bg-white/[0.02] border border-white/10">• Create branch, commit &amp; merge PR (Pull Shark / YOLO / Pair)</li>
            <li className="p-3 rounded-xl bg-white/[0.02] border border-white/10">• Post Q&amp;A comment in <code className="font-code text-foreground">GitGlow-Community</code> (Galaxy Brain)</li>
          </ul>
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-2">
            <div className="text-xs sm:text-sm font-bold text-foreground">You have complete control:</div>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              You can revoke GitGlow’s OAuth authorization in 1 click at any time through your official GitHub Settings:
            </p>
            <a
              href="https://github.com/settings/applications"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-primary font-semibold hover:underline pt-1"
            >
              <span>GitHub Account Settings → Authorized OAuth Apps → Revoke</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>
        </section>

        {/* Section 4: Manual Option */}
        <section className="p-6 sm:p-8 rounded-2xl bg-white/[0.03] border border-white/10 text-center space-y-4">
          <h2 className="text-lg sm:text-xl font-bold font-heading text-foreground">
            Don&apos;t Want to Connect via OAuth?
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">
            You don&apos;t have to! You can run every recipe manually on your own machine using the official GitHub CLI.
          </p>
          <div className="pt-2">
            <Link
              to={enginePath}
              className="min-h-[44px] inline-flex items-center gap-2 px-6 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs tracking-wide transition-colors"
            >
              <Terminal className="w-4 h-4 shrink-0" />
              <span>Open Interactive CLI Engine →</span>
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <GitGlowFooter
        onScan={async (user) => {
          setTargetUsername(user);
          await runScan(user);
        }}
        isScanning={isScanning}
      />
    </div>
  );
};
export default GitGlowHowItWorksPage;
