export interface GitGlowFAQItem {
  question: string;
  answer: string;
}

/**
 * Single source of truth for GitGlow homepage FAQs (rendered in GitGlowRoadmapFAQ
 * and emitted verbatim in FAQPage JSON-LD for both SSR and client hydration).
 */
export const GITGLOW_HOME_FAQS: GitGlowFAQItem[] = [
  {
    question: 'Is this allowed by GitHub?',
    answer:
      'GitGlow uses GitHub’s official REST API with your explicit OAuth authorization to run standard git actions (creating a personal sandbox repository, branches, commits, pull requests, issues, or discussions) on your own account. However, GitHub’s Acceptable Use Policies (Section 4: Spam & Inauthentic Activity) prohibit excessive automated bulk activity, meaningless spam at scale, or artificial manipulation. Because GitHub owns the Achievements system and enforces its own rate limits, GitGlow runs one workflow at a time inside your own isolated sandbox repository and also gives you the full manual CLI steps if you prefer zero automation.',
  },
  {
    question: 'Could my GitHub account get flagged or banned?',
    answer:
      'Standard single-account git actions inside your own personal sandbox repository are normal API usage, not exploit behavior — and GitGlow never touches your other repositories, organizations, or other users’ repos. That said, no third-party tool can guarantee zero risk if GitHub’s abuse or rate-limit detectors are triggered by rapid repeated runs. Respect the built-in cooldowns, avoid running bulk scripts across multiple accounts, or use the manual CLI recipes directly in your terminal.',
  },
  {
    question: 'How long until the badge appears on my profile?',
    answer:
      'GitHub’s achievement backend operates on an asynchronous batch indexing queue. While GitGlow completes the git operations in ~2 minutes, GitHub usually updates and renders the trophy on your profile within a few hours to 2–3 business days.',
  },
  {
    question: 'What GitHub OAuth permissions do you ask for?',
    answer:
      'GitHub OAuth does not offer a single-repository permission option, so GitGlow requests the standard repo scope (plus read:user) required to create and manage your sandbox repository. GitGlow’s code only creates and touches that single isolated sandbox repository on your account — it never reads or modifies your other repositories, and you can revoke access anytime in your GitHub Settings.',
  },
  {
    question: 'Can I unlock these achievements manually without the bot?',
    answer:
      'Absolutely! Every badge page on GitGlow includes the exact CLI terminal recipes (git and gh commands) so you can run the steps manually on your own machine without connecting OAuth.',
  },
  {
    question: 'Does GitGlow generate fake commits, fake streaks, or bot stars?',
    answer:
      'Strictly NO. We reject all deceptive profile padding tools. GitGlow is designed to help students and developers understand real git collaboration standards (RFC trailers, branch management, issue triage) to build authentic developer credibility.',
  },
  {
    question: 'What should I do if a badge does not appear after 5 days?',
    answer:
      'Check our troubleshooting checklist: 1) Ensure you did not delete the sandbox repository immediately (GitHub requires it to stay alive for indexing), 2) Check that your GitHub email matches the commit author email, and 3) Verify that private contributions are enabled in your GitHub profile settings if applicable.',
  },
];
