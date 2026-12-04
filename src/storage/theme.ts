import { KEY_PREFIX, type KeyValueStore } from './store.ts';

export type ThemePreference = 'light' | 'dark' | 'system';
export type Theme = 'light' | 'dark';

/**
 * Also read by the inline script in index.html, which applies the theme
 * before the first paint: keep the two in step.
 */
export const THEME_KEY = `${KEY_PREFIX}theme`;

export const THEME_PREFERENCES: readonly ThemePreference[] = ['light', 'dark', 'system'];

export function loadThemePreference(store: KeyValueStore): ThemePreference {
  try {
    const value = store.getItem(THEME_KEY);
    return THEME_PREFERENCES.includes(value as ThemePreference) ? (value as ThemePreference) : 'system';
  } catch {
    return 'system';
  }
}

export function saveThemePreference(store: KeyValueStore, preference: ThemePreference): void {
  try {
    store.setItem(THEME_KEY, preference);
  } catch {
    // The choice still applies for this session.
  }
}

/**
 * The theme to show. "system" follows the OS, and falls back to light when
 * the OS states no preference (prefersDark is false then).
 */
export function resolveTheme(preference: ThemePreference, prefersDark: boolean): Theme {
  if (preference === 'system') return prefersDark ? 'dark' : 'light';
  return preference;
}
