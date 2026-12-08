// "Jamboard alternative for students" (docs/marketing/competitors/jamboard.md §10 keywords). Every
// competitor fact is a row of a published /vs page (the matrix) or links to the page that sources it
// (the prose: dates and what happened to jams, worded as the Jamboard comparison words them). Freero
// facts: /facts, /pricing, /terms (minimum age 16), the Jamboard comparison's Freero cells. Freero
// has no Jamboard importer and no Classroom or Drive integration, and the page says so.
import { Section } from '../../components/ui';
import { defineAnswer } from '../../lib/answers';
import { APP } from '../../lib/site';
import { comparison as figjam } from '../vs/figjam.page';
import { comparison as jamboard } from '../vs/jamboard.page';
import { comparison as microsoftWhiteboard } from '../vs/microsoft-whiteboard.page';

export default defineAnswer({
  slug: 'jamboard-alternative-for-students',
  name: 'Jamboard alternative for students',
  question: 'What is a good Jamboard alternative for students?',
  title: 'Jamboard alternative for students, free | Freero',
  description:
    'Jamboard shut down on 31 December 2024. Freero is a free alternative for students: a study group edits one board live, with no student verification.',
  updated: '2026-12-07',
  answer:
    'Jamboard is gone: Google made it view-only on 1 October 2024 and shut it down on 31 December 2024. Freero is a free, open-source whiteboard that runs in the browser as Jamboard did, with an infinite canvas instead of a short deck of frames, and every feature free for anyone 16 or over, with no student verification.',
  facts: [
    'Free with every feature: no paid plans, no seats and no student plan to verify. Sign up with any email address, or with a Google account; you need to be at least 16.',
    'Pens, sticky notes, shapes, images and a laser pointer, as on Jamboard, plus connectors, mind maps, tables and task cards.',
    'An infinite canvas, with frames you can present one by one or export as PDF pages.',
    'Made for group work: live editing with everyone’s cursors, comments, a shared timer, voting, polls, word clouds and private mode.',
    'Up to 5,000 boards per account by default, a fair-use limit rather than a plan.',
    'Old jams come in as pictures, not editable notes: Freero has no Jamboard importer, but a jam’s PDF can go on a board for you to work on top of.',
    'Open source under the MIT licence, so no company can switch it off: a university or student society can run its own copy.',
  ],
  matrix: {
    title: 'Jamboard, two other options, and Freero',
    lead: 'Whether each one is available, free without a subscription, open to personal accounts, and has class tools.',
    caption: 'Availability, free use, personal accounts and class tools, by product',
    columns: ['Available today', 'Free without a subscription', 'Personal accounts', 'Voting, timer and polls'],
    rows: [
      { product: jamboard, cells: ['Available today', 'Free to use', null, 'Voting, timer and polls'] },
      { product: microsoftWhiteboard, cells: ['Where it runs', 'Without a paid subscription', 'Personal accounts', null] },
      { product: figjam, cells: [null, 'Free plan', null, null] },
    ],
    freero: [
      { verdict: 'yes', note: 'in any current browser, installable as a web app', ref: 'docs/parity.md' },
      { verdict: 'yes', note: 'no paid plans and no student verification; self-hosting costs your own servers', ref: 'docs/parity.md' },
      { verdict: 'yes', note: 'sign up with an email address, or sign in with Google', ref: 'docs/parity.md' },
      { verdict: 'yes', note: 'plus word clouds, Q&A and private mode', ref: 'docs/parity.md' },
    ],
  },
  sections: () => (
    <Section id="what-happened" title="What happened to Jamboard, in brief" narrow>
      <p>
        Google announced the end of Jamboard in September 2023 and pointed whiteboard users to FigJam, Lucidspark and Miro. The app became view-only on 1 October
        2024 and shut down on 31 December 2024, on the web, iOS and Android. Google’s help page now says jams were converted to PDFs in 2025 and are in Google
        Drive, where a search for <code>type:Jam</code> finds them; its original notice said they would be deleted. Every date, with its source, is in{' '}
        <a href="/vs/jamboard">Freero vs Jamboard</a>.
      </p>
      <p>
        Students who moved to Microsoft Whiteboard with a personal Microsoft account lost the ability to create or edit boards on 25 September 2026; for work and
        school accounts it continues in Teams and on the web. Sources in <a href="/vs/microsoft-whiteboard">Freero vs Microsoft Whiteboard</a>.
      </p>
    </Section>
  ),
  steps: {
    title: 'Move your study group over',
    items: [
      {
        title: 'Find your old jams',
        body: (
          <>
            Search Google Drive for <code>type:Jam</code> and download the ones you still need as PDF.
          </>
        ),
      },
      {
        title: 'Sign up',
        body: (
          <>
            <a href={APP.signup}>Create a free account</a> with any email address. There is no trial, no card and no student check.
          </>
        ),
      },
      {
        title: 'Start a board',
        body: (
          <>
            Start from the <a href="/templates/study-group-board">study group board</a> or a blank board, and drop a jam’s PDF on it to work around.
          </>
        ),
      },
      { title: 'Bring the group', body: 'Invite classmates by email so they can edit, or share a link that guests open to view and comment.' },
    ],
  },
  related: [
    ['/vs/jamboard', 'Freero vs Jamboard, with every date and source'],
    ['/use-cases/students', 'Freero for students: group projects, mind maps and revision'],
    ['/answers/best-free-whiteboard-for-students', 'The best free whiteboard for students'],
    ['/vs/microsoft-whiteboard', 'Freero vs Microsoft Whiteboard'],
    ['/templates/category/education', 'Classroom and study templates'],
  ],
  faq: [
    {
      q: 'Is Jamboard still available for students?',
      a: 'No. Google made the Jamboard app view-only on 1 October 2024 and shut it down on 31 December 2024, on the web, iOS, Android and Meet devices.',
    },
    {
      q: 'Where are my old Jamboard files?',
      a: 'Google’s help page says jams were converted to PDFs in 2025 and are in Google Drive: search Drive for type:Jam and download them as PDF. Google’s original 2023 notice said jams would be deleted after 31 December 2024, so check Drive rather than assume either way.',
    },
    {
      q: 'Is Freero free for students?',
      a: 'Yes, and for everyone else too: Freero has no paid plans, so there is no student discount to apply for and nothing to verify. You need to be at least 16 to create an account.',
    },
    {
      q: 'Can I import my jams into Freero?',
      a: 'Not as editable notes: Freero has no Jamboard importer. Upload a jam’s PDF to a board and place its pages as images, then add sticky notes, drawings and comments on top.',
    },
    {
      q: 'Does Freero work with Google Classroom?',
      a: 'No. You can sign in to Freero with a Google account, but it has no Google Classroom or Drive integration. Share a board by inviting classmates or posting its link.',
    },
  ],
});
