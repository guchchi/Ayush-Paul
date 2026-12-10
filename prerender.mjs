import fs from 'node:fs';
import fsAsync from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function copyDirRecursive(srcDir, destDir, siteTarget, hostOrigin) {
  if (!fs.existsSync(srcDir)) return;
  await fsAsync.mkdir(destDir, { recursive: true });
  const entries = await fsAsync.readdir(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      await copyDirRecursive(srcPath, destPath, siteTarget, hostOrigin);
    } else if (
      siteTarget === 'portfolio' &&
      (entry.name === 'sitemap.xml' || entry.name === 'robots.txt') &&
      hostOrigin !== 'https://ayushpaul.vercel.app'
    ) {
      const content = await fsAsync.readFile(srcPath, 'utf-8');
      await fsAsync.writeFile(
        destPath,
        content.replaceAll('https://ayushpaul.vercel.app', hostOrigin),
        'utf-8'
      );
    } else {
      await fsAsync.copyFile(srcPath, destPath);
    }
  }
}

async function prerender() {
  const siteTarget = process.env.SITE_TARGET === 'gitglow' ? 'gitglow' : 'portfolio';
  const hostOrigin = (
    process.env.SITE_URL ||
    (siteTarget === 'gitglow' ? 'https://gitglow.in' : 'https://ayushpaul.vercel.app')
  ).replace(/\/+$/, '');

  const distDir = path.resolve(__dirname, 'dist');
  const templatePath = path.resolve(distDir, 'index.html');
  let template;
  try {
    template = await fsAsync.readFile(templatePath, 'utf-8');
  } catch (e) {
    console.error(`Template not found at ${templatePath}. Run 'vite build' first. Error:`, e);
    process.exit(1);
  }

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

  let routes = [];
  if (getRoutesConfig) {
    console.log(`[${siteTarget}] Fetching route configuration and SEO metadata...`);
    routes = await getRoutesConfig();
  } else {
    console.error('No getRoutesConfig exported from entry-server!');
    process.exit(1);
  }

  console.log(`[${siteTarget}] Prerendering ${routes.length} routes for ${hostOrigin}...`);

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

  const normalizeUrl = (target, fallbackUrl) => {
    const val = target || fallbackUrl;
    if (val.startsWith('http://') || val.startsWith('https://')) return val;
    const cleanPath = val.startsWith('/') ? val : `/${val}`;
    return `${hostOrigin}${cleanPath}`;
  };

  for (const route of routes) {
    const url = route.url;
    const seoData = route.seoData;

    try {
      const { html: appHtml, seoData: renderedSeoData } = route.skipSsrBody
        ? { html: '<!--app-html-->', seoData: null }
        : await render(url, { ssrHost: siteTarget });

      const effectiveSeo = seoData
        ? {
            ...renderedSeoData,
            ...seoData,
            schema: seoData.schema || renderedSeoData?.schema,
          }
        : renderedSeoData;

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
          const absImage = escapeAttr(normalizeUrl(effectiveSeo.image, '/og-image.png'));
          html = html.replace(/<meta property="og:image" content="[^"]*"/, `<meta property="og:image" content="${absImage}"`);
          html = html.replace(/<meta (?:name|property)="twitter:image" content="[^"]*"/, `<meta name="twitter:image" content="${absImage}"`);
        }
        const absUrl = escapeAttr(normalizeUrl(effectiveSeo.url, url));
        html = html.replace(/<link rel="canonical" href="[^"]*"/, `<link rel="canonical" href="${absUrl}"`);
        html = html.replace(/<meta property="og:url" content="[^"]*"/, `<meta property="og:url" content="${absUrl}"`);
        html = html.replace(/<meta (?:name|property)="twitter:url" content="[^"]*"/, `<meta name="twitter:url" content="${absUrl}"`);
        html = html.replace(
          /<meta property="og:site_name" content="[^"]*"/,
          `<meta property="og:site_name" content="${siteTarget === 'gitglow' ? 'GitGlow' : 'PaulX'}"`
        );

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

      const targetRel = url === '/' ? 'index.html' : `${url.replace(/^\/+/, '')}.html`;
      const filePath = path.resolve(distDir, targetRel);
      await fsAsync.mkdir(path.dirname(filePath), { recursive: true });
      await fsAsync.writeFile(filePath, html);
      console.log(`✅ [${siteTarget}] Prerendered ${url} -> ${targetRel}`);
    } catch (e) {
      console.error(`❌ Error prerendering ${url}:`, e);
      process.exit(1);
    }
  }

  // Copy isolated site-specific root SEO files (sitemap.xml, robots.txt, manifest.json, llms.txt)
  const sitePublicDir = path.resolve(__dirname, 'sites', siteTarget, 'public');
  await copyDirRecursive(sitePublicDir, distDir, siteTarget, hostOrigin);
  console.log(`✅ [${siteTarget}] Copied site-specific public SEO files from sites/${siteTarget}/public`);

  console.log(`🎉 [${siteTarget}] SSG build complete!`);
  process.exit(0);
}

prerender();
