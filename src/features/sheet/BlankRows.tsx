import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';

import { BLANK_ROW_SLOTS } from '@/core/constants';
import type { SheetDay } from '@/core/types';
import { cx } from '@/components/ui/cx';

interface BlankRowsProps {
  count: number;
  days: readonly SheetDay[];
  followsMedications: boolean;
}

const SLOT_CELL_CLASS =
  'border border-ink px-1.5 py-1.5 text-center font-semibold text-[11px] bg-field/60';

function EmptyBoxCells({ days }: { days: readonly SheetDay[] }) {
  return days.map((day) => (
    <td key={day.index} className="border border-ink p-1 text-center">
      <span className="size-4 rounded-[3px] border-[1.5px] border-ink inline-block align-middle bg-surface" />
    </td>
  ));
}

export function BlankRows({ count, days, followsMedications }: BlankRowsProps) {
  const { t } = useTranslation();
  const [firstSlot, secondSlot] = BLANK_ROW_SLOTS;

  return Array.from({ length: count }, (_, index) => (
    <Fragment key={index}>
      <tr className={cx(index === 0 && followsMedications && 'border-t-2 border-t-ink')}>
        <td
          rowSpan={2}
          className="category-cell border border-ink px-2 py-2 text-left text-[11px] italic text-ink-faint bg-spark-soft"
        >
          {t('sheet.extraTreatment')}
        </td>
        <td rowSpan={2} className="border border-ink h-12" />
        <td rowSpan={2} className="border border-ink" />
        <td className={SLOT_CELL_CLASS}>{firstSlot && t(`slots.${firstSlot}`)}</td>
        <EmptyBoxCells days={days} />
      </tr>
      <tr>
        <td className={SLOT_CELL_CLASS}>{secondSlot && t(`slots.${secondSlot}`)}</td>
        <EmptyBoxCells days={days} />
      </tr>
    </Fragment>
  ));
}
