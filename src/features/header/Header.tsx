import { useTranslation } from 'react-i18next';

import { PawLogo } from '@/components/ui/PawLogo';
import { fieldBaseClass } from '@/components/ui/styles';
import { MAX_PET_NAME_LENGTH, TOTAL_DAYS_OPTIONS } from '@/core/constants';
import { getTodayISO } from '@/core/dates';

import { LanguageSwitcher } from './LanguageSwitcher';

interface HeaderProps {
  petName: string;
  startDate: string;
  totalDays: number;
  onPetNameChange: (value: string) => void;
  onStartDateChange: (value: string) => void;
  onTotalDaysChange: (value: number) => void;
}

export function Header({
  petName,
  startDate,
  totalDays,
  onPetNameChange,
  onStartDateChange,
  onTotalDaysChange,
}: HeaderProps) {
  const { t } = useTranslation();

  return (
    <header className="no-print bg-surface border-b border-line sticky top-0 z-30">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex items-center gap-2.5">
          <PawLogo />
          <h1 className="text-xl font-extrabold tracking-tight text-ink">{t('app.name')}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={petName}
            maxLength={MAX_PET_NAME_LENGTH}
            onChange={(event) => onPetNameChange(event.target.value)}
            placeholder={t('header.petNamePlaceholder')}
            aria-label={t('header.petNameLabel')}
            className={`w-36 sm:w-44 px-3 py-2 ${fieldBaseClass}`}
          />
          <input
            type="date"
            value={startDate}
            onChange={(event) => onStartDateChange(event.target.value || getTodayISO())}
            aria-label={t('header.startDateLabel')}
            className={`px-3 py-2 ${fieldBaseClass}`}
          />
          <select
            value={totalDays}
            onChange={(event) => onTotalDaysChange(Number(event.target.value))}
            aria-label={t('header.totalDaysLabel')}
            className={`px-3 py-2 ${fieldBaseClass}`}
          >
            {TOTAL_DAYS_OPTIONS.map((days) => (
              <option key={days} value={days}>
                {t('header.daysOption', { days })}
              </option>
            ))}
          </select>
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
