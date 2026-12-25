import assert from 'node:assert/strict';
import test from 'node:test';

import { getGreetingForHour, MOM_ENCOURAGEMENTS } from './mom-care.ts';

test('getGreetingForHour returns time-appropriate warm greeting', () => {
  assert.equal(getGreetingForHour(8).title, 'Good morning');
  assert.equal(getGreetingForHour(14).title, 'Good afternoon');
  assert.equal(getGreetingForHour(19).title, 'Good evening');
  assert.equal(getGreetingForHour(2).title, 'Peaceful night');
});

test('MOM_ENCOURAGEMENTS contains non-empty warm notes and tips', () => {
  assert.ok(MOM_ENCOURAGEMENTS.length >= 6);
  for (const item of MOM_ENCOURAGEMENTS) {
    assert.ok(item.text.trim().length > 15);
    assert.ok(item.tip.trim().length > 10);
  }
});
