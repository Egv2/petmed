import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { formatDate, generateDays } from '@/core/dates';
import type { Medication, SheetState } from '@/core/types';
import { toSupportedLanguage } from '@/i18n/config';

import { SheetTable } from './SheetTable';

interface PrintableSheetProps {
  sheet: SheetState;
  revealedRows: ReadonlyMap<string, number>;
  onToggleCheck: (key: string) => void;
  onEdit: (medication: Medication) => void;
  onRemove: (medication: Medication) => void;
}

export function PrintableSheet({
  sheet,
  revealedRows,
  onToggleCheck,
  onEdit,
  onRemove,
}: PrintableSheetProps) {
  const { t, i18n } = useTranslation();
  const { petName, startDate, totalDays, medications, checkedBoxes, showNotesBox, extraBlankRows } =
    sheet;
  const days = useMemo(() => generateDays(startDate, totalDays), [startDate, totalDays]);
  const isEmpty = medications.length === 0 && extraBlankRows === 0;

  return (
    <div id="print-wrapper" className="overflow-x-auto pb-2">
      <div
        id="print-sheet"
        className="bg-surface rounded-2xl border border-line shadow-xs p-5 sm:p-7 min-w-[780px] text-ink"
      >
        <div className="flex items-end justify-between border-b-2 border-ink pb-3 mb-4">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight uppercase text-ink leading-tight">
              {t('sheet.documentTitle')}
            </h2>
          </div>
          <div className="text-right text-xs text-ink space-y-0.5">
            <div>
              <span className="font-semibold">{t('sheet.patientName')}</span>
              <span className="font-bold ml-1">
                {petName.trim() || '............................'}
              </span>
            </div>
            <div>
              <span className="font-semibold">{t('sheet.startLabel')}</span>
              <span className="ml-1">
                {formatDate(startDate, toSupportedLanguage(i18n.language))}
              </span>
            </div>
          </div>
        </div>

        <SheetTable
          medications={medications}
          days={days}
          totalDays={totalDays}
          checkedBoxes={checkedBoxes}
          extraBlankRows={extraBlankRows}
          revealedRows={revealedRows}
          onToggleCheck={onToggleCheck}
          onEdit={onEdit}
          onRemove={onRemove}
        />

        {isEmpty && (
          <div className="py-12 text-center border border-t-0 border-line-strong bg-field/50">
            <p className="text-sm font-semibold text-ink-soft">{t('sheet.emptyTitle')}</p>
            <p className="text-xs text-ink-faint mt-1">{t('sheet.emptyHint')}</p>
          </div>
        )}

        {showNotesBox && (
          <div className="print-keep-together mt-4 border border-dashed border-ink-faint rounded-lg p-3 bg-field/60">
            <div className="text-[10px] font-bold uppercase tracking-wide text-ink mb-2">
              {t('sheet.notesTitle')}
            </div>
            <div className="border-b border-dotted border-ink-faint h-5 mb-2" />
            <div className="border-b border-dotted border-ink-faint h-5" />
          </div>
        )}

        <div className="mt-4 pt-2 flex items-center justify-between text-[11px] text-ink-soft">
          <div>{t('sheet.footerNote')}</div>
          <div className="font-semibold text-ink shrink-0 ml-4">{t('sheet.getWell')}</div>
        </div>
      </div>
    </div>
  );
}
