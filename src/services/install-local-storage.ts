import 'expo-sqlite/localStorage/install';

/** Native: installs SQLite-backed globalThis.localStorage for iOS & Android. */
export function ensureLocalStorage(): void {
  // Side-effect import above installs the polyfill once on native platforms.
}
