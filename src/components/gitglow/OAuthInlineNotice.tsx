import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';

interface OAuthInlineNoticeProps {
  className?: string;
  onLinkClick?: () => void;
}

export function getGitGlowLegalPaths() {
  const isGitGlowHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'gitglow.in' ||
      window.location.hostname === 'www.gitglow.in');

  return {
    isGitGlowHost,
    privacyPath: isGitGlowHost ? '/privacy' : '/blueprints/gitglow/privacy',
    learnPath: isGitGlowHost ? '/learn' : '/blueprints/gitglow/learn',
  };
}

export const OAuthInlineNotice: React.FC<OAuthInlineNoticeProps> = ({
  className,
  onLinkClick,
}) => {
  const { privacyPath, learnPath } = getGitGlowLegalPaths();

  return (
    <div
      role="note"
      className={cn(
        'text-sm leading-relaxed text-[var(--text-muted,#95a0b3)] font-normal',
        className
      )}
    >
      By connecting, you agree to our{' '}
      <Link
        to={privacyPath}
        onClick={onLinkClick}
        className="text-[var(--primary,#d1f34d)] hover:underline underline-offset-2"
      >
        Privacy Policy
      </Link>
      . GitGlow only touches one sandbox repo in your account.{' '}
      <Link
        to={learnPath}
        onClick={onLinkClick}
        className="text-[var(--primary,#d1f34d)] hover:underline underline-offset-2 whitespace-nowrap"
      >
        Learn more
      </Link>
    </div>
  );
};
