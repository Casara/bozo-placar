import { useCallback, useEffect, useState } from 'react';

/** Chromium's install event; not in the DOM typings. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// Chromium may fire beforeinstallprompt before React mounts, so the event is
// caught at module load (this module is imported before the first render)
// and kept here for the hook to pick up.
let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => {
  listeners.forEach((listener) => {
    listener();
  });
};

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    // Keep the browser's own mini-infobar away: the app offers its own button.
    event.preventDefault();
    deferred = event as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

function isStandalone(): boolean {
  return (
    matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIOS(): boolean {
  // iPadOS reports itself as a Mac; touch support gives it away.
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export type InstallOption =
  /** Chromium offered installation: show a button that opens its dialog. */
  | 'prompt'
  /** iOS never prompts: explain Share → Add to Home Screen. */
  | 'ios-instructions'
  /** Installed already, or the browser offers nothing scriptable. */
  | 'none';

/**
 * Whether and how the app can offer its own installation. Browsers decide
 * by themselves if and when to suggest installing a PWA (Safari never
 * does), so the setup screen offers it explicitly.
 */
export function useInstallPrompt() {
  const [, rerender] = useState(0);

  useEffect(() => {
    const listener = () => {
      rerender((n) => n + 1);
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const install = useCallback(async () => {
    const event = deferred;
    if (event === null) return;
    await event.prompt();
    // The event can only be used once, whatever the user chose.
    await event.userChoice;
    deferred = null;
    notify();
  }, []);

  let option: InstallOption = 'none';
  if (!isStandalone()) {
    if (deferred !== null) option = 'prompt';
    else if (isIOS()) option = 'ios-instructions';
  }

  return { option, install };
}
