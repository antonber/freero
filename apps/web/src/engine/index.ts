// The ONLY import path for features and the app: `import { ... } from '@engine'`.
// Everything not exported here is engine-private.

export * from './api';

// Composition root component: <BoardEngine host={host} features={bundles} />
export { BoardEngine } from './BoardEngine';
// Groups `import.meta.glob` results from features/* into FeatureBundles.
export { collectFeatures } from './runtime/collectFeatures';

// Reactive hooks (valid inside BoardEngine). useEditor() is scoped to the
// calling feature automatically.
export {
  useEditor,
  useElement,
  useElements,
  useSelection,
  useSelectedElements,
  useCamera,
  useToolId,
  useToolOptions,
  useCollection,
  usePeers,
  useRole,
  useEditingId,
  useDock,
  useBottomDock,
  // additive (see ARCHITECTURE.md "Engine contract additions")
  usePointer,
  useToolGhost,
  useTextFormatState,
  useSettings,
  useCanEdit,
  useChromeHidden,
  useFormatToolbarRect,
  useFollowing,
  useLimits,
  useParticipant,
  useCursorsHidden,
  useEditingPart,
  useViewHidden,
  useFocus,
  useDragPreview,
  usePrivateCollection,
  useIsExporting,
  useElementsQuery,
  useSuggestions,
  usePeople,
  useGonePeople,
  usePersonalView,
  useWorldViewport,
  usePhoneLayout,
} from './hooks';
// [additive] True on a phone-sized window (≤ 600 px); needs no board around it (dialogs, tests).
export { useCompactLayout } from './ui/compact';

// [additive] An element drawn as it would look without being on the board (suggestion ghosts).
export { ElementPreview } from './canvas/WorldLayer';

// [additive] A dock panel's header (title, search, filters): rendered in the dock's fixed strip
// beside its close button, so the panel's content scrolls below it, never under the button.
export { DockHeader } from './ui/DockHeader';
export type { DockHeaderProps } from './ui/DockHeader';

// [additive] A read-only board showing a given document state (version previews): its own local
// engine session, so panning it never touches the live board. Render inside a mounted board.
export { StaticBoardView } from './canvas/StaticBoardView';
export type { StaticBoardViewProps } from './canvas/StaticBoardView';

// [additive, KAI-152] A LIVE board (or frame) inside something else (a doc): its own engine session,
// doc and socket, admitted with the reader's access to that board. Read-only, non-interactive.
export { LiveBoardView } from './canvas/LiveBoardView';
export type { LiveBoardViewProps, LiveBoardStatus } from './canvas/LiveBoardView';

// [additive, KAI-162] Docs: another object's document (its own Yjs doc and socket, never the
// board's), the collaborative editor (BlockNote core, loaded on first use) and its comments (the
// boards' comment records, a thread's elementId = the block it is on).
export { DocEditor } from './docs/DocEditor';
export type { DocEditorProps, DocHandle } from './docs/DocEditor';
export { useObjectDoc, useObjectDocState } from './docs/useObjectDoc';
export type { ObjectDocStore, ObjectDocState, DocPeer } from './docs/useObjectDoc';
export { docThreads, newThread, reply as replyRecord, setResolved, deleteRecord } from './docs/comments';
export type { DocThread, DocCommentMessage, CommentAuthor } from './docs/comments';

// Renders an element's rich-text field; switches to the shared editor while editing.
export { ElementText } from './text/ElementText';
// Whether an item's own text still reads at a zoom (instead of a fixed zoom where it turns into lines).
export { READABLE_TEXT_PX, textReadable } from './text/readable';
// [additive] Dark mode at paint time (canvas/theme.ts): default inks light on the live canvas;
// an item's inks follow what is shown behind it (useCanvasInk, canvas/backdrop.ts).
export { canvasInk, canvasPaper, isLightSurface, isDefaultInk, useCanvasInk } from './canvas/theme';
export type { ElementTextProps } from './text/ElementText';
// [additive] Rich text outside the canvas (a card's details): shown formatted, or edited in place
// with ElementText's editing stack (+ Markdown-style typing).
export { RichTextView, RichTextEditor } from './text/RichText';
export type { RichTextViewProps, RichTextEditorProps } from './text/RichText';
// Sanitizes the RichText HTML subset (see @freero/shared RichText).
export { sanitizeRichText, richTextToPlain, plainToRichText, replaceInRichText, isSafeHref } from './text/sanitize';
export type { TextFormatState } from './text/session';
// [additive] Size of rich text exactly as <ElementText> renders it — for `normalize` (text boxes,
// card titles, mind-map pills). Cached; re-measured by the engine once web fonts load.
export { measureRichText } from './text/measure';
export type { MeasureTextOptions, MeasuredText } from './text/measure';
// [additive] Shared text-style format controls (font, size, color, highlight, marks, alignment)
// that text-bearing features compose in format.tsx; the feature owns the write (onChange).
export {
  MIXED,
  commonValue,
  parseFontSize,
  FONT_FAMILY_OPTIONS,
  TEXT_COLOR_PALETTE,
  TEXT_HIGHLIGHT_PALETTE,
  FontFamilyControl,
  FontSizeControl,
  TextColorControl,
  TextHighlightControl,
  TextMarkButtons,
  TextAlignControl,
} from './ui/TextStyleControls';
export type { Mixed, FontSizeValue, FontSizeOption, TextMark } from './ui/TextStyleControls';
// [additive] An element type's name and icon (ElementDefinition.label / icon, with one fallback).
export { describeElementType, elementTypeDescription } from './editor/typeLabel';
export type { ElementTypeDescription } from './editor/typeLabel';
// [additive] World point → element-local unrotated coordinates (what hitTest / distanceTo take).
export { worldToLocal } from './geometry/geometry';
// [additive] The web-font CSS a node uses, inlined for html-to-image (`fontEmbedCSS`), as board
// exports build it: the app's "Report a problem" screenshot of the visible page uses it too.
export { fontEmbedCss } from './editor/fontEmbed';

// [additive] Test support: several real engine replicas of one board that sync on demand
// (prove concurrent writes converge). Tests only.
export { createTestBoard } from './testing';
export type { TestBoard, TestBoardOptions } from './testing';
