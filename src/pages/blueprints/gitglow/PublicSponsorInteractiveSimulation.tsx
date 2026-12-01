import React, { useState } from 'react';
import {
  Heart,
  CheckCircle2,
  ExternalLink,
  Sparkles,
  ShieldCheck,
  CreditCard,
  DollarSign,
  BookOpen,
  Award,
  ArrowRight,
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { BadgeRewardModal } from '../../../components/gitglow/BadgeRewardModal';
import { BadgeDopaminePipeline } from '../../../components/gitglow/BadgeExecutionUI';

interface PublicSponsorInteractiveSimulationProps {
  onCompleted?: () => void;
  onOpenLearnModal?: () => void;
}

export const PublicSponsorInteractiveSimulation: React.FC<PublicSponsorInteractiveSimulationProps> = ({
  onCompleted,
  onOpenLearnModal,
}) => {
  const { targetUsername, isBadgeOwned, runScan } = useGitGlowStore();
  const isAlreadyEarned = isBadgeOwned('public-sponsor');
  const [showRewardModal, setShowRewardModal] = useState<boolean>(false);

  const curatedSponsorTargets = [
    {
      name: 'Daniel Stenberg (@bagder)',
      role: 'Founder & Lead Maintainer of curl',
      minTier: '$1 one-time',
      url: 'https://github.com/sponsors/bagder',
      avatar: 'https://avatars.githubusercontent.com/u/177011?v=4',
      description: 'curl powers billions of devices worldwide. Daniel maintains it full-time.',
    },
    {
      name: 'Evan You (@yyx990803)',
      role: 'Creator of Vue.js & Vite',
      minTier: '$2 / month',
      url: 'https://github.com/sponsors/yyx990803',
      avatar: 'https://avatars.githubusercontent.com/u/499550?v=4',
      description: 'Built the modern frontend ecosystem tools that power millions of apps.',
    },
    {
      name: 'Rich Harris (@Rich-Harris)',
      role: 'Creator of Svelte & Rollup',
      minTier: '$1 / month',
      url: 'https://github.com/sponsors/Rich-Harris',
      avatar: 'https://avatars.githubusercontent.com/u/1162160?v=4',
      description: 'Pioneered compiled web reactivity and modern ESM bundling.',
    },
    {
      name: 'Sindre Sorhus (@sindresorhus)',
      role: 'Maintainer of 1,000+ Open Source Packages',
      minTier: '$1 / month',
      url: 'https://github.com/sponsors/sindresorhus',
      avatar: 'https://avatars.githubusercontent.com/u/170270?v=4',
      description: 'His packages are downloaded billions of times every month across npm.',
    },
  ];

  const isComplete = isAlreadyEarned;

  return (
    <div className="space-y-4 text-left">
      {/* ── 1. CONNECTED DOPAMINE PIPELINE ── */}
      <BadgeDopaminePipeline
        badgeName="Public Sponsor"
        isComplete={isComplete}
        primaryCta={{
          label: 'Re-scan GitHub Profile',
          onClick: () => runScan(targetUsername),
        }}
        steps={[
          {
            id: 'pick-creator',
            title: 'Choose a Creator',
            description: 'Pick any open-source developer or tool below with a $1 tier.',
            status: isComplete ? 'done' : 'next',
            rewardLabel: 'Selected',
          },
          {
            id: 'select-tier',
            title: 'Sponsor $1 Publicly',
            description: 'Choose a $1 one-time or monthly tier and set visibility to PUBLIC.',
            status: isComplete ? 'done' : 'idle',
            rewardLabel: '$1 Public',
          },
          {
            id: 'verify-badge',
            title: 'Verify on Profile',
            description: 'Re-scan your GitHub profile to confirm the Public Sponsor badge.',
            status: isComplete ? 'done' : 'idle',
            rewardLabel: 'Badge Earned',
          },
        ]}
      />

      {/* ── 2. GROUND TRUTH RULE ── */}
      <div className="p-4 rounded-2xl bg-pink-500/[0.07] border border-pink-500/25 text-xs space-y-1">
        <div className="flex items-center gap-2 font-bold text-pink-300">
          <Heart size={14} className="text-pink-400 fill-pink-400" />
          <span>Ground Truth Rule: Must Be Public</span>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          Private/anonymous sponsorships do <strong>not</strong> award the badge. Even a{' '}
          <strong className="text-foreground">$1 one-time public sponsorship</strong> qualifies permanently.
        </p>
      </div>

      {/* ── 3. VERIFIED 1-CLICK SPONSOR DIRECTORY ── */}
      <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <CreditCard size={16} className="text-pink-400 shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-foreground">
                Verified Maintainers ($1 Tier Available)
              </h4>
              <p className="text-[11px] text-muted-foreground">
                Opens their official GitHub Sponsors checkout directly.
              </p>
            </div>
          </div>

          <a
            href="https://github.com/sponsors/explore"
            target="_blank"
            rel="noreferrer"
            className="h-8 px-3 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 transition-colors"
          >
            <span>Explore Sponsors</span>
            <ExternalLink size={11} />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {curatedSponsorTargets.map((target) => (
            <div
              key={target.name}
              className="p-4 rounded-xl bg-white/[0.03] border border-white/10 hover:border-pink-400/50 transition-all flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <img
                    src={target.avatar}
                    alt={target.name}
                    className="w-9 h-9 rounded-full border border-white/15"
                  />
                  <div>
                    <div className="text-xs font-bold text-foreground">{target.name}</div>
                    <div className="text-[10px] font-mono text-muted-foreground">{target.role}</div>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">{target.description}</p>
              </div>

              <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold text-pink-300">
                  From {target.minTier}
                </span>

                <a
                  href={target.url}
                  target="_blank"
                  rel="noreferrer"
                  className="h-8 px-3 rounded-full bg-pink-500/15 hover:bg-pink-500 text-pink-200 hover:text-white border border-pink-500/30 text-[11px] font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Heart size={11} className="fill-current" />
                  <span>Sponsor</span>
                  <ExternalLink size={10} />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      <BadgeRewardModal
        isOpen={showRewardModal}
        onClose={() => setShowRewardModal(false)}
        badgeName="Public Sponsor"
        badgeIcon="/images/badges/public-sponsor.png"
        username={targetUsername}
        durationSeconds={30}
        issueNumber={1}
        itemType="pr"
        repoFullName="github/sponsors"
        stat1Label="Sponsorship"
        stat1Value="$1 Minimum"
        stat1Sub="One-Time or Monthly"
        stat2Label="Visibility"
        stat2Value="Public"
        stat2Sub="Verified on Profile"
        onContinueToNext={() => {
          setShowRewardModal(false);
          if (onCompleted) onCompleted();
        }}
      />
    </div>
  );
};
