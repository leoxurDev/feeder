import assert from 'node:assert/strict';
import test from 'node:test';

import type { AppSettings, FeedLog } from '../types/models.ts';
import {
  buildFeedsCsvPure,
  escapeCsvCell,
  MAX_BACKUP_BYTES,
  stripDangerousKeys,
  validateBackupJsonWithDefaults,
} from './backup-validation.ts';

const TEST_DEFAULTS: AppSettings = {
  themeMode: 'system',
  volumeUnit: 'ml',
  language: 'en',
  feedRemindersEnabled: false,
  vitD3ReminderEnabled: false,
  vitD3ReminderHour: 9,
  vitD3ReminderMinute: 0,
  geminiModelId: 'gemini-3.5-flash-lite',
  isDemoDataLoaded: false,
  hasCompletedTour: false,
  diaperTrackingEnabled: true,
  vaccineTrackingEnabled: true,
  vaccineRemindersEnabled: false,
  widgetPrefs: [],
};

test('validateBackupJsonWithDefaults preserves and validates vaccineRecords (QA-1)', () => {
  const payload = JSON.stringify({
    schemaVersion: 1,
    exportedAt: '2026-12-20T08:00:00.000Z',
    appName: 'Nourish',
    profile: {
      id: 'b1',
      name: 'Diya',
      dob: '2026-10-01',
      gender: 'girl',
      birthWeightKg: 3.1,
      primaryFeedMode: 'breast',
      dietPreference: 'veg',
      createdAt: '2026-10-01T00:00:00.000Z',
      updatedAt: '2026-10-01T00:00:00.000Z',
    },
    feedLogs: [],
    diaperLogs: [],
    vaccineRecords: {
      bcg_0: { vaccineId: 'bcg_0', givenDate: '2026-10-01', clinicNote: 'Hospital' },
      bad_date: { vaccineId: 'bad_date', givenDate: '2026-02-31' },
    },
  });

  const result = validateBackupJsonWithDefaults(payload, TEST_DEFAULTS, 1);
  assert.deepEqual(Object.keys(result.vaccineRecords ?? {}), ['bcg_0']);
  assert.equal(result.vaccineRecords?.bcg_0.givenDate, '2026-10-01');
  assert.equal(result.vaccineRecords?.bcg_0.clinicNote, 'Hospital');
});

test('validateBackupJsonWithDefaults rejects oversize files, strips __proto__, and sorts growthLogs (QA-2/QA-13)', () => {
  const huge = 'a'.repeat(MAX_BACKUP_BYTES + 1);
  assert.throws(() => validateBackupJsonWithDefaults(huge, TEST_DEFAULTS), /too large/i);

  const polluted = '{"feedLogs":[],"diaperLogs":[],"__proto__":{"polluted":true},"growthLogs":[{"id":"g2","date":"2026-11-01","weightKg":4.1},{"id":"g1","date":"2026-10-01","weightKg":3.2}],"settings":{"themeMode":"invalid","geminiModelId":"bad/model?key=x","__proto__":{"x":1}}}';
  const result = validateBackupJsonWithDefaults(polluted, TEST_DEFAULTS, 1);
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(result, '__proto__'), false);
  assert.deepEqual(result.growthLogs.map((g) => g.id), ['g1', 'g2']);
  assert.equal(result.settings.themeMode, 'system');
  assert.equal(result.settings.geminiModelId, 'gemini-3.5-flash-lite');

  const stripped = stripDangerousKeys(JSON.parse('{"ok":1,"constructor":{"bad":true},"prototype":{"bad":true}}'));
  assert.equal(Object.prototype.hasOwnProperty.call(stripped, 'constructor'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(stripped, 'prototype'), false);

  const malformed = JSON.stringify({
    feedLogs: [],
    diaperLogs: [],
    profile: { name: 'Diya', dob: '2026-01-01', birthWeightKg: 'oops', gender: 'invalid' },
    settings: { language: 'zz', vitD3ReminderHour: 99, vitD3ReminderMinute: -5, widgetPrefs: 'CRASH_ME' },
    vaccineRecords: { hepb_0: { vaccineId: 'hepb_0', givenDate: '2026-01-01', reaction: 'INVALID' } },
  });
  const sanitized = validateBackupJsonWithDefaults(malformed, TEST_DEFAULTS, 1);
  assert.equal(sanitized.profile?.birthWeightKg, 3.0);
  assert.equal(sanitized.profile?.gender, 'neutral');
  assert.equal(sanitized.settings.language, 'en');
  assert.equal(sanitized.settings.vitD3ReminderHour, 9);
  assert.equal(sanitized.settings.vitD3ReminderMinute, 0);
  assert.deepEqual(sanitized.settings.widgetPrefs, []);
  assert.equal(sanitized.vaccineRecords?.hepb_0.reaction, undefined);

  const badWidgetArray = JSON.stringify({
    feedLogs: [],
    diaperLogs: [],
    profile: { name: 'Future', dob: '2099-01-01', birthWeightKg: 3.0 },
    settings: { widgetPrefs: [null, { id: 'bad_id', enabled: true, size: 'small' }, { id: 'diapers', enabled: true, size: 'small' }] },
  });
  const sanitizedWidgets = validateBackupJsonWithDefaults(badWidgetArray, TEST_DEFAULTS, 1);
  assert.equal(sanitizedWidgets.profile, null);
  assert.deepEqual(sanitizedWidgets.settings.widgetPrefs, [
    { id: 'diapers', enabled: true, size: 'small' },
  ]);
});

test('escapeCsvCell neutralizes formula injection and quotes CR/LF/comma/quote (QA-3)', () => {
  assert.equal(escapeCsvCell('=CMD|"/C calc"!A0'), '"\'=CMD|""/C calc""!A0"');
  assert.equal(escapeCsvCell('+SUM(A1:A2)'), "'+SUM(A1:A2)");
  assert.equal(escapeCsvCell('-1+2'), "'-1+2");
  assert.equal(escapeCsvCell('@HYPERLINK("http://evil")'), '"\'@HYPERLINK(""http://evil"")"');
  assert.equal(escapeCsvCell(' =1+1'), "' =1+1");
  assert.equal(escapeCsvCell('  +cmd|"/C calc"'), '"\'  +cmd|""/C calc"""');
  assert.equal(escapeCsvCell('\t=1+1'), "'\t=1+1");
  assert.equal(escapeCsvCell('\r=1+1'), '"\'\r=1+1"');
  assert.equal(escapeCsvCell('hello\rworld'), '"hello\rworld"');
  assert.equal(escapeCsvCell('plain text'), 'plain text');
});

test('buildFeedsCsvPure handles valid and invalid timestamps safely', () => {
  const feeds: FeedLog[] = [
    {
      id: 'f1',
      type: 'formula',
      startedAt: 'not-a-date',
      endedAt: 'not-a-date',
      leftSeconds: 0,
      rightSeconds: 0,
      volumeMl: 90,
      utensil: 'bottle',
      burped: true,
      spitUp: 'none',
      mood: 'calm',
      note: '=evil()',
    },
  ];
  const csv = buildFeedsCsvPure(feeds);
  assert.ok(csv.includes("'=evil()"));
  assert.ok(csv.startsWith('Date,Start Time,Type,'));
});
