import React, { useState } from 'react';
import {
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Bell,
  Sparkles,
} from 'lucide-react';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';

interface FAQItem {
  question: string;
  answer: string;
}

const FAQS: FAQItem[] = [
  {
    question: 'Is this allowed by GitHub?',
    answer: 'Yes. GitGlow performs genuine, standard git operations (creating branches, staging RFC commit trailers, and merging pull requests) via official GitHub APIs. GitHub’s automated achievement backend evaluates the resulting public git events and awards the badge autonomously. GitGlow does not use exploit vectors, private endpoints, or bot spam.',
  },
  {
    question: 'Could my GitHub account get flagged or banned?',
    answer: 'No. The operations performed by GitGlow are standard developer workflows that occur millions of times a day on GitHub. GitGlow operates strictly inside an isolated personal sandbox repository. It never touches your production repositories, organizations, or private code.',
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

export const GitGlowRoadmapFAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [notifiedBadges, setNotifiedBadges] = useState<Record<string, boolean>>({});

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const handleNotify = (name: string) => {
    setNotifiedBadges(prev => ({ ...prev, [name]: true }));
  };

  return (
    <section className="py-14 md:py-20 bg-background text-foreground border-t border-border/40">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col gap-16">
        {/* Part 1: Coming Soon Roadmap */}
        <div>
          <div className="text-center max-w-xl mx-auto mb-10 flex flex-col items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--info)] uppercase tracking-wider">
              <Sparkles className="size-3.5" />
              <span>Expansion Roadmap</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold font-heading text-foreground">
              Upcoming Verified Tracks
            </h3>
            <p className="text-sm text-muted-foreground font-normal">
              We only build automation for truly achievable GitHub badges. No archived trophies or artificial star trades.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {UPCOMING_BADGES.map((item) => (
              <Card
                key={item.name}
                className="p-6 flex flex-col justify-between gap-4 hover:border-foreground/20 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <picture>
                      <source type="image/webp" srcSet={item.webpImage} />
                      <img
                        src={item.image}
                        alt={`GitHub ${item.name} Achievement Badge`}
                        width={44}
                        height={44}
                        loading="lazy"
                        decoding="async"
                        className="size-11 object-contain drop-shadow-md"
                      />
                    </picture>
                    <Badge variant="info" className="text-xs font-medium">
                      {item.status}
                    </Badge>
                  </div>
                  <h4 className="font-semibold text-base text-foreground font-heading">{item.name}</h4>
                  <div className="text-xs text-muted-foreground mt-0.5">{item.category} · {item.difficulty}</div>
                  <p className="text-xs text-muted-foreground font-normal mt-3 leading-relaxed">{item.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleNotify(item.name)}
                  className={`w-full h-10 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    notifiedBadges[item.name]
                      ? 'bg-[var(--success-surface)] text-[var(--success)] border-[var(--success-border)]'
                      : 'bg-secondary hover:bg-accent text-foreground border-border'
                  }`}
                >
                  <Bell className="size-3.5" />
                  <span>{notifiedBadges[item.name] ? 'Notification Enabled' : 'Notify Me When Ready'}</span>
                </button>
              </Card>
            ))}
          </div>
        </div>

        {/* Part 2: Unified Single-Container FAQ Accordion */}
        <div id="faq" className="max-w-3xl mx-auto w-full">
          <div className="text-center mb-8 flex flex-col items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <HelpCircle className="size-3.5 text-primary" />
              <span>Honest Answers</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold font-heading text-foreground">
              Frequently Asked Questions
            </h3>
            <p className="text-sm text-muted-foreground font-normal">
              Zero marketing fluff. Direct, transparent answers to every technical and security doubt.
            </p>
          </div>

          <Card className="py-0 gap-0 divide-y divide-border overflow-hidden">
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
