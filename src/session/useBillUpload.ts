import { useCallback, useRef, useState } from 'react';
import type { TranslationKey } from '../i18n';
import { readBillFile } from './bill-file';
import { addPayment } from './store';

export interface BillUpload {
  busy: boolean;
  error: TranslationKey | null;
  /** Read a picked, pasted or dropped file; on success the view flips to the result. */
  upload(file: File): Promise<void>;
}

/** One upload at a time: a second file while one is being read is ignored. */
export function useBillUpload(): BillUpload {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TranslationKey | null>(null);
  const readingRef = useRef(false);

  const upload = useCallback(async (file: File) => {
    if (readingRef.current) return;
    readingRef.current = true;
    setError(null);
    setBusy(true);
    try {
      const result = await readBillFile(file);
      if (result.ok) addPayment(result.entry);
      else setError(result.error);
    } finally {
      readingRef.current = false;
      setBusy(false);
    }
  }, []);

  return { busy, error, upload };
}
