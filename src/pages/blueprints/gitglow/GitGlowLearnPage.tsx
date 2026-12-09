import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  HelpCircle,
  LifeBuoy,
  Search,
  Shield,
  Terminal,
  X,
} from 'lucide-react';
import { GITHUB_BADGES } from '../../../data/gitglow/github-badges';
import { GitGlowLogo } from '../../../components/gitglow/GitGlowLogo';
import { GitGlowFooter } from '../../../components/gitglow/GitGlowFooter';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { useSEO } from '../../../hooks/useSEO';
import { cn } from '../../../lib/utils';
import '../../../components/gitglow/gitglow-theme.css';

interface DocSection {
  id: string;
  label: string;
}

const DOC_SECTIONS: DocSection[] = [
  { id: 'quick-start', label: 'Quick Start' },
  { id: 'badges', label: 'All Badges' },
  { id: 'permissions', label: 'Permissions & Safety' },
  { id: 'troubleshooting', label: 'Troubleshooting' },
  { id: 'faq', label: 'FAQ' },
];

interface ClaimableDocEntry {
  id: string;
  name: string;
  checks: string;
  command: string;
  commonIssue: string;
}

const CLAIMABLE_DOCS: ClaimableDocEntry[] = [
  {
    id: 'quickdraw',
    name: 'Quickdraw',
    checks: 'GitHub checks that an issue or pull request closes within 5 minutes of being opened in a public repository.',
    command: `gh issue create --title "example-check" --body "Tracking check"
gh issue close <issue-number> --comment "Resolved"`,
    commonIssue: 'Closing an issue inside a private repo may not register if private contributions are hidden.',
  },
  {
    id: 'pull-shark',
    name: 'Pull Shark',
    checks: '2 merged pull requests to a public repo default branch.',
    command: `git switch -c feat/example-branch
git commit --allow-empty -m "docs: update readme"
git push origin feat/example-branch
gh pr create --title "Update docs" --body "Minor fix"
gh pr merge --merge`,
    commonIssue: 'PR must be merged, not just opened or closed without merging.',
  },
  {
    id: 'yolo',
    name: 'YOLO',
    checks: '1 pull request merged into the default branch without code review approval.',
    command: `git switch -c fix/yolo-note
git commit --allow-empty -m "docs: minor fix"
git push origin fix/yolo-note
gh pr create --title "Minor fix" --body "Direct merge"
gh pr merge --merge`,
    commonIssue: 'Branch protection rules requiring 1+ reviews will block unreviewed merges.',
  },
  {
    id: 'pair-extraordinaire',
    name: 'Pair Extraordinaire',
    checks: 'A merged pull request containing a commit with a valid Co-authored-by trailer.',
    command: `git switch -c feat/paired-note
git commit --allow-empty -m "docs: paired change" -m "Co-authored-by: Partner <ID+partner@users.noreply.github.com>"
git push origin feat/paired-note
gh pr create --title "Paired update" --body "Collaborated change"
gh pr merge --merge`,
    commonIssue: 'There must be a blank line before Co-authored-by, and the email must match a real GitHub account.',
  },
  {
    id: 'galaxy-brain',
    name: 'Galaxy Brain',
    checks: '2 replies in GitHub Discussions (Q&A category) marked as Accepted Answer.',
    command: `# Open an enabled repository's Discussions tab (Q&A category)
gh browse -- discussions

# Post a technical solution and have the author click "Mark as answer"
gh api graphql -f query='mutation { addDiscussionComment(input: {discussionId: "DISCUSSION_ID", body: "Verified fix"}) { comment { id } } }'`,
    commonIssue: 'Regular issue comments do not count; only Q&A Discussions marked as Accepted Answer qualify.',
  },
];

interface InformationalDocEntry {
  id: string;
  name: string;
  summary: string;
}

const INFORMATIONAL_DOCS: InformationalDocEntry[] = [
  {
    id: 'starstruck',
    name: 'Starstruck',
    summary:
      'Awarded when a single public repository owned by your personal account earns 16+ genuine community stars (128 Bronze, 512 Silver, 4,096 Gold). Because stars must come organically from real GitHub users, this badge cannot be automated or claimed via GitGlow.',
  },
  {
    id: 'public-sponsor',
    name: 'Public Sponsor',
    summary:
      'Awarded when you sponsor an open-source contributor or organization through GitHub Sponsors with public visibility turned on. Because it requires a real payment method and sponsorship transaction on GitHub, it cannot be claimed via GitGlow.',
  },
  {
    id: 'heart-on-your-sleeve',
    name: 'Heart On Your Sleeve',
    summary:
      'A limited GitHub rollout badge tied to heart reactions on community activity. Because GitHub controls feature-flag availability server-side and has not enabled it globally, this badge cannot be claimed via GitGlow.',
  },
  {
    id: 'open-sourcerer',
    name: 'Open Sourcerer',
    summary:
      'A limited beta badge documented for pull requests merged across multiple external open-source repositories. Because beta eligibility is controlled by GitHub and depends on third-party maintainers, it cannot be claimed via GitGlow.',
  },
  {
    id: 'arctic-code-vault',
    name: 'Arctic Code Vault Contributor',
    summary:
      'A one-time badge given in 2020 to contributors whose code was archived in GitHub’s February 2, 2020 Arctic World Archive snapshot. This badge cannot be earned anymore — it is historical only.',
  },
];

const TROUBLESHOOTING_ITEMS = [
  {
    title: 'Badge stuck in "Processing" for 24–72 hours',
    body: 'This is normal. GitHub’s achievement system batches updates asynchronously — it can take up to 72 hours to appear on your profile. Keep the sandbox repository public until indexed.',
  },
  {
    title: 'Wrong email on commit',
    body: 'Make sure your Git config email matches a verified email on your GitHub account before pushing commits:',
    code: 'git config user.email "you@example.com"',
  },
  {
    title: 'Rate limit error',
    body: 'GitHub limits how many API actions can happen quickly across an account or shared bot pool. Wait a few minutes and try again, or run the manual CLI commands above.',
  },
  {
    title: 'Claim blocked on another username',
    body: 'GitGlow restricts automated runs so you can only execute workflows on the GitHub account currently signed in via OAuth.',
  },
];

const DOCS_FAQS = [
  {
    q: 'Is this allowed by GitHub?',
    a: 'Yes — all actions are standard Git and GitHub API operations on your own account inside an isolated repository. We do not fake contribution graphs or bypass GitHub’s rules, and GitHub’s Acceptable Use Policy prohibits bulk spam at scale.',
  },
  {
    q: 'Will my account get flagged?',
    a: 'Unlikely with normal single-account use. We enforce cooldowns and daily caps so actions stay well within normal developer activity patterns. You can also run every CLI step yourself without OAuth.',
  },
  {
    q: 'Can I do this without GitGlow?',
    a: 'Yes — every claimable badge above has plain Git and GitHub CLI (gh) commands you can run directly in your own terminal.',
  },
  {
    q: 'Does GitGlow modify my existing repositories?',
    a: 'No. GitGlow only creates and operates inside a single isolated public sandbox repository on your account and never reads or alters your other codebases.',
  },
  {
    q: 'Why can’t Starstruck or Arctic Code Vault be claimed here?',
    a: 'Informational badges depend on real community stars, paid GitHub Sponsors transactions, GitHub beta rollouts, or the closed 2020 archive snapshot.',
  },
];

export const GitGlowLearnPage: React.FC = () => {
  const isGitGlowHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'gitglow.in' ||
      window.location.hostname === 'www.gitglow.in');
  const base = isGitGlowHost ? '' : '/blueprints/gitglow';
  const homePath = isGitGlowHost ? '/' : '/blueprints/gitglow';

  useSEO({
    title: 'GitGlow Docs — CLI Commands, OAuth Scopes & Troubleshooting',
    description:
      'Technical reference for GitGlow: manual git and gh CLI commands for Quickdraw, Pull Shark, YOLO, Pair Extraordinaire, and Galaxy Brain, OAuth scope details, troubleshooting, and FAQ.',
    keywords:
      'gitglow docs, github badges cli, gh cli commands, pull shark cli, pair extraordinaire trailer, github achievements troubleshooting',
    url: 'https://gitglow.in/learn',
    image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: DOCS_FAQS.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    },
  });

  const { connectedUser } = useGitGlowStore();
  const [activeSection, setActiveSection] = useState<string>('quick-start');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash) {
      const el = document.getElementById(hash);
      if (el) {
        el.scrollIntoView({ behavior: 'auto' });
        setActiveSection(hash);
      }
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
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
      el.scrollIntoView({ behavior: 'auto' });
    }
    if (window.location.hash !== `#${id}`) {
      window.history.replaceState(null, '', `#${id}`);
    }
  };

  const handleCopy = (id: string, text: string) => {
    try {
      navigator.clipboard?.writeText(text)?.catch(() => {});
    } catch {
      // Clipboard API may be restricted in non-HTTPS or headless contexts
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredClaimable = useMemo(() => {
    if (!normalizedQuery) return CLAIMABLE_DOCS;
    return CLAIMABLE_DOCS.filter(
      (d) =>
        d.name.toLowerCase().includes(normalizedQuery) ||
        d.checks.toLowerCase().includes(normalizedQuery) ||
        d.command.toLowerCase().includes(normalizedQuery) ||
        d.commonIssue.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredInformational = useMemo(() => {
    if (!normalizedQuery) return INFORMATIONAL_DOCS;
    return INFORMATIONAL_DOCS.filter(
      (d) =>
        d.name.toLowerCase().includes(normalizedQuery) ||
        d.summary.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  return (
    <div className="gitglow-theme min-h-[100dvh] bg-background text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-hidden font-sans">
      {/* Top Sticky Docs Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-background/95 backdrop-blur-md">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={homePath}
              className="min-h-[44px] inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground shrink-0"
              aria-label="Back to GitGlow home"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Home</span>
            </Link>
            <span className="text-white/20 select-none" aria-hidden="true">/</span>
            <Link to={homePath} className="inline-flex items-center shrink-0" title="GitGlow Home">
              <GitGlowLogo size={22} showWordmark theme="dark" />
            </Link>
            <span className="hidden sm:inline text-white/20 select-none" aria-hidden="true">/</span>
            <span className="hidden sm:inline text-xs font-semibold text-foreground/85 truncate">
              Docs
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={`${base}/badges`}
              className="hidden sm:inline-flex min-h-[44px] px-3 text-xs font-medium text-muted-foreground hover:text-foreground items-center"
            >
              Badges
            </Link>
            <Link
              to={`${base}/how-it-works`}
              className="hidden sm:inline-flex min-h-[44px] px-3 text-xs font-medium text-muted-foreground hover:text-foreground items-center"
            >
              How it works
            </Link>
            <Link
              to={`${base}/engine`}
              className="min-h-[44px] px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5"
            >
              {connectedUser ? (
                <span>Engine (@{connectedUser.githubUsername})</span>
              ) : (
                <span>Open Engine</span>
              )}
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Sticky Horizontal Jump Pills (5 sections) */}
      <nav
        aria-label="Documentation Sections"
        className="lg:hidden sticky top-14 z-30 bg-background/95 backdrop-blur-md border-b border-white/10 px-3 py-2 overflow-x-auto"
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
                  'min-h-[44px] px-3.5 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap border',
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

      {/* Main Docs Shell */}
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-10">
        {/* Desktop Sticky Left Sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-20 flex flex-col gap-5">
            <nav aria-label="Documentation Sidebar" className="flex flex-col gap-1">
              {DOC_SECTIONS.map((sec) => {
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => handleJump(sec.id)}
                    aria-current={isActive ? 'location' : undefined}
                    className={cn(
                      'w-full min-h-[44px] px-3.5 rounded-xl text-left text-sm font-semibold cursor-pointer border flex items-center justify-between',
                      isActive
                        ? 'bg-primary/15 text-primary border-primary/30'
                        : 'bg-transparent border-transparent text-muted-foreground hover:text-foreground hover:bg-white/[0.04]'
                    )}
                  >
                    <span>{sec.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2.5 text-xs text-muted-foreground">
              <div className="font-semibold text-foreground">Need badge details?</div>
              <p className="leading-relaxed">
                Browse standalone pages for every badge requirement and rule.
              </p>
              <Link
                to={`${base}/badges`}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-primary font-semibold hover:underline"
              >
                <span>Open Badges Directory</span>
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>

        {/* Center Reference Content */}
        <main className="min-w-0 max-w-4xl flex flex-col gap-14">
          {/* Doc Header + Filter Input */}
          <header className="space-y-5 border-b border-white/10 pb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-xs font-semibold text-muted-foreground">
              <BookOpen size={13} className="text-primary" aria-hidden="true" />
              <span>Technical Reference &amp; CLI Manual</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-heading tracking-tight text-foreground">
              GitGlow Documentation
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">
              Direct CLI commands, GitHub badge verification criteria, OAuth permission scope details, and troubleshooting.
            </p>

            <div className="relative max-w-xl">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter badges or CLI commands..."
                aria-label="Filter documentation"
                className="w-full h-11 pl-10 pr-12 rounded-xl bg-[#0B0F17] border border-white/12 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear filter"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-muted-foreground flex items-center justify-center cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </header>

          {/* 1. Quick Start */}
          <section id="quick-start" className="scroll-mt-28 lg:scroll-mt-20 space-y-5">
            <h2 className="text-2xl font-bold font-heading text-foreground">Quick Start</h2>
            <p className="text-base text-muted-foreground leading-relaxed">
              Two ways to earn GitHub profile badges:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 sm:p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <h3 className="text-base font-bold font-heading text-foreground">
                    1-Click (easiest)
                  </h3>
                  <p className="text-base text-muted-foreground leading-relaxed">
                    Scan your profile on the homepage, connect GitHub via OAuth, and claim missing achievable badges in one click inside an isolated sandbox repo.
                  </p>
                </div>
                <Link
                  to={homePath}
                  className="min-h-[44px] px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center justify-center gap-1.5 self-start"
                >
                  <span>Go to Profile Scanner</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <h3 className="text-base font-bold font-heading text-foreground">
                    Manual (full control)
                  </h3>
                  <p className="text-base text-muted-foreground leading-relaxed">
                    Use the CLI commands below for each badge in your own terminal — no login, no OAuth token, and no bot required.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleJump('badges')}
                  className="min-h-[44px] px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-foreground text-xs font-semibold inline-flex items-center justify-center gap-1.5 self-start cursor-pointer"
                >
                  <span>Jump to CLI Commands</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          {/* 2. All Badges (a: 5 Claimable CLI + b: 5 Informational) */}
          <section id="badges" className="scroll-mt-28 lg:scroll-mt-20 space-y-10">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold font-heading text-foreground">All Badges</h2>
              <p className="text-base text-muted-foreground">
                Five claimable badges with CLI commands, followed by five informational-only achievements.
              </p>
            </div>

            {/* 2a. 5 Claimable Badges */}
            <div className="space-y-5">
              <h3 className="text-sm font-bold uppercase tracking-wider text-primary font-heading">
                Claimable Badges ({filteredClaimable.length})
              </h3>

              {filteredClaimable.length === 0 ? (
                <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 text-base text-muted-foreground">
                  No claimable badges match &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                <div className="space-y-6">
                  {filteredClaimable.map((doc) => {
                    const meta = GITHUB_BADGES.find((b) => b.id === doc.id);
                    const isCopied = copiedId === doc.id;
                    return (
                      <article
                        key={doc.id}
                        id={doc.id}
                        className="scroll-mt-28 lg:scroll-mt-20 p-5 sm:p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            {meta && (
                              <img
                                src={meta.image}
                                alt={`${doc.name} badge`}
                                className="size-9 object-contain shrink-0"
                              />
                            )}
                            <h4 className="text-xl font-bold font-heading text-foreground">
                              {doc.name}
                            </h4>
                          </div>
                          <Link
                            to={`${base}/badges/${doc.id}`}
                            className="min-h-[44px] inline-flex items-center text-xs font-semibold text-muted-foreground hover:text-foreground"
                          >
                            Full guide →
                          </Link>
                        </div>

                        <p className="text-base text-foreground/90 leading-relaxed">
                          <strong className="text-foreground">What GitHub checks: </strong>
                          {doc.checks}
                        </p>

                        <div className="rounded-xl bg-[#0B0F17] border border-white/10 overflow-hidden">
                          <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 bg-white/[0.02]">
                            <span className="inline-flex items-center gap-1.5 text-xs font-code text-muted-foreground">
                              <Terminal size={13} aria-hidden="true" />
                              <span>bash</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(doc.id, doc.command)}
                              className="min-h-[44px] px-3.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-primary inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              {isCopied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                              <span>{isCopied ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                          <pre className="p-4 overflow-x-auto text-[14px] leading-relaxed font-code text-foreground/95">
                            <code>{doc.command}</code>
                          </pre>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            <strong className="text-foreground/90">Common issue: </strong>
                            {doc.commonIssue}
                          </p>
                          <Link
                            to={`${base}/engine?badge=${doc.id}`}
                            className="min-h-[44px] px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                          >
                            <span>Claim on GitGlow</span>
                            <ArrowRight size={13} aria-hidden="true" />
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2b. 5 Informational Badges */}
            <div className="space-y-5 pt-2 border-t border-white/10">
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground font-heading">
                Informational Badges ({filteredInformational.length})
              </h3>

              {filteredInformational.length === 0 ? (
                <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 text-base text-muted-foreground">
                  No informational badges match &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredInformational.map((info) => {
                    const meta = GITHUB_BADGES.find((b) => b.id === info.id);
                    return (
                      <article
                        key={info.id}
                        id={info.id}
                        className="scroll-mt-28 lg:scroll-mt-20 p-5 sm:p-6 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3"
                      >
                        <div className="flex flex-wrap items-center gap-3">
                          {meta && (
                            <img
                              src={meta.image}
                              alt={`${info.name} badge`}
                              className="size-8 object-contain shrink-0"
                            />
                          )}
                          <h4 className="text-lg font-bold font-heading text-foreground">
                            {info.name}
                          </h4>
                          <span className="px-2.5 py-0.5 rounded-full text-xs bg-white/[0.05] text-muted-foreground border border-white/10">
                            Informational only
                          </span>
                        </div>

                        <p className="text-base text-muted-foreground leading-relaxed">
                          {info.summary}
                        </p>

                        <div className="pt-1">
                          <Link
                            to={`${base}/badges`}
                            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                          >
                            <span>See the 5 badges you can claim on GitGlow</span>
                            <ArrowRight size={14} aria-hidden="true" />
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* 3. Permissions & Safety */}
          <section id="permissions" className="scroll-mt-28 lg:scroll-mt-20 space-y-5 pt-4 border-t border-white/10">
            <div className="flex items-center gap-2">
              <Shield size={20} className="text-primary shrink-0" aria-hidden="true" />
              <h2 className="text-2xl font-bold font-heading text-foreground">
                Permissions &amp; Safety
              </h2>
            </div>

            <div className="p-5 sm:p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4 text-base text-muted-foreground leading-relaxed">
              <p className="text-foreground/90">
                GitHub only allows OAuth apps to request full <code className="font-code text-primary text-[14px]">repo</code> access — there is no single-repository permission option in GitHub OAuth.
              </p>
              <p>
                GitGlow&apos;s code only creates and touches <strong className="text-foreground">one</strong> isolated sandbox repository inside your account. We never read, modify, or access any of your other repositories or organizations, and we enforce rate limits to stay compatible with GitHub&apos;s Acceptable Use Policies.
              </p>
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5">
                <div className="text-sm font-semibold text-foreground">Exact GitHub API actions GitGlow runs (sandbox-only):</div>
                <ul className="space-y-1.5 text-sm text-muted-foreground font-code">
                  <li>• <span className="text-primary">POST /user/repos</span> — create one isolated public sandbox repo (<code className="text-foreground">dev-sandbox-*</code>)</li>
                  <li>• <span className="text-primary">POST / PATCH /repos/:owner/:sandbox/issues</span> — open &amp; close a test issue (Quickdraw)</li>
                  <li>• <span className="text-primary">PUT /repos/:owner/:sandbox/contents/*</span> — commit a file/trailer on a feature branch</li>
                  <li>• <span className="text-primary">POST / PUT /repos/:owner/:sandbox/pulls</span> — open &amp; merge PR (Pull Shark / YOLO / Pair Extraordinaire)</li>
                  <li>• <span className="text-primary">PUT / DELETE /repos/:owner/:sandbox/collaborators/*</span> — add &amp; remove companion bot (when needed)</li>
                  <li>• <span className="text-primary">GraphQL addDiscussionComment</span> — post Q&amp;A solution in <code className="text-foreground">GitGlow-Community</code> (Galaxy Brain)</li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 text-sm text-foreground/90">
                <strong>Revoke access anytime: </strong>
                GitHub Settings → Applications → Authorized OAuth Apps → GitGlow → Revoke
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  to={`${base}/how-it-works`}
                  className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                >
                  <span>Back to How It Works overview</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <a
                  href="https://github.com/settings/applications"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
                >
                  <span>Manage GitHub OAuth Settings</span>
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              </div>
            </div>
          </section>

          {/* 4. Troubleshooting */}
          <section id="troubleshooting" className="scroll-mt-28 lg:scroll-mt-20 space-y-5 pt-4 border-t border-white/10">
            <div className="flex items-center gap-2">
              <LifeBuoy size={20} className="text-primary shrink-0" aria-hidden="true" />
              <h2 className="text-2xl font-bold font-heading text-foreground">
                Troubleshooting
              </h2>
            </div>

            <div className="space-y-4">
              {TROUBLESHOOTING_ITEMS.map((item) => (
                <div
                  key={item.title}
                  className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2"
                >
                  <h3 className="text-base font-bold font-heading text-foreground">
                    {item.title}
                  </h3>
                  <p className="text-base text-muted-foreground leading-relaxed">
                    {item.body}
                  </p>
                  {item.code && (
                    <div className="pt-1">
                      <code className="inline-block px-3 py-1.5 rounded-lg bg-[#0B0F17] border border-white/10 font-code text-[14px] text-primary break-all">
                        {item.code}
                      </code>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 5. FAQ */}
          <section id="faq" className="scroll-mt-28 lg:scroll-mt-20 space-y-5 pt-4 border-t border-white/10 pb-8">
            <div className="flex items-center gap-2">
              <HelpCircle size={20} className="text-primary shrink-0" aria-hidden="true" />
              <h2 className="text-2xl font-bold font-heading text-foreground">FAQ</h2>
            </div>

            <div className="space-y-4">
              {DOCS_FAQS.map((faq) => (
                <div
                  key={faq.q}
                  className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5"
                >
                  <h3 className="text-base font-bold font-heading text-foreground">
                    {faq.q}
                  </h3>
                  <p className="text-base text-muted-foreground leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>

      <GitGlowFooter onScan={() => {}} isScanning={false} />
    </div>
  );
};
