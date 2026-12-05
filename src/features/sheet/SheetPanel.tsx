import { isPristineSheet } from '@/core/sheet-reducer';
import type { Medication, SheetState } from '@/core/types';

import { PrintableSheet } from './PrintableSheet';
import { SheetActions } from './SheetActions';
import { SheetOptions } from './SheetOptions';

interface SheetPanelProps {
  sheet: SheetState;
  revealedRows: ReadonlyMap<string, number>;
  onPreviousPeriod: () => void;
  onNextPeriod: () => void;
  onLoadSample: () => void;
  onClear: () => void;
  onPrint: () => void;
  onShowNotesBoxChange: (value: boolean) => void;
  onExtraBlankRowsChange: (value: number) => void;
  onToggleCheck: (key: string) => void;
  onEdit: (medication: Medication) => void;
  onRemove: (medication: Medication) => void;
}

export function SheetPanel({
  sheet,
  revealedRows,
  onPreviousPeriod,
  onNextPeriod,
  onLoadSample,
  onClear,
  onPrint,
  onShowNotesBoxChange,
  onExtraBlankRowsChange,
  onToggleCheck,
  onEdit,
  onRemove,
}: SheetPanelProps) {
  return (
    <section className="lg:col-span-8 flex flex-col gap-3">
      <div className="no-print @container overflow-x-auto rounded-2xl border border-line bg-surface">
        <div className="flex w-max min-w-full items-center justify-between gap-4 p-1.5">
          <SheetOptions
            showNotesBox={sheet.showNotesBox}
            extraBlankRows={sheet.extraBlankRows}
            onShowNotesBoxChange={onShowNotesBoxChange}
            onExtraBlankRowsChange={onExtraBlankRowsChange}
          />
          <SheetActions
            hasMedications={sheet.medications.length > 0}
            canReset={!isPristineSheet(sheet)}
            periodNumber={sheet.pastPeriods.length + 1}
            periodCount={sheet.pastPeriods.length + 1 + sheet.futurePeriods.length}
            onPreviousPeriod={onPreviousPeriod}
            onNextPeriod={onNextPeriod}
            onLoadSample={onLoadSample}
            onClear={onClear}
            onPrint={onPrint}
          />
        </div>
      </div>
      <PrintableSheet
        sheet={sheet}
        revealedRows={revealedRows}
        onToggleCheck={onToggleCheck}
        onEdit={onEdit}
        onRemove={onRemove}
      />
    </section>
  );
}
