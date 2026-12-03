import React, { useEffect, useState } from 'react';
import { ExternalLink, Github, RefreshCw, X } from 'lucide-react';

interface SwitchAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUsername?: string | null;
  onContinueConnect: () => Promise<void> | void;
}

export const SwitchAccountModal: React.FC<SwitchAccountModalProps> = ({
  isOpen,
  onClose,
  currentUsername,
  onContinueConnect,
}) => {
  const [isConnecting, setIsConnecting] = useState(false);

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

  const handleContinue = async () => {
    setIsConnecting(true);
    try {
      await onContinueConnect();
      onClose();
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={() => !isConnecting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="switch-github-title"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#131923] border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.75)] p-6 text-[#eef2f7]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#cbee4a]/15 border border-[#cbee4a]/30 flex items-center justify-center text-[#cbee4a]">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div>
              <h2 id="switch-github-title" className="text-base font-bold text-[#eef2f7]">
                Switch GitHub Account
              </h2>
              {currentUsername && (
                <p className="text-xs text-[#95a0b3]">
                  Currently connected as <span className="text-[#cbee4a] font-semibold">@{currentUsername}</span>
                </p>
              )}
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

        <p className="mt-4 text-xs leading-relaxed text-[#95a0b3]">
          GitHub OAuth automatically signs into whichever account is currently active in your browser on{' '}
          <span className="text-[#eef2f7] font-medium">github.com</span>, so the popup closes immediately if you don&apos;t switch there first.
        </p>

        <div className="mt-4 space-y-2.5">
          <a
            href="https://github.com/logout"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/12 text-xs font-semibold text-[#eef2f7] flex items-center justify-between transition-colors"
          >
            <span>1. Sign out / switch account on github.com</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#95a0b3]" />
          </a>

          <button
            type="button"
            onClick={handleContinue}
            disabled={isConnecting}
            className="w-full px-4 py-2.5 rounded-xl bg-[#cbee4a] hover:bg-[#d8f566] disabled:opacity-60 text-[#0d131a] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Github className="w-4 h-4" />
            <span>{isConnecting ? 'Connecting...' : '2. Connect New GitHub Account'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
