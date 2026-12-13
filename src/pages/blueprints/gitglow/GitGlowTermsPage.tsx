import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, FileText } from 'lucide-react';
import { useSEO } from '../../../hooks/useSEO';
import { isGitGlowHost as checkGitGlowHost } from '../../../lib/domain';
import { GitGlowFooter } from '../../../components/gitglow/GitGlowFooter';
import { GitGlowNavbar } from '../../../components/gitglow/GitGlowNavbar';
import { useGitGlowStore } from '../../../lib/gitglow/gitglow-store';
import { connectGitHubForGitGlow } from '../../../lib/gitglow/gitglow-auth';
import '../../../components/gitglow/gitglow-theme.css';

export const GitGlowTermsPage: React.FC = () => {
  const isGitGlowHost = checkGitGlowHost();
  const homePath = isGitGlowHost ? '/' : '/blueprints/gitglow';

  useSEO({
    title: 'GitGlow Terms of Service',
    description:
      'Terms of service, user responsibilities, GitHub policy disclaimers, and liability terms for GitGlow.',
    url: 'https://gitglow.in/terms',
    image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
  });

  const sections = [
    {
      title: '1. What the Service Is',
      body: 'GitGlow audits public GitHub activity and helps developers and students unlock achievable GitHub profile badges through real git events, either via plain CLI commands or OAuth-authorized sandbox repository workflows.',
    },
    {
      title: '2. User Responsibility',
      body: 'You must connect only your own GitHub account (never another person’s account). You agree not to misuse GitGlow for bulk spam, automated abuse, or circumventing built-in cooldowns and rate limits.',
    },
    {
      title: '3. No Guarantees or "Ban-Risk-Free" Claims',
      body: 'GitHub, Inc. independently operates GitHub Achievements, decides if and when a badge appears on your profile, and enforces its Terms of Service and Acceptable Use Policies. GitGlow provides no guarantee that any badge will be awarded and makes no "zero ban risk" claims.',
    },
    {
      title: '4. Access Termination',
      body: 'We reserve the right to rate-limit, pause, or revoke access to GitGlow’s shared companion bot (@gitglow-agent) or endpoints if misuse, excessive automated requests, or abuse is detected.',
    },
    {
      title: '5. As-Is Service & Liability',
      body: 'GitGlow is provided on an "as-is" and "as-available" basis without warranties of uptime, completeness, or accuracy. GitGlow is an independent project and is not affiliated with, endorsed by, or sponsored by GitHub, Inc.',
    },
  ];

  const { connectedUser, setConnectedUser } = useGitGlowStore();

  return (
    <div className="gitglow-theme min-h-screen bg-background text-foreground selection:bg-primary selection:text-primary-foreground overflow-x-hidden">
      <GitGlowNavbar
        connectedUser={
          connectedUser
            ? { username: connectedUser.githubUsername, avatarUrl: connectedUser.avatarUrl || undefined }
            : null
        }
        onConnectGitHub={async () => {
          try {
            const user = await connectGitHubForGitGlow();
            setConnectedUser(user);
          } catch {}
        }}
      />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-12 pb-16 flex flex-col gap-10">
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-white/10 pb-8">
          <Link
            to={homePath}
            className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back to GitGlow</span>
          </Link>
          <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 text-primary border border-primary/25 text-xs font-code font-semibold">
            <FileText size={12} />
            <span>Last updated: December 2026</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-heading tracking-tight text-foreground">
            Terms of Service —{' '}
            <span className="font-editorial-serif italic font-normal text-primary">GitGlow</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
            By using GitGlow, you agree to these terms and remain responsible for following GitHub&apos;s Terms of Service and Acceptable Use Policies.
          </p>
        </div>

        {/* Terms Cards */}
        <div className="flex flex-col gap-4">
          {sections.map((sec) => (
            <section
              key={sec.title}
              className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col gap-2"
            >
              <h2 className="text-lg font-bold font-heading text-foreground">{sec.title}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>

        {/* Contact & Law */}
        <section className="p-6 rounded-2xl bg-white/[0.02] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle size={16} className="text-amber-300 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-muted-foreground">
              Governed by the laws of India. Questions or legal notices:{' '}
              <a
                href="mailto:support@gitglow.in"
                className="text-primary hover:underline font-semibold"
              >
                support@gitglow.in
              </a>
            </p>
          </div>
        </section>
      </main>

      <GitGlowFooter />
    </div>
  );
};
