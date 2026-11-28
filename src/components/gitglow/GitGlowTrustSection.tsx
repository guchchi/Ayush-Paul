import React from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Lock,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';

export const GitGlowTrustSection: React.FC = () => {
  return (
    <section
      id="trust"
      className="scroll-mt-20 sm:scroll-mt-24 py-16 md:py-24 bg-background text-foreground border-t border-border/40"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-14 flex flex-col items-center gap-3">
          <Badge variant="outline" className="px-3 py-1 rounded-full bg-card border-border text-xs font-medium text-muted-foreground">
            <ShieldCheck className="size-3.5 text-primary" />
            <span>Trust &amp; Security Architecture</span>
          </Badge>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold font-heading tracking-tight text-foreground">
            How It Works: Transparent, Safe, &amp; Legal
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground font-normal">
            GitGlow never asks for your password or alters existing code. Every achievement is
            earned by executing genuine git workflows inside your own sandbox repository.
          </p>
        </div>

        {/* 3 Step Workflow */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
          <Card className="p-6 gap-3">
            <div className="size-9 rounded-lg bg-secondary border border-border flex items-center justify-center font-semibold text-sm text-foreground font-heading">
              1
            </div>
            <h3 className="text-base font-semibold text-foreground font-heading">
              Scan Public Profile
            </h3>
            <p className="text-xs text-muted-foreground font-normal leading-relaxed">
              Enter any GitHub handle. GitGlow queries GitHub’s public GraphQL and REST APIs to
              audit which achievement criteria are already satisfied.
            </p>
          </Card>

          <Card className="p-6 gap-3">
            <div className="size-9 rounded-lg bg-secondary border border-border flex items-center justify-center font-semibold text-sm text-foreground font-heading">
              2
            </div>
            <h3 className="text-base font-semibold text-foreground font-heading">
              Execute 1-Click Sandbox
            </h3>
            <p className="text-xs text-muted-foreground font-normal leading-relaxed">
              When you click Claim, the agent creates an isolated{' '}
              <code className="text-foreground font-code bg-secondary px-1 py-0.5 rounded">
                gitglow-sandbox
              </code>{' '}
              repo in your account and stages verified git events.
            </p>
          </Card>

          <Card className="p-6 gap-3">
            <div className="size-9 rounded-lg bg-secondary border border-border flex items-center justify-center font-semibold text-sm text-foreground font-heading">
              3
            </div>
            <h3 className="text-base font-semibold text-foreground font-heading">
              GitHub Verifies &amp; Awards
            </h3>
            <p className="text-xs text-muted-foreground font-normal leading-relaxed">
              GitHub’s backend parses the merged PR or closed issue. The official achievement badge
              appears on your profile within hours to days.
            </p>
          </Card>
        </div>

        {/* 2-Column Matrix + Live Terminal Visualizer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Two-Column Matrix (7 Cols) */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* What the Bot Does */}
            <Card className="p-6 gap-4 border-[var(--success-border)]">
              <div className="flex items-center gap-2 text-[var(--success)] font-semibold text-sm font-heading">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>What The Bot Does</span>
              </div>
              <ul className="flex flex-col gap-3 text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-[var(--success)] font-bold">✓</span>
                  <span>
                    Creates an isolated public test repository (
                    <code className="text-foreground">gitglow-sandbox</code>).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[var(--success)] font-bold">✓</span>
                  <span>Stages valid RFC git commit trailers and pull requests.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[var(--success)] font-bold">✓</span>
                  <span>Merges feature branches into the default branch automatically.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[var(--success)] font-bold">✓</span>
                  <span>Can be audited or deleted by you at any time.</span>
                </li>
              </ul>
            </Card>

            {/* What the Bot NEVER Does */}
            <Card className="p-6 gap-4 border-destructive/25">
              <div className="flex items-center gap-2 text-rose-400 font-semibold text-sm font-heading">
                <XCircle className="size-4 shrink-0" />
                <span>What It Never Does</span>
              </div>
              <ul className="flex flex-col gap-3 text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-rose-400 font-bold">✗</span>
                  <span>Never touches your existing repositories, stars, or orgs.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-400 font-bold">✗</span>
                  <span>Never asks for your password or private personal tokens.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-400 font-bold">✗</span>
                  <span>Never generates fake commits, fake streaks, or bot stars.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-400 font-bold">✗</span>
                  <span>Never prevents you from revoking OAuth access in 1 click.</span>
                </li>
              </ul>
            </Card>

            {/* Revoke Permission link */}
            <div className="sm:col-span-2 pt-1 flex flex-wrap items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Lock className="size-3.5 text-muted-foreground" />
                <span>Permissions limited strictly to sandbox repository management.</span>
              </div>
              <a
                href="https://github.com/settings/applications"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline flex items-center gap-1 font-medium mt-1 sm:mt-0"
              >
                <span>Revoke OAuth anytime in GitHub Settings</span>
                <ExternalLink className="size-3" />
              </a>
            </div>
          </div>

          {/* Right Column: Terminal Visualizer (5 Cols) */}
          <Card className="lg:col-span-5 p-5 gap-3 font-code">
            <div className="flex items-center justify-between pb-3 border-b border-border text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <div className="size-2.5 rounded-full bg-rose-500/70" />
                <div className="size-2.5 rounded-full bg-amber-500/70" />
                <div className="size-2.5 rounded-full bg-emerald-500/70" />
                <span className="ml-2 font-medium text-foreground">sandbox-runner.sh</span>
              </div>
              <Badge variant="outline" className="text-[10px] font-medium gap-1.5">
                <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                LIVE LOOP
              </Badge>
            </div>

            <div className="text-xs flex flex-col gap-2 py-1 text-muted-foreground leading-relaxed">
              <div className="text-foreground">
                <span className="text-primary">$</span> git checkout -b feat/pull-shark-audit
              </div>
              <div className="text-muted-foreground">
                Switched to a new branch &apos;feat/pull-shark-audit&apos;
              </div>
              <div className="text-foreground">
                <span className="text-primary">$</span> git commit --allow-empty -m &quot;feat:
                verified co-author RFC&quot;
              </div>
              <div className="text-[var(--success)] text-[11px]">
                [feat/pull-shark-audit 8a2f1c9] Co-authored-by: GitGlow Agent
              </div>
              <div className="text-foreground">
                <span className="text-primary">$</span> gh pr merge --auto --merge
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--success-surface)] border border-[var(--success-border)] text-[var(--success)] text-[11px]">
                ✓ PR #1 merged into main. Event queued for GitHub Achievement verification.
              </div>
            </div>

            <div className="pt-2 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Duration: ~15 seconds</span>
              <Link
                to="/blueprints/gitglow/how-it-works"
                className="text-primary hover:underline flex items-center gap-1 font-sans font-medium"
              >
                <span>Full Security Deep Dive →</span>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
};
