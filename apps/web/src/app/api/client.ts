import type {
  Account,
  DiscoverySource,
  AdminBoardSort,
  AdminBoardsResponse,
  AdminScope,
  AdminTrashedBoard,
  BoardLabel,
  BoardLabelInput,
  LegalCaseChange,
  LegalCaseDetail,
  LegalCaseExportInfo,
  LegalCaseInput,
  LegalCaseSummary,
  UsageDay,
  BoardGroupGrant,
  DirectoryGroup,
  WorkspaceGroup,
  OrganisationSummary,
  OrganisationWorkspace,
  OrganisationWorkspaceMember,
  CreateProblemRequest,
  OwnProblemReport,
  ProblemListResponse,
  ProblemReportDetail,
  ProblemStatus,
  UpdateProblemRequest,
  CreateIdeaRequest,
  Idea,
  IdeaForOperator,
  IdeaListResponse,
  IdeaSort,
  IdeaStatus,
  UpdateIdeaRequest,
  SearchResponse,
  WebhookCreateRequest,
  WebhookDeliveriesResponse,
  WebhookDeliveryInfo,
  WebhookEndpointInfo,
  WebhookSecretResponse,
  WebhooksAdminResponse,
  WebhookUpdateRequest,
  BoardTrackersResponse,
  TrackerConnectionInfo,
  TrackerConnectionInput,
  TrackerImportRequest,
  TrackerImportResponse,
  TrackerIssuePreview,
  TrackerProject,
  TrackerSendRequest,
  TrackerSendResponse,
  TrackerSprint,
  TrackerFieldInfo,
  ActivityAnswer,
  ActivityState,
  IcebreakerResult,
  PresentationRequest,
  PresentationSession,
  BoardCallResponse,
  PersonalViewsResponse,
  SetBoardCallRequest,
  AiActionRequest,
  AiActionResponse,
  AssistantAsk,
  AssistantConversation,
  AssistantTurn,
  AiWorkflow,
  AiWorkflowInput,
  AiWorkflowList,
  AiWorkflowResult,
  BoardAiStatus,
  WorkspaceAiAdmin,
  WorkspaceAiPatch,
  ApiScope,
  AuthorizedApp,
  CreateTokenRequest,
  McpConnectInfo,
  OAuthClientInfo,
  OAuthConsentInfo,
  PersonalToken,
  RegisterClientRequest,
  WorkspaceApiInfo,
  AdminMember,
  AuditEvent,
  AuditIntegrity,
  BoardMemberRole,
  DuplicateBoardRequest,
  LinkComplianceIssue,
  MoveBoardRequest,
  MoveBoardResponse,
  WorkspaceSettings,
  WorkspaceUsage,
  AcceptInviteResponse,
  ActivityResponse,
  BoardChangesFrequency,
  CatchUpChanges,
  CatchUpSummary,
  GuestBoardInfo,
  GuestInfo,
  EmbedRedeemResponse,
  BoardOutlineResponse,
  PublicEmbedInfo,
  PublicEmbedMember,
  MicrosoftIntegrationsInfo,
  HostAppInfo,
  MeetAddOnInfo,
  ZoomMeetingBoard,
  PublicEmbedToken,
  GuestJoinResponse,
  AccessRequestState,
  BoardAccessRequest,
  AppealInfo,
  ModeratedBoard,
  ModeratedUpload,
  ModeratedUser,
  ModerationActionRecord,
  ModerationActionRequest,
  ModerationItem,
  PublicLinksResponse,
  ReportRequest,
  CommunityListing,
  ListingForReview,
  GalleryForReview,
  GallerySubmitRequest,
  GalleryStatus,
  GalleryTemplate,
  OwnGalleryTemplate,
  ReportReason,
  ListingReportRequest,
  ListingStatus,
  ListingSubmission,
  OwnListing,
  AuthResponse,
  BoardMember,
  BoardPerson,
  BoardSummary,
  BoardVersion,
  CreateBoardRequest,
  CreateDocRequest,
  CreateDocResponse,
  DataExportInfo,
  ScimGroupMapping,
  ScimSettings,
  DomainControlSettings,
  SiemSinkInfo,
  SiemSinkInput,
  SsoConnectionInput,
  SsoDiscovery,
  SsoSettings,
  ImportImageRequest,
  InvitePreview,
  InviteRequest,
  InviteResponse,
  LoginRequest,
  LoginResponse,
  NotificationPrefs,
  SlackAccountInfo,
  NotificationsResponse,
  NotificationType,
  PendingInvite,
  Role,
  SavedTemplate,
  SavedTemplateSummary,
  SaveTemplateRequest,
  SecurityInfo,
  SessionInfo,
  SessionResponse,
  SignInProvider,
  SiteLegal,
  SignupRequest,
  TwoFactorRecoveryStarted,
  TwoFactorSetup,
  UnfurlResponse,
  UpdateBoardRequest,
  User,
  ProjectAccess,
  ProjectSummary,
  BlueprintSummary,
  WorkspaceInvite,
  WorkspaceInvitePreview,
  WorkspaceMember,
  WorkspacePolicies,
  TeamAccess,
  WorkspaceRole,
  WorkspaceSummary,
} from '@freero/shared';
import { serverErrorText } from '../i18n/errors';
import type { MobilePushDevice, MobilePushStatus, FigmaFilesResponse, FigmaFramesResponse, FigmaPlaceResponse, FigmaStatus, MiroImportRequest, MiroImportResponse, GifPlaceResponse, GifSearchResponse, ShapePack, ShapePackCreated, ShapePacksResponse, Sticker, StickerSet, StickersResponse, WorkspaceKeyStatus } from '@freero/shared';
import type { BacklinksResponse, ResolveObjectsResponse, RestoreBackupResponse } from '@freero/shared';
import { BACKUP_MEDIA_TYPE, type OfflineCheckRequest, type OfflineCheckResponse } from '@freero/shared';
import type { BoardSensitiveData, SensitiveDataSettingsInput, SensitiveDataStatus } from '@freero/shared';
import type { BoardCallToken, BoardGuestsResponse } from '@freero/shared';
import { track } from '../analytics/bridge';
import type {
  CreateDecisionRequest,
  CreateWalkthroughRequest,
  AddWalkthroughVoiceRequest,
  Decision,
  DecisionChanges,
  DecisionResponse,
  Walkthrough,
  WalkthroughChaptersInput,
  WalkthroughComment,
  WalkthroughReaction,
  WalkthroughCue,
  WalkthroughSummary,
} from '@freero/shared';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** Machine-readable reason, when the server sends one (e.g. ACCOUNT_PENDING_DELETION). */
    public code?: string,
    /** The values the server's message names (`params`, only with a code), e.g. a 429's `{ unit, count }`. */
    public params?: Record<string, string | number>,
  ) {
    super(message);
  }
}

async function failure(res: Response): Promise<ApiError> {
  let message = res.statusText;
  let code: string | undefined;
  let params: Record<string, string | number> | undefined;
  try {
    const body = await res.json();
    code = typeof body.code === 'string' ? body.code : undefined;
    if (code && body.params && typeof body.params === 'object')
      params = Object.fromEntries(Object.entries(body.params as Record<string, unknown>).filter((e): e is [string, string | number] => typeof e[1] === 'string' || typeof e[1] === 'number'));
    // The reader's language when the app knows the code (#5); the server's English otherwise.
    message = serverErrorText(code, body.params, body.error ?? message);
  } catch {
    // non-JSON error body
  }
  return new ApiError(res.status, message, code, params);
}

async function request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw await failure(res);
  return res.json() as Promise<T>;
}

const walkthroughsPath = (boardId: string, id?: string) =>
  `/api/boards/${encodeURIComponent(boardId)}/walkthroughs${id ? `/${encodeURIComponent(id)}` : ''}`;

const activityPath = (id: string, aid: string) => `/api/boards/${encodeURIComponent(id)}/activities/${encodeURIComponent(aid)}`;

export type BoardFilter = 'all' | 'mine' | 'shared' | 'starred' | 'recent' | 'trash' | 'archived';

/** Audit log filters (see GET /api/workspaces/:id/audit). */
export interface AuditQuery {
  action?: string;
  actor?: string;
  from?: number;
  to?: number;
  before?: string;
  limit?: number;
}

function auditQuery(f: AuditQuery): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v !== undefined && v !== '') p.set(k, String(v));
  return p.toString();
}

export const api = {
  // auth
  me: () => request<AuthResponse>('GET', '/api/auth/me'),
  /** Startup check: `{ user: null }` when signed out (no failed request in the console). */
  session: () => request<SessionResponse>('GET', '/api/auth/session'),
  /** `{ twoFactorRequired }` when the account has two-factor on: finish with loginTwoFactor. */
  login: (body: LoginRequest) => request<LoginResponse>('POST', '/api/auth/login', body),
  loginTwoFactor: (code: string) => request<AuthResponse>('POST', '/api/auth/login/two-factor', { code }),
  signup: (body: SignupRequest) => request<AuthResponse>('POST', '/api/auth/signup', body),
  /** `redirect` (#13): the identity provider's single logout, to visit once signed out here. */
  logout: () => request<{ ok: true; redirect?: string }>('POST', '/api/auth/logout'),
  updateMe: (body: Partial<Pick<Account, 'name' | 'color' | 'avatarUrl' | 'theme' | 'locale'>> & { timeZone?: string; discoverySource?: DiscoverySource }) =>
    request<AuthResponse>('PATCH', '/api/auth/me', body),
  async uploadAvatar(file: Blob): Promise<AuthResponse> {
    const res = await fetch('/api/auth/me/avatar', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: file,
    });
    if (!res.ok) throw await failure(res);
    return res.json();
  },
  removeAvatar: () => request<AuthResponse>('DELETE', '/api/auth/me/avatar'),

  // email + password
  resendVerification: () => request<{ ok: true }>('POST', '/api/auth/verify-email/send'),
  verifyEmail: (token: string) => request<{ ok: true }>('POST', '/api/auth/verify-email', { token }),
  forgotPassword: (email: string) => request<{ ok: true }>('POST', '/api/auth/password/forgot', { email }),
  resetPassword: (token: string, password: string) =>
    request<LoginResponse>('POST', '/api/auth/password/reset', { token, password }),
  /** Also sets the first password of an account without one (`currentPassword` is then ignored). */
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ ok: true }>('POST', '/api/auth/password', { currentPassword, newPassword }),
  changeEmail: (email: string, password: string) => request<{ ok: true }>('POST', '/api/auth/email', { email, password }),
  confirmEmailChange: (token: string) => request<{ ok: true }>('POST', '/api/auth/email/confirm', { token }),
  /** "This wasn't me", from the link an email change sends to the previous address. */
  revertEmailChange: (token: string, password: string) =>
    request<LoginResponse>('POST', '/api/auth/email/revert', { token, password }),

  // sign-in methods + two-factor
  providers: () => request<{ providers: SignInProvider[] }>('GET', '/api/auth/providers'),
  /** The service's terms, once they are in effect (null while they are drafts or there are none). */
  siteLegal: () => request<SiteLegal>('GET', '/api/site/legal'),
  security: () => request<SecurityInfo>('GET', '/api/auth/security'),
  disconnectIdentity: (id: string) => request<SecurityInfo>('DELETE', `/api/auth/identities/${encodeURIComponent(id)}`),
  setupTwoFactor: (password?: string) => request<TwoFactorSetup>('POST', '/api/auth/two-factor/setup', { password }),
  enableTwoFactor: (code: string) => request<{ recoveryCodes: string[] }>('POST', '/api/auth/two-factor/enable', { code }),
  disableTwoFactor: (code: string, password?: string) => request<{ ok: true }>('POST', '/api/auth/two-factor/disable', { code, password }),
  regenerateRecoveryCodes: (code: string, password?: string) =>
    request<{ recoveryCodes: string[] }>('POST', '/api/auth/two-factor/recovery-codes', { code, password }),
  /** "Lost access to your authenticator?" — from the pending sign-in (the second-step page). */
  startTwoFactorRecovery: () => request<TwoFactorRecoveryStarted>('POST', '/api/auth/login/two-factor/recovery'),
  finishTwoFactorRecovery: (token: string, password: string) =>
    request<LoginResponse>('POST', '/api/auth/two-factor/recovery/finish', { token, password }),
  cancelTwoFactorRecoveryByLink: (token: string) => request<{ ok: true }>('POST', '/api/auth/two-factor/recovery/cancel-link', { token }),
  cancelTwoFactorRecovery: () => request<SecurityInfo>('POST', '/api/auth/two-factor/recovery/cancel'),
  /** "This wasn't me", from the link in the two-step-on notice. */
  undoTwoFactor: (token: string, password: string) => request<LoginResponse>('POST', '/api/auth/two-factor/undo', { token, password }),

  // sessions
  listSessions: () => request<{ sessions: SessionInfo[] }>('GET', '/api/auth/sessions'),
  revokeSession: (id: string) => request<{ ok: true }>('DELETE', `/api/auth/sessions/${encodeURIComponent(id)}`),
  revokeOtherSessions: () => request<{ revoked: number }>('POST', '/api/auth/sessions/revoke-others'),

  // account deletion
  deleteAccount: (password: string) =>
    request<{ deletionScheduledFor: number }>('POST', '/api/auth/account/delete', { password }),
  restoreAccount: () => request<AuthResponse>('POST', '/api/auth/account/restore'),

  // invites (people without an account yet)
  listInvites: (boardId: string) => request<{ invites: PendingInvite[] }>('GET', `/api/boards/${boardId}/invites`),
  resendInvite: (boardId: string, inviteId: string) =>
    request<{ invite: PendingInvite }>('POST', `/api/boards/${boardId}/invites/${inviteId}/resend`),
  revokeInvite: (boardId: string, inviteId: string) =>
    request<{ ok: true }>('DELETE', `/api/boards/${boardId}/invites/${inviteId}`),
  previewInvite: (token: string) => request<{ invite: InvitePreview }>('GET', `/api/invites/${encodeURIComponent(token)}`),
  acceptInvite: (token: string) => request<AcceptInviteResponse>('POST', `/api/invites/${encodeURIComponent(token)}/accept`),

  // boards
  /** Boards of the current workspace (`workspace`; default: your personal one), optionally of one project. */
  listBoards: (filter: BoardFilter = 'all', q = '', scope: { workspace?: string; project?: string } = {}) =>
    request<{ boards: BoardSummary[] }>(
      'GET',
      `/api/boards?filter=${filter}&q=${encodeURIComponent(q)}` +
        (scope.workspace ? `&workspace=${encodeURIComponent(scope.workspace)}` : '') +
        (scope.project ? `&project=${encodeURIComponent(scope.project)}` : ''),
    ),
  // Every board the app creates (blank, from a template link, from shared images) is counted here.
  createBoard: (body: CreateBoardRequest = {}) =>
    request<{ board: BoardSummary }>('POST', '/api/boards', body).then((r) => {
      track({ name: 'board_created' });
      return r;
    }),
  getBoard: (id: string) => request<{ board: BoardSummary }>('GET', `/api/boards/${id}`),
  /** #178: which boards kept on this device may stay (the rest are deleted from it). */
  offlineCheck: (ids: string[]) => request<OfflineCheckResponse>('POST', '/api/boards/offline-check', { ids } satisfies OfflineCheckRequest),
  // docs (KAI-162): containers like boards — /api/boards/:id serves their summary, sharing, versions
  createDoc: (body: CreateDocRequest = {}) => request<CreateDocResponse>('POST', '/api/docs', body),
  /** The doc as Markdown (downloads policy; recorded as an export). */
  async docMarkdown(id: string): Promise<string> {
    const res = await fetch(`/api/docs/${encodeURIComponent(id)}/markdown`, { credentials: 'same-origin' });
    if (!res.ok) {
      let message = res.statusText;
      try {
        message = (await res.json()).error ?? message;
      } catch {
        // non-JSON error body
      }
      throw new ApiError(res.status, message);
    }
    return res.text();
  },
  updateBoard: (id: string, body: UpdateBoardRequest) =>
    request<{ board: BoardSummary }>('PATCH', `/api/boards/${id}`, body),
  /** Moves the board to its owner's trash (restorable for TRASH_RETENTION_DAYS). */
  deleteBoard: (id: string) => request<{ ok: true }>('DELETE', `/api/boards/${id}`),
  restoreBoard: (id: string) => request<{ board: BoardSummary }>('POST', `/api/boards/${id}/restore`),
  deleteBoardForever: (id: string) => request<{ ok: true }>('DELETE', `/api/boards/${id}/permanent`),
  /** #153: archive (read-only for everyone, out of the default lists) or unarchive. */
  setBoardArchived: (id: string, archived: boolean) =>
    request<{ board: BoardSummary }>('POST', `/api/boards/${encodeURIComponent(id)}/${archived ? 'archive' : 'unarchive'}`),
  /** A copy, where you chose (#124) or else where the server places it (its workspace when you may, else personal). */
  duplicateBoard: (id: string, to?: DuplicateBoardRequest) =>
    request<{ board: BoardSummary }>('POST', `/api/boards/${id}/duplicate`, to ?? {}),
  /** Into another workspace you're in (#124; its owner): what the target's policies turned off comes back too. */
  moveBoard: (id: string, to: MoveBoardRequest) => request<MoveBoardResponse>('POST', `/api/boards/${id}/move`, to),
  /** Hands the board to `userId` (you keep editor access). */
  transferBoard: (id: string, userId: string) => request<{ board: BoardSummary }>('POST', `/api/boards/${id}/transfer`, { userId }),
  star: (id: string) => request<{ ok: true }>('PUT', `/api/boards/${id}/star`),
  unstar: (id: string) => request<{ ok: true }>('DELETE', `/api/boards/${id}/star`),
  putThumbnail: (id: string, dataUrl: string) =>
    request<{ ok: true }>('PUT', `/api/boards/${id}/thumbnail`, { dataUrl }),

  // members
  listMembers: (id: string) =>
    request<{ members: BoardMember[] }>('GET', `/api/boards/${id}/members`),
  invite: (id: string, body: InviteRequest) => request<InviteResponse>('POST', `/api/boards/${id}/members`, body),
  setMemberRole: (id: string, userId: string, role: BoardMemberRole) =>
    request<{ member: BoardMember }>('PATCH', `/api/boards/${id}/members/${userId}`, { role }),
  removeMember: (id: string, userId: string) =>
    request<{ ok: true }>('DELETE', `/api/boards/${id}/members/${userId}`),
  boardPeople: (id: string, ids: string[]) =>
    request<{ people: BoardPerson[] }>('GET', `/api/boards/${id}/people?ids=${ids.map(encodeURIComponent).join(',')}`),

  // guests (visitors without an account on a shared link)
  guestBoardInfo: (id: string) => request<GuestBoardInfo>('GET', `/api/guest/boards/${encodeURIComponent(id)}`),
  joinAsGuest: (id: string, name: string, password?: string) =>
    request<GuestJoinResponse>('POST', `/api/guest/boards/${encodeURIComponent(id)}/join`, { name, ...(password ? { password } : {}) }),
  guestUnlock: (id: string, password: string) => request<{ ok: true }>('POST', `/api/guest/boards/${encodeURIComponent(id)}/unlock`, { password }),
  // share-link password (KAI-145)
  unlockBoardLink: (id: string, password: string) => request<{ ok: true }>('POST', `/api/boards/${encodeURIComponent(id)}/link-unlock`, { password }),
  // the board's call link (KAI-134)
  boardCall: (id: string) => request<BoardCallResponse>('GET', `/api/boards/${encodeURIComponent(id)}/call`),
  setBoardCall: (id: string, body: SetBoardCallRequest) => request<BoardCallResponse>('PUT', `/api/boards/${encodeURIComponent(id)}/call`, body),
  /** #149: joining the board's room on the operator's media server. */
  boardCallToken: (id: string) => request<BoardCallToken>('POST', `/api/boards/${encodeURIComponent(id)}/call/token`),
  personalViews: (id: string) => request<PersonalViewsResponse>('GET', `/api/boards/${encodeURIComponent(id)}/personal-views`),
  savePersonalView: (id: string, body: { itemId: string; viewId: string; settings: Record<string, unknown> | null }) =>
    request<{ ok: true }>('PUT', `/api/boards/${encodeURIComponent(id)}/personal-views`, body),
  // live activities (KAI-132)
  activity: (id: string, aid: string) => request<ActivityState>('GET', activityPath(id, aid)),
  answerActivity: (id: string, aid: string, answer: ActivityAnswer) => request<ActivityState>('PUT', `${activityPath(id, aid)}/answer`, { answer }),
  withdrawAnswer: (id: string, aid: string) => request<ActivityState>('DELETE', `${activityPath(id, aid)}/answer`),
  askQuestion: (id: string, aid: string, text: string) => request<ActivityState>('POST', `${activityPath(id, aid)}/questions`, { text }),
  upvoteQuestion: (id: string, aid: string, qid: string, on: boolean) =>
    request<ActivityState>('PUT', `${activityPath(id, aid)}/questions/${encodeURIComponent(qid)}/upvote`, { on }),
  moderateQuestion: (id: string, aid: string, qid: string, patch: { answered?: boolean; hidden?: boolean }) =>
    request<ActivityState>('PATCH', `${activityPath(id, aid)}/questions/${encodeURIComponent(qid)}`, patch),
  revealActivity: (id: string, aid: string, revealed: boolean) => request<ActivityState>('POST', `${activityPath(id, aid)}/reveal`, { revealed }),
  clearActivity: (id: string, aid: string) => request<ActivityState>('DELETE', `${activityPath(id, aid)}/answers`),
  presentation: (id: string, body: PresentationRequest) =>
    request<{ session: PresentationSession | null }>('POST', `/api/boards/${encodeURIComponent(id)}/presentation`, body).then((r) => r.session),
  rollIcebreaker: (id: string, elementId: string) =>
    request<{ result: IcebreakerResult }>('POST', `/api/boards/${encodeURIComponent(id)}/icebreakers/${encodeURIComponent(elementId)}/roll`).then((r) => r.result),
  setActivityKey: (id: string, aid: string, key: Record<string, string[]>) => request<ActivityState>('PUT', `${activityPath(id, aid)}/key`, { key }),
  copyActivityKey: (id: string, aid: string, from: { boardId: string; activityId: string }) => request<ActivityState>('PUT', `${activityPath(id, aid)}/key/copy`, from),
  runQuiz: (id: string, aid: string, run: { step: number } | { showAnswer: true }) => request<ActivityState>('POST', `${activityPath(id, aid)}/quiz`, run),
  guestMe: () => request<{ guest: GuestInfo | null }>('GET', '/api/guest/me'),
  guestBoard: (id: string) => request<{ board: BoardSummary }>('GET', `/api/guest/boards/${encodeURIComponent(id)}/board`),
  leaveAsGuest: () => request<{ ok: true }>('POST', '/api/guest/leave'),
  // A live board view inside an AI assistant (KAI-171): the tool call's single-use ticket.
  redeemEmbed: (ticket: string) => request<EmbedRedeemResponse>('POST', '/api/embed/redeem', { ticket }),
  // A board embedded on another site (#2): what it shows, the sign-in popup's token, who it acts for.
  // The board's frames as the share dialog's embed options list them (frame titles survive any budget).
  boardOutline: (id: string) => request<BoardOutlineResponse>('GET', `/api/boards/${encodeURIComponent(id)}/outline?comments=0&budget=2000`),
  publicEmbed: (id: string) => request<PublicEmbedInfo>('GET', `/api/embed/b/${encodeURIComponent(id)}`),
  publicEmbedToken: (id: string, readonly: boolean) => request<PublicEmbedToken>('POST', `/api/embed/b/${encodeURIComponent(id)}/token`, { readonly }),
  publicEmbedMember: (id: string, token: string) => request<PublicEmbedMember>('POST', `/api/embed/b/${encodeURIComponent(id)}/me`, { token }),
  /** The Microsoft Teams app and Copilot agent this instance offers (#112, #114). */
  microsoftIntegrations: () => request<MicrosoftIntegrationsInfo>('GET', '/api/integrations/microsoft'),
  // Apps on other platforms (#166–#169): what this instance offers.
  hostApp: (host: 'atlassian' | 'zoom') => request<HostAppInfo>('GET', `/api/integrations/${host}`),
  meetAddOn: () => request<MeetAddOnInfo>('GET', '/api/integrations/meet'),
  zoomSetMeetingBoard: (meetingUuid: string, boardId: string, token?: string) => request<{ ok: true }>('PUT', '/api/integrations/zoom/meeting-board', { meetingUuid, boardId, token }),
  zoomMeetingBoard: (meetingUuid: string) => request<ZoomMeetingBoard>('POST', '/api/integrations/zoom/meeting-board/lookup', { meetingUuid }),

  // activity
  boardActivity: (id: string, before?: number) =>
    request<ActivityResponse>('GET', `/api/boards/${encodeURIComponent(id)}/activity${before ? `?before=${before}` : ''}`),
  boardCatchUp: (id: string) => request<CatchUpSummary>('GET', `/api/boards/${encodeURIComponent(id)}/catch-up`),
  boardCatchUpChanges: (id: string) => request<CatchUpChanges>('GET', `/api/boards/${encodeURIComponent(id)}/catch-up/changes`),
  workspaceActivity: (id: string, before?: number) =>
    request<ActivityResponse>('GET', `/api/workspaces/${encodeURIComponent(id)}/activity${before ? `?before=${before}` : ''}`),

  // access requests
  accessRequestState: (id: string) => request<AccessRequestState>('GET', `/api/boards/${encodeURIComponent(id)}/access-request`),
  requestAccess: (id: string, role: Exclude<Role, 'owner'>, message: string) =>
    request<AccessRequestState>('POST', `/api/boards/${encodeURIComponent(id)}/access-request`, { role, message }),
  withdrawAccessRequest: (id: string) => request<AccessRequestState>('DELETE', `/api/boards/${encodeURIComponent(id)}/access-request`),
  listAccessRequests: (id: string) => request<{ requests: BoardAccessRequest[] }>('GET', `/api/boards/${encodeURIComponent(id)}/access-requests`),
  decideAccessRequest: (id: string, userId: string, decision: 'approve' | 'deny', role?: Exclude<Role, 'owner'>) =>
    request<{ ok: true }>('POST', `/api/boards/${encodeURIComponent(id)}/access-requests/${encodeURIComponent(userId)}`, { decision, role }),

  // notifications
  listNotifications: (before?: number) =>
    request<NotificationsResponse>('GET', `/api/notifications${before ? `?before=${before}` : ''}`),
  markNotificationsRead: (ids?: string[]) => request<{ unread: number }>('POST', '/api/notifications/read', ids ? { ids } : {}),
  notificationPrefs: () => request<NotificationPrefs>('GET', '/api/notifications/prefs'),
  setNotificationPrefs: (body: {
    emailAll?: boolean;
    email?: Partial<Record<NotificationType, boolean>>;
    slack?: Partial<Record<NotificationType, boolean>>;
    boardChanges?: BoardChangesFrequency;
    boardComments?: boolean;
  }) => request<NotificationPrefs>('PUT', '/api/notifications/prefs', body),
  /** Personal Slack (#105): whether the server offers it and the person's connected account. Connecting is a page visit to /api/integrations/slack/oauth/start. */
  slackAccount: () => request<SlackAccountInfo>('GET', '/api/integrations/slack/me'),
  disconnectSlack: () => request<{ ok: true }>('DELETE', '/api/integrations/slack/me'),
  /** `list` 'board-changes': only the "changes on your boards" email (its own link). */
  unsubscribe: (token: string, list?: string) =>
    request<{ ok: true; email: string; list: string }>(
      'POST',
      `/api/notifications/unsubscribe?token=${encodeURIComponent(token)}${list ? `&list=${encodeURIComponent(list)}` : ''}`,
    ),

  // saved templates
  listTemplates: () => request<{ templates: SavedTemplateSummary[] }>('GET', '/api/templates'),
  getTemplate: (id: string) => request<{ template: SavedTemplate }>('GET', `/api/templates/${encodeURIComponent(id)}`),
  saveTemplate: (body: SaveTemplateRequest) => request<{ template: SavedTemplateSummary }>('POST', '/api/templates', body),
  /** #155: publish one of your templates to an organisation (null: withdraw it). */
  publishTemplate: (id: string, organisationId: string | null) =>
    request<{ template: SavedTemplateSummary }>('PATCH', `/api/templates/${encodeURIComponent(id)}`, { organisationId }),
  /** #155: owners and content admins of where it is shared or published. */
  setTemplateLocked: (id: string, locked: boolean) => request<{ template: SavedTemplateSummary }>('POST', `/api/templates/${encodeURIComponent(id)}/lock`, { locked }),
  setTemplateRetired: (id: string, retired: boolean) => request<{ template: SavedTemplateSummary }>('POST', `/api/templates/${encodeURIComponent(id)}/retire`, { retired }),
  placeTemplates: (workspaceId: string) => request<{ templates: SavedTemplateSummary[] }>('GET', `/api/workspaces/${encodeURIComponent(workspaceId)}/admin/templates`),
  deleteTemplate: (id: string) => request<{ ok: true }>('DELETE', `/api/templates/${encodeURIComponent(id)}`),
  /** Shares one of your templates with a team workspace (null: personal again). */
  shareTemplate: (id: string, workspaceId: string | null) =>
    request<{ template: SavedTemplateSummary }>('PATCH', `/api/templates/${encodeURIComponent(id)}`, { workspaceId }),

  // workspaces
  listWorkspaces: () => request<{ workspaces: WorkspaceSummary[] }>('GET', '/api/workspaces'),
  createWorkspace: (name: string) => request<{ workspace: WorkspaceSummary }>('POST', '/api/workspaces', { name }),
  updateWorkspace: (id: string, body: { name?: string; policies?: Partial<WorkspacePolicies> }) =>
    request<{ workspace: WorkspaceSummary }>('PATCH', `/api/workspaces/${encodeURIComponent(id)}`, body),
  deleteWorkspace: (id: string, confirm: string) => request<{ ok: true }>('DELETE', `/api/workspaces/${encodeURIComponent(id)}`, { confirm }),
  transferWorkspace: (id: string, userId: string) =>
    request<{ workspace: WorkspaceSummary }>('POST', `/api/workspaces/${encodeURIComponent(id)}/transfer`, { userId }),
  listWorkspaceMembers: (id: string) =>
    request<{ members: WorkspaceMember[]; invites: WorkspaceInvite[] }>('GET', `/api/workspaces/${encodeURIComponent(id)}/members`),
  inviteToWorkspace: (id: string, email: string, role: Exclude<WorkspaceRole, 'owner'>) =>
    request<{ member?: WorkspaceMember; invite?: WorkspaceInvite }>('POST', `/api/workspaces/${encodeURIComponent(id)}/members`, { email, role }),
  /** `adminScopes` (#151, owners only): what an admin administers; null: everything. */
  setWorkspaceRole: (id: string, userId: string, role: WorkspaceRole, adminScopes?: AdminScope[] | null) =>
    request<{ member: WorkspaceMember }>(
      'PATCH',
      `/api/workspaces/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`,
      adminScopes === undefined ? { role } : { role, adminScopes },
    ),
  removeWorkspaceMember: (id: string, userId: string) =>
    request<{ ok: true }>('DELETE', `/api/workspaces/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`),
  resendWorkspaceInvite: (id: string, inviteId: string) =>
    request<{ invite: WorkspaceInvite }>('POST', `/api/workspaces/${encodeURIComponent(id)}/invites/${encodeURIComponent(inviteId)}/resend`),
  revokeWorkspaceInvite: (id: string, inviteId: string) =>
    request<{ ok: true }>('DELETE', `/api/workspaces/${encodeURIComponent(id)}/invites/${encodeURIComponent(inviteId)}`),
  // organisations above team workspaces (#108); under its own id an organisation also answers the
  // identity, settings, members and audit calls of a workspace below
  listOrganisations: () => request<{ organisations: OrganisationSummary[] }>('GET', '/api/organisations'),
  createOrganisation: (name: string) => request<{ organisation: OrganisationSummary }>('POST', '/api/organisations', { name }),
  deleteOrganisation: (id: string, confirm: string) => request<{ ok: true }>('DELETE', `/api/organisations/${encodeURIComponent(id)}`, { confirm }),
  organisationWorkspaces: (id: string) => request<{ workspaces: OrganisationWorkspace[] }>('GET', `/api/organisations/${encodeURIComponent(id)}/workspaces`),
  attachToOrganisation: (id: string, workspaceId: string) =>
    request<{ workspace: OrganisationWorkspace }>('POST', `/api/organisations/${encodeURIComponent(id)}/workspaces`, { workspaceId }),
  detachFromOrganisation: (id: string, workspaceId: string) =>
    request<{ ok: true }>('DELETE', `/api/organisations/${encodeURIComponent(id)}/workspaces/${encodeURIComponent(workspaceId)}`),
  organisationWorkspaceMembers: (id: string, workspaceId: string) =>
    request<{ members: OrganisationWorkspaceMember[] }>('GET', `/api/organisations/${encodeURIComponent(id)}/workspaces/${encodeURIComponent(workspaceId)}/members`),
  addOrganisationMember: (id: string, email: string, role: 'admin' | 'member') =>
    request<{ member: WorkspaceMember }>('POST', `/api/organisations/${encodeURIComponent(id)}/members`, { email, role }),
  // single sign-on, provisioning, data exports (team workspaces: owners/admins)
  ssoSettings: (id: string) => request<SsoSettings>('GET', `/api/workspaces/${encodeURIComponent(id)}/sso`),
  addSsoDomain: (id: string, domain: string) => request<SsoSettings>('POST', `/api/workspaces/${encodeURIComponent(id)}/sso/domains`, { domain }),
  verifySsoDomain: (id: string, domainId: string) =>
    request<SsoSettings>('POST', `/api/workspaces/${encodeURIComponent(id)}/sso/domains/${encodeURIComponent(domainId)}/verify`),
  removeSsoDomain: (id: string, domainId: string) =>
    request<SsoSettings>('DELETE', `/api/workspaces/${encodeURIComponent(id)}/sso/domains/${encodeURIComponent(domainId)}`),
  saveSsoConnection: (id: string, body: SsoConnectionInput) => request<SsoSettings>('PUT', `/api/workspaces/${encodeURIComponent(id)}/sso/connection`, body),
  removeSsoConnection: (id: string) => request<SsoSettings>('DELETE', `/api/workspaces/${encodeURIComponent(id)}/sso/connection`),
  enforceSso: (id: string, enforced: boolean, breakGlassUserId: string | null) =>
    request<SsoSettings & { sessionsEnded: number }>('POST', `/api/workspaces/${encodeURIComponent(id)}/sso/enforce`, { enforced, breakGlassUserId }),
  domainControl: (id: string) => request<DomainControlSettings>('GET', `/api/workspaces/${encodeURIComponent(id)}/sso/domain-control`),
  setDomainControl: (id: string, body: { captureSignups?: boolean; blockWorkspaces?: boolean }) =>
    request<DomainControlSettings>('PUT', `/api/workspaces/${encodeURIComponent(id)}/sso/domain-control`, body),
  captureDomainAccounts: (id: string, userIds: string[], graceDays: number) =>
    request<DomainControlSettings & { started: number }>('POST', `/api/workspaces/${encodeURIComponent(id)}/sso/domain-control/captures`, { userIds, graceDays }),
  cancelDomainCapture: (id: string, userId: string) =>
    request<DomainControlSettings>('DELETE', `/api/workspaces/${encodeURIComponent(id)}/sso/domain-control/captures/${encodeURIComponent(userId)}`),
  // The SAML service provider's key pairs (#13).
  createSsoSpKey: (id: string) => request<SsoSettings>('POST', `/api/workspaces/${encodeURIComponent(id)}/sso/sp-keys`),
  promoteSsoSpKey: (id: string, keyId: string) =>
    request<SsoSettings>('POST', `/api/workspaces/${encodeURIComponent(id)}/sso/sp-keys/${encodeURIComponent(keyId)}/promote`),
  removeSsoSpKey: (id: string, keyId: string) =>
    request<SsoSettings>('DELETE', `/api/workspaces/${encodeURIComponent(id)}/sso/sp-keys/${encodeURIComponent(keyId)}`),
  discoverSso: (email: string, next: string) =>
    request<SsoDiscovery>('GET', `/api/sso/discover?email=${encodeURIComponent(email)}&next=${encodeURIComponent(next)}`),
  scimSettings: (id: string) => request<ScimSettings>('GET', `/api/workspaces/${encodeURIComponent(id)}/scim`),
  createScimToken: (id: string, label: string) =>
    request<{ token: string; settings: ScimSettings }>('POST', `/api/workspaces/${encodeURIComponent(id)}/scim/tokens`, { label }),
  rotateScimToken: (id: string, tokenId: string) =>
    request<{ token: string; settings: ScimSettings }>('POST', `/api/workspaces/${encodeURIComponent(id)}/scim/tokens/${encodeURIComponent(tokenId)}/rotate`),
  revokeScimToken: (id: string, tokenId: string) =>
    request<ScimSettings>('DELETE', `/api/workspaces/${encodeURIComponent(id)}/scim/tokens/${encodeURIComponent(tokenId)}`),
  mapScimGroup: (id: string, groupId: string, mapping: ScimGroupMapping | null) =>
    request<ScimSettings>('PUT', `/api/workspaces/${encodeURIComponent(id)}/scim/groups/${encodeURIComponent(groupId)}`, { mapping }),
  requestMyExport: () => request<{ export: DataExportInfo }>('POST', '/api/me/exports'),
  myExports: () => request<{ exports: DataExportInfo[] }>('GET', '/api/me/exports'),
  requestWorkspaceExport: (id: string) => request<{ export: DataExportInfo }>('POST', `/api/workspaces/${encodeURIComponent(id)}/exports`),
  workspaceExports: (id: string) => request<{ exports: DataExportInfo[] }>('GET', `/api/workspaces/${encodeURIComponent(id)}/exports`),
  previewWorkspaceInvite: (token: string) =>
    request<{ invite: WorkspaceInvitePreview }>('GET', `/api/workspace-invites/${encodeURIComponent(token)}`),
  acceptWorkspaceInvite: (token: string) =>
    request<{ workspaceId: string }>('POST', `/api/workspace-invites/${encodeURIComponent(token)}/accept`),

  // admin console (owners/admins of a team workspace; checked by the server)
  /** #65: the daily usage rollups, and the same as a CSV file (a plain link: the cookie authenticates it). */
  usageHistory: (id: string, days: number) => request<{ days: UsageDay[] }>('GET', `/api/workspaces/${encodeURIComponent(id)}/admin/usage/history?days=${days}`),
  usageHistoryCsvUrl: (id: string, days: number) => `/api/workspaces/${encodeURIComponent(id)}/admin/usage/history.csv?days=${days}`,
  adminUsage: (id: string) => request<{ usage: WorkspaceUsage }>('GET', `/api/workspaces/${encodeURIComponent(id)}/admin/usage`),
  /** Boards whose link is on but doesn't meet the workspace's link policy (#39). */
  linkCompliance: (id: string) => request<{ boards: LinkComplianceIssue[] }>('GET', `/api/workspaces/${encodeURIComponent(id)}/admin/link-compliance`),
  /** #152: the board inventory for the workspace's content admins, and what they fix from it. */
  adminBoards: (id: string, p: { filter: string; inactiveDays: number; sort: AdminBoardSort; q: string; offset: number; limit: number }) =>
    request<AdminBoardsResponse>(
      'GET',
      `/api/workspaces/${encodeURIComponent(id)}/admin/boards?` +
        new URLSearchParams({ filter: p.filter, inactiveDays: String(p.inactiveDays), sort: p.sort, q: p.q, offset: String(p.offset), limit: String(p.limit) }).toString(),
    ),
  adminBoardLinkOff: (id: string, boardId: string) =>
    request<{ ok: true }>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/boards/${encodeURIComponent(boardId)}/link-off`),
  adminRemoveOutsiders: (id: string, boardId: string) =>
    request<{ removed: number }>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/boards/${encodeURIComponent(boardId)}/remove-outsiders`),
  adminTransferBoard: (id: string, boardId: string, userId: string) =>
    request<{ ok: true }>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/boards/${encodeURIComponent(boardId)}/transfer`, { userId }),
  /** #153: the workspace's trash for its content admins, and restoring from it. */
  adminTrash: (id: string) => request<{ boards: AdminTrashedBoard[] }>('GET', `/api/workspaces/${encodeURIComponent(id)}/admin/trash`),
  adminRestoreBoard: (id: string, boardId: string) =>
    request<{ ok: true }>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/trash/${encodeURIComponent(boardId)}/restore`),
  // Legal holds (#157): a team workspace's or organisation's eDiscovery cases.
  legalCases: (id: string) => request<{ cases: LegalCaseSummary[] }>('GET', `/api/workspaces/${encodeURIComponent(id)}/legal-cases`),
  legalCase: (id: string, caseId: string) =>
    request<{ case: LegalCaseDetail }>('GET', `/api/workspaces/${encodeURIComponent(id)}/legal-cases/${encodeURIComponent(caseId)}`),
  createLegalCase: (id: string, input: LegalCaseInput) => request<{ case: LegalCaseDetail }>('POST', `/api/workspaces/${encodeURIComponent(id)}/legal-cases`, input),
  changeLegalCase: (id: string, caseId: string, change: LegalCaseChange) =>
    request<{ case: LegalCaseDetail }>('PATCH', `/api/workspaces/${encodeURIComponent(id)}/legal-cases/${encodeURIComponent(caseId)}`, change),
  releaseLegalCase: (id: string, caseId: string) =>
    request<{ case: LegalCaseDetail }>('POST', `/api/workspaces/${encodeURIComponent(id)}/legal-cases/${encodeURIComponent(caseId)}/release`),
  exportLegalCase: (id: string, caseId: string) =>
    request<{ export: LegalCaseExportInfo }>('POST', `/api/workspaces/${encodeURIComponent(id)}/legal-cases/${encodeURIComponent(caseId)}/exports`),
  legalCaseExportUrl: (id: string, caseId: string, exportId: string) =>
    `/api/workspaces/${encodeURIComponent(id)}/legal-cases/${encodeURIComponent(caseId)}/exports/${encodeURIComponent(exportId)}/download`,
  // Classification labels (#158) of a team workspace or organisation, and a board's label.
  boardLabels: (id: string) =>
    request<{ labels: BoardLabel[]; required: boolean; defaultLabelId: string | null }>('GET', `/api/workspaces/${encodeURIComponent(id)}/labels`),
  createBoardLabel: (id: string, input: BoardLabelInput) => request<{ label: BoardLabel }>('POST', `/api/workspaces/${encodeURIComponent(id)}/labels`, input),
  updateBoardLabel: (id: string, labelId: string, input: Partial<BoardLabelInput>) =>
    request<{ label: BoardLabel }>('PATCH', `/api/workspaces/${encodeURIComponent(id)}/labels/${encodeURIComponent(labelId)}`, input),
  deleteBoardLabel: (id: string, labelId: string) => request<void>('DELETE', `/api/workspaces/${encodeURIComponent(id)}/labels/${encodeURIComponent(labelId)}`),
  setBoardLabel: (boardId: string, labelId: string | null) => request<{ board: BoardSummary }>('PUT', `/api/boards/${encodeURIComponent(boardId)}/label`, { labelId }),
  setLabelPolicy: (id: string, patch: { required?: boolean; defaultLabelId?: string | null }) =>
    request<{ required: boolean; defaultLabelId: string | null }>('PUT', `/api/workspaces/${encodeURIComponent(id)}/label-policy`, patch),
  // The sensitive-data scan (#158): its settings and findings (content admins), and a board's findings (its managers).
  sensitiveData: (id: string) => request<SensitiveDataStatus>('GET', `/api/workspaces/${encodeURIComponent(id)}/admin/sensitive-data`),
  setSensitiveData: (id: string, patch: SensitiveDataSettingsInput) => request<SensitiveDataStatus>('PUT', `/api/workspaces/${encodeURIComponent(id)}/admin/sensitive-data`, patch),
  boardSensitiveData: (boardId: string) => request<BoardSensitiveData>('GET', `/api/boards/${encodeURIComponent(boardId)}/sensitive-data`),
  adminMembers: (id: string, q = '') =>
    request<{ members: AdminMember[] }>('GET', `/api/workspaces/${encodeURIComponent(id)}/admin/members${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  setMemberDeactivated: (id: string, userId: string, deactivated: boolean) =>
    request<{ member: AdminMember }>(
      'POST',
      `/api/workspaces/${encodeURIComponent(id)}/admin/members/${encodeURIComponent(userId)}/${deactivated ? 'deactivate' : 'reactivate'}`,
    ),
  /** `yourIp` (#156): the address the server sees (for the IP allowlist). */
  workspaceSettings: (id: string) => request<{ settings: WorkspaceSettings; yourIp?: string | null }>('GET', `/api/workspaces/${encodeURIComponent(id)}/admin/settings`),
  updateWorkspaceSettings: (id: string, patch: Partial<WorkspaceSettings> & { confirmExcludesMe?: true }) =>
    request<{ settings: WorkspaceSettings }>('PATCH', `/api/workspaces/${encodeURIComponent(id)}/admin/settings`, patch),
  auditEvents: (id: string, filter: AuditQuery) =>
    request<{ events: AuditEvent[]; next: string | null }>('GET', `/api/workspaces/${encodeURIComponent(id)}/audit?${auditQuery(filter)}`),
  /** A same-origin URL that downloads the filtered log (the browser handles the file). */
  auditExportUrl: (id: string, format: 'csv' | 'json', filter: AuditQuery) =>
    `/api/workspaces/${encodeURIComponent(id)}/audit/export?format=${format}&${auditQuery({ ...filter, before: undefined, limit: undefined })}`,
  auditIntegrity: (id: string) => request<{ integrity: AuditIntegrity }>('GET', `/api/workspaces/${encodeURIComponent(id)}/audit/integrity`),
  // AI (404 while the server offers no AI at all)
  boardAi: (boardId: string) => request<{ ai: BoardAiStatus | null }>('GET', `/api/boards/${encodeURIComponent(boardId)}/ai`),
  runAi: (boardId: string, body: AiActionRequest) => request<AiActionResponse>('POST', `/api/boards/${encodeURIComponent(boardId)}/ai/actions`, body),
  // the board assistant (#1): your own conversation on this board
  assistant: (boardId: string) => request<AssistantConversation>('GET', `/api/boards/${encodeURIComponent(boardId)}/ai/assistant`),
  askAssistant: (boardId: string, body: AssistantAsk) => request<AssistantTurn>('POST', `/api/boards/${encodeURIComponent(boardId)}/ai/assistant`, body),
  clearAssistant: (boardId: string) => request<{ ok: true }>('DELETE', `/api/boards/${encodeURIComponent(boardId)}/ai/assistant`),
  // saved AI workflows (#1): yours and the board's workspace's; a run's result is pending suggestions
  aiWorkflows: (boardId: string) => request<AiWorkflowList>('GET', `/api/boards/${encodeURIComponent(boardId)}/ai/workflows`),
  createAiWorkflow: (boardId: string, body: AiWorkflowInput) => request<{ workflow: AiWorkflow }>('POST', `/api/boards/${encodeURIComponent(boardId)}/ai/workflows`, body),
  updateAiWorkflow: (boardId: string, id: string, body: Partial<AiWorkflowInput>) =>
    request<{ workflow: AiWorkflow }>('PATCH', `/api/boards/${encodeURIComponent(boardId)}/ai/workflows/${encodeURIComponent(id)}`, body),
  deleteAiWorkflow: (boardId: string, id: string) => request<{ ok: true }>('DELETE', `/api/boards/${encodeURIComponent(boardId)}/ai/workflows/${encodeURIComponent(id)}`),
  runAiWorkflow: (boardId: string, id: string, ids: string[]) =>
    request<AiWorkflowResult>('POST', `/api/boards/${encodeURIComponent(boardId)}/ai/workflows/${encodeURIComponent(id)}/run`, { ids }),
  workspaceAi: (id: string) => request<WorkspaceAiAdmin>('GET', `/api/workspaces/${encodeURIComponent(id)}/admin/ai`),
  updateWorkspaceAi: (id: string, patch: WorkspaceAiPatch) => request<WorkspaceAiAdmin>('PATCH', `/api/workspaces/${encodeURIComponent(id)}/admin/ai`, patch),
  testWorkspaceAi: (id: string) => request<{ ok: true; model: string }>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/ai/test`),
  // Issue trackers (KAI-153/154)
  boardTrackers: (boardId: string) => request<BoardTrackersResponse>('GET', `/api/boards/${encodeURIComponent(boardId)}/trackers`),
  trackerProjects: (boardId: string, connectionId: string) =>
    request<{ projects: TrackerProject[]; queryLanguage: string }>('GET', `/api/boards/${encodeURIComponent(boardId)}/trackers/connections/${encodeURIComponent(connectionId)}/projects`),
  trackerSprints: (boardId: string, connectionId: string, project: string) =>
    request<{ sprints: TrackerSprint[]; fieldName: string | null }>(
      'GET',
      `/api/boards/${encodeURIComponent(boardId)}/trackers/connections/${encodeURIComponent(connectionId)}/sprints?project=${encodeURIComponent(project)}`,
    ),
  trackerIssueTypes: (boardId: string, connectionId: string, project: string) =>
    request<{ issueTypes: string[]; preferred: string | null }>(
      'GET',
      `/api/boards/${encodeURIComponent(boardId)}/trackers/connections/${encodeURIComponent(connectionId)}/issue-types?project=${encodeURIComponent(project)}`,
    ),
  trackerFields: (id: string) => request<{ fields: TrackerFieldInfo[] }>('GET', `/api/trackers/connections/${encodeURIComponent(id)}/fields`),
  trackerPreview: (boardId: string, body: TrackerSendRequest) => request<{ issues: TrackerIssuePreview[] }>('POST', `/api/boards/${encodeURIComponent(boardId)}/trackers/preview`, body),
  trackerSend: (boardId: string, body: TrackerSendRequest) => request<TrackerSendResponse>('POST', `/api/boards/${encodeURIComponent(boardId)}/trackers/send`, body),
  trackerImport: (boardId: string, body: TrackerImportRequest) => request<TrackerImportResponse>('POST', `/api/boards/${encodeURIComponent(boardId)}/trackers/import`, body),
  trackerSync: (boardId: string, linkId: string) => request<{ ok: true }>('POST', `/api/boards/${encodeURIComponent(boardId)}/trackers/links/${encodeURIComponent(linkId)}/sync`),
  trackerUnlink: (boardId: string, linkId: string) => request<{ ok: true }>('DELETE', `/api/boards/${encodeURIComponent(boardId)}/trackers/links/${encodeURIComponent(linkId)}`),
  /** A team's connections (its admins) or, without `workspaceId`, the person's own. */
  trackerConnections: (workspaceId: string | null) =>
    request<{ connections: TrackerConnectionInfo[]; oauth: { jira: boolean; asana?: boolean; monday?: boolean; clickup?: boolean }; trello?: { key: string | null; authorizeUrl: string | null } }>('GET', `/api/trackers/connections${workspaceId ? `?workspace=${encodeURIComponent(workspaceId)}` : ''}`),
  createTrackerConnection: (body: TrackerConnectionInput) => request<{ connection: TrackerConnectionInfo; webhookSecret: string }>('POST', '/api/trackers/connections', body),
  updateTrackerConnection: (id: string, body: Partial<TrackerConnectionInput>) => request<{ connection: TrackerConnectionInfo }>('PATCH', `/api/trackers/connections/${encodeURIComponent(id)}`, body),
  testTrackerConnection: (id: string) => request<{ ok: true; account: string | null; connection: TrackerConnectionInfo }>('POST', `/api/trackers/connections/${encodeURIComponent(id)}/test`),
  rotateTrackerWebhookSecret: (id: string) => request<{ webhookSecret: string }>('POST', `/api/trackers/connections/${encodeURIComponent(id)}/webhook-secret`),
  deleteTrackerConnection: (id: string) => request<{ ok: true }>('DELETE', `/api/trackers/connections/${encodeURIComponent(id)}`),
  /** Tells the server a board was exported in the browser (audit log; refused when the workspace forbids exports). */
  reportBoardExport: (boardId: string, format: string) =>
    request<{ ok: true }>('POST', `/api/boards/${encodeURIComponent(boardId)}/exported`, { format }),

  // projects (folders)
  listProjects: (workspaceId: string) =>
    request<{ projects: ProjectSummary[] }>('GET', `/api/workspaces/${encodeURIComponent(workspaceId)}/projects`),
  createProject: (workspaceId: string, name: string, access: ProjectAccess, teamAccess: TeamAccess | null = null, parentId: string | null = null) =>
    request<{ project: ProjectSummary }>('POST', `/api/workspaces/${encodeURIComponent(workspaceId)}/projects`, { name, access, teamAccess, ...(parentId ? { parentId } : {}) }),
  updateProject: (
    id: string,
    body: { name?: string; access?: ProjectAccess; teamAccess?: TeamAccess | null; description?: string; pinnedBoardIds?: string[]; parentId?: string | null },
  ) => request<{ project: ProjectSummary }>('PATCH', `/api/projects/${encodeURIComponent(id)}`, body),
  /** #129: `boards` says what happens to the boards still in it (parent project / trash); without it only an empty project goes. */
  deleteProject: (id: string, boards?: 'parent' | 'trash') =>
    request<{ ok: true }>('DELETE', `/api/projects/${encodeURIComponent(id)}${boards ? `?boards=${boards}` : ''}`),
  // blueprints (#161): a project's boards and docs saved for reuse
  listBlueprints: () => request<{ blueprints: BlueprintSummary[] }>('GET', '/api/blueprints'),
  saveBlueprint: (projectId: string, body: { name: string; description?: string; steps?: string[]; workspaceId?: string | null }) =>
    request<{ blueprint: BlueprintSummary }>('POST', `/api/projects/${encodeURIComponent(projectId)}/blueprints`, body),
  updateBlueprint: (id: string, body: { name?: string; description?: string; steps?: string[]; workspaceId?: string | null }) =>
    request<{ blueprint: BlueprintSummary }>('PATCH', `/api/blueprints/${encodeURIComponent(id)}`, body),
  deleteBlueprint: (id: string) => request<{ ok: true }>('DELETE', `/api/blueprints/${encodeURIComponent(id)}`),
  useBlueprint: (id: string, body: { workspaceId: string; name?: string; parentId?: string | null }) =>
    request<{ project: ProjectSummary; boards: Array<{ id: string; kind: 'board' | 'doc'; title: string }> }>('POST', `/api/blueprints/${encodeURIComponent(id)}/use`, body),
  /** #129: pin a project to the top of your own sidebar, or unpin it. */
  setProjectPinned: (id: string, pinned: boolean) => request<{ ok: true }>(pinned ? 'PUT' : 'DELETE', `/api/projects/${encodeURIComponent(id)}/pin`),
  /** #129: a project page's recent activity (only boards you can open). */
  projectActivity: (workspaceId: string, projectId: string) =>
    request<ActivityResponse>('GET', `/api/workspaces/${encodeURIComponent(workspaceId)}/activity?project=${encodeURIComponent(projectId)}`),
  listProjectMembers: (id: string) =>
    request<{ members: Array<{ userId: string; name: string; color: string; avatarUrl: string | null }> }>(
      'GET',
      `/api/projects/${encodeURIComponent(id)}/members`,
    ),
  addProjectMember: (id: string, userId: string) =>
    request<{ ok: true }>('PUT', `/api/projects/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`),
  removeProjectMember: (id: string, userId: string) =>
    request<{ ok: true }>('DELETE', `/api/projects/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`),
  /** #63: groups a project is shared with, and sharing it with one (or stopping). */
  listProjectGroups: (id: string) => request<{ groups: WorkspaceGroup[] }>('GET', `/api/projects/${encodeURIComponent(id)}/groups`),
  setProjectGroup: (id: string, groupId: string, shared: boolean) =>
    request<{ groups: WorkspaceGroup[] }>(shared ? 'PUT' : 'DELETE', `/api/projects/${encodeURIComponent(id)}/groups/${encodeURIComponent(groupId)}`),

  // user groups (#63)
  listGroups: (workspaceId: string) =>
    request<{ groups: WorkspaceGroup[]; directory: DirectoryGroup[] }>('GET', `/api/workspaces/${encodeURIComponent(workspaceId)}/groups`),
  createGroup: (workspaceId: string, name: string) => request<{ group: WorkspaceGroup }>('POST', `/api/workspaces/${encodeURIComponent(workspaceId)}/groups`, { name }),
  renameGroup: (id: string, name: string) => request<{ group: WorkspaceGroup }>('PATCH', `/api/groups/${encodeURIComponent(id)}`, { name }),
  deleteGroup: (id: string) => request<{ ok: true }>('DELETE', `/api/groups/${encodeURIComponent(id)}`),
  listGroupMembers: (id: string) => request<{ members: WorkspaceMember[] }>('GET', `/api/groups/${encodeURIComponent(id)}/members`),
  setGroupMember: (id: string, userId: string, member: boolean) =>
    request<{ group: WorkspaceGroup }>(member ? 'PUT' : 'DELETE', `/api/groups/${encodeURIComponent(id)}/members/${encodeURIComponent(userId)}`),
  listBoardGroups: (boardId: string) => request<{ groups: BoardGroupGrant[] }>('GET', `/api/boards/${encodeURIComponent(boardId)}/groups`),
  shareBoardWithGroup: (boardId: string, groupId: string, role: BoardGroupGrant['role']) =>
    request<{ groups: BoardGroupGrant[] }>('PUT', `/api/boards/${encodeURIComponent(boardId)}/groups/${encodeURIComponent(groupId)}`, { role }),
  unshareBoardGroup: (boardId: string, groupId: string) =>
    request<{ groups: BoardGroupGrant[] }>('DELETE', `/api/boards/${encodeURIComponent(boardId)}/groups/${encodeURIComponent(groupId)}`),

  // version history (editors and owners)
  listVersions: (boardId: string) => request<{ versions: BoardVersion[] }>('GET', `/api/boards/${boardId}/versions`),
  async versionState(boardId: string, versionId: number): Promise<Uint8Array> {
    const res = await fetch(`/api/boards/${boardId}/versions/${versionId}/state`, { credentials: 'same-origin' });
    if (!res.ok) {
      let message = res.statusText;
      try {
        message = (await res.json()).error ?? message;
      } catch {
        // non-JSON error body
      }
      throw new ApiError(res.status, message);
    }
    return new Uint8Array(await res.arrayBuffer());
  },
  nameVersion: (boardId: string, name: string) =>
    request<{ version: BoardVersion }>('POST', `/api/boards/${boardId}/versions`, { name }),
  renameVersion: (boardId: string, versionId: number, name: string) =>
    request<{ version: BoardVersion }>('PATCH', `/api/boards/${boardId}/versions/${versionId}`, { name }),
  restoreVersion: (boardId: string, versionId: number) =>
    request<{ before: BoardVersion }>('POST', `/api/boards/${boardId}/versions/${versionId}/restore`),

  // a board's guests as its owner and co-owners manage them (#97)
  boardGuests: (boardId: string) => request<BoardGuestsResponse>('GET', `/api/boards/${encodeURIComponent(boardId)}/guests`),
  undoGuestEdits: (boardId: string, guestId: string) =>
    request<{ removed: number }>('POST', `/api/boards/${encodeURIComponent(boardId)}/guests/${encodeURIComponent(guestId)}/undo`),
  removeBoardGuest: (boardId: string, guestId: string) =>
    request<{ ok: true }>('DELETE', `/api/boards/${encodeURIComponent(boardId)}/guests/${encodeURIComponent(guestId)}`),

  // reports and moderation (KAI-142)
  report: (body: ReportRequest) => request<{ ok: true }>('POST', '/api/reports', body),
  // community listings of the Apps & agents page (#87)
  communityListings: () => request<{ listings: CommunityListing[] }>('GET', '/api/marketplace/listings'),
  myListings: () => request<{ listings: OwnListing[] }>('GET', '/api/marketplace/listings/mine'),
  communityListing: (id: string) => request<{ listing: CommunityListing | OwnListing }>('GET', `/api/marketplace/listings/${encodeURIComponent(id)}`),
  submitListing: (body: ListingSubmission) => request<{ listing: OwnListing }>('POST', '/api/marketplace/listings', body),
  withdrawListing: (id: string) => request<{ ok: true }>('DELETE', `/api/marketplace/listings/${encodeURIComponent(id)}`),
  reportListing: (body: ListingReportRequest) => request<{ ok: true }>('POST', '/api/reports', body),
  moderationListings: (status: ListingStatus) => request<{ listings: ListingForReview[] }>('GET', `/api/moderation/listings?status=${status}`),
  appeal: (token: string) => request<{ appeal: AppealInfo }>('GET', `/api/appeals/${encodeURIComponent(token)}`),
  submitAppeal: (token: string, message: string) => request<{ ok: true }>('POST', '/api/appeals', { token, message }),
  moderationAccess: () => request<{ operator: boolean }>('GET', '/api/moderation/access'),
  moderationQueue: (status: 'open' | 'closed') => request<{ items: ModerationItem[] }>('GET', `/api/moderation/queue?status=${status}`),
  moderationBoard: (id: string) =>
    request<{ board: ModeratedBoard; items: ModerationItem[]; actions: ModerationActionRecord[] }>(
      'GET',
      `/api/moderation/boards/${encodeURIComponent(id)}`,
    ),
  async moderationPreview(id: string): Promise<Uint8Array> {
    const res = await fetch(`/api/moderation/boards/${encodeURIComponent(id)}/preview`, { credentials: 'same-origin' });
    if (!res.ok) throw await failure(res);
    return new Uint8Array(await res.arrayBuffer());
  },
  moderationUpload: (name: string) => request<{ upload: ModeratedUpload }>('GET', `/api/moderation/uploads/${encodeURIComponent(name)}`),
  /** Where an operator downloads a reported file to review it (attachments and removed files too; audited). */
  moderationUploadFileUrl: (name: string) => `/api/moderation/uploads/${encodeURIComponent(name)}/file`,
  moderationUser: (email: string) => request<{ user: ModeratedUser }>('GET', `/api/moderation/users?email=${encodeURIComponent(email)}`),
  moderate: (body: ModerationActionRequest) => request<{ action: ModerationActionRecord }>('POST', '/api/moderation/actions', body),
  /** Boards whose link grants access right now, newest update first (operators only; each page audited). */
  moderationPublicLinks: (before: string | null) =>
    request<PublicLinksResponse>('GET', `/api/moderation/public-links${before ? `?before=${encodeURIComponent(before)}` : ''}`),
  resolveModerationItem: (id: string, outcome: 'actioned' | 'dismissed', note: string) =>
    request<{ item: ModerationItem }>('POST', `/api/moderation/items/${encodeURIComponent(id)}/resolve`, { outcome, note }),

  // Report a problem: the person's own reports; operators read and triage them (404 for anyone else)
  createProblem: (body: CreateProblemRequest) => request<{ problem: OwnProblemReport }>('POST', '/api/problems', body),
  async attachProblemScreenshot(id: string, image: Blob): Promise<OwnProblemReport> {
    const res = await fetch(`/api/problems/${encodeURIComponent(id)}/screenshot`, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': image.type || 'image/jpeg' },
      body: image,
    });
    if (!res.ok) throw await failure(res);
    return ((await res.json()) as { problem: OwnProblemReport }).problem;
  },
  myProblems: () => request<{ problems: OwnProblemReport[] }>('GET', '/api/problems'),
  operatorProblems: (q: { status?: ProblemStatus | null; before?: string | null }) => {
    const p = new URLSearchParams();
    if (q.status) p.set('status', q.status);
    if (q.before) p.set('before', q.before);
    const qs = p.toString();
    return request<ProblemListResponse>('GET', `/api/operator/problems${qs ? `?${qs}` : ''}`);
  },
  updateProblem: (id: string, body: UpdateProblemRequest) => request<{ problem: ProblemReportDetail }>('PATCH', `/api/operator/problems/${encodeURIComponent(id)}`, body),
  /** The report's screenshot, for operators (an <img> src: same origin, the session cookie). */
  problemScreenshotUrl: (id: string) => `/api/operator/problems/${encodeURIComponent(id)}/screenshot`,
  // The ideas page: anyone reads; signed-in people with a confirmed address post and vote; operators triage (404 for anyone else)
  ideas: (q: { sort: IdeaSort; status: IdeaStatus | 'all'; q?: string }) => {
    const p = new URLSearchParams({ sort: q.sort, status: q.status });
    if (q.q) p.set('q', q.q);
    return request<IdeaListResponse>('GET', `/api/ideas?${p}`);
  },
  postIdea: (body: CreateIdeaRequest) => request<{ idea: Idea }>('POST', '/api/ideas', body),
  voteIdea: (id: string, on: boolean) => request<{ idea: Idea }>(on ? 'PUT' : 'DELETE', `/api/ideas/${encodeURIComponent(id)}/vote`),
  operatorIdeas: (status: IdeaStatus | 'all' | 'hidden') => request<{ ideas: IdeaForOperator[] }>('GET', `/api/operator/ideas?status=${status}`),
  updateIdea: (id: string, body: UpdateIdeaRequest) => request<{ idea: IdeaForOperator }>('PATCH', `/api/operator/ideas/${encodeURIComponent(id)}`, body),

  // object addresses (KAI-149): permission-checked summaries, and what links here
  resolveObjects: (uris: string[]) => request<ResolveObjectsResponse>('POST', '/api/objects/resolve', { uris }),
  backlinks: (uri: string) => request<BacklinksResponse>('GET', `/api/objects/backlinks?uri=${encodeURIComponent(uri)}`),

  // audit streaming to a SIEM (#17): owners/admins; 404 when the server has none
  // Workspace encryption key (#159; security admins, destroying: owners).
  workspaceKey: (id: string) => request<WorkspaceKeyStatus>('GET', `/api/workspaces/${encodeURIComponent(id)}/admin/key`),
  createWorkspaceKey: (id: string, body: { kmsKeyId?: string }) => request<WorkspaceKeyStatus>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/key`, body),
  rotateWorkspaceKey: (id: string, body: { kmsKeyId?: string | null }) => request<WorkspaceKeyStatus>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/key/rotate`, body),
  suspendWorkspaceKey: (id: string) => request<WorkspaceKeyStatus>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/key/suspend`),
  resumeWorkspaceKey: (id: string) => request<WorkspaceKeyStatus>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/key/resume`),
  destroyWorkspaceKey: (id: string, confirm: string) => request<WorkspaceKeyStatus>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/key/destroy`, { confirm }),
  siemSinks: (id: string) => request<{ sinks: SiemSinkInfo[] }>('GET', `/api/workspaces/${encodeURIComponent(id)}/admin/siem`),
  createSiemSink: (id: string, body: SiemSinkInput) =>
    request<{ sink: SiemSinkInfo; signingSecret?: string }>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/siem`, body),
  updateSiemSink: (id: string, sinkId: string, patch: Partial<SiemSinkInput> & { rotateSigningSecret?: boolean }) =>
    request<{ sink: SiemSinkInfo; signingSecret?: string }>('PATCH', `/api/workspaces/${encodeURIComponent(id)}/admin/siem/${encodeURIComponent(sinkId)}`, patch),
  testSiemSink: (id: string, sinkId: string) => request<{ sink: SiemSinkInfo }>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/siem/${encodeURIComponent(sinkId)}/test`),
  deleteSiemSink: (id: string, sinkId: string) => request<{ ok: true }>('DELETE', `/api/workspaces/${encodeURIComponent(id)}/admin/siem/${encodeURIComponent(sinkId)}`),
  // webhooks (KAI-105): a team workspace's endpoints (owners/admins; 404 when the server has none)
  webhooks: (id: string) => request<WebhooksAdminResponse>('GET', `/api/workspaces/${encodeURIComponent(id)}/admin/webhooks`),
  createWebhook: (id: string, body: WebhookCreateRequest) => request<WebhookSecretResponse>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/webhooks`, body),
  updateWebhook: (id: string, hookId: string, patch: WebhookUpdateRequest) =>
    request<{ endpoint: WebhookEndpointInfo }>('PATCH', `/api/workspaces/${encodeURIComponent(id)}/admin/webhooks/${encodeURIComponent(hookId)}`, patch),
  rotateWebhookSecret: (id: string, hookId: string) =>
    request<WebhookSecretResponse>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/webhooks/${encodeURIComponent(hookId)}/rotate`),
  deleteWebhook: (id: string, hookId: string) => request<{ ok: true }>('DELETE', `/api/workspaces/${encodeURIComponent(id)}/admin/webhooks/${encodeURIComponent(hookId)}`),
  testWebhook: (id: string, hookId: string) =>
    request<{ delivery: WebhookDeliveryInfo }>('POST', `/api/workspaces/${encodeURIComponent(id)}/admin/webhooks/${encodeURIComponent(hookId)}/test`),
  webhookDeliveries: (id: string, hookId: string) =>
    request<WebhookDeliveriesResponse>('GET', `/api/workspaces/${encodeURIComponent(id)}/admin/webhooks/${encodeURIComponent(hookId)}/deliveries`),
  redeliverWebhook: (id: string, hookId: string, deliveryId: string) =>
    request<{ delivery: WebhookDeliveryInfo }>(
      'POST',
      `/api/workspaces/${encodeURIComponent(id)}/admin/webhooks/${encodeURIComponent(hookId)}/deliveries/${encodeURIComponent(deliveryId)}/redeliver`,
    ),

  // search inside boards (KAI-151): matches in boards you can open now
  search: (q: string, scope: { workspace?: string; board?: string; cursor?: string | null } = {}) =>
    request<SearchResponse>(
      'GET',
      `/api/search?q=${encodeURIComponent(q)}` +
        (scope.workspace ? `&workspace=${encodeURIComponent(scope.workspace)}` : '') +
        (scope.board ? `&board=${encodeURIComponent(scope.board)}` : '') +
        (scope.cursor ? `&cursor=${encodeURIComponent(scope.cursor)}` : ''),
    ),

  // link previews
  unfurl:(url: string) => request<UnfurlResponse>('GET', `/api/unfurl?url=${encodeURIComponent(url)}`),

  // images placed by URL (fetched by the server: works for hosts without CORS)
  importImage: (url: string) => request<{ url: string }>('POST', '/api/unfurl/image', { url } satisfies ImportImageRequest),
  async fetchImage(url: string): Promise<Blob> {
    const res = await fetch(`/api/unfurl/image?url=${encodeURIComponent(url)}`, { credentials: 'same-origin' });
    if (!res.ok) throw new ApiError(res.status, 'Image could not be fetched');
    return res.blob();
  },

  // uploads (images, PDF documents, video and audio; the server checks type, size and quota).
  // `boardId`: the board it goes on — the file is then its workspace's (#159: sealed with the
  // workspace's encryption key when it has one).
  uploadImage: (file: Blob, boardId?: string) => upload(`/api/uploads${boardId ? `?board=${encodeURIComponent(boardId)}` : ''}`, file, file.type || 'application/octet-stream'),
  // any other file: an opaque attachment, only ever downloaded from its board
  uploadAttachment: (file: Blob, boardId?: string) =>
    upload(`/api/uploads?as=attachment${boardId ? `&board=${encodeURIComponent(boardId)}` : ''}`, file, 'application/octet-stream'),

  // team sticker sets (#138): the board's workspace's own stickers
  stickers: (boardId: string) => request<StickersResponse>('GET', `/api/boards/${encodeURIComponent(boardId)}/stickers`),
  createStickerSet: (boardId: string, name: string) => request<{ set: StickerSet }>('POST', `/api/boards/${encodeURIComponent(boardId)}/sticker-sets`, { name }),
  async addSticker(setId: string, file: Blob, name: string): Promise<Sticker> {
    const path = `/api/sticker-sets/${encodeURIComponent(setId)}/stickers?name=${encodeURIComponent(name)}`;
    const res = await fetch(path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new ApiError(res.status, body?.error || 'Upload failed');
    }
    return ((await res.json()) as { sticker: Sticker }).sticker;
  },
  // the community template gallery (#162): public templates people submitted, reviewed by operators
  galleryTemplate: (id: string) => request<{ template: GalleryTemplate }>('GET', `/api/gallery/${encodeURIComponent(id)}`),
  myGalleryTemplates: () => request<{ templates: OwnGalleryTemplate[] }>('GET', '/api/gallery/mine'),
  submitGalleryTemplate: (body: GallerySubmitRequest) => request<{ template: OwnGalleryTemplate }>('POST', '/api/gallery', body),
  withdrawGalleryTemplate: (id: string) => request<{ ok: true }>('DELETE', `/api/gallery/${encodeURIComponent(id)}`),
  installGalleryTemplate: (id: string, workspaceId: string) => request<{ boardId: string }>('POST', `/api/gallery/${encodeURIComponent(id)}/install`, { workspaceId }),
  reportGalleryTemplate: (id: string, reason: ReportReason, note: string) => request<{ ok: true }>('POST', '/api/reports', { target: { kind: 'gallery', id }, reason, note }),
  moderationGallery: (status: GalleryStatus) => request<{ templates: GalleryForReview[] }>('GET', `/api/moderation/gallery?status=${status}`),
  // shape packs (#4): the board's workspace's own icon sets, and the person's own library
  shapePacks: (boardId: string) => request<ShapePacksResponse>('GET', `/api/boards/${encodeURIComponent(boardId)}/shape-packs`),
  createShapePack: (boardId: string, name: string, upload: string, personal = false) =>
    request<ShapePackCreated>('POST', `/api/boards/${encodeURIComponent(boardId)}/shape-packs`, { name, upload, ...(personal ? { personal: true } : {}) }),
  renameShapePack: (packId: string, name: string) => request<{ pack: ShapePack }>('PATCH', `/api/shape-packs/${encodeURIComponent(packId)}`, { name }),
  removeShapePack: (packId: string) => request<{ ok: true }>('DELETE', `/api/shape-packs/${encodeURIComponent(packId)}`),
  removeStickerSet: (setId: string) => request<{ ok: true }>('DELETE', `/api/sticker-sets/${encodeURIComponent(setId)}`),
  removeSticker: (setId: string, stickerId: string) =>
    request<{ ok: true }>('DELETE', `/api/sticker-sets/${encodeURIComponent(setId)}/stickers/${encodeURIComponent(stickerId)}`),
  // GIF search through the server (#139)
  searchGifs: (boardId: string, q: string, pos: string | null) =>
    request<GifSearchResponse>('GET', `/api/boards/${encodeURIComponent(boardId)}/gifs?q=${encodeURIComponent(q)}${pos ? `&pos=${encodeURIComponent(pos)}` : ''}`),
  placeGif: (boardId: string, media: string) => request<GifPlaceResponse>('POST', `/api/boards/${encodeURIComponent(boardId)}/gifs/place`, { media }),
  // Push notifications in the phone and tablet apps (#177)
  mobilePushStatus: () => request<MobilePushStatus>('GET', '/api/mobile/push'),
  registerPushDevice: (device: MobilePushDevice) => request<{ ok: true }>('PUT', '/api/mobile/push/devices', device),
  unregisterPushDevice: (token: string) => request<{ ok: true }>('DELETE', '/api/mobile/push/devices', { token }),
  // Place from Figma (#171)
  figmaStatus: () => request<FigmaStatus>('GET', '/api/integrations/figma/me'),
  figmaConnectUrl: (returnPath: string) => `/api/integrations/figma/oauth/start?return=${encodeURIComponent(returnPath)}`,
  figmaDisconnect: () => request<{ ok: true }>('DELETE', '/api/integrations/figma/me'),
  figmaFiles: () => request<FigmaFilesResponse>('GET', '/api/integrations/figma/files'),
  figmaFrames: (fileKey: string) => request<FigmaFramesResponse>('GET', `/api/integrations/figma/files/${encodeURIComponent(fileKey)}/frames`),
  placeFigmaFrame: (boardId: string, fileKey: string, nodeId: string) =>
    request<FigmaPlaceResponse>('POST', `/api/boards/${encodeURIComponent(boardId)}/figma/place`, { fileKey, nodeId }),
  // Import from Miro with the person's own token (#62): the server reads the board and keeps neither.
  importFromMiro: (boardId: string, board: string, token: string, signal?: AbortSignal) =>
    request<MiroImportResponse>('POST', `/api/boards/${encodeURIComponent(boardId)}/import/miro`, { board, token } satisfies MiroImportRequest, signal),
  /** The board as a `.freero` backup (downloads policy, audited; KAI-137), with the name the server gave it. */
  async downloadBackup(boardId: string): Promise<{ blob: Blob; name: string }> {
    const res = await fetch(`/api/boards/${encodeURIComponent(boardId)}/backup`, { credentials: 'same-origin' });
    if (!res.ok) throw await failure(res);
    const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? 'board.freero';
    return { blob: await res.blob(), name };
  },
  /** A new board from a `.freero` file, in `workspaceId` (and `projectId`); the server checks the file, the place and the quota. */
  async restoreBackup(file: Blob, place: { workspaceId: string; projectId: string | null }): Promise<RestoreBackupResponse> {
    const q = new URLSearchParams({ workspace: place.workspaceId });
    if (place.projectId) q.set('project', place.projectId);
    const res = await fetch(`/api/boards/restore-backup?${q}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': BACKUP_MEDIA_TYPE },
      body: file,
    });
    if (!res.ok) throw await failure(res);
    return res.json();
  },
  // ---- walkthroughs (KAI-133) ----
  listWalkthroughs: (boardId: string) => request<{ walkthroughs: WalkthroughSummary[] }>('GET', `${walkthroughsPath(boardId)}`),
  getWalkthrough: (boardId: string, id: string) => request<{ walkthrough: Walkthrough }>('GET', walkthroughsPath(boardId, id)),
  createWalkthrough: (boardId: string, body: CreateWalkthroughRequest) => request<{ walkthrough: Walkthrough }>('POST', walkthroughsPath(boardId), body),
  addWalkthroughVoice: (boardId: string, body: AddWalkthroughVoiceRequest) => request<{ ok: true }>('POST', `${walkthroughsPath(boardId)}/voices`, body),
  renameWalkthrough: (boardId: string, id: string, title: string) => request<{ walkthrough: Walkthrough }>('PATCH', walkthroughsPath(boardId, id), { title }),
  async deleteWalkthrough(boardId: string, id: string): Promise<void> {
    const res = await fetch(walkthroughsPath(boardId, id), { method: 'DELETE', credentials: 'same-origin' });
    if (!res.ok) throw await failure(res);
  },
  viewedWalkthrough: (boardId: string, id: string) => request<{ views: number }>('POST', `${walkthroughsPath(boardId, id)}/views`),
  walkthroughComments: (boardId: string, id: string) => request<{ comments: WalkthroughComment[] }>('GET', `${walkthroughsPath(boardId, id)}/comments`),
  commentOnWalkthrough: (boardId: string, id: string, body: { atMs: number; text: string }) =>
    request<{ comment: WalkthroughComment }>('POST', `${walkthroughsPath(boardId, id)}/comments`, body),
  async deleteWalkthroughComment(boardId: string, id: string, commentId: string): Promise<void> {
    const res = await fetch(`${walkthroughsPath(boardId, id)}/comments/${encodeURIComponent(commentId)}`, { method: 'DELETE', credentials: 'same-origin' });
    if (!res.ok) throw await failure(res);
  },
  setWalkthroughCaptions: (boardId: string, id: string, cues: WalkthroughCue[]) =>
    request<{ walkthrough: Walkthrough }>('PUT', `${walkthroughsPath(boardId, id)}/transcript`, { cues }),
  transcribeWalkthrough: (boardId: string, id: string) => request<{ walkthrough: Walkthrough }>('POST', `${walkthroughsPath(boardId, id)}/transcript`),
  walkthroughCaptionsStatus: (boardId: string) =>
    request<{ available: boolean; reason?: string }>('GET', `/api/boards/${encodeURIComponent(boardId)}/walkthroughs-captions`),
  setWalkthroughChapters: (boardId: string, id: string, body: WalkthroughChaptersInput) =>
    request<{ walkthrough: Walkthrough }>('PUT', `${walkthroughsPath(boardId, id)}/chapters`, body),
  draftWalkthroughChapters: (boardId: string, id: string) => request<WalkthroughChaptersInput>('POST', `${walkthroughsPath(boardId, id)}/chapters/draft`),
  walkthroughReactions: (boardId: string, id: string) => request<{ reactions: WalkthroughReaction[] }>('GET', `${walkthroughsPath(boardId, id)}/reactions`),
  reactToWalkthrough: (boardId: string, id: string, body: { atMs: number; emoji: string }) =>
    request<{ reaction: WalkthroughReaction }>('POST', `${walkthroughsPath(boardId, id)}/reactions`, body),
  async deleteWalkthroughReaction(boardId: string, id: string, reactionId: string): Promise<void> {
    const res = await fetch(`${walkthroughsPath(boardId, id)}/reactions/${encodeURIComponent(reactionId)}`, { method: 'DELETE', credentials: 'same-origin' });
    if (!res.ok) throw await failure(res);
  },
  async downloadWalkthrough(boardId: string, id: string): Promise<Blob> {
    const res = await fetch(`${walkthroughsPath(boardId, id)}/download`, { credentials: 'same-origin' });
    if (!res.ok) throw await failure(res);
    return res.blob();
  },

  // ---- decision snapshots (KAI-161) ----
  listDecisions: (boardId: string) => request<{ decisions: Decision[] }>('GET', `/api/boards/${encodeURIComponent(boardId)}/decisions`),
  createDecision: (boardId: string, body: CreateDecisionRequest) => request<{ decision: Decision }>('POST', `/api/boards/${encodeURIComponent(boardId)}/decisions`, body),
  getDecision: (id: string) => request<DecisionResponse>('GET', `/api/decisions/${encodeURIComponent(id)}`),
  async decisionState(id: string): Promise<Uint8Array> {
    const res = await fetch(`/api/decisions/${encodeURIComponent(id)}/state`, { credentials: 'same-origin' });
    if (!res.ok) throw await failure(res);
    return new Uint8Array(await res.arrayBuffer());
  },
  decisionChanges: (id: string) => request<DecisionChanges>('GET', `/api/decisions/${encodeURIComponent(id)}/changes`),
  async deleteDecision(id: string): Promise<void> {
    const res = await fetch(`/api/decisions/${encodeURIComponent(id)}`, { method: 'DELETE', credentials: 'same-origin' });
    if (!res.ok) throw await failure(res);
  },

  /** The file of a file card / video / audio item on a board (downloads policy, audited). */
  async downloadBoardFile(boardId: string, elementId: string): Promise<Blob> {
    const res = await fetch(`/api/boards/${encodeURIComponent(boardId)}/files/${encodeURIComponent(elementId)}`, { credentials: 'same-origin' });
    if (!res.ok) throw await failure(res);
    return res.blob();
  },

  /** #143: where a comment's image attachment is shown inline from (same origin; the server checks who may read it). */
  commentFileUrl: (boardId: string, ref: { threadId: string; messageId: string; index: number }, inline = false) =>
    `/api/boards/${encodeURIComponent(boardId)}/comment-files/${encodeURIComponent(ref.threadId)}/${encodeURIComponent(ref.messageId)}/${ref.index}${inline ? '?inline=1' : ''}`,
  /** #143: a comment's file as a download (downloads policy, audited). */
  async downloadCommentFile(boardId: string, ref: { threadId: string; messageId: string; index: number }): Promise<Blob> {
    const res = await fetch(api.commentFileUrl(boardId, ref), { credentials: 'same-origin' });
    if (!res.ok) throw await failure(res);
    return res.blob();
  },

  // ---- public API credentials (KAI-104): tokens, authorised apps, registered apps, consent ----
  listApiTokens: () => request<{ tokens: PersonalToken[] }>('GET', '/api/auth/tokens'),
  createApiToken: (body: CreateTokenRequest) => request<{ token: PersonalToken; secret: string }>('POST', '/api/auth/tokens', body),
  pauseApiToken: (id: string, paused: boolean) => request<{ token: PersonalToken }>('PATCH', `/api/auth/tokens/${encodeURIComponent(id)}`, { paused }),
  revokeApiToken: (id: string) => request<{ ok: true }>('DELETE', `/api/auth/tokens/${encodeURIComponent(id)}`),
  listAuthorizedApps: () => request<{ apps: AuthorizedApp[] }>('GET', '/api/auth/apps'),
  revokeAuthorizedApp: (clientId: string) => request<{ ok: true }>('DELETE', `/api/auth/apps/${encodeURIComponent(clientId)}`),
  revokeAllApiAccess: () => request<{ tokens: number; apps: number }>('POST', '/api/auth/api-access/revoke-all'),
  /** This instance's MCP and REST addresses for the Connect page (#80). */
  mcpConnectInfo: () => request<McpConnectInfo>('GET', '/api/mcp/connect'),
  listOAuthClients: () => request<{ clients: OAuthClientInfo[] }>('GET', '/api/oauth/clients'),
  registerOAuthClient: (body: RegisterClientRequest) => request<{ client: OAuthClientInfo; clientSecret?: string }>('POST', '/api/oauth/clients', body),
  deleteOAuthClient: (id: string) => request<{ ok: true }>('DELETE', `/api/oauth/clients/${encodeURIComponent(id)}`),
  /** The authorization request as the app sent it (the consent page's query string). */
  oauthConsent: (query: string) => request<{ consent: OAuthConsentInfo } | { redirect: string }>('GET', `/api/oauth/authorize?${query}`),
  oauthDecide: (params: Record<string, string>, decision: 'allow' | 'deny', grant: ApiScope[] = []) =>
    request<{ redirect: string }>('POST', '/api/oauth/authorize', { ...params, decision, grant }),
  workspaceApi: (id: string) => request<WorkspaceApiInfo>('GET', `/api/workspaces/${encodeURIComponent(id)}/admin/api`),
  setWorkspaceApi: (id: string, enabled: boolean) => request<WorkspaceApiInfo>('PATCH', `/api/workspaces/${encodeURIComponent(id)}/admin/api`, { enabled }),
  /** #156: exempt a token or app from the workspace's IP allowlist. */
  setWorkspaceCredentialIpExempt: (id: string, credentialId: string, exempt: boolean) =>
    request<WorkspaceApiInfo>(
      exempt ? 'POST' : 'DELETE',
      `/api/workspaces/${encodeURIComponent(id)}/admin/api/credentials/${encodeURIComponent(credentialId)}/ip-exempt`,
    ),
  setWorkspaceCredentialBlocked: (id: string, credentialId: string, blocked: boolean) =>
    request<WorkspaceApiInfo>(
      blocked ? 'POST' : 'DELETE',
      `/api/workspaces/${encodeURIComponent(id)}/admin/api/credentials/${encodeURIComponent(credentialId)}/block`,
    ),
};

async function upload(path: string, file: Blob, type: string): Promise<{ url: string }> {
  const res = await fetch(path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': type }, body: file });
  if (!res.ok) {
    // The server's message says why (too large, quota reached, wrong type).
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new ApiError(res.status, body?.error || 'Upload failed');
  }
  return res.json();
}

/**
 * Where to send the browser to sign in with a provider (a full navigation, not a fetch): `login`,
 * `link` (connect it to the signed-in account) or `reauth` (confirm it's you, passwordless accounts).
 */
export function providerUrl(provider: string, intent: 'login' | 'link' | 'reauth', next?: string): string {
  const q = new URLSearchParams({ intent });
  if (next) q.set('next', next);
  return `/api/auth/oidc/${encodeURIComponent(provider)}/start?${q}`;
}

/** Base URL for WebSocket connections (same origin; Vite proxies /ws in dev). */
export function wsBase(): string {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}`;
}
