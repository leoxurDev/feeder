import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { CURRENT_SCHEMA_VERSION, DEFAULT_SETTINGS } from '@/services/storage';
import type { AppDataBackup, FeedLog } from '@/types/models';
import { toLocalDateKey } from '@/utils/baby-age';

async function shareTextFile(fileName: string, content: string, mimeType: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return true;
  }

  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  await file.write(content);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(file.uri, {
    mimeType,
    dialogTitle: `Share ${fileName}`,
  });
  return true;
}

export async function exportJsonBackup(backup: AppDataBackup): Promise<boolean> {
  const dateStamp = toLocalDateKey(new Date());
  const fileName = `poshan-backup-${dateStamp}.json`;
  const payload = JSON.stringify({ ...backup, schemaVersion: CURRENT_SCHEMA_VERSION }, null, 2);
  return shareTextFile(fileName, payload, 'application/json');
}

function escapeCsvCell(value: string | number | boolean | undefined): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildFeedsCsv(feedLogs: FeedLog[]): string {
  const header = [
    'Date',
    'Start Time',
    'Type',
    'Utensil',
    'Left (min)',
    'Right (min)',
    'Last Side',
    'Volume (ml)',
    'Burped',
    'Spit Up',
    'Mood',
    'Note',
  ].join(',');

  const sorted = [...feedLogs].sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
  );

  const rows = sorted.map((log) => {
    const start = new Date(log.startedAt);
    return [
      toLocalDateKey(start),
      start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      log.type,
      log.utensil,
      (log.leftSeconds / 60).toFixed(1),
      (log.rightSeconds / 60).toFixed(1),
      log.lastSide ?? '',
      log.volumeMl ?? '',
      log.burped ? 'Yes' : 'No',
      log.spitUp,
      log.mood,
      log.note ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [header, ...rows].join('\n');
}

export async function exportFeedsCsv(feedLogs: FeedLog[]): Promise<boolean> {
  const dateStamp = toLocalDateKey(new Date());
  const fileName = `poshan-feeds-${dateStamp}.csv`;
  return shareTextFile(fileName, buildFeedsCsv(feedLogs), 'text/csv');
}

export function validateBackupJson(rawText: string): AppDataBackup {
  const parsed = JSON.parse(rawText) as Partial<AppDataBackup>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup file format.');
  }
  if (!Array.isArray(parsed.feedLogs) || !Array.isArray(parsed.diaperLogs)) {
    throw new Error('This file does not look like a Nourish backup (missing feed/diaper logs).');
  }

  return {
    schemaVersion: typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : CURRENT_SCHEMA_VERSION,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    appName: 'Nourish',
    profile: parsed.profile ?? null,
    feedLogs: parsed.feedLogs,
    diaperLogs: parsed.diaperLogs,
    growthLogs: Array.isArray(parsed.growthLogs) ? parsed.growthLogs : [],
    mealLogs: Array.isArray(parsed.mealLogs) ? parsed.mealLogs : [],
    triedFoods: parsed.triedFoods && typeof parsed.triedFoods === 'object' ? parsed.triedFoods : {},
    checklists: parsed.checklists && typeof parsed.checklists === 'object' ? parsed.checklists : {},
    chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
    settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    bookmarkedGuideIds: Array.isArray(parsed.bookmarkedGuideIds) ? parsed.bookmarkedGuideIds : [],
  };
}

export async function pickAndReadBackupJson(): Promise<AppDataBackup | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets?.[0]) {
    return null;
  }

  const asset = result.assets[0];
  let content = '';
  if (Platform.OS === 'web' && asset.file) {
    content = await asset.file.text();
  } else {
    const file = new File(asset.uri);
    content = await file.text();
  }

  return validateBackupJson(content);
}
