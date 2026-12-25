/** Web: browser already provides native window.localStorage — skip expo-sqlite WASM worker. */
export function ensureLocalStorage(): void {
  // No-op on web and SSR.
}
