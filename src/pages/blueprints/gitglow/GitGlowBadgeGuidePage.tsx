import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  Info,
  Sparkles,
} from 'lucide-react';
import { GITHUB_BADGES } from '../../../data/gitglow/github-badges';
import {
  ACHIEVABLE_BADGE_IDS,
  BADGE_GUIDE_SPECS,
  isAchievableBadgeId,
  buildBadgeGuideSchema,
  buildBadgeMetaDescription,
} from '../../../data/gitglow/badge-guide-content';
import { GitGlowFooter } from '../../../components/gitglow/GitGlowFooter';
import { Card } from '../../../components/ui/card';
import { useSEO } from '../../../hooks/useSEO';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { cn } from '../../../lib/utils';
import { isGitGlowHost as checkGitGlowHost } from '../../../lib/domain';
import '../../../components/gitglow/gitglow-theme.css';

export const GitGlowBadgeGuidePage: React.FC = () => {
  const { badgeId } = useParams<{ badgeId: string }>();
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const isGitGlowHost = checkGitGlowHost();
  const base = isGitGlowHost ? '' : '/blueprints/gitglow';
  const homePath = isGitGlowHost ? '/' : '/blueprints/gitglow';

  const { connectedUser, scanAnalysis, isBadgeOwned, isBadgeIndexingQueued } = useGitGlowStore();

  const badge = GITHUB_BADGES.find((b) => b.id === badgeId) || GITHUB_BADGES[0];
  const spec = BADGE_GUIDE_SPECS[badge.id] || BADGE_GUIDE_SPECS.quickdraw;
  const isAchievable = isAchievableBadgeId(badge.id);

  const activeHandle = connectedUser?.githubUsername || scanAnalysis?.user?.login || null;
  const ownedOnProfile = Boolean(activeHandle && isBadgeOwned(badge.id));
  const queuedOnProfile = Boolean(activeHandle && isBadgeIndexingQueued(badge.id));

  const h1Text = isAchievable
    ? `How do you get the ${badge.name} badge?`
    : `What is the ${badge.name} badge?`;

  const pageTitle = `${h1Text} | GitGlow`;
  const canonicalUrl = `https://gitglow.in/badges/${badge.id}`;

  useSEO({
    title: pageTitle,
    description: buildBadgeMetaDescription(spec.directAnswer),
    keywords: `${badge.name.toLowerCase()} github badge, github achievements, ${badge.id}, gitglow`,
    url: canonicalUrl,
    image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
    schema: buildBadgeGuideSchema(badge, spec),
  });

  const handleCopyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard?.writeText(cmd);
    } catch {
      // Ignore restricted clipboard contexts
    }
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 2000);
  };

  // Pick 4 related badges (prioritizing achievable guides first for internal linking)
  const relatedBadges = [
    ...GITHUB_BADGES.filter(
      (b) => b.id !== badge.id && isAchievableBadgeId(b.id)
    ),
    ...GITHUB_BADGES.filter(
      (b) => b.id !== badge.id && !isAchievableBadgeId(b.id)
    ),
  ].slice(0, 4);

  return (
    <div className="gitglow-theme min-h-[100dvh] bg-background text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-hidden font-sans">
      <main className="max-w-4xl mx-auto px-4 sm:px-8 pt-28 pb-16 space-y-12">
        {/* 1. Breadcrumb: Home > Badges > [Badge Name] */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-muted-foreground"
        >
          <Link
            to={homePath}
            className="min-h-[44px] inline-flex items-center px-1 hover:text-foreground transition-colors"
          >
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <Link
            to={`${base}/badges`}
            className="min-h-[44px] inline-flex items-center px-1 hover:text-foreground transition-colors"
          >
            Badges
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="text-foreground font-semibold px-1" aria-current="page">
            {badge.name}
          </span>
        </nav>

        {/* 2. H1 Question Header + Official Artwork + 3. Direct Answer + 4. Quick Facts Row */}
        <header className="space-y-6 border-b border-white/10 pb-10">
          <div className="grid grid-cols-1 sm:grid-cols-[88px_1fr] gap-5 items-center">
            <div className="w-20 h-20 sm:w-[88px] sm:h-[88px] rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center p-3 shrink-0">
              <picture>
                <source type="image/webp" srcSet={`/images/badges/${badge.id}.webp`} />
                <img
                  src={badge.image}
                  alt={`${badge.name} GitHub achievement artwork`}
                  className="w-14 h-14 object-contain"
                />
              </picture>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-heading text-foreground tracking-tight leading-[1.12]">
              {h1Text}
            </h1>
          </div>

          {/* 3. Direct Answer Block (40-60 words right under H1) */}
          <p className="text-base sm:text-lg text-foreground/90 leading-relaxed max-w-3xl">
            {spec.directAnswer}
          </p>

          {/* 4. Quick Facts Row */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {isAchievable ? (
              <>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary/15 border border-primary/30 text-primary text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Claimable</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-foreground text-xs font-medium">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>Time: {spec.estimatedTime}</span>
                </span>
                <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-foreground text-xs font-medium">
                  Difficulty: {badge.difficulty}
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.05] border border-white/10 text-muted-foreground text-xs font-medium">
                  <Info className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Informational only</span>
                </span>
                {spec.availabilityLabel && (
                  <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-muted-foreground text-xs font-medium">
                    Scope: {spec.availabilityLabel}
                  </span>
                )}
              </>
            )}
          </div>

          {/* Above-the-Fold Action Strip */}
          {isAchievable ? (
            <div className="mt-2 p-4 sm:p-5 rounded-2xl bg-primary/[0.06] border border-primary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <p className="text-sm sm:text-base font-bold font-heading text-foreground">
                  {ownedOnProfile && activeHandle
                    ? `On @${activeHandle}'s profile`
                    : queuedOnProfile && activeHandle
                    ? `Queued for @${activeHandle} (GitHub indexing)`
                    : activeHandle
                    ? `@${activeHandle} is missing ${badge.name} — unlock in ${spec.estimatedTime}`
                    : `Skip manual git setup? Unlock ${badge.name} in ${spec.estimatedTime}`}
                </p>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {ownedOnProfile
                    ? 'This badge is already verified on your profile. Check the remaining achievable badges.'
                    : 'Guided workflow inside one isolated public sandbox repo — zero access to private or other repos.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  to={ownedOnProfile ? `${base}/engine` : `${base}/engine?badge=${badge.id}`}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {ownedOnProfile
                      ? 'Check other badges'
                      : queuedOnProfile
                      ? 'View progress'
                      : `Unlock ${badge.name} on GitGlow`}
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                {!ownedOnProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      document
                        .getElementById('steps-heading')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="min-h-[44px] px-3 inline-flex items-center text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  >
                    Or manual CLI ↓
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-2 p-4 sm:p-5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {badge.name} cannot be unlocked via 1-click automation, but{' '}
                <span className="text-foreground font-semibold">
                  {ACHIEVABLE_BADGE_IDS.length} official GitHub badges
                </span>{' '}
                can be earned in ~2 minutes today.
              </p>
              <Link
                to={`${base}/badges`}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs sm:text-sm font-semibold text-foreground inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
              >
                <span>See {ACHIEVABLE_BADGE_IDS.length} claimable badges</span>
                <ArrowRight className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              </Link>
            </div>
          )}
        </header>

        {/* 5. Numbered Steps + CLI (Achievable) OR Plain Explanation (Informational) */}
        {isAchievable ? (
          <section aria-labelledby="steps-heading" className="space-y-8">
            <div className="space-y-2">
              <h2
                id="steps-heading"
                className="scroll-mt-28 text-2xl font-bold font-heading text-foreground"
              >
                Step-by-step requirements
              </h2>
              <p className="text-base text-muted-foreground leading-relaxed">
                Follow these {spec.steps?.length || 3} steps manually via CLI, or run the full flow in an isolated sandbox on GitGlow.
              </p>
            </div>

            <ol className="space-y-4">
              {(spec.steps || []).map((step, index) => (
                <li
                  key={step.title}
                  className="p-5 sm:p-6 rounded-2xl bg-white/[0.03] border border-white/10 grid grid-cols-[36px_1fr] gap-4 items-start"
                >
                  <span className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/30 text-primary font-bold font-code text-sm flex items-center justify-center shrink-0">
                    {index + 1}
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-base sm:text-lg font-bold font-heading text-foreground">
                      {step.title}
                    </h3>
                    <p className="text-base text-muted-foreground leading-relaxed">
                      {step.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            {/* Copyable CLI Command (JetBrains Mono) */}
            {spec.cliCommand && (
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 overflow-hidden">
                <div className="px-4 sm:px-5 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-white/[0.02]">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {spec.cliCaption || 'Manual CLI commands'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`${base}/engine?badge=${badge.id}`}
                      className="min-h-[44px] px-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      <span>Prefer 1-click? Run in sandbox</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleCopyCommand(spec.cliCommand || '')}
                      className="min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-bold text-primary inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                    {copiedCmd ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy command</span>
                      </>
                    )}
                  </button>
                  </div>
                </div>
                <pre className="p-4 sm:p-5 overflow-x-auto text-sm font-code text-primary leading-relaxed whitespace-pre">
                  <code>{spec.cliCommand}</code>
                </pre>
              </div>
            )}

            {/* Tier Breakdown (only if badge has tiers) */}
            {badge.tiers && badge.tiers.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-base font-bold font-heading text-foreground">
                  Badge tiers
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {badge.tiers.map((tier) => (
                    <div
                      key={tier.level}
                      className="p-4 rounded-xl bg-white/[0.02] border border-white/10 flex items-center justify-between gap-3"
                    >
                      <span className="text-sm font-semibold text-foreground">
                        {tier.level}
                      </span>
                      <span className="text-xs font-code text-muted-foreground">
                        {tier.threshold}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        ) : (
          <section aria-labelledby="explanation-heading" className="space-y-6">
            <h2
              id="explanation-heading"
              className="text-2xl font-bold font-heading text-foreground"
            >
              How {badge.name} works on GitHub
            </h2>

            <div className="space-y-4">
              {(spec.explanationParagraphs || []).map((para, i) => (
                <p
                  key={i}
                  className="text-base text-muted-foreground leading-relaxed"
                >
                  {para}
                </p>
              ))}
            </div>

            {badge.requirements.length > 0 && (
              <div className="p-5 sm:p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                <h3 className="text-base font-bold font-heading text-foreground">
                  Official eligibility criteria
                </h3>
                <ul className="space-y-2.5 text-base text-muted-foreground leading-relaxed">
                  {badge.requirements.map((req, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="w-4 h-4 text-muted-foreground shrink-0 mt-1.5"
                        aria-hidden="true"
                      />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {badge.tiers && badge.tiers.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-base font-bold font-heading text-foreground">
                  Milestone tiers
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {badge.tiers.map((tier) => (
                    <div
                      key={tier.level}
                      className="p-4 rounded-xl bg-white/[0.02] border border-white/10 flex items-center justify-between gap-3"
                    >
                      <span className="text-sm font-semibold text-foreground">
                        {tier.level}
                      </span>
                      <span className="text-xs font-code text-muted-foreground">
                        {tier.threshold}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* 6. CTA Block */}
        <section aria-label="Next action" className="gitglow-glass-panel rounded-3xl p-6 sm:p-8 border border-white/10">
          {isAchievable ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold font-heading text-foreground">
                  Ready to unlock {badge.name}?
                </h2>
                <p className="text-base text-muted-foreground leading-relaxed">
                  Scan your GitHub profile and launch the guided workflow inside an isolated sandbox repo.
                </p>
              </div>
              <Link
                to={`${base}/engine?badge=${badge.id}`}
                className="w-full sm:w-auto min-h-[44px] px-6 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Claim on GitGlow</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold font-heading text-foreground">
                  Looking for badges you can earn today?
                </h2>
                <p className="text-base text-muted-foreground leading-relaxed">
                  {badge.name} cannot be automated, but 5 official GitHub achievements are active right now.
                </p>
              </div>
              <Link
                to={`${base}/badges`}
                className="w-full sm:w-auto min-h-[44px] px-5 py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-foreground text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
              >
                <span>See the 5 badges you can claim on GitGlow</span>
                <ArrowRight className="w-4 h-4 text-primary" aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        {/* 7. Common Issues & FAQ (4 questions, accordion) */}
        <section aria-labelledby="badge-faq-heading" className="space-y-5">
          <h2
            id="badge-faq-heading"
            className="text-2xl font-bold font-heading text-foreground"
          >
            Frequently asked questions
          </h2>

          <Card className="py-0 gap-0 rounded-2xl bg-transparent gitglow-glass-panel divide-y divide-white/10 overflow-hidden">
            {spec.faqs.map((faq, index) => {
              const isOpen = openFaqIdx === index;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : index)}
                    className="w-full px-5 py-4 min-h-[52px] text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-white/[0.03] transition-colors"
                  >
                    <span className="font-semibold text-base text-foreground font-heading">
                      {faq.q}
                    </span>
                    <span className="p-1.5 rounded-md bg-white/[0.05] text-muted-foreground shrink-0">
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-base text-muted-foreground leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </Card>
        </section>

        {/* 8. Last Updated */}
        <div className="text-xs text-muted-foreground border-t border-white/10 pt-6">
          Last updated: December 9, 2026
        </div>

        {/* 9. Related Badges (4 mini cards) */}
        <section aria-labelledby="related-badges-heading" className="space-y-5 pt-2">
          <div className="flex items-center justify-between gap-4">
            <h2
              id="related-badges-heading"
              className="text-xl font-bold font-heading text-foreground"
            >
              Related GitHub badges
            </h2>
            <Link
              to={`${base}/badges`}
              className="min-h-[44px] inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>All {ACHIEVABLE_BADGE_IDS.length} claimable badges</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {relatedBadges.map((rel) => {
              const relAchievable = isAchievableBadgeId(rel.id);
              return (
                <Link
                  key={rel.id}
                  to={`${base}/badges/${rel.id}`}
                  className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 hover:border-white/25 transition-colors grid grid-cols-[44px_1fr_auto] items-center gap-3.5 min-h-[76px]"
                >
                  <div className="w-11 h-11 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center p-1.5 shrink-0">
                    <picture>
                      <source type="image/webp" srcSet={`/images/badges/${rel.id}.webp`} />
                      <img
                        src={rel.image}
                        alt={`${rel.name} GitHub badge`}
                        className="w-8 h-8 object-contain"
                        loading="lazy"
                      />
                    </picture>
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold font-heading text-foreground">
                        {rel.name}
                      </span>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-[11px] font-medium border',
                          relAchievable
                            ? 'bg-primary/15 text-primary border-primary/25'
                            : 'bg-white/[0.04] text-muted-foreground border-white/10'
                        )}
                      >
                        {relAchievable ? 'Claimable' : 'Informational'}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      {rel.tagline}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <GitGlowFooter />
    </div>
  );
};
