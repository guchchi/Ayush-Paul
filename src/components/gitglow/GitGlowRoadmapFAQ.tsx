import React, { useState, useEffect } from 'react';
import {
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Bell,
  Sparkles,
  Check,
  X,
} from 'lucide-react';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { useGitGlowStore } from '../../lib/gitglow/gitglow-store';

interface FAQItem {
  question: string;
  answer: string;
}

const FAQS: FAQItem[] = [
  {
    question: 'Is this allowed by GitHub?',
    answer: 'GitGlow uses GitHub’s official REST API with your explicit OAuth authorization to run standard git actions (creating a personal sandbox repository, branches, commits, pull requests, issues, or discussions) on your own account. However, GitHub’s Acceptable Use Policies (Section 4: Spam & Inauthentic Activity) prohibit excessive automated bulk activity, meaningless spam at scale, or artificial manipulation. Because GitHub owns the Achievements system and enforces its own rate limits, GitGlow runs one workflow at a time inside your own isolated sandbox repository and also gives you the full manual CLI steps if you prefer zero automation.',
  },
  {
    question: 'Could my GitHub account get flagged or banned?',
    answer: 'Standard single-account git actions inside your own personal sandbox repository are normal API usage, not exploit behavior — and GitGlow never touches your other repositories, organizations, or other users’ repos. That said, no third-party tool can guarantee zero risk if GitHub’s abuse or rate-limit detectors are triggered by rapid repeated runs. Respect the built-in cooldowns, avoid running bulk scripts across multiple accounts, or use the manual CLI recipes directly in your terminal.',
  },
  {
    question: 'How long until the badge appears on my profile?',
    answer: 'GitHub’s achievement backend operates on an asynchronous batch indexing queue. While GitGlow completes the git operations in ~2 minutes, GitHub usually updates and renders the trophy on your profile within a few hours to 2–3 business days.',
  },
  {
    question: 'What GitHub OAuth permissions do you ask for?',
    answer: 'We only request the minimal public repository management scope needed to create the sandbox repository and merge the achievement pull request. We never ask for account credentials, organization admin access, or read access to private code. You can revoke access anytime in your GitHub Settings.',
  },
  {
    question: 'Can I unlock these achievements manually without the bot?',
    answer: 'Absolutely! Every badge page on GitGlow includes the exact CLI terminal recipes (git and gh commands) so you can run the steps manually on your own machine without connecting OAuth.',
  },
  {
    question: 'Does GitGlow generate fake commits, fake streaks, or bot stars?',
    answer: 'Strictly NO. We reject all deceptive profile padding tools. GitGlow is designed to help students and developers understand real git collaboration standards (RFC trailers, branch management, issue triage) to build authentic developer credibility.',
  },
  {
    question: 'What should I do if a badge does not appear after 5 days?',
    answer: 'Check our troubleshooting checklist: 1) Ensure you did not delete the sandbox repository immediately (GitHub requires it to stay alive for indexing), 2) Check that your GitHub email matches the commit author email, and 3) Verify that private contributions are enabled in your GitHub profile settings if applicable.',
  },
];

const UPCOMING_BADGES = [
  {
    name: 'Heart On Sleeve',
    image: '/images/badges/heart-on-your-sleeve.png',
    webpImage: '/images/badges/heart-on-your-sleeve.webp',
    category: 'Community Reaction',
    difficulty: 'Easy',
    status: 'In Development',
    description: 'React with a heart emoji to an issue, PR, or commit comment.',
  },
  {
    name: 'Public Sponsor',
    image: '/images/badges/public-sponsor.png',
    webpImage: '/images/badges/public-sponsor.webp',
    category: 'Open Source',
    difficulty: 'Special',
    status: 'In Development',
    description: 'Sponsor an open-source contributor or organization through GitHub Sponsors.',
  },
  {
    name: 'Open Sourcerer',
    image: '/images/badges/open-sourcerer.png',
    webpImage: '/images/badges/open-sourcerer.webp',
    category: 'Ecosystem',
    difficulty: 'Hard',
    status: 'Planned',
    description: 'Contribute accepted pull requests to top-tier open source public projects.',
  },
];

const WAITLIST_STORAGE_KEY = 'gitglow-roadmap-waitlist-v1';

export const GitGlowRoadmapFAQ: React.FC = () => {
  const connectedUser = useGitGlowStore((s) => s.connectedUser);
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [notifiedBadges, setNotifiedBadges] = useState<Record<string, boolean>>({});
  const [savedEmail, setSavedEmail] = useState<string>('');
  const [activeNotifyBadge, setActiveNotifyBadge] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState<string>('');
  const [submittingBadge, setSubmittingBadge] = useState<string | null>(null);
  const [notifyError, setNotifyError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(WAITLIST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.badges && typeof parsed.badges === 'object') {
          setNotifiedBadges(parsed.badges);
        }
        if (typeof parsed?.email === 'string') {
          setSavedEmail(parsed.email);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const handleOpenNotify = (name: string) => {
    if (notifiedBadges[name]) return;
    setNotifyError(null);
    setActiveNotifyBadge(name);
    setEmailInput(savedEmail || '');
  };

  const handleSubmitNotify = async (e: React.FormEvent, badgeName: string) => {
    e.preventDefault();
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setNotifyError('Enter a valid email address.');
      return;
    }

    setSubmittingBadge(badgeName);
    setNotifyError(null);
    try {
      const res = await fetch('/api/gitglow/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          badgeName,
          email: cleanEmail,
          githubUsername: connectedUser?.githubUsername || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not save notification request.');
      }

      const nextBadges = { ...notifiedBadges, [badgeName]: true };
      setNotifiedBadges(nextBadges);
      setSavedEmail(cleanEmail);
      setActiveNotifyBadge(null);
      try {
        localStorage.setItem(
          WAITLIST_STORAGE_KEY,
          JSON.stringify({ email: cleanEmail, badges: nextBadges })
        );
      } catch {
        // ignore storage errors
      }
    } catch (err: any) {
      setNotifyError(err?.message || 'Could not save notification request.');
    } finally {
      setSubmittingBadge(null);
    }
  };

  return (
    <section
      id="roadmap"
      className="relative overflow-hidden scroll-mt-20 sm:scroll-mt-24 py-16 md:py-24 bg-background text-foreground"
    >
      {/* Ambient Light Orbs matching Cabinet & How It Works */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 left-[4%] w-[520px] h-[360px] rounded-full opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 45% 45%, oklch(0.895 0.165 122 / 0.12) 0%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-16 right-[6%] w-[480px] h-[340px] rounded-full opacity-55 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 55% 55%, oklch(0.62 0.16 250 / 0.11) 0%, transparent 72%)',
        }}
      />

      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col gap-16">
        {/* Part 1: Coming Soon Roadmap */}
        <div>
          <div className="text-center max-w-xl mx-auto mb-12 flex flex-col items-center gap-3.5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/25 text-[10px] font-bold uppercase tracking-[0.2em]">
              <Sparkles className="size-3" />
              <span>Expansion Roadmap</span>
            </span>
            <h3 className="text-3xl sm:text-4xl font-extrabold font-heading text-foreground tracking-tight">
              Upcoming{' '}
              <span className="font-editorial-serif italic font-normal text-primary">
                Verified Tracks
              </span>
            </h3>
            <p className="text-sm sm:text-base text-muted-foreground font-normal leading-relaxed">
              We only build automation for truly achievable GitHub badges. No archived trophies or artificial star trades.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {UPCOMING_BADGES.map((item) => (
              <Card
                key={item.name}
                className="group relative overflow-hidden p-7 rounded-3xl flex flex-col justify-between gap-6 transition-[transform,border-color,box-shadow,background] duration-300 bg-transparent gitglow-glass-card gitglow-glass-card-claimable hover:-translate-y-1.5"
              >
                <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/20 group-hover:via-primary/80 to-transparent transition-all duration-300" />
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="size-14 rounded-full gitglow-medal-stage flex items-center justify-center">
                      <picture>
                        <source type="image/webp" srcSet={item.webpImage} />
                        <img
                          src={item.image}
                          alt={`GitHub ${item.name} Achievement Badge`}
                          width={44}
                          height={44}
                          loading="lazy"
                          decoding="async"
                          className="size-11 object-contain drop-shadow-md transition-transform duration-300 group-hover:scale-110"
                        />
                      </picture>
                    </div>
                    <Badge
                      variant="info"
                      className="rounded-full px-3 py-1 text-[11px] font-semibold"
                    >
                      {item.status}
                    </Badge>
                  </div>
                  <h4 className="font-extrabold text-xl text-foreground font-heading">
                    {item.name}
                  </h4>
                  <div className="text-xs font-medium text-muted-foreground mt-1">
                    {item.category} · {item.difficulty}
                  </div>
                  <p className="text-sm text-muted-foreground font-normal mt-4 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                {activeNotifyBadge === item.name ? (
                  <form
                    onSubmit={(e) => handleSubmitNotify(e, item.name)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setActiveNotifyBadge(null);
                        setNotifyError(null);
                      }
                    }}
                    className="space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="email"
                        required
                        autoFocus
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="you@example.com"
                        aria-label={`Email for ${item.name} notification`}
                        className="flex-1 min-w-0 h-11 px-3.5 rounded-full bg-white/[0.06] border border-white/15 text-base sm:text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setActiveNotifyBadge(null);
                          setNotifyError(null);
                        }}
                        aria-label="Cancel notification signup"
                        className="size-11 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-muted-foreground flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                    {notifyError && (
                      <p className="text-xs text-rose-400 px-1">{notifyError}</p>
                    )}
                    <button
                      type="submit"
                      disabled={submittingBadge === item.name}
                      className="w-full h-11 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-[11px] font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Bell className="size-3.5" />
                      <span>{submittingBadge === item.name ? 'Saving…' : 'Confirm Notification'}</span>
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenNotify(item.name)}
                    className={`w-full h-11 rounded-full text-[11px] font-bold uppercase tracking-widest transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      notifiedBadges[item.name]
                        ? 'bg-[var(--success-surface)] text-[var(--success)] border-[var(--success-border)]'
                        : 'bg-white/[0.06] border-white/12 text-foreground group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary'
                    }`}
                  >
                    {notifiedBadges[item.name] ? (
                      <Check className="size-3.5" />
                    ) : (
                      <Bell className="size-3.5" />
                    )}
                    <span>{notifiedBadges[item.name] ? 'Notification Enabled' : 'Notify Me When Ready'}</span>
                  </button>
                )}
              </Card>
            ))}
          </div>
        </div>

        {/* Part 2: Unified Single-Container FAQ Accordion */}
        <div id="faq" className="max-w-3xl mx-auto w-full">
          <div className="text-center mb-10 flex flex-col items-center gap-3.5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/25 text-[10px] font-bold uppercase tracking-[0.2em]">
              <HelpCircle className="size-3" />
              <span>Honest Answers</span>
            </span>
            <h3 className="text-3xl sm:text-4xl font-extrabold font-heading text-foreground tracking-tight">
              Frequently Asked{' '}
              <span className="font-editorial-serif italic font-normal text-primary">
                Questions
              </span>
            </h3>
            <p className="text-sm sm:text-base text-muted-foreground font-normal leading-relaxed">
              Zero marketing fluff. Direct, transparent answers to every technical and security doubt.
            </p>
          </div>

          <Card className="py-0 gap-0 rounded-3xl bg-transparent gitglow-glass-panel divide-y divide-white/10 overflow-hidden">
            {FAQS.map((faq, index) => {
              const isOpen = openIndex === index;
              return (
                <div key={index}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleFAQ(index)}
                    className="w-full px-5 py-4 min-h-[56px] text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-accent/35 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <span className="font-semibold text-sm sm:text-base text-foreground font-heading">
                      {faq.question}
                    </span>
                    <span className="p-1.5 rounded-md bg-secondary text-muted-foreground shrink-0">
                      {isOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </Card>
        </div>
      </div>
    </section>
  );
};
