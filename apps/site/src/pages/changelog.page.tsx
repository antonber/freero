// /changelog — what's new on freero.app, by day, newest first (lib/changelog.ts), with its Atom feed
// at /changelog.xml. Each entry has its own anchor, which the feed links to.
import { ButtonLink, Hero, Section } from '../components/ui';
import { CHANGES, changeId, kindLabel, newestChange, type Change } from '../lib/changelog';
import { definePage } from '../lib/define';
import { APP } from '../lib/site';

const days = [...new Set(CHANGES.map((c) => c.date))].sort().reverse();
const dayLabel = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

function Entry({ c }: { c: Change }) {
  return (
    <article className="change" id={changeId(c)}>
      <h3>
        <span className={`change__kind change__kind--${c.kind}`}>{kindLabel(c.kind)}</span> {c.title}
      </h3>
      <p>{c.body}</p>
      {c.href || c.suggested ? (
        <p className="change__more">
          {c.suggested ? 'Suggested by someone using Freero. ' : null}
          {c.href ? <a href={c.href}>{c.href === APP.ideas ? 'See the ideas board' : c.href.startsWith(`${APP.ideas}?`) ? 'See the idea' : 'Read more'}</a> : null}
        </p>
      ) : null}
    </article>
  );
}

export default definePage({
  path: '/changelog',
  name: 'What’s new',
  title: 'What’s new in Freero: changelog and product updates',
  description: 'New features, improvements and fixes on Freero, the free collaborative whiteboard, newest first. Follow along with the Atom feed.',
  updated: newestChange(),
  sitemap: 'pages',
  body: () => (
    <>
      <Hero
        kicker="Changelog"
        title="What’s new in Freero"
        lead="New features, improvements and fixes as they go live on freero.app. Many start as ideas people suggest and vote for."
        actions={
          <>
            <ButtonLink href={APP.ideas}>Suggest an idea</ButtonLink>
            <ButtonLink href="/changelog.xml" variant="secondary">
              Follow the feed
            </ButtonLink>
          </>
        }
      />
      {days.map((d, i) => (
        <Section key={d} id={`d-${d}`} title={<time dateTime={d}>{dayLabel(d)}</time>} tone={i % 2 ? 'tint' : 'plain'} narrow>
          {CHANGES.filter((c) => c.date === d).map((c) => (
            <Entry key={changeId(c)} c={c} />
          ))}
        </Section>
      ))}
      <Section id="try" title="Try it on a board" narrow>
        <p>Everything here is free for everyone, on freero.app and on your own server.</p>
        <ButtonLink href={APP.signup} rel="nofollow">
          Start free
        </ButtonLink>
      </Section>
    </>
  ),
});
