import type {
  AchievementDefinition,
  AchievementId,
  CaptureRewardSummary,
  MotoCard,
  MotoRarity,
  ProgressionState,
} from '../types/moto';

const PROGRESSION_STORAGE_KEY = 'motodex_progression_v1';

export const XP_BY_RARITY: Record<MotoRarity, number> = {
  Común: 50,
  Rara: 150,
  Épica: 400,
  Legendaria: 1000,
};

export const DUPLICATE_XP_RATIO = 0.25;
export const ACHIEVEMENT_XP_BONUS = 200;

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'primera_caza',
    title: 'Primera Caza',
    description: 'Captura tu primera moto en la calle.',
    xpBonus: ACHIEVEMENT_XP_BONUS,
  },
  {
    id: 'garaje_lleno',
    title: 'Garaje Lleno',
    description: 'Consigue 10 motos distintas en tu colección.',
    xpBonus: ACHIEVEMENT_XP_BONUS,
  },
  {
    id: 'cazador_de_oro',
    title: 'Cazador de Oro',
    description: 'Consigue tu primera moto Legendaria.',
    xpBonus: ACHIEVEMENT_XP_BONUS,
  },
  {
    id: 'fiebre_japonesa',
    title: 'Fiebre Japonesa',
    description: 'Captura 3 motos de marcas japonesas (Yamaha, Honda, Kawasaki o Suzuki).',
    xpBonus: ACHIEVEMENT_XP_BONUS,
  },
  {
    id: 'pasion_italiana',
    title: 'Pasión Italiana',
    description: 'Captura 2 motos de marcas italianas (Ducati, Aprilia o MV Agusta).',
    xpBonus: ACHIEVEMENT_XP_BONUS,
  },
  {
    id: 'todo_terreno',
    title: 'Todo Terreno',
    description: 'Captura al menos una Trail y una Supermotard.',
    xpBonus: ACHIEVEMENT_XP_BONUS,
  },
];

const JAPANESE_BRANDS = ['yamaha', 'honda', 'kawasaki', 'suzuki'];
const ITALIAN_BRANDS = ['ducati', 'aprilia', 'mv agusta'];

export function normalizeBrandModelKey(brand: string, model: string): string {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  return `${norm(brand)}::${norm(model)}`;
}

export function getRankForLevel(level: number): string {
  if (level >= 15) return 'Leyenda del Motor';
  if (level >= 12) return 'Coleccionista Pro';
  if (level >= 8) return 'Cazador de Asfalto';
  if (level >= 5) return 'Motero Urbano';
  if (level >= 3) return 'Novato';
  return 'Peatón';
}

export interface LevelProgressInfo {
  level: number;
  rank: string;
  totalXp: number;
  xpIntoLevel: number;
  xpRequiredForNext: number;
  xpRemaining: number;
  progressPercent: number;
}

/**
 * Each level requires 500 XP more than the previous level:
 * L1 -> L2: 500 XP
 * L2 -> L3: 1000 XP
 * L3 -> L4: 1500 XP
 * L -> L+1: L * 500 XP
 */
export function getLevelInfo(totalXpInput: number): LevelProgressInfo {
  const totalXp = Math.max(0, Math.floor(totalXpInput));
  let level = 1;
  let remaining = totalXp;

  while (remaining >= level * 500) {
    remaining -= level * 500;
    level += 1;
  }

  const xpRequiredForNext = level * 500;
  const xpIntoLevel = remaining;
  const xpRemaining = xpRequiredForNext - xpIntoLevel;
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round((xpIntoLevel / xpRequiredForNext) * 100))
  );

  return {
    level,
    rank: getRankForLevel(level),
    totalXp,
    xpIntoLevel,
    xpRequiredForNext,
    xpRemaining,
    progressPercent,
  };
}

export function isAchievementSatisfied(
  id: AchievementId,
  cards: MotoCard[]
): boolean {
  const normBrand = (b: string) =>
    b
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  switch (id) {
    case 'primera_caza':
      return cards.length >= 1;
    case 'garaje_lleno': {
      const distinct = new Set(
        cards.map((c) => normalizeBrandModelKey(c.brand, c.model))
      );
      return distinct.size >= 10;
    }
    case 'cazador_de_oro':
      return cards.some((c) => c.rarity === 'Legendaria');
    case 'fiebre_japonesa': {
      const count = cards.filter((c) =>
        JAPANESE_BRANDS.some((jb) => normBrand(c.brand).includes(jb))
      ).length;
      return count >= 3;
    }
    case 'pasion_italiana': {
      const count = cards.filter((c) =>
        ITALIAN_BRANDS.some((ib) => normBrand(c.brand).includes(ib))
      ).length;
      return count >= 2;
    }
    case 'todo_terreno': {
      const hasTrail = cards.some((c) => c.category === 'Trail');
      const hasSupermotard = cards.some((c) => c.category === 'Supermotard');
      return hasTrail && hasSupermotard;
    }
    default:
      return false;
  }
}

export function getAchievementProgress(
  id: AchievementId,
  cards: MotoCard[]
): { current: number; target: number } {
  const normBrand = (b: string) =>
    b
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  switch (id) {
    case 'primera_caza':
      return { current: Math.min(1, cards.length), target: 1 };
    case 'garaje_lleno': {
      const distinct = new Set(
        cards.map((c) => normalizeBrandModelKey(c.brand, c.model))
      );
      return { current: Math.min(10, distinct.size), target: 10 };
    }
    case 'cazador_de_oro':
      return {
        current: cards.some((c) => c.rarity === 'Legendaria') ? 1 : 0,
        target: 1,
      };
    case 'fiebre_japonesa': {
      const count = cards.filter((c) =>
        JAPANESE_BRANDS.some((jb) => normBrand(c.brand).includes(jb))
      ).length;
      return { current: Math.min(3, count), target: 3 };
    }
    case 'pasion_italiana': {
      const count = cards.filter((c) =>
        ITALIAN_BRANDS.some((ib) => normBrand(c.brand).includes(ib))
      ).length;
      return { current: Math.min(2, count), target: 2 };
    }
    case 'todo_terreno': {
      const hasTrail = cards.some((c) => c.category === 'Trail') ? 1 : 0;
      const hasSupermotard = cards.some((c) => c.category === 'Supermotard') ? 1 : 0;
      return { current: hasTrail + hasSupermotard, target: 2 };
    }
  }
}

export function loadProgression(): ProgressionState | null {
  try {
    const raw = localStorage.getItem(PROGRESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ProgressionState;
    if (typeof parsed.totalXp !== 'number') return null;
    return {
      totalXp: Math.max(0, parsed.totalXp),
      unlockedAchievements: parsed.unlockedAchievements ?? {},
    };
  } catch {
    return null;
  }
}

export function saveProgression(state: ProgressionState): void {
  try {
    localStorage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function computeProgressionFromCards(
  existingCards: MotoCard[]
): ProgressionState {
  let totalXp = 0;
  const seenKeys = new Set<string>();
  const chronological = [...existingCards].sort(
    (a, b) => new Date(a.capturedAt).getTime() - new Date(b.capturedAt).getTime()
  );

  for (const card of chronological) {
    const key = normalizeBrandModelKey(card.brand, card.model);
    const baseXp = XP_BY_RARITY[card.rarity] ?? 50;
    const duplicate = seenKeys.has(key);
    seenKeys.add(key);
    totalXp += duplicate ? Math.round(baseXp * DUPLICATE_XP_RATIO) : baseXp;
  }

  const unlockedAchievements: Partial<Record<AchievementId, string>> = {};
  const nowIso = new Date().toISOString();
  for (const ach of ACHIEVEMENTS) {
    if (isAchievementSatisfied(ach.id, existingCards)) {
      unlockedAchievements[ach.id] = nowIso;
      totalXp += ach.xpBonus;
    }
  }

  return { totalXp, unlockedAchievements };
}

export function mergeProgressionStates(
  a: ProgressionState,
  b: ProgressionState
): ProgressionState {
  const mergedUnlocked: Partial<Record<AchievementId, string>> = {
    ...a.unlockedAchievements,
  };
  for (const [key, val] of Object.entries(b.unlockedAchievements)) {
    const id = key as AchievementId;
    if (val && !mergedUnlocked[id]) {
      mergedUnlocked[id] = val;
    }
  }
  return {
    totalXp: Math.max(0, a.totalXp, b.totalXp),
    unlockedAchievements: mergedUnlocked,
  };
}

/**
 * Initializes progression from already-stored cards if the user had cards
 * saved before the XP & Achievements update was introduced.
 */
export function initOrLoadProgression(existingCards: MotoCard[]): ProgressionState {
  const saved = loadProgression();
  if (saved) {
    return saved;
  }

  const initial = computeProgressionFromCards(existingCards);
  saveProgression(initial);
  return initial;
}

export function applyCaptureProgression(
  current: ProgressionState,
  existingCardsBeforeCapture: MotoCard[],
  newCard: MotoCard,
  persistLocally = true
): {
  updatedCard: MotoCard;
  updatedProgression: ProgressionState;
  rewardSummary: CaptureRewardSummary;
} {
  const newKey = normalizeBrandModelKey(newCard.brand, newCard.model);
  const isDuplicate = existingCardsBeforeCapture.some(
    (c) => normalizeBrandModelKey(c.brand, c.model) === newKey
  );

  const baseXp = XP_BY_RARITY[newCard.rarity] ?? 50;
  const xpGainedFromCard = isDuplicate
    ? Math.round(baseXp * DUPLICATE_XP_RATIO)
    : baseXp;

  const updatedCards = [newCard, ...existingCardsBeforeCapture];
  const unlockedMap: Partial<Record<AchievementId, string>> = {
    ...current.unlockedAchievements,
  };
  const newlyUnlockedAchievements: AchievementDefinition[] = [];
  const nowIso = new Date().toISOString();

  let achievementsXp = 0;
  for (const ach of ACHIEVEMENTS) {
    if (!unlockedMap[ach.id] && isAchievementSatisfied(ach.id, updatedCards)) {
      unlockedMap[ach.id] = nowIso;
      newlyUnlockedAchievements.push(ach);
      achievementsXp += ach.xpBonus;
    }
  }

  const previousLevelInfo = getLevelInfo(current.totalXp);
  const totalXpGained = xpGainedFromCard + achievementsXp;
  const newTotalXp = current.totalXp + totalXpGained;
  const newLevelInfo = getLevelInfo(newTotalXp);

  const updatedProgression: ProgressionState = {
    totalXp: newTotalXp,
    unlockedAchievements: unlockedMap,
  };
  if (persistLocally) {
    saveProgression(updatedProgression);
  }

  const updatedCard: MotoCard = {
    ...newCard,
    isDuplicate,
    xpEarned: xpGainedFromCard,
  };

  const rewardSummary: CaptureRewardSummary = {
    baseXp,
    xpGainedFromCard,
    isDuplicate,
    newlyUnlockedAchievements,
    totalXpGained,
    previousLevel: previousLevelInfo.level,
    newLevel: newLevelInfo.level,
    leveledUp: newLevelInfo.level > previousLevelInfo.level,
    newRank: newLevelInfo.rank,
  };

  return { updatedCard, updatedProgression, rewardSummary };
}
