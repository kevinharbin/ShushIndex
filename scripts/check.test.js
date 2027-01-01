// Makes sure bad lines are caught, without taking good ones down with them. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COLUMNS, loadTests } from '../data.js';

const HEADER = COLUMNS.join(',');
const GOOD = 'Maker Model,.308 Win,M118LR,"AI-AX 20"" bolt action",2026-08-14,OpenPew,https://example.com/a,25.10,3.20,40.50,6.10';
const AFTER = GOOD.replace('Maker Model', 'Next Model');
const swap = (from, to) => {
  assert.ok(GOOD.includes(from), `"${from}" is not in the good line`);
  return GOOD.replace(from, () => to);
};
const load = (...lines) => loadTests([HEADER, ...lines].join('\n'));

// [what's wrong, the line, part of the message it should get]
const BAD = [
  ['inch mark not doubled', swap('20""', '20"'), /text after a closing double quote/],
  ['quote never closed', swap('action"', 'action'), /never closed/],
  ['curly inch mark', swap('"AI-AX 20"" bolt action"', 'AI-AX 20” bolt action'), /straight "/],
  ['comma without quotes', swap('M118LR', 'Federal, 168gr'), /expected 11 values, found 12/],
  ['missing value', swap(',6.10', ''), /expected 11 values, found 10/],
  ['tabs instead of commas', GOOD.replaceAll(',', '\t').replaceAll('"', ''), /expected 11 values, found 1/],
  ['no suppressor', swap('Maker Model', ''), /suppressor is empty/],
  ['no ammo', swap('.308 Win', ''), /ammo is empty/],
  ['no host', swap('"AI-AX 20"" bolt action"', ''), /host is empty/],
  ['no tester', swap('OpenPew', ''), /tester is empty/],
  ['US date', swap('2026-08-14', '8/14/2026'), /YYYY-MM-DD/],
  ['date that does not exist', swap('2026-08-14', '2026-02-30'), /YYYY-MM-DD/],
  ['date in the future', swap('2026-08-14', '2999-08-14'), /in the future/],
  ['link without https://', swap('https://example.com/a', 'example.com/a'), /full link/],
  ['link that runs code', swap('https://example.com/a', 'javascript:alert(1)'), /full link/],
  ['only one of unwarned and warned', swap('25.10', ''), /ear needs both/],
  ['zero', swap('3.20', '0'), /ear_warned must be a plain number above 0/],
  ['negative number', swap('6.10', '-6.10'), /muzzle_warned must be a plain number above 0/],
  ['number with units', swap('25.10', '25.10 ARU'), /ear_unwarned must be a plain number above 0/],
  ['number with a thousands comma', swap('25.10', '"1,025.10"'), /ear_unwarned must be a plain number above 0/],
];
for (const [name, line, message] of BAD) {
  test(`caught: ${name}`, () => {
    const { rows, errors } = load(GOOD, line, AFTER);
    assert.deepEqual(rows.map(r => r.suppressor), ['Maker Model', 'Next Model'], 'the good lines around it should stay');
    assert.equal(errors.length, 1);
    assert.match(errors[0], /^Line 3: /);
    assert.match(errors[0], message);
  });
}

test('caught: the same line twice', () => {
  const { rows, errors } = load(GOOD, AFTER, GOOD);
  assert.equal(rows.length, 2);
  assert.match(errors.join(), /^Line 4: exact duplicate of line 2$/);
});

test('caught: wrong columns', () => {
  assert.throws(() => loadTests(`${HEADER.replace('ear_warned', 'warned')}\n${GOOD}`), /first line must be exactly/);
});

const FINE = [
  ['the example line', GOOD],
  ['inch mark without quotes', swap('"AI-AX 20"" bolt action"', 'AI-AX 20" bolt action')],
  ['comma in quotes', swap('M118LR', '"Federal, 168gr"')],
  ['no load', swap('M118LR', '')],
  ['no AHAAH results', swap('25.10,3.20,40.50,6.10', ',,,')],
  ['only the ear', swap('40.50,6.10', ',')],
];
for (const [name, line] of FINE) {
  test(`allowed: ${name}`, () => {
    const { rows, errors } = load(line, AFTER);
    assert.deepEqual(errors, []);
    assert.equal(rows.length, 2);
  });
}

test('allowed: files saved by a spreadsheet program', () => {
  const { rows, errors } = loadTests(`\uFEFF${[HEADER, GOOD, '', AFTER].join('\r\n')}\r\n`);
  assert.deepEqual(errors, []);
  assert.equal(rows.length, 2);
});

test('the check fails on a bad line, and marks it on GitHub', () => {
  const dir = mkdtempSync(join(tmpdir(), 'shushindex-'));
  const run = (...lines) => {
    writeFileSync(join(dir, 'tests.csv'), [HEADER, ...lines].join('\n'));
    return spawnSync(process.execPath, [fileURLToPath(new URL('check.js', import.meta.url)), 'tests.csv'],
      { cwd: dir, encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: 'true' } });
  };
  try {
    assert.equal(run(GOOD).status, 0);
    const bad = run(GOOD, swap('2026-08-14', '8/14/2026'));
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /^::error file=tests\.csv,line=3::Line 3: test_date/m);
  } finally {
    rmSync(dir, { recursive: true });
  }
});
