// Ideas: suggestions for improving Freero that people post and vote on (server modules/ideas, web
// /ideas). Anyone may read the list; posting and voting take a signed-in account with a confirmed
// address, one vote per person and idea. Freero's operators set where each idea stands, merge
// duplicates and hide what doesn't belong. Everything people write is plain text, shown as text.
//
// GET    /api/ideas?sort=top|new&status=<IdeaStatus|all>&q=  -> IdeaListResponse (no session needed)
// POST   /api/ideas            body CreateIdeaRequest -> { idea: Idea }  (the author's vote included)
// PUT    /api/ideas/:id/vote   -> { idea: Idea }
// DELETE /api/ideas/:id/vote   -> { idea: Idea }
// GET    /api/operator/ideas?status=<IdeaStatus|all|hidden>  -> { ideas: IdeaForOperator[] }  (404 for non-operators)
// PATCH  /api/operator/ideas/:id  body UpdateIdeaRequest -> { idea: IdeaForOperator }

export const IDEA_STATUSES = ['open', 'planned', 'in_progress', 'done', 'declined'] as const;
export type IdeaStatus = (typeof IDEA_STATUSES)[number];
export const isIdeaStatus = (x: unknown): x is IdeaStatus => typeof x === 'string' && (IDEA_STATUSES as readonly string[]).includes(x);

export const MAX_IDEA_TITLE = 120;
export const MAX_IDEA_BODY = 2000;
/** Ideas one person may have open (not done, declined, merged or hidden) at once. */
export const MAX_OPEN_IDEAS_PER_USER = 10;

export type IdeaSort = 'top' | 'new';

export interface Idea {
  id: string;
  title: string;
  body: string;
  status: IdeaStatus;
  votes: number;
  /** The person asking has voted for it (false when signed out). */
  voted: boolean;
  /** The person asking posted it. */
  mine: boolean;
  /** Merged into this idea (its votes moved there); shown with a link to it. */
  duplicateOf: string | null;
  createdAt: number;
  statusChangedAt: number | null;
}

export interface IdeaListResponse {
  ideas: Idea[];
  /** Signed in with a confirmed address: may post and vote. */
  canPost: boolean;
  signedIn: boolean;
}

export interface CreateIdeaRequest {
  title: string;
  body?: string;
}

export interface IdeaForOperator extends Idea {
  hidden: boolean;
  author: { id: string; name: string; email: string } | null;
}

export interface UpdateIdeaRequest {
  status?: IdeaStatus;
  hidden?: boolean;
  /** Merge into another idea (its votes move there), or null to undo the link. */
  duplicateOf?: string | null;
}
