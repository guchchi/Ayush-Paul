import React, { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Github } from 'lucide-react';
import { cn } from '../../lib/utils';
import { getGitGlowLegalPaths } from './OAuthInlineNotice';
import './gitglow-theme.css';

interface OAuthConnectPopoverProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  containerRef?: React.RefObject<HTMLElement | null>;
  isConnecting?: boolean;
  placement?: 'bottom' | 'top';
  align?: 'right' | 'center' | 'left';
  onLinkClick?: () => void;
  className?: string;
}

/**
 * Compact SaaS dropdown/popover anchored next to Connect GitHub buttons.
 * Requires ticking the Privacy Policy checkbox before opening GitHub OAuth.
 */
export const OAuthConnectPopover: React.FC<OAuthConnectPopoverProps> = ({
  open,
  onClose,
  onConfirm,
  containerRef,
  isConnecting = false,
  placement = 'bottom',
  align = 'right',
  onLinkClick,
  className,
}) => {
  const [agreed, setAgreed] = useState(false);
  const checkboxId = useId();
  const popoverRef = useRef<HTMLDivElement>(null);
  const { privacyPath, learnPath } = getGitGlowLegalPaths();

  useEffect(() => {
    if (!open) return;
    setAgreed(false);

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (popoverRef.current?.contains(target)) return;
      if (containerRef?.current?.contains(target)) return;
      onClose();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose, containerRef]);

  if (!open) return null;

  const positionClasses = cn(
    'gitglow-theme absolute z-50 w-[300px] sm:w-[324px] max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[#10151E] border border-white/15 shadow-[0_18px_45px_rgba(0,0,0,0.65)] p-3.5 text-left',
    placement === 'bottom' ? 'top-full mt-2.5' : 'bottom-full mb-2.5',
    align === 'right' && 'right-0',
    align === 'left' && 'left-0',
    align === 'center' && 'left-1/2 -translate-x-1/2',
    className
  );

  const handleLinkNavigation = () => {
    onClose();
    onLinkClick?.();
  };

  const handleContinue = async () => {
    if (!agreed || isConnecting) return;
    onClose();
    await onConfirm();
  };

  return (
    <div
      ref={popoverRef}
      role="region"
      aria-label="Privacy policy consent before connecting GitHub"
      className={positionClasses}
    >
      <div className="space-y-3">
        <div className="flex items-start gap-2.5">
          <input
            id={checkboxId}
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="sr-only"
          />
          <label
            htmlFor={checkboxId}
            aria-label="Agree to Privacy Policy"
            className={cn(
              'mt-0.5 size-[18px] rounded-[5px] border flex items-center justify-center shrink-0 cursor-pointer transition-all',
              agreed
                ? 'bg-[#d1f34d] border-[#d1f34d] text-[#0B0E11]'
                : 'bg-white/[0.05] border-white/30 hover:border-white/55 text-transparent'
            )}
          >
            <Check className="size-3 stroke-[3]" />
          </label>
          <div className="text-[13px] leading-snug text-[#eef2f7]">
            <label htmlFor={checkboxId} className="cursor-pointer select-none">
              I agree to the{' '}
            </label>
            <Link
              to={privacyPath}
              onClick={handleLinkNavigation}
              className="text-[#d1f34d] hover:underline underline-offset-2 font-medium"
            >
              Privacy Policy
            </Link>
            .
          </div>
        </div>

        <div className="text-xs leading-relaxed text-[#95a0b3] pl-[28px]">
          GitGlow only touches one sandbox repo in your account.{' '}
          <Link
            to={learnPath}
            onClick={handleLinkNavigation}
            className="text-[#d1f34d] hover:underline underline-offset-2 whitespace-nowrap font-medium"
          >
            Learn more
          </Link>
        </div>

        <button
          type="button"
          disabled={!agreed || isConnecting}
          onClick={handleContinue}
          className="w-full h-10 rounded-xl bg-[#d1f34d] hover:bg-[#c5ea3c] text-[#0B0E11] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-45 disabled:hover:bg-[#d1f34d] disabled:cursor-not-allowed"
        >
          <Github className="size-4 shrink-0" />
          <span>{isConnecting ? 'Opening GitHub…' : 'Continue to GitHub'}</span>
          <ArrowRight className="size-3.5 shrink-0" />
        </button>
      </div>
    </div>
  );
};
