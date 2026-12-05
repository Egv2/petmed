import { useTranslation } from 'react-i18next';

import { choiceButtonClass } from '@/components/ui/styles';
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
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <button
        type="button"
        aria-pressed={showNotesBox}
        onClick={() => onShowNotesBoxChange(!showNotesBox)}
        className={choiceButtonClass(showNotesBox)}
      >
        {t('sheet.notesToggle')}
      </button>
      <div role="group" aria-label={t('sheet.extraRows')} className="flex items-center gap-1.5">
        <span className="text-xs font-semibold text-ink-soft mr-0.5">{t('sheet.extraRows')}</span>
        {EXTRA_BLANK_ROW_OPTIONS.map((count) => (
          <button
            key={count}
            type="button"
            aria-pressed={extraBlankRows === count}
            onClick={() => onExtraBlankRowsChange(count)}
            className={`${choiceButtonClass(extraBlankRows === count)} size-8 px-0! text-center`}
          >
            {count}
          </button>
        ))}
      </div>
    </div>
  );
}
