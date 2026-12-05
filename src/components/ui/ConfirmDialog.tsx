import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import type { ConfirmRequest } from '@/hooks/useConfirmDialog';

import { dangerSolidButtonClass, primaryButtonClass, secondaryButtonClass } from './styles';

interface ConfirmDialogProps {
  request: ConfirmRequest;
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ request, open, onConfirm, onCancel }: ConfirmDialogProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
      className="dialog no-print m-auto w-[calc(100%-2rem)] max-w-sm bg-transparent p-0 text-ink"
    >
      <div className="bg-surface rounded-2xl border border-line shadow-xl p-6">
        <h3 id="confirm-title" className="text-base font-bold">
          {request.title}
        </h3>
        <p className="text-sm text-ink-soft mt-2 leading-relaxed">{request.message}</p>
        {request.details?.map((line) => (
          <p key={line} className="text-sm font-medium text-ink mt-1.5">
            {line}
          </p>
        ))}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className={`${secondaryButtonClass} text-sm`}>
            {t('confirm.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={request.destructive ? dangerSolidButtonClass : primaryButtonClass}
          >
            {request.confirmLabel ?? t('confirm.defaultConfirm')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
