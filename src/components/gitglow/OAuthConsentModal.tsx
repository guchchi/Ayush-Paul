import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Github, ShieldCheck, X } from 'lucide-react';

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
  const [isConnecting, setIsConnecting] = useState(false);

  const isGitGlowHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'gitglow.in' ||
      window.location.hostname === 'www.gitglow.in');
  const howItWorksPath = isGitGlowHost ? '/learn' : '/blueprints/gitglow/learn';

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
        className="w-full max-w-md rounded-2xl bg-[#131923] border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.75)] p-6 text-[#eef2f7]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#cbee4a]/15 border border-[#cbee4a]/30 flex items-center justify-center text-[#cbee4a]">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 id="oauth-consent-title" className="text-base font-bold text-[#eef2f7]">
                Before You Connect GitHub
              </h2>
              <p className="text-xs text-[#95a0b3]">
                Why GitHub asks for repository permission
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isConnecting}
            className="p-1.5 rounded-lg text-[#95a0b3] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs leading-relaxed text-[#cbd5e1] space-y-2">
          <p>
            GitHub only lets OAuth apps request broad <strong className="text-white">repo</strong> access — there&apos;s no way to ask for just one repo.
          </p>
          <p>
            GitGlow only ever creates and touches <strong className="text-[#cbee4a]">ONE new repo (gitglow-sandbox)</strong> in your account. We never read, modify, or access any of your other repositories.
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs">
          <Link
            to={howItWorksPath}
            onClick={onClose}
            className="text-[#cbee4a] hover:underline font-medium inline-flex items-center gap-1"
          >
            <span>See exact API actions we run</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
          <span className="text-[#95a0b3]">Revoke anytime</span>
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isConnecting}
            className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/12 text-xs font-semibold text-[#eef2f7] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isConnecting}
            className="flex-1 px-4 py-2.5 rounded-xl bg-[#cbee4a] hover:bg-[#d8f566] disabled:opacity-60 text-[#0d131a] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Github className="w-4 h-4" />
            <span>{isConnecting ? 'Connecting...' : 'Continue to GitHub'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
