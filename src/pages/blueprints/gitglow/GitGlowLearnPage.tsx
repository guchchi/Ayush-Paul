import React from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Zap,
  Check,
} from 'lucide-react';
import { GITHUB_BADGES } from '../../../data/gitglow/github-badges';
import { BADGE_CURRICULUM } from '../../../data/gitglow/badge-curriculum';
import { BadgeCurriculumView } from './BadgeCurriculumView';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { GitGlowLogo } from '../../../components/gitglow/GitGlowLogo';
import '../../../components/gitglow/gitglow-theme.css';

export const GitGlowLearnPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const badgeId = searchParams.get('badge') || 'quickdraw';

  const { isBadgeOwned } = useGitGlowStore();
  const activeBadge = GITHUB_BADGES.find((b) => b.id === badgeId) || GITHUB_BADGES[0];
  const pedagogy = BADGE_CURRICULUM[activeBadge.id];
  const isOwned = isBadgeOwned(activeBadge.id);

  const handleSelectBadge = (newBadgeId: string) => {
    setSearchParams({ badge: newBadgeId });
  };

  const handleGoToEngine = () => {
    navigate(`/blueprints/gitglow/engine?badge=${activeBadge.id}`);
  };

  return (
    <div className="gitglow-theme relative min-h-screen bg-background text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-hidden">
      {/* Ambient Refraction Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-24 right-[-6%] w-[560px] h-[380px] rounded-full opacity-70 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 60% 40%, oklch(0.895 0.165 122 / 0.12) 0%, transparent 72%)',
        }}
      />

      {/* Floating Glass Capsule Header */}
      <header className="sticky top-0 z-40 pt-3 sm:pt-4 px-4 sm:px-6 lg:px-8 pointer-events-none">
        <div className="pointer-events-auto max-w-4xl mx-auto h-12 sm:h-13 px-2.5 sm:px-4 rounded-full gitglow-glass-panel border flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              to={`/blueprints/gitglow/engine?badge=${activeBadge.id}`}
              className="size-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-white/[0.08] transition-colors shrink-0 group"
              title="Back to Live Engine"
            >
              <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
            </Link>
            <Link to="/blueprints/gitglow" className="inline-flex items-center shrink-0">
              <GitGlowLogo size={22} showWordmark theme="dark" />
            </Link>
            <span className="hidden sm:inline text-white/20 text-sm font-light select-none">/</span>
            <span className="hidden sm:inline text-xs font-semibold text-foreground/85 truncate">
              {activeBadge.name} Simulator
            </span>
            {isOwned && (
              <span className="hidden md:inline-flex px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[9.5px] font-code font-bold uppercase items-center gap-1">
                <Check size={9} strokeWidth={3} />
                Live
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={activeBadge.id}
              onChange={(e) => handleSelectBadge(e.target.value)}
              className="h-8 px-2.5 rounded-full bg-white/[0.05] border border-white/12 text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
            >
              {GITHUB_BADGES.map((b) => (
                <option key={b.id} value={b.id} className="bg-[#0d111a] text-foreground">
                  {b.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleGoToEngine}
              className="h-8 px-3.5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Zap size={12} />
              <span>Live Engine</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Simulator Container */}
      <main className="relative max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {pedagogy ? (
          <BadgeCurriculumView
            pedagogy={pedagogy}
            onGoToExecution={handleGoToEngine}
          />
        ) : (
          <div className="p-14 rounded-3xl gitglow-glass-panel border text-center space-y-4">
            <BookOpen size={32} className="mx-auto text-muted-foreground/60" />
            <h3 className="text-base font-extrabold text-foreground">
              Simulator Coming Soon for {activeBadge.name}
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              You can still explore {activeBadge.name} directly in the Live Engine.
            </p>
            <button
              type="button"
              onClick={handleGoToEngine}
              className="h-9 px-5 rounded-full bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Go to Live Engine</span>
              <ArrowRight size={13} />
            </button>
          </div>
        )}
      </main>
    </div>
  );
};
