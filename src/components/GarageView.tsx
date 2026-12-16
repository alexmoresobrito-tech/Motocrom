import { useMemo, useState } from 'react';
import { Camera, FilterX, Bike } from 'lucide-react';
import type { MotoCard, MotoRarity } from '../types/moto';
import { RARITY_CONFIG, RARITY_ORDER } from '../utils/rarity';
import { MotoCardView } from './MotoCardView';
import { LevelHeaderBar } from './LevelHeaderBar';
import type { LevelProgressInfo } from '../utils/progression';
import { usePreferences } from '../context/PreferencesContext';
import { getPowerUnitLabel } from '../utils/preferences';

interface GarageViewProps {
  levelInfo: LevelProgressInfo;
  cards: MotoCard[];
  isLoading: boolean;
  onSelectCard: (card: MotoCard) => void;
  onGoToScanner: () => void;
}

type RarityFilter = 'Todas' | MotoRarity;
type SortOrder = 'recent' | 'power' | 'rarity';

export function GarageView({
  levelInfo,
  cards,
  isLoading,
  onSelectCard,
  onGoToScanner,
}: GarageViewProps) {
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('Todas');
  const [brandFilter, setBrandFilter] = useState<string>('Todas');
  const [sortOrder, setSortOrder] = useState<SortOrder>('recent');
  const { preferences } = usePreferences();

  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    for (const card of cards) {
      if (card.brand) {
        set.add(card.brand.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [cards]);

  const rarityCounts = useMemo(() => {
    const counts: Record<MotoRarity, number> = {
      Común: 0,
      Rara: 0,
      Épica: 0,
      Legendaria: 0,
    };
    for (const c of cards) {
      if (counts[c.rarity] !== undefined) {
        counts[c.rarity] += 1;
      }
    }
    return counts;
  }, [cards]);

  const filteredCards = useMemo(() => {
    const result = cards.filter((card) => {
      if (rarityFilter !== 'Todas' && card.rarity !== rarityFilter) {
        return false;
      }
      if (
        brandFilter !== 'Todas' &&
        card.brand.trim().toLowerCase() !== brandFilter.toLowerCase()
      ) {
        return false;
      }
      return true;
    });

    if (sortOrder === 'power') {
      return [...result].sort((a, b) => b.horsepowerHp - a.horsepowerHp);
    }
    if (sortOrder === 'rarity') {
      return [...result].sort(
        (a, b) =>
          (RARITY_CONFIG[b.rarity]?.rankIndex ?? 0) -
          (RARITY_CONFIG[a.rarity]?.rankIndex ?? 0)
      );
    }
    return [...result].sort(
      (a, b) =>
        new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime()
    );
  }, [cards, rarityFilter, brandFilter, sortOrder]);

  const hasActiveFilters = rarityFilter !== 'Todas' || brandFilter !== 'Todas';

  return (
    <div className="w-full max-w-6xl mx-auto px-4 pt-5 pb-28 lg:py-8">
      <LevelHeaderBar levelInfo={levelInfo} />
      {/* Garage Summary Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white tracking-tight">
            Mi Garaje
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-white/65">
            <span className="font-mono font-bold text-white">
              {cards.length} {cards.length === 1 ? 'moto cazada' : 'motos cazadas'}
            </span>
            {cards.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300 font-mono">
                  {rarityCounts.Legendaria} Legendarias
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-purple-300 font-mono">
                  {rarityCounts.Épica} Épicas
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-400 font-mono">
                  {rarityCounts.Rara} Raras
                </span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onGoToScanner}
          className="hidden sm:inline-flex min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white text-sm font-semibold items-center gap-2 hover:brightness-110 transition-all shrink-0 whitespace-nowrap"
        >
          <Camera className="w-4 h-4 shrink-0" />
          <span>Escanear nueva moto</span>
        </button>
      </header>

      {/* Filters Toolbar */}
      {cards.length > 0 && (
        <section className="mt-5 flex flex-col gap-3">
          {/* Rarity Filter Tabs */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
            role="tablist"
            aria-label="Filtrar por rareza"
          >
            {(['Todas', ...RARITY_ORDER] as RarityFilter[]).map((tab) => {
              const active = rarityFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRarityFilter(tab)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white shadow-md shadow-[#FF1E42]/20'
                      : 'bg-white/[0.06] text-white/70 hover:bg-white/[0.11] hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {/* Brand & Sort Selectors */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5">
            <label className="flex flex-col gap-1 sm:w-52">
              <span className="sr-only">Filtrar por marca</span>
              <select
                value={brandFilter}
                onChange={(e) => setBrandFilter(e.target.value)}
                aria-label="Filtrar por marca"
                className="min-h-[44px] w-full rounded-xl bg-[#14141E] border border-white/10 px-3 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#FF1E42]"
              >
                <option value="Todas">Todas las marcas</option>
                {availableBrands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 sm:w-48">
              <span className="sr-only">Ordenar colección</span>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                aria-label="Ordenar colección"
                className="min-h-[44px] w-full rounded-xl bg-[#14141E] border border-white/10 px-3 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#FF1E42]"
              >
                <option value="recent">Más recientes</option>
                <option value="rarity">Mayor rareza</option>
                <option value="power">
                  Mayor potencia ({getPowerUnitLabel(preferences.unitSystem)})
                </option>
              </select>
            </label>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setRarityFilter('Todas');
                  setBrandFilter('Todas');
                }}
                className="col-span-2 sm:col-span-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-white/80 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <FilterX className="w-3.5 h-3.5 shrink-0" />
                <span>Limpiar filtros</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Collection Grid / Loading / Empty State */}
      {isLoading ? (
        <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[5/7] rounded-2xl bg-white/[0.04] border border-white/[0.06] animate-pulse"
            />
          ))}
        </div>
      ) : cards.length === 0 ? (
        <div className="mt-12 rounded-3xl bg-[#111119] border border-white/[0.08] p-8 sm:p-12 text-center max-w-md mx-auto flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FF1E42]/20 to-[#9333EA]/20 border border-white/10 flex items-center justify-center text-[#FF4D6A] mb-4">
            <Bike className="w-8 h-8" />
          </div>
          <h2 className="font-display font-bold text-xl text-white">
            Tu garaje está vacío
          </h2>
          <p className="text-sm text-white/60 mt-2 leading-relaxed">
            Sal a la calle, saca una foto a cualquier moto y desbloquea tu primer cromo coleccionable.
          </p>
          <button
            type="button"
            onClick={onGoToScanner}
            className="mt-6 min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-[#FF1E42] to-[#9333EA] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-lg shadow-[#FF1E42]/25 hover:brightness-110 transition-all"
          >
            <Camera className="w-4 h-4" />
            <span>Ir al Escáner</span>
          </button>
        </div>
      ) : filteredCards.length === 0 ? (
        <div className="mt-12 rounded-3xl bg-[#111119] border border-white/[0.08] p-8 text-center max-w-md mx-auto">
          <p className="font-display font-bold text-lg text-white">
            Sin resultados para este filtro
          </p>
          <p className="text-sm text-white/60 mt-1.5">
            Prueba cambiando la rareza o seleccionando todas las marcas.
          </p>
          <button
            type="button"
            onClick={() => {
              setRarityFilter('Todas');
              setBrandFilter('Todas');
            }}
            className="mt-4 min-h-[44px] px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold text-white transition-colors"
          >
            Mostrar todas
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {filteredCards.map((card) => (
            <MotoCardView
              key={card.id}
              card={card}
              variant="grid"
              onClick={() => onSelectCard(card)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
