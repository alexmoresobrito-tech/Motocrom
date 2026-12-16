export type MotoCategory =
  | 'Deportiva'
  | 'Naked'
  | 'Trail'
  | 'Custom'
  | 'Scooter'
  | 'Supermotard'
  | 'Clásica';

export type MotoRarity = 'Común' | 'Rara' | 'Épica' | 'Legendaria';

export interface MotoAnalysisResult {
  isMotorcycle: boolean;
  notFoundReason: string;
  brand: string;
  model: string;
  year: string;
  displacementCc: number;
  horsepowerHp: number;
  category: MotoCategory;
  rarity: MotoRarity;
  estimatedPriceEur: string;
  engineConfig: string;
  topSpeedKmh: number;
  weightKg: number;
  funFact: string;
}

export interface MotoCard {
  id: string;
  serialNumber: number;
  capturedAt: string;
  imageDataUrl: string;
  brand: string;
  model: string;
  year: string;
  displacementCc: number;
  horsepowerHp: number;
  category: MotoCategory;
  rarity: MotoRarity;
  estimatedPriceEur: string;
  engineConfig: string;
  topSpeedKmh: number;
  weightKg: number;
  funFact: string;
  isDuplicate?: boolean;
  xpEarned?: number;
}

export interface CatalogMoto {
  id: string;
  brand: string;
  model: string;
  category: MotoCategory;
  displacementCc: number;
  rarity: MotoRarity;
}

export type AchievementId =
  | 'primera_caza'
  | 'garaje_lleno'
  | 'cazador_de_oro'
  | 'fiebre_japonesa'
  | 'pasion_italiana'
  | 'todo_terreno';

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  xpBonus: number;
}

export interface ProgressionState {
  totalXp: number;
  unlockedAchievements: Partial<Record<AchievementId, string>>;
}

export interface CaptureRewardSummary {
  baseXp: number;
  xpGainedFromCard: number;
  isDuplicate: boolean;
  newlyUnlockedAchievements: AchievementDefinition[];
  totalXpGained: number;
  previousLevel: number;
  newLevel: number;
  leveledUp: boolean;
  newRank: string;
}
