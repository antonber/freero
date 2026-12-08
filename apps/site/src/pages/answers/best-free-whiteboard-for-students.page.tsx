// "Best free whiteboard for students" (jamboard.md / microsoft-whiteboard.md: students left without
// a free board). A roundup (lib/lists.tsx): every competitor fact is a row of a published /vs page.
// Education plans for verified students are not compared: no competitor sheet records their terms,
// so the page says so instead of guessing. Freero facts: /facts, /pricing, /terms (minimum age 16),
// docs/accessibility.md (phone layout), docs/mobile.md (apps not in the stores).
import { defineList } from '../../lib/lists';
import { comparison as excalidraw } from '../vs/excalidraw.page';
import { comparison as figjam } from '../vs/figjam.page';
import { comparison as miro } from '../vs/miro.page';
import { comparison as tldraw } from '../vs/tldraw.page';

export default defineList({
  slug: 'best-free-whiteboard-for-students',
  name: 'Best free whiteboard for students',
  question: 'The best free whiteboard for students in 2026',
  title: 'Best free whiteboard for students in 2026 | Freero',
  description:
    'Free whiteboards for group projects, mind maps and revision, compared: which need an account, which cap your boards, and which ask for student proof.',
  updated: '2026-12-07',
  answer:
    'For a quick sketch with no account, Excalidraw or tldraw. For group projects across a whole term, the board cap matters more: Miro’s free plan keeps 3 boards editable and FigJam’s Starter plan 3 files per team. Freero, which we make, is free with every feature, needs no student verification, and allows up to 5,000 boards per account by default.',
  criteria: [
    'Free to use today in a browser, without a school or university account.',
    'Each product’s facts come from its own public pages, checked and dated, and every fact in the table cites its source.',
    'We compare the free plan anyone can sign up for. Some vendors also run education plans for eligible students and teachers; their terms are not compared here, so check the vendor’s own page.',
    'Nobody paid to be listed, and there are no affiliate links. After Freero, the picks run from the ones that need no account to the free plans of paid products.',
  ],
  freero: {
    bestFor: 'group projects and a term of coursework, with no plan to outgrow',
    chooseIf: [
      'You don’t want to prove you are a student: there is no student plan, so anyone 16 or over signs up with any email address and gets every feature.',
      'You keep a board per module, project and revision topic: the default is 5,000 boards per account, a fair-use limit rather than a plan.',
      'You work in a group: live editing with cursors, comments, a shared timer, voting, and task cards with owners and due dates.',
      'You want your AI assistant on the board: Claude or ChatGPT can read your boards and propose notes, mind maps and cards that you accept.',
    ],
    lookElsewhereIf: [
      'You want classmates to draw without an account: on a shared Freero link, guests view and comment, and editing needs an account.',
      'You are under 16: Freero accounts are for people aged 16 and over.',
      'You mostly work on a phone: there a board opens in a view-and-comment layout, and the native apps are not in the app stores yet.',
      'You want boards inside Google Classroom or Drive: Freero has Google sign-in, but no Classroom or Drive integration.',
    ],
  },
  picks: [
    { product: excalidraw, bestFor: 'quick sketches and diagrams with no account', chooseIf: ['open a page and draw', 'hand-drawn look'] },
    { product: tldraw, bestFor: 'a fast canvas, in the browser or offline', chooseIf: ['open a page and sketch', 'desktop app'] },
    { product: miro, bestFor: 'trying the biggest template ecosystem', chooseIf: ['big ecosystem', 'native desktop and mobile apps'] },
    { product: figjam, bestFor: 'students who already design in Figma', chooseIf: ['designs in Figma', 'guests to edit without an account'] },
  ],
  matrix: {
    title: 'What each one gives a student for free',
    lead: 'The free tier, who can join without an account, apps, and the licence.',
    caption: 'Free tiers, visitors without an account, apps and licence, by product',
    columns: ['Free plan', 'Visitors without an account', 'Apps', 'Open-source licence'],
    rows: [
      { product: excalidraw, cells: ['Free to use', null, null, 'Open-source licence'] },
      { product: tldraw, cells: ['Free to use', null, 'Desktop app that works offline', 'Open-source licence'] },
      { product: miro, cells: ['Free plan', 'Visitors without an account', 'Native desktop and mobile apps', 'Open-source licence'] },
      { product: figjam, cells: ['Free plan', 'Collaborators without an account', 'Native desktop and mobile apps', 'Open source, on your own servers'] },
    ],
    freero: [
      { verdict: 'yes', note: 'every feature, no student verification; up to 5,000 boards per account by default', ref: 'docs/parity.md' },
      { verdict: 'yes', note: 'named guests on a shared link view and comment; editing needs an account', ref: 'docs/parity.md' },
      { verdict: 'no', note: 'not released yet: apps are built but not in the app stores; installable web app today', ref: 'docs/mobile.md' },
      { verdict: 'yes', note: 'MIT', ref: 'LICENSE' },
    ],
  },
  notListed: [
    [
      'Jamboard',
      <>
        Google shut it down on 31 December 2024. <a href="/answers/jamboard-alternative-for-students">Jamboard alternatives for students</a> covers what
        replaced it, with sources in <a href="/vs/jamboard">Freero vs Jamboard</a>.
      </>,
    ],
    [
      'Microsoft Whiteboard',
      <>
        no longer free on its own: personal Microsoft accounts can’t create or edit boards since 2026-09-25, and otherwise it comes with a Microsoft 365 work
        or school subscription. Sources in <a href="/vs/microsoft-whiteboard">Freero vs Microsoft Whiteboard</a>.
      </>,
    ],
  ],
  related: [
    ['/use-cases/students', 'Freero for students: group projects, mind maps and revision'],
    ['/templates/category/education', 'Classroom and study templates'],
    ['/features/mind-map', 'The free mind map maker'],
    ['/pricing', 'Pricing and default limits'],
    ['/vs', 'Every comparison, sourced and dated'],
  ],
  faq: [
    {
      q: 'What is the best free whiteboard for students?',
      a: 'For a quick sketch with no account, Excalidraw or tldraw. For group projects and coursework across a term, pick one without a three-board cap: Freero, which we make, is free with every feature, has no student plan to verify, and allows up to 5,000 boards per account by default.',
    },
    {
      q: 'Do I need a student email address for a free whiteboard?',
      a: 'Not for Freero: there is no student plan, so you sign up with any email address, or with a Google account. Excalidraw and tldraw let you draw without an account at all. Some vendors run separate education plans for eligible students; check their own pages for what those include.',
    },
    {
      q: 'Which free whiteboard has no three-board limit?',
      a: 'Miro’s free plan keeps 3 boards editable and FigJam’s Starter plan 3 FigJam files per team. Freero has no plan limits: its default is 5,000 boards per account, a fair-use limit that a server’s operator can raise.',
    },
    {
      q: 'What can students use now that Jamboard is gone?',
      a: 'Google shut Jamboard down on 31 December 2024 and pointed users to FigJam, Lucidspark and Miro. Freero is a free alternative with no student verification, where a study group edits one board live with a timer, voting and comments.',
    },
  ],
});
