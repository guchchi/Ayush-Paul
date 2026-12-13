import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, ShieldCheck, Sparkles, Terminal, Trophy } from 'lucide-react';
import { GITHUB_BADGES } from '../../../data/gitglow/github-badges';
import { GitGlowFooter } from '../../../components/gitglow/GitGlowFooter';
import { GitGlowNavbar } from '../../../components/gitglow/GitGlowNavbar';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { connectGitHubForGitGlow } from '../../../lib/gitglow/gitglow-auth';
import { useSEO } from '../../../hooks/useSEO';
import { cn } from '../../../lib/utils';
import { isGitGlowHost as checkGitGlowHost } from '../../../lib/domain';
import '../../../components/gitglow/gitglow-theme.css';

const CORE_FIVE_IDS = [
  'quickdraw',
  'pull-shark',
  'yolo',
  'pair-extraordinaire',
  'galaxy-brain',
] as const;

export const GitGlowBadgesIndexPage: React.FC = () => {
  const isGitGlowHost = checkGitGlowHost();
  const base = isGitGlowHost ? '' : '/blueprints/gitglow';
  const homePath = isGitGlowHost ? '/' : '/blueprints/gitglow';

  const coreBadges = CORE_FIVE_IDS.map((id) =>
    GITHUB_BADGES.find((b) => b.id === id)
  ).filter((b): b is NonNullable<typeof b> => Boolean(b));

  const otherBadges = GITHUB_BADGES.filter(
    (b) => !CORE_FIVE_IDS.includes(b.id as (typeof CORE_FIVE_IDS)[number])
  );

  useSEO({
    title: 'All GitHub Profile Badges & Unlock Guides (2026) | GitGlow',
    description:
      'Explore all 5 achievable GitHub badges — Quickdraw, Pull Shark, YOLO, Pair Extraordinaire & Galaxy Brain — with CLI commands and guides. Scan free.',
    keywords:
      'github badges list, all github achievements, quickdraw, pull shark, yolo, pair extraordinaire, galaxy brain, starstruck, gitglow',
    url: 'https://gitglow.in/badges',
    image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'All GitHub Profile Badges & Guides (2026)',
      url: 'https://gitglow.in/badges',
      description:
        'Index of achievable and legacy GitHub profile badges with exact requirements, CLI steps, and interactive sandbox workflows.',
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: coreBadges.map((b, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: b.name,
          url: `https://gitglow.in/badges/${b.id}`,
          description: b.howToGet,
        })),
      },
    },
  });

  const { connectedUser, setConnectedUser } = useGitGlowStore();

  return (
    <div className="gitglow-theme min-h-[100dvh] bg-background text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-hidden">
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
      <main className="max-w-6xl mx-auto px-4 sm:px-8 pt-12 pb-20 space-y-16">
        {/* Asymmetric Hero Header (Grid-First, Left-Aligned + Quick Stats Panel) */}
        <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-b border-white/10 pb-10">
          <div className="lg:col-span-8 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-primary text-xs font-bold uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5" />
              <span>GitHub Achievements Directory</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold font-heading tracking-tight text-foreground leading-[1.1]">
              5 Achievable GitHub Badges,{' '}
              <span className="text-primary">Step by Step</span>
            </h1>
            <p className="text-base text-muted-foreground max-w-2xl leading-relaxed">
              GitGlow helps students claim GitHub achievement badges. Explore all 5 actionable badges below for the full trigger checklist, copyable CLI commands, or 1-click sandbox workflow.
            </p>
          </div>

          <div className="lg:col-span-4 grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
              <div className="text-2xl font-bold font-heading text-primary">5</div>
              <div className="text-xs text-muted-foreground">Actionable badges</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
              <div className="text-2xl font-bold font-heading text-foreground">100% Free</div>
              <div className="text-xs text-muted-foreground">CLI or OAuth sandbox</div>
            </div>
            <Link
              to={homePath}
              className="col-span-2 min-h-[44px] px-5 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center justify-between transition-colors"
            >
              <span>Scan Your Profile in 3s</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </header>

        {/* Primary 5 Achievable Badges — 2-Column Bento Grid (5th item spans full width on md+) */}
        <section aria-labelledby="achievable-badges-heading" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2
                id="achievable-badges-heading"
                className="text-xl sm:text-2xl font-bold font-heading text-foreground"
              >
                Core Unlockable Badges
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Supported by both plain <code className="text-primary">git</code> / <code className="text-primary">gh</code> CLI recipes and GitGlow&apos;s isolated sandbox workflows.
              </p>
            </div>
            <Link
              to={`${base}/learn`}
              className="min-h-[44px] px-4 py-2 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-foreground inline-flex items-center gap-2 self-start sm:self-auto transition-colors"
            >
              <Terminal className="w-3.5 h-3.5 text-primary" />
              <span>CLI Reference Docs</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {coreBadges.map((badge, index) => {
              const isFullSpan = index === coreBadges.length - 1;
              return (
                <article
                  key={badge.id}
                  className={cn(
                    'gitglow-glass-panel rounded-3xl p-6 sm:p-7 border border-white/10 hover:border-primary/40 transition-colors grid gap-6',
                    isFullSpan
                      ? 'md:col-span-2 md:grid-cols-12 items-center'
                      : 'grid-cols-1 content-between'
                  )}
                >
                  <div className={cn('space-y-4', isFullSpan && 'md:col-span-8')}>
                    <div className="grid grid-cols-[64px_1fr] gap-4 items-center">
                      <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center p-2 shrink-0">
                        <img
                          src={badge.image}
                          alt={`${badge.name} GitHub badge`}
                          className="w-12 h-12 object-contain"
                          loading="lazy"
                        />
                      </div>
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg sm:text-xl font-bold font-heading text-foreground">
                            {badge.name}
                          </h3>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/15 text-primary border border-primary/25">
                            {badge.difficulty}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>{badge.statusLabel}</span>
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-foreground/90 leading-relaxed">
                      {badge.howToGet}
                    </p>

                    <div className="text-xs text-muted-foreground leading-relaxed flex items-start gap-2 pt-1">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{badge.tagline}</span>
                    </div>

                    {badge.tiers && badge.tiers.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {badge.tiers.map((tier) => (
                          <span
                            key={tier.level}
                            className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-[11px] font-code text-muted-foreground"
                          >
                            {tier.level}: {tier.threshold}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div
                    className={cn(
                      'grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2',
                      isFullSpan && 'md:col-span-4 md:grid-cols-1 pt-0'
                    )}
                  >
                    <Link
                      to={`${base}/badges/${badge.id}`}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <span>Read {badge.name} Guide</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to={`${base}/engine?badge=${badge.id}`}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-foreground text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-primary" />
                      <span>Open in Engine</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Secondary Section: Community Milestones & Legacy Retired Badges */}
        <section aria-labelledby="other-badges-heading" className="space-y-6 pt-4 border-t border-white/10">
          <div className="space-y-1">
            <h2
              id="other-badges-heading"
              className="text-lg sm:text-xl font-bold font-heading text-foreground"
            >
              Community &amp; Legacy GitHub Achievements
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Milestone badges requiring organic community stars or sponsorship, plus retired historical snapshots.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {otherBadges.map((badge) => (
              <Link
                key={badge.id}
                to={`${base}/badges/${badge.id}`}
                className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/10 hover:border-white/25 transition-colors grid grid-cols-[48px_1fr_auto] items-center gap-4 min-h-[76px]"
              >
                <div className="w-12 h-12 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center p-1.5 shrink-0">
                  <img
                    src={badge.image}
                    alt={`${badge.name} GitHub achievement`}
                    className="w-9 h-9 object-contain"
                    loading="lazy"
                  />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold font-heading text-foreground">
                      {badge.name}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/[0.06] text-muted-foreground border border-white/10">
                      {badge.statusLabel}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {badge.howToGet}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
              </Link>
            ))}
          </div>
        </section>

        {/* Safety Callout */}
        <section className="p-6 rounded-2xl bg-white/[0.02] border border-white/10 grid grid-cols-1 md:grid-cols-[1fr_auto] items-center gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold font-heading text-foreground">
                Zero Fake Commits. Isolated Sandbox Only.
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Every workflow runs inside an isolated public sandbox repository on your account or via your own local CLI terminal. Read our full architecture breakdown anytime.
              </p>
            </div>
          </div>
          <Link
            to={`${base}/how-it-works`}
            className="min-h-[44px] px-5 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-foreground inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
          >
            <span>How GitGlow Works</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>
      </main>

      <GitGlowFooter />
    </div>
  );
};
