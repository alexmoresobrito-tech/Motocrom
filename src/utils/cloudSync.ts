import { supabase } from '../lib/supabase';
import type {
  AchievementId,
  MotoCard,
  MotoCategory,
  MotoRarity,
  ProgressionState,
} from '../types/moto';
import { getLevelInfo, mergeProgressionStates } from './progression';
import {
  normalizeBadgeId,
  sanitizeDisplayName,
  type BikerBadgeId,
  type RiderProfile,
} from './preferences';

interface DbCardRow {
  id: string;
  user_id: string;
  serial_number: number;
  captured_at: string;
  image_data_url: string;
  brand: string;
  model: string;
  year: string;
  displacement_cc: number;
  horsepower_hp: number;
  category: string;
  rarity: string;
  estimated_price_eur: string;
  engine_config: string;
  top_speed_kmh: number;
  weight_kg: number;
  fun_fact: string;
  is_duplicate: boolean;
  xp_earned: number;
}

interface DbProfileRow {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_badge?: string | null;
  total_xp: number;
  level: number;
  unlocked_achievements: Partial<Record<AchievementId, string>> | null;
}

interface PostgrestLikeError {
  code?: string;
  message?: string;
  status?: number;
}

export interface CloudProfileSnapshot {
  progression: ProgressionState;
  riderProfile: RiderProfile;
  profileTableAvailable: boolean;
}

function isRetryableAuthError(err: PostgrestLikeError | null | undefined): boolean {
  if (!err) return false;
  const code = (err.code ?? '').toUpperCase();
  const msg = (err.message ?? '').toLowerCase();
  return (
    err.status === 401 ||
    code === 'PGRST301' ||
    code === '42501' ||
    msg.includes('jwt') ||
    msg.includes('expired') ||
    msg.includes('permission denied')
  );
}

function isMissingOrRestrictedTableError(err: PostgrestLikeError | null | undefined): boolean {
  if (!err) return false;
  const code = (err.code ?? '').toUpperCase();
  const msg = (err.message ?? '').toLowerCase();
  return (
    code === '42501' ||
    code === '42P01' ||
    code === 'PGRST205' ||
    code === 'PGRST204' ||
    msg.includes('permission denied') ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  );
}

async function runWithSessionRetry<T extends { error: PostgrestLikeError | null }>(
  operation: () => PromiseLike<T>
): Promise<T> {
  const first = await operation();
  if (!first.error || !supabase || !isRetryableAuthError(first.error)) {
    return first;
  }

  try {
    const { data, error: refreshErr } = await supabase.auth.refreshSession();
    if (!refreshErr && data.session) {
      return await operation();
    }
  } catch {
    // Return original error below
  }

  return first;
}

export function extractProgressionFromMetadata(
  metadata?: Record<string, unknown> | null
): ProgressionState {
  if (!metadata || typeof metadata !== 'object') {
    return { totalXp: 0, unlockedAchievements: {} };
  }
  const rawXp = metadata.progression_xp ?? metadata.total_xp;
  const totalXp =
    typeof rawXp === 'number' && Number.isFinite(rawXp)
      ? Math.max(0, Math.floor(rawXp))
      : 0;

  const rawAch =
    metadata.progression_achievements ?? metadata.unlocked_achievements;
  const unlockedAchievements: ProgressionState['unlockedAchievements'] = {};
  if (rawAch && typeof rawAch === 'object') {
    for (const [k, v] of Object.entries(rawAch as Record<string, unknown>)) {
      if (typeof v === 'string') {
        unlockedAchievements[k as AchievementId] = v;
      }
    }
  }

  return { totalXp, unlockedAchievements };
}

export function mapDbRowToMotoCard(row: DbCardRow): MotoCard {
  return {
    id: row.id,
    serialNumber: row.serial_number ?? 1,
    capturedAt: row.captured_at,
    imageDataUrl: row.image_data_url,
    brand: row.brand,
    model: row.model,
    year: row.year,
    displacementCc: row.displacement_cc ?? 0,
    horsepowerHp: row.horsepower_hp ?? 0,
    category: row.category as MotoCategory,
    rarity: row.rarity as MotoRarity,
    estimatedPriceEur: row.estimated_price_eur ?? '',
    engineConfig: row.engine_config ?? '',
    topSpeedKmh: row.top_speed_kmh ?? 0,
    weightKg: row.weight_kg ?? 0,
    funFact: row.fun_fact ?? '',
    isDuplicate: Boolean(row.is_duplicate),
    xpEarned: row.xp_earned ?? 0,
  };
}

export async function fetchCloudCards(userId: string): Promise<MotoCard[]> {
  if (!supabase) return [];
  const client = supabase;

  const { data, error } = await runWithSessionRetry(() =>
    client
      .from('cards')
      .select('*')
      .eq('user_id', userId)
      .order('captured_at', { ascending: false })
  );

  if (error) {
    if (error.code === '42501') {
      throw new Error(
        'Faltan permisos en la tabla "cards" de Supabase para tu usuario autenticado.'
      );
    }
    throw new Error('No se pudieron cargar los cromos desde tu cuenta.');
  }

  return ((data as DbCardRow[]) ?? []).map(mapDbRowToMotoCard);
}

export async function saveCloudCard(userId: string, card: MotoCard): Promise<void> {
  if (!supabase) return;
  const client = supabase;

  const { error } = await runWithSessionRetry(() =>
    client.from('cards').upsert(
      {
        id: card.id,
        user_id: userId,
        serial_number: card.serialNumber,
        captured_at: card.capturedAt,
        image_data_url: card.imageDataUrl,
        brand: card.brand,
        model: card.model,
        year: card.year,
        displacement_cc: card.displacementCc,
        horsepower_hp: card.horsepowerHp,
        category: card.category,
        rarity: card.rarity,
        estimated_price_eur: card.estimatedPriceEur,
        engine_config: card.engineConfig,
        top_speed_kmh: card.topSpeedKmh,
        weight_kg: card.weightKg,
        fun_fact: card.funFact,
        is_duplicate: Boolean(card.isDuplicate),
        xp_earned: card.xpEarned ?? 0,
      },
      { onConflict: 'id' }
    )
  );

  if (error) {
    throw new Error('No se pudo guardar el cromo en la nube.');
  }
}

export async function deleteCloudCard(userId: string, cardId: string): Promise<void> {
  if (!supabase) return;
  const client = supabase;

  const { error } = await runWithSessionRetry(() =>
    client
      .from('cards')
      .delete()
      .eq('id', cardId)
      .eq('user_id', userId)
  );

  if (error) {
    throw new Error('No se pudo eliminar el cromo de la nube.');
  }
}

export async function fetchOrInitCloudProfile(
  userId: string,
  email?: string | null,
  displayName?: string | null,
  badgeId?: unknown,
  userMetadata?: Record<string, unknown> | null
): Promise<CloudProfileSnapshot> {
  const fallbackName = sanitizeDisplayName(displayName ?? '');
  const fallbackBadge = normalizeBadgeId(badgeId);
  const metadataProgression = extractProgressionFromMetadata(userMetadata);

  if (!supabase) {
    return {
      progression: metadataProgression,
      riderProfile: { displayName: fallbackName, badgeId: fallbackBadge },
      profileTableAvailable: false,
    };
  }
  const client = supabase;

  const { data, error } = await runWithSessionRetry(() =>
    client.from('profiles').select('*').eq('id', userId).limit(1)
  );

  if (error) {
    // Graceful fallback to Supabase Auth user_metadata so collector XP/achievements/profile keep working
    console.warn('Perfil en tabla profiles no accesible:', error.code, error.message);
    return {
      progression: metadataProgression,
      riderProfile: { displayName: fallbackName, badgeId: fallbackBadge },
      profileTableAvailable: false,
    };
  }

  const row = (Array.isArray(data) ? data[0] : data) as DbProfileRow | undefined;
  if (row) {
    const dbProgression: ProgressionState = {
      totalXp: Math.max(0, row.total_xp ?? 0),
      unlockedAchievements: row.unlocked_achievements ?? {},
    };
    return {
      progression: mergeProgressionStates(dbProgression, metadataProgression),
      riderProfile: {
        displayName: sanitizeDisplayName(row.display_name ?? fallbackName),
        badgeId: normalizeBadgeId(row.avatar_badge ?? fallbackBadge),
      },
      profileTableAvailable: true,
    };
  }

  const { error: upsertErr } = await runWithSessionRetry(() =>
    client.from('profiles').upsert(
      {
        id: userId,
        email: email ?? null,
        display_name: fallbackName || null,
        total_xp: metadataProgression.totalXp,
        level: getLevelInfo(metadataProgression.totalXp).level,
        unlocked_achievements: metadataProgression.unlockedAchievements,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )
  );

  if (upsertErr) {
    console.warn('No se pudo inicializar fila en profiles:', upsertErr.code, upsertErr.message);
    return {
      progression: metadataProgression,
      riderProfile: { displayName: fallbackName, badgeId: fallbackBadge },
      profileTableAvailable: false,
    };
  }

  return {
    progression: metadataProgression,
    riderProfile: { displayName: fallbackName, badgeId: fallbackBadge },
    profileTableAvailable: true,
  };
}

export async function syncCloudProfile(
  userId: string,
  progression: ProgressionState,
  email?: string | null
): Promise<void> {
  if (!supabase) return;
  const client = supabase;
  const levelInfo = getLevelInfo(progression.totalXp);

  // Always persist collector progression in Supabase Auth user_metadata as guaranteed cloud mirror
  const metadataPromise = client.auth.updateUser({
    data: {
      progression_xp: progression.totalXp,
      progression_achievements: progression.unlockedAchievements,
    },
  });

  const tablePromise = runWithSessionRetry(() =>
    client.from('profiles').upsert(
      {
        id: userId,
        email: email ?? null,
        total_xp: progression.totalXp,
        level: levelInfo.level,
        unlocked_achievements: progression.unlockedAchievements,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )
  );

  const [metaRes, tableRes] = await Promise.all([metadataPromise, tablePromise]);

  if (tableRes.error) {
    if (isMissingOrRestrictedTableError(tableRes.error) && !metaRes.error) {
      // Cloud sync succeeded via Auth user_metadata even though profiles table lacks grants/schema
      return;
    }
    if (metaRes.error) {
      throw new Error('No se pudo sincronizar tu XP y logros en la nube.');
    }
  }
}

export async function updateCloudRiderProfile(
  userId: string,
  displayName: string,
  badgeId: BikerBadgeId,
  email?: string | null
): Promise<RiderProfile> {
  const cleanName = sanitizeDisplayName(displayName);
  const cleanBadge = normalizeBadgeId(badgeId);

  if (!supabase) {
    throw new Error('Supabase no está configurado.');
  }
  const client = supabase;

  // Persist badge and full_name in auth user_metadata as universal cloud storage
  const { error: authErr } = await client.auth.updateUser({
    data: {
      full_name: cleanName,
      biker_badge: cleanBadge,
    },
  });
  if (authErr) {
    throw new Error('No se pudo actualizar tu perfil de usuario.');
  }

  // Persist display_name (and avatar_badge if column exists) in profiles table
  const basePayload = {
    id: userId,
    email: email ?? null,
    display_name: cleanName || null,
    updated_at: new Date().toISOString(),
  };

  const { error: withBadgeErr } = await runWithSessionRetry(() =>
    client
      .from('profiles')
      .upsert({ ...basePayload, avatar_badge: cleanBadge }, { onConflict: 'id' })
  );

  if (withBadgeErr) {
    const { error: fallbackErr } = await runWithSessionRetry(() =>
      client.from('profiles').upsert(basePayload, { onConflict: 'id' })
    );
    if (fallbackErr && !isMissingOrRestrictedTableError(fallbackErr)) {
      throw new Error('No se pudo guardar tu apodo en la tabla profiles.');
    }
  }

  return {
    displayName: cleanName,
    badgeId: cleanBadge,
  };
}

export async function deleteCloudUserData(userId: string): Promise<void> {
  if (!supabase) return;
  const client = supabase;

  const { error: cardsErr } = await runWithSessionRetry(() =>
    client.from('cards').delete().eq('user_id', userId)
  );
  if (cardsErr && !isMissingOrRestrictedTableError(cardsErr)) {
    throw new Error('No se pudieron eliminar tus cromos de la nube.');
  }

  const { error: profileErr } = await runWithSessionRetry(() =>
    client.from('profiles').delete().eq('id', userId)
  );
  if (profileErr && !isMissingOrRestrictedTableError(profileErr)) {
    throw new Error('No se pudo eliminar tu perfil de la nube.');
  }
}
