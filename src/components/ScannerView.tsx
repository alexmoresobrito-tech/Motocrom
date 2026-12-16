import { useRef, useState } from 'react';
import { Camera, ImagePlus, AlertTriangle, ChevronRight, Sparkles } from 'lucide-react';
import type { MotoAnalysisResult, MotoCard } from '../types/moto';
import { compressImageFile, saveOriginalPhotoToGallery } from '../utils/storage';
import { RARITY_CONFIG, RARITY_ORDER } from '../utils/rarity';
import { LiveCameraModal } from './LiveCameraModal';
import { LevelHeaderBar } from './LevelHeaderBar';
import type { LevelProgressInfo } from '../utils/progression';
import { triggerScanFeedback } from '../utils/feedback';
import { usePreferences } from '../context/PreferencesContext';
import { formatPower } from '../utils/preferences';

interface ScannerViewProps {
  levelInfo: LevelProgressInfo;
  totalCaptured: number;
  recentCards: MotoCard[];
  onCardCaptured: (card: MotoCard) => void;
  onOpenGarage: () => void;
  onSelectCard: (card: MotoCard) => void;
}

export function ScannerView({
  levelInfo,
  totalCaptured,
  recentCards,
  onCardCaptured,
  onOpenGarage,
  onSelectCard,
}: ScannerViewProps) {
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const { preferences } = usePreferences();

  const [showLiveCamera, setShowLiveCamera] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<{
    title: string;
    message: string;
  } | null>(null);

  const processPhoto = async (fileOrBlob: File | Blob) => {
    triggerScanFeedback();
    setFeedbackError(null);
    setShowLiveCamera(false);
    setIsAnalyzing(true);

    try {
      const isDataSaver = preferences.imageQualityMode === 'data-saver';
      const { dataUrl, mimeType } = await compressImageFile(
        fileOrBlob,
        isDataSaver ? 560 : 800,
        isDataSaver ? 0.6 : 0.8
      );
      setPreviewUrl(dataUrl);

      const response = await fetch('/api/analyze-moto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType,
        }),
      });

      const payload = (await response.json()) as {
        result?: MotoAnalysisResult;
        error?: string;
      };

      if (!response.ok || !payload.result) {
        throw new Error(
          payload.error || 'No se pudo analizar la fotografía en este momento.'
        );
      }

      const data = payload.result;

      if (!data.isMotorcycle) {
        setFeedbackError({
          title: 'No parece haber una moto en esta foto',
          message:
            data.notFoundReason ||
            'No hemos detectado ninguna motocicleta. Prueba acercándote un poco más o asegurándote de que la moto salga completa.',
        });
        setIsAnalyzing(false);
        return;
      }

      const newCard: MotoCard = {
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `moto-${Date.now()}`,
        serialNumber: totalCaptured + 1,
        capturedAt: new Date().toISOString(),
        imageDataUrl: dataUrl,
        brand: data.brand,
        model: data.model,
        year: data.year,
        displacementCc: data.displacementCc,
        horsepowerHp: data.horsepowerHp,
        category: data.category,
        rarity: data.rarity,
        estimatedPriceEur: data.estimatedPriceEur,
        engineConfig: data.engineConfig,
        topSpeedKmh: data.topSpeedKmh,
        weightKg: data.weightKg,
        funFact: data.funFact,
      };

      if (preferences.saveOriginalPhotosToGallery) {
        saveOriginalPhotoToGallery(fileOrBlob, data.brand, data.model);
      }

      setIsAnalyzing(false);
      setPreviewUrl(null);
      onCardCaptured(newCard);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Error inesperado al analizar la foto.';
      setFeedbackError({
        title: 'Error en el escáner',
        message,
      });
      setIsAnalyzing(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      void processPhoto(file);
    }
  };

  const handleOpenCameraClick = () => {
    setFeedbackError(null);
    // On mobile devices with touch & coarse pointer, try live WebRTC camera modal,
    // which also offers a one-tap fallback to native capture or gallery.
    if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
      setShowLiveCamera(true);
    } else {
      nativeCameraInputRef.current?.click();
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 pt-5 pb-28 lg:py-8">
      <LevelHeaderBar levelInfo={levelInfo} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Scanner Column */}
        <section className="lg:col-span-7 flex flex-col items-center text-center rounded-3xl bg-[#111119]/90 border border-white/[0.08] p-6 sm:p-8 shadow-2xl">
          <div className="max-w-md mx-auto">
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white tracking-tight text-balance">
              Caza motos reales en la calle
            </h1>
            <p className="text-sm sm:text-base text-white/65 mt-2.5 leading-relaxed">
              Haz una foto o súbela desde tu galería. La IA identifica marca, modelo, potencia y rareza para crear tu cromo.
            </p>
          </div>

          {/* Center Focal Scanner Ring or Active Scanning State */}
          <div className="relative my-8 flex flex-col items-center justify-center w-full max-w-xs">
            {isAnalyzing && previewUrl ? (
              <div className="relative w-64 aspect-[4/3] rounded-2xl overflow-hidden border border-[#FF1E42]/60 shadow-[0_0_40px_-8px_rgba(255,30,66,0.5)]">
                <img
                  src={previewUrl}
                  alt="Motocicleta en análisis"
                  className="w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-[#FF1E42]/20 via-transparent to-[#9333EA]/30" />
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#FF1E42] via-white to-[#A855F7] animate-bounce shadow-[0_0_14px_#FF1E42]" />
                <div className="absolute inset-x-0 bottom-0 p-3 bg-black/75 backdrop-blur-sm">
                  <p className="font-display font-semibold text-sm text-white">
                    Analizando motocicleta...
                  </p>
                  <p className="text-xs text-white/65 mt-0.5">
                    Detectando modelo, cilindrada y rareza
                  </p>
                </div>
              </div>
            ) : (
              <div className="relative flex items-center justify-center">
                {/* Ambient Dual Neon Halo */}
                <div
                  className="absolute -inset-6 rounded-full bg-gradient-to-tr from-[#FF1E42]/30 via-transparent to-[#9333EA]/30 blur-2xl pointer-events-none"
                  aria-hidden="true"
                />
                {/* Outer Reticle Ring */}
                <div
                  className="absolute -inset-3 rounded-full border border-dashed border-white/15 pointer-events-none"
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={handleOpenCameraClick}
                  disabled={isAnalyzing}
                  className="group relative w-48 h-48 sm:w-52 sm:h-52 rounded-full bg-gradient-to-br from-[#FF1E42] via-[#D91B5C] to-[#9333EA] p-[3px] shadow-[0_18px_50px_-10px_rgba(255,30,66,0.65)] active:scale-[0.96] transition-transform duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF1E42]/50"
                >
                  <span className="w-full h-full rounded-full bg-[#0D0D14]/90 group-hover:bg-[#0D0D14]/75 transition-colors flex flex-col items-center justify-center gap-3 px-4">
                    <span className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FF1E42] to-[#9333EA] flex items-center justify-center text-white shadow-lg shadow-[#FF1E42]/30 group-hover:scale-105 transition-transform">
                      <Camera className="w-8 h-8" />
                    </span>
                    <span>
                      <span className="block font-display font-bold text-lg text-white">
                        Abrir Cámara
                      </span>
                      <span className="block text-xs text-white/60 mt-0.5">
                        Toca para escanear
                      </span>
                    </span>
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Secondary Gallery Action */}
          <div className="w-full max-w-xs flex flex-col gap-3">
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => galleryInputRef.current?.click()}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50"
            >
              <ImagePlus className="w-4 h-4 text-purple-400 shrink-0" />
              <span>Subir foto de la galería</span>
            </button>
          </div>

          {/* Hidden File Inputs */}
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            ref={nativeCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Clear Error / Non-Moto Alert */}
          {feedbackError && (
            <div
              role="alert"
              className="mt-6 w-full max-w-md rounded-2xl bg-[#FF1E42]/10 border border-[#FF1E42]/35 p-4 text-left flex items-start gap-3"
            >
              <AlertTriangle className="w-5 h-5 text-[#FF4D6A] shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <h3 className="font-display font-bold text-sm text-white">
                  {feedbackError.title}
                </h3>
                <p className="text-xs sm:text-sm text-white/80 mt-1 leading-relaxed">
                  {feedbackError.message}
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleOpenCameraClick}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#FF1E42] text-white text-xs font-semibold hover:brightness-110 transition-all"
                  >
                    Intentar de nuevo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedbackError(null);
                      setPreviewUrl(null);
                    }}
                    className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-white/70 hover:text-white"
                  >
                    Cerrar aviso
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Companion Info Column (Recent Captures & Rarity Tiers) */}
        <aside className="lg:col-span-5 flex flex-col gap-6">
          {/* Rarity Guide */}
          <div className="rounded-3xl bg-[#111119]/90 border border-white/[0.08] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span>Escala de rareza</span>
              </h2>
              <span className="font-mono text-xs text-white/55">
                {totalCaptured} en garaje
              </span>
            </div>

            <div className="divide-y divide-white/[0.07]">
              {RARITY_ORDER.map((key) => {
                const tier = RARITY_CONFIG[key];
                return (
                  <div
                    key={key}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-3.5 h-3.5 rounded-sm shrink-0 ${tier.frameClass}`}
                        aria-hidden="true"
                      />
                      <span className={`font-semibold text-sm ${tier.accentTextClass}`}>
                        {tier.label}
                      </span>
                    </div>
                    <span className="text-xs text-white/60 text-right truncate">
                      {tier.description}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Captures */}
          <div className="rounded-3xl bg-[#111119]/90 border border-white/[0.08] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-base text-white">
                Últimas capturas
              </h2>
              {recentCards.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenGarage}
                  className="text-xs font-semibold text-[#FF4D6A] hover:text-white transition-colors inline-flex items-center gap-1 min-h-[40px]"
                >
                  <span>Ver garaje</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {recentCards.length === 0 ? (
              <p className="text-sm text-white/55 leading-relaxed">
                Todavía no has cazado ninguna moto. Apunta con la cámara a la primera que veas aparcada o en ruta.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.07]">
                {recentCards.slice(0, 3).map((card) => {
                  const rarity = RARITY_CONFIG[card.rarity];
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => onSelectCard(card)}
                      className="w-full py-3 flex items-center gap-3.5 text-left hover:bg-white/[0.03] rounded-xl px-2 -mx-2 transition-colors min-h-[60px]"
                    >
                      <div
                        className={`w-12 h-12 rounded-xl p-[2px] shrink-0 ${rarity.frameClass}`}
                      >
                        <img
                          src={card.imageDataUrl}
                          alt={`${card.brand} ${card.model}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover rounded-[10px]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-display font-bold text-sm text-white truncate">
                          {card.brand} {card.model}
                        </p>
                        <p className="text-xs text-white/60 truncate mt-0.5">
                          <span className={rarity.accentTextClass}>{card.rarity}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono">
                            {formatPower(card.horsepowerHp, preferences.unitSystem)}
                          </span>
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-white/40 shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>

      {showLiveCamera && (
        <LiveCameraModal
          onCapture={(blob) => void processPhoto(blob)}
          onFallbackUpload={() => {
            setShowLiveCamera(false);
            nativeCameraInputRef.current?.click();
          }}
          onClose={() => setShowLiveCamera(false)}
        />
      )}
    </div>
  );
}
