import { useCallback, useState } from 'react';

export interface ConfirmRequest {
  title: string;
  message: string;
  details?: readonly string[];
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

export function useConfirmDialog() {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const askConfirmation = useCallback((next: ConfirmRequest) => {
    setRequest(next);
    setIsOpen(true);
  }, []);
  const dismiss = useCallback(() => setIsOpen(false), []);
  const confirm = useCallback(() => {
    request?.onConfirm();
    setIsOpen(false);
  }, [request]);

  return { request, isOpen, askConfirmation, dismiss, confirm };
}
