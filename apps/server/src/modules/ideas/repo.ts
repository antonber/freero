// The only writer of `ideas` and `idea_votes`.
import type { IdeaSort, IdeaStatus } from '@freero/shared';
import { one, query, tx } from '../../platform/db';

export interface IdeaRow {
  id: string;
  userId: string;
  title: string;
  body: string;
  status: IdeaStatus;
  hidden: boolean;
  duplicateOf: string | null;
  createdAt: number;
  statusChangedAt: number | null;
  votes: number;
  voted: boolean;
}

interface Raw {
  id: string;
  user_id: string;
  title: string;
  body: string;
  status: IdeaStatus;
  hidden: boolean;
  duplicate_of: string | null;
  created_at: Date;
  status_changed_at: Date | null;
  votes: number;
  voted: boolean;
}

const toRow = (r: Raw): IdeaRow => ({
  id: r.id,
  userId: r.user_id,
  title: r.title,
  body: r.body,
  status: r.status,
  hidden: r.hidden,
  duplicateOf: r.duplicate_of,
  createdAt: new Date(r.created_at).getTime(),
  statusChangedAt: r.status_changed_at === null ? null : new Date(r.status_changed_at).getTime(),
  votes: Number(r.votes),
  voted: r.voted === true,
});

// $1 is always the person asking (or null): whether they voted.
const SELECT = `SELECT i.id, i.user_id, i.title, i.body, i.status, i.hidden, i.duplicate_of, i.created_at, i.status_changed_at,
    (SELECT count(*) FROM idea_votes v WHERE v.idea_id = i.id)::int AS votes,
    ($1::text IS NOT NULL AND EXISTS (SELECT 1 FROM idea_votes v WHERE v.idea_id = i.id AND v.user_id = $1)) AS voted
  FROM ideas i`;

const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export async function list(f: {
  viewerId: string | null;
  sort: IdeaSort;
  status: IdeaStatus | null;
  q: string | null;
  /** 'public': not hidden, not merged. 'all' / 'hidden': operators. */
  scope: 'public' | 'all' | 'hidden';
  limit: number;
}): Promise<IdeaRow[]> {
  const rows = await query<Raw>(
    `${SELECT}
     WHERE ($2::text IS NULL OR i.status = $2)
       AND ($3::text IS NULL OR i.title ILIKE $3 OR i.body ILIKE $3)
       AND CASE $4::text WHEN 'public' THEN NOT i.hidden AND i.duplicate_of IS NULL WHEN 'hidden' THEN i.hidden ELSE true END
     ORDER BY ${f.sort === 'top' ? 'votes DESC, i.created_at DESC' : 'i.created_at DESC'}, i.id DESC
     LIMIT $5`,
    [f.viewerId, f.status, f.q ? likePattern(f.q) : null, f.scope, f.limit],
  );
  return rows.map(toRow);
}

export async function get(id: string, viewerId: string | null): Promise<IdeaRow | null> {
  const r = await one<Raw>(`${SELECT} WHERE i.id = $2`, [viewerId, id]);
  return r ? toRow(r) : null;
}

/**
 * Posts an idea with its author's vote, unless the author already has `maxOpen` open ideas
 * (not done, declined, merged or hidden). Returns false when over that.
 */
export async function insertWithinLimit(row: { id: string; userId: string; title: string; body: string; createdAt: number }, maxOpen: number): Promise<boolean> {
  return tx(async (t) => {
    // One author's posts in turn (the count and the insert see each other).
    await t.query(`SELECT pg_advisory_xact_lock(hashtext('ideas:' || $1))`, [row.userId]);
    const open = await t.one<{ n: number }>(
      `SELECT count(*)::int AS n FROM ideas WHERE user_id = $1 AND NOT hidden AND duplicate_of IS NULL AND status IN ('open', 'planned', 'in_progress')`,
      [row.userId],
    );
    if (Number(open?.n ?? 0) >= maxOpen) return false;
    const at = new Date(row.createdAt);
    await t.query(`INSERT INTO ideas (id, user_id, title, body, created_at) VALUES ($1, $2, $3, $4, $5)`, [row.id, row.userId, row.title, row.body, at]);
    await t.query(`INSERT INTO idea_votes (idea_id, user_id, created_at) VALUES ($1, $2, $3)`, [row.id, row.userId, at]);
    return true;
  });
}

export async function vote(ideaId: string, userId: string, now: number): Promise<void> {
  await query(`INSERT INTO idea_votes (idea_id, user_id, created_at) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [ideaId, userId, new Date(now)]);
}

export async function unvote(ideaId: string, userId: string): Promise<void> {
  await query(`DELETE FROM idea_votes WHERE idea_id = $1 AND user_id = $2`, [ideaId, userId]);
}

/** Who voted for it (its author included): told when it moves along. */
export async function voterIds(ideaId: string): Promise<string[]> {
  return (await query<{ user_id: string }>(`SELECT user_id FROM idea_votes WHERE idea_id = $1`, [ideaId])).map((r) => r.user_id);
}

/**
 * An operator's change. Merging copies the merged idea's votes onto the one it joins (a person
 * who voted for both counts once). Returns the idea before the change, or null when there is none.
 */
export async function update(id: string, patch: { status?: IdeaStatus; hidden?: boolean; duplicateOf?: string | null }, now: number): Promise<IdeaRow | null> {
  return tx(async (t) => {
    const before = await t.one<Raw>(`${SELECT} WHERE i.id = $2 FOR UPDATE OF i`, [null, id]);
    if (!before) return null;
    if (patch.status !== undefined && patch.status !== before.status)
      await t.query(`UPDATE ideas SET status = $2, status_changed_at = $3 WHERE id = $1`, [id, patch.status, new Date(now)]);
    if (patch.hidden !== undefined) await t.query(`UPDATE ideas SET hidden = $2 WHERE id = $1`, [id, patch.hidden]);
    if (patch.duplicateOf !== undefined) {
      await t.query(`UPDATE ideas SET duplicate_of = $2 WHERE id = $1`, [id, patch.duplicateOf]);
      if (patch.duplicateOf !== null)
        await t.query(
          `INSERT INTO idea_votes (idea_id, user_id, created_at) SELECT $2, user_id, created_at FROM idea_votes WHERE idea_id = $1 ON CONFLICT DO NOTHING`,
          [id, patch.duplicateOf],
        );
    }
    return toRow(before);
  });
}

/** The person's own ideas and the ideas they voted for (their data export). */
export async function exportOf(userId: string): Promise<{ ideas: IdeaRow[]; votedFor: Array<{ ideaId: string; title: string; votedAt: number }> }> {
  const ideas = (await query<Raw>(`${SELECT} WHERE i.user_id = $1 ORDER BY i.created_at`, [userId])).map(toRow);
  const votes = await query<{ idea_id: string; title: string; created_at: Date }>(
    `SELECT v.idea_id, i.title, v.created_at FROM idea_votes v JOIN ideas i ON i.id = v.idea_id WHERE v.user_id = $1 ORDER BY v.created_at`,
    [userId],
  );
  return { ideas, votedFor: votes.map((v) => ({ ideaId: v.idea_id, title: v.title, votedAt: new Date(v.created_at).getTime() })) };
}
