import type { Toast } from '../hooks/useToast.ts';

/** Where toasts appear; announced politely to screen readers. */
export function ToastRegion({ toast }: { toast: Toast | null }) {
  return (
    <div className="toast-region" aria-live="polite">
      {toast !== null && (
        <div key={toast.id} className="toast">
          {toast.text}
        </div>
      )}
    </div>
  );
}
