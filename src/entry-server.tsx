import React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { Transform } from 'node:stream';
import { StaticRouter } from 'react-router';
import App from './App';
import { db, collection, getDocs } from './firebase';
import { SEOProvider, SEOContextType } from './contexts/SEOContext';
import { SchemaFactory } from './utils/schemaFactory';

export function render(url: string): Promise<{ html: string; seoData: any }> {
  return new Promise((resolve, reject) => {
    const seoContext: SEOContextType = { isClient: false, seoData: null };
    let html = '';

    const { pipe } = renderToPipeableStream(
      <React.StrictMode>
        <StaticRouter location={url}>
          <SEOProvider isClient={false} contextData={seoContext}>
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

  // 1. Static Routes
  routes.push({ 
    url: '/', 
    seoData: { 
      title: "Ayush Paul | AI Developer, Systems Builder & Digital Creator", 
      description: "Premium blueprints, AI automation workflows, and engineering systems for builders who ship.",
      schema: new SchemaFactory()
        .addOrganization({ name: "Ayush Paul", url: "https://ayushpaul.in" })
        .addWebSite({ name: "Ayush Paul", url: "https://ayushpaul.in" })
        .addWebPage({ name: "Ayush Paul | AI Developer", description: "Premium blueprints and AI workflows.", url: "/" })
        .build()
    }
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
      description: "Scan any GitHub profile in 3 seconds, see which of the 5 achievable GitHub badges are missing, and claim them free via CLI or 1-click sandbox workflows.",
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
      title: "GitGlow Docs — How to Get GitHub Badges & CLI Commands (2026)",
      description: "Complete developer documentation for GitGlow: exact rules, copyable CLI commands, OAuth scopes, and troubleshooting for all 5 achievable GitHub badges.",
      keywords: "gitglow docs, github badges cli, how to unlock github achievements, pull shark command, galaxy brain github, pair extraordinaire trailer",
      schema: new SchemaFactory()
        .addWebPage({
          name: "GitGlow Documentation — GitHub Badges Guide",
          description: "Exact trigger rules, CLI commands, OAuth permissions, and troubleshooting for GitHub badges.",
          url: "/blueprints/gitglow/learn",
        })
        .addFAQ([
          {
            question: "How long does GitHub take to show a newly earned badge?",
            answer: "GitHub indexes achievements asynchronously in batches; badges usually appear on your profile within a few hours to 72 hours.",
          },
          {
            question: "What OAuth permissions does GitGlow request?",
            answer: "GitGlow requests only public_repo (to create and update your personal sandbox repository) and read:user (to verify your GitHub handle).",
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

  const gitglowBadgeMeta: Record<string, { name: string; rule: string }> = {
    'pull-shark': { name: 'Pull Shark', rule: '2 merged pull requests in a public repository.' },
    'quickdraw': { name: 'Quickdraw', rule: 'An issue or pull request resolved promptly after opening in a public repository.' },
    'yolo': { name: 'YOLO', rule: 'A pull request merged without a formal code review.' },
    'pair-extraordinaire': { name: 'Pair Extraordinaire', rule: 'A merged pull request containing a Co-authored-by commit trailer.' },
    'galaxy-brain': { name: 'Galaxy Brain', rule: '2 accepted answers on GitHub Discussions in public repositories.' },
  };
  for (const [bId, meta] of Object.entries(gitglowBadgeMeta)) {
    routes.push({
      url: `/blueprints/gitglow/badges/${bId}`,
      seoData: {
        title: `How to Get the ${meta.name} Badge on GitHub Free (2026 Guide) | GitGlow`,
        description: `Step-by-step CLI commands and 1-click sandbox guide to unlock the ${meta.name} GitHub badge: ${meta.rule}`,
        keywords: `how to get ${meta.name.toLowerCase()} badge github, ${bId} github achievement, claim ${meta.name.toLowerCase()} free, gitglow`,
        schema: new SchemaFactory()
          .addWebPage({ name: `How to Get ${meta.name} on GitHub`, description: `Guide to unlock the ${meta.name} GitHub achievement.`, url: `/blueprints/gitglow/badges/${bId}` })
          .addFAQ([
            {
              question: `How do I get the ${meta.name} badge on GitHub?`,
              answer: meta.rule,
            },
            {
              question: `Can I claim ${meta.name} for free?`,
              answer: `Yes. You can run the git/gh CLI commands locally for free or use GitGlow's 1-click sandbox workflow.`,
            },
          ])
          .build()
      }
    });
  }

  // Root-level GitGlow domain routes (so gitglow.in direct URLs never 404 on Vercel Edge)
  routes.push(
    {
      url: '/badges',
      seoData: {
        title: 'All GitHub Profile Badges & How to Unlock Them (2026) | GitGlow',
        description: 'Complete directory of the 5 achievable GitHub profile badges — Quickdraw, Pull Shark, YOLO, Pair Extraordinaire, and Galaxy Brain — with CLI commands and sandbox guides.',
        url: 'https://gitglow.in/badges',
        image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
      },
    },
    {
      url: '/privacy',
      seoData: {
        title: 'Privacy Policy — GitGlow',
        description: 'How GitGlow handles your GitHub OAuth session, public profile scans, sandbox repository actions, and waitlist emails.',
        url: 'https://gitglow.in/privacy',
        image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
      },
    },
    {
      url: '/terms',
      seoData: {
        title: 'Terms of Service — GitGlow',
        description: 'Terms of service, user responsibilities, GitHub policy disclaimers, and liability terms for GitGlow.',
        url: 'https://gitglow.in/terms',
        image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
      },
    },
    {
      url: '/how-it-works',
      seoData: {
        title: 'How GitGlow Works — Security, OAuth Scope & Sandbox Architecture',
        description: 'Learn how GitGlow scans public GitHub achievements, why it uses an isolated public sandbox repository, and how CLI vs 1-click OAuth workflows stay safe.',
        url: 'https://gitglow.in/how-it-works',
        image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
      },
    },
    {
      url: '/learn',
      seoData: {
        title: 'GitGlow Docs — How to Get GitHub Badges & CLI Commands (2026)',
        description: 'Complete developer documentation for GitGlow: exact trigger rules, copyable CLI commands, OAuth scopes, and troubleshooting for all 5 achievable GitHub badges.',
        url: 'https://gitglow.in/learn',
        image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
      },
    },
    {
      url: '/engine',
      seoData: {
        title: 'GitGlow Engine — 1-Click GitHub Badges Sandbox',
        description: 'Execute official git workflows inside your isolated sandbox repository or copy CLI commands.',
        url: 'https://gitglow.in/engine',
        image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
        noindex: true,
      },
    },
    {
      url: '/404',
      seoData: {
        title: '404 — Page Not Found | GitGlow',
        description: 'The page you are looking for does not exist on GitGlow.',
        noindex: true,
      },
    }
  );

  const allBadgeIds = [
    'quickdraw',
    'pull-shark',
    'yolo',
    'pair-extraordinaire',
    'galaxy-brain',
    'starstruck',
    'public-sponsor',
    'heart-on-your-sleeve',
    'open-sourcerer',
    'arctic-code-vault',
  ];
  for (const bId of allBadgeIds) {
    const meta = gitglowBadgeMeta[bId];
    routes.push({
      url: `/badges/${bId}`,
      seoData: {
        title: meta ? `How to Get GitHub ${meta.name} Badge (2026 Guide) | GitGlow` : `GitHub Badge Guide | GitGlow`,
        description: meta
          ? `Step-by-step CLI commands and sandbox guide to unlock the ${meta.name} GitHub badge: ${meta.rule}`
          : 'Complete guide and requirements for GitHub profile achievements on GitGlow.',
        url: `https://gitglow.in/badges/${bId}`,
        image: 'https://gitglow.in/images/gitglow/og-gitglow.png',
      },
    });
  }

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
