// ============================================================================
// Freero engine — PUBLIC CONTRACT.
//
// Features (src/features/*) and the app (src/app/*) may import ONLY from
// '@engine' (src/engine/index.ts), which re-exports this file plus hooks and
// UI building blocks. Deep imports into the engine fail `npm run check`.
//
// Changing a signature here is an architecture change: make it additive,
// note it in ARCHITECTURE.md, and mention it in your report.
// ============================================================================

import type { ComponentType, CSSProperties, ReactNode } from 'react';
import type {
  ActivityAnswer,
  AnalyticsEvent,
  ClientProductEvent,
  ActivityEntry,
  CatchUpChanges,
  CatchUpSummary,
  ActivityState,
  BoardCall,
  BoardCallResponse,
  BoardCallProvider,
  BoardCallToken,
  SetBoardCallRequest,
  AiActionRequest,
  AiActionResponse,
  AssistantAsk,
  AssistantMessage,
  AssistantTurn,
  GallerySubmitRequest,
  OwnGalleryTemplate,
  AiWorkflow,
  AiWorkflowInput,
  AiWorkflowList,
  AiWorkflowResult,
  BoardElement,
  BoardOutline,
  BoardLayer,
  BoardVersion,
  BoardSettings,
  ElementOf,
  ElementType,
  FieldChip,
  OutlineFeature,
  FontFamily,
  PresenceState,
  ReportReason,
  ReportTarget,
  ResolvedObject,
  Role,
  SessionLimits,
  Sticker,
  StickerSet,
  StickersResponse,
  GifPlaceResponse,
  FigmaFilesResponse,
  FigmaFramesResponse,
  FigmaPlaceResponse,
  MiroImportResponse,
  FigmaStatus,
  GifSearchResponse,
  ShapePack,
  ShapePackCreated,
  ShapePacksResponse,
  StrokeStyle,
  SuggestionRecord,
  SuggestionState,
  TextAlign,
  BoardTrackersResponse,
  TrackerImportRequest,
  TrackerImportResponse,
  TrackerIssuePreview,
  TrackerProject,
  TrackerSendRequest,
  TrackerSendResponse,
  TrackerSprint,
  VerticalAlign,
  CreateDecisionRequest,
  CreateWalkthroughRequest,
  AddWalkthroughVoiceRequest,
  Decision,
  Walkthrough,
  WalkthroughChaptersInput,
  WalkthroughComment,
  WalkthroughReaction,
  WalkthroughCue,
  WalkthroughSummary,
  IcebreakerResult,
  PresentationSession,
} from '@freero/shared';

/** [additive] Where an element lives (see Editor.layerOf and ARCHITECTURE.md "Board layers"). */
export type ElementLayer = 'shared' | BoardLayer;

/** [additive] A pending suggestion (KAI-169) and whether it still applies as proposed. */
export interface Suggestion extends SuggestionRecord {
  state: SuggestionState;
}

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
export interface Point { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }
/**
 * [additive, #111] What a lasso selects: items wholly inside the loop, or every item it encloses
 * or crosses (the marquee's rule).
 */
export type LassoMode = 'inside' | 'touch';

/** What paste / drag-and-drop offers to element importers (`ElementDefinition.importData`). */
export interface ImportData {
  files: File[];
  text: string | null;
  html: string | null;
  /**
   * [additive, KAI-204] Another importer took part of this drop and places it at the drop point:
   * put yours next to it — a free spot near `at` (`findFreeSpot(size, { near: at })`), computed
   * when you create the items — never on `at` itself.
   */
  alongside?: boolean;
}
export interface Camera { x: number; y: number; zoom: number } // world point at screen (0,0) = (x,y)

// ---------------------------------------------------------------------------
// Host — the ONE typed contract between the app shell and the engine.
// The app constructs it; the engine and features consume it. Features never
// import the REST client or router directly.
// ---------------------------------------------------------------------------
export interface HostUser { id: string; name: string; color: string; avatarUrl: string | null }

/**
 * [additive, #178] A board's state as kept on this device: the shared doc and this person's layers
 * (Yjs state updates). `editors` only for someone who reads the board as an owner / editor.
 */
export interface OfflineCopy {
  shared: Uint8Array;
  private?: Uint8Array;
  editors?: Uint8Array;
  /**
   * [additive, FAC-8] Reveals asked for offline and not yet sent (JSON LayerOp[]): kept with the doc
   * changes they belong with (a vote's end), sent first on the next connection.
   */
  ops?: Uint8Array;
}
/** [additive, #178] Where the device copy of a board is kept (see `Host.offline`). */
export interface HostOffline {
  /** The copy kept on this device, or null. */
  load(): Promise<OfflineCopy | null>;
  save(copy: OfflineCopy): Promise<void>;
  /** Access ended for good (or the board was removed): delete the copy. */
  forget(): Promise<void>;
}

/** [additive] A person's own view settings on one board (see `Host.personalViews`). */
export interface HostPersonalViews {
  list(): Promise<Array<{ itemId: string; viewId: string; settings: Record<string, unknown> }>>;
  /** null clears them (back to the saved view). */
  save(itemId: string, viewId: string, settings: Record<string, unknown> | null): Promise<void>;
}

/** [additive, #138] See `Host.stickers` (wire: @freero/shared `StickersResponse`). */
export interface HostStickers {
  list(): Promise<StickersResponse>;
  createSet(name: string): Promise<StickerSet>;
  /** Stores the image (PNG, SVG, WebP or GIF) through the server's upload checks and adds it. */
  add(setId: string, file: Blob, name: string): Promise<Sticker>;
  removeSet(setId: string): Promise<void>;
  remove(setId: string, stickerId: string): Promise<void>;
}

/** [additive, #139] See `Host.gifs` (wire: @freero/shared `GifSearchResponse`, `GifPlaceResponse`). */
export interface HostGifs {
  /** Words to search for ('' for what's trending); `pos` from the previous page's `next`. */
  search(q: string, pos: string | null): Promise<GifSearchResponse>;
  /** Copies a result (its `media`) into the person's uploads: `{ url: '/uploads/…', w, h }`. */
  place(media: string): Promise<GifPlaceResponse>;
}

/** [additive, #171] See `Host.figma` (wire: @freero/shared "Figma frames as images"). */
export interface HostFigma {
  status(): Promise<FigmaStatus>;
  /** Leaves the board for Figma's consent; Figma sends the person back to this board (`?figma=connected`). */
  connect(): void;
  disconnect(): Promise<void>;
  recentFiles(): Promise<FigmaFilesResponse>;
  frames(fileKey: string): Promise<FigmaFramesResponse>;
  /** Renders a frame into the person's uploads: `{ url: '/uploads/…', w, h, link, name }`. Also how a placed frame is refreshed. */
  place(fileKey: string, nodeId: string): Promise<FigmaPlaceResponse>;
}

/** [additive, #62] See `Host.boardImport` (wire: @freero/shared "Board import from Miro"). */
export interface HostBoardImport {
  /**
   * Reads a Miro board (its link or id) with the person's own Miro token, through the server, which
   * keeps neither: pictures come back already copied into their uploads. Rejects with a showable
   * message (token refused, no such board, Miro slowing down). Aborting `signal` (the person
   * cancelled) stops the read, and the server stops copying pictures.
   */
  miro(board: string, token: string, signal?: AbortSignal): Promise<MiroImportResponse>;
}

/** [additive, #4] See `Host.shapePacks` (wire: @freero/shared `ShapePacksResponse`). */
export interface HostShapePacks {
  /** The workspace's packs (for its members), then the person's own library (`personal`). */
  list(): Promise<ShapePacksResponse>;
  /**
   * Uploads `zip` (a ZIP of SVG files) through the server's upload checks and makes it a pack: the
   * workspace's (its owners / admins), or with `personal` one of the person's own, shown to them on
   * every board.
   */
  create(name: string, zip: Blob, opts?: { personal?: boolean }): Promise<ShapePackCreated>;
  rename(packId: string, name: string): Promise<ShapePack>;
  remove(packId: string): Promise<void>;
}

/**
 * [additive, #162] The community template gallery (wire: @freero/shared "Community template
 * gallery"): submit this board as a public template (the server copies only its shared content and
 * holds it for review), and see or withdraw your submissions. Rejections carry a message to show.
 */
export interface HostGallery {
  submit(request: Omit<GallerySubmitRequest, 'boardId'>): Promise<OwnGalleryTemplate>;
  mine(): Promise<OwnGalleryTemplate[]>;
  withdraw(id: string): Promise<void>;
}

/** [additive] Light, dark, or whatever the device uses. */
export type ColorThemeChoice = 'system' | 'light' | 'dark';
/** [additive] See Host.colorTheme. */
export interface HostColorTheme {
  get(): ColorThemeChoice;
  set(theme: ColorThemeChoice): void;
}

/** [#143] One file of a comment message: the thread, the message and its place in the message's list. */
export interface CommentFileRef {
  threadId: string;
  messageId: string;
  index: number;
}

export interface Host {
  user: HostUser;
  board: {
    id: string;
    title: string;
    role: Role;
    /**
     * [additive] False when the board's workspace doesn't let this user export, download or copy
     * its boards (policy; the server enforces copies). Export features hide their commands then.
     * Default true.
     */
    canExport?: boolean;
    /**
     * [additive, #123] False when the board doesn't let this person copy its content to the
     * clipboard (viewers and commenters, when its owner turned "copy and export" off). Copy then
     * puts nothing on the clipboard and says why. Default true.
     */
    canCopy?: boolean;
    /**
     * [additive, #122] This person co-owns the board (role 'editor' that also manages it): they may
     * protect items like the owner (`Editor.mayProtect`). A hint for the UI; the server decides.
     */
    coOwner?: boolean;
    /**
     * [additive] The team workspace the board belongs to, when the user is a full member of it:
     * templates saved from this board may be shared with that team (`saveTemplate`'s
     * `shareWithTeam`, `shareTemplate`). Null/absent: personal templates only.
     */
    team?: {
      name: string;
      /** [additive, #155] The organisation the team belongs to: templates may be published there (`publishTemplate`). */
      company?: string | null;
    } | null;
    /**
     * [additive] False for a visitor without an account (a guest on the board's link, KAI-43):
     * no account services, and the report dialog asks for a contact email. Default true.
     */
    signedIn?: boolean;
    /**
     * [additive] Someone besides its owner can already open the board: its link is on, or it is in a
     * team workspace. Absent: not known here (embeds, the offline sandbox) — features that suggest
     * sharing stay quiet.
     */
    shared?: boolean;
    /**
     * [additive] The board's call link when the board was opened (KAI-134): a meeting URL its
     * editors set, or its own Jitsi room. Read the live value with `call.get()`.
     */
    call?: BoardCall | null;
    /** [additive] The server can give the board a Jitsi room of its own. */
    jitsiCalls?: boolean;
    /**
     * [additive, #149] The operator runs a media server for calls on the board: "Join call" opens the
     * board's own room docked on the board (`call.token()`), unless its editors set a meeting link.
     */
    dockedCalls?: BoardCallProvider;
    /**
     * [additive] Live embeds (KAI-127): `enabled` false when the board's workspace turned them off
     * (links stay preview cards); `extraOrigins` are https origins the server's operator allows to
     * be framed besides the built-in providers. Absent: on, no extra origins.
     */
    embeds?: { enabled: boolean; extraOrigins: string[] };
    /**
     * [additive, KAI-152] This board is shown live INSIDE another object (LiveBoardView): items that
     * would embed other live objects (a doc item) show a card instead, so embeds never nest without end.
     */
    embedded?: boolean;
  };
  /** Full ws URL prefix; engine connects WebsocketProvider(syncUrl, board.id, doc). */
  syncUrl: string;
  /**
   * [additive] Where this person's own view settings for this board are kept (personal overrides
   * of a collection's saved views, `Editor.setPersonalView`): per person, on the server, so they
   * follow them to other devices. Absent (offline sandbox, guests, embeds): the engine keeps them
   * in this browser only. Settings are opaque JSON to the host.
   */
  personalViews?: HostPersonalViews;
  /**
   * [additive, #138] The board's workspace's own sticker sets (server modules/stickers). Absent
   * (offline sandbox, guests without an account, embeds): no team stickers. Rejections carry a
   * message that can be shown (too large, not an image, not allowed).
   */
  stickers?: HostStickers;
  /**
   * [additive, #139] GIF search in the sticker panel, through the server (the browser never talks
   * to the provider). Absent where the operator configured no GIF provider, the workspace turned it
   * off, and in the sandbox, embeds and for guests without an account: no GIF tab.
   */
  gifs?: HostGifs;
  /**
   * [additive, #171] Place frames from Figma as images, through the person's own Figma account and
   * the server (tokens never reach the browser). Absent where the operator registered no Figma app,
   * in the sandbox, embeds and for guests: no Figma picker.
   */
  figma?: HostFigma;
  /**
   * [additive, #62] Import a board from another whiteboard's API with the person's own token (Miro).
   * Absent where the operator turned it off, in the sandbox, embeds and for guests: files only.
   */
  boardImport?: HostBoardImport;
  /**
   * [additive, #4] The board's workspace's own shape packs (server modules/shapepacks): uploaded
   * SVG icon sets, placed as icon elements that hold their drawing. Absent (offline sandbox, guests
   * without an account, embeds): no packs. Rejections carry a message that can be shown.
   */
  shapePacks?: HostShapePacks;
  /** [additive, #162] Absent for guests without an account, embeds and the offline sandbox: nothing to publish. */
  gallery?: HostGallery;
  /**
   * [additive] WebSocket subprotocols the board's socket offers: how a page without the session
   * cookie signs in (a live view inside an AI assistant sends its short-lived token, KAI-171).
   */
  syncProtocols?: string[];
  /**
   * [additive] The server closed the board's socket for good, with its close code: access gone
   * (4401 / 4403), the board removed, too many visitors on a board embedded on another site
   * (WS_CLOSE_EMBED_FULL, #60), or a change this tab holds refused as too large (1009). The board shows its own banner either way; a host that can offer
   * more (an embed: sign in again, open in Freero) does it here. Called once per board load.
   */
  onConnectionEnded?(end: { code: number; reason: string }): void;
  /**
   * [additive, #178] A copy of this board kept on this device, so it opens and can be edited
   * offline and syncs on reconnect. Absent: nothing is kept (guests, embeds, a workspace whose
   * policy forbids offline copies). The engine reads it before connecting, saves after the first
   * sync and after changes, keeps the editors layer only while this person reads it as an
   * owner / editor, and forgets the copy when the server ends access for good. Bytes are opaque to
   * the host (it encrypts them at rest).
   */
  offline?: HostOffline;
  uploadImage(file: Blob): Promise<{ url: string }>;
  /**
   * [additive] Stores a document (PDF) with the board's uploads, under the same per-account quota
   * as images. Rejects with an Error whose message can be shown (too large, quota reached).
   * Offline sandbox: a data: URL. [additive] Video and audio (`file.type` video/* or audio/*) go
   * the same way, under their own size cap: the server keeps them only when their bytes are a
   * container it serves for playback, else it rejects with `status` 415 on the Error.
   */
  uploadFile(file: Blob): Promise<{ url: string }>;
  /**
   * [additive] Stores any other file as an ATTACHMENT (a file card): opaque bytes the server never
   * serves inline, only through `downloadFile` from a board. Same quota, its own size cap. Rejects
   * with a showable message. Offline sandbox: a data: URL. Absent where uploads are impossible.
   */
  uploadAttachment?(file: Blob): Promise<{ url: string }>;
  /**
   * [additive] Saves the file of an item on THIS board (a file card, a video or audio item) to the
   * person's computer under the item's name. The server checks the workspace's downloads policy
   * (`board.canExport`) and records it in the audit log; rejects with a showable message (not
   * allowed, removed by moderators, gone). Absent where nothing can be downloaded.
   */
  downloadFile?(item: { id: string; src: string; name: string }): Promise<void>;
  /**
   * [additive, #143] Files on comment messages (uploaded with `uploadAttachment`): served only from
   * THIS board to someone who can read the message. `imageUrl`: a same-origin URL that shows an
   * image attachment inline (any role); `download` saves a file under its name (the downloads
   * policy applies, audited). Absent where comment files can't be fetched (offline sandbox, embeds).
   */
  commentFile?: {
    imageUrl(ref: CommentFileRef): string;
    download(ref: CommentFileRef & { name: string }): Promise<void>;
  };
  renameBoard(title: string): Promise<void>;
  /**
   * [additive, KAI-137] Saves this board as a `.freero` backup file: built by the SERVER from what
   * this person may read (never others' drafts; hidden frames' contents only for owners/editors),
   * with the files it shows, refused like any export by the workspace's downloads policy
   * (`board.canExport`) and audited. Rejects with a showable message. Absent in the offline sandbox
   * and for visitors without an account.
   */
  downloadBackup?(): Promise<void>;
  /**
   * [additive, KAI-137] Hands a `.freero` file (dropped on the board, opened with the installed app)
   * to the app's restore flow: it becomes a NEW board where the person chooses, never content of
   * this one. Absent where no board can be created (offline sandbox, visitors).
   */
  openBackup?(file: File): void;
  /**
   * [additive, KAI-218] What someone shared into the installed app (the system share sheet) and
   * chose to put on THIS board: images already stored with their uploads, a link, text. Handed
   * over once (null afterwards, after a reload, and on any other board).
   */
  takeShared?(): SharedContent | null;
  /**
   * [additive] Tells the server a board export (image, PDF) was made in the browser, for the
   * workspace's audit log. Fire and forget; export features call it after each download. Absent in
   * the offline sandbox.
   */
  reportExport?(format: string): void;
  saveThumbnail(dataUrl: string): Promise<void>;
  /**
   * [additive] Opens the app's "Report a problem" dialog (bugs, broken things — not abuse, see
   * `report`): it takes a screenshot of what the person sees, then asks for a note. `role`: their
   * live role on this board, sent with the report. Absent for visitors without an account and in
   * the offline sandbox.
   */
  reportProblem?(context: { role: Role }): void;
  /**
   * [additive] The person's app theme (the app keeps it with their account): read it, change it.
   * Absent where the page follows something else (the live view in an AI assistant).
   */
  colorTheme?: HostColorTheme;
  /** Opens the board's share dialog. [additive] `from`: what offered it (the share nudge), for product analytics. */
  openShareDialog(from?: 'nudge'): void;
  navigate(path: string): void;
  /**
   * Lightweight toast from anywhere. [additive] `opts.action` adds one button (e.g. "Go"); toasts
   * with an action stay up longer.
   */
  notify(message: string, kind?: 'info' | 'success' | 'error', opts?: NotifyOptions): void;
  /**
   * [additive] Counts a product event for the service's analytics (Google Analytics, only where the
   * server has it on and the person accepted; ARCHITECTURE.md "Analytics"). The events and the
   * values they may carry are a closed list (`AnalyticsEvent`, @freero/shared): never a title,
   * content, name or id. Absent (offline sandbox, embeds, tests): nothing is counted.
   */
  track?(event: AnalyticsEvent): void;
  /**
   * [additive] Counts one of the events only the app sees (`ClientProductEvent`, @freero/shared: the
   * share nudge) in the server's product analytics; same rules and opt-outs as `track`. Absent:
   * nothing is counted.
   */
  trackProduct?(event: ClientProductEvent): void;
  /**
   * Current time on the SERVER's clock (ms). Use it for anything shared that is time-based
   * (timers, deadlines) so clients with skewed clocks agree. Falls back to the local clock
   * until measured, and offline.
   */
  serverNow(): number;
  /**
   * [additive, FAC-9] The server's time once this page has measured its clock, else null (and a
   * measurement starts). Writers of shared deadlines (a timer's `endsAt`, a vote's timer) use it and
   * write nothing while it is null: a deadline in an unmeasured local clock is off by that clock's
   * skew for everyone else, and the server enforces some of them on its own clock. Absent (offline
   * sandbox, tests): `serverNow()` is the only clock there is and is used as is.
   */
  measuredServerNow?(): number | null;
  /**
   * [additive, FAC-9] The board's socket (re)connected: the host re-measures what may have drifted
   * while it was away (the server clock).
   */
  onConnected?(): void;
  /**
   * [additive] Everyone with access to this board (owner + invited members), including people
   * who have never been online here. Offline sandbox: just the local user. Rejects when the
   * directory can't be loaded; callers fall back to presence.
   */
  listMembers(): Promise<HostUser[]>;
  /**
   * [additive] Current profiles (name, color, photo) of these users, for ids the board shows: people
   * with access, and anyone who wrote or is @mentioned in its comments — also after they left.
   * Other ids (and deleted accounts) are simply missing from the result. Offline sandbox: the
   * local user only.
   */
  lookupUsers(ids: string[]): Promise<HostUser[]>;
  /**
   * [additive] Shares this board with an email address (owner/editor; the server checks). An
   * existing account becomes a member right away (`{ user }`; someone who already has access is
   * returned as they are, their role unchanged); any other address gets an emailed invite
   * (`{ pendingEmail }`). Rejects with a message that can be shown (no permission, email not
   * verified, role conflict).
   */
  inviteMember(email: string, role: 'editor' | 'commenter' | 'viewer'): Promise<{ user: HostUser } | { pendingEmail: string }>;
  /**
   * [additive] Link preview for a pasted URL (title, description, image), fetched by the SERVER
   * (never from the browser: no third-party requests from viewers, no CORS). `image` is a data
   * URL (already fetched and size-capped) or null. Rejects when the URL can't be previewed
   * (offline sandbox, private address, timeout); callers fall back to a plain link card.
   */
  unfurl(url: string): Promise<LinkPreview>;
  /**
   * [additive] Resolves Freero object addresses (`freero://…`, see @freero/shared objects.ts) for
   * THIS viewer: title, type and a small preview of what they may see; `unavailable` (nothing
   * else) for what they may not see or what no longer exists. Calls made together go out as one
   * request. Absent / rejecting where there is no server (callers show the address unresolved).
   */
  resolveObjects?(uris: string[]): Promise<ResolvedObject[]>;
  /**
   * [additive] Copies an image placed by URL into the board's uploads — fetched by the SERVER, so
   * hosts without CORS work too — and resolves with its own URL (same origin: exports can read
   * it). Rejects when the server can't fetch it (private address, not an image, too large, rate
   * limit) or there is no server (offline sandbox); callers keep the original URL.
   */
  importImage(url: string): Promise<{ url: string }>;
  /**
   * [additive] The bytes of a remote image, fetched by the server (nothing stored). Exports use it
   * for images a board still links from hosts without CORS. Rejects like `importImage`.
   */
  fetchImage(url: string): Promise<Blob>;
  /**
   * [additive] Saved templates (a board or selection someone saved for reuse) the user may insert:
   * their own today; also their workspace's once workspaces exist — so compare `ownerId` with
   * `user.id` before offering owner-only actions (delete). Newest first. Rejects offline / when
   * the list can't be loaded.
   */
  listTemplates(): Promise<SavedTemplateInfo[]>;
  /** [additive] The content of a saved template, ready for `Editor.insertElements`. */
  loadTemplate(id: string): Promise<ElementsSnapshot>;
  /**
   * [additive] Saves content (from `Editor.exportElements`) as a template owned by the user.
   * `thumbnail` is a PNG/JPEG/WebP data URL (≤ 512 KB) or null. Rejects with a message fit for a
   * toast (over the limit, too large, offline sandbox).
   */
  saveTemplate(template: {
    name: string;
    description: string;
    thumbnail: string | null;
    content: ElementsSnapshot;
    /** [additive] Share it with `board.team` right away. */
    shareWithTeam?: boolean;
  }): Promise<SavedTemplateInfo>;
  /**
   * [additive] Shares one of the user's own templates with `board.team`, or stops sharing a team
   * template (its owner, or an admin of its workspace: `canUnshare`). Sharing rejects when there
   * is no team to share with (offline sandbox, personal board).
   */
  shareTemplate(id: string, shared: boolean): Promise<SavedTemplateInfo>;
  /**
   * [additive, #155] Publishes one of the user's own templates to `board.team.company` (every
   * workspace of the company sees it), or withdraws it. Rejects when the company lets only admins
   * publish, or an admin locked it. Absent: no company here.
   */
  publishTemplate?(id: string, published: boolean): Promise<SavedTemplateInfo>;
  /** [additive] Deletes one of the user's own saved templates. */
  deleteTemplate(id: string): Promise<void>;
  /**
   * [additive] Version history of this board (editors and owners only; every call rejects for
   * other roles and in the offline sandbox, with a message fit for a toast).
   */
  versions: VersionHistory;
  /**
   * [additive] The board's activity, newest first (wire: @freero/shared `ActivityEntry`): what
   * people did, one entry per person per burst of work, as the SERVER saw it — never content of
   * hidden frames for viewers/commenters, never private drafts. `before`: entries that ended before
   * this instant (paging). Absent in the offline sandbox.
   *
   * `catchUp` / `catchUpChanges` [additive]: "changes since your last visit" (wire: @freero/shared
   * `CatchUpSummary` / `CatchUpChanges`) — what OTHER people changed since this person last had
   * the board open, as the server recorded it. Absent for guests (no account to remember a visit).
   */
  activity?: {
    list(before?: number): Promise<{ entries: ActivityEntry[]; hasMore: boolean }>;
    catchUp?(): Promise<CatchUpSummary>;
    catchUpChanges?(): Promise<CatchUpChanges>;
  };
  /**
   * [additive] Reports this board, an item on it, an uploaded file it shows or a comment to
   * Freero's moderators (KAI-142). Anyone who can open the board may. Rejects with a message fit
   * for a toast (rate limit, offline sandbox, the board is gone).
   */
  report(report: ContentReport): Promise<void>;
  /**
   * [additive] AI actions on this board (KAI-101/102), present only when the server says this user
   * may use AI here (the operator configured a provider, the workspace turned it on, the user may
   * edit). Absent: hide every AI entry point. `run` rejects with a message fit for a toast (budget
   * used up, rate limit, the model's answer unusable); nothing is written by a 'preview' run.
   */
  ai?: HostAi;
  /**
   * [additive, #1] The board assistant, present when the server says this person may ask it here
   * (also viewers and commenters: it reads the board as they see it). It never writes the board:
   * what it proposes arrives as suggestions (`canPropose`: only for people who can edit). Calls
   * reject with a message fit for the panel (budget used up, rate limit, the model's answer unusable).
   */
  assistant?: HostAssistant;
  /**
   * [additive] Why AI can't be used here by this person, in words fit for the UI ("AI is off for
   * this workspace…", "…need edit access"): set when the server offers AI on this instance but not
   * to them on this board, so an AI action can show greyed out with the reason. Absent when `ai`
   * is set, and when AI doesn't exist on this server at all (then no AI entry point shows).
   */
  aiUnavailable?: string;
  /**
   * [additive] Issue trackers (KAI-153/154), present only when the server listed at least one
   * tracker connection this person may use on this board (they can edit, and their team or they
   * themselves connected one). Absent: hide every tracker entry point. Calls reject with a message
   * fit for a toast (the tracker refused, the item is already linked, rate limit).
   */
  trackers?: HostTrackers;
  /**
   * [additive] The board's call link (KAI-134): anyone on the board reads it, owners and editors
   * set it (`set` rejects with a showable message: not https, no Jitsi on this server, no
   * permission). Absent in the offline sandbox.
   */
  call?: {
    get(): Promise<BoardCallResponse>;
    set(request: SetBoardCallRequest): Promise<BoardCallResponse>;
    /** [additive, #149] A token for the board's room on the operator's media server (rejects: none, or no access). */
    token?(): Promise<BoardCallToken>;
  };
  /**
   * [additive] Live audience activities (KAI-132): answers go to the SERVER, never into the board
   * (it publishes only results into the `engageResults` collection). Every call resolves with the
   * caller's view of the activity and rejects with a showable message. Absent in the offline sandbox.
   */
  engage?: HostEngage;
  /**
   * [additive, #150] Icebreakers: asks the SERVER to spin a wheel, roll dice or shuffle speakers;
   * the result reaches every client through the `icebreakerResults` collection (the call resolves
   * with it too). Rejects with a showable message (not allowed now, nothing to spin). Absent offline.
   */
  icebreakers?: { roll(elementId: string): Promise<IcebreakerResult> };
  /**
   * [additive, #146] Who presents this board, kept by the SERVER (`presentation` collection): start
   * (refused while someone else on the board presents, unless you facilitate or own it), hand off
   * to someone on the board (the presenter, the facilitator or the owner), end. Rejects with a
   * showable message. Absent offline: presenting stays local.
   */
  presentation?: {
    start(frameId: string | null): Promise<PresentationSession | null>;
    handoff(to: string, frameId: string | null): Promise<PresentationSession | null>;
    end(): Promise<PresentationSession | null>;
  };
  /**
   * [additive] Async walkthroughs of this board (KAI-133; wire: @freero/shared walkthroughs.ts):
   * recordings of someone's voice (and camera) with the path they took over the board. Anyone who
   * can open the board watches; the server decides who records, comments and changes them, and
   * rejects with a showable message. Absent where there is no server (offline sandbox, previews).
   */
  walkthroughs?: HostWalkthroughs;
  /**
   * [additive] Decision snapshots (KAI-161; wire: @freero/shared decisions.ts): freeze the board or
   * a frame under a name, read-only, with its own address. Editors and owners create and delete;
   * anyone who can open the board lists and opens them (`/decision/<id>`). Absent without a server.
   */
  decisions?: HostDecisions;
  /**
   * [additive, KAI-162] Docs from the board: a doc is its own object (`freero://doc/<id>`, page
   * `/doc/<id>`) with its own access, document and socket. Absent where there are no docs (the
   * offline sandbox, guests): hide doc entry points.
   */
  docs?: HostDocs;
}

/** [additive] `Host.docs` (KAI-162). Calls reject with a message fit for a toast. */
export interface HostDocs {
  /** Socket prefix of docs (`useObjectDoc(id, syncUrl)`): the server checks the reader's access to EACH doc. */
  syncUrl: string;
  /** A new doc next to this board (its workspace and project when the person may create there), optionally from Markdown. */
  create(input: { title?: string; markdown?: string }): Promise<{ id: string; title: string }>;
  /** Saves the doc as a Markdown file (the downloads policy of its workspace applies; recorded as an export). */
  exportMarkdown(docId: string): Promise<void>;
  /** Opens the access request page of a doc this person can't open. */
  requestAccess(docId: string): void;
}

/** [additive, KAI-218] `Host.takeShared`: images as `/uploads/<name>` URLs (stored already), a link, text. */
export interface SharedContent {
  images: string[];
  link: string | null;
  text: string | null;
  title: string | null;
}

/** [additive] `Host.walkthroughs` (wire: @freero/shared walkthroughs.ts). */
export interface HostWalkthroughs {
  list(): Promise<WalkthroughSummary[]>;
  get(id: string): Promise<Walkthrough>;
  /** Stores the recording (an upload of this user's: quota, size cap) and the walkthrough over it. */
  create(recording: Blob, request: Omit<CreateWalkthroughRequest, 'mediaUrl'>): Promise<Walkthrough>;
  /** [additive, #128] Stores this person's recording as their voice in someone else's recording session. */
  addVoice?(recording: Blob, request: Omit<AddWalkthroughVoiceRequest, 'mediaUrl'>): Promise<void>;
  rename(id: string, title: string): Promise<Walkthrough>;
  remove(id: string): Promise<void>;
  /** "I watched it" (counted once per person; visitors without an account aren't counted). */
  viewed(id: string): Promise<void>;
  comments(id: string): Promise<WalkthroughComment[]>;
  comment(id: string, comment: { atMs: number; text: string }): Promise<WalkthroughComment>;
  deleteComment(id: string, commentId: string): Promise<void>;
  /** Captions typed by hand (an empty list removes them). */
  setCaptions(id: string, cues: WalkthroughCue[]): Promise<Walkthrough>;
  /** Whether this person may have AI make captions here (the board's AI provider only), and why not. */
  captionsStatus(): Promise<{ available: boolean; reason?: string }>;
  /** Captions by the board's AI provider (rejects with the reason when AI isn't available). */
  transcribe(id: string): Promise<Walkthrough>;
  /** Saves the recording to this computer, when the board's downloads policy allows (`board.canExport`). */
  download?(id: string, title: string): Promise<void>;
  /** [additive, #127] The summary and chapters (its author, owners, editors; empty ones remove them). */
  setChapters?(id: string, body: WalkthroughChaptersInput): Promise<Walkthrough>;
  /** [additive, #127] A draft from the captions by the board's AI provider, saved nowhere (rejects with the reason). */
  draftChapters?(id: string): Promise<WalkthroughChaptersInput>;
  /** [additive, #127] Emoji reactions at moments (who left them isn't said: `mine` only). */
  reactions?(id: string): Promise<WalkthroughReaction[]>;
  react?(id: string, reaction: { atMs: number; emoji: string }): Promise<WalkthroughReaction>;
  unreact?(id: string, reactionId: string): Promise<void>;
}

/** [additive] `Host.decisions` (wire: @freero/shared decisions.ts). */
export interface HostDecisions {
  list(): Promise<Decision[]>;
  create(request: CreateDecisionRequest): Promise<Decision>;
  remove(id: string): Promise<void>;
}

/** [additive] `Host.engage` (wire: @freero/shared `ActivityState`, `ActivityAnswer`). */
export interface HostEngage {
  state(activityId: string): Promise<ActivityState>;
  answer(activityId: string, answer: ActivityAnswer): Promise<ActivityState>;
  withdraw(activityId: string): Promise<ActivityState>;
  ask(activityId: string, text: string): Promise<ActivityState>;
  upvote(activityId: string, questionId: string, on: boolean): Promise<ActivityState>;
  /** Owners and editors. */
  moderate(activityId: string, questionId: string, patch: { answered?: boolean; hidden?: boolean }): Promise<ActivityState>;
  reveal(activityId: string, revealed: boolean): Promise<ActivityState>;
  clear(activityId: string): Promise<ActivityState>;
  /** [additive, #147] Owners and editors: a quiz's right answers (question id -> option ids), kept on the server. */
  setKey?(activityId: string, key: Record<string, string[]>): Promise<ActivityState>;
  /** [additive, #147] Owners and editors: open a quiz question (`step`, -1 = back to the start) or show the open one's answer. */
  runQuiz?(activityId: string, run: { step: number } | { showAnswer: true }): Promise<ActivityState>;
  /**
   * [additive, #147] Owners and editors: a copied quiz takes the answer key of the quiz it was copied
   * from (read on the server), when they may edit the board it came from.
   */
  copyKey?(activityId: string, from: { boardId: string; activityId: string }): Promise<ActivityState>;
}

/** [additive] `Host.trackers` (wire: @freero/shared trackers.ts). */
export interface HostTrackers {
  connections: BoardTrackersResponse['connections'];
  /** The connection's projects (Jira), teams (Linear) or repositories (GitHub), and its import query language. */
  projects(connectionId: string): Promise<{ projects: TrackerProject[]; queryLanguage: string }>;
  /** Exactly what `send` would create, nothing written. */
  preview(request: TrackerSendRequest): Promise<TrackerIssuePreview[]>;
  /** Creates the issue(s) and links the items; the badge arrives on the board from the server. */
  send(request: TrackerSendRequest): Promise<TrackerSendResponse>;
  /** Issues matching a query become linked cards (issues already here are skipped). */
  importIssues(request: TrackerImportRequest): Promise<TrackerImportResponse>;
  /** [additive] A project's sprints / cycles / iterations (#119); `fieldName` null: the tracker has none. */
  sprints?(connectionId: string, project: string): Promise<{ sprints: TrackerSprint[]; fieldName: string | null }>;
  /** [additive] The issue types a project can create (#43), and the connection's preferred one. */
  issueTypes?(connectionId: string, project: string): Promise<{ issueTypes: string[]; preferred: string | null }>;
  /** Syncs one linked issue now. */
  sync(linkId: string): Promise<void>;
  /** Stops syncing: the items lose their badge, the issue stays in the tracker. */
  unlink(linkId: string): Promise<void>;
}

/** [additive] `Host.ai` (wire: @freero/shared `AiActionRequest` / `AiActionResponse`). */
export interface HostAi {
  /** Where board content goes ("Anthropic (Claude) · claude-sonnet-5-5"), for the data notice. */
  provider: string;
  /** Who set the provider up: the Freero server's operator or the workspace's admins. */
  source: 'instance' | 'workspace';
  run(request: AiActionRequest): Promise<AiActionResponse>;
}

/** [additive, #1] See `Host.assistant` (wire: @freero/shared "The board assistant"). */
export interface HostAssistant {
  /** Where board content goes ("Anthropic (Claude) · claude-sonnet-5-5"), for the data notice. */
  provider: string;
  source: 'instance' | 'workspace';
  /** This person can edit: the assistant may propose changes (as suggestions). */
  canPropose: boolean;
  /** Their own conversation on this board, oldest first. */
  conversation(): Promise<AssistantMessage[]>;
  ask(request: AssistantAsk): Promise<AssistantTurn>;
  /** Forgets their conversation on this board. */
  clear(): Promise<void>;
  /** [additive, #1] Saved workflows: absent from older apps' hosts. */
  workflows?: HostAiWorkflows;
}

/**
 * [additive, #1] Saved AI workflows (wire: @freero/shared "Saved AI workflows"): the person's own and
 * those shared with the board's workspace. `run` is an assistant turn with the workflow's
 * instruction, for people who can edit; what it changes arrives ONLY as pending suggestions.
 */
export interface HostAiWorkflows {
  list(): Promise<AiWorkflowList>;
  create(input: AiWorkflowInput): Promise<AiWorkflow>;
  update(id: string, patch: Partial<AiWorkflowInput>): Promise<AiWorkflow>;
  remove(id: string): Promise<void>;
  /** `ids`: the items selected (used by workflows that run on the selection). */
  run(id: string, ids: string[]): Promise<AiWorkflowResult>;
}

/** [additive] What `Host.report` sends (wire: @freero/shared `ReportRequest`, without the board id). */
export interface ContentReport {
  target: ReportTarget;
  reason: ReportReason;
  note: string;
  /** [additive] Visitors without an account (`board.signedIn === false`): where to send the outcome. */
  contactEmail?: string;
}

/**
 * [additive] `Host.versions`. A version's `state` is opaque board content: show it with
 * `<StaticBoardView state>`; never apply it to the live board yourself — `restore` does that on
 * the server, as a new change every collaborator receives.
 */
export interface VersionHistory {
  /** Newest first (wire: @freero/shared `BoardVersion`). */
  list(): Promise<BoardVersion[]>;
  /** The full content of a version (for previews). */
  load(id: number): Promise<Uint8Array>;
  /** Keeps the board as it is right now (everyone's latest edits) as a named version. */
  nameCurrent(name: string): Promise<BoardVersion>;
  /** Names / renames a version (named versions are never pruned). */
  rename(id: number, name: string): Promise<BoardVersion>;
  /**
   * Restores a version for everyone. Resolves with the 'before-restore' version that holds the
   * board as it was just before: restoring THAT one undoes the restore. Comments, votes and the
   * timer are left as they are.
   */
  restore(id: number): Promise<BoardVersion>;
}

/** [additive] A saved template as `Host.listTemplates` lists it (wire: @freero/shared `SavedTemplateSummary`). */
export interface SavedTemplateInfo {
  id: string;
  name: string;
  description: string;
  /** Preview image URL, or null. */
  thumbnail: string | null;
  ownerId: string;
  /** [additive] Shared with a team workspace (its members see it), not only its owner. */
  shared?: boolean;
  /** [additive] Who saved it (shown on team templates: "Shared by …"). */
  ownerName?: string;
  /**
   * [additive] The user may stop sharing it with its team (`shareTemplate(id, false)`): its owner,
   * or an owner/admin of the workspace it is shared with.
   */
  canUnshare?: boolean;
  /** [additive, #155] Published to this company (its name): every workspace of it sees the template. */
  company?: string | null;
  /** [additive, #155] Locked by admins: anyone may use it, only admins change or remove it. */
  locked?: boolean;
  elementCount: number;
  createdAt: number;
}

/**
 * [additive] A portable copy of board content: elements (ids as on the source board) plus what
 * they keep outside the elements map (`ElementDefinition.copyContent`, by source id). What copy
 * puts on the clipboard; `Editor.exportElements` makes one, `Editor.insertElements` inserts one.
 */
export interface ElementsSnapshot {
  elements: BoardElement[];
  content?: Record<string, unknown>;
}

/** [additive] What `Host.unfurl` resolves to (wire format: @freero/shared `UnfurlResponse`). */
export interface LinkPreview {
  /** Final URL after redirects. */
  url: string;
  title: string | null;
  description: string | null;
  siteName: string | null;
  /** data: URL of the preview image (server-fetched, size-capped), or null. */
  image: string | null;
}

/** [additive] Extras for `Host.notify`. */
export interface NotifyOptions {
  action?: { label: string; run(): void };
}

// ---------------------------------------------------------------------------
// Elements
// ---------------------------------------------------------------------------
/** Fields the engine fills in automatically on create. */
type AutoFields = 'id' | 'z' | 'createdBy' | 'createdVia' | 'createdAt' | 'updatedAt' | 'rotation';
export type NewElement<T extends ElementType = ElementType> =
  Omit<ElementOf<T>, AutoFields> & Partial<Pick<ElementOf<T>, AutoFields>>;

export type ElementPatch<T extends BoardElement = BoardElement> =
  Partial<Omit<T, 'id' | 'type' | 'createdBy' | 'createdVia' | 'createdAt'>>;

export interface ElementRenderProps<T extends BoardElement = BoardElement> {
  element: T;
  selected: boolean;
  /** True while this element's text is being edited locally. */
  editing: boolean;
  zoom: number;
  /**
   * [additive] Space other features' decorations draw over inside this element's box (world
   * units, per side; `DecorationDefinition.reserve`). Lay text out clear of it (sticky text above
   * the tag chips). Undefined when no decoration reserves anything.
   */
  reserved?: Insets;
  /**
   * [additive] How the container this element sits in wants it shown
   * (`ElementDefinition.presentChild` of the container): an accent colour, field chips, density.
   * Null/undefined outside such a container. Derived when drawn, never written onto the element.
   */
  presentation?: ChildPresentation | null;
}

/**
 * [additive, #131] What `ElementDefinition.lowDetail` paints with: a canvas the engine shares
 * between every item drawn in low detail, in the item's own units (0, 0 at its top left; the
 * engine places, scales and turns it). Colours are CSS colours, `transparent`, or `canvasInk(…)`
 * values (the engine resolves them for the page's theme, as the full drawing's CSS would).
 */
export interface LowDetailPaint {
  /** The item is selected: paint what has no box of its own (a line) in the selection colour. */
  readonly selected: boolean;
  /** The selection colour, for that. */
  readonly selectionColor: string;
  /** How the item's container wants it shown (a kanban's colour-by accent), as `Component` gets it. */
  readonly presentation: ChildPresentation | null;
  /** [additive, #185] The zoom the canvas paints at: a line `1 / zoom` wide is one screen pixel (a hairline). */
  readonly zoom: number;
  /**
   * Fills and/or outlines the item's box (the outline inside it, like a CSS border). `radius`
   * rounds the corners; `round` makes it the ellipse in the box. `alpha` fades the fill only,
   * [additive, #185] `strokeAlpha` the outline.
   */
  box(o: { fill?: string | null; stroke?: string | null; strokeWidth?: number; radius?: number; round?: boolean; alpha?: number; strokeAlpha?: number }): void;
  /**
   * [additive, #185] A surface colour (a frame's fill) as this page shows it: a light one dark on a
   * dark page, as the full drawing's `fr-canvas-surface` does (engine/canvas/theme.ts).
   */
  surface(color: string): string;
  /**
   * [additive] An ink (text bars, an outline, a line) as the full drawing's `useCanvasInk()` paints
   * it for this item: by what is shown behind it on a dark page (engine/canvas/theme.ts `inkOn`).
   */
  ink(color: string): string;
  /** Fills a rectangle (bars standing for lines of text). */
  rect(x: number, y: number, w: number, h: number, color: string, alpha?: number): void;
  /** Fills a polygon given in fractions of the box (0–1): a diamond's silhouette. */
  polygon(points: ReadonlyArray<readonly [number, number]>, color: string, alpha?: number): void;
  /** Straight runs through `points`. */
  line(points: ReadonlyArray<{ x: number; y: number }>, color: string, width: number): void;
  /** Fills the box with the colour the picture at `src` reads as (worked out once in the background; `fallback` until then, or if it can't be read). */
  picture(src: string, fallback: string): void;
}

/**
 * [additive] What a container tells a child about how to show it (a kanban's view settings for its
 * cards): drawn by the CHILD's own component, so the container never draws or imports the child.
 */
export interface ChildPresentation {
  /** Accent colour to draw instead of the element's own (its own stays stored). */
  accent?: string | null;
  /** Fields to show, in order (only those with a value). */
  chips?: FieldChip[];
  /** How much of the element's own text shows: 'compact' leaves secondary text out. */
  density?: 'compact' | 'comfortable';
  /**
   * [additive] Drawn faded: this viewer's own filter leaves it out (a kanban's "filter for me").
   * Only ever personal and only a look: it stays on the board, hit-tested and selectable, and its
   * size never depends on it.
   */
  muted?: boolean;
}

/** [additive] What `ElementDefinition.normalize` is told besides the element. */
export interface NormalizeContext {
  /** The container's SAVED presentation of this element (never a personal override): sizes are shared. */
  presentation: ChildPresentation | null;
}

/** Distances from each edge of a box, in world units. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export type ResizeMode =
  | 'free'         // any aspect
  | 'aspect'       // always keep aspect ratio (images, emoji)
  | 'scale'        // scale content including font size (text), keep aspect
  | 'width-only'   // text with autoWidth=false wraps; height auto
  | 'none';

/** [additive] How an item type reads in lists and menus (Layers, Find, "Select only ▸ …"). */
export interface ElementLabel {
  /** One item: 'Sticky note'. */
  one: string;
  /** Several, as a menu entry: 'Sticky notes'. */
  many: string;
}

/** Any icon component accepting lucide-style props (lucide-react icons fit as-is). */
export type IconComponent = ComponentType<{ size?: number | string; strokeWidth?: number | string }>;

export interface ElementDefinition<T extends ElementType = ElementType> {
  type: T;
  /**
   * [additive] The type's name, defined once by its feature. Layers, Find and "Select only"
   * read it through `describeElementType`; without it they fall back to the capitalised type.
   */
  label?: ElementLabel;
  /** [additive] The type's icon in those lists (default: a plain square). */
  icon?: IconComponent;
  /** World-space renderer. Must be pure and cheap; the engine memoizes per element. */
  Component: ComponentType<ElementRenderProps<ElementOf<T>>>;
  /**
   * [additive, #131] How the live canvas paints this type while zoomed out to low detail
   * (engine/canvas/detail.ts): fill and outline in its box, no text layout, on one canvas shared
   * by every such item (in render order) instead of DOM per item. Painted the way `Component`
   * paints on a dark page. Never used by exports or thumbnails, never while the item is edited,
   * making room for a drag or big on screen; hit-testing and selection stay geometric and the
   * box is the element's own, so switching back never moves anything. Pure and quick: it runs
   * for every such item on each repaint. Without it the type always draws `Component` (which
   * may use `zoom` itself).
   */
  lowDetail?(element: ElementOf<T>, paint: LowDetailPaint): void;
  /**
   * [additive, #185] Paints in low detail only while its longer side is below this many screen px
   * (default 160, `LOW_DETAIL_MAX_PX`): a frame keeps its title, which you drag it by, until the
   * title is too small to show. 0: not this one (a hidden frame's cover for viewers).
   */
  lowDetailMaxPx?: number | ((element: ElementOf<T>) => number);
  /** Defaults merged under user-provided fields on create (tools usually call this). */
  defaults(): Omit<NewElement<T>, 'x' | 'y'>;
  resize: ResizeMode;
  /**
   * Smallest size the handles and the exact-size fields allow. [additive] May depend on the
   * element: a task card drawn as a timeline bar may be as short as a day.
   */
  minSize?: { w: number; h: number } | ((element: ElementOf<T>) => { w: number; h: number });
  /** Has editable rich text (double-click / Enter / typing to edit). Engine handles the editor. */
  textField?: keyof ElementOf<T> & string;
  /** Containers own children by setting their `frameId` (frames). Engine moves children with them. */
  container?: boolean;
  /** Can connectors attach to it? Default true (false for connector/pen). */
  connectable?: boolean;
  /**
   * Precise hit test in element-local unrotated coordinates; default = `distanceTo` when defined,
   * else the bounding box. `ctx.tolerance` (world units, a few screen px at the current zoom) is
   * how far off the drawn shape a click still counts, so thin targets stay clickable.
   */
  hitTest?(element: ElementOf<T>, local: Point, ctx: HitTestContext): boolean;
  /**
   * [additive] Distance (world units, element-local unrotated `local`) from the point to what is
   * actually drawn: <= 0 on the ink/fill. Without `hitTest`, a hit is `distanceTo <= tolerance`.
   * Other features can ask it too (the eraser asks the pen's definition).
   */
  distanceTo?(element: ElementOf<T>, local: Point): number;
  /**
   * [additive, #111] Points (element-local, unrotated) that stand for what is drawn, for a lasso
   * selection: with "inside" it counts as inside when most of them are (a pen stroke's ink), not
   * only when its whole box is. Default: the box.
   */
  lassoPoints?(element: ElementOf<T>): Point[];
  /** Point on the outline for an anchor; default = bbox edge midpoints. */
  anchorPoint?(element: ElementOf<T>, anchor: 'top' | 'right' | 'bottom' | 'left'): Point;
  /**
   * [additive] Attach anywhere: where a line aimed from the element's center toward `toward`
   * (element-local, unrotated) meets its drawn outline, in element-local coordinates. A connector
   * end dropped on the edge of an ellipse sits on the curve. Default: the bounding box edge.
   */
  outlinePoint?(element: ElementOf<T>, toward: Point): Point;
  /**
   * Plain-text extraction for copy as text, previews (Layers, voting) and accessibility. `editor`
   * is the caller's, on the element's board: read content kept outside the element (a table's
   * cells) through it, never through a module-level handle that outlives the board.
   */
  toPlainText?(element: ElementOf<T>, editor: Editor): string;
  /**
   * Called after a LOCAL create/update so derived fields stay valid (e.g. auto height). `prev` is
   * the element before this change (undefined on create), so a definition can tell what changed
   * (a side-handle resize changes `w` alone; a corner scale changes `w` and `fontSize`).
   * Measure text with `measureRichText` (what ElementText renders). The engine re-runs it for the
   * elements this client measured once web fonts finish loading (no undo entry).
   */
  normalize?(element: ElementOf<T>, prev?: ElementOf<T>, ctx?: NormalizeContext): ElementPatch<ElementOf<T>> | null;
  /**
   * Paste / drag-and-drop import. The engine offers clipboard or dropped data to every
   * definition with importData, highest importPriority first, until one returns true.
   * (e.g. images claim image files; text claims plain text.) Engine-native clipboard
   * payloads (copied Freero elements) are handled by the engine before this.
   *
   * [additive, KAI-204] A drop of several kinds of files is split: return the FILES you took (the
   * images of `photo.png + talk.mp4`), and the engine offers the rest to the next importers, with
   * `data.alongside` set and no text/html. Returning true still claims everything.
   */
  importData?(editor: Editor, data: ImportData, at: Point): boolean | File[] | Promise<boolean | File[]>;
  importPriority?: number;
  /**
   * [additive] Elements with SEVERAL texts (table cells, extra connector labels): the part under
   * `local` (element-local, unrotated). Double-clicking there, or clicking the already selected
   * element there, edits that part: `startEditing(id, { part })`. The component renders that
   * part with `<ElementText part=… value=… onCommit=…>`. null = not on a part (the engine falls
   * back to `textField`, if any).
   */
  textPartAt?(element: ElementOf<T>, local: Point, ctx: { editor: Editor; zoom: number }): string | null;
  /**
   * [additive] Every existing text part (see `textPartAt`) with its rich text, besides
   * `textField`: table cells, extra connector labels. Read through `Editor.getTextParts`, which
   * board-wide tools (find & replace) use, so a new multi-text element is searchable by
   * defining this. `editor` is scoped to the defining feature.
   */
  textParts?(element: ElementOf<T>, editor: Editor): TextPart[];
  /**
   * [additive] Writes one part named by `textParts` (what the part's `onCommit` does). `editor`
   * is scoped to the defining feature, so it may write that feature's own collections. Called
   * by `Editor.setTextParts`, inside its transaction, with the live element.
   */
  writeTextPart?(element: ElementOf<T>, part: string, html: string, editor: Editor): void;
  /**
   * [additive] Content an element keeps OUTSIDE the elements map, in its feature's collections
   * (table cells). Copy/cut put what this returns into the clipboard payload; duplicate,
   * Alt-drag and paste hand it to `pasteContent` with each NEW copy, inside the transaction that
   * creates it (one undo step), so copies never share or lose that content.
   */
  copyContent?(element: ElementOf<T>, editor: Editor): unknown;
  /** [additive] See `copyContent`. `element` is the new copy; write with the scoped `editor`. */
  pasteContent?(element: ElementOf<T>, content: unknown, editor: Editor): void;
  /** [additive] Show the rotate handle for this type. Default true (frames set false). */
  rotatable?: boolean;
  /**
   * [additive] Remove the element when a text edit session ends with empty text
   * (free text boxes). Default false (stickies/shapes stay).
   */
  removeWhenEmpty?: boolean;
  /**
   * [additive] Keeps fields derived from OTHER elements valid (connector endpoints attached to
   * shapes). Called for every element of this type inside the same transaction (one undo step,
   * one network update) as each LOCAL `update`/`updateMany`/`remove`, after that change is in
   * the store. Remote changes never call it, so only the client making a change writes the
   * derived fields. Return the fields to rewrite, or null (the common, cheap case).
   */
  follow?(element: ElementOf<T>, change: FollowChange): ElementPatch<ElementOf<T>> | null;
  /**
   * [additive] Not on the board right now (a collapsed mind-map branch): not rendered, not
   * exported, and ignored by hit testing, marquee, selection, snapping, bounds and zoom-to-fit.
   * Called often: keep it cheap. `editor` is scoped to the defining feature.
   */
  hidden?(element: ElementOf<T>, editor: Editor): boolean;
  /**
   * [additive] Containers only: true while this container hides its contents from viewers and
   * commenters. Its contents then live in the 'editors' layer, which the server never sends to
   * them (moved there and back by the engine on every owner/editor client); non-editors see
   * none of it, owners/editors see and edit it as usual.
   */
  hidesContents?(element: ElementOf<T>): boolean;
  /**
   * [additive] Ids this element is drawn against (a connector's attached ends). While any of them
   * is hidden for this viewer (`Editor.setViewHidden` — itself or a container it sits in), this
   * element is hidden for them too, so nothing is left pointing at empty space. Called often:
   * keep it cheap.
   */
  hiddenWith?(element: ElementOf<T>): ReadonlyArray<string | null | undefined>;
  /**
   * [additive] Ids that must be deleted together with this element, in the same transaction
   * (one undo step restores them all): a mind-map node's subtree. Applied recursively by every
   * LOCAL `editor.remove` (Delete, cut, context menu, eraser…).
   */
  removeWith?(element: ElementOf<T>, editor: Editor): string[];
  /**
   * [additive] Keys pressed while this type is selected (and no text is being edited), asked
   * BEFORE the engine's own keys and command shortcuts (Enter = edit text, Delete, Tab…).
   * Return true when handled (the engine then prevents the default). `selection` is the whole
   * selection; `editor` is scoped to the defining feature.
   */
  onKeyDown?(e: KeyboardEvent, ctx: { editor: Editor; selection: BoardElement[] }): boolean | void;
  /**
   * [additive] What `onKeyDown` (and keys this type's text parts handle, like table cells) does,
   * for the shortcut reference: `Editor.getShortcuts()` lists them under the feature (kind
   * 'key'). Declare every key next to the handler; undeclared keys are invisible to users.
   */
  keys?: ElementKey[];
  /** [additive] Extra style for the element's positioned world wrapper (e.g. mix-blend-mode). */
  wrapperStyle?(element: ElementOf<T>): CSSProperties | undefined;
  /**
   * [additive] The colour this item reads as when it is only a few pixels big: board thumbnails
   * draw such items as boxes of this colour (drawing every small item in full froze large boards),
   * and so does the minimap. null leaves it out at that size (a line thinner than a pixel).
   * Default: its `fill`, else `color`, else `stroke`, else a neutral grey.
   */
  swatch?(element: ElementOf<T>): string | null;
  /**
   * [additive] The opaque surface this item paints under whatever lies on it (a filled shape's
   * fill, a sticky's paper, a card's face, a frame's fill); null / undefined when it has none
   * (text without a highlight, lines, an unfilled outline). A dark page paints the ink of items
   * placed over it by what it shows (engine/canvas/backdrop.ts): over a surface shown as authored
   * they keep their authored colours. `darkens`: a light one is shown dark on a dark page, as the
   * item draws it with the `fr-canvas-surface` class (frame fills).
   */
  surface?(element: ElementOf<T>): { color: string; darkens?: boolean } | null;
  /**
   * [additive] false = the engine draws no bounding-box selection frame, resize/rotate handles
   * or hover outline for this type; the feature draws its own (connectors: endpoint handles).
   * Default true.
   */
  selectionFrame?: boolean;
  /**
   * [additive] How far (world units) the element draws outside its box, e.g. a frame title above
   * its top edge. Used for export bounds and anything placed around an element's visual bounds.
   * `zoom` is the live camera zoom (for decorations sized in screen px).
   */
  visualOutset?(element: ElementOf<T>, zoom: number): Partial<Record<'top' | 'right' | 'bottom' | 'left', number>>;
  /**
   * [additive] Double-click on a resize handle: the patch that fits the element back to its
   * content along that handle (a fixed-width text box goes back to auto width). null = ignore.
   */
  fitToContent?(element: ElementOf<T>, handle: ResizeHandle): ElementPatch<ElementOf<T>> | null;
  /**
   * [additive] Double-click with the select tool on an element that has no text to edit there
   * (no `textPartAt` part, no `textField`): images enter crop mode. Editors only; runs inside the
   * click's gesture. A container that defines it gets it on its empty area too, instead of the
   * canvas's "write here" (a timeline adds a bar where it is double-clicked). `point` is in world coordinates; `editor` is scoped to the defining feature.
   */
  onDoubleClick?(element: ElementOf<T>, ctx: { editor: Editor; point: Point }): void;
  /**
   * [additive] Places on the element that OPEN it instead of editing text there (a card's
   * description opens its details): true when element-local `local` (unrotated) is on one. A
   * double-click there with the select tool calls `onOpen`, for every role — viewers and
   * commenters too, so what it opens decides what they may change — and a click on the already
   * selected element there doesn't start text editing. Called on clicks: keep it cheap.
   */
  opensAt?(element: ElementOf<T>, local: Point, ctx: { editor: Editor; zoom: number }): boolean;
  /**
   * [additive] See `opensAt`. Shows something (`editor.openPanel`); it must not write, since it
   * runs for viewers as well. `point` is in world coordinates; `editor` is scoped to the defining
   * feature.
   */
  onOpen?(element: ElementOf<T>, ctx: { editor: Editor; point: Point }): void;
  /**
   * [additive] In the phone layout's view mode (usePhoneLayout() === 'phone'), a finger's tap that
   * selected the element (the select tool's click; not a double tap, a long press, a pan or a
   * pinch): what a tap opens there (a kanban's focus mode). Shows something (`editor.openPanel`);
   * it must not write, since it runs for viewers as well. `point` is in world coordinates; `editor`
   * is scoped to the defining feature.
   */
  onPhoneTap?(element: ElementOf<T>, ctx: { editor: Editor; point: Point }): void;
  /**
   * [additive] Containers that LAY OUT their children (kanban columns, frame grids). After every
   * LOCAL change — when the outermost gesture ends if one is open (drag, edit session), else
   * right after the write — the engine asks each element of this type for the patches that put
   * its children (and itself) back in layout, and applies them in the same undo step. Remote
   * changes never run it. Must be idempotent (null when already laid out): it also runs after
   * unrelated changes. `editor` is scoped to the defining feature.
   */
  arrange?(element: ElementOf<T>, ctx: ArrangeContext): Array<{ id: string; patch: ElementPatch }> | null;
  /**
   * [additive] Containers that lay out their children: while items are dragged over this
   * container (it is the drop target), where a drop would put things — drawn, never written.
   * `moving` are the dragged items where the pointer has them now. Return the display positions
   * of the other children that would move (they slide there while the drag lasts, making room)
   * and the slots the moving items would take, which the container draws itself
   * (`useDragPreview`). The drop is the usual membership change + `arrange`, which should land on
   * the same spots. Called on every pointer move of the drag: keep it cheap. `editor` is scoped
   * to the defining feature.
   */
  dragPreview?(element: ElementOf<T>, ctx: { editor: Editor; moving: BoardElement[] }): DragPreview | null;
  /**
   * [additive] Containers only: true while `member` (one of its children) is folded away inside
   * it (a collapsed kanban column). Folded members are off the board like `hidden` elements (not
   * drawn, hit-tested, selectable, in bounds) but still part of it: the outline lists them. Never
   * asked for items being dragged right now (dragging a card over a collapsed column keeps it in
   * hand). Called often: keep it cheap. `editor` (scoped to the defining feature) lets the answer
   * depend on this viewer's own view settings (`getPersonalView`): a kanban showing a table tab to
   * this person folds its cards away for them alone. The engine asks again when those settings
   * change (EditorEvent 'personal-views').
   */
  hidesMember?(element: ElementOf<T>, member: BoardElement, ctx: { editor: Editor }): boolean;
  /**
   * [additive] Containers only: how `child` should be shown while it sits in this container (a
   * kanban's view: accent colour, field chips, density). Handed to the child's component as
   * `ElementRenderProps.presentation` and, computed with `personal: false`, to its `normalize`.
   * With `personal: true` include this viewer's own view settings (`Editor.getPersonalView`);
   * sizes must never depend on those. Called while rendering: keep it cheap and pure.
   * `editor` is scoped to the defining feature.
   */
  presentChild?(element: ElementOf<T>, child: BoardElement, ctx: { editor: Editor; personal: boolean }): ChildPresentation | null;
  /**
   * [additive] Containers with `presentChild`: a key of everything in the container that changes
   * its children's SIZE (a kanban's card density). When a local write changes it, the engine
   * re-runs the children's `normalize` in the same transaction (one undo step), and the
   * container's `arrange` then lays the resized children out.
   */
  presentationKey?(element: ElementOf<T>): string;
  /**
   * [additive] The look this type shares with other types, for editing a mixed selection (a
   * sticky, two shapes and a text box at once): return the CURRENT value of every `SharedStyle`
   * key the type has; leave out what it doesn't (a text box has no fill). The engine's
   * mixed-selection toolbar shows a control when two or more selected items have its key.
   */
  sharedStyle?(element: ElementOf<T>): SharedStyle;
  /**
   * [additive] The patch that applies `style` (only the keys being changed, and only keys this
   * type's `sharedStyle` reports) to this element, in its own fields: a sticky maps `fill` to its
   * nearest paper colour, a text box ignores `fontSize: 'auto'`. null/empty when nothing applies.
   * Default: each key is written to the field of the same name. The engine writes every selected
   * element's patch in one `updateMany` (one undo step); the definition stays the only place
   * that knows its fields.
   */
  applySharedStyle?(element: ElementOf<T>, style: SharedStyle): ElementPatch<ElementOf<T>> | null;
}

/** [additive] What a drop would do, drawn while dragging (see `ElementDefinition.dragPreview`). */
export interface DragPreview {
  /** Other elements drawn at these world positions while the drag lasts (they make room). */
  moves: Array<{ id: string; x: number; y: number }>;
  /** World boxes the dragged items would land in (the drop indicator the container draws). */
  slots: Rect[];
}

/** [additive] Style keys several element types share (see `ElementDefinition.sharedStyle`). */
export interface SharedStyle {
  /** Main colour as a css hex colour: a sticky's paper, a shape's or frame's fill, a card's accent. */
  fill?: string;
  /** Line / border colour. */
  stroke?: string;
  strokeWidth?: number;
  strokeStyle?: StrokeStyle;
  fontFamily?: FontFamily;
  /** px, or 'auto' (shrink to fit) for types that fit text to their box. */
  fontSize?: number | 'auto';
  textColor?: string;
  align?: TextAlign;
  vAlign?: VerticalAlign;
}

/** [additive] What `ElementDefinition.arrange` is told. */
export interface ArrangeContext {
  editor: Editor;
  /** Ids written (moved, created, edited) or removed by the local change(s) since the last pass. */
  touched: ReadonlySet<string>;
  /** Each touched element as it was BEFORE those changes (null: created by them). */
  previous: ReadonlyMap<string, BoardElement | null>;
}

/** [additive] One text of an element: `part` null = its `textField`, else a text part's name. */
export interface TextPart {
  part: string | null;
  /** RichText. */
  html: string;
}

/** [additive] What `ElementDefinition.hitTest` is told. */
export interface HitTestContext {
  /** World units around the drawn shape that still count as a hit (a few screen px). */
  tolerance: number;
}

export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

/** [additive] What `ElementDefinition.follow` is told about a local change. */
export interface FollowChange {
  /** Scoped to the defining feature; reads already see the change. Don't write from follow. */
  editor: Editor;
  /** Ids written by the change (including the follower itself when it was written). */
  changed: ReadonlySet<string>;
  /** Ids deleted by the change. */
  removed: ReadonlySet<string>;
}

// ---------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------
export interface ToolPointerEvent {
  editor: Editor;
  /**
   * World coordinates. On the grid while grid snapping applies to this event (see
   * `ToolDefinition.snapToGrid`); `target` is always what is under the real pointer.
   */
  point: Point;
  /** Screen (viewport-relative) coordinates. */
  screen: Point;
  shiftKey: boolean;
  altKey: boolean;
  metaKey: boolean; // meta OR ctrl
  /**
   * The button that changed: on down/up 0 = primary, 1 = middle, 2 = secondary. On EVERY move
   * (hover and drag alike) it is -1, so never use it to tell a drag from a hover: use `buttons`.
   */
  button: number;
  /** [additive] Pressed-buttons bitmask (1 primary, 2 secondary, 4 middle); 0 while hovering. */
  buttons: number;
  pressure: number;
  pointerType: string;
  /** Element under the pointer, if any (topmost). */
  target: BoardElement | null;
}

export interface ToolDefinition {
  id: string;
  label: string;
  /** Any icon component accepting lucide-style props (lucide-react icons fit as-is). */
  icon: ComponentType<{ size?: number | string; strokeWidth?: number | string }>;
  /** Single key, e.g. 'n' for sticky. Shown in tooltip. */
  shortcut?: string;
  /** Position in the left toolbar (lower = higher up). Built-ins: select 0, hand 1. */
  order: number;
  /** 'main' = shown in toolbar; 'more' = inside the "+" apps/more panel. */
  placement: 'main' | 'more';
  /** Minimum role allowed to activate. Default 'editor'. */
  minRole?: Role;
  cursor?: string;
  /**
   * [additive] Grid snapping for creation tools, default true. While the board's "Snap to grid"
   * applies (Ctrl/⌘ inverts it, Alt disables it), the engine hands this tool grid points as
   * `ToolPointerEvent.point`, and elements it creates during a pointer down/move/up land with
   * their top-left on the grid (several created at once move together). Freehand tools (pen,
   * eraser), tools aimed at elements (connector, comments) and select set false.
   */
  snapToGrid?: boolean;
  /** Optional flyout shown next to the toolbar while active (shape picker, pen colors…). */
  Options?: ComponentType<{ editor: Editor }>;
  /** World-space preview layer while the tool is active (e.g. ghost sticky following cursor). */
  Preview?: ComponentType<{ editor: Editor }>;
  /**
   * [additive] Act-now tool (upload image, open templates): picking it — toolbar, "+" grid or
   * shortcut — calls this, still inside the click's user activation, and the tool never becomes
   * active (the current tool stays). onActivate/pointer handlers are then unused.
   */
  onSelect?(editor: Editor): void;
  /**
   * [additive] Element types this tool adds (default: the element type named like the tool, if
   * any; none for select, comments, eraser…). A facilitator's limits hide tools that add a type
   * participants may not add (`Editor.getLimits`), and `listAddableTypes` is built from it.
   */
  creates?: ElementType[];
  /**
   * [additive] Double-click on empty canvas (or a frame's empty area) with the select tool: "write
   * here". The first tool by `order` that defines it gets the world point (the text tool drops a
   * text box and starts typing). Runs inside the click's gesture, so it is one undo step with the
   * typing that follows.
   */
  onCanvasDoubleClick?(editor: Editor, point: Point): void;
  onActivate?(editor: Editor): void;
  onDeactivate?(editor: Editor): void;
  onPointerDown?(e: ToolPointerEvent): void;
  onPointerMove?(e: ToolPointerEvent): void;
  onPointerUp?(e: ToolPointerEvent): void;
  /** Return true if handled. */
  onKeyDown?(editor: Editor, e: KeyboardEvent): boolean | void;
  /** Escape / tool switch mid-gesture. */
  onCancel?(editor: Editor): void;
}

// ---------------------------------------------------------------------------
// Format sections (contextual toolbar above the selection)
// ---------------------------------------------------------------------------
export interface FormatDefinition {
  id: string;
  /** Lower = further left. Engine's common controls (lock, more) are always last. */
  order: number;
  appliesTo(selection: BoardElement[]): boolean;
  Component: ComponentType<{ editor: Editor; selection: BoardElement[] }>;
}

// ---------------------------------------------------------------------------
// Panels — UI mounted into named slots of the board chrome.
// ---------------------------------------------------------------------------
export type PanelSlot =
  | 'topbar-left'      // after board title (e.g. undo/redo, board menu items)
  | 'topbar-right'     // collaboration cluster (presence avatars, timer, voting, present, share)
  | 'bottom-left'      // e.g. frames list toggle
  | 'bottom-right'     // next to zoom controls (minimap toggle, comments toggle)
  | 'dock-right'       // side panel content (comments list, frames, templates)
  | 'dock-bottom'      // [additive, #52] a strip under the canvas (the slide filmstrip): one at a
                       // time, opened with editor.openDock(id) / openBottomDock(id); stays beside an
                       // open right dock, hidden while the chrome is; the safe area leaves it out
  | 'screen-overlay'   // full-viewport screen-space layer (cursors, reaction bursts, timers)
  | 'top-center'       // [additive] session bars under the top bar (voting, "X is presenting"):
                       // stacked in a column so several never overlap; stays while presenting
  | 'world-overlay'    // world-space layer above elements (comment pins, vote badges)
  | 'dialog';          // [additive] mounted only while opened with editor.openPanel(id, props); stays
                       // available while the chrome is hidden (presenting). Close: editor.closePanel(id).

/** [additive] Props every panel component gets. `props` = what `openPanel(id, props)` passed (dialogs; dock panels too, #4: opening one again with other props starts it afresh from them). */
export interface PanelProps {
  editor: Editor;
  props?: Record<string, unknown>;
}

export interface PanelDefinition {
  id: string;
  slot: PanelSlot;
  order: number;
  minRole?: Role;
  Component: ComponentType<PanelProps>;
}

// ---------------------------------------------------------------------------
// Commands — keyboard shortcuts and menu entries.
// ---------------------------------------------------------------------------
export interface CommandDefinition {
  id: string; // globally unique, namespaced: '<feature>.<verb>'
  label: string;
  /** e.g. 'mod+d', 'shift+1', 'g'. 'mod' = Ctrl on Windows/Linux, Cmd on macOS. */
  shortcut?: string;
  /**
   * [additive] Further bindings that run the same command, e.g. a layout-independent one for a
   * punctuation shortcut some keyboards can't press. Listed in the shortcut reference after
   * `shortcut`; menus show `shortcut` only.
   */
  extraShortcuts?: string[];
  /** Where it appears besides the shortcut: right-click menu and/or the board "…" menu. */
  menus?: Array<'context' | 'board'>;
  /** [additive] Icon shown in the context and board menus (lucide-style component). */
  icon?: ComponentType<{ size?: number | string; strokeWidth?: number | string }>;
  /**
   * [additive] Submenu label: menu commands sharing a `group` show as one "<group> ▸" entry whose
   * submenu lists them (in definition order), e.g. 'React with' → one command per stamp.
   */
  group?: string;
  /**
   * [additive] Where it sits in the right-click menu (menus: ['context']); without one it goes in
   * "More ▸", so the menu doesn't grow with every feature. 'item': an action on this kind of item
   * (Crop, Open doc, Add child idea), listed first. 'edit': next to Copy / Paste. 'collaborate':
   * comments, reactions, links. 'arrange': layout of the selection (Align, Frame selection).
   * 'transform': in "Turn into ▸" (Convert to card, Make a mind map). 'ai': its own entry.
   */
  menuSection?: 'item' | 'edit' | 'collaborate' | 'arrange' | 'transform' | 'ai';
  minRole?: Role;
  when?(editor: Editor): boolean;
  /**
   * [additive] Why `when` is false right now ("Select two or more items"), for the command
   * palette, which lists unavailable commands greyed out with this reason. A function may name
   * what's missing from the live board. Without it the palette says "Not available right now".
   */
  disabledReason?: string | ((editor: Editor) => string | undefined);
  /**
   * [additive] A short live detail shown after the label in menus and the command palette (a
   * count: "Sticky notes (12)", a state: "Snap to grid (on)"). Called while the menu is open.
   */
  detail?(editor: Editor): string | undefined;
  /**
   * [additive] Offer it in the command palette (`Editor.listActions`). Default: when it has a
   * `shortcut` or `menus` — anything a person can already invoke. Commands that only other
   * features run with `args` have neither, so they never show; `true` lists one that has
   * neither (board settings), `false` hides one that has them (the palette's own shortcut).
   */
  palette?: boolean;
  /**
   * `args` [additive]: what `editor.runCommand(id, args)` passed (undefined from shortcuts and
   * menus). How features ask another feature to act on something specific (open this comment
   * thread) without importing it; validate them, they come from another feature.
   */
  run(editor: Editor, args?: Record<string, unknown>): void;
  /**
   * [additive] Deep link: when the board URL carries `?<urlParam>=<value>` the engine runs this
   * command with `{ [urlParam]: value }` once the board is synced — on load, and whenever the app
   * navigates to such a link while the board is open (a notification opening a comment thread:
   * `comments.openThread` with `urlParam: 'thread'`). Respects `minRole` like any run.
   * [additive] `args.query` also carries every parameter of that URL (a walkthrough's `?t=`).
   */
  urlParam?: string;
}

/** [additive] A key an element type handles itself (`ElementDefinition.keys`). */
export interface ElementKey {
  /** Raw bindings like `ShortcutEntry.shortcuts` ('enter', 'alt+arrowup'), alternatives in order. */
  shortcuts: string[];
  /** What it does, e.g. 'Add a sibling topic'. */
  label: string;
  /** Lowest role it does anything for (default 'editor'); lower roles don't see it listed. */
  minRole?: Role;
}

/** [additive] One row of `Editor.getShortcuts()`. */
export interface ShortcutEntry {
  /** Tool / command id, or 'engine.key.<name>' for built-in keys. */
  id: string;
  label: string;
  /**
   * Raw bindings ('mod+shift+z', 'shift+/', 'arrowup'), alternatives in order. 'mod' = ⌘ on
   * macOS, Ctrl elsewhere: show them with `@ui` `Kbd` / `formatShortcut`, which follow the platform.
   */
  shortcuts: string[];
  kind: 'tool' | 'command' | 'key';
  /** Contributing feature ('engine' for built-ins). */
  feature: string;
}

/**
 * [additive] One row of `Editor.listActions()`: something a person can do on the board right now
 * or, greyed out, could do with another selection or role. Run a command with
 * `editor.runCommand(id)` and a tool with `editor.setTool(id)`.
 */
export interface ActionEntry {
  /** Command or tool id. */
  id: string;
  kind: 'command' | 'tool';
  /** Reads on its own: a command's `group` is folded in ("Select all of this type"). */
  label: string;
  /** Raw bindings like `ShortcutEntry.shortcuts` (empty when it has none). */
  shortcuts: string[];
  /** Contributing feature ('engine' for built-ins). */
  feature: string;
  icon?: ComponentType<{ size?: number | string; strokeWidth?: number | string }>;
  /** `CommandDefinition.detail` right now. */
  detail?: string;
  /** null when it can run now; otherwise why not (role, selection…). */
  disabledReason: string | null;
}

// ---------------------------------------------------------------------------
// Decorations (features/<name>/decoration.tsx) — [additive] world-space extras drawn INSIDE
// another feature's element wrapper (sticky tag chips). They move, rotate, cull and EXPORT with
// the element, unlike world-overlay panels. Render props mirror ElementRenderProps.
// ---------------------------------------------------------------------------
export interface DecorationDefinition {
  id: string;
  /** Lower = drawn first. */
  order?: number;
  /** Cheap check, called on every render of every element. */
  appliesTo(element: BoardElement): boolean;
  /** Positioned in the element's box (0,0 = its top-left, w × h, rotated with it). */
  Component: ComponentType<{ element: BoardElement; zoom: number }>;
  /**
   * Space this decoration covers along the element's edges (world units), so the element keeps
   * its own content clear of it: the element receives the per-side maximum over all applying
   * decorations as `ElementRenderProps.reserved`. Pure, cheap; only called when `appliesTo`.
   */
  reserve?(element: BoardElement): Partial<Insets>;
}

// ---------------------------------------------------------------------------
// Feature manifest (features/<name>/feature.ts — required).
// ---------------------------------------------------------------------------
export interface FeatureManifest {
  /** Must equal the folder name. */
  name: string;
  description: string;
  /** Yjs top-level maps this feature is the single writer of. */
  owns?: string[];
  /**
   * [additive] Owned collections whose LOCAL writes join the undo history like element writes
   * (one step per gesture / edit session). For content that belongs to elements (table cells);
   * never for social data (comments, votes) that undo must not take back.
   */
  undoable?: string[];
  /** Ephemeral presence key this feature writes (PresenceState.ext[name]). Defaults to `name`. */
}

/** What the app passes to the engine after discovering features/*. */
export interface FeatureBundle {
  manifest: FeatureManifest;
  elements: ElementDefinition<any>[];
  tools: ToolDefinition[];
  formats: FormatDefinition[];
  panels: PanelDefinition[];
  commands: CommandDefinition[];
  /** [additive] commands.ts exporting `defineCommands(ctx => [...])`: run once the registry knows every element. */
  commandFactories?: CommandFactory[];
  /** [additive] decoration.tsx */
  decorations?: DecorationDefinition[];
  /** [additive] outline.ts (how its element types read in the outline; also run by the server). */
  outline?: OutlineFeature;
  /** [additive] importer.ts (pasted / dropped data no single element type owns). */
  importers?: ImporterDefinition[];
}

/**
 * [additive, KAI-138] An importer that is not an element type's (`importer.ts`): a whole file of
 * another tool (a draw.io diagram, an Excalidraw scene) that becomes many kinds of items, or a
 * file that becomes no item at all (a Freero backup, handed to the app). Offered paste and drop
 * data in the SAME priority order as `ElementDefinition.importData`, with the same contract.
 */
export interface ImporterDefinition {
  /** Unique; named after what it imports ('drawio'). */
  id: string;
  importPriority: number;
  importData(editor: Editor, data: ImportData, at: Point): boolean | File[] | Promise<boolean | File[]>;
}

// ---------------------------------------------------------------------------
// Collections — feature-owned durable data (one Y.Map per name).
// An Editor handed to a feature component is SCOPED to that feature: writes to
// a collection the feature doesn't own throw:
//   "Collection 'votes' is owned by feature 'voting'; run one of its commands instead."
// Reads of any collection are allowed.
// ---------------------------------------------------------------------------
export interface Collection<T> {
  get(key: string): T | undefined;
  entries(): Array<[string, T]>;
  set(key: string, value: T): void;
  delete(key: string): void;
  observe(cb: () => void): () => void;
}

// ---------------------------------------------------------------------------
// Editor — the single writer of board state. All mutations go through here.
// ---------------------------------------------------------------------------
export type EditorEvent =
  | 'selection'
  | 'camera'
  | 'tool'
  | 'elements'
  | 'presence'
  | 'editing'
  | 'connection'
  /** [additive] The USER moved the camera (wheel, pan, pinch, zoom controls/shortcuts, minimap) — never setCamera. */
  | 'camera-user'
  /** [additive] getFollowing() changed. */
  | 'follow'
  /** [additive] This person's own view settings changed (Editor.setPersonalView, or loaded from the server). */
  | 'personal-views';

/** [additive] Whom this client follows: a user, optionally pinned to one of their tabs. */
export interface FollowTarget {
  userId: string;
  /** Presence client (tab) to mirror; when it leaves, another tab of the same user takes over. */
  clientId?: number;
  /**
   * [additive] A facilitator's "follow me": the user's own camera moves, Esc and canvas clicks
   * don't end it (the view eases back), nor does the person leaving for a moment; other
   * `follow()` calls are ignored until one with `{ force: true }` (the feature that locked it).
   */
  locked?: boolean;
}

/** [additive] Options for zoomToFit / zoomToRect. */
export interface FitOptions {
  /** Screen px kept free around the content inside the area. */
  padding?: number;
  animate?: boolean;
  maxZoom?: number;
  /** 'safe' (default) = the part of the screen not covered by chrome (getSafeArea); 'viewport' = all of it. */
  area?: 'safe' | 'viewport';
}

export interface Editor {
  readonly host: Host;
  readonly boardId: string;
  readonly user: HostUser;
  /** Effective role (from the server's role message; falls back to host.board.role). */
  getRole(): Role;
  can(minRole: Role): boolean;
  /**
   * [additive] May this user protect items (`BaseElement.lockProtected`), unprotect them or change
   * a protected one? The board owner and co-owners (`@freero/shared` `mayProtect`, #122:
   * `Host.board.coOwner`). The server enforces it with the co-owner it resolves itself
   * (realtime/protectedLock.ts); the engine mirrors it in the lock commands and chrome.
   */
  mayProtect(): boolean;
  /**
   * [additive] What a facilitator limits for this user right now (from the server's role message;
   * null: nothing). The server enforces it; the engine mirrors it: a locked board is commenting
   * only (`getRole()` is then 'commenter'), and tools / paste / inserts that would add other types
   * than `addTypes` are refused with a toast and hidden from the toolbar. Hook: useLimits().
   */
  getLimits(): SessionLimits | null;
  /** [additive] May this user add elements of `type` now (role and facilitator limits)? */
  mayAdd(type: ElementType): boolean;
  /**
   * [additive, parity rank 1] This commenter (or guest) may take part in the facilitator's sessions
   * while the board lets them (the server's role message `participant`; @freero/shared
   * participation.ts): write their own ballot (`voting`), planning-poker pick (`estimation`) and,
   * while private mode applies to them, private drafts of the types it makes private. The server
   * enforces exactly that. False for owners and editors (they may do all of it anyway). Hook:
   * useParticipant().
   */
  isParticipant(): boolean;
  /**
   * [additive, #97] This guest (a visitor without an account) may edit: add the types the server's
   * role message names (`guestEdit`, @freero/shared guestEditing.ts) and change or delete what it
   * added itself, while the board lets guests edit. The server enforces exactly that. False for
   * owners and editors.
   */
  isGuestEditor(): boolean;
  /**
   * [additive] May this user change these elements: an editor any, a participant only their own
   * drafts (in their private layer), a guest editor only what it added; nobody but the owner a
   * protected one (`mayProtect`). Element writes check it and toast otherwise.
   */
  mayEdit(ids: readonly string[]): boolean;
  /**
   * [additive] Element types the board's tools add, in toolbar order (each tool's
   * `ToolDefinition.creates`): what a facilitator can allow participants to add.
   */
  listAddableTypes(): ElementType[];
  /** Feature this editor instance is scoped to ('engine' for the unscoped one). */
  readonly scope: string;

  // -- elements (reads) --
  getElement<T extends BoardElement = BoardElement>(id: string): T | undefined;
  /** All elements sorted by render order (frames first, then by z). */
  getElements(): BoardElement[];
  /**
   * [additive] The board's semantic outline as THIS client sees it — the same read model agents
   * get from `GET /boards/:id/outline` (`@freero/shared` `buildOutline`, features' `outline.ts`):
   * frames → clusters → items with their text, votes, tags and comments, connectors as edges.
   * Items hidden for this viewer are left out. `personName` names people the board shows
   * (comment authors); presence and the user's own name are used first.
   */
  getOutline(opts?: { personName?: (userId: string) => string | undefined }): BoardOutline;
  getDefinition(type: ElementType): ElementDefinition<any> | undefined;
  /**
   * Rotated-aware axis-aligned bounds of the given ids (or all elements). Hidden elements never
   * count. `visual` adds each definition's visualOutset (frame titles…), as exports draw them.
   */
  getBounds(ids?: string[], opts?: { visual?: boolean }): Rect | null;
  /** `tolerancePx` [additive]: how far (screen px) off an item still hits it (default 4; fingers get more). */
  hitTest(point: Point, opts?: { exclude?: string[]; types?: ElementType[]; tolerancePx?: number }): BoardElement | null;
  elementsInRect(rect: Rect, mode?: 'intersect' | 'contain'): BoardElement[];
  /**
   * [additive, #111] What a freeform loop (world points, closed by joining the last to the first)
   * selects, in render order, hidden ones never: 'inside' = items within it (one with
   * `lassoPoints` when most of those are), 'touch' = items it encloses or crosses (the marquee's
   * rule: a rectangular loop takes what a marquee over it would). Containers (frames) count only
   * when fully inside. Locked items are left out.
   */
  elementsInLasso(points: Point[], mode?: LassoMode): BoardElement[];
  getAnchorPoint(id: string, anchor: 'top' | 'right' | 'bottom' | 'left'): Point | null;

  // -- elements (writes; no-ops with a toast for read-only roles) --
  create<T extends ElementType>(el: NewElement<T>, opts?: { select?: boolean }): string;
  createMany(els: NewElement[], opts?: { select?: boolean }): string[];
  update<T extends BoardElement = BoardElement>(id: string, patch: ElementPatch<T>): void;
  updateMany(patches: Array<{ id: string; patch: ElementPatch }>): void;
  remove(ids: string[]): void;
  /** Groups writes into one undo step and one network update. */
  transact(fn: () => void): void;
  /**
   * [additive] Moves elements by per-element offsets in one transaction, like a drag would:
   * connector endpoints/waypoints move along, a container's children travel with it, locked
   * elements stay put, and moved elements join/leave containers by the drop rule (center).
   * Programmatic arranging (align, distribute, tidy up) uses it.
   */
  moveBy(moves: Array<{ id: string; dx: number; dy: number }>): void;
  /**
   * [additive] Gesture grouping: every local write between beginGesture() and the matching
   * endGesture() merges into ONE undo step (nestable). The engine already wraps each tool
   * pointer-down → pointer-up sequence and each text edit session in a gesture; call these
   * only for other continuous interactions (e.g. dragging a slider in a format section).
   */
  beginGesture(): void;
  endGesture(): void;
  /**
   * [additive] Ends the outermost gesture by REVERTING every local write made since its
   * beginGesture(), leaving no undo step (Escape during a drag). Inside a nested gesture it only
   * ends that level (the outer gesture owns the writes).
   */
  cancelGesture(): void;
  /**
   * [additive, #3] Runs `fn` once the open gesture's undo step has closed (right away when no
   * gesture is open), so its writes are an undo step of their own: a pen stroke that smart drawing
   * turns into a shape undoes back to the ink first. Dropped when the gesture is cancelled.
   */
  afterGesture(fn: () => void): void;
  bringToFront(ids: string[]): void;
  sendToBack(ids: string[]): void;
  /**
   * [additive] One step up / down the stacking order: each item moves past the next item it
   * overlaps (items it doesn't overlap make no visible difference, so they are skipped), keeping
   * the selected items' order among themselves; riders (`attachedTo`) move with their item.
   * Frames only ever step among frames (they always render below other items). One undo step.
   */
  bringForward(ids: string[]): void;
  sendBackward(ids: string[]): void;
  duplicate(ids: string[], offset?: Point): string[];
  group(ids: string[]): void;
  ungroup(ids: string[]): void;
  undo(): void;
  redo(): void;
  canUndo(): boolean;
  canRedo(): boolean;
  copy(ids?: string[]): void;
  cut(ids?: string[]): void;
  paste(at?: Point): void;
  /**
   * [additive] A portable copy of `ids` (default: the whole board) with their frame children and
   * copied content — exactly what copy puts on the clipboard. null when there is nothing.
   * Read-only, any role.
   */
  exportElements(ids?: string[]): ElementsSnapshot | null;
  /**
   * [additive] Inserts a snapshot the way paste does, in one transaction (one undo step): fresh
   * ids with references between the inserted elements remapped (frames, groups, connectors,
   * mind-map parents), copied content restored, membership by the drop rule. Lands centered on
   * `at`, or by default on a free spot near the viewport center (`findFreeSpot`). Unknown element
   * types are skipped. Selects and returns the top-level inserted ids ([] for read-only roles).
   */
  insertElements(snapshot: ElementsSnapshot, opts?: { at?: Point }): string[];
  /**
   * [additive] Offers files (or text) to the element importers exactly like a drop at `at`:
   * engine clipboard payloads first, then each type's `importData` by priority (images, PDFs,
   * video / audio and other files…). For "upload" buttons that pick files, so a picked image
   * becomes an image item and not whatever the button's own feature makes.
   */
  importData(data: { files: File[]; text: string | null; html: string | null }, at: Point): Promise<boolean>;

  // -- selection & editing --
  getSelection(): string[];
  select(ids: string[], mode?: 'replace' | 'add' | 'toggle'): void;
  clearSelection(): void;
  getEditingId(): string | null;
  /**
   * `part` [additive] edits one of the element's several texts (see `textPartAt`) instead of its
   * `textField`. Switching part ends the previous edit session (one undo step per part).
   */
  startEditing(id: string, opts?: { selectAll?: boolean; initialText?: string; part?: string }): void;
  /** [additive] The part being edited (startEditing's `part`), or null. */
  getEditingPart(): string | null;
  /**
   * [additive] Every text of an element as rich text: its `textField` (part null) when set,
   * then each of its definition's `textParts`. Empty for unknown ids.
   */
  getTextParts(id: string): TextPart[];
  /**
   * [additive] Rewrites texts of one element in ONE transaction: part null writes `textField`,
   * any other part goes through the definition's `writeTextPart` with an editor scoped to the
   * defining feature (so a table's cells are still written by the table feature).
   */
  setTextParts(id: string, parts: TextPart[]): void;
  stopEditing(): void;
  /**
   * Rich-text formatting. While editing, applies to the current text selection; otherwise
   * applies to the whole text of every selected element that has a textField.
   */
  formatText(
    cmd: 'bold' | 'italic' | 'underline' | 'strike' | 'link' | 'bullets' | 'numbers' | 'color' | 'highlight' | 'clear',
    value?: string,
  ): void;
  /** Formatting state at the caret / of the selection, for toggle buttons. */
  getTextFormatState(): { bold: boolean; italic: boolean; underline: boolean; strike: boolean; bullets: boolean; numbers: boolean; link: string | null };

  // -- camera --
  getCamera(): Camera;
  setCamera(camera: Camera, opts?: { animate?: boolean }): void;
  getViewportSize(): { width: number; height: number };
  screenToWorld(p: Point): Point;
  worldToScreen(p: Point): Point;
  zoomTo(zoom: number, screenCenter?: Point): void;
  /**
   * Fits the elements (default: all) — including their visualOutset — into the safe area
   * (see FitOptions.area). maxZoom defaults to 1. The whole board (no ids) includes the ghosts of
   * pending suggestions (#91), with room above them for the proposal's label.
   */
  zoomToFit(ids?: string[], opts?: FitOptions): void;
  /** Fits a world rect into the safe area (see FitOptions.area). maxZoom defaults to the engine max. */
  zoomToRect(rect: Rect, opts?: FitOptions): void;
  /** Center of the viewport in world coords (where "insert" actions place content). */
  getViewportCenter(): Point;
  /**
   * [additive] Where to insert new content of `size` (world units) without overlapping anything:
   * the top-left of a box that keeps `gap` (default 48) clear of every element, as close as
   * possible to having its center on `near` (default: getViewportCenter()), preferring spots
   * fully in view. Insert actions (templates, uploaded images) use it.
   */
  findFreeSpot(size: { w: number; h: number }, opts?: { near?: Point; gap?: number }): Point;
  /**
   * [additive, KAI-204] Marks where content is about to land (upload placeholders) so that
   * findFreeSpot avoids it until the returned release is called — call it when the items are
   * created (or given up). Local to this client.
   */
  reserveSpace(rects: Rect[]): () => void;
  /**
   * [additive] Screen rect (viewport px) not covered by the board chrome: left toolbar, top bar,
   * bottom-right controls and the open right dock. The whole viewport while the chrome is hidden.
   */
  getSafeArea(): Rect;
  /**
   * [additive] Follow someone's view: the camera mirrors theirs until this client moves the camera
   * itself (wheel, pan, zoom, a canvas click, Esc, any setCamera) or they leave. null stops. Others
   * see it in PresenceState.following, and the followed client publishes its view faster.
   */
  follow(target: FollowTarget | null, opts?: { force?: boolean }): void;
  getFollowing(): FollowTarget | null;
  /**
   * [additive] Hide other people's cursors (local view, any role; not synced). Their selections
   * and "is typing" outlines stay. Hook: useCursorsHidden().
   */
  setCursorsHidden(hidden: boolean): void;
  areCursorsHidden(): boolean;

  // -- tools --
  getToolId(): string;
  setTool(id: string): void;
  /** Ephemeral per-tool options (e.g. chosen shape kind, pen color). Not synced. */
  getToolOptions<T = Record<string, unknown>>(toolId: string): T;
  setToolOptions(toolId: string, patch: Record<string, unknown>): void;

  // -- commands --
  /** Runs a command as its feature (role and `when` checked). `args` [additive] go to its `run`. */
  runCommand(id: string, args?: Record<string, unknown>): void;

  // -- board settings (engine-owned 'settings' map) --
  getSettings(): BoardSettings;
  updateSettings(patch: Partial<BoardSettings>): void;

  // -- collections --
  collection<T>(name: string): Collection<T>;

  // -- board layers: content the SERVER withholds (ARCHITECTURE.md "Board layers") --
  /**
   * [additive] Where an element lives: 'shared' (everyone with access), 'private' (only this
   * user, until an owner/editor reveals it), 'editors' (inside a hidden frame: owners/editors
   * only), or null if there is no such element.
   */
  layerOf(id: string): ElementLayer | null;
  /**
   * [additive] Private mode: NEW elements this user creates that match `rule` go to their
   * private layer, which the server sends to nobody else. One rule at a time (the private-mode
   * feature owns it); null turns it off. Existing private elements stay private until revealed.
   * While a rule is set, this user's cursor is not shown to others where a new sticky would go
   * private (or over their private items), and presence never names private elements.
   * `types` [additive]: the element types the rule can make private — a participant
   * (isParticipant) may then add elements of those types that the rule sends private, and gets the
   * tools that add only them.
   */
  setPrivatePlacement(rule: ((el: BoardElement) => boolean) | null, opts?: { types?: readonly ElementType[] }): void;
  /**
   * [additive] This user's PRIVATE copy of a collection the scope owns (same ownership guard as
   * `collection`): synced only between this user's own tabs, never readable by anyone else until
   * an owner/editor reveals it with `revealPrivate`. For sealed ballots and similar.
   */
  privateCollection<T>(name: string): Collection<T>;
  /**
   * [additive] Owners/editors: asks the server to move EVERY participant's private entries of
   * `collection` (keys starting with `prefix`) into the shared doc in one transaction, removing
   * them from the private layers ('elements' reveals private-mode drafts). Works while their
   * authors are offline. Runs in order with this client's writes; queued while disconnected.
   * Only people who may still edit the board take part. `mine`: only this user's own entries.
   * `anonymous` [additive] ('elements', #44): the server reveals the drafts with no author
   * (`ANONYMOUS_AUTHOR`) and without the comment threads on them; drafts written while private mode
   * was anonymous are revealed so anyway.
   * `session` [additive, FAC-8]: only while the shared value at `session.collection` / `session.key`
   * carries session id `session.id` — a reveal that waited offline never reveals a later session's
   * entries (LayerOp.session).
   */
  revealPrivate(collection: string, opts?: { prefix?: string; mine?: boolean; anonymous?: boolean; session?: { collection: string; key: string; id: string } }): void;
  /** [additive] Like revealPrivate, but deletes those private entries without revealing them. */
  discardPrivate(collection: string, opts?: { prefix?: string; mine?: boolean }): void;

  // -- suggestions: changes proposed for people to accept (KAI-169, @freero/shared suggestions.ts) --
  /**
   * [additive] Pending suggestions, oldest first, each with whether it still applies as proposed
   * (`state`). Only owners and editors receive them (the editors layer); empty for anyone else.
   * Hook: useSuggestions().
   */
  getSuggestions(): Suggestion[];
  /**
   * [additive] Accepts suggestions (ids of records): applies them to the board as ONE undo step of
   * this user — new items keep their proposed ids (two people accepting at once make one item),
   * attributed to this user (`createdBy`) and the proposer (`suggestedBy`) — and marks them
   * accepted in the same step (undo makes them pending again). New items they need come along (a
   * line's ends). Stale ones (`state` not 'ready') are applied only with `force`; otherwise nothing
   * happens and they are returned in `stale`. Role and facilitator limits apply like any write.
   */
  acceptSuggestions(ids: string[], opts?: { force?: boolean }): { accepted: string[]; stale: string[] };
  /** [additive] Rejects suggestions (and new items that need them): one undo step. Returns the ids rejected. */
  rejectSuggestions(ids: string[]): string[];

  // -- presence --
  getPeers(): Array<PresenceState & { clientId: number }>;
  /** Writes PresenceState.ext[scope] for this client. */
  setPresenceExt(value: unknown): void;

  // -- rendering / export --
  /** Renders the given elements (or a world rect) to a data URL (PNG or SVG). */
  renderToDataUrl(opts: {
    ids?: string[];
    rect?: Rect;
    format: 'png' | 'svg' | 'jpeg';
    scale?: number;
    background?: string | null;
    padding?: number;
    /** Don't embed web fonts (faster; text falls back to installed fonts). */
    skipFonts?: boolean;
    /**
     * [additive] Called (before the promise resolves) when some images could not be read — a host
     * without CORS that the server can't reach either — and were left out of the picture.
     */
    onMissingImages?: (count: number) => void;
    /**
     * [additive] Progress of the picture (`done` of `total` steps). Big pictures are drawn in
     * steps with the page answering in between, so a dialog can show how far along it is.
     */
    onProgress?: (done: number, total: number) => void;
  }): Promise<string>;

  // -- UI state --
  /**
   * Open/close the right dock with a panel id (or null to close). [additive, #52] A 'dock-bottom'
   * panel's id opens it in the bottom strip instead (`openBottomDock`); null closes the right dock only.
   */
  openDock(panelId: string | null): void;
  getDock(): string | null;
  /** [additive, #52] Open/close the bottom strip ('dock-bottom' panels; null closes it). Local UI state. Hook: useBottomDock(). */
  openBottomDock(panelId: string | null): void;
  getBottomDock(): string | null;
  /**
   * [additive] Opens a panel from anywhere (a command, a button): a 'dialog' panel mounts with
   * `props` (one dialog at a time, also while the chrome is hidden); a 'dock-right' panel opens the
   * dock, its component given `props` too (#4; `openDock(id)` opens one without). closePanel(id)
   * closes it if it is the open one; closePanel() closes the open dialog.
   */
  openPanel(id: string, props?: Record<string, unknown>): void;
  closePanel(id?: string): void;
  /**
   * [additive] Hide the board chrome (toolbar, top bar, zoom controls + minimap, format toolbar,
   * context menu, docks) and the local selection/hover overlays — used by presentation mode.
   * 'screen-overlay' and 'world-overlay' panels stay mounted. Not synced; local UI state only.
   */
  setChromeHidden(hidden: boolean): void;
  isChromeHidden(): boolean;
  /**
   * [additive] "Hidden for me": a local view filter (not synced, not saved, any role). Hidden ids —
   * and everything inside a hidden container — are treated like `ElementDefinition.hidden`
   * elements for THIS viewer only (not drawn, not hit-tested, not selectable, dropped from the
   * selection), while collaborators and exports/thumbnails still see them. Hook: useViewHidden().
   */
  setViewHidden(ids: string[], hidden: boolean): void;
  getViewHidden(): string[];
  /**
   * [additive] This person's own settings for view `viewId` of item `itemId` (a kanban's board
   * view): a personal override on top of what the item saves for everyone. Any role, never in the
   * board doc, never seen by anyone else; kept through `Host.personalViews` (else in this browser).
   * Opaque to the engine: the feature that owns the item validates what it reads. Hook:
   * usePersonalView(itemId, viewId).
   */
  getPersonalView(itemId: string, viewId: string): Record<string, unknown> | null;
  /** [additive] Replaces (null: clears) this person's settings for that view. See getPersonalView. */
  setPersonalView(itemId: string, viewId: string, settings: Record<string, unknown> | null): void;
  /**
   * [additive] Every keyboard binding the board answers right now, for the current role: tool
   * keys, command shortcuts and the engine's built-in keys (Esc, arrows, Tab, Space…). Generated
   * from the registry, so a shortcut reference built on it can't drift from the real bindings.
   */
  getShortcuts(): ShortcutEntry[];
  /**
   * [additive] Every tool and every user-facing command (`CommandDefinition.palette`) with its
   * shortcuts and, when it can't run now, the reason (role, `when` + `disabledReason`). Built
   * from the same registry as `getShortcuts`, so a palette built on it can't drift either.
   */
  listActions(): ActionEntry[];
  /**
   * [additive] Whether the view filter hides this element for this viewer: it is in
   * getViewHidden(), sits in a container that is, or is drawn against one that is
   * (`ElementDefinition.hiddenWith`). False for unknown ids.
   */
  isViewHidden(id: string): boolean;
  /**
   * [additive, #117] Focus on one item for this viewer (a diagram's focus mode): everything outside
   * it — and outside what it contains — is drawn faded and is inert: not hit-tested, selectable,
   * marquee'd, lasso'd or Tab-walked. Local view state: never synced, any role, exports unaffected.
   * Esc (once nothing is selected) or `setFocus(null)` ends it; deleting the item ends it too.
   * Hook: useFocus().
   * [additive, #135] `hideOutside`: what is outside isn't drawn at all (a slide edited on its own);
   * `contentsOnly`: the item itself is out of reach too — only what it contains can be picked,
   * selected (select all) or deleted, so it works as the page being edited.
   */
  setFocus(id: string | null, opts?: { hideOutside?: boolean; contentsOnly?: boolean }): void;
  /** [additive] The focused item's id (null: none, or it was deleted). */
  getFocus(): string | null;

  // -- events --
  on(event: EditorEvent, cb: () => void): () => void;
}

// ---------------------------------------------------------------------------
// define* helpers — identity functions that give features type inference.
// Each reserved file default-exports exactly one of these (or an array).
// ---------------------------------------------------------------------------
export const defineFeature = (m: FeatureManifest): FeatureManifest => m;
export const defineElement = <T extends ElementType>(d: ElementDefinition<T>): ElementDefinition<T> => d;
export const defineTool = (d: ToolDefinition): ToolDefinition => d;
export const defineFormat = (d: FormatDefinition): FormatDefinition => d;
export const definePanel = (d: PanelDefinition): PanelDefinition => d;

/** [additive] `Host.versions` for hosts without version history (offline sandbox, tests). */
export function unavailableVersionHistory(reason: string): VersionHistory {
  const no = async (): Promise<never> => Promise.reject(new Error(reason));
  return { list: no, load: no, nameCurrent: no, rename: no, restore: no };
}
/**
 * [additive] What a command factory is told (`defineCommands(ctx => [...])`): the board's live
 * registry, for commands that exist once per element type ("Select only ▸ Sticky notes").
 */
export interface CommandFactoryContext {
  /** Every registered element definition. */
  elements: ReadonlyArray<ElementDefinition<any>>;
}

export type CommandFactory = (ctx: CommandFactoryContext) => CommandDefinition[];

export function defineCommands(d: CommandDefinition[]): CommandDefinition[];
export function defineCommands(d: CommandFactory): CommandFactory;
export function defineCommands(d: CommandDefinition[] | CommandFactory): CommandDefinition[] | CommandFactory {
  return d;
}
export const defineDecoration = (d: DecorationDefinition): DecorationDefinition => d;

/**
 * [additive, FAC-9] Server time to write a shared deadline with, or null while this page hasn't
 * measured the server's clock (Host.measuredServerNow): then write no deadline.
 */
export const deadlineClock = (host: Pick<Host, 'serverNow' | 'measuredServerNow'>): number | null =>
  host.measuredServerNow ? host.measuredServerNow() : host.serverNow();
/** [additive] importer.ts: `export default defineImporter({...})` (or an array). */
export const defineImporter = (d: ImporterDefinition): ImporterDefinition => d;

/** Children helper type for slot components. */
export type Slot = { children?: ReactNode };
