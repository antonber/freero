// When each template's page last changed meaningfully: its sitemap lastmod, dateModified and the
// "Updated" line. The catalog lives in the app and has no dates, so templateDates.json (beside this
// file) records, per template, a fingerprint of what its page shows (name, description, categories,
// instruction line, parts, preview) and the day that fingerprint last changed.
//
// After adding or editing templates, `npm run templates:dates` stamps every new or changed one with
// today's date (and drops removed ones); the site's tests fail while the file is out of date, so a
// template never keeps an old date after its content changed, nor all of them a shared one.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SRC_DIR } from './assets';
import type { SiteTemplate } from './templates';

export const TEMPLATE_DATES_FILE = path.join(SRC_DIR, 'lib/templateDates.json');

export interface TemplateDate {
  /** YYYY-MM-DD: the day the fingerprint last changed. */
  updated: string;
  fingerprint: string;
}
export type TemplateDates = Record<string, TemplateDate>;

/** What a template's page shows, hashed: any change to it is a change to the page. */
export function fingerprintOf(t: SiteTemplate): string {
  const shown = JSON.stringify([t.name, t.description, t.categories.map((c) => c.id), t.hint, t.parts]);
  return createHash('sha256').update(shown).update(t.svg.bytes).digest('hex').slice(0, 16);
}

export function readTemplateDates(file = TEMPLATE_DATES_FILE): TemplateDates {
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as TemplateDates) : {};
}

/**
 * The dates after `today`'s edits: an unchanged template keeps its date, a new or changed one gets
 * `today`, a removed one is dropped. Sorted by id so the file diffs cleanly.
 */
export function stampTemplateDates(templates: SiteTemplate[], current: TemplateDates, today: string): TemplateDates {
  const out: TemplateDates = {};
  for (const t of [...templates].sort((a, b) => a.id.localeCompare(b.id))) {
    const fingerprint = fingerprintOf(t);
    const was = current[t.id];
    out[t.id] = was?.fingerprint === fingerprint ? was : { updated: today, fingerprint };
  }
  return out;
}

/** Templates whose recorded fingerprint is missing or no longer matches their page. */
export const unstampedTemplates = (templates: SiteTemplate[], dates: TemplateDates): string[] =>
  templates.filter((t) => dates[t.id]?.fingerprint !== fingerprintOf(t)).map((t) => t.id);

const DATES = readTemplateDates();

/**
 * A template page's date: the day its content last changed, never before `floor` (the day the page
 * layout every template shares last changed).
 */
export function templateUpdated(t: SiteTemplate, floor: string): string {
  const own = DATES[t.id]?.updated ?? floor;
  return own > floor ? own : floor;
}

/** The newest of these templates' dates (a listing page changes when one of its templates does). */
export const newestTemplateDate = (templates: SiteTemplate[], floor: string): string =>
  templates.reduce((newest, t) => {
    const d = templateUpdated(t, floor);
    return d > newest ? d : newest;
  }, floor);
