// /about — what Freero is, why it is free and open source, how it is built and verified in the
// open, and which company operates this hosted deployment (filled from SITE_LEGAL_* tokens, with
// no personal founder details).
import { ButtonLink, Card, Cards, Hero, Section } from '../components/ui';
import { definePage } from '../lib/define';
import { L } from '../lib/legal';
import { abs, APP, docsUrl, SOURCE_REPO } from '../lib/site';

export default definePage({
  path: '/about',
  name: 'About',
  title: 'About Freero: free, open-source whiteboard for teams & AI',
  ogTitle: 'About Freero',
  description:
    'Who operates Freero, why every feature including SSO, SCIM and MCP is free under the MIT licence, and how comparisons and security claims are verified.',
  updated: '2026-11-29',
  body: () => (
    <>
      <Hero
        kicker="About Freero"
        title="Built in the open for teams of people and AI agents."
        lead="Freero is an independent, MIT-licensed collaborative whiteboard. Every feature—real-time boards, workshops, two-way tracker sync, single sign-on, SCIM, the audit log and the MCP server—is free on the hosted service and in every self-hosted deployment."
        actions={
          <>
            <ButtonLink href={APP.signup} rel="nofollow">Start free</ButtonLink>
            <ButtonLink href={SOURCE_REPO} variant="secondary">
              Inspect the source code
            </ButtonLink>
          </>
        }
      />

      <Section id="why" title="Why Freero exists" tone="tint">
        <Cards cols={3}>
          <Card title="No paywalls on team basics" tint="violet" mark="0">
            Core controls such as unlimited boards, SAML or OpenID Connect SSO, SCIM provisioning and hash-chained audit logs belong in the product itself, not behind an enterprise upsell.
          </Card>
          <Card title="Agents propose, people decide" tint="mint" mark="✓">
            AI assistants connect over standard MCP with read and suggest permissions by default. Proposals show up as ghosts on the board so teams stay in charge of every change.
          </Card>
          <Card title="Yours to inspect and host" tint="yellow" mark="⌂">
            The entire codebase is published under the permissive MIT licence and ships as one Docker image, so any organization can verify how its data is handled or run Freero on its own servers.
          </Card>
        </Cards>
      </Section>

      <Section id="operator" title="Who operates this hosted service" narrow>
        <p>
          The hosted Freero service at <a href={abs('/')}>{abs('/')}</a> is operated by <strong>{L('operator')}</strong>
          {L('atAddress')}. Questions about accounts, privacy, accessibility or organizations can be sent to {L('contact')}; security vulnerabilities are handled privately via {L('securityContact')}.
        </p>
        <p>
          Freero is also open-source software that anyone can deploy independently. When you run Freero on your own infrastructure, you operate the server under your own policies and providers.
        </p>
      </Section>

      <Section id="standards" title="How we verify claims and comparisons" tone="tint" narrow>
        <p>
          Every capability claim about Freero on this site links directly to the public source repository and documentation. Every competitor comparison on{' '}
          <a href="/vs">Compare</a> and every shortlist on <a href="/answers">Answers</a> cites public vendor pages with the exact date each fact was checked, names where the other product is stronger, and carries no affiliate links or paid placements.
        </p>
        <p>
          Spot an outdated number or a bug? Open an issue at <a href={`${SOURCE_REPO}/issues`}>GitHub Issues</a> or write to {L('contact')}.
        </p>
        <p>
          Further reading: <a href="/facts">Key facts</a> · <a href="/security">Security overview</a> · <a href="/accessibility">Accessibility conformance report</a> ·{' '}
          <a href="/open-source">Open source and self-hosting</a> · <a href={docsUrl('ARCHITECTURE.md')}>Architecture</a> · <a href="/support">Help and support</a>.
        </p>
      </Section>
    </>
  ),
});
