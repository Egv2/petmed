import { useTranslation } from 'react-i18next';

import { cx } from '@/components/ui/cx';
import { toolbarToggleClass } from '@/components/ui/styles';
import { EXTRA_BLANK_ROW_OPTIONS } from '@/core/constants';

interface SheetOptionsProps {
  showNotesBox: boolean;
  extraBlankRows: number;
  onShowNotesBoxChange: (value: boolean) => void;
  onExtraBlankRowsChange: (value: number) => void;
}

export function SheetOptions({
  showNotesBox,
  extraBlankRows,
  onShowNotesBoxChange,
  onExtraBlankRowsChange,
}: SheetOptionsProps) {
  const { t } = useTranslation();

  return (
    <div className="flex shrink-0 items-center gap-3">
      <button
        type="button"
        aria-pressed={showNotesBox}
        onClick={() => onShowNotesBoxChange(!showNotesBox)}
        className={toolbarToggleClass(showNotesBox)}
      >
        {t('sheet.notesToggle')}
      </button>
      <div role="group" aria-label={t('sheet.extraRows')} className="flex items-center gap-2">
        <span className="text-xs font-semibold text-ink-soft whitespace-nowrap">
          {t('sheet.extraRows')}
        </span>
        <div className="inline-flex h-9 items-center rounded-xl bg-field p-0.5">
          {EXTRA_BLANK_ROW_OPTIONS.map((count) => (
            <button
              key={count}
              type="button"
              aria-pressed={extraBlankRows === count}
              onClick={() => onExtraBlankRowsChange(count)}
              className={cx(
                'press size-8 rounded-[10px] text-xs font-semibold tabular-nums',
                extraBlankRows === count
                  ? 'bg-accent text-on-accent'
                  : 'text-ink-soft hover:bg-field-hover hover:text-ink',
              )}
            >
              {count}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
