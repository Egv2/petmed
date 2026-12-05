import { ArrowRight, FlaskConical, Printer, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { primaryButtonClass, secondaryButtonClass } from '@/components/ui/styles';

interface SheetActionsProps {
  hasMedications: boolean;
  onNextPeriod: () => void;
  onLoadSample: () => void;
  onClear: () => void;
  onPrint: () => void;
}

export function SheetActions({
  hasMedications,
  onNextPeriod,
  onLoadSample,
  onClear,
  onPrint,
}: SheetActionsProps) {
  const { t } = useTranslation();
  const buttonClass = `${secondaryButtonClass} inline-flex items-center gap-1.5`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onNextPeriod}
        disabled={!hasMedications}
        title={t('sheet.nextPeriodHint')}
        className={buttonClass}
      >
        <span>{t('sheet.nextPeriod')}</span>
        <ArrowRight className="size-3.5" />
      </button>
      <button type="button" onClick={onLoadSample} className={buttonClass}>
        <FlaskConical className="size-3.5" />
        <span>{t('sheet.sample')}</span>
      </button>
      <button type="button" onClick={onClear} disabled={!hasMedications} className={buttonClass}>
        <Trash2 className="size-3.5" />
        <span>{t('sheet.clear')}</span>
      </button>
      <button
        type="button"
        onClick={onPrint}
        className={`${primaryButtonClass} inline-flex items-center gap-2`}
      >
        <Printer className="size-4" />
        <span>{t('sheet.print')}</span>
      </button>
    </div>
  );
}
