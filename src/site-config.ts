import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface OneoraSiteConfig {
  SITE_URL: string;
  SITE_NAME: string;
  TAGLINE: string;
  AUTHOR: string;
  CONTACT_EMAIL: string;
  ADSENSE_PUBLISHER_ID: string;
  API_BASE: string;
}

const DEFAULT_CONFIG: OneoraSiteConfig = {
  SITE_URL: 'https://oneora.app',
  SITE_NAME: 'ONEORA',
  TAGLINE: 'One App, More Possibilities',
  AUTHOR: 'ONEORA',
  CONTACT_EMAIL: 'support@oneora.app',
  ADSENSE_PUBLISHER_ID: 'pub-0000000000000000',
  API_BASE: 'https://oneora.app',
};

function normalizeOrigin(raw: string | undefined, fallback: string): string {
  const clean = String(raw || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/[^/\s]+/i.test(clean)) return clean;
  return fallback;
}

function loadSiteConfig(): OneoraSiteConfig {
  let fileCfg: Partial<OneoraSiteConfig> = {};
  try {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const cfgPath = path.resolve(__dirname, '..', 'site.config.json');
    if (fs.existsSync(cfgPath)) {
      fileCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as Partial<OneoraSiteConfig>;
    }
  } catch {
    fileCfg = {};
  }

  const envSiteUrl = process.env.SITE_URL || process.env.VITE_SITE_URL;
  const siteUrl = normalizeOrigin(envSiteUrl || fileCfg.SITE_URL, DEFAULT_CONFIG.SITE_URL);
  const apiBase = normalizeOrigin(fileCfg.API_BASE || siteUrl, siteUrl);

  return {
    SITE_URL: siteUrl,
    SITE_NAME: String(fileCfg.SITE_NAME || DEFAULT_CONFIG.SITE_NAME).trim() || DEFAULT_CONFIG.SITE_NAME,
    TAGLINE: String(fileCfg.TAGLINE || DEFAULT_CONFIG.TAGLINE).trim() || DEFAULT_CONFIG.TAGLINE,
    AUTHOR: String(fileCfg.AUTHOR || DEFAULT_CONFIG.AUTHOR).trim() || DEFAULT_CONFIG.AUTHOR,
    CONTACT_EMAIL: String(fileCfg.CONTACT_EMAIL || DEFAULT_CONFIG.CONTACT_EMAIL).trim() || DEFAULT_CONFIG.CONTACT_EMAIL,
    ADSENSE_PUBLISHER_ID:
      String(fileCfg.ADSENSE_PUBLISHER_ID || DEFAULT_CONFIG.ADSENSE_PUBLISHER_ID).trim() ||
      DEFAULT_CONFIG.ADSENSE_PUBLISHER_ID,
    API_BASE: apiBase,
  };
}

export const SITE_CONFIG: OneoraSiteConfig = loadSiteConfig();
export const SITE_URL: string = SITE_CONFIG.SITE_URL;
