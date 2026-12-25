import assert from 'node:assert/strict';
import test from 'node:test';

import { APP_TOUR_BY_LANG } from './app-tour.ts';

const LANGUAGES = ['en', 'ta', 'te', 'kn', 'ml', 'hi', 'bn', 'mr'] as const;

test('APP_TOUR_BY_LANG covers all 8 supported languages with 6 steps', () => {
  for (const code of LANGUAGES) {
    const tour = APP_TOUR_BY_LANG[code];
    assert.ok(tour, `Missing tour for ${code}`);
    assert.equal(tour.steps.length, 6, `Expected 6 steps for ${code}`);
    assert.ok(tour.next.length > 0);
    assert.ok(tour.back.length > 0);
    assert.ok(tour.skip.length > 0);
    assert.ok(tour.finish.length > 0);
    assert.ok(tour.stepOf(1, 6).includes('1'));
  }
});

test('English tour copy contains no Hindi words', () => {
  const enText = JSON.stringify(APP_TOUR_BY_LANG.en).toLowerCase();
  const forbidden = ['poshan', 'didi', 'mumma', 'beta', 'paladai', 'katori', 'khichdi', 'dahi', 'ghutti'];
  for (const word of forbidden) {
    assert.equal(enText.includes(word), false, `Found forbidden word "${word}" in English tour`);
  }
});
