import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ExternalLink, Github, ShieldCheck, X } from 'lucide-react';

interface OAuthConsentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onContinue: () => Promise<void> | void;
}

export const OAuthConsentModal: React.FC<OAuthConsentModalProps> = ({
  isOpen,
  onClose,
  onContinue,
}) => {
  const [agreed, setAgreed] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);

  const isGitGlowHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'gitglow.in' ||
      window.location.hostname === 'www.gitglow.in');
  const howItWorksPath = isGitGlowHost ? '/learn' : '/blueprints/gitglow/learn';
  const termsPath = isGitGlowHost ? '/terms' : '/blueprints/gitglow/terms';
  const privacyPath = isGitGlowHost ? '/privacy' : '/blueprints/gitglow/privacy';

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isConnecting) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isConnecting, onClose]);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    if (!agreed) return;
    setIsConnecting(true);
    try {
      await onContinue();
      onClose();
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={() => !isConnecting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="oauth-consent-title"
    >
      <div
        className="w-full max-w-[390px] rounded-2xl bg-[#11161f] border border-white/12 shadow-[0_24px_60px_rgba(0,0,0,0.8)] p-5 text-[#eef2f7]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#cbee4a]/15 border border-[#cbee4a]/30 flex items-center justify-center text-[#cbee4a]">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h2 id="oauth-consent-title" className="text-sm font-bold text-[#eef2f7] tracking-tight">
              Connect your GitHub
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isConnecting}
            className="p-1 rounded-lg text-[#94a3b8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Crisp Permission Note */}
        <div className="mt-3.5 text-[13px] leading-relaxed text-[#cbd5e1]">
          GitHub only offers broad <span className="text-white font-semibold">repo</span> OAuth access, but GitGlow stays strictly isolated:
        </div>

        <div className="mt-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] space-y-2 text-xs text-[#cbd5e1]">
          <div className="flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-[#cbee4a] shrink-0" />
            <span>
              Touches only one sandbox repo (<span className="text-[#cbee4a] font-medium">gitglow-sandbox</span>)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-[#cbee4a] shrink-0" />
            <span>Never reads or modifies your other repositories</span>
          </div>
          <div className="pt-1 flex items-center justify-between text-[11px] text-[#94a3b8] border-t border-white/[0.06]">
            <Link
              to={howItWorksPath}
              onClick={onClose}
              className="text-[#cbee4a] hover:underline inline-flex items-center gap-1 font-medium"
            >
              <span>See exact API actions</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
            <span>Revoke anytime</span>
          </div>
        </div>

        {/* Terms & Privacy Checkbox */}
        <label className="mt-3.5 flex items-start gap-2.5 cursor-pointer select-none group">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-white/20 bg-white/5 accent-[#cbee4a] cursor-pointer shrink-0"
          />
          <span className="text-[11.5px] leading-snug text-[#94a3b8] group-hover:text-[#cbd5e1] transition-colors">
            I agree to GitGlow&apos;s{' '}
            <Link
              to={termsPath}
              onClick={onClose}
              className="text-[#eef2f7] underline decoration-white/30 hover:text-[#cbee4a]"
            >
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link
              to={privacyPath}
              onClick={onClose}
              className="text-[#eef2f7] underline decoration-white/30 hover:text-[#cbee4a]"
            >
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        {/* Action Buttons */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isConnecting}
            className="px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-[#cbd5e1] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!agreed || isConnecting}
            className="flex-1 px-4 py-2 rounded-xl bg-[#cbee4a] hover:bg-[#d8f566] disabled:opacity-40 disabled:cursor-not-allowed text-[#0d131a] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Github className="w-3.5 h-3.5" />
            <span>{isConnecting ? 'Connecting...' : 'Continue to GitHub'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
