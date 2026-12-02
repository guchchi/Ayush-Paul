import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSEO } from '../../../hooks/useSEO';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  GitPullRequest,
  HelpCircle,
  LifeBuoy,
  MessageSquare,
  Search,
  Shield,
  Terminal,
  Users,
  X,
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
  subtitle: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
}

const DOC_SECTIONS: DocSection[] = [
  { id: 'quick-start', label: 'Quick Start', subtitle: 'Overview & rules', icon: BookOpen },
  { id: 'explore-badges', label: 'Explore Badges', subtitle: 'All 5 achievable', icon: Zap },
  { id: 'badges', label: 'CLI Guides', subtitle: 'Commands & triggers', icon: Terminal },
  { id: 'permissions', label: 'Permissions', subtitle: 'Exact OAuth scopes', icon: Shield },
  { id: 'troubleshooting', label: 'Troubleshooting', subtitle: 'Fix stuck badges', icon: LifeBuoy },
  { id: 'faq', label: 'FAQ', subtitle: 'Honest answers', icon: HelpCircle },
];

interface BadgeDocEntry {
  id: string;
  name: string;
  category: string;
  shortDesc: string;
  checks: string;
  command: string;
  commonIssue: string;
}

const BADGE_DOCS: BadgeDocEntry[] = [
  {
    id: 'pull-shark',
    name: 'Pull Shark',
    category: 'Pull Requests',
    shortDesc: 'Earn by merging pull requests.',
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
    category: 'Quick Actions',
    shortDesc: 'Close issues or PRs promptly.',
    checks: 'An issue or pull request resolved promptly after being opened in a public repository.',
    command: `gh issue list --repo <owner>/<repo> --state open
gh issue view <issue-number> --repo <owner>/<repo>
gh issue close <issue-number> --repo <owner>/<repo> --comment "Resolved"`,
    commonIssue: 'Closing an issue in a private repository will not count if private contributions are hidden.',
  },
  {
    id: 'yolo',
    name: 'YOLO',
    category: 'Pull Requests',
    shortDesc: 'Merge a PR without review.',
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
    category: 'Collaborations',
    shortDesc: 'Co-author a merged pull request.',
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
    category: 'Discussions',
    shortDesc: 'Get accepted Q&A answers.',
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

function getCategoryIcon(category: string) {
  switch (category) {
    case 'Pull Requests':
      return <GitPullRequest size={12} />;
    case 'Quick Actions':
      return <Zap size={12} />;
    case 'Collaborations':
      return <Users size={12} />;
    default:
      return <MessageSquare size={12} />;
  }
}

export const GitGlowLearnPage: React.FC = () => {
  useSEO({
    title: 'GitGlow Docs — How to Get GitHub Badges & CLI Commands (2026)',
    description:
      'Complete developer documentation for GitGlow: exact trigger rules, copyable CLI commands, OAuth scopes, and troubleshooting for all 5 achievable GitHub badges.',
    keywords:
      'gitglow docs, github badges cli, how to get github badges, pull shark command, quickdraw github, yolo github, pair extraordinaire, galaxy brain',
  });
  const { isBadgeOwned, connectedUser } = useGitGlowStore();
  const [activeSection, setActiveSection] = useState<string>('quick-start');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const searchInputRef = useRef<HTMLInputElement>(null);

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

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredBadges = useMemo(() => {
    if (!normalizedQuery) return BADGE_DOCS;
    return BADGE_DOCS.filter(
      (b) =>
        b.name.toLowerCase().includes(normalizedQuery) ||
        b.category.toLowerCase().includes(normalizedQuery) ||
        b.checks.toLowerCase().includes(normalizedQuery) ||
        b.commonIssue.toLowerCase().includes(normalizedQuery) ||
        b.command.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredTroubleshooting = useMemo(() => {
    if (!normalizedQuery) return TROUBLESHOOTING_ITEMS;
    return TROUBLESHOOTING_ITEMS.filter(
      (t) =>
        t.title.toLowerCase().includes(normalizedQuery) ||
        t.fix.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredFaqs = useMemo(() => {
    if (!normalizedQuery) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (f) =>
        f.q.toLowerCase().includes(normalizedQuery) ||
        f.a.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  return (
    <div className="gitglow-theme min-h-screen bg-background text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-hidden">
      {/* Top Dark Glass Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-background/85 backdrop-blur-xl">
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/blueprints/gitglow"
              className="size-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-white/[0.08] transition-colors shrink-0"
              title="Back to GitGlow"
              aria-label="Back to GitGlow"
            >
              <ArrowLeft size={15} />
            </Link>
            <Link to="/blueprints/gitglow" className="inline-flex items-center shrink-0">
              <GitGlowLogo size={22} showWordmark theme="dark" />
            </Link>
          </div>

          <nav aria-label="Docs Top Navigation" className="hidden md:flex items-center gap-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => handleJump('quick-start')}
              className="px-3 py-1.5 rounded-full text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => handleJump('explore-badges')}
              className="px-3 py-1.5 rounded-full text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              All Badges
            </button>
            <button
              type="button"
              onClick={() => handleJump('badges')}
              className="px-3 py-1.5 rounded-full bg-primary/15 text-primary border border-primary/25 font-semibold cursor-pointer"
            >
              Docs
            </button>
            <button
              type="button"
              onClick={() => handleJump('faq')}
              className="px-3 py-1.5 rounded-full text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              FAQ
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {connectedUser ? (
              <Link
                to="/blueprints/gitglow/engine"
                className="h-9 px-3.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-xs font-code font-medium text-foreground inline-flex items-center gap-2 transition-colors"
              >
                {connectedUser.avatarUrl && (
                  <img
                    src={connectedUser.avatarUrl}
                    alt={connectedUser.githubUsername}
                    className="size-4 rounded-full"
                  />
                )}
                <span className="truncate max-w-[100px]">@{connectedUser.githubUsername}</span>
                <ArrowRight size={12} className="text-primary" />
              </Link>
            ) : (
              <Link
                to="/blueprints/gitglow/engine"
                className="h-9 px-4 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Zap size={13} />
                <span>Open Engine</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Sticky Horizontal Jump Pills */}
      <nav
        aria-label="Documentation Sections"
        className="lg:hidden sticky top-14 z-30 bg-background/95 backdrop-blur-md border-b border-white/10 px-3 py-2 overflow-x-auto no-scrollbar"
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

      {/* 3-Column Dark Docs Shell */}
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_200px] gap-8">
        {/* Left Sidebar (Desktop) */}
        <aside className="hidden lg:block">
          <div className="sticky top-20 flex flex-col gap-5">
            <nav aria-label="Documentation Sidebar" className="flex flex-col gap-1.5">
              {DOC_SECTIONS.map((sec) => {
                const Icon = sec.icon;
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => handleJump(sec.id)}
                    className={cn(
                      'w-full px-3 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 transition-colors cursor-pointer border',
                      isActive
                        ? 'bg-primary text-primary-foreground border-primary shadow-[0_6px_24px_rgba(215,255,54,0.18)]'
                        : 'bg-transparent border-transparent text-muted-foreground hover:text-foreground hover:bg-white/[0.04]'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon size={15} className="shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{sec.label}</div>
                        <div
                          className={cn(
                            'text-[11px] truncate',
                            isActive ? 'text-primary-foreground/80' : 'text-muted-foreground/80'
                          )}
                        >
                          {sec.subtitle}
                        </div>
                      </div>
                    </div>
                    {isActive && <ChevronRight size={14} className="shrink-0" />}
                  </button>
                );
              })}
            </nav>

            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-3">
              <div className="text-xs font-bold font-heading text-foreground">
                Ready to Claim?
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Run any of the 5 achievable badge workflows in an isolated sandbox repository.
              </p>
              <Link
                to="/blueprints/gitglow/engine"
                className="h-9 px-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Open Engine</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </aside>

        {/* Center Content */}
        <main className="min-w-0 flex flex-col gap-10">
          {/* Hero Header + Search */}
          <section className="p-6 sm:p-8 rounded-3xl bg-white/[0.03] border border-white/10 flex flex-col gap-5 relative overflow-hidden">
            <div className="flex flex-col gap-3 max-w-2xl">
              <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 text-primary border border-primary/25 text-xs font-semibold">
                <BookOpen size={12} />
                <span>GitHub Badges Guide</span>
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-heading tracking-tight text-foreground">
                Learn{' '}
                <span className="font-editorial-serif italic font-normal text-primary">
                  GitHub Badges.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground">
                Exact trigger rules, copyable CLI commands, OAuth scopes, and troubleshooting for all 5 achievable badges.
              </p>
            </div>

            {/* Search Input (⌘K) */}
            <div className="relative max-w-xl">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search badges, CLI commands, or troubleshooting..."
                aria-label="Search documentation"
                className="w-full h-11 pl-10 pr-16 rounded-xl bg-[#0B0F17] border border-white/12 text-base sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 size-7 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-muted-foreground flex items-center justify-center cursor-pointer"
                >
                  <X size={13} />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex absolute right-3 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-[11px] font-code text-muted-foreground">
                  ⌘K
                </kbd>
              )}
            </div>
          </section>

          {/* 1. Explore Badges Grid */}
          <section id="explore-badges" className="scroll-mt-20 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
                Explore Badges
              </h2>
              <button
                type="button"
                onClick={() => handleJump('badges')}
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>View CLI guides</span>
                <ArrowRight size={12} />
              </button>
            </div>

            {filteredBadges.length === 0 ? (
              <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 text-sm text-muted-foreground">
                No badges match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredBadges.map((doc) => {
                  const badgeMeta = GITHUB_BADGES.find((b) => b.id === doc.id);
                  const owned = isBadgeOwned(doc.id);
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => handleJump(doc.id)}
                      className="text-left p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 hover:border-primary/35 transition-colors flex flex-col justify-between gap-4 cursor-pointer group"
                    >
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                          {badgeMeta && (
                            <div className="size-11 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center">
                              <img
                                src={badgeMeta.image}
                                alt={doc.name}
                                loading="lazy"
                                className="size-8 object-contain"
                              />
                            </div>
                          )}
                          {owned && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 text-[11px] font-code font-semibold">
                              <Check size={10} strokeWidth={3} />
                              Earned
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col gap-1">
                          <h3 className="text-base font-bold font-heading text-foreground group-hover:text-primary transition-colors">
                            {doc.name}
                          </h3>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {doc.shortDesc}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                          {getCategoryIcon(doc.category)}
                          <span>{doc.category}</span>
                        </span>
                        <ArrowRight
                          size={13}
                          className="text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* 2. Quick Start 3-Card Row */}
          <section id="quick-start" className="scroll-mt-20 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between gap-3">
              <div className="flex flex-col gap-2">
                <h2 className="text-base font-bold font-heading text-foreground">
                  What GitHub Checks
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  GitHub Achievements are awarded automatically by GitHub’s indexing backend when public git events match badge rules.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-primary/10 border border-primary/25 text-xs text-foreground/90 flex items-center gap-2">
                <Check size={14} className="text-primary shrink-0" />
                <span>Real public git events only.</span>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-3">
              <h2 className="text-base font-bold font-heading text-foreground">Quick Start</h2>
              <ol className="flex flex-col gap-2 text-xs text-foreground/85">
                <li className="flex items-center gap-2">
                  <span className="size-5 rounded-full bg-primary/15 text-primary font-code font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>Scan your username on GitGlow.</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="size-5 rounded-full bg-primary/15 text-primary font-code font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>Pick a missing achievable badge.</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="size-5 rounded-full bg-primary/15 text-primary font-code font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>Run CLI locally or use 1-Click Engine.</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="size-5 rounded-full bg-primary/15 text-primary font-code font-bold flex items-center justify-center shrink-0">
                    4
                  </span>
                  <span>Verify on your GitHub Achievements tab.</span>
                </li>
              </ol>
            </div>

            <div className="p-5 rounded-2xl bg-primary/[0.08] border border-primary/25 flex flex-col gap-3">
              <h2 className="text-base font-bold font-heading text-foreground">Key Rules</h2>
              <ul className="flex flex-col gap-2 text-xs text-foreground/90">
                <li className="flex items-start gap-2">
                  <Check size={13} className="text-primary mt-0.5 shrink-0" />
                  <span>Keep the sandbox repository public until indexed.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={13} className="text-primary mt-0.5 shrink-0" />
                  <span>Match git user.email to your GitHub email.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check size={13} className="text-primary mt-0.5 shrink-0" />
                  <span>Allow hours to 72h for GitHub batch indexing.</span>
                </li>
              </ul>
            </div>
          </section>

          {/* 3. All 5 Badges CLI Guides */}
          <section id="badges" className="scroll-mt-20 flex flex-col gap-6">
            <div className="flex flex-col gap-1">
              <h2 className="text-2xl font-bold font-heading text-foreground">CLI Guides</h2>
              <p className="text-sm text-muted-foreground">
                Copyable commands and exact requirements for each of the 5 achievable badges.
              </p>
            </div>

            <div className="flex flex-col gap-6">
              {filteredBadges.map((doc) => {
                const badgeMeta = GITHUB_BADGES.find((b) => b.id === doc.id);
                const owned = isBadgeOwned(doc.id);
                const isCopied = copiedId === doc.id;

                return (
                  <article
                    key={doc.id}
                    id={doc.id}
                    className="scroll-mt-20 p-5 sm:p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-4"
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

          {/* 4. Permissions & Safety */}
          <section id="permissions" className="scroll-mt-20 flex flex-col gap-4">
            <h2 className="text-2xl font-bold font-heading text-foreground">
              Permissions &amp; Safety
            </h2>
            <p className="text-sm text-muted-foreground">
              GitGlow requests only the scopes required to run actions inside your isolated sandbox repository.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PERMISSION_SCOPES.map((item) => (
                <div
                  key={item.scope}
                  className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1.5"
                >
                  <div className="inline-flex items-center gap-2 text-sm font-code font-semibold text-primary">
                    <Shield size={14} />
                    <span>{item.scope}</span>
                  </div>
                  <p className="text-sm text-foreground/85 leading-relaxed">{item.why}</p>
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

          {/* 5. Troubleshooting */}
          <section id="troubleshooting" className="scroll-mt-20 flex flex-col gap-4">
            <h2 className="text-2xl font-bold font-heading text-foreground">Troubleshooting</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredTroubleshooting.map((item) => (
                <div
                  key={item.title}
                  className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-1.5"
                >
                  <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{item.fix}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 6. FAQ */}
          <section id="faq" className="scroll-mt-20 flex flex-col gap-4 pb-12">
            <h2 className="text-2xl font-bold font-heading text-foreground">FAQ</h2>
            <div className="flex flex-col gap-3">
              {filteredFaqs.map((item) => (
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

        {/* Right Sidebar: On This Page (xl+) */}
        <aside className="hidden xl:block">
          <div className="sticky top-20 border-l border-white/10 pl-4 flex flex-col gap-2">
            <div className="text-xs font-bold font-heading text-foreground pb-1">
              On this page
            </div>
            {DOC_SECTIONS.map((sec) => {
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleJump(sec.id)}
                  className={cn(
                    'text-left text-xs py-1 px-2 rounded-md transition-colors cursor-pointer',
                    isActive
                      ? 'bg-primary/15 text-primary font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {sec.label}
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};
