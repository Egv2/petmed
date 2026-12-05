import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

import type { Toast, ToastType } from '@/hooks/useToasts';

import { cx } from './cx';

const TONES: Record<ToastType, string> = {
  success: 'bg-success text-white',
  error: 'bg-danger text-white',
  info: 'bg-ink text-white',
};

function ToastIcon({ type }: { type: ToastType }) {
  const className = 'size-4 shrink-0';
  if (type === 'success') return <CheckCircle2 className={className} />;
  if (type === 'error') return <AlertCircle className={className} />;
  return <Info className={className} />;
}

export function ToastViewport({ toasts }: { toasts: readonly Toast[] }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-4 right-4 left-4 sm:left-auto z-50 flex flex-col items-end gap-2 pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          data-leaving={toast.leaving}
          className={cx(
            'toast pointer-events-auto flex max-w-sm items-center gap-2 px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium',
            TONES[toast.type],
          )}
        >
          <ToastIcon type={toast.type} />
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
