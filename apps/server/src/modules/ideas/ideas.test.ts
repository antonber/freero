import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { MAX_OPEN_IDEAS_PER_USER, type Idea, type IdeaListResponse } from '@freero/shared';
import { getConfig } from '../../platform/config';
import { apiNotFound, createApp, errorHandler } from '../../platform/http';
import { closeTestDb, openTestDb } from '../../platform/testing';
import { purgeDueAccounts } from '../accounts/index';
import { completeSignIn, createUser, scheduleAccountDeletion } from '../auth/index';
import { notificationsExportOf } from '../notifications/index';
import ideaRoutes from './routes';

const OPERATOR = 'op@ideas.test.freero.app';
let server: http.Server;
let base = '';
let dir = '';

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'freero-ideas-'));
  const config = await openTestDb({ FREERO_DATA_DIR: dir, OPERATOR_EMAILS: OPERATOR, RATE_LIMIT_IDEA_POST: '1000/1h' });
  const app = createApp(config);
  app.post('/test/sign-in/:userId', (req, res, next) => void completeSignIn(req, res, req.params.userId, 'password').then((r) => res.json(r), next));
  app.use('/api', ideaRoutes({ config, onShutdown: () => undefined }));
  app.use('/api', apiNotFound());
  app.use(errorHandler());
  server = http.createServer(app);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await new Promise((r) => server.close(r));
  await closeTestDb();
  fs.rmSync(dir, { recursive: true, force: true });
});

interface Person {
  id: string;
  cookie: string;
}
let n = 0;
async function person(email = `person${++n}@ideas.test.freero.app`, verified = true): Promise<Person> {
  const { id } = await createUser({ name: email.split('@')[0], email, password: 'password-123' }, { emailVerified: verified });
  const res = await fetch(`${base}/test/sign-in/${id}`, { method: 'POST', headers: { origin: base } });
  expect(res.status).toBe(200);
  return { id, cookie: res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ') };
}
let op: Person | null = null;
const operator = async () => (op ??= await person(OPERATOR));

const send = (p: string, init: { method?: string; cookie?: string; json?: unknown } = {}) =>
  fetch(base + p, {
    method: init.method ?? 'GET',
    headers: { origin: base, ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.json !== undefined ? { 'content-type': 'application/json' } : {}) },
    body: init.json !== undefined ? JSON.stringify(init.json) : undefined,
  });
const json = async <T>(res: Response, status = 200): Promise<T> => {
  expect(res.status, await res.clone().text()).toBe(status);
  return (await res.json()) as T;
};
async function post(by: Person, title: string): Promise<Idea> {
  return (await json<{ idea: Idea }>(await send('/api/ideas', { method: 'POST', cookie: by.cookie, json: { title } }), 201)).idea;
}
const vote = async (by: Person, id: string, on = true) => (await json<{ idea: Idea }>(await send(`/api/ideas/${id}/vote`, { method: on ? 'PUT' : 'DELETE', cookie: by.cookie }))).idea;
const publicList = async (cookie?: string) => json<IdeaListResponse>(await send('/api/ideas?sort=new', { cookie }));
const operatorPatch = async (id: string, patch: Record<string, unknown>) =>
  json<{ idea: Idea }>(await send(`/api/operator/ideas/${id}`, { method: 'PATCH', cookie: (await operator()).cookie, json: patch }));

it('anyone reads the ideas signed out, only a confirmed account posts or votes, and each person counts once however often they vote', async () => {
  const author = await person();
  const idea = await post(author, 'Snap stickies into a grid');
  expect(idea.votes).toBe(1); // the author's own

  const signedOut = await publicList();
  expect(signedOut.canPost).toBe(false);
  expect(signedOut.ideas.find((i) => i.id === idea.id)).toMatchObject({ votes: 1, voted: false, mine: false });

  const unconfirmed = await person(undefined, false);
  expect((await send('/api/ideas', { method: 'POST', cookie: unconfirmed.cookie, json: { title: 'x' } })).status).toBe(403);
  expect((await send(`/api/ideas/${idea.id}/vote`, { method: 'PUT', cookie: unconfirmed.cookie })).status).toBe(403);
  expect((await send(`/api/ideas/${idea.id}/vote`, { method: 'PUT' })).status).toBe(401);

  const fan = await person();
  await vote(fan, idea.id);
  expect((await vote(fan, idea.id)).votes).toBe(2);
  expect((await vote(fan, idea.id, false)).votes).toBe(1);
  // Text that would read differently on screen (a right-to-left override) never gets in.
  expect((await send('/api/ideas', { method: 'POST', cookie: fan.cookie, json: { title: 'Free ‮eerf' } })).status).toBe(400);
});

it('one person can’t flood the page: past the open-idea cap posting is refused until one of theirs moves along', async () => {
  const keen = await person();
  const mine: Idea[] = [];
  for (let i = 0; i < MAX_OPEN_IDEAS_PER_USER; i++) mine.push(await post(keen, `Idea number ${i}`));
  expect((await send('/api/ideas', { method: 'POST', cookie: keen.cookie, json: { title: 'One too many' } })).status).toBe(403);
  await operatorPatch(mine[0].id, { status: 'done' });
  await post(keen, 'Now there is room');
});

it('a hidden idea is gone for everyone but operators — listing, voting and the operator routes all answer as if it never existed', async () => {
  const author = await person();
  const spam = await post(author, 'Buy cheap followers');
  await operatorPatch(spam.id, { hidden: true });
  expect((await publicList(author.cookie)).ideas.some((i) => i.id === spam.id)).toBe(false);
  expect((await send(`/api/ideas/${spam.id}/vote`, { method: 'PUT', cookie: (await person()).cookie })).status).toBe(404);
  // Operators still see it (to undo it); nobody else reaches the operator routes at all.
  const hidden = await json<{ ideas: Idea[] }>(await send('/api/operator/ideas?status=hidden', { cookie: (await operator()).cookie }));
  expect(hidden.ideas.some((i) => i.id === spam.id)).toBe(true);
  expect((await send('/api/operator/ideas', { cookie: author.cookie })).status).toBe(404);
  expect((await send(`/api/operator/ideas/${spam.id}`, { method: 'PATCH', cookie: author.cookie, json: { hidden: false } })).status).toBe(404);
});

it('everyone who voted hears when an idea moves along, once per status — not when it goes back to open', async () => {
  const author = await person();
  const fan = await person();
  const idea = await post(author, 'Dark mode for exported PDFs');
  await vote(fan, idea.id);
  for (const status of ['planned', 'open', 'planned', 'done']) await operatorPatch(idea.id, { status });
  for (const who of [author, fan]) {
    const told = (await notificationsExportOf(who.id)).notifications.filter((x) => (x as { type: string }).type === 'idea.status');
    expect(told.map((x) => (x as { data: { ideaStatus: string } }).data.ideaStatus).sort()).toEqual(['done', 'planned']);
  }
  // Done takes no more votes.
  expect((await send(`/api/ideas/${idea.id}/vote`, { method: 'PUT', cookie: (await person()).cookie })).status).toBe(400);
});

it('merging a duplicate moves its votes — someone who voted for both counts once — and the duplicate leaves the list', async () => {
  const a = await person();
  const b = await person();
  const both = await person();
  const original = await post(a, 'Export to PowerPoint');
  const copy = await post(b, 'PPTX export please');
  await vote(both, original.id);
  await vote(both, copy.id);
  await operatorPatch(copy.id, { duplicateOf: original.id });
  const list = await publicList();
  expect(list.ideas.some((i) => i.id === copy.id)).toBe(false);
  expect(list.ideas.find((i) => i.id === original.id)?.votes).toBe(3); // a, b (moved), both (once)
});

it('a voter deleting their account takes their vote off the count', async () => {
  const author = await person();
  const leaving = await person();
  const idea = await post(author, 'Keyboard shortcut cheat sheet');
  await vote(leaving, idea.id);
  await scheduleAccountDeletion(null, leaving.id, 'password-123');
  await purgeDueAccounts(Date.now() + getConfig().accountDeletionGraceMs + 60_000);
  expect((await publicList()).ideas.find((i) => i.id === idea.id)?.votes).toBe(1);
});
