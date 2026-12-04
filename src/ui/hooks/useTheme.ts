import { useCallback, useEffect, useState } from 'react';

import type { KeyValueStore } from '../../storage/store.ts';
import {
  loadThemePreference,
  resolveTheme,
  saveThemePreference,
  type ThemePreference,
} from '../../storage/theme.ts';

const darkQuery = '(prefers-color-scheme: dark)';

function prefersDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia(darkQuery).matches;
}

/**
 * Applies the theme to <html data-theme> and <meta name="theme-color">,
 * follows OS changes while the preference is "system", and persists the
 * choice. Switching never touches game state.
 */
export function useTheme(store: KeyValueStore) {
  const [preference, setPreference] = useState<ThemePreference>(() => loadThemePreference(store));
  const [systemDark, setSystemDark] = useState(prefersDark);

  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const query = matchMedia(darkQuery);
    const onChange = () => { setSystemDark(query.matches); };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const theme = resolveTheme(preference, systemDark);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const brand = getComputedStyle(document.documentElement).getPropertyValue('--color-brand').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', brand);
  }, [theme]);

  const choose = useCallback(
    (next: ThemePreference) => {
      setPreference(next);
      saveThemePreference(store, next);
    },
    [store],
  );

  // The first tap must visibly change the screen, so from "system" it goes
  // to the opposite of the OS theme, then to the OS theme fixed, then back
  // to following the system: system(light) → dark → light → system.
  const cycle = useCallback(() => {
    const systemTheme = systemDark ? 'dark' : 'light';
    const opposite = systemDark ? 'light' : 'dark';
    const next = preference === 'system' ? opposite : preference === opposite ? systemTheme : 'system';
    choose(next);
  }, [choose, preference, systemDark]);

  return { preference, theme, choose, cycle };
}
