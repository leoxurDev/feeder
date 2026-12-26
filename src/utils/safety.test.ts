import assert from 'node:assert/strict';
import test from 'node:test';

import { detectRedFlags } from './safety.ts';

test('detectRedFlags catches urgent pediatric symptoms', () => {
  assert.equal(detectRedFlags('My baby has trouble breathing').isRedFlag, true);
  assert.equal(detectRedFlags('There is blood in stool today').isRedFlag, true);
  assert.equal(detectRedFlags('No wet diaper since morning').isRedFlag, true);
  assert.equal(detectRedFlags('Fever in newborn of 10 days old').isRedFlag, true);
  assert.equal(detectRedFlags('My 3-week-old has fever 101F').isRedFlag, true);
  assert.equal(detectRedFlags('Lips swelling and hives after egg').isRedFlag, true);
  assert.equal(detectRedFlags('Baby has yellow skin and pale stool').isRedFlag, true);
  assert.equal(detectRedFlags('குழந்தைக்கு மூச்சு திணறுகிறது').isRedFlag, true);
  assert.equal(detectRedFlags('बच्चे को तेज बुखार है').isRedFlag, true);
});

test('detectRedFlags allows routine feeding and kitchen safety-tip prompts', () => {
  assert.equal(detectRedFlags('How to make ragi malt for 6 month baby?').isRedFlag, false);
  assert.equal(detectRedFlags('Is paladai good for expressed milk?').isRedFlag, false);
  assert.equal(detectRedFlags('My baby is cluster feeding at night').isRedFlag, false);
  assert.equal(
    detectRedFlags('Suggest South Indian baby recipe with choking safety tips and iron').isRedFlag,
    false
  );
  assert.equal(detectRedFlags('When is honey safe for babies?').isRedFlag, false);
});
