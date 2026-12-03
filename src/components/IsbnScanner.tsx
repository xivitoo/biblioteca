import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { IScannerControls } from '@zxing/browser';
import { Camera, CameraOff, Flashlight, FlashlightOff } from 'lucide-react';
import { cleanIsbn } from '../services/openLibrary';

interface NativeBarcodeDetector {
  detect(source: HTMLVideoElement): Promise<Array<{ rawValue?: string }>>;
}

interface BarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): NativeBarcodeDetector;
  getSupportedFormats?: () => Promise<string[]>;
}

interface IsbnScannerProps {
  onDetected: (isbn: string) => void;
  active: boolean;
}

export const IsbnScanner: React.FC<IsbnScannerProps> = ({ onDetected, active }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const rafTimerRef = useRef<number | null>(null);
  const lastCodeRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });

  const [isScanning, setIsScanning] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [engineLabel, setEngineLabel] = useState<'nativo' | 'zxing' | null>(null);

  const stopCamera = useCallback(() => {
    if (rafTimerRef.current !== null) {
      window.clearTimeout(rafTimerRef.current);
      rafTimerRef.current = null;
    }
    if (controlsRef.current) {
      try {
        controlsRef.current.stop();
      } catch {
        // ignore stop errors
      }
      controlsRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
    setIsScanning(false);
    setEngineLabel(null);
  }, []);

  const handleCodeCandidate = useCallback(
    (rawValue: string) => {
      const cleaned = cleanIsbn(rawValue);
      if (cleaned.length !== 10 && cleaned.length !== 13) return;
      const now = Date.now();
      if (lastCodeRef.current.code === cleaned && now - lastCodeRef.current.at < 2500) {
        return;
      }
      lastCodeRef.current = { code: cleaned, at: now };
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(80);
        } catch {
          // ignore vibration errors
        }
      }
      onDetected(cleaned);
      stopCamera();
    },
    [onDetected, stopCamera]
  );

  const startCamera = useCallback(async () => {
    setErrorMsg(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Este navegador no permite acceder a la cámara.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      const videoEl = videoRef.current;
      if (!videoEl) {
        stopCamera();
        return;
      }

      videoEl.srcObject = stream;
      await videoEl.play();
      setIsScanning(true);

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
        const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
        setTorchSupported(Boolean(caps.torch));
      }

      // Prefer native BarcodeDetector if available and supports EAN-13
      const GlobalDetector = (window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }).BarcodeDetector;
      let canUseNative = false;
      if (GlobalDetector) {
        try {
          if (typeof GlobalDetector.getSupportedFormats === 'function') {
            const formats = await GlobalDetector.getSupportedFormats();
            canUseNative = formats.includes('ean_13');
          } else {
            canUseNative = true;
          }
        } catch {
          canUseNative = false;
        }
      }

      if (canUseNative && GlobalDetector) {
        setEngineLabel('nativo');
        const detector = new GlobalDetector({ formats: ['ean_13', 'ean_8', 'code_128'] });

        const tick = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            if (videoRef.current.readyState >= 2) {
              const results = await detector.detect(videoRef.current);
              for (const item of results) {
                if (item.rawValue) {
                  handleCodeCandidate(item.rawValue);
                  return;
                }
              }
            }
          } catch {
            // ignore transient frame read errors
          }
          if (streamRef.current) {
            rafTimerRef.current = window.setTimeout(tick, 140);
          }
        };

        rafTimerRef.current = window.setTimeout(tick, 180);
      } else {
        // Fallback via @zxing/browser for iOS Safari & Firefox
        setEngineLabel('zxing');
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
          import('@zxing/browser'),
          import('@zxing/library'),
        ]);
        const hints = new Map<unknown, unknown>();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.EAN_13,
          BarcodeFormat.EAN_8,
          BarcodeFormat.CODE_128,
        ]);
        const reader = new BrowserMultiFormatReader(hints as never);
        const controls = await reader.decodeFromStream(stream, videoEl, (result) => {
          if (result) {
            handleCodeCandidate(result.getText());
          }
        });
        controlsRef.current = controls;
      }
    } catch (err) {
      stopCamera();
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setErrorMsg('Permiso de cámara denegado. Puedes introducir el ISBN manualmente.');
      } else if (name === 'NotFoundError') {
        setErrorMsg('No se ha detectado ninguna cámara disponible.');
      } else {
        setErrorMsg('No se pudo iniciar la cámara. Prueba con el campo ISBN manual.');
      }
    }
  }, [handleCodeCandidate, stopCamera]);

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      // ignore unsupported constraint changes
    }
  };

  useEffect(() => {
    if (!active) {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [active, stopCamera]);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-950 dark:border-neutral-800">
        <video
          ref={videoRef}
          muted
          playsInline
          autoPlay
          className={`h-full w-full object-cover ${isScanning ? 'opacity-100' : 'opacity-0'}`}
        />

        {isScanning ? (
          <>
            {/* Clean framing guide */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
              <div className="relative h-32 w-full max-w-xs rounded-xl border border-white/40 bg-black/10">
                <span className="absolute -left-0.5 -top-0.5 h-5 w-5 rounded-tl-lg border-l-2 border-t-2 border-white" />
                <span className="absolute -right-0.5 -top-0.5 h-5 w-5 rounded-tr-lg border-r-2 border-t-2 border-white" />
                <span className="absolute -bottom-0.5 -left-0.5 h-5 w-5 rounded-bl-lg border-b-2 border-l-2 border-white" />
                <span className="absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-br-lg border-b-2 border-r-2 border-white" />
                <div className="absolute inset-x-3 top-1/2 h-px -translate-y-1/2 bg-white/70" />
              </div>
            </div>

            <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
              <span className="rounded-lg bg-black/70 px-2.5 py-1.5 font-mono text-[11px] text-white backdrop-blur-xs">
                Apunta al código ISBN {engineLabel === 'zxing' ? '· ZXing' : ''}
              </span>
              <div className="flex items-center gap-2">
                {torchSupported && (
                  <button
                    type="button"
                    onClick={toggleTorch}
                    aria-label={torchOn ? 'Apagar linterna' : 'Encender linterna'}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-black/75 text-white backdrop-blur-xs transition-colors hover:bg-black"
                  >
                    {torchOn ? <FlashlightOff className="h-4 w-4" /> : <Flashlight className="h-4 w-4" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={stopCamera}
                  aria-label="Detener cámara"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-black/75 px-3.5 text-xs font-medium text-white backdrop-blur-xs transition-colors hover:bg-black"
                >
                  <CameraOff className="h-4 w-4" />
                  <span>Detener</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <Camera className="h-7 w-7 text-neutral-400" strokeWidth={1.6} />
            <p className="mt-2.5 text-sm font-medium text-neutral-200">Escáner de códigos ISBN</p>
            <p className="mt-1 max-w-xs text-xs text-neutral-400">
              Lee códigos de barras ISBN-13 o ISBN-10 con la cámara trasera.
            </p>
            <button
              type="button"
              onClick={startCamera}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-neutral-950 transition-colors hover:bg-neutral-200"
            >
              <Camera className="h-4 w-4" />
              <span>Activar cámara</span>
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
          {errorMsg}
        </p>
      )}
    </div>
  );
};
