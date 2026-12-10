import React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { Transform } from 'node:stream';
import { StaticRouter } from 'react-router';
import App from './App';
import { IS_GITGLOW_SITE, SITE_URL } from './config/site';
import { getCanonicalUrl } from './lib/domain';
import { SEOProvider, SEOContextType, SSRHostType } from './contexts/SEOContext';
import { SchemaFactory } from './utils/schemaFactory';
import { GITHUB_BADGES } from './data/gitglow/github-badges';
import { BADGE_GUIDE_SPECS, isAchievableBadgeId } from './data/gitglow/badge-guide-content';

export function render(
  url: string,
  options: { ssrHost?: SSRHostType } = {}
): Promise<{ html: string; seoData: any }> {
  return new Promise((resolve, reject) => {
    const ssrHost = options.ssrHost || (IS_GITGLOW_SITE ? 'gitglow' : 'portfolio');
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
            },
          });

          transformStream.on('finish', () => {
            resolve({ html, seoData: seoContext.seoData });
          });

          pipe(transformStream);
        },
        onError(error) {
          console.error('SSR Rendering Error:', error);
          reject(error);
        },
      }
    );
  });
}

export async function getRoutesConfig() {
  const routes: any[] = [];

  if (IS_GITGLOW_SITE) {
    // ── Project A: GitGlow (SITE_TARGET=gitglow) ──
    routes.push({
      url: '/',
      ssrHost: 'gitglow',
      seoData: {
        title: 'GitGlow — Free GitHub Badges Scanner & How to Claim Achievements (2026)',
        description:
          'GitGlow helps students claim GitHub achievement badges. Scan any public GitHub profile in 3 seconds, see missing badges, and claim 5 achievements free via CLI or guided sandbox workflows.',
        keywords:
          'gitglow, github badges, how to get github badges, claim github badges free, github achievements, pull shark, quickdraw, yolo, pair extraordinaire, galaxy brain',
        url: getCanonicalUrl('/'),
        image: getCanonicalUrl('/images/gitglow/og-gitglow.png'),
        schema: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebSite',
              name: 'GitGlow',
              url: getCanonicalUrl('/'),
              description:
                'Free GitHub Achievements Scanner and step-by-step guide for Quickdraw, Pull Shark, YOLO, Pair Extraordinaire, and Galaxy Brain.',
            },
            {
              '@type': 'SoftwareApplication',
              name: 'GitGlow',
              applicationCategory: 'DeveloperApplication',
              operatingSystem: 'Web',
              url: getCanonicalUrl('/'),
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

    for (const badge of GITHUB_BADGES) {
      const spec = BADGE_GUIDE_SPECS[badge.id];
      const achievable = isAchievableBadgeId(badge.id);
      const titleQuestion = achievable
        ? `How do you get the ${badge.name} badge?`
        : `What is the ${badge.name} badge?`;

      routes.push({
        url: `/badges/${badge.id}`,
        ssrHost: 'gitglow',
        seoData: {
          title: `${titleQuestion} | GitGlow`,
          description: spec?.directAnswer || badge.howToGet,
          url: getCanonicalUrl(`/badges/${badge.id}`),
          image: getCanonicalUrl('/images/gitglow/og-gitglow.png'),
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
        },
      });
    }

    routes.push(
      {
        url: '/badges',
        ssrHost: 'gitglow',
        seoData: {
          title: 'All GitHub Profile Badges & How to Unlock Them (2026) | GitGlow',
          description:
            'Complete directory of the 5 achievable GitHub profile badges — Quickdraw, Pull Shark, YOLO, Pair Extraordinaire, and Galaxy Brain — with CLI commands and sandbox guides.',
          url: getCanonicalUrl('/badges'),
          image: getCanonicalUrl('/images/gitglow/og-gitglow.png'),
        },
      },
      {
        url: '/how-it-works',
        ssrHost: 'gitglow',
        seoData: {
          title: 'How GitGlow Works — Permissions, Agent Account & Safety',
          description:
            'See how GitGlow uses real GitHub actions in one isolated sandbox repository to earn real badges—what permissions we request, how the bot works, and how to revoke access anytime.',
          url: getCanonicalUrl('/how-it-works'),
          image: getCanonicalUrl('/images/gitglow/og-gitglow.png'),
        },
      },
      {
        url: '/learn',
        ssrHost: 'gitglow',
        seoData: {
          title: 'GitGlow Docs — CLI Commands, OAuth Scopes & Troubleshooting',
          description:
            'Technical reference for GitGlow: manual git and gh CLI commands for Quickdraw, Pull Shark, YOLO, Pair Extraordinaire, and Galaxy Brain, OAuth scope details, troubleshooting, and FAQ.',
          url: getCanonicalUrl('/learn'),
          image: getCanonicalUrl('/images/gitglow/og-gitglow.png'),
        },
      },
      {
        url: '/privacy',
        ssrHost: 'gitglow',
        seoData: {
          title: 'Privacy Policy — GitGlow',
          description:
            'How GitGlow handles your GitHub OAuth session, public profile scans, sandbox repository actions, and waitlist emails.',
          url: getCanonicalUrl('/privacy'),
          image: getCanonicalUrl('/images/gitglow/og-gitglow.png'),
        },
      },
      {
        url: '/terms',
        ssrHost: 'gitglow',
        seoData: {
          title: 'Terms of Service — GitGlow',
          description:
            'Terms of service, user responsibilities, GitHub policy disclaimers, and liability terms for GitGlow.',
          url: getCanonicalUrl('/terms'),
          image: getCanonicalUrl('/images/gitglow/og-gitglow.png'),
        },
      },
      {
        url: '/engine',
        ssrHost: 'gitglow',
        skipSsrBody: true,
        seoData: {
          title: 'GitGlow Engine — Sign In Required',
          description: 'Private GitGlow workspace. Connect your GitHub account to continue.',
          url: getCanonicalUrl('/engine'),
          image: getCanonicalUrl('/images/gitglow/og-gitglow.png'),
          noindex: true,
        },
      },
      {
        url: '/404',
        ssrHost: 'gitglow',
        seoData: {
          title: '404 — Page Not Found | GitGlow',
          description: 'The page you are looking for does not exist on GitGlow.',
          url: getCanonicalUrl('/404'),
          image: getCanonicalUrl('/images/gitglow/og-gitglow.png'),
          noindex: true,
        },
      }
    );

    return routes;
  }

  // ── Project B: Portfolio (SITE_TARGET=portfolio) ──
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const dbId = import.meta.env.VITE_FIREBASE_FIRESTORE_DB_ID || '(default)';
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const portfolioOg = getCanonicalUrl('/og-image.png');

  routes.push(
    {
      url: '/',
      ssrHost: 'portfolio',
      seoData: {
        title: 'Ayush Paul | AI Developer, Systems Builder & Digital Creator',
        description:
          'Premium blueprints, AI automation workflows, and engineering systems for builders who ship.',
        url: getCanonicalUrl('/'),
        image: portfolioOg,
        schema: new SchemaFactory(SITE_URL)
          .addOrganization({ name: 'Ayush Paul', url: SITE_URL })
          .addWebSite({ name: 'Ayush Paul', url: SITE_URL })
          .addWebPage({
            name: 'Ayush Paul | AI Developer',
            description: 'Premium blueprints and AI workflows.',
            url: '/',
          })
          .build(),
      },
    },
    {
      url: '/blueprints',
      ssrHost: 'portfolio',
      seoData: {
        title: 'Blueprints | The Paul Syndicate',
        description: 'Production-ready engineering blueprints.',
        url: getCanonicalUrl('/blueprints'),
        image: portfolioOg,
        schema: new SchemaFactory(SITE_URL)
          .addWebPage({
            name: 'Blueprints | The Paul Syndicate',
            description: 'Production-ready engineering blueprints.',
            url: '/blueprints',
          })
          .build(),
      },
    },
    {
      url: '/collaborate',
      ssrHost: 'portfolio',
      seoData: {
        title: 'Collaborate | Ayush Paul',
        description: 'Work with Ayush Paul on AI architecture.',
        url: getCanonicalUrl('/collaborate'),
        image: portfolioOg,
        schema: new SchemaFactory(SITE_URL)
          .addWebPage({
            name: 'Collaborate | Ayush Paul',
            description: 'Work with Ayush Paul on AI architecture.',
            url: '/collaborate',
          })
          .build(),
      },
    },
    {
      url: '/building',
      ssrHost: 'portfolio',
      seoData: {
        title: 'Building in Public | Ayush Paul',
        description: 'Transparency logs, metrics, and engineering notes.',
        url: getCanonicalUrl('/building'),
        image: portfolioOg,
        schema: new SchemaFactory(SITE_URL)
          .addWebPage({
            name: 'Building in Public | Ayush Paul',
            description: 'Transparency logs, metrics, and engineering notes.',
            url: '/building',
          })
          .build(),
      },
    },
    {
      url: '/mastery',
      ssrHost: 'portfolio',
      seoData: {
        title: 'Mastery Tracks | The Paul Syndicate',
        description: 'Structured engineering curriculum for AI builders.',
        url: getCanonicalUrl('/mastery'),
        image: portfolioOg,
        schema: new SchemaFactory(SITE_URL)
          .addWebPage({
            name: 'Mastery Tracks | The Paul Syndicate',
            description: 'Structured engineering curriculum for AI builders.',
            url: '/mastery',
          })
          .build(),
      },
    },
    {
      url: '/blog',
      ssrHost: 'portfolio',
      seoData: {
        title: 'Insights & Engineering Logs | Ayush Paul',
        description: 'Deep dives into system architecture and AI.',
        url: getCanonicalUrl('/blog'),
        image: portfolioOg,
        schema: new SchemaFactory(SITE_URL)
          .addWebPage({
            name: 'Insights & Engineering Logs | Ayush Paul',
            description: 'Deep dives into system architecture and AI.',
            url: '/blog',
          })
          .build(),
      },
    },
    {
      url: '/vault',
      ssrHost: 'portfolio',
      seoData: {
        title: 'The Vault | The Paul Syndicate',
        description: 'Exclusive tools and resources for builders.',
        url: getCanonicalUrl('/vault'),
        image: portfolioOg,
        noindex: true,
        schema: new SchemaFactory(SITE_URL)
          .addWebPage({
            name: 'The Vault | The Paul Syndicate',
            description: 'Exclusive tools and resources for builders.',
            url: '/vault',
          })
          .build(),
      },
    },
    {
      url: '/about',
      ssrHost: 'portfolio',
      seoData: {
        title: 'About | Ayush Paul',
        description: 'Building autonomous systems, high-leverage products, and engineering systems.',
        url: getCanonicalUrl('/about'),
        image: portfolioOg,
        schema: new SchemaFactory(SITE_URL)
          .addWebPage({
            name: 'About | Ayush Paul',
            description: 'Building autonomous systems, high-leverage products, and engineering systems.',
            url: '/about',
          })
          .build(),
      },
    },
    {
      url: '/privacy',
      ssrHost: 'portfolio',
      seoData: {
        title: 'Privacy Policy | Ayush Paul',
        description: "Privacy policy and data protection information for Ayush Paul's digital headquarters.",
        url: getCanonicalUrl('/privacy'),
        image: portfolioOg,
      },
    },
    {
      url: '/terms',
      ssrHost: 'portfolio',
      seoData: {
        title: 'Terms of Service | Ayush Paul',
        description: "Terms of service and usage guidelines for Ayush Paul's digital headquarters.",
        url: getCanonicalUrl('/terms'),
        image: portfolioOg,
      },
    },
    {
      url: '/blueprints/b-cyber',
      ssrHost: 'portfolio',
      seoData: {
        title: 'B.Cyber Compass | Independent B.Cyber Admission Intelligence & Preparation Planner',
        description:
          'Verified institutional admission intelligence, 2026 precedent analysis, and personalised preparation planner for the 4-year B.Cyber program at IIT Kanpur and IIT Madras.',
        url: getCanonicalUrl('/blueprints/b-cyber'),
        image: portfolioOg,
        schema: new SchemaFactory(SITE_URL)
          .addWebPage({
            name: 'B.Cyber Compass',
            description: 'Independent B.Cyber Admission Intelligence & Preparation Planner',
            url: '/blueprints/b-cyber',
          })
          .build(),
      },
    },
    {
      url: '/blueprints/b-cyber/admission',
      ssrHost: 'portfolio',
      seoData: {
        title: 'Admission Intelligence | B.Cyber Compass',
        description:
          'Verified institutional admission policies, Senate regulations, degree progression rules, and exit options for B.Cyber at IIT Kanpur and IIT Madras.',
        url: getCanonicalUrl('/blueprints/b-cyber/admission'),
        image: portfolioOg,
        schema: new SchemaFactory(SITE_URL)
          .addWebPage({
            name: 'Admission Intelligence | B.Cyber Compass',
            description: 'Verified institutional admission policies and Senate regulations.',
            url: '/blueprints/b-cyber/admission',
          })
          .build(),
      },
    },
    {
      url: '/blueprints/b-cyber/2026-process',
      ssrHost: 'portfolio',
      seoData: {
        title: '2026 Process Precedent | B.Cyber Compass',
        description:
          'Historical analysis of the inaugural 2026 B.Cyber admission cycle, JEE Main screening precedent, and the 6-hour on-campus hackathon at IIT Kanpur.',
        url: getCanonicalUrl('/blueprints/b-cyber/2026-process'),
        image: portfolioOg,
        schema: new SchemaFactory(SITE_URL)
          .addWebPage({
            name: '2026 Process Precedent | B.Cyber Compass',
            description: 'Historical analysis of the inaugural 2026 B.Cyber admission cycle.',
            url: '/blueprints/b-cyber/2026-process',
          })
          .build(),
      },
    },
    {
      url: '/blueprints/b-cyber/updates',
      ssrHost: 'portfolio',
      seoData: {
        title: 'Official Updates Timeline | B.Cyber Compass',
        description:
          'Chronological log of verified institutional announcements, FAQ additions, policy shifts, and entrance test updates for the B.Cyber program.',
        url: getCanonicalUrl('/blueprints/b-cyber/updates'),
        image: portfolioOg,
        schema: new SchemaFactory(SITE_URL)
          .addWebPage({
            name: 'Official Updates Timeline | B.Cyber Compass',
            description: 'Chronological log of verified institutional announcements and updates.',
            url: '/blueprints/b-cyber/updates',
          })
          .build(),
      },
    },
    {
      url: '/blueprints/b-cyber/evidence-of-work',
      ssrHost: 'portfolio',
      seoData: {
        title: 'Evidence of Prior Work Guide (FAQ 22) | B.Cyber Compass',
        description:
          'Official standards and actionable portfolio guidelines for presenting verifiable prior cybersecurity work aligned with IIT Kanpur FAQ 22.',
        url: getCanonicalUrl('/blueprints/b-cyber/evidence-of-work'),
        image: portfolioOg,
        schema: new SchemaFactory(SITE_URL)
          .addWebPage({
            name: 'Evidence of Prior Work Guide | B.Cyber Compass',
            description: 'Actionable portfolio guidelines aligned with IIT Kanpur FAQ 22.',
            url: '/blueprints/b-cyber/evidence-of-work',
          })
          .build(),
      },
    },
    {
      url: '/blueprints/b-cyber/roadmap',
      ssrHost: 'portfolio',
      seoData: {
        title: 'Preparation Roadmap | B.Cyber Compass',
        description:
          'Interactive foundational pipeline and personalised preparation engine for IIT Kanpur B.Cyber aspirants.',
        url: getCanonicalUrl('/blueprints/b-cyber/roadmap'),
        image: portfolioOg,
        schema: new SchemaFactory(SITE_URL)
          .addWebPage({
            name: 'Preparation Roadmap | B.Cyber Compass',
            description: 'Interactive preparation roadmap for B.Cyber aspirants.',
            url: '/blueprints/b-cyber/roadmap',
          })
          .build(),
      },
    },
    {
      url: '/blueprints/b-cyber/prepare',
      ssrHost: 'portfolio',
      seoData: {
        title: 'Personalised Preparation Planner | B.Cyber Compass',
        description:
          'Interactive, trust-first preparation planner for B.Cyber aspirants. Generates customized weekly schedules respecting your available hours and baseline skills.',
        url: getCanonicalUrl('/blueprints/b-cyber/roadmap'),
        image: portfolioOg,
        noindex: true,
        schema: new SchemaFactory(SITE_URL)
          .addWebPage({
            name: 'Preparation Planner | B.Cyber Compass',
            description: 'Interactive preparation planner for B.Cyber aspirants.',
            url: '/blueprints/b-cyber/roadmap',
          })
          .build(),
      },
    },
    {
      url: '/404',
      ssrHost: 'portfolio',
      seoData: {
        title: '404 — Page Not Found | Ayush Paul',
        description: 'The requested page could not be found.',
        url: getCanonicalUrl('/404'),
        image: portfolioOg,
        noindex: true,
      },
    }
  );

  // Dynamic Firestore routes for Portfolio
  try {
    const projectsRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/projects?key=${apiKey}`
    );
    if (projectsRes.ok) {
      const projectsData = await projectsRes.json();
      (projectsData.documents || []).forEach((doc: any) => {
        const id = doc.name.split('/').pop();
        const fields = doc.fields || {};
        const title = fields.title?.stringValue || 'Blueprint';
        const description = fields.description?.stringValue || 'Engineering blueprint.';
        routes.push({
          url: `/blueprints/${id}`,
          ssrHost: 'portfolio',
          seoData: {
            title: `${title} | Ayush Paul`,
            description,
            url: getCanonicalUrl(`/blueprints/${id}`),
            image: portfolioOg,
            schema: new SchemaFactory(SITE_URL)
              .addProduct({
                name: title,
                description,
                url: `/blueprints/${id}`,
              })
              .build(),
          },
        });
      });
    }

    const blogRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/blogPosts?key=${apiKey}`
    );
    if (blogRes.ok) {
      const blogData = await blogRes.json();
      (blogData.documents || []).forEach((doc: any) => {
        const id = doc.name.split('/').pop();
        const fields = doc.fields || {};
        const seoFields = fields.seo?.mapValue?.fields || {};
        const title =
          seoFields.title?.stringValue || `${fields.title?.stringValue || 'Blog'} | Ayush Paul Blog`;
        const description =
          seoFields.description?.stringValue ||
          fields.excerpt?.stringValue ||
          'Read insights on AI development.';
        const image =
          seoFields.ogImage?.stringValue || fields.coverImage?.stringValue || '/og-image.png';

        routes.push({
          url: `/blog/${id}`,
          ssrHost: 'portfolio',
          seoData: {
            title,
            description,
            url: getCanonicalUrl(`/blog/${id}`),
            image,
            schema: new SchemaFactory(SITE_URL)
              .addArticle({
                headline: title,
                description,
                image,
                authorName: 'Ayush Paul',
                datePublished: fields.createdAt?.timestampValue || new Date().toISOString(),
                url: `/blog/${id}`,
              })
              .build(),
          },
        });
      });
    }
  } catch (err) {
    console.error('Error fetching dynamic routes via REST API:', err);
  }
  return routes;
}
