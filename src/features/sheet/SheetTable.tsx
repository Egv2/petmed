import { useTranslation } from 'react-i18next';

import { groupByCategory } from '@/core/medications';
import type { Medication, SheetDay } from '@/core/types';

import { BlankRows } from './BlankRows';
import { MedicationRows } from './MedicationRows';

interface SheetTableProps {
  medications: readonly Medication[];
  days: readonly SheetDay[];
  totalDays: number;
  checkedBoxes: Record<string, true>;
  extraBlankRows: number;
  revealedRows: ReadonlyMap<string, number>;
  onToggleCheck: (key: string) => void;
  onEdit: (medication: Medication) => void;
  onRemove: (medication: Medication) => void;
}

const HEADER_CELL_CLASS = 'border border-ink py-1.5 font-bold';

export function SheetTable({
  medications,
  days,
  totalDays,
  checkedBoxes,
  extraBlankRows,
  revealedRows,
  onToggleCheck,
  onEdit,
  onRemove,
}: SheetTableProps) {
  const { t } = useTranslation();
  const groups = groupByCategory(medications);

  return (
    <table className="print-table w-full border-collapse text-xs">
      <thead>
        <tr className="bg-accent-soft text-ink">
          <th className={`${HEADER_CELL_CLASS} px-2 text-left w-[115px]`}>
            {t('sheet.columnCategory')}
          </th>
          <th className={`${HEADER_CELL_CLASS} px-2 text-left w-[180px]`}>
            {t('sheet.columnMedication')}
          </th>
          <th className={`${HEADER_CELL_CLASS} px-2 text-left w-[140px]`}>
            {t('sheet.columnDose')}
          </th>
          <th className={`${HEADER_CELL_CLASS} px-1.5 text-center w-[52px]`}>
            <span className="sr-only">{t('sheet.columnSlot')}</span>
          </th>
          {days.map((day) => (
            <th key={day.index} className={`${HEADER_CELL_CLASS} px-1 text-center`}>
              <div>{day.dayNum}</div>
              <div className="text-[9px] font-normal text-ink-soft">
                {t('sheet.dayLabel', { index: day.index })}
              </div>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {groups.map((group, groupIndex) =>
          group.items.map((medication, itemIndex) => (
            <MedicationRows
              key={medication.id}
              medication={medication}
              days={days}
              totalDays={totalDays}
              checkedBoxes={checkedBoxes}
              revealIndex={revealedRows.get(medication.id)}
              startsNewCategory={itemIndex === 0 && groupIndex > 0}
              categoryCell={
                itemIndex === 0 ? (
                  <td
                    rowSpan={group.totalRows}
                    className="category-cell border border-ink px-2 py-1.5 text-left font-bold bg-spark-soft align-middle"
                  >
                    {t(`categories.${group.category}`)}
                  </td>
                ) : null
              }
              onToggleCheck={onToggleCheck}
              onEdit={onEdit}
              onRemove={onRemove}
            />
          )),
        )}
        <BlankRows count={extraBlankRows} days={days} followsMedications={medications.length > 0} />
      </tbody>
    </table>
  );
}
