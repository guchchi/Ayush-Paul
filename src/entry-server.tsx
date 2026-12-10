import React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { Transform } from 'node:stream';
import { StaticRouter } from 'react-router';
import App from './App';
import { db, collection, getDocs } from './firebase';
import { SEOProvider, SEOContextType, SSRHostType } from './contexts/SEOContext';
import { SchemaFactory } from './utils/schemaFactory';
import { GITHUB_BADGES } from './data/gitglow/github-badges';
import { BADGE_GUIDE_SPECS, isAchievableBadgeId } from './data/gitglow/badge-guide-content';

export function render(url: string, options: { ssrHost?: SSRHostType } = {}): Promise<{ html: string; seoData: any }> {
  return new Promise((resolve, reject) => {
    const ssrHost = options.ssrHost;
    const seoContext: SEOContextType = { isClient: false, seoData: null, ssrHost };
    let html = '';

    const { pipe } = renderToPipeableStream(
      <React.StrictMode>
        <StaticRouter location={url}>
          <SEOProvider isClient={false} contextData={seoContext} ssrHost={ssrHost}>
            <App />
          </SEOProvider>
        </StaticRouter>
      </React.StrictMode>,
      {
        onAllReady() {
          const transformStream = new Transform({
            transform(chunk, encoding, callback) {
              html += chunk.toString();
              callback();
            }
          });
          
          transformStream.on('finish', () => {
            resolve({ html, seoData: seoContext.seoData });
          });
          
          pipe(transformStream);
        },
        onError(error) {
          console.error("SSR Rendering Error:", error);
          reject(error);
        }
      }
    );
  });
}

export async function getRoutesConfig() {
  const routes: any[] = [];
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const dbId = import.meta.env.VITE_FIREBASE_FIRESTORE_DB_ID || '(default)';
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;

  // 1. Static Routes (Portfolio root -> dist/home-portfolio.html)
  routes.push({ 
    url: '/', 
    ssrHost: 'portfolio',
    outputFile: '/home-portfolio.html',
    seoData: { 
      title: "Ayush Paul | AI Developer, Systems Builder & Digital Creator", 
      description: "Premium blueprints, AI automation workflows, and engineering systems for builders who ship.",
      image: "https://ayushpaul.in/og-image.png",
      url: "https://ayushpaul.in/",
      schema: new SchemaFactory()
        .addOrganization({ name: "Ayush Paul", url: "https://ayushpaul.in" })
        .addWebSite({ name: "Ayush Paul", url: "https://ayushpaul.in" })
        .addWebPage({ name: "Ayush Paul | AI Developer", description: "Premium blueprints and AI workflows.", url: "/" })
        .build()
    }
  });

  // GitGlow root homepage -> dist/home-gitglow.html (served for https://gitglow.in/)
  routes.push({
    url: '/',
    ssrHost: 'gitglow',
    outputFile: '/home-gitglow.html',
    seoData: {
      title: 'GitGlow — Free GitHub Badges Scanner & How to Claim Achievements (2026)',
      description:
        'GitGlow helps students claim GitHub achievement badges. Scan any public GitHub profile in 3 seconds, see missing badges, and claim 5 achievements free via CLI or guided sandbox workflows.',
      keywords:
        'gitglow, github badges, how to get github badges, claim github badges free, github achievements, pull shark, quickdraw, yolo, pair extraordinaire, galaxy brain',
      url: 'https://gitglow.in/',
      image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebSite',
            name: 'GitGlow',
            url: 'https://gitglow.in/',
            description:
              'Free GitHub Achievements Scanner and step-by-step guide for Quickdraw, Pull Shark, YOLO, Pair Extraordinaire, and Galaxy Brain.',
          },
          {
            '@type': 'SoftwareApplication',
            name: 'GitGlow',
            applicationCategory: 'DeveloperApplication',
            operatingSystem: 'Web',
            url: 'https://gitglow.in/',
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'USD',
            },
            description:
              'Scan any GitHub profile in 3 seconds to discover missing official GitHub badges and unlock achievable badges via CLI recipes or isolated sandbox workflows.',
          },
          {
            '@type': 'FAQPage',
            mainEntity: [
              {
                '@type': 'Question',
                name: 'Is GitGlow allowed by GitHub?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'GitGlow uses GitHub’s official REST API with your explicit OAuth authorization to run standard git actions inside your own isolated public sandbox repository, and also provides manual CLI steps for zero automation.',
                },
              },
              {
                '@type': 'Question',
                name: 'Could my GitHub account get flagged or banned?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Standard single-account git actions inside your own personal sandbox repository are normal API usage. GitGlow never touches your other repositories or organizations and enforces rate limits and cooldowns.',
                },
              },
              {
                '@type': 'Question',
                name: 'How long until a GitHub badge appears on my profile?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'While git operations finish in ~2 minutes, GitHub’s achievement indexer usually renders the badge on your profile within a few hours to 2–3 business days.',
                },
              },
              {
                '@type': 'Question',
                name: 'What GitHub OAuth permissions does GitGlow ask for?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'GitGlow requests only the minimal public repository scope needed to create and manage your isolated sandbox repository. Access can be revoked anytime in GitHub Settings.',
                },
              },
              {
                '@type': 'Question',
                name: 'Can I unlock GitHub achievements manually without the bot?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Yes. Every badge page on GitGlow includes exact git and gh CLI commands so you can unlock achievements manually in your own terminal.',
                },
              },
            ],
          },
        ],
      },
    },
  });

  routes.push({ 
    url: '/blueprints', 
    seoData: { 
      title: "Blueprints | The Paul Syndicate", 
      description: "Production-ready engineering blueprints.",
      schema: new SchemaFactory().addWebPage({ name: "Blueprints | The Paul Syndicate", description: "Production-ready engineering blueprints.", url: "/blueprints" }).build()
    }
  });

  routes.push({ 
    url: '/collaborate', 
    seoData: { 
      title: "Collaborate | Ayush Paul", 
      description: "Work with Ayush Paul on AI architecture.",
      schema: new SchemaFactory().addWebPage({ name: "Collaborate | Ayush Paul", description: "Work with Ayush Paul on AI architecture.", url: "/collaborate" }).build()
    }
  });

  routes.push({ 
    url: '/building', 
    seoData: { 
      title: "Building in Public | Ayush Paul", 
      description: "Transparency logs, metrics, and engineering notes.",
      schema: new SchemaFactory().addWebPage({ name: "Building in Public | Ayush Paul", description: "Transparency logs, metrics, and engineering notes.", url: "/building" }).build()
    }
  });

  routes.push({ 
    url: '/mastery', 
    seoData: { 
      title: "Mastery Tracks | The Paul Syndicate", 
      description: "Structured engineering curriculum for AI builders.",
      schema: new SchemaFactory().addWebPage({ name: "Mastery Tracks | The Paul Syndicate", description: "Structured engineering curriculum for AI builders.", url: "/mastery" }).build()
    }
  });

  routes.push({ 
    url: '/blog', 
    seoData: { 
      title: "Insights & Engineering Logs | Ayush Paul", 
      description: "Deep dives into system architecture and AI.",
      schema: new SchemaFactory().addWebPage({ name: "Insights & Engineering Logs | Ayush Paul", description: "Deep dives into system architecture and AI.", url: "/blog" }).build()
    }
  });

  routes.push({ 
    url: '/vault', 
    seoData: { 
      title: "The Vault | The Paul Syndicate", 
      description: "Exclusive tools and resources for builders.",
      schema: new SchemaFactory().addWebPage({ name: "The Vault | The Paul Syndicate", description: "Exclusive tools and resources for builders.", url: "/vault" }).build()
    }
  });

  routes.push({ 
    url: '/about', 
    seoData: { 
      title: "About | Ayush Paul", 
      description: "Building autonomous systems, high-leverage products, and engineering systems.",
      schema: new SchemaFactory().addWebPage({ name: "About | Ayush Paul", description: "Building autonomous systems, high-leverage products, and engineering systems.", url: "/about" }).build()
    }
  });

  // B.Cyber Compass Routes (SSG Prerendered)
  routes.push({ 
    url: '/blueprints/b-cyber', 
    seoData: { 
      title: "B.Cyber Compass | Independent B.Cyber Admission Intelligence & Preparation Planner", 
      description: "Verified institutional admission intelligence, 2026 precedent analysis, and personalised preparation planner for the 4-year B.Cyber program at IIT Kanpur and IIT Madras.",
      schema: new SchemaFactory().addWebPage({ name: "B.Cyber Compass", description: "Independent B.Cyber Admission Intelligence & Preparation Planner", url: "/blueprints/b-cyber" }).build()
    }
  });

  routes.push({ 
    url: '/blueprints/b-cyber/admission', 
    seoData: { 
      title: "Admission Intelligence | B.Cyber Compass", 
      description: "Verified institutional admission policies, Senate regulations, degree progression rules, and exit options for B.Cyber at IIT Kanpur and IIT Madras.",
      schema: new SchemaFactory().addWebPage({ name: "Admission Intelligence | B.Cyber Compass", description: "Verified institutional admission policies and Senate regulations.", url: "/blueprints/b-cyber/admission" }).build()
    }
  });

  routes.push({ 
    url: '/blueprints/b-cyber/2026-process', 
    seoData: { 
      title: "2026 Process Precedent | B.Cyber Compass", 
      description: "Historical analysis of the inaugural 2026 B.Cyber admission cycle, JEE Main screening precedent, and the 6-hour on-campus hackathon at IIT Kanpur.",
      schema: new SchemaFactory().addWebPage({ name: "2026 Process Precedent | B.Cyber Compass", description: "Historical analysis of the inaugural 2026 B.Cyber admission cycle.", url: "/blueprints/b-cyber/2026-process" }).build()
    }
  });

  routes.push({ 
    url: '/blueprints/b-cyber/updates', 
    seoData: { 
      title: "Official Updates Timeline | B.Cyber Compass", 
      description: "Chronological log of verified institutional announcements, FAQ additions, policy shifts, and entrance test updates for the B.Cyber program.",
      schema: new SchemaFactory().addWebPage({ name: "Official Updates Timeline | B.Cyber Compass", description: "Chronological log of verified institutional announcements and updates.", url: "/blueprints/b-cyber/updates" }).build()
    }
  });

  routes.push({ 
    url: '/blueprints/b-cyber/evidence-of-work', 
    seoData: { 
      title: "Evidence of Prior Work Guide (FAQ 22) | B.Cyber Compass", 
      description: "Official standards and actionable portfolio guidelines for presenting verifiable prior cybersecurity work aligned with IIT Kanpur FAQ 22.",
      schema: new SchemaFactory().addWebPage({ name: "Evidence of Prior Work Guide | B.Cyber Compass", description: "Actionable portfolio guidelines aligned with IIT Kanpur FAQ 22.", url: "/blueprints/b-cyber/evidence-of-work" }).build()
    }
  });

  routes.push({ 
    url: '/blueprints/b-cyber/roadmap', 
    seoData: { 
      title: "Preparation Roadmap | B.Cyber Compass", 
      description: "Interactive foundational pipeline and personalised preparation engine for IIT Kanpur B.Cyber aspirants.",
      schema: new SchemaFactory().addWebPage({ name: "Preparation Roadmap | B.Cyber Compass", description: "Interactive preparation roadmap for B.Cyber aspirants.", url: "/blueprints/b-cyber/roadmap" }).build()
    }
  });

  routes.push({ 
    url: '/blueprints/b-cyber/prepare', 
    seoData: { 
      title: "Personalised Preparation Planner | B.Cyber Compass", 
      description: "Interactive, trust-first preparation planner for B.Cyber aspirants. Generates customized weekly schedules respecting your available hours and baseline skills.",
      schema: new SchemaFactory().addWebPage({ name: "Preparation Planner | B.Cyber Compass", description: "Interactive preparation planner for B.Cyber aspirants.", url: "/blueprints/b-cyber/prepare" }).build()
    }
  });

  // GitGlow Routes (SSG Prerendered)
  routes.push({ 
    url: '/blueprints/gitglow', 
    seoData: { 
      title: "GitGlow — Free GitHub Badges Scanner & How to Claim Achievements (2026)", 
      description: "GitGlow helps students claim GitHub achievement badges. Scan any public GitHub profile in 3 seconds, see missing badges, and claim 5 achievements free via CLI or guided sandbox workflows.",
      keywords: "gitglow, github badges, how to get github badges, claim github badges free, github achievements guide, pull shark, quickdraw, yolo, pair extraordinaire, galaxy brain",
      schema: new SchemaFactory()
        .addWebPage({
          name: "GitGlow — Free GitHub Badges Scanner & Guide",
          description: "Scan your GitHub profile, check missing achievements, and unlock all 5 achievable GitHub badges.",
          url: "/blueprints/gitglow",
        })
        .addFAQ([
          {
            question: "How do I get GitHub badges for free?",
            answer: "Scan your GitHub username on GitGlow to see missing badges, then either run the official git/gh CLI commands locally or use the 1-Click Engine inside an isolated personal sandbox repository.",
          },
          {
            question: "Which GitHub badges are still achievable in 2026?",
            answer: "Five profile achievements can be earned through real git workflows: Pull Shark, Quickdraw, YOLO, Pair Extraordinaire, and Galaxy Brain.",
          },
          {
            question: "Is GitGlow allowed by GitHub?",
            answer: "GitGlow uses GitHub's official REST API with your OAuth authorization inside your own personal sandbox repository, with built-in cooldowns to respect GitHub Acceptable Use Policies.",
          },
        ])
        .build()
    }
  });

  routes.push({
    url: '/blueprints/gitglow/learn',
    seoData: {
      title: "GitGlow Docs — CLI Commands, OAuth Scopes & Troubleshooting",
      description: "Technical reference for GitGlow: manual git and gh CLI commands for Quickdraw, Pull Shark, YOLO, Pair Extraordinaire, and Galaxy Brain, OAuth scope details, troubleshooting, and FAQ.",
      keywords: "gitglow docs, github badges cli, gh cli commands, pull shark cli, pair extraordinaire trailer, github achievements troubleshooting",
      schema: new SchemaFactory()
        .addWebPage({
          name: "GitGlow Documentation — Technical Reference",
          description: "Manual git and gh CLI commands, OAuth scope details, and troubleshooting.",
          url: "/blueprints/gitglow/learn",
        })
        .addFAQ([
          {
            question: "Is this allowed by GitHub?",
            answer: "Yes — all actions are standard Git and GitHub API operations on your own account inside an isolated repository.",
          },
          {
            question: "What OAuth permissions does GitGlow request?",
            answer: "GitHub only allows OAuth apps to request full repo scope (plus read:user); GitGlow's code only creates and touches one sandbox repo on your account.",
          },
        ])
        .build()
    }
  });

  routes.push({
    url: '/blueprints/gitglow/how-it-works',
    seoData: {
      title: "How GitGlow Works — Security, Scopes & Sandbox Architecture",
      description: "Everything you need to know about what GitGlow does, exact OAuth permissions, and why your other repositories are never touched.",
      schema: new SchemaFactory().addWebPage({ name: "How GitGlow Works", description: "GitGlow security and architecture guide.", url: "/blueprints/gitglow/how-it-works" }).build()
    }
  });

  for (const badge of GITHUB_BADGES) {
    const spec = BADGE_GUIDE_SPECS[badge.id];
    const achievable = isAchievableBadgeId(badge.id);
    const titleQuestion = achievable
      ? `How do you get the ${badge.name} badge?`
      : `What is the ${badge.name} badge?`;

    const badgeSeo = {
      title: `${titleQuestion} | GitGlow`,
      description: spec?.directAnswer || badge.howToGet,
      url: `https://gitglow.in/badges/${badge.id}`,
      image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
      schema: {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: (spec?.faqs || []).map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.a,
          },
        })),
      },
    };

    routes.push(
      { url: `/blueprints/gitglow/badges/${badge.id}`, ssrHost: 'portfolio', seoData: badgeSeo },
      { url: `/badges/${badge.id}`, ssrHost: 'gitglow', seoData: badgeSeo }
    );
  }

  // Root-level GitGlow domain routes (so gitglow.in direct URLs never 404 on Vercel Edge)
  routes.push(
    {
      url: '/badges',
      ssrHost: 'gitglow',
      seoData: {
        title: 'All GitHub Profile Badges & How to Unlock Them (2026) | GitGlow',
        description: 'Complete directory of the 5 achievable GitHub profile badges — Quickdraw, Pull Shark, YOLO, Pair Extraordinaire, and Galaxy Brain — with CLI commands and sandbox guides.',
        url: 'https://gitglow.in/badges',
        image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
      },
    },
    {
      url: '/privacy',
      ssrHost: 'gitglow',
      seoData: {
        title: 'Privacy Policy — GitGlow',
        description: 'How GitGlow handles your GitHub OAuth session, public profile scans, sandbox repository actions, and waitlist emails.',
        url: 'https://gitglow.in/privacy',
        image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
      },
    },
    {
      url: '/terms',
      ssrHost: 'gitglow',
      seoData: {
        title: 'Terms of Service — GitGlow',
        description: 'Terms of service, user responsibilities, GitHub policy disclaimers, and liability terms for GitGlow.',
        url: 'https://gitglow.in/terms',
        image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
      },
    },
    {
      url: '/how-it-works',
      ssrHost: 'gitglow',
      seoData: {
        title: 'How GitGlow Works — Security, OAuth Scope & Sandbox Architecture',
        description: 'Learn how GitGlow scans public GitHub achievements, why it uses an isolated public sandbox repository, and how CLI vs 1-click OAuth workflows stay safe.',
        url: 'https://gitglow.in/how-it-works',
        image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
      },
    },
    {
      url: '/learn',
      ssrHost: 'gitglow',
      seoData: {
        title: 'GitGlow Docs — CLI Commands, OAuth Scopes & Troubleshooting',
        description: 'Technical reference for GitGlow: manual git and gh CLI commands for Quickdraw, Pull Shark, YOLO, Pair Extraordinaire, and Galaxy Brain, OAuth scope details, troubleshooting, and FAQ.',
        url: 'https://gitglow.in/learn',
        image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
      },
    },
    {
      url: '/engine',
      ssrHost: 'gitglow',
      skipSsrBody: true,
      seoData: {
        title: 'GitGlow Engine — Sign In Required',
        description: 'Private GitGlow workspace. Connect your GitHub account to continue.',
        url: 'https://gitglow.in/engine',
        image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
        noindex: true,
      },
    },
    {
      url: '/404',
      ssrHost: 'gitglow',
      seoData: {
        title: '404 — Page Not Found | GitGlow',
        description: 'The page you are looking for does not exist on GitGlow.',
        url: 'https://gitglow.in/404',
        noindex: true,
      },
    }
  );

  // 2. Dynamic Routes
  try {
    const projectsRes = await fetch(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/projects?key=${apiKey}`);
    if (projectsRes.ok) {
      const projectsData = await projectsRes.json();
      (projectsData.documents || []).forEach((doc: any) => {
        const id = doc.name.split('/').pop();
        const fields = doc.fields || {};
        const title = fields.title?.stringValue || 'Blueprint';
        const description = fields.description?.stringValue || "Engineering blueprint.";
        routes.push({ 
          url: `/blueprints/${id}`,
          seoData: {
            title: `${title} | Ayush Paul`,
            description: description,
            schema: new SchemaFactory().addProduct({
              name: title,
              description: description,
              url: `/blueprints/${id}`
            }).build()
          }
        });
      });
    }

    const blogRes = await fetch(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/blogPosts?key=${apiKey}`);
    if (blogRes.ok) {
      const blogData = await blogRes.json();
      (blogData.documents || []).forEach((doc: any) => {
        const id = doc.name.split('/').pop();
        const fields = doc.fields || {};
        const seoFields = fields.seo?.mapValue?.fields || {};
        const title = seoFields.title?.stringValue || `${fields.title?.stringValue || 'Blog'} | Ayush Paul Blog`;
        const description = seoFields.description?.stringValue || fields.excerpt?.stringValue || "Read insights on AI development.";
        const image = seoFields.ogImage?.stringValue || fields.coverImage?.stringValue || "/og-image.png";
        
        routes.push({ 
          url: `/blog/${id}`,
          seoData: {
            title,
            description,
            image,
            schema: new SchemaFactory().addArticle({
              headline: title,
              description: description,
              image: image,
              authorName: "Ayush Paul",
              datePublished: fields.createdAt?.timestampValue || new Date().toISOString(),
              url: `/blog/${id}`
            }).build()
          }
        });
      });
    }
  } catch (err) {
    console.error('Error fetching dynamic routes via REST API:', err);
  }
  return routes;
}
