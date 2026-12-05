import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ToastViewport } from '@/components/ui/ToastViewport';
import { formatDate, getNextStartDate } from '@/core/dates';
import { isSameTreatment, rolloverMedications } from '@/core/medications';
import { isPristineSheet } from '@/core/sheet-reducer';
import type { Medication, MedicationDraft } from '@/core/types';
import { Header } from '@/features/header/Header';
import { MedicationForm } from '@/features/medication-form/MedicationForm';
import { useMedicationForm } from '@/features/medication-form/useMedicationForm';
import { SheetPanel } from '@/features/sheet/SheetPanel';
import { SmartFillCard } from '@/features/smart-fill/SmartFillCard';
import { useConfirmDialog } from '@/hooks/useConfirmDialog';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useRevealedRows } from '@/hooks/useRevealedRows';
import { useSheet } from '@/hooks/useSheet';
import { useToasts } from '@/hooks/useToasts';
import { toSupportedLanguage } from '@/i18n/config';
import { createLocalizedSampleMedications } from '@/i18n/sample-data';

export function App() {
  const { t, i18n } = useTranslation();
  const [sheet, dispatch] = useSheet();
  const form = useMedicationForm();
  const { toasts, pushToast } = useToasts();
  const confirmDialog = useConfirmDialog();
  const { revealed, arm: armReveal } = useRevealedRows(sheet.medications);

  useDocumentTitle(t('app.name'), sheet.petName);

  const editingId =
    form.editingId && sheet.medications.some((medication) => medication.id === form.editingId)
      ? form.editingId
      : null;

  const submitMedication = (draft: MedicationDraft, targetId: string | null) => {
    if (targetId) {
      dispatch({ type: 'updateMedication', id: targetId, draft });
      return;
    }
    armReveal();
    dispatch({ type: 'addMedication', draft });
  };

  const addDrafts = (drafts: MedicationDraft[]) => {
    const fresh = drafts.filter(
      (draft) => !sheet.medications.some((medication) => isSameTreatment(medication, draft)),
    );
    if (fresh.length === 0) {
      pushToast(t('toast.alreadyOnSheet'));
      return;
    }
    armReveal();
    dispatch({ type: 'addMedications', drafts: fresh });
    pushToast(t('toast.added', { count: fresh.length }), 'success');
  };

  const goToPreviousPeriod = () => {
    dispatch({ type: 'previousPeriod' });
    form.reset();
  };

  const requestNextPeriod = () => {
    if (sheet.futurePeriods.length > 0) {
      dispatch({ type: 'nextPeriod' });
      form.reset();
      return;
    }
    if (sheet.medications.length === 0) return;
    const nextStart = getNextStartDate(sheet.startDate, sheet.totalDays);
    if (!nextStart) {
      pushToast(t('toast.periodOutOfRange'), 'error');
      return;
    }
    const { surviving, removedCount } = rolloverMedications(sheet.medications, sheet.totalDays);
    confirmDialog.askConfirmation({
      title: t('confirm.rolloverTitle', { days: sheet.totalDays }),
      message: t('confirm.rolloverMessage', {
        date: formatDate(nextStart, toSupportedLanguage(i18n.language)),
      }),
      details: [
        t('confirm.rolloverSummary', { removed: removedCount, remaining: surviving.length }),
        ...(surviving.length === 0 ? [t('confirm.rolloverEmpty')] : []),
      ],
      confirmLabel: t('confirm.rolloverConfirm'),
      onConfirm: () => {
        dispatch({ type: 'nextPeriod' });
        form.reset();
        pushToast(
          t('toast.rolloverDone', { removed: removedCount, remaining: surviving.length }),
          'success',
        );
      },
    });
  };

  const loadSample = () => {
    armReveal();
    dispatch({
      type: 'loadSample',
      petName: t('sample.petName'),
      medications: createLocalizedSampleMedications(t),
    });
    form.reset();
  };

  const requestClear = () => {
    if (isPristineSheet(sheet)) return;
    confirmDialog.askConfirmation({
      title: t('confirm.clearTitle'),
      message: t('confirm.clearMessage'),
      confirmLabel: t('confirm.clearConfirm'),
      destructive: true,
      onConfirm: () => {
        dispatch({ type: 'reset' });
        form.reset();
      },
    });
  };

  const editMedication = (medication: Medication) => {
    const { id, ...draft } = medication;
    form.populate(draft, id);
  };

  const removeMedication = (medication: Medication) => {
    dispatch({ type: 'removeMedication', id: medication.id });
    if (form.editingId === medication.id) form.reset();
    pushToast(t('toast.removed', { name: medication.name }));
  };

  return (
    <div className="min-h-screen bg-canvas text-ink antialiased selection:bg-spark selection:text-white">
      <ToastViewport toasts={toasts} />
      {confirmDialog.request && (
        <ConfirmDialog
          request={confirmDialog.request}
          open={confirmDialog.isOpen}
          onConfirm={confirmDialog.confirm}
          onCancel={confirmDialog.dismiss}
        />
      )}

      <Header
        petName={sheet.petName}
        startDate={sheet.startDate}
        totalDays={sheet.totalDays}
        onPetNameChange={(petName) => dispatch({ type: 'setPetName', petName })}
        onStartDateChange={(startDate) => dispatch({ type: 'setStartDate', startDate })}
        onTotalDaysChange={(totalDays) => dispatch({ type: 'setTotalDays', totalDays })}
      />

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="no-print lg:col-span-4 flex flex-col gap-5">
          <SmartFillCard notify={pushToast} onAddDrafts={addDrafts} />
          <MedicationForm
            form={form}
            editingId={editingId}
            onSubmit={submitMedication}
            onInvalid={() => pushToast(t('toast.nameAndDoseRequired'), 'error')}
          />
        </section>

        <SheetPanel
          sheet={sheet}
          revealedRows={revealed}
          onPreviousPeriod={goToPreviousPeriod}
          onNextPeriod={requestNextPeriod}
          onLoadSample={loadSample}
          onClear={requestClear}
          onPrint={() => window.print()}
          onShowNotesBoxChange={(value) => dispatch({ type: 'setShowNotesBox', value })}
          onExtraBlankRowsChange={(value) => dispatch({ type: 'setExtraBlankRows', value })}
          onToggleCheck={(key) => dispatch({ type: 'toggleCheck', key })}
          onEdit={editMedication}
          onRemove={removeMedication}
        />
      </main>
    </div>
  );
}
