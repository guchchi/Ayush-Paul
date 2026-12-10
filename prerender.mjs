import fs from 'node:fs';
import fsAsync from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function prerender() {
  const templatePath = path.resolve(__dirname, 'dist/index.html');
  let template;
  try {
    template = await fsAsync.readFile(templatePath, 'utf-8');
  } catch (e) {
    console.error(`Template not found at ${templatePath}. Run 'vite build' first. Error:`, e);
    process.exit(1);
  }

  // Dynamically import the server entry point (built by vite build --ssr)
  let render, getRoutesConfig;
  const serverEntryPath = path.resolve(__dirname, 'dist/server/entry-server.js');
  if (!fs.existsSync(serverEntryPath)) {
    console.error(`Server entry not found at ${serverEntryPath}. Run 'vite build --ssr src/entry-server.tsx' first.`);
    process.exit(1);
  }

  try {
    const entryModule = await import(pathToFileURL(serverEntryPath).href);
    render = entryModule.render;
    getRoutesConfig = entryModule.getRoutesConfig;
  } catch (e) {
    console.error('Failed to load server entry:', e);
    process.exit(1);
  }

  // Fetch routes configuration
  let routes = [];
  if (getRoutesConfig) {
    console.log("Fetching route configuration and SEO metadata...");
    routes = await getRoutesConfig();
  } else {
    console.error("No getRoutesConfig exported from entry-server!");
    process.exit(1);
  }

  console.log(`Prerendering ${routes.length} routes...`);
  
  const isGitGlowRouteUrl = (routeUrl) =>
    routeUrl === '/' ||
    routeUrl === '/404' ||
    routeUrl === '/badges' ||
    routeUrl.startsWith('/badges/') ||
    routeUrl === '/how-it-works' ||
    routeUrl === '/learn' ||
    routeUrl === '/privacy' ||
    routeUrl === '/terms' ||
    routeUrl === '/engine' ||
    routeUrl.startsWith('/blueprints/gitglow');

  for (const route of routes) {
    const url = route.url;
    const seoData = route.seoData;

    try {
      // Await render HTML (using stream rendering to support Suspense)
      const { html: appHtml } = await render(url);
      
      console.log(`Prerendering URL: ${url}`);
      
      let html = template.replace(`<!--app-html-->`, appHtml);

      if (seoData) {
        if (seoData.title) {
          html = html.replace(/<title>.*?<\/title>/, `<title>${seoData.title}</title>`);
          html = html.replace(/<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${seoData.title}"`);
          html = html.replace(/<meta (?:name|property)="twitter:title" content="[^"]*"/, `<meta name="twitter:title" content="${seoData.title}"`);
        }
        if (seoData.description) {
          html = html.replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${seoData.description}"`);
          html = html.replace(/<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${seoData.description}"`);
          html = html.replace(/<meta (?:name|property)="twitter:description" content="[^"]*"/, `<meta name="twitter:description" content="${seoData.description}"`);
        }
        if (seoData.keywords) {
          html = html.replace(/<meta name="keywords" content="[^"]*"/, `<meta name="keywords" content="${seoData.keywords}"`);
        }
        if (seoData.image) {
          html = html.replace(/<meta property="og:image" content="[^"]*"/, `<meta property="og:image" content="${seoData.image}"`);
          html = html.replace(/<meta (?:name|property)="twitter:image" content="[^"]*"/, `<meta name="twitter:image" content="${seoData.image}"`);
        }
        if (seoData.url) {
          html = html.replace(/<link rel="canonical" href="[^"]*"/, `<link rel="canonical" href="${seoData.url}"`);
          html = html.replace(/<meta property="og:url" content="[^"]*"/, `<meta property="og:url" content="${seoData.url}"`);
          html = html.replace(/<meta (?:name|property)="twitter:url" content="[^"]*"/, `<meta name="twitter:url" content="${seoData.url}"`);
        }
        if (seoData.noindex) {
          html = html.replace('</head>', `  <meta name="robots" content="noindex, nofollow" />\n  </head>`);
        }
        if (seoData.schema) {
          html = html.replace('</head>', `  <script type="application/ld+json">\n${JSON.stringify(seoData.schema)}\n  </script>\n  </head>`);
        }
      }

      // Isolate non-GitGlow prerendered HTML into dist/_ayushpaul/ so gitglow.in never serves them as static files
      const relativeOutput = isGitGlowRouteUrl(url)
        ? `dist${url === '/' ? '/index' : url}.html`
        : `dist/_ayushpaul${url}.html`;
      const filePath = path.resolve(__dirname, relativeOutput);
      await fsAsync.mkdir(path.dirname(filePath), { recursive: true });
      await fsAsync.writeFile(filePath, html);
      console.log(`✅ Prerendered ${url} -> ${relativeOutput}`);
    } catch (e) {
      console.error(`❌ Error prerendering ${url}:`, e);
      // Fail on error policy
      process.exit(1);
    }
  }

  // Keep public/sitemap.xml (copied to dist/sitemap.xml by vite build) intact for gitglow.in
  console.log('🎉 SSG build complete!');
  process.exit(0);
}

prerender();
