// Ideas for improving Freero: anyone reads them, people signed in with a confirmed address post
// and vote (one vote each per idea), operators decide where each stands. When an operator moves
// an idea along (planned, being built, done, won't be built), everyone who voted for it — its
// author included — finds it in their inbox, once per idea and status.
//
// Everything a person writes is plain text with limits, no control or bidi characters, shown as
// text and never as a link; the page is not indexed (served with the app, noindex), so posting
// here buys a spammer nothing in search.
import {
  isIdeaStatus,
  MAX_IDEA_BODY,
  MAX_IDEA_TITLE,
  MAX_OPEN_IDEAS_PER_USER,
  type Account,
  type Idea,
  type IdeaForOperator,
  type IdeaListResponse,
  type IdeaSort,
  type IdeaStatus,
} from '@freero/shared';
import { audit } from '../../platform/audit';
import { badRequest, forbidden, HttpError, notFound } from '../../platform/http';
import { newId } from '../../platform/ids';
import { logError } from '../../platform/log';
import { trackProductEvent } from '../analytics/index';
import { getUsers } from '../auth/index';
import { notify } from '../notifications/index';
import * as repo from './repo';

const MAX_LISTED = 200;
const MAX_QUERY = 100;
const VOTABLE: readonly IdeaStatus[] = ['open', 'planned', 'in_progress'];
// Shown to people: a stray character that renders invisibly or reorders the text is refused.
const UNSHOWABLE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f‪-‮⁦-⁩]/;

const noSuchIdea = () => notFound('No such idea');

function text(v: unknown, field: string, max: number, opts: { required: boolean; multiline: boolean }): string {
  if (v === undefined || v === null) {
    if (opts.required) throw badRequest(`Give your idea a ${field}`);
    return '';
  }
  if (typeof v !== 'string') throw badRequest(`${field} must be text`);
  const t = opts.multiline ? v.replace(/\r\n?/g, '\n').trim() : v.replace(/\s+/g, ' ').trim();
  if (opts.required && !t) throw badRequest(`Give your idea a ${field}`);
  if (t.length > max) throw badRequest(`The ${field} is too long (max ${max} characters)`);
  if (UNSHOWABLE.test(t)) throw badRequest(`The ${field} has characters that can’t be shown`);
  return t;
}

const view = (r: repo.IdeaRow, viewerId: string | null): Idea => ({
  id: r.id,
  title: r.title,
  body: r.body,
  status: r.status,
  votes: r.votes,
  voted: r.voted,
  mine: viewerId !== null && r.userId === viewerId,
  duplicateOf: r.duplicateOf,
  createdAt: r.createdAt,
  statusChangedAt: r.statusChangedAt,
});

/** What everyone else sees of an idea: never a hidden one (the same 404 as none at all). */
async function visible(id: string, viewerId: string | null): Promise<repo.IdeaRow> {
  const row = await repo.get(id, viewerId);
  if (!row || row.hidden) throw noSuchIdea();
  return row;
}

// ---- everyone ----

export async function listIdeas(viewer: Pick<Account, 'id' | 'emailVerified'> | null, q: { sort?: unknown; status?: unknown; q?: unknown }): Promise<IdeaListResponse> {
  const sort: IdeaSort = q.sort === 'new' ? 'new' : 'top';
  const status = q.status === undefined || q.status === '' || q.status === 'all' ? null : q.status;
  if (status !== null && !isIdeaStatus(status)) throw badRequest('status must be one of open, planned, in_progress, done, declined, all');
  const search = typeof q.q === 'string' ? q.q.trim().slice(0, MAX_QUERY) : '';
  const rows = await repo.list({ viewerId: viewer?.id ?? null, sort, status, q: search || null, scope: 'public', limit: MAX_LISTED });
  return { ideas: rows.map((r) => view(r, viewer?.id ?? null)), signedIn: viewer !== null, canPost: viewer?.emailVerified === true };
}

// ---- people signed in with a confirmed address ----

function mayTakePart(user: Pick<Account, 'emailVerified'>): void {
  if (!user.emailVerified) throw new HttpError(403, 'Confirm your email address first: a link to it is in your settings.', 'email_unverified');
}

export async function postIdea(user: Pick<Account, 'id' | 'emailVerified'>, body: Record<string, unknown>): Promise<Idea> {
  mayTakePart(user);
  const title = text(body.title, 'title', MAX_IDEA_TITLE, { required: true, multiline: false });
  const details = text(body.body, 'description', MAX_IDEA_BODY, { required: false, multiline: true });
  const id = newId(12);
  if (!(await repo.insertWithinLimit({ id, userId: user.id, title, body: details, createdAt: Date.now() }, MAX_OPEN_IDEAS_PER_USER)))
    throw forbidden(`You have ${MAX_OPEN_IDEAS_PER_USER} ideas waiting already; vote for others’ meanwhile, or wait until one of yours moves along`);
  trackProductEvent(user.id, { name: 'idea_posted' });
  return view((await repo.get(id, user.id))!, user.id);
}

export async function setVote(user: Pick<Account, 'id' | 'emailVerified'>, id: string, on: boolean): Promise<Idea> {
  mayTakePart(user);
  const row = await visible(id, user.id);
  if (on && !row.voted) {
    if (row.duplicateOf !== null) throw badRequest('This idea was merged into another: vote for that one');
    if (!VOTABLE.includes(row.status)) throw badRequest(row.status === 'done' ? 'This idea is done already' : 'This idea won’t be built, so it takes no votes');
    await repo.vote(id, user.id, Date.now());
    trackProductEvent(user.id, { name: 'idea_voted', direction: 'up' });
  } else if (!on && row.voted) {
    await repo.unvote(id, user.id);
    trackProductEvent(user.id, { name: 'idea_voted', direction: 'down' });
  }
  return view((await repo.get(id, user.id))!, user.id);
}

// ---- operators (the routes checked isOperator first) ----

async function forOperators(rows: repo.IdeaRow[]): Promise<IdeaForOperator[]> {
  const users = await getUsers(rows.map((r) => r.userId));
  return rows.map((r) => {
    const u = users.get(r.userId);
    return { ...view(r, null), hidden: r.hidden, author: u ? { id: u.id, name: u.name, email: u.email } : null };
  });
}

export async function listIdeasForOperators(q: { status?: unknown }): Promise<IdeaForOperator[]> {
  const s = q.status === undefined || q.status === '' || q.status === 'all' ? null : q.status;
  if (s !== null && s !== 'hidden' && !isIdeaStatus(s)) throw badRequest('status must be one of open, planned, in_progress, done, declined, hidden, all');
  const rows = await repo.list({
    viewerId: null,
    sort: 'new',
    status: s === null || s === 'hidden' ? null : s,
    q: null,
    scope: s === 'hidden' ? 'hidden' : 'all',
    limit: MAX_LISTED,
  });
  return forOperators(rows);
}

export async function updateIdea(operatorId: string, id: string, body: Record<string, unknown>): Promise<IdeaForOperator> {
  const patch: { status?: IdeaStatus; hidden?: boolean; duplicateOf?: string | null } = {};
  if (body.status !== undefined) {
    if (!isIdeaStatus(body.status)) throw badRequest('status must be one of open, planned, in_progress, done, declined');
    patch.status = body.status;
  }
  if (body.hidden !== undefined) {
    if (typeof body.hidden !== 'boolean') throw badRequest('hidden must be true or false');
    patch.hidden = body.hidden;
  }
  if (body.duplicateOf !== undefined) {
    if (body.duplicateOf !== null && typeof body.duplicateOf !== 'string') throw badRequest('duplicateOf must be an idea id or null');
    if (body.duplicateOf === id) throw badRequest('An idea can’t be merged into itself');
    if (body.duplicateOf !== null) {
      const target = await repo.get(body.duplicateOf, null);
      if (!target || target.hidden) throw badRequest('Merge into an idea that is shown');
      if (target.duplicateOf !== null) throw badRequest('That idea was merged into another itself: merge into that one');
    }
    patch.duplicateOf = body.duplicateOf;
  }
  if (!Object.keys(patch).length) throw badRequest('Send status, hidden or duplicateOf');
  const before = await repo.update(id, patch, Date.now());
  if (!before) throw noSuchIdea();
  const after = (await repo.get(id, null))!;
  await audit({
    action: 'ideas.updated',
    actor: { kind: 'user', userId: operatorId },
    userId: after.userId,
    detail: { ideaId: id, ...patch, ...(before.status !== after.status ? { from: before.status } : {}) },
  });
  if (after.status !== before.status && after.status !== 'open' && !after.hidden) await tellVoters(after);
  return (await forOperators([after]))[0];
}

/** Everyone who voted for it hears where it went, once per idea and status. */
async function tellVoters(idea: repo.IdeaRow): Promise<void> {
  const ideaStatus = idea.status as Exclude<IdeaStatus, 'open'>;
  for (const userId of await repo.voterIds(idea.id)) {
    await notify({
      userId,
      type: 'idea.status',
      actorId: null,
      boardId: null,
      data: { ideaId: idea.id, ideaTitle: idea.title.slice(0, 120), ideaStatus },
      dedupeKey: `idea.status:${idea.id}:${ideaStatus}`,
    }).catch((e) => logError('ideas: could not add a notification', e));
  }
}

// ---- accounts ----

/** For the person's data export: what they posted and what they voted for. */
export async function ideasExportOf(userId: string): Promise<Record<string, unknown>> {
  const { ideas, votedFor } = await repo.exportOf(userId);
  return {
    posted: ideas.map((r) => ({
      id: r.id,
      title: r.title,
      body: r.body,
      status: r.status,
      votes: r.votes,
      createdAt: new Date(r.createdAt).toISOString(),
    })),
    votedFor: votedFor.map((v) => ({ ideaId: v.ideaId, title: v.title, votedAt: new Date(v.votedAt).toISOString() })),
  };
}
