// Writes tests.html, a plain page with every test and its scores, for browsers without JavaScript.
// The "Check test data" Action runs this after each change to main. Run: npm run build
import { readFileSync, writeFileSync } from 'node:fs';
import { loadTests, sourceOf } from '../data.js';

const file = name => new URL(`../${name}`, import.meta.url);
const read = name => readFileSync(file(name), 'utf8');
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const score = s => (s === null ? '–' : s.toFixed(1));
const ahu = v => (v === null ? '–' : v.toFixed(2));
const count = n => `${n} ${n === 1 ? 'test' : 'tests'}`;

const { rows } = loadTests(read('data/tests.csv'));
const footer = /<footer>[\s\S]*<\/footer>/.exec(read('index.html'))[0];   // same credits as the main page

const groups = Map.groupBy(rows, t => t.ammo);
const ammo = [...groups.keys()].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
const id = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const byEar = (a, b) => (b.ear_score ?? -1) - (a.ear_score ?? -1);   // ties stay in the test list's order

const HEAD = ['Suppressor', 'Ear score', 'Muzzle score', 'Load', 'Host', 'Test date', 'Tester', 'Ear unwarned', 'Ear warned', 'Muzzle unwarned', 'Muzzle warned'];
const isNumber = h => /^(Ear|Muzzle) /.test(h);
function line(t) {
  const cells = [
    ['suppressor', 'wrap suppressor', esc(t.suppressor)],
    ['ear_score', 'num score', score(t.ear_score)],
    ['muzzle_score', 'num score', score(t.muzzle_score)],
    ['ammo', 'wrap ammo', esc(t.load || '–')],
    ['host', 'wrap host', esc(t.host)],
    ['test_date', '', t.test_date],
    ['tester', 'wrap tester', `<a href="${esc(t.test_url)}">${esc(t.tester)}</a>`],
    ...['ear_unwarned', 'ear_warned', 'muzzle_unwarned', 'muzzle_warned'].map(k => [k, t[k] === null ? 'num blank' : 'num', ahu(t[k])]),
  ];
  return `<tr>${cells.map(([key, cls, html]) => `<td data-key="${key}"${cls && ` class="${cls}"`}>${html}</td>`).join('')}</tr>`;
}
const table = name => `
  <h2 id="${id(name)}">${esc(name)} <small>${count(groups.get(name).length)}</small></h2>
  <div class="scroll"><table class="static">
<thead><tr>${HEAD.map(h => `<th scope="col"${isNumber(h) ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead>
<tbody>
${[...groups.get(name)].sort(byEar).map(line).join('\n')}
</tbody></table></div>`;

const sources = [...new Set(rows.map(t => sourceOf(t.tester) ?? t.tester))];
const about = 'Every suppressor sound test on ShushIndex with its scores, on one plain page that works without JavaScript.';
writeFileSync(file('tests.html'), `<!DOCTYPE html>
<!-- Made from data/tests.csv by scripts/build-plain.js. Don't edit it: changes here are overwritten. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>All tests - ShushIndex</title>
<meta name="description" content="${about}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ShushIndex">
<meta property="og:title" content="All tests - ShushIndex">
<meta property="og:description" content="${about}">
<meta property="og:url" content="https://kevinharbin.github.io/ShushIndex/tests.html">
<meta property="og:image" content="https://kevinharbin.github.io/ShushIndex/preview.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="ShushIndex, with a graph of ear scores against muzzle scores">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="All tests - ShushIndex">
<meta name="twitter:description" content="${about}">
<meta name="twitter:image" content="https://kevinharbin.github.io/ShushIndex/preview.png">
<meta name="twitter:image:alt" content="ShushIndex, with a graph of ear scores against muzzle scores">
<link rel="stylesheet" href="style.css">
</head>
<body>
<header>
  <h1>ShushIndex: all tests</h1>
  <p>${count(rows.length)}, grouped by ammo, with the highest ear score first. Scores run from 0 to 100, and higher means less modeled hearing hazard. Use caution when extrapolating from these tests to other guns, ammo, or places.</p>
  <p class="nav"><a href="./">Search, filters, and graph</a> (needs JavaScript) · <a href="how-to-use.html">How to use</a> · <a href="methodology.html">Methodology</a> · <a href="help.html">How you can help</a></p>
</header>
<main id="table-view">
  <p>Jump to: ${ammo.map(name => `<a href="#${id(name)}">${esc(name)}</a>`).join(' · ')}</p>
  <p class="hint">Each tester’s name links to the original test. The unwarned and warned columns are averages in auditory risk units (ARU) from <a href="https://arl.devcom.army.mil/resources/ahaah/">AHAAH</a>, where lower means less hazard. A dash means there are no results.${sources.length > 1 ? ` These tests come from sources with different methods (${esc(sources.join(', '))}), so use caution comparing across them. <a href="methodology.html#sources">See the methods</a>` : ''}</p>
${ammo.map(table).join('\n')}
</main>
${footer}
<script type="module" src="visits.js"></script>
</body>
</html>
`);
console.log(`tests.html: ${count(rows.length)}`);
