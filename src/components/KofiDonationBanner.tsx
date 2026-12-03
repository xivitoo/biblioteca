import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { KOFI_URL, KofiIcon } from './KofiIcon';

const INITIAL_DELAY_MS = 120_000; // 2 minutes
const REMINDER_DELAY_MS = 600_000; // 10 minutes

export const KofiDonationBanner: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const nextShowAtRef = useRef<number>(Date.now() + INITIAL_DELAY_MS);
  const timerRef = useRef<number | null>(null);

  const scheduleCheck = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const remaining = nextShowAtRef.current - Date.now();
    if (remaining <= 0) {
      if (document.visibilityState === 'visible') {
        setVisible(true);
      }
      return;
    }

    timerRef.current = window.setTimeout(() => {
      if (document.visibilityState === 'visible') {
        setVisible(true);
      }
    }, remaining);
  }, []);

  useEffect(() => {
    scheduleCheck();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !visible && Date.now() >= nextShowAtRef.current) {
        setVisible(true);
      } else if (document.visibilityState === 'visible' && !visible) {
        scheduleCheck();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [scheduleCheck, visible]);

  const dismissAndReschedule = () => {
    setVisible(false);
    nextShowAtRef.current = Date.now() + REMINDER_DELAY_MS;
    scheduleCheck();
  };

  if (!visible) return null;

  return (
    <aside
      role="status"
      aria-label="Apoya Biblioteca by XivIoT"
      className="fixed bottom-20 right-4 left-4 z-50 mx-auto max-w-sm rounded-2xl border border-neutral-200 bg-white p-4 shadow-lg dark:border-neutral-800 dark:bg-neutral-900 lg:bottom-6 lg:left-auto lg:right-6"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1 pt-0.5">
          <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Apoya Biblioteca by XivIoT
          </p>
          <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            Esta app es gratuita, sin anuncios y 100 % offline. Si te resulta útil para tu colección, puedes invitar a un café.
          </p>
        </div>
        <button
          type="button"
          onClick={dismissAndReschedule}
          aria-label="Cerrar aviso de donación"
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <a
          href={KOFI_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={dismissAndReschedule}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-neutral-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
        >
          <KofiIcon className="h-4 w-4" />
          <span>Donación</span>
        </a>
        <button
          type="button"
          onClick={dismissAndReschedule}
          className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-xl border border-neutral-200 px-4 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          Ahora no
        </button>
      </div>
    </aside>
  );
};
