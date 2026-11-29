// The marketing site at `/`, `/claude`, `/chatgpt`, `/vs/*`… (apps/site, built to static files).
// Everything else (the app's /app, /board/*, /login…) falls through to the web app. A signed-in
// visitor at `/` goes to their boards at /app; with SITE=false (or no site build) everyone does.
import express, { Router } from 'express';
import type { ServerContext } from '../../platform/context';
import { handle } from '../../platform/http';
import { trackAgentFetch } from '../analytics/index';
import { userFromCookieHeader } from '../auth/index';
import type { SiteLegal } from '@freero/shared';
import { hasPublicGalleryTemplates } from '../gallery/index';
import { aiAgentOf } from './agents';
import { servedSite } from './served';
import { ROBOTS_NO_SITE } from './site';

/** Consolidated integration paths that now live at their dedicated Tier-1 guides. */
const CANONICAL_REDIRECTS: Record<string, string> = {
  '/integrations/claude': '/claude',
  '/integrations/chatgpt': '/chatgpt',
  '/integrations/mcp-client': '/agents',
};

// Mounted at the root: it serves `/`, the marketing pages, robots.txt and the sitemaps.
export const mountPath = '/';

export default function siteRoutes({ config }: ServerContext): Router {
  const r = Router();
  const served = servedSite(config);
  const { site, textFor, sendPage } = served;

  // For the app's sign-up page: the terms people agree to, once they are in effect.
  r.get('/api/site/legal', (_req, res) => {
    const ready = !!site && ['/terms', '/privacy', '/acceptable-use'].every((p) => site.legal.has(p) && site.pages.has(p));
    const body: SiteLegal = {
      legal: ready && config.site.legal.operator ? { operator: config.site.legal.operator, termsUrl: '/terms', privacyUrl: '/privacy', acceptableUseUrl: '/acceptable-use' } : null,
    };
    res.setHeader('Cache-Control', 'no-cache');
    res.json(body);
  });

  // IndexNow (scripts/indexnow.mjs submits this host's URLs after a deploy): the search engine
  // fetches /<key>.txt to check the submitter controls the host. Only when SITE_INDEXNOW_KEY is set.
  const indexNowKey = config.site.indexNowKey;
  if (indexNowKey)
    r.get(`/${indexNowKey}.txt`, (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.type('text/plain').send(indexNowKey);
    });

  r.get(
    '/robots.txt',
    handle(async (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      const robots = site?.files.get('/robots.txt');
      if (!robots) return void res.type('text/plain').send(ROBOTS_NO_SITE);
      let body = textFor(req, '/robots.txt', robots.text);
      const origin = config.publicUrl ?? `${req.protocol}://${req.get('host') ?? 'localhost'}`;
      if (!body.includes('/sitemap-community.xml') && (await hasPublicGalleryTemplates().catch(() => false))) {
        body = `${body.trimEnd()}\nSitemap: ${origin}/sitemap-community.xml\n`;
      }
      res.type('text/plain').send(body);
    }),
  );

  r.get(
    '/',
    handle(async (req, res) => {
      // A signed-in person's home is their boards; the page differs by cookie, so caches must not share it.
      res.setHeader('Vary', 'Cookie');
      if (!site || (await userFromCookieHeader(req.headers.cookie))) {
        res.setHeader('Cache-Control', 'no-store');
        return res.redirect(302, '/app');
      }
      sendPage(req, res, '/', site.pages.get('/')!);
    }),
  );
  if (!site) return r;

  r.use(site.assetsPrefix, express.static(site.assetsDir, { index: false, immutable: true, maxAge: '1y', fallthrough: false }));

  r.get(/.*/, (req, res, next) => {
    const p = req.path;
    const file = site.files.get(p);
    if (file) {
      // /llms.txt and /llms-full.txt are read by agents alone: count who reads them.
      if (p.startsWith('/llms')) trackAgentFetch(aiAgentOf(req.get('user-agent')) ?? 'other', p, 'llms');
      res.setHeader('Cache-Control', 'no-cache');
      return res.type(file.type).send(textFor(req, p, file.text));
    }
    // One URL per page: /claude/ → /claude (the canonical form).
    const trimmed = p.length > 1 && p.endsWith('/') ? p.replace(/\/+$/, '') : p;
    const redirectTarget = CANONICAL_REDIRECTS[trimmed];
    if (redirectTarget) {
      const q = req.originalUrl.indexOf('?');
      return res.redirect(301, redirectTarget + (q >= 0 ? req.originalUrl.slice(q) : ''));
    }
    if (p.length > 1 && p.endsWith('/') && site.pages.has(trimmed)) {
      const q = req.originalUrl.indexOf('?');
      return res.redirect(301, trimmed + (q >= 0 ? req.originalUrl.slice(q) : ''));
    }
    const page = site.pages.get(p);
    if (page !== undefined) return sendPage(req, res, p, page);
    // A page's Markdown copy at its address + .md (the llms.txt convention): /claude.md, /index.md for /.
    if (p.endsWith('.md')) {
      const pagePath = p === '/index.md' ? '/' : p.slice(0, -'.md'.length);
      const raw = site.pages.get(pagePath);
      if (raw !== undefined) return sendPage(req, res, pagePath, raw, 200, { markdownUrl: true });
    }
    if (site.prefixes.some((prefix) => p.startsWith(prefix))) return sendPage(req, res, '404', site.notFound, 404);
    next();
  });
  return r;
}
