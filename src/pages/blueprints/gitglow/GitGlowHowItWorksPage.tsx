import React from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  ExternalLink,
  ChevronRight,
  ArrowRight,
  Bot,
  Clock,
  KeyRound,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';
import { GitGlowNavbar } from '../../../components/gitglow/GitGlowNavbar';
import { GitGlowFooter } from '../../../components/gitglow/GitGlowFooter';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { connectGitHubForGitGlow } from '../../../lib/gitglow/gitglow-auth';
import { useSEO } from '../../../hooks/useSEO';
import '../../../components/gitglow/gitglow-theme.css';

const HOW_IT_WORKS_FAQS = [
  {
    question: "Is this against GitHub's rules?",
    answer:
      "No. GitGlow uses GitHub's official OAuth and REST APIs to run standard git actions—creating one repository, committing, opening pull requests, and posting discussions—on your own account. You can also run every step yourself via GitHub CLI without connecting OAuth.",
  },
  {
    question: 'Can my account get flagged?',
    answer:
      'Normal single-account activity inside your own public sandbox repository follows standard GitHub API usage. GitGlow enforces per-user daily caps and delays so activity stays natural, and it never touches other repositories or generates bulk spam.',
  },
  {
    question: 'What if the bot is unavailable?',
    answer:
      'If our companion bot pool is temporarily at capacity or unavailable, Pair Extraordinaire and Galaxy Brain fall back to Friend Mode—where you can enter a friend’s or second GitHub handle, or follow the manual CLI steps.',
  },
  {
    question: 'Do you store my password?',
    answer:
      'Never. GitGlow uses official GitHub OAuth sign-in, so we never see or store your GitHub password. Your OAuth token stays in your own browser session and can be revoked at any time from GitHub Settings.',
  },
];

export const GitGlowHowItWorksPage: React.FC = () => {
  useSEO({
    title: 'How GitGlow Works — Permissions, Agent Account & Safety',
    description:
      'See how GitGlow uses real GitHub actions in one isolated sandbox repository to earn real badges—what permissions we request, how the bot works, and how to revoke access anytime.',
    keywords:
      'how gitglow works, github badges safe, github oauth scope, gitglow agent account, revoke github oauth',
    url: 'https://gitglow.in/how-it-works',
    image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
    schema: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: HOW_IT_WORKS_FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    },
  });

  const { connectedUser, setConnectedUser, isScanning, setTargetUsername, runScan } =
    useGitGlowStore();

  const isGitGlowHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'gitglow.in' ||
      window.location.hostname === 'www.gitglow.in');
  const homePath = isGitGlowHost ? '/' : '/blueprints/gitglow';
  const learnPath = isGitGlowHost ? '/learn' : '/blueprints/gitglow/learn';

  return (
    <div className="gitglow-theme min-h-screen bg-background text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-hidden font-sans">
      <GitGlowNavbar
        connectedUser={
          connectedUser
            ? {
                username: connectedUser.githubUsername,
                avatarUrl: connectedUser.avatarUrl || undefined,
              }
            : null
        }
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

      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="border-b border-white/10 bg-white/[0.02]"
      >
        <div className="max-w-3xl mx-auto px-4 sm:px-6 min-h-[44px] flex items-center gap-2 text-sm text-muted-foreground">
          {!isGitGlowHost && (
            <>
              <Link
                to="/blueprints"
                className="min-h-[44px] inline-flex items-center hover:text-foreground transition-colors"
              >
                Blueprints
              </Link>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </>
          )}
          <Link
            to={homePath}
            className="min-h-[44px] inline-flex items-center hover:text-foreground transition-colors"
          >
            GitGlow
          </Link>
          <ChevronRight className="w-4 h-4 shrink-0" />
          <span className="text-primary font-medium">How It Works</span>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {/* 1. H1 + short intro (2-3 lines) */}
        <header className="space-y-4">
          <h1 className="text-3xl sm:text-4xl font-bold font-heading text-foreground tracking-tight leading-[1.15]">
            How GitGlow Works
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            GitGlow uses real GitHub actions on your own account to earn real badges. Everything happens inside one isolated public sandbox repository—or via plain CLI commands you run yourself.
          </p>
        </header>

        {/* 2. The Process — 3 numbered steps: Scan, Connect, Claim */}
        <section aria-labelledby="process-heading" className="space-y-4">
          <h2
            id="process-heading"
            className="text-xl sm:text-2xl font-bold font-heading text-foreground"
          >
            The Process
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-card border border-white/10 space-y-2">
              <div className="text-sm font-mono font-bold text-primary">01</div>
              <h3 className="text-lg font-bold font-heading text-foreground">Scan</h3>
              <p className="text-base text-muted-foreground leading-relaxed">
                Enter your GitHub username to check which badges are already on your profile and which ones are missing. No login needed.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-card border border-white/10 space-y-2">
              <div className="text-sm font-mono font-bold text-primary">02</div>
              <h3 className="text-lg font-bold font-heading text-foreground">Connect</h3>
              <p className="text-base text-muted-foreground leading-relaxed">
                Sign in with official GitHub OAuth when you want GitGlow to run the steps for you, or copy the CLI commands to run locally.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-card border border-white/10 space-y-2">
              <div className="text-sm font-mono font-bold text-primary">03</div>
              <h3 className="text-lg font-bold font-heading text-foreground">Claim</h3>
              <p className="text-base text-muted-foreground leading-relaxed">
                GitGlow creates one sandbox repository, runs the required issue or pull request actions, and GitHub awards the badge.
              </p>
            </div>
          </div>
        </section>

        {/* 3. What GitGlow Does / Never Does */}
        <section aria-labelledby="safety-heading" className="space-y-4">
          <h2
            id="safety-heading"
            className="text-xl sm:text-2xl font-bold font-heading text-foreground"
          >
            What GitGlow Does / Never Does
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-6 rounded-2xl bg-emerald-500/[0.04] border border-emerald-500/25 space-y-4">
              <div className="flex items-center gap-2 text-base font-bold font-heading text-emerald-400">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>What GitGlow Does</span>
              </div>
              <ul className="space-y-3 text-base text-muted-foreground leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-400 font-bold shrink-0">✓</span>
                  <span>Creates one isolated public sandbox repo in your account.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-400 font-bold shrink-0">✓</span>
                  <span>Opens and merges real pull requests or issues inside that repo.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-400 font-bold shrink-0">✓</span>
                  <span>Uses a separate companion bot account for collaboration badges.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-400 font-bold shrink-0">✓</span>
                  <span>Removes bot collaborator access from the repo when done.</span>
                </li>
              </ul>
            </div>

            <div className="p-6 rounded-2xl bg-rose-500/[0.04] border border-rose-500/25 space-y-4">
              <div className="flex items-center gap-2 text-base font-bold font-heading text-rose-400">
                <XCircle className="w-5 h-5 shrink-0" />
                <span>What GitGlow Never Does</span>
              </div>
              <ul className="space-y-3 text-base text-muted-foreground leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold shrink-0">✗</span>
                  <span>Never touches your other repositories or organization repos.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold shrink-0">✗</span>
                  <span>Never asks for or stores your GitHub password.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold shrink-0">✗</span>
                  <span>Never fakes contribution graphs, commit streaks, or stars.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-rose-400 font-bold shrink-0">✗</span>
                  <span>Never sells, rents, or shares your data or tokens.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* 4. About GitHub Permissions */}
        <section
          aria-labelledby="permissions-heading"
          className="p-6 rounded-2xl bg-card border border-white/10 space-y-3"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-primary shrink-0" />
            <h2
              id="permissions-heading"
              className="text-xl font-bold font-heading text-foreground"
            >
              About GitHub Permissions
            </h2>
          </div>
          <p className="text-base text-muted-foreground leading-relaxed">
            GitHub’s OAuth system is all-or-nothing for repository access—it does not offer a single-repo permission scope, so GitGlow must request the standard <code className="font-code text-primary">repo</code> scope. Even so, GitGlow’s code only ever reads and writes inside the one sandbox repository it creates for you, and never touches any other repository.
          </p>
          <div>
            <Link
              to={`${learnPath}#permissions`}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-base font-semibold text-primary hover:underline"
            >
              <span>See exact API actions we run</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
          </div>
        </section>

        {/* 5. About the GitGlow Agent Account */}
        <section
          aria-labelledby="agent-heading"
          className="p-6 rounded-2xl bg-card border border-white/10 space-y-3"
        >
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-primary shrink-0" />
            <h2
              id="agent-heading"
              className="text-xl font-bold font-heading text-foreground"
            >
              About the GitGlow Agent Account
            </h2>
          </div>
          <p className="text-base text-muted-foreground leading-relaxed">
            Two badges—Pair Extraordinaire and Galaxy Brain—require a second GitHub user. GitGlow maintains a separate companion bot account pool for this. It interacts only inside your sandbox repository (for co-authored pull requests) or in our public community discussion space (to mark accepted answers).
          </p>
        </section>

        {/* 6. Revoke Access Anytime */}
        <section
          aria-labelledby="revoke-heading"
          className="p-6 rounded-2xl bg-card border border-white/10 space-y-4"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
            <h2
              id="revoke-heading"
              className="text-xl font-bold font-heading text-foreground"
            >
              Revoke Access Anytime
            </h2>
          </div>
          <ol className="list-decimal list-inside space-y-2 text-base text-muted-foreground leading-relaxed">
            <li>Open your GitHub Settings and go to <strong className="text-foreground">Applications → Authorized OAuth Apps</strong>.</li>
            <li>Find <strong className="text-foreground">GitGlow</strong> in the list.</li>
            <li>Click <strong className="text-foreground">Revoke</strong> to disconnect access immediately.</li>
          </ol>
          <p className="text-base text-muted-foreground leading-relaxed">
            Any badges you have already earned stay on your GitHub profile permanently, even after you revoke access or delete the sandbox repository.
          </p>
          <div>
            <a
              href="https://github.com/settings/applications"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 inline-flex items-center gap-2 text-sm font-semibold text-foreground transition-colors"
            >
              <span>Open GitHub Authorized OAuth Apps</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          </div>
        </section>

        {/* 7. How Long Does It Take? */}
        <section
          aria-labelledby="timing-heading"
          className="p-6 rounded-2xl bg-card border border-white/10 space-y-3"
        >
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary shrink-0" />
            <h2
              id="timing-heading"
              className="text-xl font-bold font-heading text-foreground"
            >
              How Long Does It Take?
            </h2>
          </div>
          <p className="text-base text-muted-foreground leading-relaxed">
            Our workflow takes from a few minutes (for Quickdraw, Pull Shark, YOLO, and Pair Extraordinaire) to a few hours (for Galaxy Brain’s delayed acceptance queue). Once the git action is complete, GitHub’s own achievement system typically takes <strong className="text-foreground">24–72 hours</strong> to display the badge on your profile, which is outside our control.
          </p>
        </section>

        {/* 8. FAQ (4 questions) */}
        <section aria-labelledby="faq-heading" className="space-y-4">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-primary shrink-0" />
            <h2
              id="faq-heading"
              className="text-xl sm:text-2xl font-bold font-heading text-foreground"
            >
              Frequently Asked Questions
            </h2>
          </div>
          <div className="space-y-3">
            {HOW_IT_WORKS_FAQS.map((item) => (
              <div
                key={item.question}
                className="p-5 rounded-2xl bg-card border border-white/10 space-y-2"
              >
                <h3 className="text-lg font-bold font-heading text-foreground">
                  {item.question}
                </h3>
                <p className="text-base text-muted-foreground leading-relaxed">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 9. Footer CTA */}
        <section className="p-6 sm:p-8 rounded-2xl bg-card border border-white/10 text-center space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
            Ready to check your GitHub profile?
          </h2>
          <p className="text-base text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Run a free public scan in 3 seconds to see which badges you already have and which ones you can unlock next.
          </p>
          <div className="pt-1">
            <Link
              to={homePath}
              className="min-h-[44px] px-6 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-base inline-flex items-center gap-2 transition-colors"
            >
              <span>Scan your profile</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
          </div>
        </section>
      </main>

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
