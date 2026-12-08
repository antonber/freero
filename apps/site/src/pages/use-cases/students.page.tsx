// /use-cases/students — "free online whiteboard for students" (docs/marketing/competitors/jamboard.md
// and microsoft-whiteboard.md: students left without a free board). Checked against the code: live
// editing and cursors, mind maps (features/mindmap: M, Tab, Enter, outline paste up to 500 ideas),
// task cards with owners and due dates, PDFs and docs on boards, timer, voting, presentation mode,
// guests on a share link (view and comment), the phone layout (docs/accessibility.md), the default
// 5,000-board limit (/pricing), MCP proposals and attribution (docs/mcp.md), the minimum age of 16
// (/terms, /privacy). Not claimed: Google Classroom or Drive integration (there is none).
import { ButtonLink, Card, Cards, Checks, Hero, Prompts, Section, Step, Steps } from '../../components/ui';
import { definePage } from '../../lib/define';
import { APP } from '../../lib/site';
import { useTemplateHref } from '../../lib/templates';
import { OtherUseCases, useCase, UseCaseTemplates } from '../../lib/useCases';

const u = useCase('students');

export default definePage({
  path: '/use-cases/students',
  name: u.name,
  title: 'Free online whiteboard for students | Freero',
  ogTitle: 'One free board for the whole group project',
  description:
    'A free online whiteboard for students: group projects with classmates in real time, mind maps, notes and revision plans. No board cap, no student check.',
  updated: '2026-12-07',
  sitemap: 'use-cases',
  faq: [
    {
      q: 'Do I need a student email address to use Freero?',
      a: 'No. Freero has no student plan, so there is nothing to verify: sign up with any email address, or with a Google account, and every feature is free. You need to be at least 16 to create an account.',
    },
    {
      q: 'Can my classmates and I edit the same board at the same time?',
      a: 'Yes. Everyone you invite edits live and sees each other’s cursors, each with a free account. Guests who open a shared link can view and comment without an account, if the board’s workspace allows public links.',
    },
    {
      q: 'How many boards can I make?',
      a: 'Up to 5,000 boards per account by default, with every feature. That is a fair-use limit of the server, not a plan: there is no free tier capped at a few boards and nothing to upgrade to.',
    },
    {
      q: 'Does Freero work on a phone?',
      a: 'In a phone’s browser a board opens in a view-and-comment layout, and editors can bring up the full toolbar with Edit board. On a laptop or tablet you get the whole board, with touch and pen on tablets. Native iOS and Android apps are built but not in the app stores yet.',
    },
    {
      q: 'Does Freero connect to Google Classroom or Google Drive?',
      a: 'No. You can sign in with a Google account, but Freero has no Classroom or Drive integration. Boards export as PNG, JPG or SVG and frames as PDF, which you can upload anywhere.',
    },
  ],
  body: () => (
    <>
      <Hero
        kicker="Use case · Students"
        title="A free online whiteboard for students"
        lead="Plan the group project, map out a topic, take lecture notes and build a revision plan on boards you share with your classmates. Freero is free with every feature, so there is no student plan to apply for and nothing to verify."
        actions={
          <>
            <ButtonLink href={useTemplateHref('group-project-planner')}>Start a group project board</ButtonLink>
            <ButtonLink href="#templates" variant="secondary">
              Student templates
            </ButtonLink>
          </>
        }
      />

      <Section id="uses" title="What students use it for" tone="tint">
        <Cards cols={3}>
          <Card title="Group projects" tint="violet" mark="◎">
            Everyone edits the same board at once and sees each other’s cursors. Split the brief into task cards with an owner and a due date, and comment on a
            section instead of losing it in the group chat.
          </Card>
          <Card title="Mind maps and concept maps" tint="mint" mark="✳">
            Press M to start a mind map, Tab for a child idea and Enter for a sibling: it lays itself out. Paste lecture notes as an indented list and they become a
            map of up to 500 ideas. <a href="/features/mind-map">More on mind maps</a>.
          </Card>
          <Card title="Notes and reading" tint="blue" mark="✎">
            Cornell notes, a literature review map and docs next to your boards, linked to each other. Put a PDF of the reading on the board and annotate around it.
          </Card>
          <Card title="Revision plans" tint="yellow" mark="✓">
            A week of study sessions, an exam tracker that rates each topic, and practice questions on sticky notes. Export a board as an image, or its frames as a PDF, to print.
          </Card>
          <Card title="Study groups" tint="pink" mark="?">
            Share one board for the session: a shared timer, a vote on which question to tackle first, and comments on each other’s answers.
          </Card>
          <Card title="Presentations" tint="orange" mark="▶">
            Lay your slides out in frames and present the board frame by frame, or export the frames as a PDF to hand in.
          </Card>
        </Cards>
      </Section>

      <Section id="free" title="Free, with nothing to check" narrow>
        <Checks
          kind="yes"
          items={[
            'No student plan and no student verification: sign up with any email address, or with a Google account.',
            'No paid plans and no seats. Every feature is included for everyone.',
            'No three-board cap: up to 5,000 boards per account by default, a fair-use limit rather than a plan.',
            'Invite as many classmates as you like. Guests on a shared link can view and comment without an account.',
            'Runs in any current browser, on a laptop, a Chromebook or a tablet, and installs as a web app.',
            'Open source under the MIT licence, so a university or a student society can run its own copy.',
          ]}
        />
        <p>
          You need to be at least 16 to create an account. Every default limit is on <a href="/pricing">the pricing page</a>.
        </p>
      </Section>

      <Section
        id="assistant"
        tone="tint"
        title="Your AI assistant can read and fill your boards"
        lead="Connect Claude, ChatGPT or another assistant that supports MCP. It reads your boards and adds to them; by default what it adds arrives as a suggestion you accept or reject."
      >
        <Prompts
          items={[
            {
              prompt: 'Turn my lecture notes on photosynthesis into a mind map on my revision board.',
              outcome: 'It sends the notes as an outline and Freero lays out the map, as a suggestion for you to accept.',
            },
            { prompt: 'Read our group project board and tell me what is still in To do.', outcome: 'It reads the board’s outline and answers in the chat.' },
            {
              prompt: 'Add ten practice questions on hypothesis testing to the study group board.',
              outcome: 'It proposes sticky notes in the frame you name, labelled with its name and yours.',
            },
          ]}
        />
        <p>
          Everything an assistant adds is labelled with the app and the person it acts for, so your group can see who added what. Your course’s rules on using AI
          still apply. Set it up for <a href="/claude">Claude</a> or <a href="/chatgpt">ChatGPT</a>.
        </p>
      </Section>

      <Section id="start" title="Start a group project in four steps">
        <Steps>
          <Step title="Sign up">
            <a href={APP.signup}>Create a free account</a> with any email address. There is no trial and no card to enter.
          </Step>
          <Step title="Pick a template">
            Start from the <a href="/templates/group-project-planner">group project planner</a>, or a blank board.
          </Step>
          <Step title="Invite your group">Invite classmates by email, or share a link that guests can open to view and comment.</Step>
          <Step title="Split the work">
            Turn the brief into task cards, one owner each, and meet on the board with the timer running.
          </Step>
        </Steps>
      </Section>

      <Section id="templates" title="Templates for students" tone="tint">
        <UseCaseTemplates slug={u.slug} />
      </Section>

      <Section id="questions" title="Questions students ask" narrow>
        <ul>
          <li>
            <a href="/answers/best-free-whiteboard-for-students">The best free whiteboard for students</a>, compared with sources.
          </li>
          <li>
            <a href="/answers/jamboard-alternative-for-students">A Jamboard alternative for students</a>, now that Jamboard has shut down.
          </li>
          <li>
            <a href="/answers/free-mind-map-maker-for-students">A free mind map maker for students</a>, for revision and essay planning.
          </li>
        </ul>
      </Section>

      <Section id="more" title="More ways people use Freero" tone="tint" narrow>
        <OtherUseCases slug={u.slug} />
        <p>
          <ButtonLink href={APP.signup}>Start free</ButtonLink>
        </p>
      </Section>
    </>
  ),
});
