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
  const store = getBrowserStorage();
  const stored = store?.getItem(GEMINI_KEY_NAME);
  if (stored && stored.trim().length > 0) {
    return stored.trim();
  }
  return (process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '').trim();
}

export async function saveGeminiApiKey(key: string): Promise<boolean> {
  const store = getBrowserStorage();
  if (!store) return false;
  const trimmed = key.trim();
  if (!trimmed) {
    store.removeItem(GEMINI_KEY_NAME);
  } else {
    store.setItem(GEMINI_KEY_NAME, trimmed);
  }
  return true;
}

export async function clearGeminiApiKey(): Promise<void> {
  getBrowserStorage()?.removeItem(GEMINI_KEY_NAME);
}

export async function hasStoredUserKey(): Promise<boolean> {
  const stored = getBrowserStorage()?.getItem(GEMINI_KEY_NAME);
  return !!(stored && stored.trim().length > 0);
}
