import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { GitGlowLogo } from './GitGlowLogo';
import { Card } from '../ui/card';
import { useGitGlowStore } from '../../lib/gitglow/gitglow-store';

interface GitGlowFooterProps {
  onScan?: (username: string) => void;
  isScanning?: boolean;
  hideCta?: boolean;
}

export const GitGlowFooter: React.FC<GitGlowFooterProps> = ({
  onScan,
  isScanning: isScanningProp,
  hideCta = false,
}) => {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const { setTargetUsername, runScan, isScanning: storeIsScanning } = useGitGlowStore();
  const isScanning = isScanningProp ?? storeIsScanning;
  const [footerUsername, setFooterUsername] = useState('');
  const isGitGlowHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'gitglow.in' ||
      window.location.hostname === 'www.gitglow.in');
  const base = isGitGlowHost ? '' : '/blueprints/gitglow';
  const homePath = isGitGlowHost ? '/' : '/blueprints/gitglow';

  const handleBottomScan = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = footerUsername
      .trim()
      .replace(/^@/, '')
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .split('/')[0]
      .trim();
    if (!cleaned) {
      inputRef.current?.focus();
      return;
    }
    if (onScan) {
      onScan(cleaned);
      return;
    }
    setTargetUsername(cleaned);
    void runScan(cleaned);
    navigate(`${homePath}#cabinet`);
  };

  return (
    <footer className="relative overflow-hidden bg-background text-foreground pt-16 pb-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[560px] h-[280px] rounded-full opacity-55 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 50% 40%, oklch(0.895 0.165 122 / 0.14) 0%, transparent 72%)',
        }}
      />

      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col gap-14">
        
        {/* Bottom Final CTA */}
        {!hideCta && (
        <Card className="p-8 md:p-12 rounded-3xl bg-transparent gitglow-glass-panel text-center max-w-3xl w-full mx-auto flex flex-col gap-6 relative overflow-hidden">
          <div className="flex flex-col gap-2.5">
            <h3 className="text-2xl sm:text-4xl font-extrabold font-heading text-foreground tracking-tight">
              Ready to Upgrade Your{' '}
              <span className="font-editorial-serif italic font-normal text-primary">
                GitHub Profile?
              </span>
            </h3>
            <p className="text-sm sm:text-base text-muted-foreground font-normal max-w-lg mx-auto leading-relaxed">
              Scan your profile in 3 seconds. Uncover missing achievements and unlock your first badge in minutes.
            </p>
          </div>

          <form onSubmit={handleBottomScan} className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md w-full mx-auto">
            <div className="relative w-full">
              <label htmlFor="footer-github-handle" className="sr-only">
                GitHub username or profile URL
              </label>
              <input
                ref={inputRef}
                id="footer-github-handle"
                type="text"
                value={footerUsername}
                onChange={(e) => setFooterUsername(e.target.value)}
                placeholder="github.com/your-username"
                className="w-full h-12 px-5 bg-white/[0.045] border border-white/12 focus:border-primary/70 rounded-full text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors"
                autoCapitalize="none"
                spellCheck="false"
              />
            </div>
            <button
              type="submit"
              disabled={isScanning}
              className="w-full sm:w-auto h-12 px-7 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs uppercase tracking-widest rounded-full transition-colors duration-150 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-[0_0_20px_rgba(209,243,77,0.22)] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>Scan Free</span>
              <ArrowRight className="size-3.5" />
            </button>
          </form>

          <div className="text-xs text-muted-foreground flex items-center justify-center gap-2">
            <ShieldCheck className="size-3.5 text-[var(--success)]" />
            <span>100% Free · No password needed · Official verified git events</span>
          </div>
        </Card>
        )}

        {/* Navigation Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 pt-4">
          
          {/* Brand Info */}
          <div className="col-span-2 flex flex-col gap-3">
            <Link to={homePath} className="inline-block" title="GitGlow Platform">
              <GitGlowLogo size={32} showWordmark theme="dark" animated />
            </Link>
            <p className="text-xs text-muted-foreground font-normal leading-relaxed max-w-sm">
              The guided platform helping developers and students claim official GitHub achievements step-by-step, with isolated sandbox workflows.
            </p>
          </div>

          {/* Column 1: Badges (SEO Guide Pages) */}
          <div className="flex flex-col gap-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground font-heading">
              Badges
            </h4>
            <ul className="flex flex-col gap-2 text-xs text-muted-foreground">
              <li>
                <Link to={`${base}/badges`} className="hover:text-primary transition-colors font-medium text-foreground/90">
                  All Badges Directory
                </Link>
              </li>
              {[
                { id: 'pull-shark', label: 'Pull Shark' },
                { id: 'quickdraw', label: 'Quickdraw' },
                { id: 'yolo', label: 'YOLO' },
                { id: 'pair-extraordinaire', label: 'Pair Extraordinaire' },
                { id: 'galaxy-brain', label: 'Galaxy Brain' },
              ].map((badge) => (
                <li key={badge.id}>
                  <Link
                    to={`${base}/badges/${badge.id}`}
                    className="inline-flex items-center gap-2 hover:text-primary transition-colors"
                  >
                    <picture>
                      <source type="image/webp" srcSet={`/images/badges/${badge.id}.webp`} />
                      <img
                        src={`/images/badges/${badge.id}.png`}
                        alt={`GitHub ${badge.label} Badge`}
                        width={18}
                        height={18}
                        loading="lazy"
                        decoding="async"
                        className="size-[18px] object-contain shrink-0"
                      />
                    </picture>
                    <span>{badge.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Resources */}
          <div className="flex flex-col gap-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground font-heading">
              Platform
            </h4>
            <ul className="flex flex-col gap-2 text-xs text-muted-foreground">
              <li><Link to={homePath} className="hover:text-primary transition-colors">Home</Link></li>
              <li><Link to={`${base}/how-it-works`} className="hover:text-primary transition-colors">How It Works</Link></li>
              <li><Link to={`${base}/learn`} className="hover:text-primary transition-colors">Docs &amp; CLI</Link></li>
              <li><Link to={`${base}/engine`} className="hover:text-primary transition-colors">1-Click Engine</Link></li>
              <li><Link to={`${base}/learn#permissions`} className="hover:text-primary transition-colors">Permissions &amp; Safety</Link></li>
              <li><a href={`${homePath}#faq`} className="hover:text-primary transition-colors">Common FAQs</a></li>
            </ul>
          </div>

          {/* Column 3: Legal & Author */}
          <div className="flex flex-col gap-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground font-heading">
              Creator &amp; Legal
            </h4>
            <ul className="flex flex-col gap-2 text-xs text-muted-foreground">
              <li>
                <a
                  href="mailto:support@gitglow.in"
                  className="hover:text-primary transition-colors"
                >
                  support@gitglow.in
                </a>
              </li>
              <li><a href="https://github.com/guchchi" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">Creator on GitHub</a></li>
              <li><Link to={`${base}/privacy`} className="hover:text-primary transition-colors">Privacy Policy</Link></li>
              <li><Link to={`${base}/terms`} className="hover:text-primary transition-colors">Terms of Service</Link></li>
            </ul>
          </div>

        </div>

        {/* Bottom Legal Disclaimer */}
        <div className="pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p className="text-xs text-muted-foreground font-normal">© 2026 GitGlow. An independent open-source GitHub achievements scanner and guide.</p>
          <p className="text-xs text-muted-foreground font-normal">
            GitHub and the GitHub logo are registered trademarks of GitHub, Inc. GitGlow is not affiliated with GitHub, Inc.
          </p>
        </div>

      </div>
    </footer>
  );
};
