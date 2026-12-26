import * as SecureStore from 'expo-secure-store';

const GEMINI_KEY_NAME = 'poshan_gemini_api_key';

export async function getGeminiApiKey(): Promise<string> {
  try {
    const stored = await SecureStore.getItemAsync(GEMINI_KEY_NAME);
    if (stored && stored.trim().length > 0) {
      return stored.trim();
    }
  } catch {
    // Fall back to optional local env var
  }
  return (process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '').trim();
}

export async function saveGeminiApiKey(key: string): Promise<boolean> {
  try {
    const trimmed = key.trim();
    if (!trimmed) {
      await SecureStore.deleteItemAsync(GEMINI_KEY_NAME);
    } else {
      await SecureStore.setItemAsync(GEMINI_KEY_NAME, trimmed);
    }
    return true;
  } catch {
    return false;
  }
}

export async function clearGeminiApiKey(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(GEMINI_KEY_NAME);
  } catch {
    // Ignore errors
  }
}

export async function hasStoredUserKey(): Promise<boolean> {
  try {
    const stored = await SecureStore.getItemAsync(GEMINI_KEY_NAME);
    return !!(stored && stored.trim().length > 0);
  } catch {
    return false;
  }
}

export async function getGeminiKeySource(): Promise<'user' | 'env' | 'none'> {
  if (await hasStoredUserKey()) return 'user';
  if ((process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '').trim().length > 0) return 'env';
  return 'none';
}
