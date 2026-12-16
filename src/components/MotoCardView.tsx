import { useState } from 'react';
import { RotateCw, Bike } from 'lucide-react';
import type { MotoCard } from '../types/moto';
import { RARITY_CONFIG } from '../utils/rarity';
import { usePreferences } from '../context/PreferencesContext';
import { formatPower, formatTopSpeed } from '../utils/preferences';

interface MotoCardViewProps {
  card: MotoCard;
  variant?: 'grid' | 'detail';
  flipped?: boolean;
  onFlip?: () => void;
  onClick?: () => void;
}

function formatSerial(num: number): string {
  return `#${String(num).padStart(3, '0')}`;
}

function formatDateEs(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function RarityMark({ rank }: { rank: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {Array.from({ length: rank }).map((_, idx) => (
        <svg key={idx} viewBox="0 0 12 12" className="w-2.5 h-2.5 fill-current">
          <path d="M6 0.8L7.6 4.4L11.2 6L7.6 7.6L6 11.2L4.4 7.6L0.8 6L4.4 4.4L6 0.8Z" />
        </svg>
      ))}
    </span>
  );
}

export function MotoCardView({
  card,
  variant = 'grid',
  flipped = false,
  onFlip,
  onClick,
}: MotoCardViewProps) {
  const [imageError, setImageError] = useState(false);
  const { preferences } = usePreferences();
  const rarity = RARITY_CONFIG[card.rarity] ?? RARITY_CONFIG.Común;

  if (variant === 'grid') {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`group relative w-full text-left rounded-2xl p-[2.5px] transition-transform duration-200 active:scale-[0.98] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1E42] ${rarity.frameClass} ${rarity.glowShadowClass}`}
      >
        <div
          className={`relative rounded-[13.5px] overflow-hidden ${rarity.innerSurfaceClass} flex flex-col h-full`}
        >
          {/* Top Engraved Strip */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/10">
            <span className="font-mono text-[11px] font-semibold text-white/60">
              {formatSerial(card.serialNumber)}
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-bold tracking-wide ${rarity.accentTextClass}`}
            >
              <RarityMark rank={rarity.rankIndex} />
              <span>{card.rarity}</span>
            </span>
          </div>

          {/* Photo Frame */}
          <div className="relative aspect-[4/3] w-full bg-[#09090D] overflow-hidden">
            {!imageError ? (
              <img
                src={card.imageDataUrl}
                alt={`${card.brand} ${card.model}`}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#161622] to-[#09090D] text-white/40 gap-1">
                <Bike className="w-7 h-7" />
                <span className="text-[11px] font-medium px-2 text-center truncate max-w-full">
                  {card.brand} {card.model}
                </span>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0D0D14] via-[#0D0D14]/45 to-transparent pointer-events-none" />
          </div>

          {/* Identity & Key Telemetry */}
          <div className="px-3 pt-2 pb-3 flex flex-col gap-1.5 flex-1 justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-white/60 truncate">
                {card.brand}
                {card.isDuplicate && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="text-amber-300">Repetida</span>
                  </>
                )}
              </p>
              <h3 className="font-display font-bold text-sm sm:text-base text-white leading-snug truncate">
                {card.model}
              </h3>
              <p className="text-[11px] text-white/55 truncate mt-0.5">
                {card.year} <span aria-hidden="true">·</span> {card.category}
              </p>
            </div>

            <div className="pt-2 mt-1 border-t border-white/10 flex items-center justify-between font-mono text-xs text-white/90">
              <span>
                {card.displacementCc > 0 ? `${card.displacementCc} cc` : 'Eléctrica'}
              </span>
              <span className="text-[#FF4D6A] font-semibold">
                {formatPower(card.horsepowerHp, preferences.unitSystem)}
              </span>
            </div>
          </div>
        </div>
      </button>
    );
  }

  // Detail interactive 3D flippable card
  return (
    <div className="perspective-1200 w-full max-w-[360px] mx-auto">
      <div
        role="button"
        tabIndex={0}
        onClick={onFlip}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onFlip?.();
          }
        }}
        aria-label={
          flipped
            ? `Anverso del cromo ${card.brand} ${card.model}. Pulsa para ver la foto.`
            : `Reverso del cromo ${card.brand} ${card.model}. Pulsa para ver las especificaciones completas.`
        }
        className={`relative w-full aspect-[5/7.4] preserve-3d transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1E42] rounded-3xl ${
          flipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* FRONT FACE */}
        <div
          className={`absolute inset-0 backface-hidden rounded-3xl p-[3px] ${rarity.frameClass} ${rarity.glowShadowClass}`}
        >
          <div
            className={`relative w-full h-full rounded-[21px] overflow-hidden ${rarity.innerSurfaceClass} flex flex-col`}
          >
            {/* Top Strip */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-white/70">
                  {formatSerial(card.serialNumber)}
                </span>
                <span className="text-white/25" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-medium text-white/65">
                  {card.category}
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold tracking-wide ${rarity.accentTextClass}`}
              >
                <RarityMark rank={rarity.rankIndex} />
                <span>{card.rarity}</span>
              </span>
            </div>

            {/* Photo */}
            <div className="relative flex-1 min-h-0 bg-[#09090D] overflow-hidden">
              {!imageError ? (
                <img
                  src={card.imageDataUrl}
                  alt={`${card.brand} ${card.model}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#161622] to-[#09090D] text-white/40 gap-2">
                  <Bike className="w-12 h-12" />
                  <span className="text-sm font-medium">{card.brand}</span>
                </div>
              )}
              <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-black/45 to-transparent pointer-events-none" />
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0B0B11] via-[#0B0B11]/65 to-transparent pointer-events-none" />
              <div className="absolute bottom-3 left-4 right-4">
                <p className="text-xs font-semibold tracking-wider text-white/75">
                  {card.brand} <span aria-hidden="true">·</span> {card.year}
                </p>
                <h2 className="font-display font-extrabold text-2xl text-white leading-tight truncate">
                  {card.model}
                </h2>
              </div>
            </div>

            {/* Bottom Telemetry Bar */}
            <div className="px-4 py-3.5 bg-black/35 border-t border-white/10">
              <div className="grid grid-cols-3 divide-x divide-white/10 text-center">
                <div className="pr-2">
                  <p className="text-[11px] text-white/55">Cilindrada</p>
                  <p className="font-mono text-sm font-bold text-white mt-0.5">
                    {card.displacementCc > 0 ? `${card.displacementCc} cc` : 'Eléc.'}
                  </p>
                </div>
                <div className="px-2">
                  <p className="text-[11px] text-white/55">Potencia</p>
                  <p className="font-mono text-sm font-bold text-[#FF4D6A] mt-0.5">
                    {formatPower(card.horsepowerHp, preferences.unitSystem)}
                  </p>
                </div>
                <div className="pl-2">
                  <p className="text-[11px] text-white/55">Vel. máx</p>
                  <p className="font-mono text-sm font-bold text-purple-300 mt-0.5">
                    {formatTopSpeed(card.topSpeedKmh, preferences.unitSystem)}
                  </p>
                </div>
              </div>
              <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-center gap-1.5 text-[11px] text-white/55">
                <RotateCw className="w-3.5 h-3.5" />
                <span>Toca la carta para girar y ver ficha completa</span>
              </div>
            </div>
          </div>
        </div>

        {/* BACK FACE */}
        <div
          className={`absolute inset-0 backface-hidden rotate-y-180 rounded-3xl p-[3px] ${rarity.frameClass} ${rarity.glowShadowClass}`}
        >
          <div className="relative w-full h-full rounded-[21px] overflow-hidden bg-[#0E0E15] flex flex-col justify-between p-5">
            <div>
              {/* Back Header */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white/60 truncate">
                    {card.brand} <span aria-hidden="true">·</span> {card.year}
                  </p>
                  <h3 className="font-display font-bold text-xl text-white leading-tight truncate">
                    {card.model}
                  </h3>
                </div>
                <div className="text-right shrink-0">
                  <span className={`block text-xs font-bold ${rarity.accentTextClass}`}>
                    {card.rarity}
                  </span>
                  <span className="font-mono text-[11px] text-white/50">
                    {formatSerial(card.serialNumber)}
                  </span>
                </div>
              </div>

              {/* Technical Spec Table */}
              <dl className="mt-3 divide-y divide-white/[0.07] text-sm">
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-white/55 text-xs">Categoría</dt>
                  <dd className="font-semibold text-white text-xs text-right">{card.category}</dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-white/55 text-xs">Motor</dt>
                  <dd className="font-medium text-white/90 text-xs text-right truncate max-w-[65%]">
                    {card.engineConfig}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-white/55 text-xs">Cilindrada</dt>
                  <dd className="font-mono font-semibold text-white text-xs">
                    {card.displacementCc > 0 ? `${card.displacementCc} cc` : 'Propulsión eléctrica'}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-white/55 text-xs">Potencia</dt>
                  <dd className="font-mono font-semibold text-[#FF4D6A] text-xs">
                    {formatPower(card.horsepowerHp, preferences.unitSystem)}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-white/55 text-xs">Velocidad máx.</dt>
                  <dd className="font-mono font-semibold text-purple-300 text-xs">
                    {formatTopSpeed(card.topSpeedKmh, preferences.unitSystem)}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-white/55 text-xs">Peso aproximado</dt>
                  <dd className="font-mono font-semibold text-white text-xs">
                    {card.weightKg} kg
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-white/55 text-xs">Valor estimado</dt>
                  <dd className="font-mono font-semibold text-amber-300 text-xs">
                    {card.estimatedPriceEur}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-white/55 text-xs">Cazada el</dt>
                  <dd className="font-mono text-white/75 text-xs">
                    {formatDateEs(card.capturedAt)}
                  </dd>
                </div>
              </dl>

              {/* Collector Note */}
              <div className="mt-3 pt-3 border-t border-white/10">
                <p className="text-[11px] font-semibold text-white/50 mb-1">
                  Nota de colección
                </p>
                <p className="text-xs text-white/80 leading-relaxed">
                  {card.funFact}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-center gap-1.5 text-[11px] text-white/55">
              <RotateCw className="w-3.5 h-3.5" />
              <span>Toca para volver a la fotografía</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
