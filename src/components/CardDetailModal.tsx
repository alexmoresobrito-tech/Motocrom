import { useEffect, useState } from 'react';
import { RotateCw, Share2, Trash2, X, Check } from 'lucide-react';
import type { MotoCard } from '../types/moto';
import { MotoCardView } from './MotoCardView';
import { shareMotoCard } from '../utils/shareCard';
import { triggerFlipFeedback } from '../utils/feedback';
import { usePreferences } from '../context/PreferencesContext';

interface CardDetailModalProps {
  card: MotoCard;
  autoFlipOnOpen?: boolean;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function CardDetailModal({
  card,
  autoFlipOnOpen = false,
  onDelete,
  onClose,
}: CardDetailModalProps) {
  const [flipped, setFlipped] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const { preferences } = usePreferences();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!autoFlipOnOpen) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(
      () => {
        setFlipped(true);
        triggerFlipFeedback();
      },
      prefersReducedMotion ? 0 : 220
    );
    return () => window.clearTimeout(timer);
  }, [autoFlipOnOpen, card.id]);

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
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#06060A]/92 backdrop-blur-lg px-4 py-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Detalles de ${card.brand} ${card.model}`}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar detalle del cromo"
        className="fixed top-4 right-4 z-50 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
      >
        <X className="w-5 h-5" />
      </button>

      <div className="w-full max-w-[360px] flex flex-col items-center my-auto">
        <MotoCardView
          card={card}
          variant="detail"
          flipped={flipped}
          onFlip={handleToggleFlip}
        />

        <div className="w-full mt-5 flex flex-col gap-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleToggleFlip}
              className="min-h-[48px] px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <RotateCw className="w-4 h-4 shrink-0" />
              <span>{flipped ? 'Ver foto' : 'Girar cromo'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleShare()}
              disabled={isSharing}
              className="min-h-[48px] px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#FF1E42]/20 hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-60 whitespace-nowrap"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span>{isSharing ? 'Creando...' : 'Compartir Cromo'}</span>
            </button>
          </div>

          {shareFeedback && (
            <p
              role="status"
              className="text-xs text-emerald-300 flex items-center justify-center gap-1.5 py-1 text-center"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{shareFeedback}</span>
            </p>
          )}

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-white/70 hover:text-[#FF4D6A] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>Eliminar del garaje</span>
            </button>
          ) : (
            <div className="rounded-xl bg-[#FF1E42]/10 border border-[#FF1E42]/30 p-3 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-white">
                ¿Seguro que quieres borrarla?
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/10 text-xs font-semibold text-white hover:bg-white/15"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(card.id)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#FF1E42] text-xs font-semibold text-white hover:brightness-110"
                >
                  Eliminar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
