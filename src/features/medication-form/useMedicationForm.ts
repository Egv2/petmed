import { useCallback, useState } from 'react';

import {
  DEFAULT_CATEGORY,
  DEFAULT_DURATION_DAYS,
  DEFAULT_TIMING,
  DURATION_PRESETS,
} from '@/core/constants';
import { clampDuration } from '@/core/medications';
import type { Category, Duration, MedicationDraft, Timing } from '@/core/types';

export function useMedicationForm() {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<Category>(DEFAULT_CATEGORY);
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [timing, setTiming] = useState<Timing>(DEFAULT_TIMING);
  const [duration, setDuration] = useState<Duration>(DEFAULT_DURATION_DAYS);
  const [customDuration, setCustomDuration] = useState('');
  const [focusRequest, setFocusRequest] = useState(0);

  const reset = useCallback(() => {
    setEditingId(null);
    setCategory(DEFAULT_CATEGORY);
    setName('');
    setDose('');
    setTiming(DEFAULT_TIMING);
    setDuration(DEFAULT_DURATION_DAYS);
    setCustomDuration('');
  }, []);

  const populate = useCallback((draft: MedicationDraft, idToEdit: string | null = null) => {
    setCategory(draft.category);
    setName(draft.name);
    setDose(draft.dose);
    setTiming(draft.timing);
    setDuration(draft.duration);
    const isPreset = DURATION_PRESETS.includes(draft.duration);
    setCustomDuration(
      !isPreset && typeof draft.duration === 'number' ? String(draft.duration) : '',
    );
    setEditingId(idToEdit);
    setFocusRequest((count) => count + 1);
  }, []);

  const selectDurationPreset = useCallback((preset: Duration) => {
    setDuration(preset);
    setCustomDuration('');
  }, []);

  const changeCustomDuration = useCallback((value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 2);
    const parsed = parseInt(digits, 10);
    if (Number.isNaN(parsed) || parsed < 1) {
      setCustomDuration('');
      setDuration(DEFAULT_DURATION_DAYS);
      return;
    }
    const clamped = clampDuration(parsed);
    setCustomDuration(String(clamped));
    setDuration(clamped);
  }, []);

  const readDraft = useCallback((): MedicationDraft | null => {
    const cleanName = name.trim();
    const cleanDose = dose.trim();
    if (!cleanName || !cleanDose) return null;
    return { category, name: cleanName, dose: cleanDose, timing, duration };
  }, [category, name, dose, timing, duration]);

  return {
    editingId,
    category,
    name,
    dose,
    timing,
    duration,
    customDuration,
    focusRequest,
    setCategory,
    setName,
    setDose,
    setTiming,
    selectDurationPreset,
    changeCustomDuration,
    populate,
    reset,
    readDraft,
  };
}

export type MedicationFormApi = ReturnType<typeof useMedicationForm>;
