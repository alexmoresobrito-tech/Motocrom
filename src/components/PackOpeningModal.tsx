import { useEffect, useState } from 'react';
import {
  RotateCw,
  LayoutGrid,
  Camera,
  X,
  Zap,
  Award,
  ArrowUpCircle,
  BookOpen,
  Share2,
  Check,
} from 'lucide-react';
import type { CaptureRewardSummary, CatalogMoto, MotoCard } from '../types/moto';
import { RARITY_CONFIG } from '../utils/rarity';
import { MotoCardView } from './MotoCardView';
import { shareMotoCard } from '../utils/shareCard';
import {
  triggerFlipFeedback,
  triggerLevelUpFeedback,
  triggerPackOpenFeedback,
} from '../utils/feedback';
import { usePreferences } from '../context/PreferencesContext';

interface PackOpeningModalProps {
  card: MotoCard;
  rewardSummary?: CaptureRewardSummary | null;
  catalogMatch?: CatalogMoto | null;
  onGoToGarage: () => void;
  onScanAnother: () => void;
  onClose: () => void;
}

type OpeningStage = 'sealed' | 'burst' | 'revealed';

export function PackOpeningModal({
  card,
  rewardSummary,
  catalogMatch,
  onGoToGarage,
  onScanAnother,
  onClose,
}: PackOpeningModalProps) {
  const [stage, setStage] = useState<OpeningStage>('sealed');
  const [flipped, setFlipped] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const { preferences } = usePreferences();

  const rarity = RARITY_CONFIG[card.rarity] ?? RARITY_CONFIG.Común;

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setStage('revealed');
    }
  }, []);

  const handleOpenPack = () => {
    if (stage !== 'sealed') return;
    triggerPackOpenFeedback(card.rarity);
    setStage('burst');
    window.setTimeout(() => {
      setStage('revealed');
      if (rewardSummary?.leveledUp) {
        triggerLevelUpFeedback();
      }
    }, 420);
  };

  const handleToggleFlip = () => {
    triggerFlipFeedback();
    setFlipped((prev) => !prev);
  };

  const handleShare = async () => {
    if (isSharing) return;
    setIsSharing(true);
    setShareFeedback(null);
    try {
      const outcome = await shareMotoCard(card, preferences.unitSystem);
      setShareFeedback(
        outcome === 'shared'
          ? '¡Cromo compartido!'
          : 'Imagen PNG descargada lista para WhatsApp o redes.'
      );
    } catch (err: unknown) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setShareFeedback('No se pudo generar la imagen para compartir.');
      }
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060609]/95 backdrop-blur-xl px-4 py-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Apertura de nuevo cromo MotoCromo"
    >
      {/* Ambient Rarity Radial Glow */}
      <div
        className={`pointer-events-none fixed inset-0 bg-radial ${rarity.packBurstClass} transition-opacity duration-500 ${
          stage === 'sealed' ? 'opacity-60' : 'opacity-100'
        }`}
        aria-hidden="true"
      />

      {stage === 'revealed' && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar revelación"
          className="fixed top-4 right-4 z-50 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      )}

      {stage === 'sealed' && (
        <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full">
          {rewardSummary && (
            <div className="mb-4 w-full rounded-2xl bg-[#13131D]/95 border border-white/15 px-4 py-3 flex items-center justify-between gap-3 xp-pop-anim">
              <div className="flex items-center gap-2.5 text-left min-w-0">
                <Zap className="w-5 h-5 text-amber-300 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    {rewardSummary.isDuplicate
                      ? 'Moto repetida (25% XP)'
                      : 'Cromo nuevo registrado'}
                  </p>
                  <p className="text-[11px] text-white/60 truncate">
                    {catalogMatch
                      ? `Desbloqueada en Catálogo: ${catalogMatch.model}`
                      : 'Añadida a Hallazgos Especiales'}
                  </p>
                </div>
              </div>
              <span className="font-mono text-sm font-extrabold text-amber-300 shrink-0">
                +{rewardSummary.xpGainedFromCard} XP
              </span>
            </div>
          )}

          <p className="text-xs font-semibold tracking-wider text-white/60 mb-1.5">
            Moto identificada y guardada
          </p>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-white mb-6">
            Cromo listo para abrir
          </h2>

          {/* Sealed Collector Pack */}
          <button
            type="button"
            onClick={handleOpenPack}
            className={`group relative w-64 aspect-[5/7] rounded-3xl p-[3px] pack-idle-anim focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1E42] ${rarity.frameClass} ${rarity.glowShadowClass}`}
          >
            <div className="relative w-full h-full rounded-[21px] bg-[#0B0B12] overflow-hidden flex flex-col items-center justify-between p-6">
              <div className="w-full flex items-center justify-between text-[11px] font-mono text-white/50">
                <span>MOTODEX</span>
                <span>#{String(card.serialNumber).padStart(3, '0')}</span>
              </div>

              <div className="flex flex-col items-center gap-3">
                <div className="w-20 h-20 rounded-full border border-white/15 bg-gradient-to-br from-[#FF1E42]/25 to-[#9333EA]/25 flex items-center justify-center shadow-inner">
                  <svg viewBox="0 0 40 40" className="w-10 h-10 text-white" fill="none">
                    <circle cx="11" cy="27" r="6" stroke="currentColor" strokeWidth="2.2" />
                    <circle cx="29" cy="27" r="6" stroke="currentColor" strokeWidth="2.2" />
                    <path
                      d="M11 27L16 17H23L29 27M18 17L21 12H26"
                      stroke="#FF1E42"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <span className={`font-display font-bold text-lg ${rarity.accentTextClass}`}>
                  Rareza {card.rarity}
                </span>
              </div>

              <span className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white font-semibold text-sm shadow-lg shadow-[#FF1E42]/25 group-hover:brightness-110 transition-all">
                Tocar para revelar
              </span>
            </div>
          </button>
        </div>
      )}

      {stage === 'burst' && (
        <div className="relative z-10 flex flex-col items-center justify-center">
          <div
            className={`w-48 h-48 rounded-full blur-2xl opacity-90 scale-150 transition-transform duration-300 ${rarity.frameClass}`}
          />
          <p className="font-display font-extrabold text-2xl text-white mt-6 tracking-wide">
            Desbloqueando cromo...
          </p>
        </div>
      )}

      {stage === 'revealed' && (
        <div className="relative z-10 w-full max-w-md flex flex-col items-center card-reveal-anim my-auto">
          <div className="text-center mb-3">
            <p className={`text-xs font-bold tracking-wider ${rarity.accentTextClass}`}>
              {rewardSummary?.isDuplicate ? 'Captura repetida' : 'Nueva captura'} ·{' '}
              {card.rarity}
            </p>
            <h2 className="font-display font-extrabold text-xl sm:text-2xl text-white mt-0.5">
              {card.brand} {card.model}
            </h2>
          </div>

          {rewardSummary && (
            <div className="w-full max-w-[360px] mb-3.5 flex flex-col gap-2 xp-pop-anim">
              {rewardSummary.leveledUp && (
                <div className="rounded-2xl bg-gradient-to-r from-[#FF1E42]/25 via-[#D91B5C]/20 to-[#9333EA]/25 border border-[#FF4D6A]/50 px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ArrowUpCircle className="w-5 h-5 text-[#FF4D6A] shrink-0" />
                    <div className="min-w-0">
                      <p className="font-display font-extrabold text-sm text-white">
                        ¡Subida de Nivel!
                      </p>
                      <p className="text-xs text-white/80 truncate">
                        Nivel {rewardSummary.previousLevel} → Nivel{' '}
                        {rewardSummary.newLevel} · {rewardSummary.newRank}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-[#12121B]/95 border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-white/80 min-w-0">
                  <Zap className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="truncate">
                    {rewardSummary.isDuplicate
                      ? 'Moto repetida en garaje (25% XP)'
                      : 'Experiencia de captura'}
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-amber-300 shrink-0">
                  +{rewardSummary.xpGainedFromCard} XP
                </span>
              </div>

              {rewardSummary.newlyUnlockedAchievements.map((ach) => (
                <div
                  key={ach.id}
                  className="rounded-xl bg-purple-500/15 border border-purple-400/35 px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2 text-xs text-white min-w-0">
                    <Award className="w-4 h-4 text-purple-300 shrink-0" />
                    <span className="truncate">
                      Logro desbloqueado: <strong>{ach.title}</strong>
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-purple-300 shrink-0">
                    +{ach.xpBonus} XP
                  </span>
                </div>
              ))}

              <div className="px-1 flex items-center justify-center gap-1.5 text-[11px] text-white/60">
                <BookOpen className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>
                  {catalogMatch
                    ? `Registrada en el Catálogo (${catalogMatch.brand})`
                    : 'Añadida a Hallazgos Especiales en Catálogo'}
                </span>
              </div>
            </div>
          )}

          <MotoCardView
            card={card}
            variant="detail"
            flipped={flipped}
            onFlip={handleToggleFlip}
          />

          <div className="w-full max-w-[360px] mt-5 flex flex-col gap-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleToggleFlip}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <RotateCw className="w-4 h-4 shrink-0" />
                <span>{flipped ? 'Ver foto' : 'Ver ficha'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleShare()}
                disabled={isSharing}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>{isSharing ? 'Creando...' : 'Compartir Cromo'}</span>
              </button>
            </div>

            {shareFeedback && (
              <p
                role="status"
                className="text-xs text-emerald-300 flex items-center justify-center gap-1.5 py-0.5 text-center"
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{shareFeedback}</span>
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onScanAnother}
                className="min-h-[48px] px-4 py-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>Otra moto</span>
              </button>

              <button
                type="button"
                onClick={onGoToGarage}
                className="min-h-[48px] px-4 py-3 rounded-xl bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#FF1E42]/25 hover:brightness-110 active:scale-[0.99] transition-all whitespace-nowrap"
              >
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <span>Mi Garaje</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
