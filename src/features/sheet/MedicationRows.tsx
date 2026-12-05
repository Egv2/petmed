import { Pencil, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { buildCheckKey, getActiveDays, getSlotsForTiming } from '@/core/medications';
import type { Medication, SheetDay } from '@/core/types';
import { UNTIL_FINISHED } from '@/core/types';
import { cx } from '@/components/ui/cx';
import { MAX_REVEAL_STEPS, REVEAL_STEP_MS } from '@/hooks/useRevealedRows';

import { CheckCell } from './CheckCell';

interface MedicationRowsProps {
  medication: Medication;
  days: readonly SheetDay[];
  totalDays: number;
  checkedBoxes: Record<string, true>;
  categoryCell: ReactNode;
  startsNewCategory: boolean;
  revealIndex: number | undefined;
  onToggleCheck: (key: string) => void;
  onEdit: (medication: Medication) => void;
  onRemove: (medication: Medication) => void;
}

export function MedicationRows({
  medication,
  days,
  totalDays,
  checkedBoxes,
  categoryCell,
  startsNewCategory,
  revealIndex,
  onToggleCheck,
  onEdit,
  onRemove,
}: MedicationRowsProps) {
  const { t } = useTranslation();
  const slots = getSlotsForTiming(medication.timing);
  const activeDays = getActiveDays(medication, totalDays);
  const durationLabel =
    medication.duration === UNTIL_FINISHED
      ? t('durations.untilFinished')
      : t('durations.days', { count: medication.duration });

  return slots.map((slot, slotIndex) => (
    <tr
      key={slot}
      className={cx(
        'group',
        slotIndex === 0 && startsNewCategory && 'border-t-2 border-t-ink',
        revealIndex !== undefined && 'row-reveal',
      )}
      style={
        revealIndex === undefined
          ? undefined
          : { animationDelay: `${Math.min(revealIndex, MAX_REVEAL_STEPS) * REVEAL_STEP_MS}ms` }
      }
    >
      {slotIndex === 0 && categoryCell}

      {slotIndex === 0 && (
        <>
          <td
            rowSpan={slots.length}
            className="border border-ink px-2 py-1.5 text-left align-middle relative"
          >
            <div className="font-bold text-ink pr-10">{medication.name}</div>
            <div className="text-[10px] text-ink-soft">({durationLabel})</div>
            <div className="no-print absolute top-1 right-1 flex gap-0.5 rounded-md bg-surface/95 transition-opacity duration-150 fine:opacity-0 fine:group-hover:opacity-100 fine:group-focus-within:opacity-100">
              <button
                type="button"
                onClick={() => onEdit(medication)}
                title={t('sheet.edit')}
                aria-label={t('sheet.edit')}
                className="press p-1 text-ink-faint hover:text-ink rounded hover:bg-field-hover"
              >
                <Pencil className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onRemove(medication)}
                title={t('sheet.delete')}
                aria-label={t('sheet.delete')}
                className="press p-1 text-ink-faint hover:text-danger rounded hover:bg-danger/10"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </td>
          <td
            rowSpan={slots.length}
            className="border border-ink px-2 py-1.5 text-left text-ink align-middle"
          >
            {medication.dose}
          </td>
        </>
      )}

      <td className="border border-ink px-1.5 py-1.5 text-center font-semibold text-[11px] bg-field/60">
        {t(`slots.${slot}`)}
      </td>

      {days.map((day) => {
        if (day.index > activeDays) {
          return <td key={day.index} className="border border-ink disabled-cell" />;
        }
        const checkKey = buildCheckKey(medication.id, slotIndex, day.index);
        return (
          <CheckCell
            key={day.index}
            checked={Boolean(checkedBoxes[checkKey])}
            onToggle={() => onToggleCheck(checkKey)}
          />
        );
      })}
    </tr>
  ));
}
