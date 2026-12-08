// Builds the ZIP of a data export from what each owning module exports (this module reads no
// other module's tables). Layout — personal:
//   README.txt, account.json, api.json, listings.json, memberships.json, activity.json, comments.json, notifications.json, slack.json, figma.json,
//   problems/index.json + problems/<id>.<ext> (screenshots),
//   templates/<name>-<id>.json, shape-packs/<name>-<id>.json (your own library, #4),
//   uploads/index.json + uploads/<file>,
//   boards/<title>-<id>/board.json (record + content + the layers you may read), board.yjs, files/<file>
//   (a doc, KAI-162: the same folder, plus doc.md — its document as Markdown)
// workspace: README.txt, workspace.json, templates/…, shape-packs/<name>-<id>.json,
//   stickers/index.json + stickers/<file> (#4, #138), boards/… (the same board layout).
import { strToU8, zipSync, type Zippable } from 'fflate';
import { aiAssistantExportOf, aiUsageExportOf, aiWorkflowsExportOf, aiWorkspaceExportOf } from '../ai/index';
import { apiDataOf } from '../apiauth/index';
import { exportAccountData, getUser } from '../auth/index';
import { decisionsExportOf } from '../decisions/index';
import { engageExportOf } from '../engage/index';
import { boardActivityOf, boardIdsInWorkspace, boardIdsOpenedBy, boardIdsOwnedByUser, boardRecords, getBoardAccess, type BoardRecord } from '../boards/index';
import { galleryExportOf } from '../gallery/index';
import { listingsExportOf } from '../marketplace/index';
import { membershipsOf } from '../members/index';
import { notificationsExportOf } from '../notifications/index';
import { slackExportOf } from '../slack/index';
import { figmaExportOf } from '../figma/index';
import { personalViewsExportOf } from '../personalviews/index';
import { problemsExportOf } from '../problems/index';
import { ideasExportOf } from '../ideas/index';
import { commentsWrittenBy, exportBoardContent } from '../realtime/index';
import { scimExportOf, scimRecordsOf } from '../scim/index';
import { shapePacksExportOf } from '../shapepacks/index';
import { ssoExportOf, ssoRolesOf } from '../sso/index';
import { stickerSetsExportOf } from '../stickers/index';
import { templatesExportOf } from '../templates/index';
import { trackersExportOf, trackersWorkspaceExportOf } from '../trackers/index';
import { readUpload, uploadNamesIn, uploadsOwnedBy } from '../uploads/index';
import { walkthroughsExportOf } from '../walkthroughs/index';
import { webhooksWorkspaceExportOf } from '../webhooks/index';
import { exportMembershipsOf, exportWorkspaceDirectory, teamWorkspaceIdsFor } from '../workspaces/index';
import { exportsRequestedBy } from './repo';

/** Files (images, PDFs) embedded in one archive at most; the rest are listed, not included. */
export const MAX_EMBEDDED_BYTES = 200 * 1024 * 1024;

const json = (v: unknown) => strToU8(JSON.stringify(v, null, 2));
const slug = (s: string) => s.normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 40).toLowerCase() || 'untitled';

class Archive {
  files: Zippable = {};
  embedded = 0;
  skipped: Array<{ path: string; reason: string }> = [];
  add(path: string, data: Uint8Array, compress = true) {
    this.files[path] = compress ? data : [data, { level: 0 }];
  }
  addJson(path: string, v: unknown) {
    this.add(path, json(v));
  }
  /** An upload's bytes, within the size budget. */
  addUpload(path: string, name: string): Promise<boolean> {
    return this.addFile(path, () => readUpload(name));
  }
  /** A file's bytes (null: no longer stored), within the size budget. */
  async addFile(path: string, read: () => Promise<Uint8Array | null>): Promise<boolean> {
    const bytes = await read();
    if (!bytes) {
      this.skipped.push({ path, reason: 'the file is no longer stored' });
      return false;
    }
    if (this.embedded + bytes.length > MAX_EMBEDDED_BYTES) {
      this.skipped.push({ path, reason: `over the ${MAX_EMBEDDED_BYTES / 1024 / 1024} MB of files one export carries` });
      return false;
    }
    this.embedded += bytes.length;
    this.add(path, bytes, false);
    return true;
  }
  zip(): Uint8Array {
    if (this.skipped.length) this.addJson('files-not-included.json', this.skipped);
    return zipSync(this.files, { level: 6 });
  }
}

/** One board: its record, content (+ layers the exporter may read) as JSON, its Yjs state and its images. */
async function addBoard(a: Archive, b: BoardRecord, appOrigin: string, layers: { editorsLayer: boolean; privateLayerOf: string | null }) {
  const dir = `boards/${slug(b.title)}-${b.id}`;
  const content = await exportBoardContent(b.id, layers);
  a.addJson(`${dir}/board.json`, {
    board: { ...b, url: `${appOrigin}/${b.kind === 'doc' ? 'doc' : 'board'}/${b.id}` },
    content: content.json,
    layers: Object.fromEntries(content.layers.map((l) => [l.name, l.json])),
  });
  if (content.state) a.add(`${dir}/board.yjs`, content.state);
  if (content.markdown) a.add(`${dir}/doc.md`, strToU8(content.markdown));
  const text = JSON.stringify(content.json) + JSON.stringify(content.layers.map((l) => l.json));
  for (const name of uploadNamesIn(text)) await a.addUpload(`${dir}/files/${name}`, name);
}

const README_USER = (name: string, at: string) => `Freero data export for ${name}, made ${at}.

account.json        your profile, sign-in methods and signed-in devices (no passwords or secrets)
api.json            your API tokens, the apps you authorised and the apps you registered (no secrets)
memberships.json    workspaces, projects and boards you are a member of; what workspaces' directories (SSO/SCIM) hold about you
activity.json       boards you starred and when you last opened boards; your AI usage (counts only),
                    your board assistant conversations and the AI workflows you saved
comments.json       every comment you wrote, by board, with the thread and item it is attached to
notifications.json  your notifications, email and Slack settings
slack.json          the Slack account you connected (workspace and user ids, names; never a token)
figma.json          the Figma account you connected and the Figma files you opened in Freero (never a token)
walkthroughs.json   walkthroughs you recorded (camera path, captions; the recordings are in uploads/),
                    your comments on walkthroughs and which ones you watched
decisions.json      decision snapshots you made (title, note, board)
trackers.json       your own issue-tracker connections (tracker, name, address, account, field map;
                    never tokens or secrets) and the issues you linked to board items
listings.json       community listings you submitted to Apps & agents, with their review status
gallery.json        boards you submitted to the community template gallery, with their review status
problems/           problems you reported with "Report a problem": index.json (your note, the
                    diagnostics sent with it, its status) and the screenshots you attached
templates/          templates you saved (Freero's own JSON; insertable again)
shape-packs/        the shape packs of your own library: each icon's name and drawing (the
                    sanitised SVG shapes Freero keeps; the files you uploaded were not kept)
uploads/           files you uploaded (images, PDFs, video, audio, recordings), with index.json
boards/             boards you own: board.json (readable JSON of every item, comment and setting,
                    plus your private drafts and hidden frames' contents), board.yjs (the board's
                    complete Yjs document, lossless) and the images the board uses; docs the same,
                    plus doc.md (the document as Markdown)
files-not-included.json  (only if present) files that could not be included and why
`;

const README_WORKSPACE = (name: string, at: string) => `Freero export of the workspace ${name}, made ${at}.

workspace.json  the workspace, its sharing policies, members (with email addresses), invitations,
                projects, single sign-on settings (no secrets), provisioned directory data and
                AI settings (no key) with AI usage per person and month, the AI workflows shared
                with it, and the issue-tracker
                connections (tracker, name, address, account, field map; never tokens or secrets)
templates/      templates shared with the workspace
shape-packs/    the workspace's shape packs: each icon's name and drawing (the sanitised SVG shapes
                Freero keeps; the uploaded files were not kept)
stickers/       the workspace's sticker sets: index.json (sets, stickers, who added them) and each
                sticker's image
boards/        every board in the workspace (trash included): board.json (readable JSON of every
                item, comment and setting, and hidden frames' contents — never anyone's private
                drafts), board.yjs (the complete Yjs document) and the images each board uses;
                docs too, with doc.md (the document as Markdown)
files-not-included.json  (only if present) files that could not be included and why
`;

export async function buildUserArchive(userId: string, appOrigin: string): Promise<Uint8Array> {
  const a = new Archive();
  const account = await exportAccountData(userId);
  if (!account) throw new Error('the account is gone');
  a.add('README.txt', strToU8(README_USER(account.profile.name, new Date().toISOString())));
  a.addJson('account.json', account);
  a.addJson('api.json', await apiDataOf(userId));
  a.addJson('listings.json', await listingsExportOf(userId));
  // Boards they submitted to the community template gallery (#162), with their review status.
  a.addJson('gallery.json', await galleryExportOf(userId));

  const [workspaces, boardRoles, sso, scim] = await Promise.all([exportMembershipsOf(userId), membershipsOf(userId), ssoRolesOf(userId), scimRecordsOf(userId)]);
  const invited = await boardRecords([...boardRoles.keys()]);
  a.addJson('memberships.json', {
    workspaces,
    boards: invited.map((b) => ({ boardId: b.id, title: b.title, role: boardRoles.get(b.id) })),
    singleSignOn: sso,
    directoryRecords: scim,
  });
  a.addJson('activity.json', {
    ...(await boardActivityOf(userId)),
    dataExports: (await exportsRequestedBy(userId)).map((e) => ({ kind: e.kind, status: e.status, createdAt: new Date(e.createdAt).toISOString() })),
    aiUsage: await aiUsageExportOf(userId),
    // Their own conversations with the board assistant (#1), as kept.
    aiAssistant: await aiAssistantExportOf(userId),
    // The AI workflows they saved (#1): name, instruction, scope, where shared.
    aiWorkflows: await aiWorkflowsExportOf({ ownerId: userId }),
  });

  // Comments: on every board they could have written on (owned, invited, opened, their teams').
  const owned = await boardIdsOwnedByUser(userId);
  const teamBoards = (await Promise.all((await teamWorkspaceIdsFor(userId)).map((w) => boardIdsInWorkspace(w)))).flat();
  const candidates = [...new Set([...owned, ...boardRoles.keys(), ...(await boardIdsOpenedBy(userId)), ...teamBoards])];
  const records = new Map((await boardRecords(candidates)).map((b) => [b.id, b]));
  const comments = [];
  for (const id of candidates) {
    const b = records.get(id);
    if (!b) continue;
    // Threads on hidden items: their own messages always, the item itself only if they can see it now.
    const role = owned.includes(id) ? 'owner' : ((await getBoardAccess(id, userId)).role ?? null);
    const threads = await commentsWrittenBy(id, userId, { seesHidden: role === 'owner' || role === 'editor' });
    if (threads.length) comments.push({ board: { id, title: b.title, url: `${appOrigin}/board/${id}` }, threads });
  }
  a.addJson('comments.json', comments);
  a.addJson('notifications.json', await notificationsExportOf(userId));
  a.addJson('slack.json', await slackExportOf(userId));
  a.addJson('figma.json', await figmaExportOf(userId));
  a.addJson('personal-views.json', await personalViewsExportOf(userId));
  a.addJson('walkthroughs.json', await walkthroughsExportOf(userId));
  a.addJson('decisions.json', await decisionsExportOf(userId));
  a.addJson('trackers.json', await trackersExportOf(userId));
  // Answers and questions in live activities (KAI-132), anonymous ones included: they are theirs.
  a.addJson('activities.json', await engageExportOf(userId));
  // The ideas page: what they posted and what they voted for.
  a.addJson('ideas.json', await ideasExportOf(userId));
  // "Report a problem": what they sent (note, diagnostics) and its screenshot.
  const problems = await problemsExportOf(userId);
  a.addJson('problems/index.json', problems.map((p) => p.report));
  for (const p of problems) if (p.screenshot) await a.addFile(`problems/${p.screenshot.name}`, p.screenshot.read);

  for (const t of await templatesExportOf({ ownerId: userId })) a.addJson(`templates/${slug(t.name)}-${t.id}.json`, t);
  for (const p of await shapePacksExportOf({ ownerId: userId })) a.addJson(`shape-packs/${slug(p.name)}-${p.id}.json`, p);

  const uploads = await uploadsOwnedBy(userId);
  a.addJson('uploads/index.json', uploads.map((u) => ({ ...u, createdAt: new Date(u.createdAt).toISOString(), url: `${appOrigin}/uploads/${u.name}` })));
  for (const u of uploads) await a.addUpload(`uploads/${u.name}`, u.name);

  for (const b of await boardRecords(owned)) await addBoard(a, b, appOrigin, { editorsLayer: true, privateLayerOf: userId });
  return a.zip();
}

export async function buildWorkspaceArchive(workspaceId: string, appOrigin: string): Promise<Uint8Array> {
  const a = new Archive();
  const directory = await exportWorkspaceDirectory(workspaceId);
  if (!directory) throw new Error('the workspace is gone');
  a.add('README.txt', strToU8(README_WORKSPACE(directory.workspace.name, new Date().toISOString())));
  a.addJson('workspace.json', {
    ...directory,
    singleSignOn: await ssoExportOf(workspaceId),
    provisioning: await scimExportOf(workspaceId),
    ai: await aiWorkspaceExportOf(workspaceId),
    // AI workflows members shared with the workspace (#1).
    aiWorkflows: await aiWorkflowsExportOf({ workspaceId }),
    trackers: await trackersWorkspaceExportOf(workspaceId),
    // What each webhook sends where (#48): shortened URL, events, format, scope — never its secret.
    webhooks: await webhooksWorkspaceExportOf(workspaceId),
  });
  for (const t of await templatesExportOf({ workspaceId })) a.addJson(`templates/${slug(t.name)}-${t.id}.json`, t);
  for (const p of await shapePacksExportOf({ workspaceId })) a.addJson(`shape-packs/${slug(p.name)}-${p.id}.json`, p);
  const stickerSets = await stickerSetsExportOf(workspaceId);
  if (stickerSets.length) {
    a.addJson('stickers/index.json', stickerSets);
    for (const s of stickerSets) for (const k of s.stickers) await a.addUpload(`stickers/${k.uploadName}`, k.uploadName);
  }
  for (const b of await boardRecords(await boardIdsInWorkspace(workspaceId))) await addBoard(a, b, appOrigin, { editorsLayer: true, privateLayerOf: null });
  return a.zip();
}

/** The person's display name (for mails). */
export async function nameOf(userId: string): Promise<string | null> {
  return (await getUser(userId))?.name ?? null;
}
