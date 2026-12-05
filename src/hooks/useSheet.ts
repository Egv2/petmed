import type { TFunction } from 'i18next';
import { useEffect, useReducer } from 'react';
import { useTranslation } from 'react-i18next';

import { createInitialSheet, sheetReducer } from '@/core/sheet-reducer';
import type { SheetState } from '@/core/types';
import { createLocalizedSampleMedications } from '@/i18n/sample-data';
import { loadSheet, saveSheet, STORAGE_KEY } from '@/storage/sheet-storage';

function initializeSheet(t: TFunction): SheetState {
  return (
    loadSheet() ?? createInitialSheet(t('sample.petName'), createLocalizedSampleMedications(t))
  );
}

export function useSheet() {
  const { t } = useTranslation();
  const [sheet, dispatch] = useReducer(sheetReducer, t, initializeSheet);

  useEffect(() => {
    saveSheet(sheet);
  }, [sheet]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== STORAGE_KEY) return;
      if (event.newValue === null) {
        dispatch({ type: 'reset' });
        return;
      }
      const synced = loadSheet();
      if (synced) dispatch({ type: 'replace', sheet: synced });
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  return [sheet, dispatch] as const;
}
