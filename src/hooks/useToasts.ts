import { useCallback, useState } from 'react';

import { MAX_TOASTS, TOAST_DURATION_MS, TOAST_EXIT_MS } from '@/core/constants';
import { createId } from '@/core/id';

export type ToastType = 'info' | 'success' | 'error';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  leaving: boolean;
}

export type PushToast = (message: string, type?: ToastType) => void;

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const pushToast = useCallback<PushToast>((message, type = 'info') => {
    const id = createId();
    setToasts((previous) => {
      if (previous.some((toast) => toast.message === message && !toast.leaving)) return previous;
      return [...previous, { id, message, type, leaving: false }].slice(-MAX_TOASTS);
    });
    setTimeout(() => {
      setToasts((previous) =>
        previous.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)),
      );
      setTimeout(() => {
        setToasts((previous) => previous.filter((toast) => toast.id !== id));
      }, TOAST_EXIT_MS);
    }, TOAST_DURATION_MS);
  }, []);

  return { toasts, pushToast };
}
