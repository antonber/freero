// The whole HTML document of a page: <head> (title, description, canonical, robots, Open Graph,
// Twitter card, icons, inlined CSS, JSON-LD) and the shared header, breadcrumbs, FAQ, closing call
// to action and footer around the page's body.
import { abs, APP } from '../lib/site';
import type { PageDef } from '../lib/define';
import { LOGO_MARK_PATHS } from '../lib/brand';
import { DraftBanner, UnderReview } from '../lib/legal';
import { ClosingCta, Container, Faq } from './ui';

export interface DocumentAssets {
  css: string;
  ogImage: string;
  favicon: string;
  appleIcon: string;
  preloadFonts: string[];
}

export interface Crumb {
  name: string;
  path: string;
}

const NAV: Array<{ href: string; label: string }> = [
  { href: '/features', label: 'Features' },
  { href: '/claude', label: 'Claude' },
  { href: '/chatgpt', label: 'ChatGPT' },
  { href: '/agents', label: 'For builders' },
  { href: '/templates', label: 'Templates' },
  { href: '/security', label: 'Security' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/docs', label: 'Docs' },
];

const jsonLdText = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

function Mark({ size }: { size: number }) {
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: LOGO_MARK_PATHS }} />;
}

function NavLinks({ current }: { current: string }) {
  return (
    <ul>
      {NAV.map((n) => (
        <li key={n.href}>
          <a href={n.href} aria-current={current === n.href ? 'page' : undefined}>
            {n.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

function SiteHeader({ current }: { current: string }) {
  return (
    <header className="topbar">
      <Container>
        <div className="topbar__row">
          <a className="brand" href="/" aria-label="Freero home">
            <Mark size={30} />
            <span className="brand__word" aria-hidden="true">
              freero
            </span>
          </a>
          <nav className="nav nav--wide" aria-label="Main">
            <NavLinks current={current} />
          </nav>
          <div className="topbar__actions">
            <a className="topbar__login" href={APP.login} rel="nofollow">
              Log in
            </a>
            <a className="btn btn--primary btn--sm" href={APP.signup} rel="nofollow">
              Start free
            </a>
          </div>
          <details className="menu">
            <summary>
              <span className="visually-hidden">Open the </span>Menu
            </summary>
            <nav className="nav nav--menu" aria-label="Main">
              <NavLinks current={current} />
              <a className="menu__login" href={APP.login} rel="nofollow">
                Log in
              </a>
            </nav>
          </details>
        </div>
      </Container>
    </header>
  );
}

function SiteFooter() {
  const cols: Array<{ title: string; links: Array<[string, string]> }> = [
    {
      title: 'Product',
      links: [
        ['/', 'Overview'],
        ['/features', 'Features'],
        ['/pricing', 'Pricing'],
        ['/security', 'Security'],
        ['/templates', 'Templates'],
        ['/gallery', 'Community templates'],
        ['/use-cases', 'Use cases'],
        ['/open-source', 'Open source'],
        ['/vs', 'Compare'],
        ['/answers', 'Answers'],
        ['/facts', 'Key facts'],
        ['/changelog', 'What’s new'],
        ['/about', 'About'],
      ],
    },
    {
      title: 'Agents',
      links: [
        ['/claude', 'Freero for Claude'],
        ['/chatgpt', 'Freero for ChatGPT'],
        ['/agents', 'Build with agents'],
        ['/integrations', 'Integrations'],
        ['/docs', 'Documentation'],
      ],
    },
    {
      title: 'Your account',
      links: [
        [APP.signup, 'Start free'],
        [APP.login, 'Log in'],
        ['/support', 'Help and support'],
      ],
    },
    {
      title: 'Legal',
      links: [
        ['/privacy', 'Privacy policy'],
        ['/terms', 'Terms of service'],
        ['/acceptable-use', 'Acceptable use'],
        ['/security', 'Security overview'],
        ['/subprocessors', 'Subprocessors'],
        ['/dpa', 'Data processing addendum'],
        ['/accessibility', 'Accessibility'],
      ],
    },
  ];
  return (
    <footer className="footer">
      <Container>
        <div className="footer__grid">
          <div className="footer__brand">
            <a className="brand brand--light" href="/" aria-label="Freero home">
              <Mark size={28} />
              <span className="brand__word" aria-hidden="true">
                freero
              </span>
            </a>
            <p>The whiteboard for teams of people and AI agents. Free, MIT licensed, and yours to host.</p>
          </div>
          {cols.map((c) => (
            <nav key={c.title} className="footer__col" aria-label={c.title}>
              <p className="footer__title">{c.title}</p>
              <ul>
                {c.links.map(([href, label]) => (
                  <li key={href}>
                    <a href={href} rel={href === APP.signup || href === APP.login ? 'nofollow' : undefined}>{label}</a>
                  </li>
                ))}
                {/* Shown by the analytics runtime only where Google Analytics is on (GA_MEASUREMENT_ID): this browser's opt-out, labelled with its state. */}
                {c.title === 'Legal' ? (
                  <li hidden>
                    <button type="button" className="footer__button" data-freero-analytics-toggle="">
                      Turn off analytics
                    </button>
                  </li>
                ) : null}
              </ul>
            </nav>
          ))}
        </div>
        <p className="footer__legal">
          Claude is a trademark of Anthropic. ChatGPT is a trademark of OpenAI. Jira, Linear, GitHub, Cursor, VS Code and other product names are
          trademarks of their respective owners. Freero is an independent open-source project, not affiliated with or endorsed by them.
        </p>
      </Container>
    </footer>
  );
}

/** When the page last changed (its `updated`): readers and the engines that quote it see how fresh it is. */
function Updated({ date }: { date: string }) {
  return (
    <p className="updated">
      Updated <time dateTime={date}>{date}</time>
    </p>
  );
}

function Breadcrumbs({ items, updated }: { items: Crumb[]; updated?: string }) {
  return (
    <div className="crumbs">
      <Container>
        <div className="crumbs__row">
          <nav aria-label="Breadcrumb">
            <ol>
              {items.map((c, i) =>
                i === items.length - 1 ? (
                  <li key={c.path} aria-current="page">
                    {c.name}
                  </li>
                ) : (
                  <li key={c.path}>
                    <a href={c.path}>{c.name}</a>
                  </li>
                ),
              )}
            </ol>
          </nav>
          {updated ? <Updated date={updated} /> : null}
        </div>
      </Container>
    </div>
  );
}

export function Document({ page, pages, assets, crumbs, jsonLd }: { page: PageDef; pages: PageDef[]; assets: DocumentAssets; crumbs: Crumb[]; jsonLd: Record<string, unknown> }) {
  const url = abs(page.path);
  // A legal page is built as a draft; the server makes it indexable once it is in effect.
  // A page under review stays noindex until the operator approves it (and the server keeps it so).
  const indexable = page.index !== false && !page.legal && !page.underReview;
  // Every content page shows its date; a legal article prints its own, and the 404 has none.
  const dated = !page.dateInBody && page.path !== '/404';
  const ogAlt = `${page.sharedOg?.title ?? page.ogTitle ?? page.name}: Freero`;
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{page.title}</title>
        <meta name="description" content={page.description} />
        <link rel="canonical" href={url} />
        <meta name="robots" content={indexable ? 'index, follow, max-image-preview:large' : 'noindex, follow'} />
        <meta name="theme-color" content="#5b3ff0" />
        <link rel="icon" type="image/svg+xml" href={assets.favicon} />
        <link rel="apple-touch-icon" href={assets.appleIcon} />
        {assets.preloadFonts.map((f) => (
          <link key={f} rel="preload" href={f} as="font" type="font/woff2" crossOrigin="anonymous" />
        ))}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Freero" />
        <meta property="og:locale" content="en_US" />
        <meta property="og:title" content={page.title} />
        <meta property="og:description" content={page.description} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={abs(assets.ogImage)} />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={ogAlt} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={page.title} />
        <meta name="twitter:description" content={page.description} />
        <meta name="twitter:image" content={abs(assets.ogImage)} />
        <meta name="twitter:image:alt" content={ogAlt} />
        <style dangerouslySetInnerHTML={{ __html: assets.css }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(jsonLd) }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <SiteHeader current={page.path} />
        <main id="main" tabIndex={-1}>
          {crumbs.length > 1 ? <Breadcrumbs items={crumbs} updated={dated ? page.updated : undefined} /> : null}
          {page.legal || page.underReview ? (
            <Container>
              {page.legal ? <DraftBanner /> : null}
              {page.underReview ? <UnderReview /> : null}
            </Container>
          ) : null}
          <page.body pages={pages} />
          {page.faq?.length ? <Faq items={page.faq} /> : null}
          {dated && crumbs.length <= 1 ? (
            <Container>
              <Updated date={page.updated} />
            </Container>
          ) : null}
          {page.closingCta === false ? null : <ClosingCta />}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
