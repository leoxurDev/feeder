import assert from 'node:assert/strict';
import test from 'node:test';

import {
  formatTimerClock,
  getBabyAgeBreakdown,
  getStageForAgeMonths,
  toLocalDateKey,
} from './baby-age.ts';

test('toLocalDateKey uses local calendar date instead of UTC', () => {
  const localMorning = new Date(2026, 11, 24, 0, 30, 0);
  assert.equal(toLocalDateKey(localMorning), '2026-12-24');
});

test('getBabyAgeBreakdown handles newborn and toddler ages', () => {
  const newbornNow = new Date(2026, 11, 24, 12, 0, 0);
  assert.equal(getBabyAgeBreakdown('2026-12-19', newbornNow).totalDays, 5);
  assert.equal(getBabyAgeBreakdown('2026-12-19', newbornNow).label, '5 days old');

  const toddlerNow = new Date(2026, 11, 24, 12, 0, 0);
  const toddlerAge = getBabyAgeBreakdown('2024-06-24', toddlerNow);
  assert.equal(toddlerAge.months, 30);
  assert.equal(toddlerAge.label, '2y 6m old');
});

test('getStageForAgeMonths maps 0 to 48+ months accurately', () => {
  assert.equal(getStageForAgeMonths(0).id, '0-6m');
  assert.equal(getStageForAgeMonths(5).id, '0-6m');
  assert.equal(getStageForAgeMonths(6).id, '6-7m');
  assert.equal(getStageForAgeMonths(8).id, '7-9m');
  assert.equal(getStageForAgeMonths(10).id, '9-12m');
  assert.equal(getStageForAgeMonths(15).id, '12-18m');
  assert.equal(getStageForAgeMonths(20).id, '18-24m');
  assert.equal(getStageForAgeMonths(30).id, '24-36m');
  assert.equal(getStageForAgeMonths(42).id, '36-48m');
  assert.equal(getStageForAgeMonths(60).id, '36-48m');
});

test('formatTimerClock formats mm:ss consistently', () => {
  assert.equal(formatTimerClock(0), '00:00');
  assert.equal(formatTimerClock(65), '01:05');
  assert.equal(formatTimerClock(754), '12:34');
});
