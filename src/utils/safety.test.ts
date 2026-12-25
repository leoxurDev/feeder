import assert from 'node:assert/strict';
import test from 'node:test';

import { detectRedFlags } from './safety.ts';

test('detectRedFlags catches urgent pediatric symptoms', () => {
  assert.equal(detectRedFlags('My baby has trouble breathing').isRedFlag, true);
  assert.equal(detectRedFlags('There is blood in stool today').isRedFlag, true);
  assert.equal(detectRedFlags('No wet diaper since morning').isRedFlag, true);
  assert.equal(detectRedFlags('Fever in newborn of 10 days old').isRedFlag, true);
});

test('detectRedFlags allows routine feeding questions', () => {
  assert.equal(detectRedFlags('How to make ragi malt for 6 month baby?').isRedFlag, false);
  assert.equal(detectRedFlags('Is paladai good for expressed milk?').isRedFlag, false);
  assert.equal(detectRedFlags('My baby is cluster feeding at night').isRedFlag, false);
});
