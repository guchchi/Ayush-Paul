import React, { useState, useEffect } from 'react';
import {
  Star,
  CheckCircle2,
  ExternalLink,
  Sparkles,
  Copy,
  Check,
  TrendingUp,
  Tag,
  Share2,
  BookOpen,
  Award,
  RefreshCw,
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { BadgeRewardModal } from '../../../components/gitglow/BadgeRewardModal';
import { BadgeDopaminePipeline } from '../../../components/gitglow/BadgeExecutionUI';

interface StarstruckInteractiveSimulationProps {
  onCompleted?: () => void;
  onOpenLearnModal?: () => void;
}

interface UserRepo {
  name: string;
  full_name: string;
  stargazers_count: number;
  description: string | null;
  html_url: string;
  language: string | null;
}

export const StarstruckInteractiveSimulation: React.FC<StarstruckInteractiveSimulationProps> = ({
  onCompleted,
  onOpenLearnModal,
}) => {
  const { targetUsername, isBadgeOwned, runScan } = useGitGlowStore();
  const isAlreadyEarned = isBadgeOwned('starstruck');

  const [repos, setRepos] = useState<UserRepo[]>([]);
  const [selectedRepo, setSelectedRepo] = useState<UserRepo | null>(null);
  const [isLoadingRepos, setIsLoadingRepos] = useState<boolean>(false);
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);
  const [showRewardModal, setShowRewardModal] = useState<boolean>(false);

  // Fetch real public repositories for target username
  const fetchUserRepos = async () => {
    setIsLoadingRepos(true);
    try {
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(targetUsername)}/repos?per_page=50&sort=updated`);
      if (res.ok) {
        const data: UserRepo[] = await res.json();
        const sorted = data.sort((a, b) => b.stargazers_count - a.stargazers_count);
        setRepos(sorted);
        if (sorted.length > 0) {
          setSelectedRepo(sorted[0]);
        }
      }
    } catch (e) {
      console.warn('Failed to load repositories:', e);
    } finally {
      setIsLoadingRepos(false);
    }
  };

  useEffect(() => {
    fetchUserRepos();
  }, [targetUsername]);

  const currentStars = selectedRepo ? selectedRepo.stargazers_count : 0;
  const starsNeeded = Math.max(0, 16 - currentStars);
  const progressPercent = Math.min(100, Math.round((currentStars / 16) * 100));

  const repoName = selectedRepo?.name || 'my-project';
  const repoOwner = targetUsername || 'developer';

  const generatedReadme = `# ${repoName} 🚀

[![GitHub stars](https://img.shields.io/github/stars/${repoOwner}/${repoName}?style=social)](https://github.com/${repoOwner}/${repoName})
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/${repoOwner}/${repoName}/pulls)

> ${selectedRepo?.description || 'A modern, high-performance open-source project built for developers.'}

---

## ✨ Features
- ⚡ **Lightweight & Fast:** Zero bloat, optimal developer experience.
- 🛠️ **Production-Ready:** Built with clean architecture and type safety.
- 🤝 **Community-Driven:** Open for contributions, feedback, and issues.

## 🚀 Quick Start

\`\`\`bash
# Clone the repository
git clone https://github.com/${repoOwner}/${repoName}.git

# Navigate into project directory
cd ${repoName}

# Install dependencies
npm install

# Start development
npm run dev
\`\`\`

## 🌟 Support
If you find this project useful, please consider giving it a **Star ⭐** on GitHub!
`;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSnippet(id);
    setTimeout(() => setCopiedSnippet(null), 2000);
  };

  const recommendedTopics = [
    'developer-tools',
    'open-source',
    'javascript',
    'typescript',
    'react',
    'vite',
    'productivity',
    'automation',
  ];

  const isComplete = isAlreadyEarned || currentStars >= 16;

  return (
    <div className="space-y-4 text-left">
      {/* ── 1. CONNECTED DOPAMINE PIPELINE ── */}
      <BadgeDopaminePipeline
        badgeName="Starstruck"
        isComplete={isComplete}
        primaryCta={{
          label: 'Re-scan GitHub Profile',
          onClick: () => runScan(targetUsername),
        }}
        steps={[
          {
            id: 'pick-repo',
            title: 'Select Target Repo',
            description: 'Pick your highest-potential public repository below (stars are per-repo).',
            status: selectedRepo ? 'done' : 'next',
            rewardLabel: selectedRepo ? selectedRepo.name : 'Selected',
          },
          {
            id: 'reach-16',
            title: 'Reach 16 Stars',
            description: 'Upgrade README + topics below to attract 16 unique GitHub stargazers.',
            status: currentStars >= 16 ? 'done' : selectedRepo ? 'active' : 'idle',
            activeLabel: `${currentStars}/16 Stars`,
            rewardLabel: '16+ Stars',
          },
          {
            id: 'verify-stars',
            title: 'Verify Achievement',
            description: 'Re-scan your GitHub profile once your repo crosses 16 stars.',
            status: isComplete ? 'done' : 'idle',
            rewardLabel: 'Badge Earned',
          },
        ]}
      />

      {/* ── 2. GROUND TRUTH RULE ── */}
      <div className="p-4 rounded-2xl bg-amber-500/[0.07] border border-amber-500/25 text-xs space-y-1">
        <div className="flex items-center gap-2 font-bold text-amber-300">
          <Star size={14} className="text-amber-400 fill-amber-400" />
          <span>Ground Truth Rule: 16 Stars on a Single Repo</span>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          Stars are <strong>not cumulative across multiple repos</strong> — GitHub checks for{' '}
          <strong className="text-foreground">16 stars on one public repository</strong> from 16 different accounts.
        </p>
      </div>

      {/* ── 3. REAL PUBLIC REPOSITORY STAR AUDITOR ── */}
      <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <TrendingUp size={16} className="text-amber-400 shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-foreground">
                Public Repositories Star Audit · @{targetUsername}
              </h4>
              <p className="text-[11px] text-muted-foreground">
                Select your top repository to track star progress and generate README assets.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`https://github.com/${targetUsername}?tab=repositories`}
              target="_blank"
              rel="noreferrer"
              className="h-8 px-3 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] font-semibold text-foreground inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Repos</span>
              <ExternalLink size={10} />
            </a>
            <button
              onClick={fetchUserRepos}
              disabled={isLoadingRepos}
              className="h-8 px-3 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 text-[11px] font-semibold text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw size={11} className={cn(isLoadingRepos && 'animate-spin')} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {repos.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {repos.slice(0, 6).map((repo) => {
              const isSelected = selectedRepo?.name === repo.name;
              return (
                <div
                  key={repo.name}
                  onClick={() => setSelectedRepo(repo)}
                  className={cn(
                    'p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between space-y-2',
                    isSelected
                      ? 'bg-amber-500/[0.08] border-amber-400/50'
                      : 'bg-white/[0.03] border-white/10 hover:border-amber-400/40'
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-foreground truncate">
                        {repo.name}
                      </span>
                      <div className="flex items-center gap-1 text-xs font-bold text-amber-300 shrink-0">
                        <Star size={12} className="fill-amber-400 text-amber-400" />
                        <span>{repo.stargazers_count}</span>
                      </div>
                    </div>
                    <p className="text-[10px] text-muted-foreground line-clamp-2">
                      {repo.description || 'No description provided.'}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px]">
                    <span className="font-mono text-muted-foreground">{repo.language || 'Code'}</span>
                    <span className="font-bold text-amber-300">
                      {repo.stargazers_count >= 16 ? 'Qualified!' : `${16 - repo.stargazers_count} needed`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-muted-foreground bg-white/[0.03] rounded-xl border border-dashed border-white/10">
            {isLoadingRepos ? 'Scanning public repositories...' : 'No public repositories found for this username.'}
          </div>
        )}

        {/* Selected Repo Progress Meter */}
        {selectedRepo && (
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-foreground">
                Target: {selectedRepo.name} ({currentStars}/16 Stars)
              </span>
              <span className="font-mono font-bold text-amber-300">
                {currentStars >= 16 ? '16-Star Milestone Reached!' : `${starsNeeded} more stars needed`}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-500 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* ── 4. STAR-CONVERTING README BUILDER ── */}
      <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Sparkles size={15} className="text-primary" />
            <h4 className="text-xs font-bold text-foreground">
              High-Converting README Generator for {repoName}
            </h4>
          </div>

          <button
            onClick={() => handleCopy(generatedReadme, 'readme')}
            className="h-8 px-3.5 rounded-full bg-primary/15 hover:bg-primary/25 border border-primary/30 text-primary text-xs font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copiedSnippet === 'readme' ? (
              <>
                <Check size={12} />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy size={12} />
                <span>Copy README.md</span>
              </>
            )}
          </button>
        </div>

        <div className="p-4 rounded-xl bg-black/55 border border-white/10 text-foreground space-y-2">
          <div className="text-[10px] font-mono text-muted-foreground uppercase border-b border-white/10 pb-2">
            README.md Preview (Includes Live Star Counter Badge)
          </div>
          <pre className="text-[11px] font-mono text-slate-300 whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto">
            {generatedReadme}
          </pre>
        </div>
      </div>

      {/* ── 5. RECOMMENDED REPO TOPICS (SEO BOOST) ── */}
      <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
        <div className="flex items-center gap-2">
          <Tag size={15} className="text-sky-400" />
          <h4 className="text-xs font-bold text-foreground">
            High-Search Topics (Repository &gt; About &gt; Topics)
          </h4>
        </div>
        <div className="flex flex-wrap gap-2">
          {recommendedTopics.map((topic) => (
            <button
              key={topic}
              onClick={() => handleCopy(topic, topic)}
              className="px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/25 text-xs font-mono text-sky-300 hover:bg-sky-500/20 transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>#{topic}</span>
              {copiedSnippet === topic ? <Check size={10} /> : <Copy size={10} />}
            </button>
          ))}
        </div>
      </div>

      <BadgeRewardModal
        isOpen={showRewardModal}
        onClose={() => setShowRewardModal(false)}
        badgeName="Starstruck"
        badgeIcon="/images/badges/starstruck.png"
        username={targetUsername}
        durationSeconds={120}
        issueNumber={16}
        itemType="pr"
        repoFullName={`${targetUsername}/${selectedRepo?.name || 'repository'}`}
        stat1Label="Stargazers"
        stat1Value="16 Stars"
        stat1Sub="Single Public Repo"
        stat2Label="Award Tier"
        stat2Value="Base Tier"
        stat2Sub="Automatic GitHub Grant"
        onContinueToNext={() => {
          setShowRewardModal(false);
          if (onCompleted) onCompleted();
        }}
      />
    </div>
  );
};
