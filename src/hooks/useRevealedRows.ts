import { useCallback, useEffect, useState } from 'react';

import type { Medication } from '@/core/types';

export const REVEAL_STEP_MS = 70;
export const MAX_REVEAL_STEPS = 14;
const REVEAL_DURATION_MS = 520;

const NONE: ReadonlyMap<string, number> = new Map();

export function useRevealedRows(medications: readonly Medication[]) {
  const [previous, setPrevious] = useState(medications);
  const [armed, setArmed] = useState(false);
  const [revealed, setRevealed] = useState(NONE);

  if (previous !== medications) {
    setPrevious(medications);
    if (armed) {
      const known = new Set(previous.map((medication) => medication.id));
      const fresh = medications.filter((medication) => !known.has(medication.id));
      setRevealed(new Map(fresh.map((medication, index) => [medication.id, index])));
      setArmed(false);
    }
  }

  useEffect(() => {
    if (revealed.size === 0) return;
    const steps = Math.min(revealed.size, MAX_REVEAL_STEPS);
    const timer = setTimeout(() => setRevealed(NONE), steps * REVEAL_STEP_MS + REVEAL_DURATION_MS);
    return () => clearTimeout(timer);
  }, [revealed]);

  const arm = useCallback(() => setArmed(true), []);

  return { revealed, arm };
}
