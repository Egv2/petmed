import type { JSX } from 'react';

import type { SupportedLanguage } from '@/i18n/config';

const STAR_POINTS =
  '13.70,12.00 15.53,11.37 15.57,9.43 16.73,10.97 18.58,10.41 17.48,12.00 18.58,13.59 16.73,13.03 15.57,14.57 15.53,12.63';

function TurkeyFlag() {
  return (
    <>
      <rect width="24" height="24" fill="#e30a17" />
      <circle cx="9.6" cy="12" r="5.4" fill="#ffffff" />
      <circle cx="11.2" cy="12" r="4.3" fill="#e30a17" />
      <polygon points={STAR_POINTS} fill="#ffffff" />
    </>
  );
}

function UnitedKingdomFlag() {
  return (
    <>
      <rect width="24" height="24" fill="#012169" />
      <path d="M0 0L24 24M24 0L0 24" stroke="#ffffff" strokeWidth="4.8" />
      <path d="M0 0L24 24M24 0L0 24" stroke="#c8102e" strokeWidth="1.6" />
      <path d="M12 0V24M0 12H24" stroke="#ffffff" strokeWidth="7" />
      <path d="M12 0V24M0 12H24" stroke="#c8102e" strokeWidth="4" />
    </>
  );
}

function SpainFlag() {
  return (
    <>
      <rect width="24" height="24" fill="#aa151b" />
      <rect y="6" width="24" height="12" fill="#f1bf00" />
    </>
  );
}

const FLAGS: Record<SupportedLanguage, () => JSX.Element> = {
  tr: TurkeyFlag,
  en: UnitedKingdomFlag,
  es: SpainFlag,
};

export function Flag({ language }: { language: SupportedLanguage }) {
  const Artwork = FLAGS[language];

  return (
    <svg viewBox="0 0 24 24" className="size-full" aria-hidden="true">
      <Artwork />
    </svg>
  );
}
