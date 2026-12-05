import { ClipboardCheck, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { cx } from '@/components/ui/cx';
import {
  cardClass,
  choiceButtonClass,
  fieldBaseClass,
  fieldClass,
  labelClass,
  primaryButtonClass,
} from '@/components/ui/styles';
import { DURATION_PRESETS, MAX_DOSE_LENGTH, MAX_NAME_LENGTH } from '@/core/constants';
import type { Category, MedicationDraft } from '@/core/types';
import { CATEGORIES, TIMINGS, UNTIL_FINISHED } from '@/core/types';

import type { MedicationFormApi } from './useMedicationForm';

interface MedicationFormProps {
  form: MedicationFormApi;
  editingId: string | null;
  onSubmit: (draft: MedicationDraft, editingId: string | null) => void;
  onInvalid: () => void;
}

export function MedicationForm({ form, editingId, onSubmit, onInvalid }: MedicationFormProps) {
  const { t } = useTranslation();
  const isEditing = editingId !== null;
  const nameInputRef = useRef<HTMLInputElement>(null);
  const { focusRequest } = form;

  useEffect(() => {
    if (focusRequest > 0) nameInputRef.current?.focus();
  }, [focusRequest]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const draft = form.readDraft();
    if (!draft) {
      onInvalid();
      return;
    }
    onSubmit(draft, editingId);
    form.reset();
  };

  return (
    <form onSubmit={handleSubmit} className={`${cardClass} space-y-3.5`}>
      <div className="flex items-center justify-between min-h-5">
        <h2 className="text-sm font-bold text-ink">
          {isEditing ? t('form.titleEdit') : t('form.titleNew')}
        </h2>
        {isEditing && (
          <button
            type="button"
            onClick={form.reset}
            className="press text-xs font-medium text-ink-soft hover:text-ink underline underline-offset-2"
          >
            {t('form.cancel')}
          </button>
        )}
      </div>

      <div>
        <label htmlFor="medication-category" className={labelClass}>
          {t('form.category')}
        </label>
        <select
          id="medication-category"
          value={form.category}
          onChange={(event) => form.setCategory(event.target.value as Category)}
          className={fieldClass}
        >
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {t(`categories.${category}`)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="medication-name" className={labelClass}>
            {t('form.name')}
          </label>
          <input
            id="medication-name"
            ref={nameInputRef}
            type="text"
            required
            maxLength={MAX_NAME_LENGTH}
            value={form.name}
            onChange={(event) => form.setName(event.target.value)}
            placeholder={t('form.namePlaceholder')}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="medication-dose" className={labelClass}>
            {t('form.dose')}
          </label>
          <input
            id="medication-dose"
            type="text"
            required
            maxLength={MAX_DOSE_LENGTH}
            value={form.dose}
            onChange={(event) => form.setDose(event.target.value)}
            placeholder={t('form.dosePlaceholder')}
            className={fieldClass}
          />
        </div>
      </div>

      <fieldset>
        <legend className={labelClass}>{t('form.timing')}</legend>
        <div className="grid grid-cols-2 gap-1.5">
          {TIMINGS.map((timing) => (
            <button
              key={timing}
              type="button"
              aria-pressed={form.timing === timing}
              onClick={() => form.setTiming(timing)}
              className={choiceButtonClass(form.timing === timing)}
            >
              {t(`timings.${timing}`)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={labelClass}>{t('form.duration')}</legend>
        <div className="flex flex-wrap gap-1.5 items-center">
          {DURATION_PRESETS.map((preset) => {
            const active = form.duration === preset && form.customDuration === '';
            return (
              <button
                key={String(preset)}
                type="button"
                aria-pressed={active}
                onClick={() => form.selectDurationPreset(preset)}
                className={choiceButtonClass(active)}
              >
                {preset === UNTIL_FINISHED
                  ? t('durations.untilFinishedPreset')
                  : t('durations.days', { count: preset })}
              </button>
            );
          })}
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={form.customDuration}
            onChange={(event) => form.changeCustomDuration(event.target.value)}
            placeholder={t('form.customPlaceholder')}
            aria-label={t('form.customLabel')}
            className={cx(
              'w-[4.5rem] px-2 py-2 text-xs font-semibold text-center',
              fieldBaseClass,
              form.customDuration !== '' && 'border-accent bg-surface',
            )}
          />
        </div>
      </fieldset>

      <button
        type="submit"
        className={`${primaryButtonClass} w-full inline-flex items-center justify-center gap-2`}
      >
        {isEditing ? <ClipboardCheck className="size-4" /> : <Plus className="size-4" />}
        <span>{isEditing ? t('form.submitEdit') : t('form.submitNew')}</span>
      </button>
    </form>
  );
}
