export const ACHIEVABLE_BADGE_IDS = [
  'quickdraw',
  'pull-shark',
  'yolo',
  'pair-extraordinaire',
  'galaxy-brain',
] as const;

export interface BadgeGuideStep {
  title: string;
  detail: string;
}

export interface BadgeGuideFAQ {
  q: string;
  a: string;
}

export interface BadgeGuideSpec {
  isAchievable: boolean;
  directAnswer: string;
  estimatedTime?: string;
  availabilityLabel?: string;
  steps?: BadgeGuideStep[];
  cliCommand?: string;
  cliCaption?: string;
  explanationParagraphs?: string[];
  faqs: BadgeGuideFAQ[];
}

export function isAchievableBadgeId(badgeId: string): boolean {
  return (ACHIEVABLE_BADGE_IDS as readonly string[]).includes(badgeId);
}

/**
 * Truncates text cleanly at a word boundary to <= maxLength chars (default 155)
 * for concise SEO meta descriptions.
 */
export function buildBadgeMetaDescription(text: string, maxLength = 155): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  const sliced = normalized.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const boundary = lastSpace > 0 ? sliced.slice(0, lastSpace) : sliced;
  return `${boundary.replace(/[,.;:!?-]+$/, '')}…`;
}

function parseIsoDurationMinutes(estimatedTime?: string): string {
  const match = estimatedTime?.match(/(\d+)/);
  return match ? `PT${match[1]}M` : 'PT3M';
}

/**
 * Builds the canonical Schema.org @graph (BreadcrumbList + optional HowTo + FAQPage)
 * for a GitGlow badge guide page so SSR prerendering and client hydration match.
 */
export function buildBadgeGuideSchema(
  badge: { id: string; name: string; howToGet?: string },
  spec?: BadgeGuideSpec
) {
  const canonicalUrl = `https://gitglow.in/badges/${badge.id}`;
  const achievable = isAchievableBadgeId(badge.id);
  const graph: Record<string, any>[] = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://gitglow.in/' },
        { '@type': 'ListItem', position: 2, name: 'Badges', item: 'https://gitglow.in/badges' },
        { '@type': 'ListItem', position: 3, name: badge.name, item: canonicalUrl },
      ],
    },
  ];

  if (achievable && spec?.steps?.length) {
    graph.push({
      '@type': 'HowTo',
      name: `How to get the ${badge.name} GitHub badge`,
      description: spec.directAnswer || badge.howToGet,
      totalTime: parseIsoDurationMinutes(spec.estimatedTime),
      step: spec.steps.map((step, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        name: step.title,
        text: step.detail,
      })),
    });
  }

  if (spec?.faqs?.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: spec.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.a,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export const BADGE_GUIDE_SPECS: Record<string, BadgeGuideSpec> = {
  quickdraw: {
    isAchievable: true,
    estimatedTime: '~2 min',
    directAnswer:
      'GitHub awards the Quickdraw badge when you open an issue or pull request in a repository and close it within five minutes. You can run this in any public repository with the GitHub CLI, or let GitGlow automatically create and close a tracking issue inside your isolated sandbox repository.',
    steps: [
      {
        title: 'Use a public repository',
        detail: 'Create or pick an isolated public repository on your own GitHub account so the closed event is indexed publicly.',
      },
      {
        title: 'Open a tracking issue',
        detail: 'Create a single test issue with a clear title and description using GitHub or the gh CLI.',
      },
      {
        title: 'Close it within 5 minutes',
        detail: 'Close the issue within 300 seconds. Keep the repository live so GitHub’s batch indexer picks up the timing event.',
      },
    ],
    cliCommand: `gh issue create --title "quickdraw-check" --body "Tracking check"
gh issue close 1 --comment "Completed within 5 minutes"`,
    cliCaption: 'Run inside a public repository you own using GitHub CLI (gh).',
    faqs: [
      {
        q: 'How long does it take for Quickdraw to show on my GitHub profile?',
        a: 'Running the issue open and close steps takes about 2 minutes. GitHub’s achievement indexer typically displays the badge within a few hours to 2–3 business days.',
      },
      {
        q: 'Does closing a pull request without merging also count for Quickdraw?',
        a: 'Yes. GitHub counts either an issue or a pull request closed within 5 minutes of creation, though closing a tracking issue is the cleanest method.',
      },
      {
        q: 'Can I delete the sandbox repository right after closing the issue?',
        a: 'Wait until the Quickdraw badge appears on your GitHub profile before deleting or archiving the repository, otherwise GitHub may not index the closed event.',
      },
      {
        q: 'Does Quickdraw have Bronze, Silver, or Gold tiers?',
        a: 'No. Quickdraw is a single-tier badge with no x2/x3/x4 multipliers, though you can select your preferred emoji skin tone in GitHub settings.',
      },
    ],
  },

  'pull-shark': {
    isAchievable: true,
    estimatedTime: '~3 min',
    directAnswer:
      'GitHub awards the Pull Shark badge once you have at least two pull requests merged into the default branch of public repositories. Larger merge counts unlock Bronze, Silver, and Gold tiers. GitGlow automates two clean branch pull requests inside your isolated sandbox repository, or gives you CLI commands.',
    steps: [
      {
        title: 'Create a feature branch',
        detail: 'Branch off your default branch (main) so GitHub treats your change as an external pull request rather than a direct push.',
      },
      {
        title: 'Commit and open a pull request',
        detail: 'Stage a small documentation or notes commit, push the branch, and open a pull request targeting main.',
      },
      {
        title: 'Merge two pull requests',
        detail: 'Merge the pull request using standard merge, then repeat once more so GitHub records 2 merged PRs.',
      },
    ],
    cliCommand: `git checkout -b docs/pull-shark-1
echo "Pull Shark check" >> NOTES.md
git add NOTES.md && git commit -m "docs: add note"
git push -u origin docs/pull-shark-1
gh pr create --fill && gh pr merge --merge`,
    cliCaption: 'Repeat twice on a public repo default branch to unlock base Pull Shark.',
    faqs: [
      {
        q: 'How many merged pull requests are required for Pull Shark?',
        a: 'You need 2 merged pull requests for the base badge, 16 for Bronze (x2), 128 for Silver (x3), and 1,024 for Gold (x4).',
      },
      {
        q: 'Do draft or closed-without-merge pull requests count?',
        a: 'No. A pull request must transition out of draft state and be merged into the repository’s default branch.',
      },
      {
        q: 'Do pull requests on my own public repository count?',
        a: 'Yes. GitHub counts merged pull requests on your own public repositories as well as open-source community repositories.',
      },
      {
        q: 'How long until Pull Shark appears on my profile?',
        a: 'After the second PR is merged, GitHub’s asynchronous indexer normally updates your Achievements tab within a few hours to 2–3 business days.',
      },
    ],
  },

  yolo: {
    isAchievable: true,
    estimatedTime: '~3 min',
    directAnswer:
      'GitHub awards the YOLO badge when you merge a pull request into a repository’s default branch without any code review approval. Branch protection rules requiring reviews will block it. GitGlow creates an isolated sandbox pull request and executes a direct merge, or provides exact CLI steps.',
    steps: [
      {
        title: 'Ensure branch protection allows direct merges',
        detail: 'Confirm the default branch does not enforce mandatory pull request reviews before merging.',
      },
      {
        title: 'Open a pull request from a branch',
        detail: 'Create a short-lived branch, commit a small patch, and open a pull request targeting main.',
      },
      {
        title: 'Merge without review approval',
        detail: 'Merge the pull request directly without approving reviews so GitHub logs the unreviewed merge event.',
      },
    ],
    cliCommand: `git checkout -b fix/yolo-note
echo "YOLO verification" >> NOTES.md
git add NOTES.md && git commit -m "docs: yolo note"
git push -u origin fix/yolo-note
gh pr create --title "YOLO check" --body "Direct merge check"
gh pr merge --merge`,
    cliCaption: 'Opens a pull request and merges directly without review approval.',
    faqs: [
      {
        q: 'Why didn’t YOLO unlock after I merged my own PR?',
        a: 'If the repository has no collaborator or reviewer context, or if you pushed directly to main without opening a pull request first, GitHub may ignore it. GitGlow’s workflow also sets up collaborator context in your sandbox.',
      },
      {
        q: 'What if branch protection blocks merging without review?',
        a: 'On a personal sandbox repository without strict review rules, standard merge permissions allow unreviewed merges.',
      },
      {
        q: 'Does YOLO have higher tiers like Pull Shark?',
        a: 'No. YOLO is a single-tier achievement unlocked once after your first qualifying unreviewed merge.',
      },
      {
        q: 'Does this affect any of my existing work repositories?',
        a: 'No. GitGlow operates only inside a newly created or user-selected isolated sandbox repository.',
      },
    ],
  },

  'pair-extraordinaire': {
    isAchievable: true,
    estimatedTime: '~4 min',
    directAnswer:
      'GitHub awards Pair Extraordinaire when a merged pull request contains at least one commit with a valid Co-authored-by trailer pointing to another GitHub user. GitGlow reserves an active partner handle, formats the RFC commit trailer with proper merge timing inside your sandbox repo, or shows manual git commands.',
    steps: [
      {
        title: 'Get a partner’s GitHub noreply email',
        detail: 'Use a collaborator’s verified email or numeric noreply address in the format ID+username@users.noreply.github.com.',
      },
      {
        title: 'Commit with a blank line before the trailer',
        detail: 'Leave an empty line between the commit subject line and the Co-authored-by: Name <email> line so GitHub parses dual authorship.',
      },
      {
        title: 'Open a PR and merge with standard merge',
        detail: 'Create a pull request from the branch and perform a standard merge commit (not rebase) so trailer metadata stays intact.',
      },
    ],
    cliCommand: `git checkout -b feat/pair-note
echo "Pair Extraordinaire" >> NOTES.md
git add NOTES.md
git commit -m "docs: pair update" -m "Co-authored-by: partner <ID+partner@users.noreply.github.com>"
git push -u origin feat/pair-note
gh pr create --fill && gh pr merge --merge`,
    cliCaption: 'Replace ID+partner with a real collaborator’s GitHub noreply address.',
    faqs: [
      {
        q: 'Why must there be a blank line before Co-authored-by?',
        a: 'Git’s RFC commit trailer parser only recognizes Co-authored-by when separated from the commit summary by a blank line.',
      },
      {
        q: 'Can I list my own email as the co-author?',
        a: 'No. GitHub requires two distinct GitHub accounts on the commit, and rejects self-co-authoring.',
      },
      {
        q: 'What if the GitGlow bot pool is busy when I try to claim?',
        a: 'GitGlow provides an immediate Friend / 2nd-Account fallback option directly in the Engine so you can generate the exact Co-authored-by PR with any collaborator handle.',
      },
      {
        q: 'How many co-authored PRs are needed for higher tiers?',
        a: 'Base unlocks at 1 merged co-authored PR, Bronze (x2) at 10, Silver (x3) at 24, and Gold (x4) at 48.',
      },
    ],
  },

  'galaxy-brain': {
    isAchievable: true,
    estimatedTime: '~4 min',
    directAnswer:
      'GitHub awards Galaxy Brain when two of your replies in GitHub Discussions (Q&A format) are marked as Accepted Answers. Regular issue comments do not qualify. GitGlow opens real Q&A discussion threads on its community repository so your technical solutions can be verified and marked as accepted answers.',
    steps: [
      {
        title: 'Find or open a Q&A Discussion',
        detail: 'GitHub Discussions must be enabled with a Q&A category that supports marking a comment as the accepted answer.',
      },
      {
        title: 'Submit a clear technical answer',
        detail: 'Post your response directly to the discussion question thread using your authenticated GitHub account.',
      },
      {
        title: 'Get 2 answers marked as Accepted',
        detail: 'Once the discussion author or maintainer marks 2 of your answers as accepted, GitHub queues the Galaxy Brain badge.',
      },
    ],
    cliCommand: `gh api graphql -f query='mutation {
  addDiscussionComment(input: {discussionId: "DISCUSSION_ID", body: "Verified solution..."}) {
    comment { id }
  }
}'`,
    cliCaption: 'Discussion answers must be posted in a Q&A category and marked Accepted.',
    faqs: [
      {
        q: 'Do accepted solutions in GitHub Issues count for Galaxy Brain?',
        a: 'No. Only replies inside GitHub Discussions (with a Q&A category) marked via "Mark as answer" count toward Galaxy Brain.',
      },
      {
        q: 'Can I mark my own answer as accepted on my own question?',
        a: 'No. Another repository maintainer or the discussion question author must mark your reply as the accepted answer.',
      },
      {
        q: 'How many accepted answers unlock Galaxy Brain tiers?',
        a: 'Base Galaxy Brain unlocks at 2 accepted answers, Bronze (x2) at 8, Silver (x3) at 16, and Gold (x4) at 32.',
      },
      {
        q: 'Does Galaxy Brain still show up if the discussion is deleted later?',
        a: 'Avoid deleting or archiving the Q&A thread before GitHub finishes indexing your profile achievements.',
      },
    ],
  },

  starstruck: {
    isAchievable: false,
    availabilityLabel: 'Community Milestone',
    directAnswer:
      'Starstruck is an official GitHub milestone badge earned when a public repository you own reaches 16 stars from other developers. Higher tiers unlock at 128, 512, and 4,096 stars. This badge requires real community stars and cannot be claimed or automated through GitGlow.',
    explanationParagraphs: [
      'GitHub evaluates the Starstruck badge per repository rather than summing stars across all of your projects. One single public repository owned directly by your personal user account needs to cross 16 stars.',
      'Forked repositories and repositories owned by GitHub Organizations generally do not award Starstruck to your personal profile. GitHub’s anti-spam filters also discount synthetic or rapid star-exchange rings, so the reliable path is publishing a genuinely useful open-source utility, starter template, or developer guide.',
    ],
    faqs: [
      {
        q: 'Can GitGlow send stars to my repository to unlock Starstruck?',
        a: 'No. GitGlow strictly avoids fake stars or engagement rings, which violate GitHub’s Acceptable Use Policies.',
      },
      {
        q: 'Are stars combined across multiple repositories?',
        a: 'No. At least one single public repository owned by your account must reach 16 stars on its own.',
      },
      {
        q: 'Do stars on an organization repository count for my profile?',
        a: 'Usually no — the repository needs to live under your personal GitHub username.',
      },
      {
        q: 'What are the higher tier thresholds for Starstruck?',
        a: 'Base unlocks at 16 stars, Bronze (x2) at 128 stars, Silver (x3) at 512 stars, and Gold (x4) at 4,096 stars.',
      },
    ],
  },

  'public-sponsor': {
    isAchievable: false,
    availabilityLabel: 'GitHub Sponsors',
    directAnswer:
      'Public Sponsor is a community badge awarded when you publicly sponsor an open-source developer or organization through GitHub Sponsors. Only sponsorships configured with public visibility appear on your profile. Because it requires a real payment method and sponsorship on GitHub, it cannot be automated through GitGlow.',
    explanationParagraphs: [
      'GitHub awards Public Sponsor as soon as you complete a one-time or recurring sponsorship (starting at $1) to an active maintainer on GitHub Sponsors with visibility set to "Everyone" (Public).',
      'Private sponsorships still fund the maintainer financially, but GitHub hides the Public Sponsor badge from your Achievements tab. Even after a one-time sponsorship period ends, GitHub typically lists the past sponsorship on your profile unless you explicitly choose to hide it.',
    ],
    faqs: [
      {
        q: 'Can GitGlow unlock Public Sponsor for free without a sponsorship?',
        a: 'No. GitHub requires a real GitHub Sponsors transaction tied to your billing account, so it cannot be triggered via API.',
      },
      {
        q: 'Does a $1 one-time sponsorship qualify for Public Sponsor?',
        a: 'Yes, provided the maintainer offers a $1 tier and you keep the sponsorship visibility set to Public during checkout.',
      },
      {
        q: 'Why didn’t my sponsorship show the Public Sponsor badge?',
        a: 'Check your GitHub billing/sponsorship settings to confirm "Show sponsorship publicly on profile" is enabled rather than Private.',
      },
      {
        q: 'Does the badge disappear if I cancel a monthly sponsorship later?',
        a: 'GitHub generally keeps Public Sponsor on your profile under past sponsorships unless you manually hide achievements.',
      },
    ],
  },

  'heart-on-your-sleeve': {
    isAchievable: false,
    availabilityLabel: 'Limited Beta',
    directAnswer:
      'Heart On Your Sleeve is a limited rollout GitHub badge awarded to accounts participating in specific GitHub community reactions experiments involving the heart emoji on issues, pull requests, or comments. Because rollout availability is controlled internally by GitHub, this badge cannot be claimed through GitGlow.',
    explanationParagraphs: [
      'GitHub introduced Heart On Your Sleeve as an experimental achievement tied to reacting with the heart emoji on public GitHub activity. However, GitHub Engineering kept the badge in limited testing and never enabled it universally across all user accounts.',
      'Adding heart reactions manually does not guarantee the badge will appear unless GitHub promotes the achievement to general availability for your account cohort.',
    ],
    faqs: [
      {
        q: 'Why can’t I unlock Heart On Your Sleeve right now?',
        a: 'GitHub kept this badge in a limited beta test rollout and has not made it broadly claimable for every account.',
      },
      {
        q: 'Can GitGlow react with heart emojis on my behalf to trigger it?',
        a: 'No. Because GitHub controls feature-flag eligibility server-side, automated reactions will not award it.',
      },
      {
        q: 'Is Heart On Your Sleeve permanently retired?',
        a: 'GitHub classifies it as an unreleased/testing achievement. If GitHub ever enables it globally, we will document the update.',
      },
      {
        q: 'Which GitHub badges actually work reliably right now?',
        a: 'Quickdraw, Pull Shark, YOLO, Pair Extraordinaire, and Galaxy Brain are actively obtainable today.',
      },
    ],
  },

  'open-sourcerer': {
    isAchievable: false,
    availabilityLabel: 'Limited Beta',
    directAnswer:
      'Open Sourcerer is a limited beta GitHub badge documented for developers whose pull requests are merged across multiple independent public open-source repositories. Because GitHub controls beta eligibility and it depends on third-party repository maintainer merges, this badge cannot be claimed or automated through GitGlow.',
    explanationParagraphs: [
      'Open Sourcerer was designed by GitHub to recognize sustained open-source contributions merged across distinct public repositories owned by other maintainers and organizations.',
      'Like Heart On Your Sleeve, GitHub never promoted Open Sourcerer to full global rollout for all profiles, so new accounts generally do not receive it even after merging multiple external pull requests.',
    ],
    faqs: [
      {
        q: 'What is the difference between Pull Shark and Open Sourcerer?',
        a: 'Pull Shark is live for all accounts after 2+ merged PRs (including your own repos), whereas Open Sourcerer remains in limited GitHub testing.',
      },
      {
        q: 'Can GitGlow unlock Open Sourcerer through a sandbox repo?',
        a: 'No. It requires merged contributions across external open-source repos and remains gated by GitHub’s internal rollout.',
      },
      {
        q: 'Do external open-source PRs still help my profile?',
        a: 'Yes — every merged PR on any public repository still counts toward Pull Shark and its Bronze/Silver/Gold tiers.',
      },
      {
        q: 'Is there a guaranteed way to get Open Sourcerer in 2026?',
        a: 'No, because GitHub has not promoted Open Sourcerer to general availability across accounts.',
      },
    ],
  },

  'arctic-code-vault': {
    isAchievable: false,
    availabilityLabel: 'Retired · 2020 Archive',
    directAnswer:
      'Arctic Code Vault Contributor is a historic badge awarded to developers who contributed code to public repositories included in GitHub’s February 2, 2020 Arctic World Archive snapshot. That archive event is permanently closed for new contributions, so this badge cannot be earned or claimed through GitGlow.',
    explanationParagraphs: [
      'In July 2020, GitHub stored a snapshot of all active public repositories (as of 02/02/2020) on hardened film inside the Arctic World Archive in Svalbard, Norway. Every developer who authored commits in those eligible repositories before the cutoff automatically received the badge.',
      'Because the snapshot date has passed and GitHub has not announced a second Arctic snapshot, any account created after February 2020 cannot earn this achievement.',
    ],
    faqs: [
      {
        q: 'Can you still get the Arctic Code Vault Contributor badge in 2026?',
        a: 'No. The badge was locked to the February 2, 2020 snapshot and is permanently unobtainable for new contributions.',
      },
      {
        q: 'What if I pushed code in 2020 but don’t see the badge?',
        a: 'GitHub required commits to land on a repository with sufficient activity/stars before 02/02/2020 using a verified commit email linked to your account.',
      },
      {
        q: 'Does GitGlow have any workaround for retired badges?',
        a: 'No tool can retroactively enter the 2020 archive. Avoid any site claiming to unlock Arctic Code Vault.',
      },
      {
        q: 'Which active GitHub badges can I earn today instead?',
        a: 'You can earn Quickdraw, Pull Shark, YOLO, Pair Extraordinaire, and Galaxy Brain today via CLI or GitGlow.',
      },
    ],
  },
};
