import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { UNTIL_FINISHED } from '@/core/types';

import type { QueuedMedication } from './useSmartFill';

interface DetectedQueueProps {
  queue: readonly QueuedMedication[];
  onAddAll: () => void;
  onSelect: (item: QueuedMedication) => void;
  onRemove: (key: string) => void;
}

export function DetectedQueue({ queue, onAddAll, onSelect, onRemove }: DetectedQueueProps) {
  const { t } = useTranslation();

  return (
    <div className="mt-4 pt-4 border-t border-line">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-ink">
          {t('smartFill.queueTitle', { total: queue.length })}
        </span>
        <button
          type="button"
          onClick={onAddAll}
          className="press text-xs font-semibold text-accent underline underline-offset-2 hover:text-accent-strong"
        >
          {t('smartFill.addAll')}
        </button>
      </div>
      <div className="flex flex-col gap-1.5 max-h-44 overflow-y-auto">
        {queue.map((item) => (
          <div
            key={item.key}
            className="flex items-center gap-1 pl-3 pr-1 py-1 rounded-xl border border-line bg-field hover:bg-field-hover transition-colors duration-150"
          >
            <button
              type="button"
              onClick={() => onSelect(item)}
              className="flex-1 text-left min-w-0 py-1"
            >
              <div className="text-xs font-semibold text-ink truncate">{item.draft.name}</div>
              <div className="text-[11px] text-ink-faint truncate">
                {item.draft.dose} ·{' '}
                {item.draft.duration === UNTIL_FINISHED
                  ? t('durations.untilFinished')
                  : t('durations.days', { count: item.draft.duration })}
              </div>
            </button>
            <button
              type="button"
              onClick={() => onRemove(item.key)}
              className="press p-1.5 text-ink-faint hover:text-danger rounded-lg"
              aria-label={t('smartFill.removeFromQueue')}
              title={t('smartFill.removeFromQueue')}
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
