// The ideas page's API: the list for anyone (a session, when there is one, says what you voted
// for), posting and voting for people signed in, and the operators' routes (404 for anyone else —
// the same answer as an unknown path).
import { Router, type Request, type RequestHandler } from 'express';
import type { ServerContext } from '../../platform/context';
import { handle, notFound } from '../../platform/http';
import { rateLimit } from '../../platform/rateLimit';
import { currentUser, getAccount, isOperator, requireUser, userFromCookieHeader } from '../auth/index';
import { listIdeas, listIdeasForOperators, postIdea, setVote, updateIdea } from './service';

const operatorOnly: RequestHandler = (req, _res, next) => (isOperator(currentUser(req)) ? next() : next(notFound()));
const body = (req: Request) => (req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {});

export default function ideaRoutes(_ctx: ServerContext): Router {
  const r = Router();

  r.get(
    '/ideas',
    handle(async (req, res) => {
      const user = await userFromCookieHeader(req.headers.cookie);
      const viewer = user ? await getAccount(user.id) : null;
      res.setHeader('Cache-Control', 'private, no-store');
      res.json(await listIdeas(viewer, req.query));
    }),
  );
  r.post(
    '/ideas',
    requireUser,
    rateLimit('ideaPost', 'user'),
    handle(async (req, res) => {
      res.status(201).json({ idea: await postIdea(currentUser(req), body(req)) });
    }),
  );
  r.put(
    '/ideas/:id/vote',
    requireUser,
    rateLimit('ideaVote', 'user'),
    handle(async (req, res) => {
      res.json({ idea: await setVote(currentUser(req), req.params.id, true) });
    }),
  );
  r.delete(
    '/ideas/:id/vote',
    requireUser,
    rateLimit('ideaVote', 'user'),
    handle(async (req, res) => {
      res.json({ idea: await setVote(currentUser(req), req.params.id, false) });
    }),
  );

  r.get(
    '/operator/ideas',
    requireUser,
    operatorOnly,
    handle(async (req, res) => {
      res.json({ ideas: await listIdeasForOperators(req.query) });
    }),
  );
  r.patch(
    '/operator/ideas/:id',
    requireUser,
    operatorOnly,
    handle(async (req, res) => {
      res.json({ idea: await updateIdea(currentUser(req).id, req.params.id, body(req)) });
    }),
  );
  return r;
}
