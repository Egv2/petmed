import type { ClipboardEvent, DragEvent } from 'react';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { MAX_IMAGE_SIZE_MB, MAX_SMART_FILL_LENGTH } from '@/core/constants';
import type { MedicationDraft } from '@/core/types';
import type { PushToast } from '@/hooks/useToasts';
import { analyzePrescription, AnalysisError } from '@/services/analysis';
import { resizeImageFile } from '@/services/image/resize-image';

export interface UploadedImage {
  dataUrl: string;
  name: string;
}

interface UseSmartFillOptions {
  notify: PushToast;
  onAddDrafts: (drafts: MedicationDraft[]) => void;
}

const FALLBACK_IMAGE_NAME = 'prescription.png';
const MAX_IMAGE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;

function carriesFiles(event: DragEvent<HTMLElement>): boolean {
  return Array.from(event.dataTransfer.types).includes('Files');
}

export function useSmartFill({ notify, onAddDrafts }: UseSmartFillOptions) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [image, setImage] = useState<UploadedImage | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const readImageFile = useCallback(
    (file: File | null | undefined) => {
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        notify(t('toast.invalidImage'), 'error');
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        notify(t('toast.imageTooLarge', { size: MAX_IMAGE_SIZE_MB }), 'error');
        return;
      }
      resizeImageFile(file)
        .then((dataUrl) => setImage({ dataUrl, name: file.name || FALLBACK_IMAGE_NAME }))
        .catch(() => notify(t('toast.imageReadFailed'), 'error'));
    },
    [notify, t],
  );

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const imageItem = Array.from(event.clipboardData.items).find((item) =>
      item.type.startsWith('image/'),
    );
    const file = imageItem?.getAsFile();
    if (!file) return;
    event.preventDefault();
    readImageFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    readImageFile(event.dataTransfer.files[0]);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!carriesFiles(event)) return;
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    setIsDragging(false);
  };

  const analyze = async () => {
    if (isAnalyzing) return;
    const cleanText = text.trim();
    if (!cleanText && !image) {
      notify(t('toast.nothingToAnalyze'), 'error');
      return;
    }

    setIsAnalyzing(true);
    try {
      const drafts = await analyzePrescription(
        { text: cleanText, imageDataUrl: image?.dataUrl ?? null },
        {
          medicationName: t('analysis.defaultMedicationName'),
          dose: t('analysis.defaultDose'),
        },
      );
      if (drafts.length === 0) {
        notify(t('toast.nothingFound'), 'error');
        return;
      }

      onAddDrafts(drafts);
      setText('');
      setImage(null);
    } catch (error) {
      const message =
        error instanceof AnalysisError ? t(`errors.${error.code}`) : t('toast.analysisFailed');
      notify(message, 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return {
    text,
    image,
    isDragging,
    isAnalyzing,
    setText: (value: string) => setText(value.slice(0, MAX_SMART_FILL_LENGTH)),
    clearImage: () => setImage(null),
    readImageFile,
    handlePaste,
    handleDrop,
    handleDragOver,
    handleDragLeave,
    analyze,
  };
}
