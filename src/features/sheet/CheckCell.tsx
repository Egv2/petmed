import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { cx } from '@/components/ui/cx';

interface CheckCellProps {
  checked: boolean;
  onToggle: () => void;
}

export function CheckCell({ checked, onToggle }: CheckCellProps) {
  const { t } = useTranslation();

  return (
    <td className="border border-ink p-1 text-center align-middle">
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={onToggle}
        title={t('sheet.toggleCheck')}
        className={cx(
          'relative size-4 rounded-[3px] border-[1.5px] border-ink inline-flex items-center justify-center after:absolute after:-inset-1.5 after:content-[""]',
          checked ? 'bg-accent text-on-accent' : 'bg-surface text-transparent hover:bg-field-hover',
        )}
      >
        <Check className="size-3 stroke-[3]" />
      </button>
    </td>
  );
}
