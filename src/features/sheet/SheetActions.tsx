import { ChevronLeft, ChevronRight, FlaskConical, Printer, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { cx } from '@/components/ui/cx';
import {
  toolbarButtonClass,
  toolbarCollapsibleClass,
  toolbarDangerButtonClass,
  toolbarPrimaryButtonClass,
} from '@/components/ui/styles';

interface SheetActionsProps {
  hasMedications: boolean;
  canReset: boolean;
  periodNumber: number;
  periodCount: number;
  onPreviousPeriod: () => void;
  onNextPeriod: () => void;
  onLoadSample: () => void;
  onClear: () => void;
  onPrint: () => void;
}

const stepButtonClass =
  'press grid h-full w-9 place-items-center text-ink hover:bg-accent-soft disabled:opacity-40 disabled:hover:bg-transparent';

export function SheetActions({
  hasMedications,
  canReset,
  periodNumber,
  periodCount,
  onPreviousPeriod,
  onNextPeriod,
  onLoadSample,
  onClear,
  onPrint,
}: SheetActionsProps) {
  const { t } = useTranslation();
  const hasPrevious = periodNumber > 1;
  const hasNext = periodNumber < periodCount;

  return (
    <div className="flex shrink-0 items-center gap-2">
      <div className="inline-flex h-9 shrink-0 items-stretch overflow-hidden rounded-xl border border-line-strong bg-surface">
        <button
          type="button"
          onClick={onPreviousPeriod}
          disabled={!hasPrevious}
          title={t('sheet.previousPeriodHint')}
          aria-label={t('sheet.previousPeriod')}
          className={stepButtonClass}
        >
          <ChevronLeft className="size-4" />
        </button>
        <span
          aria-live="polite"
          className="grid min-w-24 place-items-center border-x border-line px-3 text-xs font-semibold tabular-nums text-ink whitespace-nowrap"
        >
          {t('sheet.periodIndicator', { current: periodNumber, total: periodCount })}
        </span>
        <button
          type="button"
          onClick={onNextPeriod}
          disabled={!hasNext && !hasMedications}
          title={hasNext ? t('sheet.nextPeriodExistingHint') : t('sheet.nextPeriodHint')}
          aria-label={t('sheet.nextPeriod')}
          className={stepButtonClass}
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
      <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-line" />
      <button
        type="button"
        onClick={onLoadSample}
        title={t('sheet.sample')}
        aria-label={t('sheet.sample')}
        className={cx(toolbarButtonClass, toolbarCollapsibleClass)}
      >
        <FlaskConical className="size-3.5" />
        <span className="hidden @4xl:inline">{t('sheet.sample')}</span>
      </button>
      <button
        type="button"
        onClick={onClear}
        disabled={!canReset}
        title={t('sheet.clear')}
        aria-label={t('sheet.clear')}
        className={cx(toolbarDangerButtonClass, toolbarCollapsibleClass)}
      >
        <Trash2 className="size-3.5" />
        <span className="hidden @4xl:inline">{t('sheet.clear')}</span>
      </button>
      <button type="button" onClick={onPrint} className={toolbarPrimaryButtonClass}>
        <Printer className="size-4" />
        <span>{t('sheet.print')}</span>
      </button>
    </div>
  );
}
