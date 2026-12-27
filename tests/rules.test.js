// Run with: node --test
// Loads the same files the browser loads, then checks the pay rules.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

for (const file of ['dates.js', 'rules.js', 'storage.js']) {
  const full = path.join(__dirname, '..', 'js', file);
  vm.runInThisContext(fs.readFileSync(full, 'utf8'), { filename: full });
}
const { calculatePay, shiftHours, parseShifts, overlaps } =
  vm.runInThisContext('({ calculatePay, shiftHours, parseShifts, overlaps })');

// pay('01 08:00', '01 16:00') is a shift on December 1 from 8:00 to 16:00
const stamp = (text) => `2026-12-${text.replace(' ', 'T')}`;
const pay = (start, end, options) => calculatePay({ start: stamp(start), end: stamp(end), ...options }).salary;

test('base pay follows the length of the shift', () => {
  assert.equal(pay('01 09:00', '01 13:00'), 50);
  assert.equal(pay('01 09:00', '01 17:30'), 75);
  assert.equal(pay('01 08:30', '01 21:00'), 100);
  assert.equal(pay('01 07:00', '01 23:30'), 125);
});

test('an exact boundary pays the lower tier unless the higher one is chosen', () => {
  assert.equal(pay('01 09:00', '01 17:00'), 50);
  assert.equal(pay('01 09:00', '01 17:00', { tierUp: true }), 75);
  assert.equal(pay('01 08:00', '01 20:00'), 75);
  assert.equal(pay('01 07:00', '01 23:00'), 100);
  assert.equal(pay('01 07:00', '01 23:00', { tierUp: true }), 125);
});

test('each night worked adds one bonus', () => {
  assert.equal(pay('01 22:00', '02 00:30'), 75);         // ends at night
  assert.equal(pay('01 04:00', '02 06:00'), 175);        // two different nights
  assert.equal(pay('01 01:00', '01 05:00'), 75);         // starts and ends in the same night
  assert.equal(pay('01 22:00', '02 07:00'), 100);        // works through the whole night
});

test('touching the edge of the night is a choice', () => {
  assert.equal(pay('01 18:00', '02 00:00'), 50);
  assert.equal(pay('01 18:00', '02 00:00', { nightEnd: true }), 75);
  assert.equal(pay('01 06:00', '01 13:00'), 50);
  assert.equal(pay('01 06:00', '01 13:00', { nightStart: true }), 75);
});

test('a night outside Latvia adds a bonus', () => {
  assert.equal(pay('01 09:00', '01 13:00', { away: true }), 75);
});

test('edited hours decide the tier', () => {
  assert.equal(pay('01 09:00', '01 18:00', { hours: 8 }), 50);
});

test('shifts can last longer than a day', () => {
  assert.equal(shiftHours(stamp('01 04:00'), stamp('02 06:00')), 26);
});

test('overlapping shifts are detected, back-to-back shifts are fine', () => {
  const shift = (start, end) => ({ start: stamp(start), end: stamp(end) });
  assert.equal(overlaps(shift('01 12:00', '02 02:00'), shift('02 01:00', '02 05:00')), true);
  assert.equal(overlaps(shift('01 12:00', '02 02:00'), shift('02 02:00', '02 05:00')), false);
});

test('bad files are rejected', () => {
  const file = (...shifts) => JSON.stringify({ shifts });
  const good = { start: stamp('01 08:00'), end: stamp('01 12:00'), hours: 4, salary: 50 };
  assert.equal(parseShifts(file(good)).length, 1);
  assert.throws(() => parseShifts('not json'));
  assert.throws(() => parseShifts(file({ ...good, start: stamp('01 08:17') })));   // not a half hour
  assert.throws(() => parseShifts(file(good, good)));                              // two shifts on one date
});

test('the sample data matches the pay rules', () => {
  const sample = parseShifts(fs.readFileSync(path.join(__dirname, '..', 'sample-data.json'), 'utf8'));
  for (const s of sample.filter((x) => !x.awayOnly)) assert.equal(calculatePay(s).salary, s.salary, s.start);
});
