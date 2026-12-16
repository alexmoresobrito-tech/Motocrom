import { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, Upload, X } from 'lucide-react';

interface LiveCameraModalProps {
  onCapture: (blob: Blob) => void;
  onFallbackUpload: () => void;
  onClose: () => void;
}

export function LiveCameraModal({
  onCapture,
  onFallbackUpload,
  onClose,
}: LiveCameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      setIsReady(false);
      setCameraError(null);

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Tu navegador no permite abrir la cámara en directo. Puedes usar el selector nativo o subir una foto de tu galería.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1600 },
            height: { ideal: 1200 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setIsReady(true);
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            'No hemos podido acceder a la cámara. Concede permiso al navegador o sube una foto directamente.'
          );
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [facingMode]);

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !isReady) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          onCapture(blob);
        }
      },
      'image/jpeg',
      0.9
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black flex flex-col justify-between"
      role="dialog"
      aria-modal="true"
      aria-label="Cámara MotoCromo"
    >
      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/80 to-transparent">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar cámara"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <span className="font-display font-semibold text-sm text-white">
          Encuadra la motocicleta
        </span>

        <button
          type="button"
          onClick={() =>
            setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
          }
          aria-label="Cambiar cámara"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      {/* Viewfinder */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden">
        {!cameraError ? (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="w-full h-full object-cover"
            />
            {/* Reticle Corner Brackets */}
            <div className="pointer-events-none absolute inset-8 sm:inset-16 border border-white/15 rounded-3xl">
              <div className="absolute -top-0.5 -left-0.5 w-8 h-8 border-t-2 border-l-2 border-[#FF1E42] rounded-tl-2xl" />
              <div className="absolute -top-0.5 -right-0.5 w-8 h-8 border-t-2 border-r-2 border-[#FF1E42] rounded-tr-2xl" />
              <div className="absolute -bottom-0.5 -left-0.5 w-8 h-8 border-b-2 border-l-2 border-[#A855F7] rounded-bl-2xl" />
              <div className="absolute -bottom-0.5 -right-0.5 w-8 h-8 border-b-2 border-r-2 border-[#A855F7] rounded-br-2xl" />
            </div>
          </>
        ) : (
          <div className="max-w-xs mx-auto px-6 text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center text-[#FF4D6A]">
              <Camera className="w-8 h-8" />
            </div>
            <p className="text-sm text-white/85 leading-relaxed">{cameraError}</p>
            <button
              type="button"
              onClick={onFallbackUpload}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white text-sm font-semibold flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>Elegir foto o cámara del móvil</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Shutter Bar */}
      <div className="relative z-10 px-6 py-6 pb-safe bg-gradient-to-t from-black/90 via-black/60 to-transparent flex items-center justify-center gap-8">
        <button
          type="button"
          onClick={onFallbackUpload}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-2 transition-colors"
        >
          <Upload className="w-4 h-4" />
          <span>Galería</span>
        </button>

        <button
          type="button"
          disabled={!isReady || Boolean(cameraError)}
          onClick={handleSnap}
          aria-label="Hacer foto"
          className="w-[74px] h-[74px] rounded-full p-1 bg-gradient-to-tr from-[#FF1E42] to-[#A855F7] disabled:opacity-40 active:scale-95 transition-transform shadow-lg shadow-[#FF1E42]/35"
        >
          <span className="block w-full h-full rounded-full bg-white border-4 border-[#09090D]" />
        </button>

        <div className="w-[82px]" aria-hidden="true" />
      </div>
    </div>
  );
}
