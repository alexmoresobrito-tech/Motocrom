import type { MotoRarity } from '../types/moto';

export interface RarityVisualConfig {
  label: MotoRarity;
  frameClass: string;
  innerSurfaceClass: string;
  accentTextClass: string;
  glowShadowClass: string;
  packBurstClass: string;
  rankIndex: number;
  description: string;
}

export const RARITY_CONFIG: Record<MotoRarity, RarityVisualConfig> = {
  Común: {
    label: 'Común',
    frameClass: 'bg-gradient-to-br from-slate-400 via-slate-600 to-slate-500',
    innerSurfaceClass: 'bg-[#12131A]',
    accentTextClass: 'text-slate-300',
    glowShadowClass: 'shadow-[0_12px_30px_-10px_rgba(148,163,184,0.35)]',
    packBurstClass: 'from-slate-400/35 via-slate-600/15 to-transparent',
    rankIndex: 1,
    description: 'Urbana o superventas popular',
  },
  Rara: {
    label: 'Rara',
    frameClass: 'bg-gradient-to-br from-cyan-400 via-blue-600 to-indigo-500',
    innerSurfaceClass: 'bg-[#0F1420]',
    accentTextClass: 'text-sky-400',
    glowShadowClass: 'shadow-[0_14px_34px_-8px_rgba(56,189,248,0.45)]',
    packBurstClass: 'from-sky-400/45 via-blue-600/20 to-transparent',
    rankIndex: 2,
    description: 'Prestaciones medias-altas o clásica cuidada',
  },
  Épica: {
    label: 'Épica',
    frameClass: 'bg-gradient-to-br from-fuchsia-400 via-purple-600 to-violet-500',
    innerSurfaceClass: 'bg-[#151022]',
    accentTextClass: 'text-purple-300',
    glowShadowClass: 'shadow-[0_16px_40px_-8px_rgba(168,85,247,0.58)]',
    packBurstClass: 'from-purple-500/55 via-fuchsia-500/25 to-transparent',
    rankIndex: 3,
    description: 'Superbike, edición especial o alta gama',
  },
  Legendaria: {
    label: 'Legendaria',
    frameClass: 'legendary-border-animated',
    innerSurfaceClass: 'bg-[#18140B] legendary-sheen',
    accentTextClass: 'text-amber-300',
    glowShadowClass: 'shadow-[0_18px_46px_-6px_rgba(245,158,11,0.65)]',
    packBurstClass: 'from-amber-400/65 via-orange-500/30 to-transparent',
    rankIndex: 4,
    description: 'Exclusiva, limitada o icono de colección',
  },
};

export const RARITY_ORDER: MotoRarity[] = ['Común', 'Rara', 'Épica', 'Legendaria'];
