/**
 * The slice of the Web Storage API persistence needs, so tests can pass an
 * in-memory map and the browser can pass localStorage.
 */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Every key this app writes starts with this prefix. On GitHub Pages all of
 * a user's project sites share one origin (<user>.github.io), and with it
 * one localStorage: unprefixed keys could collide with another app's.
 */
export const KEY_PREFIX = 'bozo-placar:';

export function memoryStore(initial: Record<string, string> = {}): KeyValueStore {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

/**
 * localStorage when the browser allows it, an in-memory store otherwise
 * (storage disabled, some private modes): the game still works, it just
 * is not kept across reloads.
 */
export function browserStore(): { store: KeyValueStore; persistent: boolean } {
  try {
    const storage = globalThis.localStorage;
    const probe = `${KEY_PREFIX}probe`;
    storage.setItem(probe, probe);
    storage.removeItem(probe);
    return { store: storage, persistent: true };
  } catch {
    return { store: memoryStore(), persistent: false };
  }
}
