import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Lock, MapPin, Search, Sparkles, X } from 'lucide-react';
import type { CatalogMoto, MotoCard, MotoCategory } from '../types/moto';
import { CATALOG_BRANDS, MOTO_CATALOG, matchCardToCatalog } from '../data/motoCatalog';
import { RARITY_CONFIG } from '../utils/rarity';
import { MotoCardView } from './MotoCardView';
import { triggerFlipFeedback } from '../utils/feedback';

interface CatalogViewProps {
  cards: MotoCard[];
  onSelectCard: (card: MotoCard) => void;
}

type CatalogStatusFilter = 'all' | 'unlocked' | 'locked';

function MotoSilhouetteSvg({
  category,
  className = 'w-24 h-16 text-white/18',
}: {
  category: MotoCategory;
  className?: string;
}) {
  switch (category) {
    case 'Deportiva':
      return (
        <svg viewBox="0 0 140 84" className={className} fill="currentColor" aria-hidden="true">
          {/* Sportbike: aggressive low clip-ons, full aerodynamic fairing, high swept tail */}
          <circle cx="30" cy="60" r="14" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <circle cx="108" cy="60" r="14" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <path d="M18 35 L39 40 L56 38 L78 24 L98 20 L103 25 L88 33 L109 58 L99 59 L86 42 L74 58 L46 58 L38 45 L14 38 Z" />
          {/* Windscreen & fairing belly */}
          <path d="M84 23 C91 18, 97 19, 102 25 L88 30 Z" opacity="0.7" />
          <path d="M52 57 L82 57 L78 44 L54 44 Z" opacity="0.85" />
        </svg>
      );

    case 'Naked':
      return (
        <svg viewBox="0 0 140 84" className={className} fill="currentColor" aria-hidden="true">
          {/* Naked: upright handlebar, muscular exposed tank, minimal headlight, visible trellis/engine */}
          <circle cx="31" cy="60" r="14" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <circle cx="107" cy="60" r="14" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <path d="M22 38 L44 39 L58 31 L82 29 L91 22 L96 24 L89 34 L107 58 L99 59 L86 38 L74 56 L50 56 L39 43 L20 42 Z" />
          {/* Exposed engine block */}
          <rect x="55" y="40" width="22" height="16" rx="4" opacity="0.8" />
          {/* Round/compact streetfighter lamp */}
          <circle cx="94" cy="32" r="4" opacity="0.9" />
        </svg>
      );

    case 'Scooter':
      return (
        <svg viewBox="0 0 140 84" className={className} fill="currentColor" aria-hidden="true">
          {/* Scooter: smaller wheels, step-through floorboard, tall front leg shield & windscreen */}
          <circle cx="34" cy="62" r="12" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <circle cx="104" cy="62" r="12" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <path d="M26 45 C32 35, 52 35, 62 43 L66 56 L82 56 L86 24 L96 20 L102 36 L106 60 L98 60 L91 41 L86 60 L44 60 L26 49 Z" />
          {/* Tall windscreen */}
          <path d="M87 22 L92 10 L97 19 Z" opacity="0.7" />
        </svg>
      );

    case 'Trail':
      return (
        <svg viewBox="0 0 140 84" className={className} fill="currentColor" aria-hidden="true">
          {/* Trail / Adventure: tall stance, front beak fender, high windscreen, rear luggage rack */}
          <circle cx="30" cy="60" r="14" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <circle cx="110" cy="60" r="14" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <path d="M18 33 L42 35 L58 28 L80 22 L92 14 L96 28 L108 32 L98 35 L110 59 L102 60 L90 38 L78 55 L50 55 L34 40 L18 37 Z" />
          {/* Top case / rear rack silhouette */}
          <rect x="20" y="24" width="16" height="10" rx="2" opacity="0.75" />
        </svg>
      );

    case 'Custom':
      return (
        <svg viewBox="0 0 140 84" className={className} fill="currentColor" aria-hidden="true">
          {/* Custom / Cruiser: long wheelbase, raked front fork, low scooped seat, teardrop tank */}
          <circle cx="28" cy="61" r="13.5" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <circle cx="112" cy="61" r="13.5" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <path d="M24 47 L46 47 L58 37 L82 32 L92 19 L99 21 L92 34 L112 59 L105 61 L88 38 L76 58 L46 58 L26 52 Z" />
          {/* Twin low exhaust pipes */}
          <rect x="26" y="55" width="46" height="5" rx="2.5" opacity="0.85" />
        </svg>
      );

    case 'Supermotard':
      return (
        <svg viewBox="0 0 140 84" className={className} fill="currentColor" aria-hidden="true">
          {/* Supermotard: high dirt fender, flat slim seat, upright bars, long-travel fork */}
          <circle cx="30" cy="60" r="14" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <circle cx="109" cy="60" r="14" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <path d="M22 33 L48 33 L68 27 L88 22 L94 25 L88 34 L108 37 L96 39 L109 59 L102 60 L87 37 L74 54 L52 54 L36 39 L20 37 Z" />
        </svg>
      );

    case 'Clásica':
      return (
        <svg viewBox="0 0 140 84" className={className} fill="currentColor" aria-hidden="true">
          {/* Clásica: flat bench seat, classic teardrop tank, round headlamp, twin rear shocks */}
          <circle cx="31" cy="60" r="14" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <circle cx="107" cy="60" r="14" fill="none" stroke="currentColor" strokeWidth="5.5" />
          <path d="M26 39 L58 39 C64 31, 78 30, 86 35 L91 27 L96 29 L91 38 L107 58 L100 60 L86 42 L74 56 L50 56 L36 44 L24 43 Z" />
          <circle cx="95" cy="35" r="4.5" opacity="0.9" />
        </svg>
      );
  }
}

function getSightingHint(entry: CatalogMoto): string {
  if (entry.rarity === 'Legendaria') {
    return 'Muy exclusiva: suele avistarse en concentraciones de alta gama, eventos de circuito, puertos míticos de fin de semana o frente a concesionarios oficiales.';
  }

  switch (entry.category) {
    case 'Scooter':
      return entry.displacementCc <= 150
        ? 'Muy habitual aparcada en aceras de zonas céntricas, oficinas, campus y calles comerciales en hora punta.'
        : 'Frecuente en vías de circunvalación, parkings de oficinas y desplazamientos interurbanos.';
    case 'Deportiva':
      return entry.displacementCc <= 500
        ? 'Suele verse en zonas urbanas jóvenes, aparcamientos universitarios y rutas reviradas cercanas a la ciudad.'
        : 'Habitual en rutas de montaña los sábados y domingos por la mañana, miradores moteros y alrededores de circuitos.';
    case 'Naked':
      return 'Muy común tanto en calles céntricas y terrazas urbanas como en carreteras secundarias de curvas los fines de semana.';
    case 'Trail':
      return 'Frecuente en puertos de montaña, áreas de servicio de autovía, miradores y rutas viajeras de fin de semana.';
    case 'Custom':
      return 'Suele aparecer en paseos marítimos, bulevares amplios, bares de temática motera y rutas tranquilas de domingo.';
    case 'Supermotard':
      return 'Habitual en zonas urbanas, tramos muy revirados de montaña, circuitos de karting y parkings de encuentro motero.';
    case 'Clásica':
      return 'Suele verse en barrios históricos, cafés con encanto, eventos retro y paseos tranquilos de fin de semana.';
  }
}

export function CatalogView({ cards, onSelectCard }: CatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<string>('Todas');
  const [statusFilter, setStatusFilter] = useState<CatalogStatusFilter>('all');
  const [lockedHintMoto, setLockedHintMoto] = useState<CatalogMoto | null>(null);
  const [expandedBrands, setExpandedBrands] = useState<Record<string, boolean>>(() => ({
    Yamaha: true,
    Honda: true,
    Ducati: true,
  }));

  const { unlockedByCatalogId, specialFinds } = useMemo(() => {
    const map = new Map<string, MotoCard>();
    const specials: MotoCard[] = [];

    // Cards are ordered newest-first; keep earliest or newest photo (newest-first shows latest shot)
    for (const card of cards) {
      const match = matchCardToCatalog(card);
      if (match) {
        if (!map.has(match.id)) {
          map.set(match.id, card);
        }
      } else {
        specials.push(card);
      }
    }

    return { unlockedByCatalogId: map, specialFinds: specials };
  }, [cards]);

  const totalCatalogModels = MOTO_CATALOG.length;
  const totalUnlockedInCatalog = unlockedByCatalogId.size;
  const completionPct = Math.round((totalUnlockedInCatalog / totalCatalogModels) * 100);

  const groupedBrands = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return CATALOG_BRANDS.filter(
      (brand) => selectedBrand === 'Todas' || selectedBrand === brand
    )
      .map((brand) => {
        const allForBrand = MOTO_CATALOG.filter((m) => m.brand === brand);
        const unlockedCount = allForBrand.filter((m) =>
          unlockedByCatalogId.has(m.id)
        ).length;

        const visibleModels = allForBrand.filter((m) => {
          const isUnlocked = unlockedByCatalogId.has(m.id);
          if (statusFilter === 'unlocked' && !isUnlocked) return false;
          if (statusFilter === 'locked' && isUnlocked) return false;
          if (query) {
            const hay = `${m.brand} ${m.model} ${m.category}`.toLowerCase();
            if (!hay.includes(query)) return false;
          }
          return true;
        });

        return {
          brand,
          totalCount: allForBrand.length,
          unlockedCount,
          visibleModels,
        };
      })
      .filter((group) => group.visibleModels.length > 0);
  }, [searchQuery, selectedBrand, statusFilter, unlockedByCatalogId]);

  const toggleBrand = (brand: string) => {
    setExpandedBrands((prev) => ({
      ...prev,
      [brand]: !prev[brand],
    }));
  };

  const isFiltering =
    searchQuery.trim().length > 0 ||
    selectedBrand !== 'Todas' ||
    statusFilter !== 'all';

  return (
    <div className="w-full max-w-6xl mx-auto px-4 pt-5 pb-28 lg:py-8">
      {/* Header & Global Pokédex Progress */}
      <header className="pb-5 border-b border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white tracking-tight">
              Catálogo MotoCromo
            </h1>
            <p className="text-xs sm:text-sm text-white/65 mt-1">
              Descubre los modelos reales más emblemáticos de Europa y desbloquea sus siluetas.
            </p>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <p className="font-mono text-lg font-extrabold text-white">
              {totalUnlockedInCatalog}{' '}
              <span className="text-white/45 font-normal">/ {totalCatalogModels}</span>
            </p>
            <p className="font-mono text-xs text-[#FF4D6A]">
              {completionPct}% completado
            </p>
          </div>
        </div>

        <div
          className="mt-3.5 h-2.5 w-full rounded-full bg-white/[0.07] overflow-hidden"
          role="progressbar"
          aria-valuenow={totalUnlockedInCatalog}
          aria-valuemin={0}
          aria-valuemax={totalCatalogModels}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#FF1E42] via-[#D91B5C] to-[#A855F7] transition-all duration-500"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </header>

      {/* Search & Filters */}
      <section className="mt-5 flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="relative sm:col-span-6">
            <Search className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar modelo, marca o categoría..."
              aria-label="Buscar en el catálogo"
              className="min-h-[44px] w-full rounded-xl bg-[#14141E] border border-white/10 pl-10 pr-3.5 text-xs sm:text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#FF1E42]"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              aria-label="Filtrar catálogo por marca"
              className="min-h-[44px] w-full rounded-xl bg-[#14141E] border border-white/10 px-3 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#FF1E42]"
            >
              <option value="Todas">Todas las marcas ({CATALOG_BRANDS.length})</option>
              {CATALOG_BRANDS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3 flex items-center gap-1 p-1 rounded-xl bg-[#14141E] border border-white/10">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'unlocked', label: 'Cazados' },
                { id: 'locked', label: 'Faltan' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`flex-1 min-h-[34px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Hallazgos Especiales (Captured models outside initial catalog) */}
      {specialFinds.length > 0 && selectedBrand === 'Todas' && statusFilter !== 'locked' && (
        <section className="mt-7">
          <div className="flex items-center justify-between gap-3 mb-3.5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <h2 className="font-display font-bold text-lg text-white">
                Hallazgos Especiales
              </h2>
            </div>
            <span className="font-mono text-xs text-amber-300">
              {specialFinds.length}{' '}
              {specialFinds.length === 1 ? 'descubrimiento' : 'descubrimientos'}
            </span>
          </div>
          <p className="text-xs text-white/60 mb-3.5">
            Motos exclusivas, clásicas o modelos fuera del catálogo base que has cazado en la calle.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {specialFinds
              .filter((card) => {
                if (!searchQuery.trim()) return true;
                const q = searchQuery.trim().toLowerCase();
                return `${card.brand} ${card.model} ${card.category}`
                  .toLowerCase()
                  .includes(q);
              })
              .map((card) => (
                <MotoCardView
                  key={card.id}
                  card={card}
                  variant="grid"
                  onClick={() => onSelectCard(card)}
                />
              ))}
          </div>
        </section>
      )}

      {/* Brand Accordions */}
      <div className="mt-7 flex flex-col gap-4">
        {groupedBrands.length === 0 ? (
          <div className="rounded-3xl bg-[#111119] border border-white/[0.08] p-8 text-center">
            <p className="font-display font-bold text-base text-white">
              No se encontraron modelos con ese criterio
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedBrand('Todas');
                setStatusFilter('all');
              }}
              className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
            >
              Restablecer búsqueda
            </button>
          </div>
        ) : (
          groupedBrands.map((group) => {
            const isExpanded =
              isFiltering ||
              group.unlockedCount > 0 ||
              Boolean(expandedBrands[group.brand]);

            return (
              <section
                key={group.brand}
                className="rounded-2xl bg-[#111119]/90 border border-white/[0.08] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleBrand(group.brand)}
                  aria-expanded={isExpanded}
                  className="w-full min-h-[56px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.03] transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-white/55 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-white/55 shrink-0" />
                    )}
                    <h2 className="font-display font-bold text-base sm:text-lg text-white truncate">
                      {group.brand}
                    </h2>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs font-semibold text-white/80">
                      {group.brand}: {group.unlockedCount} / {group.totalCount}
                    </span>
                    <div className="hidden sm:block w-24 h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#FF1E42] to-[#A855F7]"
                        style={{
                          width: `${Math.round(
                            (group.unlockedCount / group.totalCount) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-1 border-t border-white/[0.06] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                    {group.visibleModels.map((entry: CatalogMoto) => {
                      const matchedCard = unlockedByCatalogId.get(entry.id);
                      const rarity = RARITY_CONFIG[entry.rarity];

                      if (matchedCard) {
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => onSelectCard(matchedCard)}
                            className={`group text-left rounded-2xl p-[2px] transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] ${rarity.frameClass} ${rarity.glowShadowClass}`}
                          >
                            <div
                              className={`rounded-[14px] overflow-hidden ${rarity.innerSurfaceClass} h-full flex flex-col`}
                            >
                              <div className="relative aspect-[4/3] w-full bg-[#09090D] overflow-hidden">
                                <img
                                  src={matchedCard.imageDataUrl}
                                  alt={`${entry.brand} ${entry.model}`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#0D0D14] to-transparent" />
                              </div>
                              <div className="p-2.5 sm:p-3 flex flex-col justify-between flex-1">
                                <div>
                                  <p className={`text-[10px] font-bold ${rarity.accentTextClass}`}>
                                    {entry.rarity}
                                  </p>
                                  <h3 className="font-display font-bold text-xs sm:text-sm text-white truncate mt-0.5">
                                    {entry.model}
                                  </h3>
                                </div>
                                <p className="text-[11px] text-white/55 font-mono mt-1.5">
                                  {entry.displacementCc > 0
                                    ? `${entry.displacementCc} cc`
                                    : 'Eléctrica'}{' '}
                                  · {entry.category}
                                </p>
                              </div>
                            </div>
                          </button>
                        );
                      }

                      // Locked Silhouette Card (Interactive with Sighting Hint)
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => {
                            triggerFlipFeedback();
                            setLockedHintMoto(entry);
                          }}
                          className="group text-left rounded-2xl bg-[#0B0B11] border border-white/[0.07] hover:border-white/20 overflow-hidden flex flex-col opacity-90 hover:opacity-100 transition-all active:scale-[0.98]"
                        >
                          <div className="relative aspect-[4/3] w-full bg-gradient-to-b from-[#13131D] to-[#09090D] flex items-center justify-center">
                            <MotoSilhouetteSvg category={entry.category} />
                            <span
                              className="absolute top-2.5 right-2.5 text-white/30 group-hover:text-white/60 transition-colors"
                              aria-label="Modelo bloqueado"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </span>
                          </div>
                          <div className="p-2.5 sm:p-3 flex flex-col justify-between flex-1 border-t border-white/[0.05] w-full">
                            <div>
                              <p className={`text-[10px] font-bold opacity-80 ${rarity.accentTextClass}`}>
                                {entry.rarity}
                              </p>
                              <h3 className="font-display font-semibold text-xs sm:text-sm text-white/70 group-hover:text-white truncate mt-0.5">
                                {entry.model}
                              </h3>
                            </div>
                            <p className="text-[11px] text-white/45 font-mono mt-1.5">
                              {entry.displacementCc > 0
                                ? `${entry.displacementCc} cc`
                                : 'Eléctrica'}{' '}
                              · {entry.category}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })
        )}
      </div>

      {/* Locked Motorcycle Hint Modal (No photo revealed) */}
      {lockedHintMoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md px-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Pista para ${lockedHintMoto.brand} ${lockedHintMoto.model}`}
          onClick={() => setLockedHintMoto(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#111119] border border-white/15 p-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLockedHintMoto(null)}
              aria-label="Cerrar pista"
              className="absolute top-4 right-4 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-white/[0.07] hover:bg-white/15 text-white/75 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="w-full h-32 rounded-2xl bg-gradient-to-b from-[#171724] to-[#0B0B11] border border-white/[0.07] flex items-center justify-center mb-4">
                <MotoSilhouetteSvg
                  category={lockedHintMoto.category}
                  className="w-32 h-20 text-white/25"
                />
              </div>

              <p
                className={`text-xs font-bold tracking-wide ${
                  RARITY_CONFIG[lockedHintMoto.rarity].accentTextClass
                }`}
              >
                {lockedHintMoto.rarity} · Por descubrir
              </p>
              <h3 className="font-display font-extrabold text-xl text-white mt-1">
                {lockedHintMoto.brand} {lockedHintMoto.model}
              </h3>

              <div className="w-full mt-4 pt-4 border-t border-white/10 grid grid-cols-2 gap-3 text-left">
                <div>
                  <p className="text-[11px] text-white/50">Categoría</p>
                  <p className="text-sm font-semibold text-white mt-0.5">
                    {lockedHintMoto.category}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-white/50">Cilindrada aprox.</p>
                  <p className="font-mono text-sm font-semibold text-white mt-0.5">
                    {lockedHintMoto.displacementCc > 0
                      ? `${lockedHintMoto.displacementCc} cc`
                      : 'Eléctrica'}
                  </p>
                </div>
              </div>

              <div className="w-full mt-4 rounded-2xl bg-white/[0.04] border border-white/[0.08] p-3.5 text-left">
                <p className="text-xs font-semibold text-[#FF4D6A] flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>Dónde suele verse</span>
                </p>
                <p className="text-xs text-white/80 leading-relaxed">
                  {getSightingHint(lockedHintMoto)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setLockedHintMoto(null)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold text-white transition-colors"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
