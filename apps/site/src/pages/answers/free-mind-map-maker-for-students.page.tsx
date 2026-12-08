// "Free mind map maker for students": the mind map element (features/mindmap: M, Tab, Enter, Space,
// outline paste up to MAX_OUTLINE_ITEMS = 500, Copy as outline), Insert from text with Mermaid
// mindmaps (features/from-text), checked against the code as /features/mind-map is. No competitor
// facts, so no comparison table. Not claimed: mind map file imports (FreeMind, XMind), Mermaid export.
import { Section } from '../../components/ui';
import { defineAnswer } from '../../lib/answers';
import { APP } from '../../lib/site';
import { TemplateCards, templateById, useTemplateHref } from '../../lib/templates';

const STUDY_MAPS = ['mindmap', 'concept-map', 'literature-review-map', 'class-brainstorm'];

export default defineAnswer({
  slug: 'free-mind-map-maker-for-students',
  name: 'Free mind map maker for students',
  question: 'Is there a free mind map maker for students?',
  title: 'Free mind map maker for students, online | Freero',
  description:
    'Yes: Freero makes mind maps free in the browser. Tab and Enter add ideas, lecture notes paste in as a map, and classmates can edit it live with you.',
  updated: '2026-12-07',
  answer:
    'Yes. Freero is a free, open-source online whiteboard with a mind map maker: Tab adds a child idea, Enter a sibling, and the map lays itself out. Paste your lecture notes as an indented list and they become a mind map that classmates can edit with you live. There is no student plan to verify and no cap of a few maps.',
  facts: [
    'Free with every feature and no student verification: sign up with any email address. You need to be at least 16 to create an account.',
    'Keyboard first: M starts a map, Tab adds a child idea, Enter a sibling, Space folds a branch away, and Alt+↑ and Alt+↓ reorder ideas.',
    'Paste an indented list (bullets, numbers, tabs or spaces, at least two levels deep) and it becomes a mind map of up to 500 ideas.',
    'Everyone on the board edits the map live and sees each other’s cursors; guests on a shared link can view and comment.',
    'Copy as outline gives the map back as an indented Markdown list for your notes or essay plan; boards export as PNG, JPG or SVG, and frames as PDF.',
    'The map sits on a whiteboard, next to sticky notes, concept maps with labelled arrows, task cards and docs.',
    'Up to 5,000 boards per account by default, so a board per module costs nothing.',
  ],
  sections: () => (
    <Section id="for-study" title="Maps for revision, essays and reading" lead="Start from a template, or from your own notes pasted in." tone="tint">
      <TemplateCards templates={STUDY_MAPS.map(templateById)} />
      <p>
        A mind map grows from one central idea; a concept map links ideas with labelled arrows that say how they relate. Both work on the same board. More templates
        for coursework are on <a href="/use-cases/students">Freero for students</a>.
      </p>
    </Section>
  ),
  steps: {
    title: 'Turn lecture notes into a revision map',
    items: [
      { title: 'Copy your notes as a list', body: 'Headings and bullet points from your notes app or a document work, as long as the list is indented at least two levels.' },
      {
        title: 'Paste them on a board',
        body: (
          <>
            <a href={APP.signup}>Sign up free</a>, open a board (or <a href={useTemplateHref('mindmap')}>start from the mind map starter</a>) and paste: the list becomes
            a mind map that lays itself out.
          </>
        ),
      },
      { title: 'Shape it', body: 'Add ideas with Tab and Enter, reorder them with Alt+↑ and Alt+↓, and fold away the branches you already know.' },
      { title: 'Revise with it', body: 'Share the board with your study group, or copy the map as an outline to turn it into flashcards or an essay plan.' },
    ],
  },
  related: [
    ['/features/mind-map', 'The mind map maker, with every shortcut'],
    ['/use-cases/students', 'Freero for students: group projects, mind maps and revision'],
    ['/templates/concept-map', 'Concept map template'],
    ['/answers/best-free-whiteboard-for-students', 'The best free whiteboard for students'],
    ['/templates/category/education', 'Classroom and study templates'],
  ],
  faq: [
    {
      q: 'Is the mind map maker really free for students?',
      a: 'Yes, and for everyone else too: Freero has no paid plans and no student plan, so there is nothing to verify. Mind maps have no limit of their own beyond the default 5,000 boards per account.',
    },
    {
      q: 'Can I make a mind map from my lecture notes?',
      a: 'Yes. Paste an indented list onto a board and it becomes a mind map of up to 500 ideas. Insert from text does the same with a preview first, and also reads a Mermaid mindmap.',
    },
    {
      q: 'Can my study group edit the same mind map?',
      a: 'Yes. A mind map is part of a Freero board, so everyone you invite edits it live, each with a free account. Guests on a shared link can view and comment without an account.',
    },
    {
      q: 'Can an AI assistant make the mind map for me?',
      a: 'Connected over MCP, Claude or ChatGPT can lay out a mind map on your board from notes you give it, as a suggestion you accept, or read a map back as an outline. Everything it adds is labelled with its name and yours, and your course’s rules on AI use still apply.',
    },
  ],
});
