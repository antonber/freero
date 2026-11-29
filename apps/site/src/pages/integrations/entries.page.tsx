// /integrations/<id> — one page per catalog entry (@freero/shared integrations.ts): what it does,
// how to connect it (with the app's deep link to that step), and its siblings. A new catalog entry
// gets its page, sitemap entry and index card without touching this file.
import { INTEGRATION_STATUS_LABEL, INTEGRATIONS, integrationDocsUrl, type Integration } from '@freero/shared';
import { ButtonLink, Card, Cards, Hero, Section, Step, Steps } from '../../components/ui';
import { definePage, type PageDef } from '../../lib/define';
import { appEntryPath, categoryAnchor, categoryOf, connectHowTo, entriesIn, hasOwnIntegrationPage, integrationPath, SITE_GUIDE } from '../../lib/integrations';

/** Category-specific practical context (checked against Freero's code) so integration pages explain privacy, hosting and pricing plainly. */
const CATEGORY_NOTES: Record<Integration['category'], string> = {
  agents:
    'Every MCP connection acts for one person, capped by their role on each board. New connections start with read and suggest permissions only, every call is written to the workspace audit log, and the same MCP server ships in every self-hosted installation with no daily quota.',
  trackers:
    'Tracker connections work on both the hosted service and self-hosted Freero servers with no paid plan. Linked sticky notes and cards show live issue status and assignee, and workspace admins can configure shared connections for the whole team.',
  chat:
    'Chat integrations use Freero’s signed webhooks and board links with no paid tier. Workspace admins decide which boards and events post to a channel, and deliveries are logged with automatic retries.',
  embeds:
    'Embedded links stay interactive right beside sticky notes, shapes and comments on the same infinite canvas. For privacy, an embed loads from its own provider only after someone clicks it—so passive viewers on a board never send requests to the third-party site automatically—and runs inside a sandboxed frame.',
  calls:
    'Freero carries no audio or video of its own: call links are sealed at rest with AES-256-GCM and stay pinned to the board’s top bar so everyone in a workshop or retro joins the same room in one click.',
  identity:
    'Single sign-on (SAML 2.0 and OpenID Connect), SCIM 2.0 provisioning and domain verification are included free in every Freero team workspace—both hosted and self-hosted—with no enterprise add-on or per-seat charge.',
  automation:
    'Every Freero server exposes the same versioned REST API, OAuth 2.1 app registration and signed webhooks with no plan gate. Tokens carry only the scopes you choose and can be paused or revoked immediately.',
  storage:
    'Object storage is optional for a single-instance self-hosted server and required when scaling horizontally behind a load balancer alongside PostgreSQL and Redis. Switching from local disk to an S3-compatible bucket preserves every existing board link.',
};

const page = (i: Integration): PageDef => {
  const category = categoryOf(i.category);
  const siblings = entriesIn(i.category).filter((x) => x.id !== i.id);
  const guide = SITE_GUIDE[i.id];
  return definePage({
    path: integrationPath(i.id),
    name: i.name,
    title: i.seo.title,
    ogTitle: i.name,
    description: i.seo.description,
    updated: '2026-11-29',
    sitemap: 'integrations',
    jsonLd: [connectHowTo(i)],
    body: () => (
      <>
        <Hero
          kicker={category.label}
          title={i.name}
          lead={i.oneLiner}
          actions={
            <>
              <ButtonLink href={appEntryPath(i)} rel="nofollow">Connect in Freero</ButtonLink>
              {i.connect.docs ? (
                <ButtonLink href={integrationDocsUrl(i.connect.docs)} variant="secondary">
                  {i.connect.docs.label}
                </ButtonLink>
              ) : null}
            </>
          }
        >
          <p className="works-with">
            {INTEGRATION_STATUS_LABEL[i.status]}
            {guide ? (
              <>
                {' · '}
                <a href={guide.href}>{guide.label}</a>
              </>
            ) : null}
          </p>
        </Hero>
        <Section id="about" title="What it does" narrow>
          {i.description.map((p, n) => (
            <p key={n}>{p}</p>
          ))}
          <p>{CATEGORY_NOTES[i.category]}</p>
          <p>
            Available free on hosted Freero and in every <a href="/open-source">self-hosted installation</a>. Security details are in the{' '}
            <a href="/security">security overview</a>, and technical guides live in the <a href="/docs">Freero documentation</a>.
          </p>
        </Section>
        <Section id="connect" title={`Connect ${i.name}`} tone="tint" narrow>
          <Steps>
            {i.connect.steps.map((s, n) => (
              <Step key={n} title={`Step ${n + 1}`}>
                <p>{s}</p>
              </Step>
            ))}
          </Steps>
          {i.operatorSetup ? <p className="note">{i.operatorSetup}</p> : null}
          <p>
            In Freero, <a href={appEntryPath(i)} rel="nofollow">Apps &amp; agents → {i.name}</a> takes you straight to this step.
          </p>
        </Section>
        {siblings.length ? (
          <Section id="more" title={`More ${category.label.toLowerCase()}`}>
            <Cards cols={3}>
              {siblings.map((s) => (
                <Card key={s.id} title={s.name} href={integrationPath(s.id)}>
                  <p>{s.oneLiner}</p>
                </Card>
              ))}
            </Cards>
            <p>
              <a href={`/integrations#${categoryAnchor(i.category)}`}>All integrations</a>
            </p>
          </Section>
        ) : (
          <Section id="more" title="More integrations" narrow>
            <p>
              <a href={`/integrations#${categoryAnchor(i.category)}`}>See every integration</a>, from AI agents to issue trackers and single sign-on.
            </p>
          </Section>
        )}
      </>
    ),
  });
};

export default INTEGRATIONS.filter(hasOwnIntegrationPage).map(page);
