import assert from 'node:assert/strict';
import test from 'node:test';

import {
  evaluateVaccineSchedule,
  getNextPriorityVaccines,
  INDIAN_VACCINE_SCHEDULE,
} from './indian-vaccines.ts';

test('INDIAN_VACCINE_SCHEDULE includes birth through 4-6 year IAP vaccines', () => {
  const ids = new Set(INDIAN_VACCINE_SCHEDULE.map((v) => v.id));
  assert.equal(ids.size, INDIAN_VACCINE_SCHEDULE.length, 'Vaccine IDs must be unique');
  assert.ok(ids.has('bcg_0'));
  assert.ok(ids.has('dtwp_1'));
  assert.ok(ids.has('mmr_1'));
  assert.ok(ids.has('tcv_1'));
  assert.ok(ids.has('dtwp_b2'));
  assert.ok(INDIAN_VACCINE_SCHEDULE.every((v) => v.importance.length > 10));
});

test('evaluateVaccineSchedule flags overdue, due_soon, upcoming, and given', () => {
  const dob = '2026-10-01'; // ~85 days old on 2026-12-25
  const now = new Date(2026, 11, 25, 10, 0, 0);
  const records = {
    bcg_0: { vaccineId: 'bcg_0', givenDate: '2026-10-01' },
    hepb_0: { vaccineId: 'hepb_0', givenDate: '2026-10-01' },
    opv_0: { vaccineId: 'opv_0', givenDate: '2026-10-02' },
  };

  const evaluated = evaluateVaccineSchedule(dob, records, now);
  const bcg = evaluated.find((e) => e.item.id === 'bcg_0');
  const dtp1 = evaluated.find((e) => e.item.id === 'dtwp_1'); // due 42d, end 56d+7 = 63d -> overdue
  const dtp2 = evaluated.find((e) => e.item.id === 'dtwp_2'); // due 70d -> due_soon
  const mmr1 = evaluated.find((e) => e.item.id === 'mmr_1'); // due 270d -> upcoming

  assert.equal(bcg?.status, 'given');
  assert.equal(dtp1?.status, 'overdue');
  assert.equal(dtp2?.status, 'due_soon');
  assert.equal(mmr1?.status, 'upcoming');

  const summary = getNextPriorityVaccines(dob, records, now);
  assert.equal(summary.completedCount, 3);
  assert.ok(summary.overdue.length >= 1);
  assert.ok(summary.nextMilestoneLabel);
});

test('evaluateVaccineSchedule keeps unlogged birth doses calm (due_soon) for newborns under 30 days', () => {
  const dob = '2026-12-16'; // 9 days old on 2026-12-25
  const now = new Date(2026, 11, 25, 3, 0, 0);
  const evaluated = evaluateVaccineSchedule(dob, {}, now);
  const birthShots = evaluated.filter((e) => e.item.stageLabel === 'At Birth');

  assert.equal(birthShots.length, 3);
  assert.ok(birthShots.every((e) => e.status === 'due_soon'));

  const summary = getNextPriorityVaccines(dob, {}, now);
  assert.equal(summary.overdue.length, 0);
  assert.equal(summary.nextMilestoneLabel, 'At Birth');
});

test('evaluateVaccineSchedule computes exact calendar dates across DST transitions (QA-9)', () => {
  // Spans US/EU autumn DST fall-back (Oct 25 / Nov 1) and spring-forward (Mar 8 / Mar 29)
  const octDob = '2026-10-01';
  const novNow = new Date(2026, 10, 12, 12, 0, 0); // 42 days after Oct 1
  const evaluatedAutumn = evaluateVaccineSchedule(octDob, {}, novNow);
  const dtp1Autumn = evaluatedAutumn.find((e) => e.item.id === 'dtwp_1');
  assert.equal(dtp1Autumn?.dueDateKey, '2026-11-12');
  assert.equal(dtp1Autumn?.daysUntilDue, 0);

  const febDob = '2026-02-20';
  const aprNow = new Date(2026, 3, 3, 12, 0, 0); // 42 days after Feb 20 (non-leap year)
  const evaluatedSpring = evaluateVaccineSchedule(febDob, {}, aprNow);
  const dtp1Spring = evaluatedSpring.find((e) => e.item.id === 'dtwp_1');
  assert.equal(dtp1Spring?.dueDateKey, '2026-04-03');
  assert.equal(dtp1Spring?.daysUntilDue, 0);
});
