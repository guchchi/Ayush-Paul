import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  HelpCircle,
  LifeBuoy,
  Lock,
  Search,
  Shield,
  Terminal,
  X,
} from 'lucide-react';
import { GITHUB_BADGES } from '../../../data/gitglow/github-badges';
import { GitGlowFooter } from '../../../components/gitglow/GitGlowFooter';
import { useSEO } from '../../../hooks/useSEO';
import { cn } from '../../../lib/utils';
import { isGitGlowHost as checkGitGlowHost } from '../../../lib/domain';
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
  metric: string;
  checks: string;
  command: string;
  commonIssue: string;
}

const CLAIMABLE_DOCS: ClaimableDocEntry[] = [
  {
    id: 'quickdraw',
    name: 'Quickdraw',
    metric: '~1 min · 1 issue',
    checks: 'An issue or PR closed within 5 minutes of opening in a public repository.',
    command: `gh issue create --title "example-check" --body "Tracking check"
gh issue close <issue-number> --comment "Resolved"`,
    commonIssue: 'Closing an issue inside a private repo may not register if private contributions are hidden.',
  },
  {
    id: 'pull-shark',
    name: 'Pull Shark',
    metric: '~2 min · 2 PRs',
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
    metric: '~1 min · 1 PR',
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
    metric: '~3 min · Co-author',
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
    metric: '~5 min · 2 Q&As',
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
  status: string;
  summary: string;
}

const INFORMATIONAL_DOCS: InformationalDocEntry[] = [
  {
    id: 'starstruck',
    name: 'Starstruck',
    status: '16+ Stars',
    summary:
      'Earn 16+ organic stars on one public personal repo (128 Bronze, 512 Silver, 4,096 Gold). Cannot be automated.',
  },
  {
    id: 'public-sponsor',
    name: 'Public Sponsor',
    status: 'Paid Sponsor',
    summary:
      'Publicly sponsor an open-source contributor or org through GitHub Sponsors. Requires a real payment transaction.',
  },
  {
    id: 'heart-on-your-sleeve',
    name: 'Heart On Your Sleeve',
    status: 'Limited Rollout',
    summary:
      'Limited GitHub rollout badge tied to heart reactions. Feature-flagged server-side and not globally enabled.',
  },
  {
    id: 'open-sourcerer',
    name: 'Open Sourcerer',
    status: 'Beta',
    summary:
      'Limited beta badge for pull requests merged across external open-source repos. Controlled by GitHub and maintainers.',
  },
  {
    id: 'arctic-code-vault',
    name: 'Arctic Code Vault Contributor',
    status: 'Retired 2020',
    summary:
      'One-time badge for code archived in GitHub’s Feb 2, 2020 Arctic World Archive snapshot. Historical only.',
  },
];

const QUICK_START_STEPS = {
  oneClick: [
    {
      title: 'Scan your profile',
      detail: 'Enter your GitHub username on the homepage to spot missing badges in seconds.',
    },
    {
      title: 'Connect GitHub OAuth',
      detail: 'Authorize access so GitGlow can create one isolated public sandbox repository.',
    },
    {
      title: 'Claim eligible badges',
      detail: 'Trigger real Git & API workflows in one click. GitHub indexes updates in 24–72 hours.',
    },
  ],
  manual: [
    {
      title: 'Create a sandbox repo',
      detail: 'Make a fresh public repository on GitHub and clone it with git and gh CLI installed.',
    },
    {
      title: 'Verify your Git email',
      detail: 'Confirm git config user.email matches a verified email on your GitHub account.',
    },
    {
      title: 'Run badge commands',
      detail: 'Copy the bash snippets below to run each issue, PR, or Discussion workflow yourself.',
    },
  ],
} as const;

const PERMISSION_HIGHLIGHTS = [
  {
    icon: Shield,
    title: '1 sandbox repo only',
    detail: 'Operates inside dev-sandbox-* only.',
  },
  {
    icon: Lock,
    title: 'Zero private repo edits',
    detail: 'Never reads or alters other codebases.',
  },
  {
    icon: CheckCircle2,
    title: 'Revoke anytime',
    detail: 'Remove OAuth in GitHub Settings.',
  },
] as const;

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
  const isGitGlowHost = checkGitGlowHost();
  const base = isGitGlowHost ? '' : '/blueprints/gitglow';
  const homePath = isGitGlowHost ? '/' : '/blueprints/gitglow';

  useSEO({
    title: 'GitGlow Docs: CLI Commands & Troubleshooting (2026)',
    description:
      'Manual git and gh CLI commands for Quickdraw, Pull Shark, YOLO, Pair Extraordinaire, and Galaxy Brain, plus OAuth scopes and troubleshooting.',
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

  const [activeSection, setActiveSection] = useState<string>('quick-start');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isMobileTocOpen, setIsMobileTocOpen] = useState<boolean>(false);
  const [quickStartMode, setQuickStartMode] = useState<'oneClick' | 'manual'>('oneClick');
  const [showApiActions, setShowApiActions] = useState<boolean>(false);
  const [openTroubleshooting, setOpenTroubleshooting] = useState<number | null>(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileTocRef = useRef<HTMLDivElement>(null);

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
      } else if (e.key === 'Escape') {
        setIsMobileTocOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (mobileTocRef.current && !mobileTocRef.current.contains(e.target as Node)) {
        setIsMobileTocOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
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
    setIsMobileTocOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
    if (window.location.hash !== `#${id}`) {
      window.history.replaceState(null, '', `#${id}`);
    }
  };

  const activeLabel = DOC_SECTIONS.find((s) => s.id === activeSection)?.label ?? 'Quick Start';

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
        d.metric.toLowerCase().includes(normalizedQuery) ||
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
        d.status.toLowerCase().includes(normalizedQuery) ||
        d.summary.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  return (
    <div className="gitglow-theme min-h-[100dvh] bg-[#0a0e14] text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-clip font-sans pt-24 sm:pt-28">
      {/* Main Docs Shell */}
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-4 sm:py-10 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[240px_minmax(0,1fr)] gap-8 lg:gap-10">
        {/* Desktop Sticky Left Sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-28 flex flex-col gap-5">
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
                      'w-full min-h-[44px] px-3.5 rounded-xl text-left text-sm font-semibold cursor-pointer border flex items-center justify-between transition-colors',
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
        <main className="min-w-0 max-w-4xl flex flex-col gap-10 sm:gap-14">
          {/* Doc Header + Filter Input + Mobile Inline Section Dropdown */}
          <header className="space-y-5 border-b border-white/10 pb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-xs font-semibold text-muted-foreground">
              <BookOpen size={13} className="text-primary shrink-0" aria-hidden="true" />
              <span>Technical Reference &amp; CLI Manual</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-heading tracking-tight text-foreground">
              GitGlow Documentation
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">
              Direct CLI commands, GitHub badge verification criteria, OAuth permission scope details, and troubleshooting.
            </p>

            <div className="space-y-3 max-w-xl">
              <div className="relative">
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
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && normalizedQuery) {
                      handleJump('badges');
                    }
                  }}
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

              {/* Mobile Inline Collapsible Section Selector (replaces sticky double navbar) */}
              <div ref={mobileTocRef} className="lg:hidden relative">
                <button
                  type="button"
                  onClick={() => setIsMobileTocOpen((prev) => !prev)}
                  aria-expanded={isMobileTocOpen}
                  aria-controls="mobile-doc-sections"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/12 flex items-center justify-between gap-2 text-sm cursor-pointer transition-colors"
                >
                  <span className="truncate text-muted-foreground">
                    On this page:{' '}
                    <span className="font-semibold text-foreground">{activeLabel}</span>
                  </span>
                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={cn(
                      'text-primary shrink-0 transition-transform duration-200',
                      isMobileTocOpen && 'rotate-180'
                    )}
                  />
                </button>

                {isMobileTocOpen && (
                  <nav
                    id="mobile-doc-sections"
                    aria-label="Documentation Sections"
                    className="mt-2 p-1.5 rounded-xl bg-[#0E131B] border border-white/12 shadow-2xl space-y-1"
                  >
                    {DOC_SECTIONS.map((sec) => {
                      const isActive = activeSection === sec.id;
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => handleJump(sec.id)}
                          aria-current={isActive ? 'location' : undefined}
                          className={cn(
                            'w-full min-h-[44px] px-3.5 rounded-lg text-left text-sm font-semibold flex items-center justify-between cursor-pointer transition-colors',
                            isActive
                              ? 'bg-primary/15 text-primary'
                              : 'text-muted-foreground hover:text-foreground hover:bg-white/[0.05]'
                          )}
                        >
                          <span>{sec.label}</span>
                          {isActive && <Check size={14} aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </nav>
                )}
              </div>
            </div>

            {normalizedQuery && (
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <span>
                  Showing{' '}
                  <strong className="text-foreground">
                    {filteredClaimable.length + filteredInformational.length}
                  </strong>{' '}
                  matching badge
                  {filteredClaimable.length + filteredInformational.length === 1 ? '' : 's'} for{' '}
                  <span className="text-primary">&ldquo;{searchQuery.trim()}&rdquo;</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-semibold text-muted-foreground hover:text-foreground underline cursor-pointer"
                >
                  Clear filter
                </button>
              </div>
            )}
          </header>

          {/* 1. Quick Start (hidden while filtering so results appear immediately) */}
          {!normalizedQuery && (
          <section id="quick-start" className="scroll-mt-24 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-2xl font-bold font-heading text-foreground">Quick Start</h2>
                <p className="text-base text-muted-foreground leading-relaxed">
                  Pick the fastest path or run every command yourself.
                </p>
              </div>

              {/* Segmented 2-Tab Switcher */}
              <div
                role="tablist"
                aria-label="Quick Start Method"
                className="inline-grid grid-cols-2 p-1 rounded-xl bg-white/[0.04] border border-white/10 w-full sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={quickStartMode === 'oneClick'}
                  onClick={() => setQuickStartMode('oneClick')}
                  className={cn(
                    'min-h-[44px] px-4 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors',
                    quickStartMode === 'oneClick'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  1-Click (Fastest)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={quickStartMode === 'manual'}
                  onClick={() => setQuickStartMode('manual')}
                  className={cn(
                    'min-h-[44px] px-4 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors',
                    quickStartMode === 'manual'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Manual CLI
                </button>
              </div>
            </div>

            <div
              role="tabpanel"
              className="p-5 sm:p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-5"
            >
              <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {QUICK_START_STEPS[quickStartMode].map((step, idx) => (
                  <li
                    key={step.title}
                    className="p-4 rounded-xl bg-[#0B0F17]/80 border border-white/10 space-y-2 min-w-0"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="size-7 rounded-full bg-primary/15 border border-primary/35 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <h3 className="text-base font-bold font-heading text-foreground">
                        {step.title}
                      </h3>
                    </div>
                    <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                      {step.detail}
                    </p>
                  </li>
                ))}
              </ol>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-white/10">
                <p className="text-sm text-muted-foreground">
                  {quickStartMode === 'oneClick'
                    ? 'Zero terminal setup — runs in one isolated sandbox repo.'
                    : 'No login, no OAuth token, and no companion bot required.'}
                </p>
                {quickStartMode === 'oneClick' ? (
                  <Link
                    to={homePath}
                    className="min-h-[44px] px-5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <span>Go to Profile Scanner</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleJump('badges')}
                    className="min-h-[44px] px-5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/12 text-foreground text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <span>Jump to CLI Commands</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </section>
          )}

          {/* 2. All Badges (a: 5 Claimable CLI + b: 5 Informational) */}
          <section id="badges" className="scroll-mt-24 space-y-10">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold font-heading text-foreground">All Badges</h2>
              <p className="text-base text-muted-foreground">
                5 claimable badges with copy-ready CLI commands, plus 5 informational achievements.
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
                <div className="space-y-5">
                  {filteredClaimable.map((doc) => {
                    const meta = GITHUB_BADGES.find((b) => b.id === doc.id);
                    const isCopied = copiedId === doc.id;
                    return (
                      <article
                        key={doc.id}
                        id={doc.id}
                        className="scroll-mt-24 min-w-0 max-w-full p-5 sm:p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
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
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/12 border border-primary/25 text-xs font-semibold text-primary whitespace-nowrap">
                              <Clock size={11} aria-hidden="true" />
                              <span>{doc.metric}</span>
                            </span>
                          </div>
                          <Link
                            to={`${base}/badges/${doc.id}`}
                            className="min-h-[44px] inline-flex items-center text-xs font-semibold text-muted-foreground hover:text-foreground whitespace-nowrap"
                          >
                            Full guide →
                          </Link>
                        </div>

                        <p className="text-base text-foreground/90 leading-relaxed">
                          <strong className="text-foreground">What GitHub checks: </strong>
                          {doc.checks}
                        </p>

                        <div className="min-w-0 max-w-full rounded-xl bg-[#0B0F17] border border-white/10 overflow-hidden">
                          <div className="flex items-center justify-between gap-2 px-3.5 sm:px-4 py-1.5 border-b border-white/10 bg-white/[0.02]">
                            <span className="inline-flex items-center gap-1.5 text-xs font-code text-muted-foreground">
                              <Terminal size={13} aria-hidden="true" />
                              <span>bash</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(doc.id, doc.command)}
                              className="min-h-[44px] px-3.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-primary inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                            >
                              {isCopied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                              <span>{isCopied ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                          <pre className="w-full max-w-full p-4 overflow-x-auto text-[13px] sm:text-[14px] leading-relaxed font-code text-foreground/95">
                            <code>{doc.command}</code>
                          </pre>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                          <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-sm text-muted-foreground leading-relaxed min-w-0">
                            <AlertCircle size={15} className="text-primary/80 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>
                              <strong className="text-foreground/90">Common issue: </strong>
                              {doc.commonIssue}
                            </span>
                          </div>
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

            {/* 2b. 5 Informational Badges (tight 2-col responsive grid) */}
            <div className="space-y-4 pt-4 border-t border-white/10">
              <div className="space-y-1">
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground font-heading">
                  Informational Badges ({filteredInformational.length})
                </h3>
                <p className="text-sm text-muted-foreground">
                  Tracked for reference — these depend on community stars, sponsorships, or GitHub rollouts.
                </p>
              </div>

              {filteredInformational.length === 0 ? (
                <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 text-base text-muted-foreground">
                  No informational badges match &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {filteredInformational.map((info) => {
                      const meta = GITHUB_BADGES.find((b) => b.id === info.id);
                      return (
                        <article
                          key={info.id}
                          id={info.id}
                          className="scroll-mt-24 min-w-0 p-4 sm:p-5 rounded-2xl bg-white/[0.025] border border-white/10 space-y-2.5 flex flex-col"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {meta && (
                                <img
                                  src={meta.image}
                                  alt={`${info.name} badge`}
                                  className="size-8 object-contain shrink-0"
                                />
                              )}
                              <h4 className="text-base font-bold font-heading text-foreground leading-snug">
                                {info.name}
                              </h4>
                            </div>
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/[0.06] text-muted-foreground border border-white/10 whitespace-nowrap shrink-0">
                              {info.status}
                            </span>
                          </div>

                          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                            {info.summary}
                          </p>
                        </article>
                      );
                    })}
                  </div>

                  <div className="pt-1">
                    <Link
                      to={`${base}/badges`}
                      className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                    >
                      <span>Browse all badges &amp; claimable guides</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* 3. Permissions & Safety */}
          <section id="permissions" className="scroll-mt-24 space-y-5 pt-4 border-t border-white/10">
            <div className="flex items-center gap-2">
              <Shield size={20} className="text-primary shrink-0" aria-hidden="true" />
              <h2 className="text-2xl font-bold font-heading text-foreground">
                Permissions &amp; Safety
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PERMISSION_HIGHLIGHTS.map(({ icon: Icon, title, detail }) => (
                <div
                  key={title}
                  className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-foreground font-bold text-sm">
                    <Icon size={16} className="text-primary shrink-0" aria-hidden="true" />
                    <span>{title}</span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-snug">{detail}</p>
                </div>
              ))}
            </div>

            <div className="p-5 sm:p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4 text-base text-muted-foreground leading-relaxed">
              <p className="text-foreground/90">
                GitGlow requests only <code className="font-code text-primary text-[14px]">public_repo</code> (never private repositories). GitHub OAuth has no single-repo option for public repos, so GitGlow isolates all actions inside <strong className="text-foreground">one</strong> public sandbox repository and enforces rate limits compatible with GitHub&apos;s Acceptable Use Policy.
              </p>

              {/* Collapsible Exact GitHub API Actions */}
              <div className="rounded-xl bg-[#0B0F17]/70 border border-white/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowApiActions((prev) => !prev)}
                  aria-expanded={showApiActions}
                  aria-controls="exact-github-api-calls"
                  className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between gap-2 text-left text-sm font-semibold text-foreground hover:bg-white/[0.03] cursor-pointer transition-colors"
                >
                  <span>{showApiActions ? 'Hide exact GitHub API calls' : 'Show exact GitHub API calls'}</span>
                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className={cn(
                      'text-primary shrink-0 transition-transform duration-200',
                      showApiActions && 'rotate-180'
                    )}
                  />
                </button>

                <div
                  id="exact-github-api-calls"
                  aria-hidden={!showApiActions}
                  className={cn(
                    'grid transition-[grid-template-rows] duration-200 ease-out',
                    showApiActions ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                  )}
                >
                  <div className="overflow-hidden">
                    <ul className="px-4 pb-4 pt-1 border-t border-white/10 space-y-2.5 text-xs sm:text-sm text-muted-foreground font-code break-words">
                      <li className="pt-2">• <span className="text-primary break-all">POST /user/repos</span> — create one isolated public sandbox repo (<code className="text-foreground">dev-sandbox-*</code>)</li>
                      <li>• <span className="text-primary break-all">POST / PATCH /repos/:owner/:sandbox/issues</span> — open &amp; close a test issue (Quickdraw)</li>
                      <li>• <span className="text-primary break-all">PUT /repos/:owner/:sandbox/contents/*</span> — commit a file/trailer on a feature branch</li>
                      <li>• <span className="text-primary break-all">POST / PUT /repos/:owner/:sandbox/pulls</span> — open &amp; merge PR (Pull Shark / YOLO / Pair Extraordinaire)</li>
                      <li>• <span className="text-primary break-all">PUT / DELETE /repos/:owner/:sandbox/collaborators/*</span> — add &amp; remove companion bot (when needed)</li>
                      <li>• <span className="text-primary break-all">GraphQL addDiscussionComment</span> — post Q&amp;A solution in <code className="text-foreground">GitGlow-Community</code> (Galaxy Brain)</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-sm text-foreground/90">
                <strong>Revoke anytime: </strong>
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

          {/* 4. Troubleshooting Accordion */}
          <section id="troubleshooting" className="scroll-mt-24 space-y-5 pt-4 border-t border-white/10">
            <div className="flex items-center gap-2">
              <LifeBuoy size={20} className="text-primary shrink-0" aria-hidden="true" />
              <h2 className="text-2xl font-bold font-heading text-foreground">
                Troubleshooting
              </h2>
            </div>

            <div className="space-y-3">
              {TROUBLESHOOTING_ITEMS.map((item, idx) => {
                const isOpen = openTroubleshooting === idx;
                const panelId = `troubleshooting-panel-${idx}`;
                return (
                  <div
                    key={item.title}
                    className={cn(
                      'rounded-2xl border overflow-hidden transition-colors',
                      isOpen
                        ? 'bg-white/[0.04] border-primary/30'
                        : 'bg-white/[0.025] border-white/10 hover:border-white/20'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenTroubleshooting(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      className="w-full min-h-[52px] px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <h3 className="text-base font-bold font-heading text-foreground">
                        {item.title}
                      </h3>
                      <ChevronDown
                        size={18}
                        aria-hidden="true"
                        className={cn(
                          'text-muted-foreground shrink-0 transition-transform duration-200',
                          isOpen && 'rotate-180 text-primary'
                        )}
                      />
                    </button>

                    <div
                      id={panelId}
                      aria-hidden={!isOpen}
                      className={cn(
                        'grid transition-[grid-template-rows] duration-200 ease-out',
                        isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                      )}
                    >
                      <div className="overflow-hidden">
                        <div className="px-5 pb-5 pt-0 space-y-3">
                          <p className="text-base text-muted-foreground leading-relaxed">
                            {item.body}
                          </p>
                          {item.code && (
                            <code className="inline-block max-w-full px-3 py-2 rounded-lg bg-[#0B0F17] border border-white/10 font-code text-[13px] sm:text-[14px] text-primary break-all">
                              {item.code}
                            </code>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 5. FAQ Accordion */}
          <section id="faq" className="scroll-mt-24 space-y-5 pt-4 border-t border-white/10 pb-8">
            <div className="flex items-center gap-2">
              <HelpCircle size={20} className="text-primary shrink-0" aria-hidden="true" />
              <h2 className="text-2xl font-bold font-heading text-foreground">FAQ</h2>
            </div>

            <div className="space-y-3">
              {DOCS_FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                const panelId = `faq-panel-${idx}`;
                return (
                  <div
                    key={faq.q}
                    className={cn(
                      'rounded-2xl border overflow-hidden transition-colors',
                      isOpen
                        ? 'bg-white/[0.04] border-primary/30'
                        : 'bg-white/[0.025] border-white/10 hover:border-white/20'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      className="w-full min-h-[52px] px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <h3 className="text-base font-bold font-heading text-foreground">
                        {faq.q}
                      </h3>
                      <ChevronDown
                        size={18}
                        aria-hidden="true"
                        className={cn(
                          'text-muted-foreground shrink-0 transition-transform duration-200',
                          isOpen && 'rotate-180 text-primary'
                        )}
                      />
                    </button>

                    <div
                      id={panelId}
                      aria-hidden={!isOpen}
                      className={cn(
                        'grid transition-[grid-template-rows] duration-200 ease-out',
                        isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                      )}
                    >
                      <div className="overflow-hidden">
                        <p className="px-5 pb-5 pt-0 text-base text-muted-foreground leading-relaxed">
                          {faq.a}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      </div>

      <GitGlowFooter />
    </div>
  );
};
