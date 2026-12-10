// The built site, checked the way search engines and visitors meet it: one real build into a temp
// directory, served under a real origin (the substitution modules/site does).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { INTEGRATIONS } from '@freero/shared';
import { buildSite, SITE_PREFIXES } from './build';
import { MatrixSection } from './lib/answers';
import { CHANGES, changeId } from './lib/changelog';
import { defineComparison, type ComparisonDef } from './lib/compare';
import type { PageDef } from './lib/define';
import { MCP_PROMPTS, MCP_TOOLS } from './lib/mcp';
import { DISALLOWED } from './lib/seo';
import { APP, docsUrl, ORIGIN } from './lib/site';
import { CATEGORY_PAGE_SIZE, categoryPath, SITE_CATEGORIES, type SiteCategory } from './lib/templateCategories';
import { readTemplateDates, stampTemplateDates, unstampedTemplates } from './lib/templateDates';
import { SITE_TEMPLATES } from './lib/templates';

const HOST = 'https://whiteboard.example.com';
let dist = '';
let pages: PageDef[] = [];
const html = new Map<string, string>();
let manifest: { pages: Array<{ path: string; file: string }>; files: Array<{ path: string; file: string }> };
const served = (file: string) => fs.readFileSync(path.join(dist, file), 'utf8').split(ORIGIN).join(HOST);

beforeAll(async () => {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'freero-site-'));
  pages = (await buildSite(dist)).pages;
  manifest = JSON.parse(fs.readFileSync(path.join(dist, 'manifest.json'), 'utf8'));
  for (const p of manifest.pages) html.set(p.path, served(p.file));
}, 60_000);

const indexable = () => pages.filter((p) => p.index !== false);
/** The pages a crawler may index as built: their robots meta says index (a legal draft, a 404 or an unpublished comparison doesn't). */
const builtIndexable = () => pages.filter((p) => p.path !== '/404' && /<meta name="robots" content="index[,"]/.test(html.get(p.path) ?? ''));
const attr = (doc: string, re: RegExp) => [...doc.matchAll(re)].map((m) => m[1].replace(/&amp;/g, '&'));
const jsonLd = (doc: string) => attr(doc, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map((s) => JSON.parse(s) as { '@graph': Array<Record<string, unknown>> });
const text = (doc: string) => doc.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, '’').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

describe('every page as a search result', () => {
  it('a duplicate or over-long title or description, or a missing or second h1, never ships', () => {
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const p of pages) {
      expect(p.title.length, p.path).toBeLessThanOrEqual(60);
      expect(p.description.length, p.path).toBeLessThanOrEqual(155);
      expect(titles.has(p.title), `duplicate title ${p.title}`).toBe(false);
      expect(descriptions.has(p.description), `duplicate description on ${p.path}`).toBe(false);
      titles.add(p.title);
      descriptions.add(p.description);
      const doc = p.path === '/404' ? served('404.html') : html.get(p.path)!;
      expect(doc.match(/<h1[ >]/g)?.length, `${p.path} h1 count`).toBe(1);
    }
  });

  it('canonical, Open Graph and Twitter URLs point at this deployment’s own page and image, never the build placeholder', () => {
    for (const [p, doc] of html) {
      expect(doc.includes('origin.freero.invalid'), p).toBe(false);
      expect(attr(doc, /<link rel="canonical" href="([^"]+)"/g), p).toEqual([`${HOST}${p === '/' ? '/' : p}`]);
      expect(attr(doc, /<meta property="og:url" content="([^"]+)"/g), p).toEqual([`${HOST}${p === '/' ? '/' : p}`]);
      const [og] = attr(doc, /<meta property="og:image" content="([^"]+)"/g);
      expect(og?.startsWith(`${HOST}/_site/og/`), p).toBe(true);
      expect(fs.existsSync(path.join(dist, og.slice(HOST.length))), `${p}: ${og} missing`).toBe(true);
      expect(attr(doc, /<meta name="twitter:image" content="([^"]+)"/g), p).toEqual([og]);
    }
  });

  it('structured data parses, has breadcrumbs on every inner page, and its FAQ answers are the ones on the page', () => {
    for (const p of pages.filter((p) => p.path !== '/404')) {
      const doc = html.get(p.path)!;
      const graph = jsonLd(doc).flatMap((d) => d['@graph']);
      const types = graph.map((n) => n['@type']);
      expect(types, p.path).toEqual(expect.arrayContaining(['Organization', 'WebSite', 'WebPage']));
      if (p.path !== '/') {
        const crumbs = graph.find((n) => n['@type'] === 'BreadcrumbList') as { itemListElement: Array<{ item: string }> } | undefined;
        expect(crumbs?.itemListElement.at(-1)?.item, p.path).toBe(`${HOST}${p.path}`);
      }
      const faq = graph.find((n) => n['@type'] === 'FAQPage') as { mainEntity: Array<{ name: string; acceptedAnswer: { text: string } }> } | undefined;
      expect(!!faq, `${p.path} FAQPage`).toBe(!!p.faq?.length);
      const visible = text(doc);
      for (const q of faq?.mainEntity ?? []) {
        expect(visible.includes(q.name), `${p.path}: question not on the page: ${q.name}`).toBe(true);
        expect(visible.includes(q.acceptedAnswer.text), `${p.path}: answer not on the page: ${q.name}`).toBe(true);
      }
    }
  });

  it('every page shows when it was last updated, and its structured data carries the same date, so a quoted page can’t look fresher or staler than it is', () => {
    for (const p of pages.filter((p) => p.path !== '/404')) {
      const doc = html.get(p.path)!;
      const shown = p.dateInBody ? `Last updated ${p.updated}` : `Updated <time dateTime="${p.updated}">${p.updated}</time>`;
      expect(doc.includes(shown), `${p.path} doesn’t show ${shown}`).toBe(true);
      const webPage = jsonLd(doc)
        .flatMap((d) => d['@graph'])
        .find((n) => n['@type'] === 'WebPage');
      expect(webPage?.dateModified, p.path).toBe(p.updated);
    }
  });

  it('the limits the site quotes (pricing, key facts, answers) are the server’s own defaults', () => {
    const config = fs.readFileSync(path.resolve(__dirname, '../../server/src/platform/config.ts'), 'utf8');
    const intDefault = (name: string) => Number(new RegExp(`int\\('${name}', (\\d+)`).exec(config)?.[1]);
    const boards = intDefault('MAX_BOARDS_PER_USER').toLocaleString('en-US');
    const uploadGb = intDefault('UPLOAD_QUOTA_MB') / 1024;
    const perMinute = /apiCredential: '(\d+)\/1m'/.exec(config)?.[1];
    expect(boards).toMatch(/\d/);
    expect(perMinute).toBeTruthy();
    const pricing = text(html.get('/pricing')!);
    expect(pricing).toContain(`${boards} per account`);
    expect(pricing).toContain(`${uploadGb} GB per account`);
    expect(pricing).toContain(`${perMinute} per minute per token or connected app`);
    const facts = text(html.get('/facts')!);
    expect(facts).toContain(`${boards} boards per account, ${uploadGb} GB of uploads per account and ${perMinute} API or MCP requests per minute`);
    for (const p of pages.filter((p) => p.path.startsWith('/answers/'))) {
      const quoted = [...text(html.get(p.path)!).matchAll(/([\d,]+) boards per account/g)].map((m) => m[1]);
      for (const q of quoted) expect(q, `${p.path} quotes ${q} boards per account`).toBe(boards);
    }
  });

  it('the home page and pricing describe Freero as free software for the web', () => {
    for (const p of ['/', '/pricing']) {
      const app = jsonLd(html.get(p)!)
        .flatMap((d) => d['@graph'])
        .find((n) => n['@type'] === 'SoftwareApplication') as { operatingSystem: string; offers: { price: string } } | undefined;
      expect(app?.operatingSystem, p).toBe('Web');
      expect(app?.offers.price, p).toBe('0');
    }
  });
});

describe('crawling', () => {
  const sitemapUrls = () =>
    manifest.files
      .filter((f) => /^\/sitemap-.+\.xml$/.test(f.path))
      .flatMap((f) => attr(served(f.file), /<loc>([^<]+)<\/loc>/g));

  it('the sitemaps list exactly the pages built indexable, never one that says noindex (a draft of the terms, an unpublished comparison), and the index lists every sitemap', () => {
    expect(builtIndexable().length).toBeGreaterThan(100);
    expect(sitemapUrls().sort()).toEqual(builtIndexable().map((p) => `${HOST}${p.path === '/' ? '/' : p.path}`).sort());
    const index = attr(served('sitemap.xml'), /<loc>([^<]+)<\/loc>/g);
    expect(index.sort()).toEqual(manifest.files.filter((f) => /^\/sitemap-.+\.xml$/.test(f.path)).map((f) => `${HOST}${f.path}`).sort());
  });

  it('noindex pages (404, unpublished comparisons) say so and are linked from no indexable page', () => {
    const hidden = pages.filter((p) => p.index === false && p.path !== '/404');
    expect(hidden.length).toBeGreaterThan(0);
    for (const p of hidden) expect(html.get(p.path)!.includes('<meta name="robots" content="noindex, follow"/>'), p.path).toBe(true);
    for (const p of indexable()) {
      const hrefs = attr(html.get(p.path)!, /href="([^"]+)"/g);
      for (const h of hidden) expect(hrefs.some((x) => x === h.path || x === `${HOST}${h.path}`), `${p.path} links to ${h.path}`).toBe(false);
    }
  });

  /** Google's robots.txt matching: longest matching rule wins, Allow wins a tie; `$` anchors the end. */
  const blocked = (robots: string, p: string) => {
    const rules = [...robots.matchAll(/^(Allow|Disallow):\s*(\S+)$/gm)].map((m) => ({ allow: m[1] === 'Allow', pat: m[2] }));
    const matches = (pat: string) => new RegExp(`^${pat.replace(/[.*+?^${}()|[\]\\]/g, (c) => (c === '*' ? '.*' : c === '$' ? c : `\\${c}`)).replace(/\\\$$/, '$')}`).test(p);
    const hit = rules.filter((r) => matches(r.pat)).sort((a, b) => b.pat.length - a.pat.length || Number(b.allow) - Number(a.allow))[0];
    return !!hit && !hit.allow;
  };

  it('robots.txt keeps crawlers out of the app, boards, invites and the API but never blocks a marketing page', () => {
    const robots = served('robots.txt');
    for (const p of indexable()) expect(blocked(robots, p.path), `${p.path} is blocked`).toBe(false);
    for (const app of ['/app', '/board/abc', '/doc/abc', '/embed/board/abc', '/api/v1/me', '/mcp', '/login', '/signup', '/invite/tok', '/oauth/authorize', '/settings', '/apps', '/apps/claude'])
      expect(blocked(robots, app), `${app} is crawlable`).toBe(true);
    expect(robots).toContain(`Sitemap: ${HOST}/sitemap.xml`);
  });

  it('a marketing page never takes over a route of the web app', () => {
    const appTsx = fs.readFileSync(path.resolve(__dirname, '../../web/src/app/App.tsx'), 'utf8');
    const appRoutes = attr(appTsx, /path="([^"]+)"/g).filter((r) => r !== '/' && r !== '*');
    expect(appRoutes.length).toBeGreaterThan(10);
    const firstSegment = (r: string) => `/${r.split('/')[1]}`;
    for (const p of pages) {
      if (p.path === '/') continue;
      for (const r of appRoutes) expect(firstSegment(p.path) === firstSegment(r), `${p.path} collides with the app's ${r}`).toBe(false);
    }
    for (const prefix of SITE_PREFIXES) for (const r of appRoutes) expect(`${r}/`.startsWith(prefix), `${prefix} covers ${r}`).toBe(false);
  });
});

describe('pages work without JavaScript', () => {
  it('no page runs a script or loads anything from another origin', () => {
    for (const [p, doc] of html) {
      expect(/<script(?![^>]*type="application\/ld\+json")/.test(doc), `${p} ships a script`).toBe(false);
      for (const src of attr(doc, /(?:src|srcSet|srcset)="([^"]+)"/g).flatMap((s) => s.split(',').map((x) => x.trim().split(' ')[0])))
        expect(src.startsWith('/'), `${p} loads ${src}`).toBe(true);
      for (const l of attr(doc, /<link[^>]+href="([^"]+)"/g)) expect(l.startsWith('/') || l.startsWith(HOST), `${p} links a resource at ${l}`).toBe(true);
      expect(/@import|url\(https?:/.test(doc), `${p} pulls CSS from elsewhere`).toBe(false);
    }
  });

  it('every design token the site’s CSS uses is defined, so buttons and sections keep their colours when the app’s tokens.css is reorganised', () => {
    const css = /<style>([\s\S]*?)<\/style>/.exec(html.get('/')!)![1];
    const defined = new Set(attr(css, /(--fr-[\w-]+)\s*:/g));
    const used = new Set(attr(css, /var\((--fr-[\w-]+)/g));
    expect(used.size).toBeGreaterThan(10);
    expect([...used].filter((v) => !defined.has(v))).toEqual([]);
  });

  it('every image has alt text and its size, so the layout doesn’t jump', () => {
    for (const [p, doc] of html)
      for (const img of doc.match(/<img [^>]+>/g) ?? []) {
        expect(/ alt="[^"]+"/.test(img), `${p}: ${img.slice(0, 80)}`).toBe(true);
        expect(/ width="\d+"/.test(img) && / height="\d+"/.test(img), `${p}: no size on ${img.slice(0, 80)}`).toBe(true);
      }
  });

  it('no internal link is broken: each goes to a page, an anchor on it, a built file or an app route', () => {
    // App routes the site links to: its fixed pages, and each catalog entry's connect step in Apps & agents.
    const appPaths = new Set<string>([...Object.values(APP), '/api/v1/openapi.json', ...INTEGRATIONS.map((i) => `${APP.apps}/${i.id}`)]);
    for (const [p, doc] of html) {
      for (const href of attr(doc, /<a [^>]*href="([^"]+)"/g)) {
        if (/^(https?:|mailto:)/.test(href) && !href.startsWith(HOST)) continue;
        const local = href.startsWith(HOST) ? href.slice(HOST.length) || '/' : href;
        const [route, hash] = local.split('#');
        const target = route === '' ? p : route;
        // An app route may carry a query (sign up, then go on: /signup?next=…).
        if (appPaths.has(target.split('?')[0])) continue;
        const page = html.get(target);
        if (!page) {
          expect(fs.existsSync(path.join(dist, target)), `${p} links to missing ${href}`).toBe(true);
          continue;
        }
        if (hash) expect(page.includes(`id="${hash}"`), `${p} links to missing anchor ${href}`).toBe(true);
      }
    }
  });
});

describe('links people follow', () => {
  const hrefsOf = (doc: string) => attr(doc, /<a [^>]*href="([^"]+)"/g);
  const local = (href: string) => (href.startsWith(HOST) ? href.slice(HOST.length) || '/' : href).split('#')[0];

  it('every indexable page can be reached by following links from the home page, so none is an orphan', () => {
    const seen = new Set<string>(['/']);
    const queue = ['/'];
    while (queue.length) {
      for (const href of hrefsOf(html.get(queue.shift()!)!)) {
        const target = local(href);
        const page = pages.find((p) => p.path === target);
        if (!page || page.index === false || seen.has(target)) continue;
        seen.add(target);
        queue.push(target);
      }
    }
    for (const p of indexable()) expect(seen.has(p.path), `${p.path} is linked from no page reachable from /`).toBe(true);
  });

  it('a link into the source repository (a comparison’s Freero citation, a guide) names a file that still exists', () => {
    const prefix = docsUrl('');
    const repoRoot = path.resolve(__dirname, '../../..');
    let checked = 0;
    for (const [p, doc] of html)
      for (const href of hrefsOf(doc).filter((h) => h.startsWith(prefix))) {
        const file = href.slice(prefix.length).split('#')[0];
        expect(fs.existsSync(path.join(repoRoot, file)), `${p} cites ${file}, which isn’t in the repository`).toBe(true);
        checked++;
      }
    expect(checked).toBeGreaterThan(0);
  });
});

describe('IndexNow submissions (scripts/indexnow.mjs)', () => {
  type IndexNow = {
    sitemapUrls: (read: (url: string) => Promise<string>, sitemap: string, o?: { since?: string | null }) => Promise<string[]>;
    indexNowRequests: (site: string, key: string, urls: string[]) => { bodies: Array<{ host: string; key: string; keyLocation: string; urlList: string[] }>; skipped: string[] };
  };
  const lib = () => import(pathToFileURL(path.resolve(__dirname, '../../../scripts/lib/indexnow.mjs')).href) as Promise<IndexNow>;
  /** The built sitemaps as the live server serves them. */
  const read = async (url: string) => served(url.slice(HOST.length).slice(1));

  it('submits exactly the pages the sitemaps list, all of them on this host with the key file it serves, and --since only those changed since that day', async () => {
    const { sitemapUrls, indexNowRequests } = await lib();
    const all = await sitemapUrls(read, `${HOST}/sitemap.xml`);
    expect(all).toEqual(builtIndexable().map((p) => `${HOST}${p.path === '/' ? '/' : p.path}`).sort());
    const { bodies, skipped } = indexNowRequests(HOST, 'a1b2c3d4e5f6a7b8', [...all, 'https://elsewhere.example.com/page']);
    expect(skipped).toEqual(['https://elsewhere.example.com/page']);
    expect(bodies.flatMap((b) => b.urlList)).toEqual(all);
    expect(bodies.every((b) => b.host === new URL(HOST).host && b.keyLocation === `${HOST}/a1b2c3d4e5f6a7b8.txt` && b.urlList.length <= 10_000)).toBe(true);
    const newest = builtIndexable().map((p) => p.updated).sort().at(-1)!;
    const changed = await sitemapUrls(read, `${HOST}/sitemap.xml`, { since: newest });
    expect(changed.length).toBeGreaterThan(0);
    expect(changed).toEqual(builtIndexable().filter((p) => p.updated >= newest).map((p) => `${HOST}${p.path === '/' ? '/' : p.path}`).sort());
  });
});

describe('what’s new (/changelog and its feed)', () => {
  it('the feed carries every entry, newest first, each linking to its own entry on the page on this host, and the page is dated by its newest entry', () => {
    const feed = served('changelog.xml');
    expect(manifest.files.find((f) => f.path === '/changelog.xml')?.file).toBe('changelog.xml');
    const links = attr(feed, /<entry>[\s\S]*?<link rel="alternate" type="text\/html" href="([^"]+)"/g);
    const dates = attr(feed, /<entry>[\s\S]*?<updated>([^<]+)<\/updated>/g);
    expect(links).toHaveLength(CHANGES.length);
    expect(dates).toEqual([...dates].sort().reverse());
    const page = html.get('/changelog')!;
    for (const link of links) {
      expect(link.startsWith(`${HOST}/changelog#`), link).toBe(true);
      expect(page.includes(`id="${link.split('#')[1]}"`), `${link} has no entry on /changelog`).toBe(true);
    }
    expect(new Set(CHANGES.map(changeId)).size, 'two entries share an anchor').toBe(CHANGES.length);
    const newest = CHANGES.map((c) => c.date).sort().at(-1);
    expect(pages.find((p) => p.path === '/changelog')?.updated).toBe(newest);
  });
});

describe('what agents read (/llms.txt, /agents)', () => {
  const file = (p: string) => manifest.files.find((f) => f.path === p);

  it('llms.txt and llms-full.txt give an agent this deployment’s own MCP endpoint, its sign-in metadata and the Connect page, never the build placeholder', () => {
    for (const p of ['/llms.txt', '/llms-full.txt']) {
      const f = file(p);
      expect(f, `${p} is not in the manifest`).toBeTruthy();
      const txt = served(f!.file);
      expect(/^# Freero\n\n> \S/.test(txt), `${p} is not an llms.txt (H1, then a summary)`).toBe(true);
      expect(txt.includes(ORIGIN), p).toBe(false);
      for (const must of [`${HOST}/mcp`, `${HOST}/.well-known/oauth-protected-resource/mcp`, `${HOST}/api/oauth/register`, `${HOST}${APP.connect}`])
        expect(txt.includes(must), `${p} doesn’t say ${must}`).toBe(true);
      for (const [name] of MCP_TOOLS) expect(txt.includes(`\`${name}\``), `${p} leaves out ${name}`).toBe(true);
      // Served through the same token filling as the pages: an operator's fact would arrive as HTML here.
      expect(/\[\[freero-legal:|<span|<a href/.test(txt), `${p} carries HTML or a legal token`).toBe(false);
    }
  });

  it('the tools and prompts the site lists are exactly the ones the MCP server offers the model: none missing, none made up', () => {
    // Read from the server's source (the site has no server dependency); a tool only the live
    // view calls (`visibility: ['app']`) is not offered to the model, so it isn't listed.
    const src = (f: string) => fs.readFileSync(path.resolve(__dirname, '../../server/src/modules/mcp', f), 'utf8');
    const blocks = src('tools.ts').split(/\n\s*tool\(\{/).slice(1);
    const serverTools = blocks.filter((b) => !/visibility: \[\s*'app'\s*\]/.test(b.split(/\n\s*async run\(/)[0])).map((b) => /name: '([a-z_]+)'/.exec(b)?.[1]);
    const serverPrompts = attr(src('prompts.ts'), /\n\s{4}name: '([a-z_]+)'/g);
    expect(serverTools.length).toBeGreaterThan(10);
    expect(MCP_TOOLS.map(([n]) => n).sort(), 'apps/site/src/lib/mcp.ts MCP_TOOLS is out of step with the MCP server’s tools.ts').toEqual([...serverTools].sort());
    expect(MCP_PROMPTS.map(([n]) => n).sort(), 'apps/site/src/lib/mcp.ts MCP_PROMPTS is out of step with the MCP server’s prompts.ts').toEqual([...serverPrompts].sort());
  });
});

describe('template pages', () => {
  /** A category's listing: its page and the numbered pages reached from it by its page links. */
  const listingOf = (c: SiteCategory) => {
    const first = categoryPath(c);
    const seen = new Set([first]);
    const queue = [first];
    while (queue.length)
      for (const href of attr(html.get(queue.shift()!) ?? '', /<a [^>]*href="([^"]+)"/g))
        if (/^\/\d+$/.test(href.slice(first.length)) && href.startsWith(first) && !seen.has(href)) {
          seen.add(href);
          queue.push(href);
        }
    return [...seen].map((p) => html.get(p) ?? '');
  };

  it('every template in the app’s catalog gets a page in the templates sitemap, is listed by each of its categories, sits under its category in the breadcrumbs and has its own preview drawn as an SVG file', () => {
    const inSitemap = attr(served('sitemap-templates.xml'), /<loc>([^<]+)<\/loc>/g);
    expect(SITE_TEMPLATES.length).toBeGreaterThan(50);
    const listed = new Map(SITE_CATEGORIES.map((c) => [c.id, listingOf(c).join('\n')]));
    for (const t of SITE_TEMPLATES) {
      const p = `/templates/${t.id}`;
      const doc = html.get(p);
      expect(doc, `${p} has no page`).toBeTruthy();
      expect(inSitemap, `${p} is not in sitemap-templates.xml`).toContain(`${HOST}${p}`);
      for (const c of t.categories) expect(listed.get(c.id)?.includes(`href="${p}"`), `${p} is missing from the ${c.label} pages`).toBe(true);
      const crumbs = jsonLd(doc!)
        .flatMap((d) => d['@graph'])
        .find((n) => n['@type'] === 'BreadcrumbList') as { itemListElement: Array<{ item: string }> };
      const home = SITE_CATEGORIES.find((c) => c.id === t.category.id)!;
      expect(crumbs.itemListElement.map((i) => i.item.slice(HOST.length) || '/'), p).toEqual(['/', '/templates', categoryPath(home), p]);
      const [preview] = attr(doc!, /<img class="tpl-preview" src="([^"]+)"/g);
      const svg = fs.readFileSync(path.join(dist, preview), 'utf8');
      expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'), `${p}: ${preview} is not a standalone SVG`).toBe(true);
      expect(text(doc!).includes(t.hint), `${p} doesn’t say how to use the template`).toBe(true);
    }
  });

  it('listing pages stay light as the catalog grows: the hub shows a few previews per category, and a long category continues on numbered pages', () => {
    const hubImages = html.get('/templates')!.match(/<img /g)?.length ?? 0;
    expect(hubImages).toBeLessThanOrEqual(SITE_CATEGORIES.length * 6);
    expect(SITE_CATEGORIES.some((c) => listingOf(c).length > 1), 'no category is long enough to have a second page').toBe(true);
    for (const c of SITE_CATEGORIES)
      for (const doc of listingOf(c)) expect(doc.match(/<li class="tpl-card">/g)?.length ?? 0, categoryPath(c)).toBeLessThanOrEqual(CATEGORY_PAGE_SIZE);
  });

  it('a template whose page changed has a new date (npm run templates:dates), and the sitemap gives each template page its own date and a listing page its newest template’s, so a new template isn’t dated with the rest', () => {
    const dates = readTemplateDates();
    expect(unstampedTemplates(SITE_TEMPLATES, dates), 'templates new or changed since templateDates.json was stamped: run npm run templates:dates').toEqual([]);
    const lastmod = new Map([...served('sitemap-templates.xml').matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1], m[2]]));
    const newest = SITE_TEMPLATES.reduce((n, t) => (dates[t.id].updated > n ? dates[t.id].updated : n), '');
    const fresh = SITE_TEMPLATES.find((t) => dates[t.id].updated === newest)!;
    const stale = SITE_TEMPLATES.find((t) => dates[t.id].updated < newest)!;
    const at = (p: string) => lastmod.get(`${HOST}${p}`);
    expect(at(`/templates/${fresh.id}`)).toBe(newest);
    expect(at(`/templates/${stale.id}`)! < newest, `/templates/${stale.id} took the newest template’s date`).toBe(true);
    const home = SITE_CATEGORIES.find((c) => c.id === fresh.category.id)!;
    const page = Math.floor(home.templates.findIndex((t) => t.id === fresh.id) / CATEGORY_PAGE_SIZE) + 1;
    expect(at(categoryPath(home, page))).toBe(newest);
    expect(at('/templates')).toBe(newest);
  });

  it('stamping dates only the templates whose page content changed (or that are new) and drops removed ones', () => {
    const [a, b, gone] = SITE_TEMPLATES;
    const before = stampTemplateDates([a, b, gone], {}, '2026-01-01');
    const edited = { ...b, hint: `${b.hint} Then share it.` };
    const after = stampTemplateDates([a, edited, SITE_TEMPLATES[3]], before, '2026-02-02');
    expect(after[a.id]).toEqual(before[a.id]);
    expect(after[b.id].updated).toBe('2026-02-02');
    expect(after[SITE_TEMPLATES[3].id].updated).toBe('2026-02-02');
    expect(gone.id in after).toBe(false);
  });

  it('“Use this template” signs up and then opens a new board with that template (the app’s /app?template=<id>)', () => {
    const appTsx = fs.readFileSync(path.resolve(__dirname, '../../web/src/app/App.tsx'), 'utf8');
    expect(appTsx).toContain(`path="${APP.boards}"`);
    // The dashboard turns ?template= into a new board opened with it; the templates feature fills it.
    expect(fs.readFileSync(path.resolve(__dirname, '../../web/src/app/pages/dashboard/DashboardPage.tsx'), 'utf8')).toContain("params.get('template')");
    expect(fs.readFileSync(path.resolve(__dirname, '../../web/src/features/templates/commands.ts'), 'utf8')).toContain("urlParam: 'template'");
    for (const t of SITE_TEMPLATES) {
      const doc = html.get(`/templates/${t.id}`)!;
      const use = attr(doc, /<a class="btn btn--primary" href="([^"]+)"[^>]*>Use this template<\/a>/g);
      expect(use.length, `/templates/${t.id} has no Use this template button`).toBeGreaterThan(0);
      const url = new URL(use[0], HOST);
      expect(url.pathname).toBe(APP.signup);
      expect(url.searchParams.get('next')).toBe(`${APP.boards}?template=${t.id}`);
    }
  });
});

describe('comparison pages', () => {
  const base: ComparisonDef = {
    slug: 'someone',
    competitor: 'Someone',
    checked: '2026-10-28',
    published: true,
    title: 't',
    description: 'd',
    summary: 's',
    competitorStronger: [],
    freeroStronger: [],
    sources: [{ id: 'S1', title: 'Pricing page', url: 'https://example.com/pricing', checked: '2026-10-28' }],
    rows: [{ capability: 'SSO', competitor: { verdict: 'paid', sources: ['S1'] }, freero: { verdict: 'yes', ref: 'docs/configuration.md' } }],
  };

  it('a comparison can’t be published with a claim about the competitor that is unverified or has no source', () => {
    expect(() => defineComparison(base)).not.toThrow();
    expect(() => defineComparison({ ...base, rows: [{ ...base.rows[0], competitor: { verdict: 'unverified', sources: [] } }] })).toThrow(/not verified/);
    expect(() => defineComparison({ ...base, rows: [{ ...base.rows[0], competitor: { verdict: 'no', sources: [] } }] })).toThrow(/no source/);
    expect(() => defineComparison({ ...base, rows: [{ ...base.rows[0], competitor: { verdict: 'no', sources: ['S9'] } }] })).toThrow(/unknown source/);
  });

  it('an answer page’s table can’t show a claim its comparison no longer makes, or one from an unpublished comparison', () => {
    const matrix = (product: ComparisonDef, capability: string) => ({
      title: 'm',
      caption: 'c',
      columns: ['SSO'],
      rows: [{ product, cells: [capability] }],
      freero: [{ verdict: 'yes' as const, ref: 'docs/configuration.md' }],
    });
    expect(() => MatrixSection({ matrix: matrix(base, 'SSO') })).not.toThrow();
    expect(() => MatrixSection({ matrix: matrix(base, 'Single sign-on') })).toThrow(/has no row/);
    expect(() => MatrixSection({ matrix: matrix({ ...base, published: false }, 'SSO') })).toThrow(/not published/);
  });
});
