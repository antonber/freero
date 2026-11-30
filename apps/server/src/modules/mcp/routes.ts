// The remote MCP server (KAI-107): POST /mcp, Streamable HTTP, stateless (JSON responses; no
// session, no server-sent stream), so it works behind round-robin load balancing and nothing
// outlives a revoked credential. Setup and tool reference: docs/mcp.md.
//
// Authorization follows the MCP spec with Freero's own OAuth 2.1 server (modules/apiauth): a
// request without a valid token gets 401 + WWW-Authenticate naming the protected-resource metadata
// (/.well-known/oauth-protected-resource/mcp, also served at the bare well-known path); clients
// register themselves (RFC 7591), the person consents, PKCE S256 is required and tokens are
// bound to this resource (RFC 8707 `resource`). Personal access tokens work as bearer tokens too.
// Read + suggest is the default; changing boards directly is opt-in on the consent screen.
import { Router, type Request, type Response } from 'express';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeReadableStream } from 'node:stream/web';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { MCP_DEFAULT_SCOPES, MCP_SCOPES, type McpConnectInfo } from '@freero/shared';
import type { ServerContext } from '../../platform/context';
import { getConfig } from '../../platform/config';
import { log, logError } from '../../platform/log';
import { appUrl } from '../../platform/mail';
import { consumeRateLimit } from '../../platform/rateLimit';
import { allowCrossSiteApi } from '../../platform/security';
import { authenticate, registerProtectedResource, sendAuthError, type ApiCredential } from '../apiauth/index';
import { mcpAnalyticsFor } from '../analytics/index';
import { requireUser } from '../auth/index';
import { buildServer, SERVER_VERSION } from './server';

export const mountPath = '/';

/** The request as the SDK's web-standard handler reads it (the body is already parsed: `parsedBody`). */
function toWebRequest(req: Request): globalThis.Request {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined || name === 'content-length') continue;
    for (const v of Array.isArray(value) ? value : [value]) headers.append(name, v);
  }
  return new globalThis.Request(`${req.protocol}://${req.get('host') ?? 'localhost'}${req.originalUrl}`, { method: req.method, headers });
}
export const RESOURCE = '/mcp';

/** A JSON-RPC error outside any request (the transport never saw it). */
const rpcError = (res: Response, status: number, message: string) => res.status(status).json({ jsonrpc: '2.0', error: { code: -32000, message }, id: null });

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

/**
 * DNS-rebinding and opaque-origin defence (MCP transport spec: servers must validate Origin). A
 * page that rebinds its own name to this server's address reaches it with ITS name in Host, so
 * with PUBLIC_URL set only that host (or loopback, for local checks) is served. A browser Origin
 * must be a real origin: https, or http on loopback — never `null` (sandboxed frames, file:
 * pages) or anything unparseable. Requests without Origin are not from a browser page and pass.
 * Checked before the token is even looked at. Returns the refusal, or null to go on.
 */
function refuseOrigin(req: Request, publicUrl: string | null): string | null {
  if (publicUrl) {
    const own = new URL(publicUrl).hostname;
    const host = req.hostname?.toLowerCase();
    if (!host || (host !== own && !LOOPBACK.has(host))) return `This MCP server answers at ${publicUrl}${RESOURCE} only`;
  }
  const origin = req.headers.origin;
  if (origin === undefined) return null;
  let u: URL | null = null;
  try {
    u = new URL(origin);
  } catch {
    u = null;
  }
  if (!u || u.origin !== origin.replace(/\/+$/, '') || !(u.protocol === 'https:' || (u.protocol === 'http:' && LOOPBACK.has(u.hostname))))
    return 'Requests from this page’s origin are refused: call the MCP server from an https page or from a client without a browser Origin';
  return null;
}

export const SERVER_CARD_PATH = `${RESOURCE}/server-card`;
const SERVER_CARD_TYPE = 'application/mcp-server-card+json';

function setCardCors(res: Response): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, If-None-Match');
  res.setHeader('Access-Control-Expose-Headers', 'ETag');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
}

/**
 * This instance's MCP server card (SEP-2127, schema `modelcontextprotocol/ext-server-card` v1):
 * the registry name and the serverInfo version (server.json), and this instance's own endpoint.
 */
export function serverCard(req: Request) {
  return {
    $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    name: 'io.github.antonber/freero',
    version: SERVER_VERSION,
    title: 'Freero',
    description: 'A collaborative whiteboard your AI assistant can read, fill and show live, with changes you review.',
    websiteUrl: appUrl(req, '/'),
    repository: { url: 'https://github.com/antonber/freero', source: 'github' },
    icons: [{ src: appUrl(req, '/icons/icon-512.png'), mimeType: 'image/png', sizes: ['512x512'] }],
    remotes: [{ type: 'streamable-http', url: appUrl(req, RESOURCE) }],
  };
}

export default function mcpRoutes({ config }: ServerContext): Router {
  // Claude and ChatGPT connect only to https servers with a certificate from a public authority.
  if (config.production && config.publicUrl?.startsWith('http://') && !LOOPBACK.has(new URL(config.publicUrl).hostname))
    log(`mcp: PUBLIC_URL is ${config.publicUrl}; AI assistants only connect to an https MCP server, so serve Freero over HTTPS and set PUBLIC_URL to it`);
  registerProtectedResource(RESOURCE, 'Freero MCP server', {
    scopes: MCP_SCOPES,
    optInScopes: MCP_SCOPES.filter((s) => !MCP_DEFAULT_SCOPES.includes(s)),
    root: true,
  });
  const r = Router();
  // AI clients call it from anywhere, browsers included (web-based clients and inspectors).
  r.use(
    allowCrossSiteApi(/^\/mcp$/, 'The MCP endpoint authenticates only with bearer tokens (Authorization header), never with the session cookie', {
      methods: 'GET, POST, DELETE, OPTIONS',
      headers: 'Authorization, Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID',
      expose: 'WWW-Authenticate, Retry-After, Mcp-Session-Id, X-Request-Id',
    }),
  );

  // One handler for both protocol eras (the SDK's per-request serving): 2026-07-28 requests carry
  // their own envelope, 2025-era ones are served by a fresh stateless transport — either way a
  // fresh server per request, built for that request's credential (looked up by its web Request).
  const pending = new WeakMap<globalThis.Request, { req: Request; cred: ApiCredential; analytics: ((server: unknown) => void) | null }>();
  const handler = createMcpHandler(
    (ctx) => {
      const p = ctx.requestInfo ? pending.get(ctx.requestInfo) : undefined;
      if (!p) throw new Error('mcp: a request without its credential');
      return buildServer(p.req, p.cred, p.analytics);
    },
    { legacy: 'stateless', responseMode: 'json', onerror: (e) => logError('mcp: request failed', e) },
  );

  r.post('/mcp', (req: Request, res: Response, next) => {
    void (async () => {
      const refused = refuseOrigin(req, config.publicUrl);
      if (refused) return rpcError(res, 403, refused);
      let cred: ApiCredential;
      try {
        // Every request is authenticated afresh (no cache): a paused or revoked token, a revoked
        // app, a team turning the API off or SSO becoming required stop the very next request.
        cred = await authenticate(req, RESOURCE);
        await consumeRateLimit('apiCredential', `cred:${cred.credentialId}`);
      } catch (e) {
        return sendAuthError(e, res, next);
      }
      try {
        const web = toWebRequest(req);
        pending.set(web, { req, cred, analytics: await mcpAnalyticsFor(cred.account.id) });
        const answer = await handler.fetch(web, { parsedBody: req.body });
        res.status(answer.status);
        answer.headers.forEach((value, name) => res.setHeader(name, value));
        if (!answer.body) return res.end();
        Readable.fromWeb(answer.body as unknown as NodeReadableStream).pipe(res);
      } catch (e) {
        logError('mcp: request failed', e);
        if (!res.headersSent) rpcError(res, 500, 'Internal server error');
      }
    })();
  });

  // The app's Connect page (#80): the addresses to put into each client, as this server names them
  // (PUBLIC_URL), so the URL a person pastes is the audience the server binds its tokens to.
  r.get('/api/mcp/connect', requireUser, (req, res) => {
    const info: McpConnectInfo = { mcpUrl: appUrl(req, RESOURCE), apiUrl: appUrl(req, '/api/v1'), enabled: getConfig().publicApi };
    res.json(info);
  });

  // The ChatGPT app directory proves we control this domain by fetching a token it gave the owner:
  // exactly that text, nothing else (docs/marketing/directory-submissions.md).
  r.get('/.well-known/openai-apps-challenge', (_req, res) => {
    const token = config.openaiAppsChallenge;
    if (!token) return res.status(404).type('text/plain').send('Not found');
    res.setHeader('Cache-Control', 'no-store');
    res.type('text/plain').send(token);
  });

  // The server card (SEP-2127): what a client may learn before connecting, at the place the spec
  // reserves for it next to the endpoint. Public and the same for everyone; no credentials in it.
  r.options(SERVER_CARD_PATH, (_req, res) => {
    setCardCors(res);
    res.setHeader('Access-Control-Max-Age', '600');
    res.status(204).end();
  });
  r.get(SERVER_CARD_PATH, (req, res) => {
    setCardCors(res);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    // Express adds the ETag and answers a matching If-None-Match with 304.
    res.type(SERVER_CARD_TYPE).send(JSON.stringify(serverCard(req)));
  });

  // Stateless: no server-sent event stream to open (GET) and no session to end (DELETE).
  r.all('/mcp', (_req, res) => {
    res.setHeader('Allow', 'POST, OPTIONS');
    rpcError(res, 405, 'Method not allowed: this server is stateless; send JSON-RPC messages with POST');
  });
  return r;
}
