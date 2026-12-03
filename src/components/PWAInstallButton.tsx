import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;
  if (!isInstallable && !isIOS) return null;

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="Instalar Biblioteca by XivIoT"
        aria-label="Instalar aplicación PWA"
        className={
          compact
            ? 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-900 transition-colors hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800'
            : 'inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-neutral-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200'
        }
      >
        <Download className="h-4 w-4 shrink-0" />
        {!compact && <span>Instalar app</span>}
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-xs sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-5 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="ios-install-title" className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                  Instalar Biblioteca by XivIoT
                </h2>
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  Añádela a la pantalla de inicio en iOS Safari para usarla sin conexión.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Cerrar instrucciones de instalación"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="mt-4 space-y-2.5 text-sm text-neutral-700 dark:text-neutral-300">
              <li className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-neutral-500">01.</span>
                <span>
                  Pulsa el botón <strong className="inline-flex items-center gap-1"><Share className="inline h-3.5 w-3.5" /> Compartir</strong> en la barra inferior de Safari.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-neutral-500">02.</span>
                <span>
                  Desliza y selecciona <strong>Añadir a pantalla de inicio</strong>.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-semibold text-neutral-500">03.</span>
                <span>Confirma pulsando <strong>Añadir</strong> arriba a la derecha.</span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-neutral-900 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
