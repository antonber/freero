#!/usr/bin/env node
// Stamps the template pages' dates (apps/site/src/lib/templateDates.json): every template whose page
// content is new or changed gets today's date, removed ones are dropped, the rest keep theirs. Run
// after adding or editing templates (the site's tests fail until you do):
//
//   npm run templates:dates [-- --date 2026-12-08]
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lib = (f) => import(pathToFileURL(path.join(root, 'apps/site/src/lib', f)).href);
const [{ SITE_TEMPLATES }, { TEMPLATE_DATES_FILE, readTemplateDates, stampTemplateDates }] = await Promise.all([lib('templates.tsx'), lib('templateDates.ts')]);

const args = process.argv.slice(2);
const i = args.indexOf('--date');
const now = new Date();
const local = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const today = i >= 0 ? args[i + 1] : local;
if (!/^\d{4}-\d{2}-\d{2}$/.test(today ?? '')) {
  console.error('templates:dates: --date must be YYYY-MM-DD');
  process.exit(1);
}

const before = readTemplateDates();
const after = stampTemplateDates(SITE_TEMPLATES, before, today);
writeFileSync(TEMPLATE_DATES_FILE, `${JSON.stringify(after, null, 2)}\n`);
const stamped = Object.keys(after).filter((id) => after[id] !== before[id]);
const dropped = Object.keys(before).filter((id) => !(id in after));
console.log(`templates:dates: ${stamped.length} stamped ${today}${stamped.length ? ` (${stamped.slice(0, 10).join(', ')}${stamped.length > 10 ? ', …' : ''})` : ''}, ${dropped.length} removed`);
