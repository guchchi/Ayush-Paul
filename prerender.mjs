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
  
  const sitemapUrls = [];
  const currentDate = new Date().toISOString().split('T')[0];

  const escapeAttr = (value) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const escapeText = (value) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  for (const route of routes) {
    const url = route.url;
    const seoData = route.seoData;
    const isGitGlow = route.ssrHost === 'gitglow';
    const hostOrigin = isGitGlow ? 'https://gitglow.in' : 'https://ayushpaul.in';
    const normalizeUrl = (target) => {
      if (!target) return `${hostOrigin}${url}`;
      if (target.startsWith('http://') || target.startsWith('https://')) return target;
      const cleanPath = target.startsWith('/') ? target : `/${target}`;
      return `${hostOrigin}${cleanPath}`;
    };

    try {
      // Await render HTML (skip SSR body when route must remain private/client-only, e.g. /engine)
      const { html: appHtml, seoData: renderedSeoData } = route.skipSsrBody
        ? { html: '<!--app-html-->', seoData: null }
        : await render(url, { ssrHost: route.ssrHost });

      const effectiveSeo = seoData
        ? {
            ...renderedSeoData,
            ...seoData,
            schema: seoData.schema || renderedSeoData?.schema,
          }
        : renderedSeoData;

      console.log(`Prerendering URL: ${url}${route.outputFile ? ` -> ${route.outputFile}` : ''}`);

      let html = route.skipSsrBody ? template : template.replace(`<!--app-html-->`, appHtml);

      if (effectiveSeo) {
        if (effectiveSeo.title) {
          const safeTitle = escapeText(effectiveSeo.title);
          const safeTitleAttr = escapeAttr(effectiveSeo.title);
          html = html.replace(/<title>.*?<\/title>/, `<title>${safeTitle}</title>`);
          html = html.replace(/<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${safeTitleAttr}"`);
          html = html.replace(/<meta (?:name|property)="twitter:title" content="[^"]*"/, `<meta name="twitter:title" content="${safeTitleAttr}"`);
        }
        if (effectiveSeo.description) {
          const safeDesc = escapeAttr(effectiveSeo.description);
          html = html.replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${safeDesc}"`);
          html = html.replace(/<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${safeDesc}"`);
          html = html.replace(/<meta (?:name|property)="twitter:description" content="[^"]*"/, `<meta name="twitter:description" content="${safeDesc}"`);
        }
        if (effectiveSeo.keywords) {
          html = html.replace(/<meta name="keywords" content="[^"]*"/, `<meta name="keywords" content="${escapeAttr(effectiveSeo.keywords)}"`);
        }
        if (effectiveSeo.image) {
          const absImage = escapeAttr(normalizeUrl(effectiveSeo.image));
          html = html.replace(/<meta property="og:image" content="[^"]*"/, `<meta property="og:image" content="${absImage}"`);
          html = html.replace(/<meta (?:name|property)="twitter:image" content="[^"]*"/, `<meta name="twitter:image" content="${absImage}"`);
        }
        const absUrl = escapeAttr(normalizeUrl(effectiveSeo.url || url));
        html = html.replace(/<link rel="canonical" href="[^"]*"/, `<link rel="canonical" href="${absUrl}"`);
        html = html.replace(/<meta property="og:url" content="[^"]*"/, `<meta property="og:url" content="${absUrl}"`);
        html = html.replace(/<meta (?:name|property)="twitter:url" content="[^"]*"/, `<meta name="twitter:url" content="${absUrl}"`);
        html = html.replace(/<meta property="og:site_name" content="[^"]*"/, `<meta property="og:site_name" content="${isGitGlow ? 'GitGlow' : 'PaulX'}"`);

        const robotsValue = effectiveSeo.noindex ? 'noindex, nofollow' : 'index, follow';
        if (/<meta name="robots" content="[^"]*"/.test(html)) {
          html = html.replace(/<meta name="robots" content="[^"]*"/, `<meta name="robots" content="${robotsValue}"`);
        } else {
          html = html.replace('</head>', `  <meta name="robots" content="${robotsValue}" />\n  </head>`);
        }

        if (effectiveSeo.schema) {
          const safeJson = JSON.stringify(effectiveSeo.schema).replace(/</g, '\\u003c');
          html = html.replace('</head>', `  <script type="application/ld+json">\n${safeJson}\n  </script>\n  </head>`);
        }
      }

      const targetRel = route.outputFile || (url === '/' ? '/home-portfolio.html' : `${url}.html`);
      const cleanRel = targetRel.startsWith('/') ? targetRel.slice(1) : targetRel;
      const filePath = path.resolve(__dirname, 'dist', cleanRel);
      await fsAsync.mkdir(path.dirname(filePath), { recursive: true });
      await fsAsync.writeFile(filePath, html);
      console.log(`✅ Prerendered ${url} -> ${cleanRel}`);
      
      // Add to sitemap
      sitemapUrls.push(`
  <url>
    <loc>https://ayushpaul.in${url}</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>${url === '/' ? 'daily' : 'weekly'}</changefreq>
    <priority>${url === '/' ? '1.0' : '0.8'}</priority>
  </url>`);
    } catch (e) {
      console.error(`❌ Error prerendering ${url}:`, e);
      // Fail on error policy
      process.exit(1);
    }
  }

  // Remove generic dist/index.html so Vercel filesystem precedence never serves the wrong host's homepage at '/'
  try {
    await fsAsync.unlink(templatePath);
  } catch {
    // Ignore if already removed
  }

  // Keep public/sitemap.xml (copied to dist/sitemap.xml by vite build) intact for gitglow.in
  console.log('🎉 SSG build complete!');
  process.exit(0);
}

prerender();
