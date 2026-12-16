import type { MotoCard, MotoCategory, MotoRarity, ProgressionState } from '../types/moto';

export type UnitSystem = 'metric' | 'imperial';

export type BikerBadgeId =
  | 'helmet'
  | 'flame'
  | 'zap'
  | 'crown'
  | 'compass'
  | 'gauge'
  | 'shield'
  | 'trophy';

export interface BikerBadgeOption {
  id: BikerBadgeId;
  label: string;
  accentClass: string;
  bgClass: string;
}

export const BIKER_BADGES: BikerBadgeOption[] = [
  {
    id: 'helmet',
    label: 'Casco Racing',
    accentClass: 'text-[#FF4D6A]',
    bgClass: 'from-[#FF1E42]/25 to-[#9333EA]/25 border-[#FF4D6A]/40',
  },
  {
    id: 'flame',
    label: 'Escape Libre',
    accentClass: 'text-orange-400',
    bgClass: 'from-orange-500/25 to-[#FF1E42]/25 border-orange-400/40',
  },
  {
    id: 'zap',
    label: 'Voltaje',
    accentClass: 'text-amber-300',
    bgClass: 'from-amber-400/25 to-orange-500/20 border-amber-300/40',
  },
  {
    id: 'crown',
    label: 'Leyenda',
    accentClass: 'text-yellow-300',
    bgClass: 'from-yellow-400/25 to-amber-600/20 border-yellow-300/40',
  },
  {
    id: 'compass',
    label: 'Rutero Trail',
    accentClass: 'text-emerald-400',
    bgClass: 'from-emerald-500/25 to-cyan-500/20 border-emerald-400/40',
  },
  {
    id: 'gauge',
    label: 'Tacómetro',
    accentClass: 'text-sky-400',
    bgClass: 'from-sky-400/25 to-indigo-500/20 border-sky-400/40',
  },
  {
    id: 'shield',
    label: 'Escudería',
    accentClass: 'text-purple-300',
    bgClass: 'from-purple-500/25 to-fuchsia-500/20 border-purple-400/40',
  },
  {
    id: 'trophy',
    label: 'Coleccionista',
    accentClass: 'text-fuchsia-300',
    bgClass: 'from-fuchsia-500/25 to-[#FF1E42]/20 border-fuchsia-400/40',
  },
];

export const VALID_BADGE_IDS = new Set<BikerBadgeId>(
  BIKER_BADGES.map((b) => b.id)
);

export type ImageQualityMode = 'normal' | 'data-saver';

export interface AppPreferences {
  unitSystem: UnitSystem;
  soundEnabled: boolean;
  soundVolume: number;
  hapticsEnabled: boolean;
  imageQualityMode: ImageQualityMode;
  saveOriginalPhotosToGallery: boolean;
}

export interface RiderProfile {
  displayName: string;
  badgeId: BikerBadgeId;
}

const PREFS_STORAGE_KEY = 'motodex_preferences_v1';
const GUEST_PROFILE_STORAGE_KEY = 'motodex_guest_profile_v1';

export const DEFAULT_PREFERENCES: AppPreferences = {
  unitSystem: 'metric',
  soundEnabled: true,
  soundVolume: 80,
  hapticsEnabled: true,
  imageQualityMode: 'normal',
  saveOriginalPhotosToGallery: false,
};

export const DEFAULT_RIDER_PROFILE: RiderProfile = {
  displayName: '',
  badgeId: 'helmet',
};

export function sanitizeDisplayName(value: string): string {
  return value
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, 32);
}

export function normalizeBadgeId(value: unknown): BikerBadgeId {
  if (typeof value === 'string' && VALID_BADGE_IDS.has(value as BikerBadgeId)) {
    return value as BikerBadgeId;
  }
  return 'helmet';
}

export function loadPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AppPreferences> & {
      soundAndHapticsEnabled?: boolean;
    };
    const legacyBoth =
      typeof parsed.soundAndHapticsEnabled === 'boolean'
        ? parsed.soundAndHapticsEnabled
        : true;
    const rawVol =
      typeof parsed.soundVolume === 'number' && Number.isFinite(parsed.soundVolume)
        ? Math.max(0, Math.min(100, Math.round(parsed.soundVolume)))
        : DEFAULT_PREFERENCES.soundVolume;

    return {
      unitSystem: parsed.unitSystem === 'imperial' ? 'imperial' : 'metric',
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : legacyBoth,
      soundVolume: rawVol,
      hapticsEnabled:
        typeof parsed.hapticsEnabled === 'boolean'
          ? parsed.hapticsEnabled
          : legacyBoth,
      imageQualityMode:
        parsed.imageQualityMode === 'data-saver' ? 'data-saver' : 'normal',
      saveOriginalPhotosToGallery:
        typeof parsed.saveOriginalPhotosToGallery === 'boolean'
          ? parsed.saveOriginalPhotosToGallery
          : false,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: AppPreferences): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGuestProfile(): RiderProfile {
  try {
    const raw = localStorage.getItem(GUEST_PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_RIDER_PROFILE;
    const parsed = JSON.parse(raw) as Partial<RiderProfile>;
    return {
      displayName:
        typeof parsed.displayName === 'string'
          ? sanitizeDisplayName(parsed.displayName)
          : '',
      badgeId: normalizeBadgeId(parsed.badgeId),
    };
  } catch {
    return DEFAULT_RIDER_PROFILE;
  }
}

export function saveGuestProfile(profile: RiderProfile): void {
  try {
    localStorage.setItem(
      GUEST_PROFILE_STORAGE_KEY,
      JSON.stringify({
        displayName: sanitizeDisplayName(profile.displayName),
        badgeId: normalizeBadgeId(profile.badgeId),
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function formatPower(horsepowerCv: number, unitSystem: UnitSystem): string {
  const safeVal = Number.isFinite(horsepowerCv) ? Math.max(0, horsepowerCv) : 0;
  if (unitSystem === 'imperial') {
    const hp = Math.round(safeVal * 0.98632);
    return `${hp} HP`;
  }
  return `${Math.round(safeVal)} CV`;
}

export function formatTopSpeed(speedKmh: number, unitSystem: UnitSystem): string {
  const safeVal = Number.isFinite(speedKmh) ? Math.max(0, speedKmh) : 0;
  if (unitSystem === 'imperial') {
    const mph = Math.round(safeVal * 0.621371);
    return `${mph} mph`;
  }
  return `${Math.round(safeVal)} km/h`;
}

export function getPowerUnitLabel(unitSystem: UnitSystem): string {
  return unitSystem === 'imperial' ? 'HP' : 'CV';
}

export interface GarageBackupPayload {
  app: 'MotoDex';
  version: 1;
  exportedAt: string;
  progression: ProgressionState;
  profile?: RiderProfile;
  cards: MotoCard[];
}

const VALID_CATEGORIES = new Set<MotoCategory>([
  'Deportiva',
  'Naked',
  'Trail',
  'Custom',
  'Scooter',
  'Supermotard',
  'Clásica',
]);

const VALID_RARITIES = new Set<MotoRarity>([
  'Común',
  'Rara',
  'Épica',
  'Legendaria',
]);

function cleanShortText(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function isSafeImageUrl(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

export function validateAndSanitizeBackup(raw: unknown): GarageBackupPayload {
  if (!raw || typeof raw !== 'object') {
    throw new Error('El archivo no contiene un JSON de copia de seguridad válido.');
  }

  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.cards)) {
    throw new Error('El archivo no incluye la lista de cromos ("cards").');
  }

  const sanitizedCards: MotoCard[] = [];
  for (const item of obj.cards) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, unknown>;

    const id = cleanShortText(c.id, 100);
    const brand = cleanShortText(c.brand, 60);
    const model = cleanShortText(c.model, 80);
    if (!id || !brand || !model) continue;

    const category: MotoCategory = VALID_CATEGORIES.has(c.category as MotoCategory)
      ? (c.category as MotoCategory)
      : 'Naked';
    const rarity: MotoRarity = VALID_RARITIES.has(c.rarity as MotoRarity)
      ? (c.rarity as MotoRarity)
      : 'Común';

    const capturedAtRaw = cleanShortText(c.capturedAt, 40);
    const capturedAt = !Number.isNaN(Date.parse(capturedAtRaw))
      ? new Date(capturedAtRaw).toISOString()
      : new Date().toISOString();

    sanitizedCards.push({
      id,
      serialNumber:
        typeof c.serialNumber === 'number' && Number.isFinite(c.serialNumber)
          ? Math.max(1, Math.min(999999, Math.round(c.serialNumber)))
          : sanitizedCards.length + 1,
      capturedAt,
      imageDataUrl: isSafeImageUrl(c.imageDataUrl) ? c.imageDataUrl : '',
      brand,
      model,
      year: cleanShortText(c.year, 24, '—'),
      displacementCc:
        typeof c.displacementCc === 'number' && Number.isFinite(c.displacementCc)
          ? Math.max(0, Math.min(10000, Math.round(c.displacementCc)))
          : 0,
      horsepowerHp:
        typeof c.horsepowerHp === 'number' && Number.isFinite(c.horsepowerHp)
          ? Math.max(0, Math.min(2000, Math.round(c.horsepowerHp)))
          : 0,
      category,
      rarity,
      estimatedPriceEur: cleanShortText(c.estimatedPriceEur, 40, '—'),
      engineConfig: cleanShortText(c.engineConfig, 80, 'Motor'),
      topSpeedKmh:
        typeof c.topSpeedKmh === 'number' && Number.isFinite(c.topSpeedKmh)
          ? Math.max(0, Math.min(600, Math.round(c.topSpeedKmh)))
          : 0,
      weightKg:
        typeof c.weightKg === 'number' && Number.isFinite(c.weightKg)
          ? Math.max(0, Math.min(2000, Math.round(c.weightKg)))
          : 0,
      funFact: cleanShortText(c.funFact, 320, ''),
      isDuplicate: Boolean(c.isDuplicate),
      xpEarned:
        typeof c.xpEarned === 'number' && Number.isFinite(c.xpEarned)
          ? Math.max(0, Math.min(50000, Math.round(c.xpEarned)))
          : 0,
    });
  }

  const progRaw = (obj.progression && typeof obj.progression === 'object'
    ? obj.progression
    : {}) as Record<string, unknown>;

  const totalXp =
    typeof progRaw.totalXp === 'number' && Number.isFinite(progRaw.totalXp)
      ? Math.max(0, Math.min(10_000_000, Math.floor(progRaw.totalXp)))
      : 0;

  const unlockedRaw =
    progRaw.unlockedAchievements && typeof progRaw.unlockedAchievements === 'object'
      ? (progRaw.unlockedAchievements as Record<string, unknown>)
      : {};
  const unlockedAchievements: ProgressionState['unlockedAchievements'] = {};
  const allowedAchievements = new Set([
    'primera_caza',
    'garaje_lleno',
    'cazador_de_oro',
    'fiebre_japonesa',
    'pasion_italiana',
    'todo_terreno',
  ]);
  for (const [k, v] of Object.entries(unlockedRaw)) {
    if (allowedAchievements.has(k) && typeof v === 'string') {
      unlockedAchievements[k as keyof ProgressionState['unlockedAchievements']] =
        cleanShortText(v, 40);
    }
  }

  const profRaw =
    obj.profile && typeof obj.profile === 'object'
      ? (obj.profile as Record<string, unknown>)
      : undefined;

  return {
    app: 'MotoDex',
    version: 1,
    exportedAt: cleanShortText(obj.exportedAt, 40, new Date().toISOString()),
    progression: {
      totalXp,
      unlockedAchievements,
    },
    profile: profRaw
      ? {
          displayName: sanitizeDisplayName(
            typeof profRaw.displayName === 'string' ? profRaw.displayName : ''
          ),
          badgeId: normalizeBadgeId(profRaw.badgeId),
        }
      : undefined,
    cards: sanitizedCards,
  };
}
