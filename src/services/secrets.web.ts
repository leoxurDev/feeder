const GEMINI_KEY_NAME = 'poshan_gemini_api_key_web';

function getBrowserStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export async function getGeminiApiKey(): Promise<string> {
  try {
    const stored = getBrowserStorage()?.getItem(GEMINI_KEY_NAME);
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
    const store = getBrowserStorage();
    if (!store) return false;
    const trimmed = key.trim();
    if (!trimmed) {
      store.removeItem(GEMINI_KEY_NAME);
    } else {
      store.setItem(GEMINI_KEY_NAME, trimmed);
    }
    return true;
  } catch {
    return false;
  }
}

export async function clearGeminiApiKey(): Promise<void> {
  try {
    getBrowserStorage()?.removeItem(GEMINI_KEY_NAME);
  } catch {
    // Ignore errors
  }
}

export async function hasStoredUserKey(): Promise<boolean> {
  try {
    const stored = getBrowserStorage()?.getItem(GEMINI_KEY_NAME);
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
