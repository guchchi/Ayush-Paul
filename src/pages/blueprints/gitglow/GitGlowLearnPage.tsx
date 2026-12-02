import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Shield,
  Terminal,
  Zap,
} from 'lucide-react';
import { GITHUB_BADGES } from '../../../data/gitglow/github-badges';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { GitGlowLogo } from '../../../components/gitglow/GitGlowLogo';
import { cn } from '../../../lib/utils';
import '../../../components/gitglow/gitglow-theme.css';

interface DocSection {
  id: string;
  label: string;
}

const DOC_SECTIONS: DocSection[] = [
  { id: 'quick-start', label: 'Quick Start' },
  { id: 'badges', label: 'All 5 Badges' },
  { id: 'permissions', label: 'Permissions & Safety' },
  { id: 'troubleshooting', label: 'Troubleshooting' },
  { id: 'faq', label: 'FAQ' },
];

interface BadgeDocEntry {
  id: string;
  name: string;
  checks: string;
  command: string;
  commonIssue: string;
}

const BADGE_DOCS: BadgeDocEntry[] = [
  {
    id: 'pull-shark',
    name: 'Pull Shark',
    checks: '2 merged pull requests in a public repository.',
    command: `gh repo create gitglow-practice-sandbox --public --clone
cd gitglow-practice-sandbox
git checkout -b docs/update-notes
echo "Updated project notes" >> NOTES.md
git add NOTES.md && git commit -m "docs: update project notes"
git push -u origin docs/update-notes
gh pr create --fill && gh pr merge --merge`,
    commonIssue: 'PR must be merged, not just opened or closed without merging.',
  },
  {
    id: 'quickdraw',
    name: 'Quickdraw',
    checks: 'An issue or pull request resolved promptly after being opened in a public repository.',
    command: `gh issue list --repo <owner>/<repo> --state open
gh issue view <issue-number> --repo <owner>/<repo>
gh issue close <issue-number> --repo <owner>/<repo> --comment "Resolved"`,
    commonIssue: 'Closing an issue in a private repository will not count if private contributions are hidden.',
  },
  {
    id: 'yolo',
    name: 'YOLO',
    checks: 'A pull request merged into the default branch without a formal code review.',
    command: `git checkout -b fix/typo-cleanup
echo "Fixed typo" >> README.md
git add README.md && git commit -m "docs: fix typo"
git push -u origin fix/typo-cleanup
gh pr create --fill && gh pr merge --merge`,
    commonIssue: 'Branch protection rules requiring reviews will block an unreviewed merge.',
  },
  {
    id: 'pair-extraordinaire',
    name: 'Pair Extraordinaire',
    checks: 'A merged pull request containing a commit with a valid Co-authored-by trailer.',
    command: `git checkout -b feat/paired-change
git commit --allow-empty -m "feat: paired commit" -m "Co-authored-by: Partner <partner@users.noreply.github.com>"
git push -u origin feat/paired-change
gh pr create --fill && gh pr merge --merge`,
    commonIssue: 'The Co-authored-by email must match a verified email on your partner’s GitHub account.',
  },
  {
    id: 'galaxy-brain',
    name: 'Galaxy Brain',
    checks: '2 accepted answers on GitHub Discussions in public repositories.',
    command: `# Enable Discussions on your public repository in Settings -> Features
# Post a clear technical answer on a Q&A discussion thread
# Repo maintainer (or author) clicks "Mark as answer"`,
    commonIssue: 'Only Q&A category discussions support "Mark as answer"; General threads do not.',
  },
];

const PERMISSION_SCOPES = [
  {
    scope: 'public_repo',
    why: 'Creates your isolated personal sandbox repository, pushes branches/commits, opens and merges pull requests, and closes issues on your behalf.',
  },
  {
    scope: 'read:user',
    why: 'Reads your GitHub handle and avatar so we can verify that you only run actions on your own logged-in account.',
  },
];

const TROUBLESHOOTING_ITEMS = [
  {
    title: 'Badge stuck in Processing / Queued for 24–72h',
    fix: 'GitHub indexes achievements asynchronously in batches. Keep the sandbox repository public until the badge appears on your GitHub Achievements tab.',
  },
  {
    title: 'Commits not counting toward your profile',
    fix: 'Verify that git config user.email matches a verified email in your GitHub Account Settings -> Emails.',
  },
  {
    title: 'GitHub API rate limit (403 / 429)',
    fix: 'Wait for the cooldown window shown in the Engine or run the CLI commands directly in your local terminal using gh.',
  },
  {
    title: 'Claim button is locked on another profile',
    fix: 'GitGlow only executes workflows when your connected GitHub username matches the scanned username.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Is this allowed by GitHub?',
    a: 'GitGlow uses GitHub’s official REST API with your explicit OAuth authorization to run standard git actions inside your own isolated sandbox repository. However, GitHub’s Acceptable Use Policies (Section 4: Spam & Inauthentic Activity) prohibit excessive automated bulk activity or meaningless spam at scale. GitGlow enforces cooldowns and runs one workflow at a time, and provides plain CLI commands if you prefer zero automation.',
  },
  {
    q: 'Does GitGlow touch my existing repositories?',
    a: 'No. Every automated workflow targets only your personal sandbox repository (gitglow-practice-sandbox). It never modifies your other repositories or organizations.',
  },
  {
    q: 'Which badges cannot be earned anymore?',
    a: 'Arctic Code Vault Contributor (2020 archive snapshot) and Mars 2020 Helicopter Contributor are retired. Starstruck depends on organic community stars and cannot be claimed via workflow.',
  },
  {
    q: 'How do I revoke GitGlow access?',
    a: 'Open GitHub Settings -> Applications -> Authorized OAuth Apps and revoke GitGlow, or use Disconnect in the top-right account menu.',
  },
];

export const GitGlowLearnPage: React.FC = () => {
  const { isBadgeOwned } = useGitGlowStore();
  const [activeSection, setActiveSection] = useState<string>('quick-start');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash) {
      const el = document.getElementById(hash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        setActiveSection(hash);
      }
    }
  }, []);

  useEffect(() => {
    const sectionEls = DOC_SECTIONS.map((s) => document.getElementById(s.id)).filter(
      Boolean
    ) as HTMLElement[];
    if (sectionEls.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-96px 0px -60% 0px', threshold: 0.05 }
    );

    sectionEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleJump = (id: string) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
    if (window.location.hash !== `#${id}`) {
      window.history.replaceState(null, '', `#${id}`);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore clipboard failures
    }
  };

  return (
    <div className="gitglow-theme min-h-screen bg-background text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-hidden">
      {/* Top Capsule Header */}
      <header className="sticky top-0 z-40 pt-3 sm:pt-4 px-3 sm:px-6 lg:px-8 pointer-events-none">
        <div className="pointer-events-auto max-w-6xl mx-auto h-12 px-2.5 sm:px-4 rounded-full gitglow-glass-panel border flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              to="/blueprints/gitglow"
              className="size-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-white/[0.08] transition-colors shrink-0"
              title="Back to GitGlow"
              aria-label="Back to GitGlow"
            >
              <ArrowLeft size={15} />
            </Link>
            <Link to="/blueprints/gitglow" className="inline-flex items-center shrink-0">
              <GitGlowLogo size={20} showWordmark theme="dark" />
            </Link>
            <span className="hidden sm:inline text-white/20 text-sm font-light select-none">/</span>
            <span className="hidden sm:inline text-xs font-semibold text-foreground/85 truncate">
              Docs
            </span>
          </div>

          <Link
            to="/blueprints/gitglow/engine"
            className="h-8 px-3.5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <Zap size={12} />
            <span>Open Engine</span>
          </Link>
        </div>
      </header>

      {/* Mobile Sticky Horizontal Jump Pills */}
      <nav
        aria-label="Documentation Sections"
        className="lg:hidden sticky top-[60px] z-30 bg-background/90 backdrop-blur-md border-b border-white/10 px-3 py-2 overflow-x-auto no-scrollbar"
      >
        <div className="flex items-center gap-2 min-w-max">
          {DOC_SECTIONS.map((sec) => {
            const isActive = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleJump(sec.id)}
                className={cn(
                  'min-h-[44px] px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap border',
                  isActive
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-white/[0.04] text-muted-foreground border-white/10 hover:text-foreground'
                )}
              >
                {sec.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Layout: Sticky Left Sidebar (Desktop) + Scannable Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-10">
        {/* Desktop Sticky Left Sidebar */}
        <aside className="hidden lg:block">
          <nav
            aria-label="Documentation Sidebar"
            className="sticky top-24 flex flex-col gap-1 border-l border-white/10 pl-3"
          >
            <div className="text-[11px] font-code uppercase tracking-wider text-muted-foreground px-3 pb-2">
              Documentation
            </div>
            {DOC_SECTIONS.map((sec) => {
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleJump(sec.id)}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer',
                    isActive
                      ? 'bg-primary/12 text-primary font-semibold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-white/[0.04]'
                  )}
                >
                  {sec.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Scrollable Content */}
        <main className="min-w-0 max-w-3xl flex flex-col gap-14">
          {/* Page Header */}
          <div className="flex flex-col gap-2 border-b border-white/10 pb-6">
            <h1 className="text-3xl sm:text-4xl font-extrabold font-heading tracking-tight text-foreground">
              GitGlow Documentation
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Technical reference for the 5 achievable GitHub Achievements, CLI commands, OAuth scopes, and troubleshooting.{' '}
              <Link to="/blueprints/gitglow#trust" className="text-primary hover:underline font-medium">
                Overview →
              </Link>
            </p>
          </div>

          {/* 1. Quick Start */}
          <section id="quick-start" className="scroll-mt-28 lg:scroll-mt-24 flex flex-col gap-4">
            <h2 className="text-2xl font-bold font-heading text-foreground">Quick Start</h2>
            <ol className="flex flex-col gap-2.5 text-sm text-foreground/90">
              <li className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-start gap-3">
                <span className="font-code text-xs text-primary font-bold mt-0.5">01</span>
                <span>
                  <strong className="text-foreground">Scan your username</strong> on{' '}
                  <Link to="/blueprints/gitglow" className="text-primary hover:underline">
                    GitGlow
                  </Link>{' '}
                  to see which of the 5 achievable badges are already live on your profile.
                </span>
              </li>
              <li className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-start gap-3">
                <span className="font-code text-xs text-primary font-bold mt-0.5">02</span>
                <span>
                  <strong className="text-foreground">Run locally via CLI</strong> using the commands below, or connect GitHub OAuth in the{' '}
                  <Link to="/blueprints/gitglow/engine" className="text-primary hover:underline">
                    1-Click Engine
                  </Link>{' '}
                  to execute inside your personal sandbox repository.
                </span>
              </li>
              <li className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-start gap-3">
                <span className="font-code text-xs text-primary font-bold mt-0.5">03</span>
                <span>
                  <strong className="text-foreground">Wait for GitHub indexing</strong> (typically a few hours to 72 hours) while keeping the sandbox repository public.
                </span>
              </li>
            </ol>
          </section>

          {/* 2. All 5 Badges */}
          <section id="badges" className="scroll-mt-28 lg:scroll-mt-24 flex flex-col gap-8">
            <div className="flex flex-col gap-1">
              <h2 className="text-2xl font-bold font-heading text-foreground">All 5 Badges</h2>
              <p className="text-sm text-muted-foreground">
                Exact trigger rules, copyable CLI commands, and common pitfalls for every achievable badge.
              </p>
            </div>

            <div className="flex flex-col gap-8">
              {BADGE_DOCS.map((doc) => {
                const badgeMeta = GITHUB_BADGES.find((b) => b.id === doc.id);
                const owned = isBadgeOwned(doc.id);
                const isCopied = copiedId === doc.id;

                return (
                  <article
                    key={doc.id}
                    id={doc.id}
                    className="scroll-mt-28 lg:scroll-mt-24 p-5 sm:p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {badgeMeta && (
                          <img
                            src={badgeMeta.image}
                            alt={doc.name}
                            loading="lazy"
                            className="size-8 object-contain shrink-0"
                          />
                        )}
                        <h3 className="text-xl font-bold font-heading text-foreground">
                          {doc.name}
                        </h3>
                      </div>

                      {owned && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 text-xs font-code font-semibold">
                          <Check size={12} strokeWidth={2.5} />
                          Earned
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-foreground/90">
                      <span className="text-muted-foreground font-medium">What GitHub checks: </span>
                      {doc.checks}
                    </p>

                    {/* Copyable CLI Code Block (JetBrains Mono, 14px) */}
                    <div className="rounded-xl bg-[#0B0F17] border border-white/10 overflow-hidden">
                      <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/10 bg-white/[0.02]">
                        <span className="inline-flex items-center gap-1.5 text-xs font-code text-muted-foreground">
                          <Terminal size={13} />
                          <span>bash</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(doc.id, doc.command)}
                          className="min-h-[36px] px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          {isCopied ? <Check size={13} className="text-primary" /> : <Copy size={13} />}
                          <span>{isCopied ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <pre className="p-4 overflow-x-auto text-[14px] leading-relaxed font-code text-foreground/95">
                        <code>{doc.command}</code>
                      </pre>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <p className="text-xs text-muted-foreground">
                        <strong className="text-foreground/85">Common issue:</strong> {doc.commonIssue}
                      </p>

                      <Link
                        to={`/blueprints/gitglow/engine?badge=${doc.id}`}
                        className="min-h-[44px] px-4 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0"
                      >
                        <span>Claim on GitGlow</span>
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 3. Permissions & Safety */}
          <section id="permissions" className="scroll-mt-28 lg:scroll-mt-24 flex flex-col gap-4">
            <h2 className="text-2xl font-bold font-heading text-foreground">
              Permissions &amp; Safety
            </h2>
            <p className="text-sm text-muted-foreground">
              GitGlow requests only the scopes required to run actions inside your isolated sandbox repository.
            </p>

            <div className="flex flex-col gap-3">
              {PERMISSION_SCOPES.map((item) => (
                <div
                  key={item.scope}
                  className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1.5"
                >
                  <div className="inline-flex items-center gap-2 text-sm font-code font-semibold text-primary">
                    <Shield size={14} />
                    <span>{item.scope}</span>
                  </div>
                  <p className="text-sm text-foreground/85">{item.why}</p>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 text-xs sm:text-sm text-muted-foreground flex flex-wrap items-center justify-between gap-3">
              <span>
                You can revoke access at any time from your GitHub Authorized OAuth Apps settings.
              </span>
              <a
                href="https://github.com/settings/applications"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline font-semibold inline-flex items-center gap-1"
              >
                <span>Manage GitHub OAuth</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </section>

          {/* 4. Troubleshooting */}
          <section id="troubleshooting" className="scroll-mt-28 lg:scroll-mt-24 flex flex-col gap-4">
            <h2 className="text-2xl font-bold font-heading text-foreground">Troubleshooting</h2>
            <div className="flex flex-col gap-3">
              {TROUBLESHOOTING_ITEMS.map((item) => (
                <div
                  key={item.title}
                  className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1"
                >
                  <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
                  <p className="text-sm text-muted-foreground">{item.fix}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 5. FAQ */}
          <section id="faq" className="scroll-mt-28 lg:scroll-mt-24 flex flex-col gap-4 pb-12">
            <h2 className="text-2xl font-bold font-heading text-foreground">FAQ</h2>
            <div className="flex flex-col gap-3">
              {FAQ_ITEMS.map((item) => (
                <div
                  key={item.q}
                  className="p-4 sm:p-5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1.5"
                >
                  <h3 className="text-sm sm:text-base font-bold font-heading text-foreground">
                    {item.q}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};
