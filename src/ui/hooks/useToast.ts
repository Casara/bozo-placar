import { useCallback, useEffect, useState } from 'react';

export interface Toast {
  /** Changes on every message, so the same text shown twice animates again. */
  id: number;
  text: string;
}

/** A short message that hides itself after a few seconds. */
export function useToast(duration = 4000): [Toast | null, (text: string | null) => void] {
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    if (toast === null) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, duration);
    return () => clearTimeout(timer);
  }, [toast, duration]);

  const show = useCallback((text: string | null) => {
    setToast(text === null ? null : { id: Date.now(), text });
  }, []);
  return [toast, show];
}
