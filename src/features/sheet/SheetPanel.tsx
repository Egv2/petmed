import type { Medication, SheetState } from '@/core/types';

import { PrintableSheet } from './PrintableSheet';
import { SheetActions } from './SheetActions';
import { SheetOptions } from './SheetOptions';

interface SheetPanelProps {
  sheet: SheetState;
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
      <div className="no-print flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <SheetOptions
          showNotesBox={sheet.showNotesBox}
          extraBlankRows={sheet.extraBlankRows}
          onShowNotesBoxChange={onShowNotesBoxChange}
          onExtraBlankRowsChange={onExtraBlankRowsChange}
        />
        <SheetActions
          hasMedications={sheet.medications.length > 0}
          onNextPeriod={onNextPeriod}
          onLoadSample={onLoadSample}
          onClear={onClear}
          onPrint={onPrint}
        />
      </div>
      <PrintableSheet
        sheet={sheet}
        onToggleCheck={onToggleCheck}
        onEdit={onEdit}
        onRemove={onRemove}
      />
    </section>
  );
}
