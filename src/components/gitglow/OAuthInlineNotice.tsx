import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';

interface OAuthInlineNoticeProps {
  className?: string;
  onLinkClick?: () => void;
}

export const OAuthInlineNotice: React.FC<OAuthInlineNoticeProps> = ({
  className,
  onLinkClick,
}) => {
  const isGitGlowHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'gitglow.in' ||
      window.location.hostname === 'www.gitglow.in');

  const privacyPath = isGitGlowHost ? '/privacy' : '/blueprints/gitglow/privacy';
  const learnPath = isGitGlowHost ? '/learn' : '/blueprints/gitglow/learn';

  return (
    <div className={cn('text-[11px] leading-relaxed text-muted-foreground', className)}>
      By connecting, you agree to our{' '}
      <Link
        to={privacyPath}
        onClick={onLinkClick}
        className="text-foreground underline underline-offset-2 hover:text-primary"
      >
        Privacy Policy
      </Link>
      . GitGlow only touches one sandbox repo in your account.{' '}
      <Link
        to={learnPath}
        onClick={onLinkClick}
        className="text-primary hover:underline whitespace-nowrap"
      >
        Learn more →
      </Link>
    </div>
  );
};
