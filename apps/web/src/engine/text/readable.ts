// Whether an item's text still reads at a zoom. Zoomed out, text turns into faint lines only once
// the text itself would be too small to read on screen, not when the board's zoom or the item's
// box crosses a fixed line: a big sticky with three words keeps them long after the small print
// around it has turned into lines.
//
// Only items that carry their own font size (`fontSize`: a number, or 'auto' = fit the box, as
// ElementText fits it) are judged by their text; others (a card's fixed title) aren't.
import { richTextToPlain, type FontFamily } from '@freero/shared';
import { autoMaxFont, fitFontSize } from './autofit';

/** Text at least this tall on screen (CSS px) is drawn; smaller is drawn as lines. */
export const READABLE_TEXT_PX = 6;

export interface TextBoxOptions {
  /** Padding inside the box, as the item passes it to ElementText (default 12, its default). */
  padding?: number;
  /** A font size the item sets itself, overriding the element's. */
  fontSize?: number;
}

const cache = new WeakMap<object, Map<string, number>>();

/**
 * The font size (board units) the `field` text of `element` renders at, or null when it has no
 * text or no font size of its own. Cached per element version, so judging a board of 2,000 notes
 * at every zoom step costs one fit each.
 */
export function textFontSize(element: object, field: string, opts: TextBoxOptions = {}): number | null {
  const rec = element as Record<string, unknown>;
  const setting = opts.fontSize ?? rec.fontSize;
  if (setting === undefined) return null;
  const key = `${field}|${opts.padding ?? ''}|${opts.fontSize ?? ''}`;
  let byKey = cache.get(element);
  const hit = byKey?.get(key);
  if (hit !== undefined) return hit < 0 ? null : hit;
  const plain = richTextToPlain(String(rec[field] ?? '')).trim();
  let size = -1;
  if (plain) {
    if (typeof setting === 'number') size = setting;
    else {
      const w = Number(rec.w) || 0;
      const h = Number(rec.h) || 0;
      const pad = opts.padding ?? 12;
      size = fitFontSize(plain, ((rec.fontFamily as FontFamily | undefined) ?? 'sans') as FontFamily, Math.max(1, w - 2 * pad), Math.max(1, h - 2 * pad), {
        max: autoMaxFont(w, h),
      });
    }
  }
  if (!byKey) cache.set(element, (byKey = new Map()));
  byKey.set(key, size);
  return size < 0 ? null : size;
}

/** Whether `element`'s `field` text is at least READABLE_TEXT_PX tall on screen at `zoom`. */
export function textReadable(element: object, field: string, zoom: number, opts?: TextBoxOptions): boolean {
  const size = textFontSize(element, field, opts);
  return size !== null && size * zoom >= READABLE_TEXT_PX;
}
