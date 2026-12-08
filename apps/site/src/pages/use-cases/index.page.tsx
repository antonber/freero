// /use-cases — every use case (lib/useCases.tsx), each with the templates it uses.
import { ButtonLink, Card, Cards, Hero, Section } from '../../components/ui';
import { definePage } from '../../lib/define';
import { APP } from '../../lib/site';
import { SITE_TEMPLATES } from '../../lib/templates';
import { USE_CASES, useCasePath } from '../../lib/useCases';

export default definePage({
  path: '/use-cases',
  name: 'Use cases',
  title: 'What teams do with Freero: retros, planning, roadmaps',
  ogTitle: 'What teams do on Freero',
  description:
    'How teams use Freero, the free whiteboard for people and AI agents: retros, planning poker, workshops, Jira planning, roadmaps and agent control rooms.',
  updated: '2026-12-07',
  sitemap: 'use-cases',
  body: () => (
    <>
      <Hero
        kicker="Use cases"
        title="What teams do on Freero"
        lead="One board for the meeting, the plan and the work that follows, with your AI agents in the room. Each page shows how a job runs in Freero and the templates to start from."
        actions={<ButtonLink href={APP.signup} rel="nofollow">Start free</ButtonLink>}
      />
      <Section id="list" title="Pick a use case">
        <Cards cols={3}>
          {USE_CASES.map((u) => (
            <Card key={u.slug} title={u.name} href={useCasePath(u.slug)}>
              <p>{u.summary}</p>
            </Card>
          ))}
        </Cards>
      </Section>
      <Section id="how-teams-start" title="From session to tracker, without changing tools" tone="tint" narrow>
        <p>
          Most teams start on a single board for a sprint retrospective, planning poker round, or architecture workshop, then turn the resulting sticky notes into linked Jira, Linear or GitHub issues without copying text by hand.
        </p>
        <p>
          Every workflow works with human teams and connected AI assistants alike: connect <a href="/claude">Claude</a> or <a href="/chatgpt">ChatGPT</a> over MCP so an agent can cluster notes, draft diagrams and propose next steps while people review and approve each change.
        </p>
        <p>
          Explore core capabilities on <a href="/features">Features</a>, start from one of <a href="/templates">{SITE_TEMPLATES.length} whiteboard templates</a>, or compare Freero against other tools on <a href="/vs">Compare</a>.
        </p>
      </Section>
    </>
  ),
});
