import { useTranslation } from 'react-i18next';

import { Flag } from '@/components/ui/flags';
import { selectLanguage } from '@/i18n';
import { LANGUAGE_NAMES, SUPPORTED_LANGUAGES, toSupportedLanguage } from '@/i18n/config';

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const current = toSupportedLanguage(i18n.language);
  const next =
    SUPPORTED_LANGUAGES[(SUPPORTED_LANGUAGES.indexOf(current) + 1) % SUPPORTED_LANGUAGES.length] ??
    current;
  const label = t('header.languageLabel', { language: LANGUAGE_NAMES[next] });

  return (
    <button
      type="button"
      onClick={() => void selectLanguage(next)}
      aria-label={label}
      title={label}
      className="press size-9 shrink-0 rounded-full ring-1 ring-black/15 ring-offset-2 ring-offset-surface overflow-hidden hover:ring-black/30"
    >
      <span key={current} className="flag-in block size-full">
        <Flag language={current} />
      </span>
    </button>
  );
}
