import { describe, expect, it, vi } from 'vitest';
import { richTextToPlain, type BoardElement, type FrameElement, type StickyElement } from '@freero/shared';
import { createTestBoard, type NewElement } from '@engine';
import { membershipPatches, nextFrameIndex, nextFrameTitle, orderFrames, reorderPatches, spatialOrder } from './lib/frames';
import frameManifest from './feature';
import frameDef from './element';
import { applyLayout, duplicateSlide, framesInOrder, newSlide, sortFramesByPosition } from './lib/actions';
import { layoutItems, SLIDE_LAYOUTS } from './lib/layouts';
import { slideSignature, ThumbCache } from './lib/thumbnails';
import { editSlide, focusChanged, leaveSlide, slideEditStore, stepSlide } from './lib/slideEditor';

const frame = (id: string, index: number, extra: Partial<FrameElement> = {}): FrameElement => ({
  id,
  type: 'frame',
  x: 0,
  y: 0,
  w: 100,
  h: 100,
  rotation: 0,
  z: 0,
  createdBy: 'u',
  createdAt: 0,
  updatedAt: 0,
  title: `Frame ${id}`,
  fill: '#fff',
  index,
  ...extra,
});

const sticky = (id: string, x: number, y: number, frameId: string | null = null): StickyElement => ({
  id,
  type: 'sticky',
  x,
  y,
  w: 100,
  h: 100,
  rotation: 0,
  z: 1,
  frameId,
  createdBy: 'u',
  createdAt: 0,
  updatedAt: 0,
  color: 'yellow',
  text: '',
  fontFamily: 'sans',
  fontSize: 'auto',
  textColor: '#000',
  align: 'center',
  vAlign: 'middle',
});

function applyIndexes(frames: FrameElement[], patches: Array<{ id: string; index: number }>) {
  const byId = new Map(patches.map((p) => [p.id, p.index]));
  return orderFrames(frames.map((f) => ({ ...f, index: byId.get(f.id) ?? f.index }))).map((f) => f.id);
}

describe('Frames panel drag-reorder', () => {
  const frames = [frame('A', 0), frame('B', 1), frame('C', 2), frame('D', 3)];

  it('drops a frame dragged down exactly between the rows it was released between', () => {
    // A dropped into the gap between C and D (slot 3).
    expect(applyIndexes(frames, reorderPatches(frames, 'A', 3))).toEqual(['B', 'C', 'A', 'D']);
  });

  it('drops a frame dragged up to the top and renumbers so presentation order matches the list', () => {
    const patches = reorderPatches(frames, 'D', 0);
    expect(applyIndexes(frames, patches)).toEqual(['D', 'A', 'B', 'C']);
    const after = frames.map((f) => ({ ...f, index: patches.find((p) => p.id === f.id)?.index ?? f.index }));
    expect(after.map((f) => f.index).sort()).toEqual([0, 1, 2, 3]);
  });
});

describe('sort frames by position (an imported deck in the wrong order)', () => {
  it('reads rows top to bottom and left to right, keeps a slightly uneven row together, and doesn’t merge a staircase into one row', () => {
    const at = (id: string, x: number, y: number, w = 1280, h = 720, index = 0) => frame(id, index, { x, y, w, h });
    const frames = [
      // Row 1, hand-placed: 30 units of drift, and a short frame aligned to the top of a tall one.
      at('r1c3', 3000, 25),
      at('r1c1', 0, 0),
      at('r1c2', 1500, -30, 400, 300),
      // Row 2, below row 1 with a gap.
      at('r2c2', 1500, 1000),
      at('r2c1', 0, 1010),
      // A staircase: each frame overlaps the one before by a third of its height, so each is its own row.
      at('s1', 0, 2000, 500, 300),
      at('s2', 600, 2200, 500, 300),
      at('s3', 1200, 2400, 500, 300),
    ];
    expect(spatialOrder(frames).map((f) => f.id)).toEqual(['r1c1', 'r1c2', 'r1c3', 'r2c1', 'r2c2', 's1', 's2', 's3']);
  });

  it('only the presentation order changes, in one undo step: no frame moves, resizes or is renamed', () => {
    const board = createTestBoard({ users: ['ann'], features: [{ manifest: frameManifest, elements: [frameDef], tools: [], formats: [], panels: [], commands: [] }] });
    const [ed] = board.editors('frame');
    // Imported out of order: index runs right to left along the row, then the row below.
    [
      { title: 'Intro', x: 0, y: 0, index: 2 },
      { title: 'Agenda', x: 1500, y: 0, index: 1 },
      { title: 'Goals', x: 3000, y: 0, index: 0 },
      { title: 'Wrap-up', x: 0, y: 1000, index: 3 },
    ].forEach((f) => ed.create({ type: 'frame', w: 1280, h: 720, fill: '#fff', ...f } as NewElement));
    const before = new Map(ed.getElements().map((el) => [el.id, { ...el }]));
    sortFramesByPosition(ed);
    expect(framesInOrder(ed).map((f) => f.title)).toEqual(['Intro', 'Agenda', 'Goals', 'Wrap-up']);
    for (const f of framesInOrder(ed)) {
      const was = before.get(f.id) as FrameElement;
      expect({ x: f.x, y: f.y, w: f.w, h: f.h, title: f.title }).toEqual({ x: was.x, y: was.y, w: was.w, h: was.h, title: was.title });
    }
    ed.undo();
    expect(framesInOrder(ed).map((f) => f.title)).toEqual(['Goals', 'Agenda', 'Intro', 'Wrap-up']);
    board.destroy();
  });
});

describe('numbering new frames', () => {
  it('appends after the highest index even when deletions left gaps (never ahead of an existing slide)', () => {
    expect(nextFrameIndex([frame('A', 0), frame('C', 5)])).toBe(6);
  });

  it('does not reuse a title still on the board after a frame in the middle was deleted', () => {
    // "Frame 2" was deleted; two frames remain, but "Frame 3" is taken.
    const left = [frame('a', 0, { title: 'Frame 1' }), frame('c', 2, { title: 'Frame 3' })];
    expect(nextFrameTitle(left)).toBe('Frame 4');
  });
});

describe('frame membership when a frame is drawn or resized', () => {
  const items = (els: BoardElement[]) => els.map((el) => ({ el, bounds: { x: el.x, y: el.y, w: el.w, h: el.h } }));
  const big = frame('big', 0, { x: 0, y: 0, w: 2000, h: 2000 });
  const area = (id: string) => (id === 'big' ? big.w * big.h : undefined);

  it('a small frame drawn inside a big one takes only the items centered inside it; the rest stay in the big frame', () => {
    const small = { id: 'small', x: 100, y: 100, w: 400, h: 400 };
    const inside = sticky('in', 150, 150, 'big');
    const edge = sticky('edge', 460, 150, 'big'); // overlaps the edge, center outside
    const far = sticky('far', 1500, 1500, 'big');
    const loose = sticky('loose', 300, 300, null);
    const patches = membershipPatches(small, items([big, inside, edge, far, loose]), area);
    expect(patches).toEqual(
      expect.arrayContaining([
        { id: 'in', frameId: 'small' },
        { id: 'loose', frameId: 'small' },
      ]),
    );
    expect(patches).toHaveLength(2);
  });

  it('a big frame drawn around a small one does not steal the small frame\'s children', () => {
    const smallFrame = frame('small', 1, { x: 100, y: 100, w: 400, h: 400 });
    const child = sticky('child', 150, 150, 'small');
    const patches = membershipPatches(
      { id: 'huge', x: -100, y: -100, w: 3000, h: 3000 },
      items([smallFrame, child]),
      (id) => (id === 'small' ? smallFrame.w * smallFrame.h : undefined),
    );
    expect(patches).toEqual([]);
  });

  it('shrinking a frame (preset / fit) releases members that end up outside it', () => {
    const member = sticky('m', 1500, 1500, 'big');
    const patches = membershipPatches({ ...big, w: 800, h: 800 }, items([member]), area);
    expect(patches).toEqual([{ id: 'm', frameId: null }]);
  });
});

describe('frame grid layout', () => {
  const setup = () => {
    const board = createTestBoard({ users: ['ann'], features: [{ manifest: frameManifest, elements: [frameDef], tools: [], formats: [], panels: [], commands: [] }] });
    const [ed] = board.editors('frame');
    const fid = ed.create({ type: 'frame', x: 0, y: 0, w: 1000, h: 600, title: 'Grid', fill: '#fff', index: 0 } as NewElement);
    // Three stickies roughly in a row, then the grid is switched on (2 columns, gap 20).
    const [a, b, c] = ['a', 'b', 'c'].map((t, i) => ed.create({ type: 'sticky', x: 40 + i * 300, y: 50 + i * 7, w: 100, h: 100, text: t } as NewElement));
    ed.update<FrameElement>(fid, { layout: { kind: 'grid', cols: 2, gap: 20 } });
    return { board, ed, fid, a, b, c };
  };
  const pos = (ed: ReturnType<typeof setup>['ed'], id: string) => {
    const el = ed.getElement(id)!;
    return { x: el.x, y: el.y };
  };

  it('turning it on lays the items out in reading order and the frame hugs them', () => {
    const { board, ed, fid, a, b, c } = setup();
    expect([pos(ed, a), pos(ed, b), pos(ed, c)]).toEqual([{ x: 20, y: 20 }, { x: 140, y: 20 }, { x: 20, y: 140 }]);
    expect(ed.getElement(fid)).toMatchObject({ w: 260, h: 260 });
    board.destroy();
  });

  it('an item dropped between two others takes that slot, as one undo step', () => {
    const { board, ed, a, b, c } = setup();
    // Drag c (second row) to just right of a's center: between a and b.
    ed.beginGesture();
    ed.moveBy([{ id: c, dx: 100 - 20, dy: 20 - 140 }]);
    ed.endGesture();
    expect([pos(ed, a), pos(ed, c), pos(ed, b)]).toEqual([{ x: 20, y: 20 }, { x: 140, y: 20 }, { x: 20, y: 140 }]);
    ed.undo();
    expect(pos(ed, c)).toEqual({ x: 20, y: 140 });
    expect(pos(ed, b)).toEqual({ x: 140, y: 20 });
    board.destroy();
  });
});

describe('slides (KAI-126)', () => {
  it('every slide layout stays inside its frame on a 16:9 slide, a 4:3 slide and a phone frame, so the texts belong to it', () => {
    for (const rect of [{ x: 10, y: 20, w: 1280, h: 720 }, { x: -500, y: 0, w: 1024, h: 768 }, { x: 0, y: 0, w: 390, h: 844 }])
      for (const l of SLIDE_LAYOUTS)
        for (const item of layoutItems({ ...rect, id: 'f' }, l.id)) {
          expect(item.frameId).toBe('f');
          expect(item.x).toBeGreaterThanOrEqual(rect.x);
          expect(item.y).toBeGreaterThanOrEqual(rect.y);
          expect(item.x + item.w).toBeLessThanOrEqual(rect.x + rect.w);
          expect(item.y + item.h).toBeLessThanOrEqual(rect.y + rect.h);
        }
  });

  it('a duplicated slide comes right after its original in the deck, with a copy of what is on it', () => {
    const board = createTestBoard({ users: ['ann'], features: [{ manifest: frameManifest, elements: [frameDef], tools: [], formats: [], panels: [], commands: [] }] });
    const [ed] = board.editors('frame');
    const ids = ['A', 'B', 'C'].map((t, i) => ed.create({ type: 'frame', x: i * 2000, y: 0, w: 1280, h: 720, title: t, fill: '#fff', index: i } as NewElement));
    ed.create({ type: 'sticky', x: 100, y: 100, w: 100, h: 100, text: 'on A', frameId: ids[0] } as NewElement);
    const copy = duplicateSlide(ed, ids[0])!;
    expect(framesInOrder(ed).map((f) => f.id)).toEqual([ids[0], copy, ids[1], ids[2]]);
    expect(ed.getElements().filter((el) => el.frameId === copy && el.type === 'sticky')).toHaveLength(1);
    board.destroy();
  });
});

describe('slide layouts applied again (#52)', () => {
  it('a second layout replaces the first instead of piling on top, and what was written moves into it', () => {
    const board = createTestBoard({ users: ['ann'], features: [{ manifest: frameManifest, elements: [frameDef], tools: [], formats: [], panels: [], commands: [] }] });
    const [ed] = board.editors('frame');
    const slide = newSlide(ed, 'title-body')!;
    const on = () => ed.getElements().filter((el) => el.frameId === slide);
    const part = (role: string) => on().find((el) => el.layoutRole === role) as (BoardElement & { text: string }) | undefined;
    ed.update(part('title')!.id, { text: '<b>Q3 results</b>' } as never);

    applyLayout(ed, slide, 'two-columns');
    // One title (the written one, formatting kept), one of each body column, nothing doubled.
    expect(on().map((el) => el.layoutRole).sort()).toEqual(['body', 'body2', 'title']);
    expect(part('title')!.text).toBe('<b>Q3 results</b>');

    // A layout without a title slot: the written title stays on the slide as an ordinary text.
    applyLayout(ed, slide, 'quote');
    expect(on().map((el) => String(el.layoutRole ?? 'none')).sort()).toEqual(['caption', 'none', 'quote']);
    expect(richTextToPlain(String((on().find((el) => !el.layoutRole) as { text?: string }).text))).toBe('Q3 results');
    board.destroy();
  });
});

describe('slide thumbnails (#52)', () => {
  it('a slide is drawn again after something on it changes, but not for changes elsewhere or while it is still being edited', async () => {
    vi.useFakeTimers();
    try {
      const drawn: string[] = [];
      const cache = new ThumbCache(async (id) => {
        drawn.push(id);
        return `data:image/jpeg;base64,${drawn.length}`;
      }, 100);
      const a = frame('A', 0, { updatedAt: 1 });
      const b = frame('B', 1, { updatedAt: 1 });
      const onA = [sticky('s', 10, 10, 'A')];
      cache.request('A', slideSignature(a, onA));
      cache.request('B', slideSignature(b, []));
      await vi.advanceTimersByTimeAsync(150);
      expect(drawn.sort()).toEqual(['A', 'B']);

      // Typing on A: three quick changes, one picture once it settles; B untouched is not redrawn.
      for (let t = 2; t <= 4; t++) {
        cache.request('A', slideSignature(a, [{ ...onA[0], updatedAt: t }]));
        cache.request('B', slideSignature(b, []));
        await vi.advanceTimersByTimeAsync(30);
      }
      await vi.advanceTimersByTimeAsync(150);
      expect(drawn.filter((id) => id === 'A')).toHaveLength(2);
      expect(drawn.filter((id) => id === 'B')).toHaveLength(1);
      expect(cache.url('A')).toBe('data:image/jpeg;base64,3');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('editing one slide on its own (#135)', () => {
  const setup = () => {
    const board = createTestBoard({ users: ['ann', 'bob'], features: [{ manifest: frameManifest, elements: [frameDef], tools: [], formats: [], panels: [], commands: [] }] });
    const [ann, bob] = board.editors('frame');
    const one = ann.create({ type: 'frame', x: 0, y: 0, w: 1280, h: 720, title: 'One', fill: '#fff', index: 0 } as NewElement);
    const two = ann.create({ type: 'frame', x: 2000, y: 0, w: 1280, h: 720, title: 'Two', fill: '#fff', index: 1 } as NewElement);
    const onOne = ['a', 'b'].map((t, i) => ann.create({ type: 'sticky', x: 100 + i * 300, y: 100, w: 100, h: 100, text: t, frameId: one } as NewElement));
    const onTwo = ann.create({ type: 'sticky', x: 2100, y: 100, w: 100, h: 100, text: 'c', frameId: two } as NewElement);
    const loose = ann.create({ type: 'sticky', x: 100, y: 1200, w: 100, h: 100, text: 'loose' } as NewElement);
    return { board, ann, bob, one, two, onOne, onTwo, loose };
  };

  it('select all and delete inside the slide editor take only what is on that slide: the slide itself, other slides and loose items stay', () => {
    const { board, ann, one, two, onOne, onTwo, loose } = setup();
    editSlide(ann, one);
    ann.runCommand('engine.selectAll');
    expect(ann.getSelection().sort()).toEqual([...onOne].sort());
    expect(ann.hitTest({ x: 640, y: 600 })).toBeNull(); // the slide's empty area is the page, not the frame
    ann.runCommand('engine.delete');
    expect([one, two, onTwo, loose].every((id) => ann.getElement(id))).toBe(true);
    expect(onOne.some((id) => ann.getElement(id))).toBe(false);
    board.destroy();
  });

  it('nothing about the slide editor reaches the board: others keep their view, and leaving puts this one back where it was', () => {
    const { board, ann, bob, one, two } = setup();
    ann.setCamera({ x: -300, y: 900, zoom: 0.4 });
    const before = JSON.stringify(bob.getElements());
    editSlide(ann, one);
    stepSlide(ann, 1);
    expect(slideEditStore(ann).getState().frameId).toBe(two);
    expect(ann.getFocus()).toBe(two);
    expect(bob.getFocus()).toBeNull();
    expect(JSON.stringify(bob.getElements())).toBe(before);
    // Esc ends the engine's focus; the slide editor follows and the board comes back as it was.
    ann.setFocus(null);
    focusChanged(ann, ann.getFocus());
    expect(slideEditStore(ann).getState().frameId).toBeNull();
    expect(ann.getCamera()).toEqual({ x: -300, y: 900, zoom: 0.4 });
    leaveSlide(ann); // already left: nothing happens
    expect(ann.getCamera()).toEqual({ x: -300, y: 900, zoom: 0.4 });
    board.destroy();
  });
});
