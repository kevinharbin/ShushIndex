import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchable, searchFor } from '../search.js';

const blk = ['.300 BLK SUB', 'Ammo Inc Stelth 220gr subsonic', '16" .300 BLK bolt action'];
const ar = ['5.56 NATO', 'LC M193 55gr', 'Daniel Defense 16" AR-15'];
const nine = ['9mm SUB', 'Ammo Inc Stelth 165gr', 'Canik METE SFX pistol'];
const tests = [
  ['Abel Theorem', ...blk], ['Abel Theorem L', ...blk], ['Abel Theorem S', ...blk], ['Abel Theorem S with Brake', ...blk],
  ['Banish 30 Gold', ...blk], ['Banish HD 556 INC', ...blk], ['Banish 9', ...nine], ['Canik Void 9', ...nine],
  ['FCA Ryze S-Ti', ...blk], ['FCA Ryze SL-Ti', ...blk], ['Surefire SOCOM556-RC2', ...blk],
  ['Huxwrx Flow 556 Ti', ...ar], ['Huxwrx Flow 762 Ti', ...ar],
];
const words = tests.map(t => searchable(...t));
const find = query => tests.filter((t, i) => searchFor(query, words)(words[i])).map(t => t[0]);

test('a letter in a name finds that model only', () => {
  assert.deepEqual(find('Abel Theorem S'), ['Abel Theorem S', 'Abel Theorem S with Brake']);
  assert.deepEqual(find('theorem l'), ['Abel Theorem L']);
  assert.deepEqual(find('ryze s'), ['FCA Ryze S-Ti']);
});
test('a number in a name does not match the ammo', () => assert.deepEqual(find('banish 30'), ['Banish 30 Gold']));
test('a number that is not in the name still finds the ammo', () => {
  assert.deepEqual(find('9 pistol'), ['Banish 9', 'Canik Void 9']);
  assert.deepEqual(find('canik 9'), ['Banish 9', 'Canik Void 9']);
});
test('a complete name finds only that name', () => {
  assert.deepEqual(find('huxwrx flow 556 ti'), ['Huxwrx Flow 556 Ti']);
  assert.equal(find('abel theorem').length, 4);
});
test('a half-typed word still finds its matches', () => {
  assert.equal(find('abel t').length, 4);
  assert.deepEqual(find('surefire 556'), ['Surefire SOCOM556-RC2']);
  assert.equal(find('').length, tests.length);
});
