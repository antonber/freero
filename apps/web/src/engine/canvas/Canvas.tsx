// The board viewport: pointer routing (tools, pan, pinch), wheel navigation, drag-and-drop,
// context menu, and the world/screen layers.
import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useStore } from 'zustand';
import type { Point, ToolPointerEvent } from '../api';
import { useCore, ScopeContext } from '../context';
import { Grid } from './Grid';
import { shownBackground, useDocumentTheme } from './theme';
import { WorldElements, useWorldTransform } from './WorldLayer';
import { zoomAt } from '../camera/camera';
import { dispatchToolPointer, type ToolPointerHandler } from '../interaction/toolDispatch';
import { useSettings } from '../hooks';
import type { Registered } from '../runtime/registry';
import type { ToolDefinition } from '../api';
import { publicCursor } from '../editor/layers';
import { LONG_PRESS_MS, routePress, TOUCH_HIT_PX, TOUCH_SLOP_PX } from '../interaction/touch';
import { LASSO_TOOL } from '../interaction/selectTool';
import { isCompactLayout } from '../ui/compact';
import { t as tr } from '../messages';
import './canvas.css';

const DOUBLE_CLICK_MS = 400;
const DOUBLE_CLICK_PX = 6;
const CURSOR_THROTTLE_MS = 50;
/** Auto-scroll: how close (px) to the edge of the free area a drag starts panning, and how fast. */
const EDGE_PX = 40;
const EDGE_SPEED = 16;

/**
 * [additive] Screen px per frame to pan while dragging at `p` near the edges of `area` (0 inside):
 * faster the closer to (or the further past) the edge.
 */
function edgeScrollVelocity(p: Point, area: { x: number; y: number; w: number; h: number }): Point {
  const axis = (pos: number, lo: number, hi: number) => {
    if (hi - lo < 4 * EDGE_PX) return 0; // a tiny view: no room for an edge zone
    if (pos < lo + EDGE_PX) return -EDGE_SPEED * Math.min(1.5, (lo + EDGE_PX - pos) / EDGE_PX);
    if (pos > hi - EDGE_PX) return EDGE_SPEED * Math.min(1.5, (pos - (hi - EDGE_PX)) / EDGE_PX);
    return 0;
  };
  return { x: axis(p.x, area.x, area.x + area.w), y: axis(p.y, area.y, area.y + area.h) };
}

interface Gesture {
  pointerId: number;
  tool: Registered<ToolDefinition>;
  cancelled: boolean;
}

interface Pan {
  pointerId: number;
  start: Point;
  cam: { x: number; y: number; zoom: number };
}

export function Canvas(props: { worldOverlay?: ReactNode; screenOverlay?: ReactNode }) {
  const core = useCore();
  const viewportRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const settings = useSettings();
  const theme = useDocumentTheme();
  const helpId = useId();
  useWorldTransform(worldRef);

  const toolId = useStore(core.ui, (s) => s.toolId);
  const spaceHeld = useStore(core.ui, (s) => s.spaceHeld);
  const panning = useStore(core.ui, (s) => s.transforming === 'pan');
  const toolCursor = core.registry.toolsById.get(toolId)?.def.cursor;
  const cursor = panning ? 'grabbing' : spaceHeld || toolId === 'hand' ? 'grab' : (toolCursor ?? 'default');

  // ---- size tracking
  useLayoutEffect(() => {
    const el = viewportRef.current!;
    core.dom.viewport = el;
    core.dom.world = worldRef.current;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const vp = core.ui.getState().viewport;
      if (vp.width !== r.width || vp.height !== r.height) core.ui.setState({ viewport: { width: r.width, height: r.height } });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      ro.disconnect();
      core.dom.viewport = null;
      core.dom.world = null;
    };
  }, [core]);

  // ---- pointer routing, wheel, pinch (native listeners for passive:false + capture control)
  useEffect(() => {
    const el = viewportRef.current!;
    const editor = core.editor;
    const ui = core.ui;
    let gesture: Gesture | null = null;
    let pan: Pan | null = null;
    let lastDown = { t: 0, x: 0, y: 0, count: 0 };
    let lastCursorSent = 0;
    let cursorTimer: ReturnType<typeof setTimeout> | null = null;
    const touches = new Map<number, Point>();
    let pinch: { d0: number; mid0: Point; cam: { x: number; y: number; zoom: number } } | null = null;
    // Pens on the screen (palm rejection) and whether one was used yet ("pen draws, finger pans").
    const pens = new Set<number>();
    let penSeen = false;
    /** A still finger's long press (context menu); cancelled by moving, lifting or a second finger. */
    let longPress: { timer: ReturnType<typeof setTimeout>; pointerId: number; start: Point } | null = null;
    /**
     * A one-finger pan that hasn't moved yet: lifting it is a tap. `press` (route 'pan-or-tap'): the
     * press the tool gets on that tap, as a click where the finger landed.
     */
    let tap: { pointerId: number; start: Point; press?: { e: PointerEvent; world: Point; handle: string | null } } | null = null;
    const cancelLongPress = () => {
      if (longPress) clearTimeout(longPress.timer);
      longPress = null;
    };

    const screenOf = (e: { clientX: number; clientY: number }): Point => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };


    const publishCursor = (world: Point | null) => {
      const now = performance.now();
      const send = () => {
        lastCursorSent = performance.now();
        cursorTimer = null;
        const p = core.pointer.getState();
        core.store.setPresence({ cursor: publicCursor(core, p.inside ? p.world : null) });
      };
      if (world === null) return send();
      if (now - lastCursorSent >= CURSOR_THROTTLE_MS) send();
      else if (!cursorTimer) cursorTimer = setTimeout(send, CURSOR_THROTTLE_MS - (now - lastCursorSent));
    };

    const toolEvent = (e: PointerEvent, screen: Point, world: Point, feature: string): ToolPointerEvent => {
      let hit: ToolPointerEvent['target'] | undefined;
      const ev = {
        editor: core.scoped(feature),
        point: world,
        screen,
        shiftKey: e.shiftKey,
        altKey: e.altKey,
        metaKey: e.metaKey || e.ctrlKey,
        button: e.type === 'pointermove' ? -1 : e.button,
        buttons: e.buttons,
        pressure: e.pressure,
        pointerType: e.pointerType,
      } as ToolPointerEvent;
      // Hit-testing is lazy: only computed if the tool reads `target`.
      Object.defineProperty(ev, 'target', {
        enumerable: true,
        get: () => (hit === undefined ? (hit = editor.hitTest(world, e.pointerType === 'touch' ? { tolerancePx: TOUCH_HIT_PX } : {})) : hit),
      });
      return ev;
    };

    const dispatch = (tool: Registered<ToolDefinition>, kind: ToolPointerHandler, e: PointerEvent, screen: Point, world: Point) =>
      dispatchToolPointer(core, tool, kind, toolEvent(e, screen, world, tool.feature));

    // ---- auto-scroll: dragging items or a marquee near the edge of the free area pans the view,
    // and the tool hears the pointer move (the item stays under it as the board scrolls by).
    let edge: { e: PointerEvent; screen: Point; area: { x: number; y: number; w: number; h: number }; raf: number | null } | null = null;
    const stopEdge = () => {
      if (edge?.raf != null) cancelAnimationFrame(edge.raf);
      edge = null;
    };
    const edgeTick = () => {
      if (!edge || !gesture) return stopEdge();
      edge.raf = null;
      const kind = ui.getState().transforming;
      const v = kind === 'translate' || kind === 'marquee' || kind === 'lasso' ? edgeScrollVelocity(edge.screen, edge.area) : { x: 0, y: 0 };
      if (!v.x && !v.y) return;
      const cam = editor.getCamera();
      userCamera({ x: cam.x + v.x / cam.zoom, y: cam.y + v.y / cam.zoom, zoom: cam.zoom });
      dispatch(gesture.tool, 'onPointerMove', edge.e, edge.screen, editor.screenToWorld(edge.screen));
      edge.raf = requestAnimationFrame(edgeTick);
    };
    const followEdge = (e: PointerEvent, screen: Point) => {
      const kind = ui.getState().transforming;
      if (kind !== 'translate' && kind !== 'marquee' && kind !== 'lasso') return stopEdge();
      edge ??= { e, screen, area: editor.getSafeArea(), raf: null };
      edge.e = e;
      edge.screen = screen;
      if (edge.raf == null) edge.raf = requestAnimationFrame(edgeTick);
    };

    const endGesture = () => {
      stopEdge();
      gesture = null;
      core.interaction.cancel = null;
      core.interaction.handle = null;
      editor.endGesture();
      if (ui.getState().transforming === 'tool') ui.setState({ transforming: null });
    };

    const startPan = (e: PointerEvent, screen: Point) => {
      pan = { pointerId: e.pointerId, start: screen, cam: editor.getCamera() };
      el.setPointerCapture(e.pointerId);
      ui.setState({ transforming: 'pan', hoverId: null });
    };

    /** Camera moves the user makes on the canvas (wheel, pan, pinch): 'camera-user', ends following. */
    const userCamera = (cam: { x: number; y: number; zoom: number }) => editor.asUser(() => editor.setCameraNow(cam));

    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-fr-text-editor]') || t.closest('[data-fr-interactive]')) return;
      const screen = screenOf(e);
      const world = editor.screenToWorld(screen);
      if (e.pointerType === 'pen') {
        pens.add(e.pointerId);
        penSeen = true;
      }
      // Palm rejection: a hand resting on the screen while the pen is down does nothing at all.
      if (e.pointerType === 'touch' && pens.size) return;
      if (ui.getState().contextMenu) ui.setState({ contextMenu: null });
      // A plain click on the canvas takes the camera back from whoever you follow.
      if (editor.getFollowing()) editor.follow(null);
      if (editor.getEditingId()) editor.stopEditing();
      else el.focus({ preventScroll: true });

      if (e.pointerType === 'touch') {
        touches.set(e.pointerId, screen);
        if (touches.size >= 2) {
          // Second finger: abandon the tool gesture, pan or long press; start pinch-zoom.
          cancelLongPress();
          tap = null;
          if (gesture) core.interaction.cancel?.();
          if (pan) {
            pan = null;
            ui.setState({ transforming: null });
          }
          if (touches.size > 2) return;
          const [a, b] = [...touches.values()];
          pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y), mid0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, cam: editor.getCamera() };
          return;
        }
        // A still finger held down opens the context menu there (what a right-click does).
        cancelLongPress();
        longPress = {
          pointerId: e.pointerId,
          start: screen,
          timer: setTimeout(() => {
            longPress = null;
            if (touches.size !== 1) return;
            if (gesture) core.interaction.cancel?.();
            if (pan) {
              pan = null;
              ui.setState({ transforming: null });
            }
            tap = null;
            const hit = editor.hitTest(world, { tolerancePx: TOUCH_HIT_PX });
            const sel = ui.getState().selection;
            if (hit && !sel.includes(hit.id)) editor.select(editor.expandGroups([hit.id]));
            else if (!hit) editor.clearSelection();
            ui.setState({ contextMenu: { x: e.clientX, y: e.clientY, world } });
            navigator.vibrate?.(10);
          }, LONG_PRESS_MS),
        };
        const s = ui.getState();
        const route = routePress({
          pointerType: e.pointerType,
          pensDown: pens.size,
          penSeen,
          toolId: s.toolId,
          onItem: !!t.closest('[data-handle]') || !!editor.hitTest(world, { tolerancePx: TOUCH_HIT_PX }),
          // A guest who may edit has no "Edit board" button: on a phone they are always editing.
          phoneView: isCompactLayout() && !s.phoneEditing && !s.guestEdit,
        });
        if (route === 'pan' || route === 'pan-or-tap') {
          e.preventDefault();
          tap = { pointerId: e.pointerId, start: screen };
          if (route === 'pan-or-tap') tap.press = { e, world, handle: t.closest('[data-handle]')?.getAttribute('data-handle') ?? null };
          startPan(e, screen);
          return;
        }
      }

      countClick(screen);

      const s = ui.getState();
      if (e.button === 1 || (e.button === 0 && (s.spaceHeld || s.toolId === 'hand'))) {
        e.preventDefault();
        startPan(e, screen);
        return;
      }
      if (e.button === 2) {
        const hit = editor.hitTest(world);
        if (hit && !s.selection.includes(hit.id)) editor.select(editor.expandGroups([hit.id]));
        else if (!hit) editor.clearSelection();
        return;
      }
      if (e.button !== 0 || gesture) return;
      const tool = core.registry.toolsById.get(s.toolId);
      if (!tool) return;
      pressTool(tool, e, screen, world, t.closest('[data-handle]')?.getAttribute('data-handle') ?? null);
    };

    /** Second press within DOUBLE_CLICK_MS and DOUBLE_CLICK_PX of the last: a double click. */
    const countClick = (screen: Point) => {
      const now = performance.now();
      if (now - lastDown.t < DOUBLE_CLICK_MS && Math.hypot(screen.x - lastDown.x, screen.y - lastDown.y) < DOUBLE_CLICK_PX)
        lastDown = { t: now, x: screen.x, y: screen.y, count: lastDown.count + 1 };
      else lastDown = { t: now, x: screen.x, y: screen.y, count: 1 };
      core.interaction.clickCount = lastDown.count;
    };

    /** The tool's gesture starts with this press (until the pointer lifts or the gesture is cancelled). */
    const pressTool = (tool: Registered<ToolDefinition>, e: PointerEvent, screen: Point, world: Point, handle: string | null) => {
      core.interaction.handle = handle;
      gesture = { pointerId: e.pointerId, tool, cancelled: false };
      editor.beginGesture();
      if (tool.def.id !== 'select' && tool.def.id !== LASSO_TOOL) ui.setState({ transforming: 'tool' });
      core.interaction.cancel = () => {
        if (!gesture) return;
        gesture.cancelled = true;
        gesture.tool.def.onCancel?.(core.scoped(gesture.tool.feature));
        endGesture();
      };
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // synthetic events in tests
      }
      e.preventDefault();
      dispatch(tool, 'onPointerDown', e, screen, world);
    };

    const onPointerMove = (e: PointerEvent) => {
      const screen = screenOf(e);
      const world = editor.screenToWorld(screen);
      core.pointer.setState({ screen, world, inside: true, mods: { metaKey: e.metaKey || e.ctrlKey, altKey: e.altKey } });
      publishCursor(world);

      if (e.pointerType === 'touch' && touches.has(e.pointerId)) {
        touches.set(e.pointerId, screen);
        const moved = (from: Point) => Math.hypot(screen.x - from.x, screen.y - from.y) > TOUCH_SLOP_PX;
        if (longPress?.pointerId === e.pointerId && moved(longPress.start)) cancelLongPress();
        if (tap?.pointerId === e.pointerId && moved(tap.start)) tap = null;
        if (pinch && touches.size >= 2) {
          const [a, b] = [...touches.values()];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          const zoomed = zoomAt(pinch.cam, pinch.cam.zoom * (d / Math.max(1, pinch.d0)), pinch.mid0);
          userCamera({ ...zoomed, x: zoomed.x - (mid.x - pinch.mid0.x) / zoomed.zoom, y: zoomed.y - (mid.y - pinch.mid0.y) / zoomed.zoom });
          return;
        }
      }

      if (pan) {
        if (e.pointerId !== pan.pointerId) return;
        userCamera({
          x: pan.cam.x - (screen.x - pan.start.x) / pan.cam.zoom,
          y: pan.cam.y - (screen.y - pan.start.y) / pan.cam.zoom,
          zoom: pan.cam.zoom,
        });
        return;
      }
      if (gesture) {
        if (e.pointerId !== gesture.pointerId) return;
        dispatch(gesture.tool, 'onPointerMove', e, screen, world);
        if (e.pointerType !== 'touch') followEdge(e, screen);
        return;
      }
      if (e.buttons !== 0 || ui.getState().spaceHeld) return;
      const tool = core.registry.toolsById.get(ui.getState().toolId);
      if (tool) dispatch(tool, 'onPointerMove', e, screen, world);
    };

    const onPointerUp = (e: PointerEvent) => {
      pens.delete(e.pointerId);
      if (longPress?.pointerId === e.pointerId) cancelLongPress();
      if (e.pointerType === 'touch') {
        if (!touches.has(e.pointerId)) return; // a palm the pen rejected
        touches.delete(e.pointerId);
        if (pinch) {
          if (touches.size < 2) pinch = null;
          return;
        }
      }
      if (pan && e.pointerId === pan.pointerId) {
        pan = null;
        ui.setState({ transforming: null });
        const tapped = tap?.pointerId === e.pointerId ? tap : null;
        tap = null;
        const select = core.registry.toolsById.get('select');
        if (!tapped || ui.getState().toolId !== 'select' || !select) return;
        // A finger that didn't move: a tap on empty canvas deselects, like a click there.
        if (!tapped.press) return editor.clearSelection();
        // A tap on an item in the phone's view mode: the select tool's click where the finger
        // landed (selects it; a second tap is a double click), then what the item's type opens.
        const { e: down, world } = tapped.press;
        countClick(tapped.start);
        pressTool(select, down, tapped.start, world, tapped.press.handle);
        if (gesture && !gesture.cancelled) dispatch(select, 'onPointerUp', e, tapped.start, world);
        if (gesture) endGesture();
        const hit = editor.hitTest(world, { tolerancePx: TOUCH_HIT_PX });
        const reg = hit && core.registry.elements.get(hit.type);
        if (reg?.def.onPhoneTap && core.interaction.clickCount === 1 && ui.getState().selection.includes(hit!.id) && !editor.getEditingId())
          reg.def.onPhoneTap(hit as never, { editor: core.scoped(reg.feature), point: world });
        return;
      }
      if (!gesture || e.pointerId !== gesture.pointerId) return;
      const g = gesture;
      const screen = screenOf(e);
      if (!g.cancelled) dispatch(g.tool, 'onPointerUp', e, screen, editor.screenToWorld(screen));
      endGesture();
    };

    const onPointerCancel = (e: PointerEvent) => {
      pens.delete(e.pointerId);
      if (longPress?.pointerId === e.pointerId) cancelLongPress();
      if (tap?.pointerId === e.pointerId) tap = null;
      touches.delete(e.pointerId);
      if (touches.size < 2) pinch = null;
      if (pan && e.pointerId === pan.pointerId) {
        pan = null;
        ui.setState({ transforming: null });
      }
      if (gesture && e.pointerId === gesture.pointerId) core.interaction.cancel?.();
    };

    // Ctrl/⌘ or Alt pressed or released while the pointer rests: hover previews re-snap.
    const onModifierKey = (e: KeyboardEvent) => {
      const mods = core.pointer.getState().mods;
      const metaKey = e.metaKey || e.ctrlKey;
      if (mods.metaKey !== metaKey || mods.altKey !== e.altKey) core.pointer.setState({ mods: { metaKey, altKey: e.altKey } });
    };

    const onPointerLeave = () => {
      core.pointer.setState({ inside: false });
      publishCursor(null);
      if (!gesture && ui.getState().hoverId) ui.setState({ hoverId: null });
    };

    const onWheel = (e: WheelEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-fr-scrollable]')) return;
      e.preventDefault();
      const screen = screenOf(e);
      let dx = e.deltaX;
      let dy = e.deltaY;
      if (e.deltaMode === 1) {
        dx *= 16;
        dy *= 16;
      } else if (e.deltaMode === 2) {
        dx *= el.clientWidth;
        dy *= el.clientHeight;
      }
      const cam = editor.getCamera();
      if (e.ctrlKey || e.metaKey) {
        // Pinch (trackpads report ctrl+wheel) or Ctrl/⌘+wheel: zoom around the cursor.
        const factor = Math.exp(-Math.max(-30, Math.min(30, dy)) * 0.01);
        userCamera(zoomAt(cam, cam.zoom * factor, screen));
      } else {
        if (e.shiftKey && dx === 0) {
          dx = dy;
          dy = 0;
        }
        userCamera({ x: cam.x + dx / cam.zoom, y: cam.y + dy / cam.zoom, zoom: cam.zoom });
      }
      const world = editor.screenToWorld(screen);
      core.pointer.setState({ screen, world, inside: true });
    };

    // Safari trackpad pinch.
    let gestureZoom0 = 1;
    const onGestureStart = (e: Event) => {
      e.preventDefault();
      gestureZoom0 = editor.getCamera().zoom;
    };
    const onGestureChange = (e: Event) => {
      e.preventDefault();
      const ge = e as Event & { scale: number; clientX: number; clientY: number };
      userCamera(zoomAt(editor.getCamera(), gestureZoom0 * ge.scale, screenOf(ge)));
    };

    const onContextMenu = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-fr-text-editor]')) return;
      e.preventDefault();
      // The Menu key / Shift+F10 also send a native contextmenu: the keyboard already opened it.
      if (ui.getState().contextMenu?.keyboard) return;
      // A finger's long press opens the menu itself (LONG_PRESS_MS; iOS sends no contextmenu).
      if (touches.size) return;
      const screen = screenOf(e);
      ui.setState({ contextMenu: { x: e.clientX, y: e.clientY, world: editor.screenToWorld(screen) } });
    };

    // Text dragged out of a field being typed in — a note's text, a frame title — is the browser's
    // own text move (pressing inside a selection and moving drags it: someone re-selecting after a
    // double-click, Cmd+A, or a title that starts selected). It may land back in that field, but
    // never becomes a new item on the board (it used to: the note seemed to duplicate itself).
    let draggingEditorText = false;
    const onDragStart = (e: DragEvent) => {
      const t = e.target instanceof Element ? e.target : (e.target as Node | null)?.parentElement;
      draggingEditorText = !!t?.closest('[data-fr-text-editor], input, textarea, [contenteditable]:not([contenteditable="false"])');
    };
    const onDragEnd = () => {
      draggingEditorText = false;
    };

    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer || draggingEditorText) return;
      if ([...e.dataTransfer.types].some((t) => t === 'Files' || t === 'text/plain' || t === 'text/html')) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
      }
    };

    const onDrop = (e: DragEvent) => {
      if (draggingEditorText) {
        draggingEditorText = false;
        return;
      }
      if (!e.dataTransfer) return;
      e.preventDefault();
      const dt = e.dataTransfer;
      const world = editor.screenToWorld(screenOf(e));
      void editor.importData(
        { files: Array.from(dt.files), text: dt.getData('text/plain') || null, html: dt.getData('text/html') || null },
        world,
      );
    };

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerCancel);
    el.addEventListener('pointerleave', onPointerLeave);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('gesturestart', onGestureStart);
    el.addEventListener('gesturechange', onGestureChange);
    el.addEventListener('contextmenu', onContextMenu);
    el.addEventListener('dragstart', onDragStart);
    el.addEventListener('dragend', onDragEnd);
    el.addEventListener('dragover', onDragOver);
    el.addEventListener('drop', onDrop);
    window.addEventListener('keydown', onModifierKey, true);
    window.addEventListener('keyup', onModifierKey, true);
    return () => {
      if (gesture) core.interaction.cancel?.();
      stopEdge();
      cancelLongPress();
      if (cursorTimer) clearTimeout(cursorTimer);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerCancel);
      el.removeEventListener('pointerleave', onPointerLeave);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('gesturestart', onGestureStart);
      el.removeEventListener('gesturechange', onGestureChange);
      el.removeEventListener('contextmenu', onContextMenu);
      el.removeEventListener('dragstart', onDragStart);
      el.removeEventListener('dragend', onDragEnd);
      el.removeEventListener('dragover', onDragOver);
      el.removeEventListener('drop', onDrop);
      window.removeEventListener('keydown', onModifierKey, true);
      window.removeEventListener('keyup', onModifierKey, true);
    };
  }, [core]);

  const tool = core.registry.toolsById.get(toolId);
  const Preview = tool?.def.Preview;

  return (
    <div
      ref={viewportRef}
      className="fr-viewport"
      // The board never mirrors (#5): in a right-to-left interface only the chrome around it does,
      // so element geometry and the inline layout inside elements stay exactly as authored.
      dir="ltr"
      tabIndex={0}
      // The canvas takes the keyboard itself (Tab walks items, arrows move them), so screen readers
      // pass keys through; the live region (ui/LiveRegion) reads what gets selected.
      role="application"
      aria-roledescription="whiteboard"
      aria-label={tr('boardCanvasTitle', { title: core.hostRef.current.board.title })}
      aria-describedby={helpId}
      // The background as shown, also for what knocks the canvas out (connector labels): theme.ts.
      style={{ background: shownBackground(settings.background, theme), cursor, ['--fr-canvas-paper' as string]: shownBackground(settings.background, theme) }}
    >
      <p id={helpId} className="fr-sr-only">{tr('tabAndShiftTabMove')}</p>
      <Grid />
      <div ref={worldRef} className="fr-world">
        {/* Board content (and the tool's ghost of what it would add): drawn in its own colours, its
            default inks light on a dark page (theme.ts); the world overlays above are chrome. */}
        <div className="fr-world__items fr-paper">
          <WorldElements />
          {Preview && !spaceHeld && (
            <ScopeContext.Provider value={tool!.feature}>
              <Preview editor={core.scoped(tool!.feature)} />
            </ScopeContext.Provider>
          )}
        </div>
        {props.worldOverlay}
      </div>
      {props.screenOverlay}
    </div>
  );
}
