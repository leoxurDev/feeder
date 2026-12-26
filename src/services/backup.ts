import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { CURRENT_SCHEMA_VERSION, DEFAULT_SETTINGS } from '@/services/storage';
import type { AppDataBackup, FeedLog } from '@/types/models';
import { toLocalDateKey } from '@/utils/baby-age';
import {
  buildFeedsCsvPure,
  escapeCsvCell,
  MAX_BACKUP_BYTES,
  validateBackupJsonWithDefaults,
} from '@/utils/backup-validation';

export { escapeCsvCell, MAX_BACKUP_BYTES };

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
    setTimeout(() => URL.revokeObjectURL(url), 1000);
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
  const fileName = `nourish-backup-${dateStamp}.json`;
  const payload = JSON.stringify({ ...backup, schemaVersion: CURRENT_SCHEMA_VERSION }, null, 2);
  return shareTextFile(fileName, payload, 'application/json');
}

export function buildFeedsCsv(feedLogs: FeedLog[]): string {
  return buildFeedsCsvPure(feedLogs);
}

export async function exportFeedsCsv(feedLogs: FeedLog[]): Promise<boolean> {
  const dateStamp = toLocalDateKey(new Date());
  const fileName = `nourish-feeds-${dateStamp}.csv`;
  return shareTextFile(fileName, buildFeedsCsv(feedLogs), 'text/csv');
}

export function validateBackupJson(rawText: string): AppDataBackup {
  return validateBackupJsonWithDefaults(rawText, DEFAULT_SETTINGS, CURRENT_SCHEMA_VERSION);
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
  if (typeof asset.size === 'number' && asset.size > MAX_BACKUP_BYTES) {
    throw new Error('Backup file is too large (max 5 MB).');
  }

  let content = '';
  if (Platform.OS === 'web' && asset.file) {
    if (asset.file.size > MAX_BACKUP_BYTES) {
      throw new Error('Backup file is too large (max 5 MB).');
    }
    content = await asset.file.text();
  } else {
    const file = new File(asset.uri);
    if (typeof file.size === 'number' && file.size > MAX_BACKUP_BYTES) {
      throw new Error('Backup file is too large (max 5 MB).');
    }
    content = await file.text();
  }

  return validateBackupJson(content);
}
