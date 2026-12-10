// What's new on freero.app, for the people who use it: one entry per change they can notice, newest
// first. /changelog shows it by day and /changelog.xml is its Atom feed. (CHANGELOG.md in the repo is
// the release notes for self-hosting: versions, security advisories, migrations.)
//
// Add an entry when a change people can see ships. Write it for someone using the board, not for a
// developer: what they can do now, or what stopped going wrong. `href` points at where to read more
// (a feature page, a doc, the idea it came from).
import { abs, APP } from './site';

export interface Change {
  /** YYYY-MM-DD: the day it went live on freero.app. */
  date: string;
  kind: 'new' | 'improved' | 'fixed';
  title: string;
  body: string;
  href?: string;
  /** Suggested on freero.app/ideas. */
  suggested?: boolean;
}

export const CHANGES: Change[] = [
  {
    date: '2026-12-09',
    kind: 'new',
    title: 'Sort frames by position',
    body: 'Put a deck in the order its frames sit on the board: rows from top to bottom, left to right in each row, even when a row is a little uneven. Nothing moves or is renamed, and one undo puts the old order back. Find it in the Frames panel, the slide deck and the board menu. Handy after importing a large Miro board.',
    href: `${APP.ideas}?idea=RJwJ6945eVQv`,
    suggested: true,
  },
  {
    date: '2026-12-09',
    kind: 'improved',
    title: 'Text stays readable when you zoom out',
    body: 'Zoomed far out, sticky notes and shapes now keep their words as long as they are still big enough to read. Only text too small to read turns into faint lines, so the headings of a big imported board stay legible from far away.',
  },
  {
    date: '2026-12-07',
    kind: 'new',
    title: 'Suggest ideas and vote on them',
    body: 'Tell us what would make Freero better at freero.app/ideas, and vote for the ideas you want most. When an idea is planned, being built or done, everyone who voted for it hears about it.',
    href: APP.ideas,
  },
  {
    date: '2026-12-07',
    kind: 'improved',
    title: 'A tidier right-click menu',
    body: 'The menu on a selected item is grouped: the item’s own actions first, then cut, copy and paste, comments and links, Arrange and Lock, Turn into, and Delete at the end. A sticky note’s menu went from 25 rows to 17.',
  },
  {
    date: '2026-12-07',
    kind: 'new',
    title: 'Templates for students',
    body: 'Eight new templates for university and college work: a group project planner, dissertation planner, literature review map, Cornell notes, exam revision tracker, study group board, essay outline and research question canvas.',
    href: '/use-cases/students',
  },
  {
    date: '2026-12-07',
    kind: 'fixed',
    title: 'Translated pages no longer go blank',
    body: 'With the browser’s translate feature on (Chrome, Edge), a board could turn blank the next time something changed. It keeps working now.',
  },
  {
    date: '2026-12-07',
    kind: 'fixed',
    title: 'Dragging text inside a note',
    body: 'Selecting words in a note you are typing in and dragging them used to drop a copy of the note on the board. Now it only moves the words.',
  },
];

const KIND_LABEL: Record<Change['kind'], string> = { new: 'New', improved: 'Improved', fixed: 'Fixed' };
export const kindLabel = (k: Change['kind']) => KIND_LABEL[k];

/** The anchor of an entry on /changelog: its day and title, stable as entries are added around it. */
export const changeId = (c: Change) =>
  `${c.date}-${c.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}`;

/** The newest day in the list (the page's date). */
export const newestChange = () => CHANGES.reduce((n, c) => (c.date > n ? c.date : n), CHANGES[0].date);

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** /changelog.xml: every entry as an Atom feed, newest first. */
export function changelogAtom(): string {
  const entries = [...CHANGES].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>What’s new in Freero</title>
  <id>${xml(abs('/changelog'))}</id>
  <link rel="alternate" type="text/html" href="${xml(abs('/changelog'))}"/>
  <link rel="self" type="application/atom+xml" href="${xml(abs('/changelog.xml'))}"/>
  <updated>${newestChange()}T00:00:00Z</updated>
  <author><name>Freero</name></author>
${entries
  .map(
    (c) => `  <entry>
    <title>${xml(`${kindLabel(c.kind)}: ${c.title}`)}</title>
    <id>${xml(`${abs('/changelog')}#${changeId(c)}`)}</id>
    <link rel="alternate" type="text/html" href="${xml(`${abs('/changelog')}#${changeId(c)}`)}"/>
    <updated>${c.date}T00:00:00Z</updated>
    <summary>${xml(c.body)}</summary>
  </entry>`,
  )
  .join('\n')}
</feed>
`;
}
