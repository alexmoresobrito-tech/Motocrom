import { createClient, type SupabaseClient } from '@supabase/supabase-js';

type EnvRecord = Record<string, string | undefined>;
const env = import.meta.env as unknown as EnvRecord;

const buildTimeUrl = (
  env.VITE_SUPABASE_URL ||
  env.NEXT_PUBLIC_SUPABASE_URL ||
  ''
).trim();

const buildTimeAnonKey = (
  env.VITE_SUPABASE_ANON_KEY ||
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  ''
).trim();

function normalizeSupabaseOrigin(value: string): string {
  const match = value.trim().match(/https?:\/\/[^\s)\]"'<>]+/i);
  if (!match) return '';
  try {
    const parsed = new URL(match[0]);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
    return '';
  } catch {
    return '';
  }
}

function makeClient(url: string, key: string): SupabaseClient | null {
  const origin = normalizeSupabaseOrigin(url);
  if (!origin || key.trim().length <= 10) {
    return null;
  }
  return createClient(origin, key.trim(), {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

export let supabase: SupabaseClient | null = makeClient(
  buildTimeUrl,
  buildTimeAnonKey
);

export let isSupabaseConfigured = Boolean(supabase);

let runtimeInitPromise: Promise<SupabaseClient | null> | null = null;

/**
 * Ensures runtime Secrets (from Settings > Secrets in production or dev)
 * are loaded into the browser Supabase client even if not baked at build time.
 */
export async function ensureSupabaseClient(): Promise<SupabaseClient | null> {
  if (supabase) return supabase;
  if (runtimeInitPromise) return runtimeInitPromise;

  runtimeInitPromise = (async () => {
    try {
      const res = await fetch('/api/public-config');
      if (!res.ok) return null;
      const data = (await res.json()) as {
        supabaseUrl?: string;
        supabaseAnonKey?: string;
      };
      const client = makeClient(
        data.supabaseUrl ?? '',
        data.supabaseAnonKey ?? ''
      );
      if (client) {
        supabase = client;
        isSupabaseConfigured = true;
      }
      return client;
    } catch {
      return null;
    }
  })();

  return runtimeInitPromise;
}
