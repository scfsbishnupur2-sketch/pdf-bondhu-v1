#!/usr/bin/env node
/**
 * ONEORA Build-Time Static Website & SEO Generator
 * Single source of truth: site.config.json + src/oneora-seo-catalog.ts
 *
 * Generates into public/ before `vite build` so both dev server and dist/ (Vercel)
 * serve real static files:
 *  - /privacy.html, /terms.html, /about.html, /contact.html, /disclaimer.html
 *  - /tools/<slug>/index.html (all tools in ONEORA_SEO_TOOLS)
 *  - /sitemap.xml, /robots.txt, /ads.txt
 *  - /oneora-seo-directory.js (synced directory payload)
 *  - Syncs SITE_URL into /manifest.json and /oneora-config.js
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_CONFIG } from '../src/site-config.ts';
import {
  ONEORA_CATEGORIES,
  ONEORA_SEO_TOOLS,
  generateSitemapXml,
  renderStaticSitePageHtml,
  renderToolSeoHtml,
} from '../src/oneora-seo-catalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const toolsDir = path.join(publicDir, 'tools');

const siteUrl = SITE_CONFIG.SITE_URL.replace(/\/+$/, '');
const publisherId = SITE_CONFIG.ADSENSE_PUBLISHER_ID || 'pub-0000000000000000';

function writeUtf8(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

// 1. Generate 5 real separate static HTML pages
const staticPages = ['privacy', 'terms', 'about', 'contact', 'disclaimer'];
for (const page of staticPages) {
  const html = renderStaticSitePageHtml(page, siteUrl);
  writeUtf8(path.join(publicDir, `${page}.html`), html);
}

// 2. Generate static prerendered SEO HTML page for every tool (/tools/<slug>/index.html)
const validSlugs = new Set(ONEORA_SEO_TOOLS.map((t) => t.slug));
if (fs.existsSync(toolsDir)) {
  for (const entry of fs.readdirSync(toolsDir, { withFileTypes: true })) {
    if (entry.isDirectory() && !validSlugs.has(entry.name)) {
      fs.rmSync(path.join(toolsDir, entry.name), { recursive: true, force: true });
    }
  }
}

for (const tool of ONEORA_SEO_TOOLS) {
  const html = renderToolSeoHtml(tool, siteUrl);
  writeUtf8(path.join(toolsDir, tool.slug, 'index.html'), html);
}

// 3. Generate sitemap.xml from the exact same tool list and static pages
writeUtf8(path.join(publicDir, 'sitemap.xml'), generateSitemapXml(siteUrl));

// 4. Generate robots.txt using SITE_URL
const robotsTxt = [
  'User-agent: *',
  'Allow: /',
  'Disallow: /api/',
  '',
  `Sitemap: ${siteUrl}/sitemap.xml`,
  '',
].join('\n');
writeUtf8(path.join(publicDir, 'robots.txt'), robotsTxt);

// 5. Generate ads.txt placeholder with clear setup instructions
const isPlaceholderPub = publisherId === 'pub-0000000000000000';
const adsTxtLines = [
  `# ONEORA — Authorized Digital Sellers (${siteUrl}/ads.txt)`,
  '#',
  '# HOW TO ACTIVATE GOOGLE ADSENSE / ADMOB:',
  '# 1. Update "ADSENSE_PUBLISHER_ID" in site.config.json with your real Google publisher ID (e.g. pub-1234567890123456).',
  '# 2. Update ADSENSE_CLIENT_ID and ADSENSE_SLOTS (landing, tool, result) in public/oneora-config.js.',
  '# 3. Set ADS_ENABLED = true in public/oneora-config.js when your site is approved by Google AdSense.',
  '# 4. Run `npm run build` — this file will automatically uncomment your live publisher line.',
  '# Docs: https://support.google.com/adsense/answer/7532444',
  '#',
  isPlaceholderPub
    ? `# google.com, ${publisherId}, DIRECT, f08c47fec0942fa0`
    : `google.com, ${publisherId}, DIRECT, f08c47fec0942fa0`,
  '',
];
writeUtf8(path.join(publicDir, 'ads.txt'), adsTxtLines.join('\n'));

// 6. Sync public/manifest.json with SITE_URL (homepage_url) while keeping icons/shortcuts intact
const manifestPath = path.join(publicDir, 'manifest.json');
if (fs.existsSync(manifestPath)) {
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.homepage_url = `${siteUrl}/`;
    writeUtf8(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  } catch (err) {
    console.warn('[StaticSite] Could not update public/manifest.json:', err.message);
  }
}

// 7. Sync SITE_URL constant inside public/oneora-config.js
const configJsPath = path.join(publicDir, 'oneora-config.js');
if (fs.existsSync(configJsPath)) {
  const currentConfig = fs.readFileSync(configJsPath, 'utf8');
  const nextConfig = currentConfig.replace(
    /var SITE_URL = "[^"]*";/,
    `var SITE_URL = ${JSON.stringify(siteUrl)};`
  );
  if (nextConfig !== currentConfig) {
    writeUtf8(configJsPath, nextConfig);
  }
}

// 7b. Sync SITE_URL canonical/OG URLs in public/landing.html if customized in site.config.json
const landingPath = path.join(publicDir, 'landing.html');
if (fs.existsSync(landingPath)) {
  const currentLanding = fs.readFileSync(landingPath, 'utf8');
  const nextLanding = currentLanding
    .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${siteUrl}/" />`)
    .replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${siteUrl}/" />`)
    .replace(/<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${siteUrl}/pwa-512x512.png" />`)
    .replace(/<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="${siteUrl}/pwa-512x512.png" />`)
    .replace(/"url":\s*"https?:\/\/[^"]*"/, `"url": "${siteUrl}/"`);
  if (nextLanding !== currentLanding) {
    writeUtf8(landingPath, nextLanding);
  }
}

// 8. Sync public/oneora-seo-directory.js from the exact same catalog
const directoryPayload = {
  siteUrl,
  categories: ONEORA_CATEGORIES,
  tools: ONEORA_SEO_TOOLS.map((t) => ({
    slug: t.slug,
    toolId: t.toolId,
    sub: t.sub || '',
    cat: t.cat,
    catLabel: t.catLabel,
    name: t.name,
    desc: t.description,
    offline: t.offline,
    phonePreferred: Boolean(t.phonePreferred),
  })),
};
writeUtf8(
  path.join(publicDir, 'oneora-seo-directory.js'),
  `(function(g){\n  g.ONEORA_SEO_DIRECTORY = ${JSON.stringify(directoryPayload)};\n})(window);\n`
);

console.log(
  `[StaticSite] Generated ${staticPages.length} static pages + ${ONEORA_SEO_TOOLS.length} SEO tool pages + sitemap.xml + robots.txt + ads.txt for ${siteUrl}`
);
