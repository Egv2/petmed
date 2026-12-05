import { Loader2, Sparkles, Upload, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { cx } from '@/components/ui/cx';
import { cardClass, fieldBaseClass, primaryButtonClass } from '@/components/ui/styles';
import type { MedicationDraft } from '@/core/types';
import type { PushToast } from '@/hooks/useToasts';

import { DetectedQueue } from './DetectedQueue';
import { useSmartFill } from './useSmartFill';

interface SmartFillCardProps {
  notify: PushToast;
  onPopulate: (draft: MedicationDraft) => void;
  onAddAll: (drafts: MedicationDraft[]) => void;
}

const EXAMPLE_KEYS = ['first', 'second', 'third'] as const;

export function SmartFillCard(props: SmartFillCardProps) {
  const { t } = useTranslation();
  const smartFill = useSmartFill(props);
  const showExamples = smartFill.text === '' && smartFill.queue.length === 0;

  return (
    <div
      onDragOver={smartFill.handleDragOver}
      onDragLeave={smartFill.handleDragLeave}
      onDrop={smartFill.handleDrop}
      className={cx(
        cardClass,
        'transition-colors duration-150',
        smartFill.isDragging && 'border-accent bg-accent-soft',
      )}
    >
      <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink mb-3">
        <Sparkles className="size-4" />
        {t('smartFill.title')}
      </h2>

      <textarea
        rows={3}
        value={smartFill.text}
        onChange={(event) => smartFill.setText(event.target.value)}
        onPaste={smartFill.handlePaste}
        placeholder={t('smartFill.placeholder')}
        className={`w-full px-3 py-2 resize-none ${fieldBaseClass}`}
      />

      {showExamples && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {EXAMPLE_KEYS.map((key) => {
            const example = t(`smartFill.examples.${key}`);
            return (
              <button
                key={key}
                type="button"
                onClick={() => smartFill.setText(example)}
                className="press text-[11px] px-2.5 py-1 rounded-lg bg-field hover:bg-field-hover text-ink-soft truncate max-w-full"
              >
                {example}
              </button>
            );
          })}
        </div>
      )}

      {smartFill.image && (
        <div className="mt-3 flex items-center justify-between gap-2 bg-field border border-line rounded-xl p-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={smartFill.image.dataUrl}
              alt={t('smartFill.imageAlt')}
              className="size-10 object-cover rounded-lg border border-line shrink-0"
            />
            <p className="text-xs font-medium text-ink truncate">{smartFill.image.name}</p>
          </div>
          <button
            type="button"
            onClick={smartFill.clearImage}
            className="press p-1.5 text-ink-faint hover:text-ink rounded-lg hover:bg-field-hover"
            aria-label={t('smartFill.removeImage')}
            title={t('smartFill.removeImage')}
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        <label className="press inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-ink-soft rounded-xl border border-line hover:bg-accent-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-spark">
          <Upload className="size-3.5" />
          <span>{t('smartFill.upload')}</span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              smartFill.readImageFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </label>
        <button
          type="button"
          disabled={smartFill.isAnalyzing}
          onClick={() => void smartFill.analyze()}
          className={`${primaryButtonClass} inline-flex items-center gap-1.5`}
        >
          {smartFill.isAnalyzing ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>{t('smartFill.analyzing')}</span>
            </>
          ) : (
            <span>{t('smartFill.analyze')}</span>
          )}
        </button>
      </div>

      {smartFill.queue.length > 0 && (
        <DetectedQueue
          queue={smartFill.queue}
          onAddAll={smartFill.addAllQueued}
          onSelect={smartFill.moveQueuedToForm}
          onRemove={smartFill.removeQueued}
        />
      )}
    </div>
  );
}
