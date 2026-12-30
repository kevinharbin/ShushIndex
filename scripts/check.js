// Checks data/tests.csv and prints the recalculated scores. Run: npm run check
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTests, sourceOf } from '../data.js';

const file = process.argv[2] ?? fileURLToPath(new URL('../data/tests.csv', import.meta.url));

// On GitHub, an error is shown on the line it's about in the pull request.
function report(message) {
  const line = /^Line (\d+): /.exec(message)?.[1] ?? 1;
  console.error(process.env.GITHUB_ACTIONS ? `::error file=${relative('', file)},line=${line}::${message}` : message);
}
try {
  const notes = [];   // things for the site's owner to do, which don't fail the check
  const { rows, errors } = loadTests(readFileSync(file, 'utf8'));
  for (const tester of new Set(rows.map(r => r.tester))) {
    if (!sourceOf(tester)) notes.push(`New tester "${tester}". Before merging, add it as a source (see "Sources" in the README)`);
  }
  const show = s => (s === null ? null : Number(s.toFixed(1)));
  const scored = rows.filter(r => r.ear_score !== null || r.muzzle_score !== null);
  if (scored.length) console.table(scored.map(r => ({
    suppressor: r.suppressor, ammo: r.ammo, date: r.test_date,
    ear: show(r.ear_score), muzzle: show(r.muzzle_score),
  })));
  for (const n of notes) console.log(process.env.GITHUB_ACTIONS ? `::warning::${n}` : n);
  errors.forEach(report);
  console.log(`${rows.length} valid (${scored.length} with scores), ${errors.length} with errors`);
  if (errors.length) process.exitCode = 1;
} catch (e) {
  report(e.message);
  process.exitCode = 1;
}
