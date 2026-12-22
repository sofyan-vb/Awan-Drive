import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const SUPABASE_BUCKET = "awandrive-files";

declare global {
  // eslint-disable-next-line no-var
  var __awandriveSupabase: SupabaseClient | undefined;
  // eslint-disable-next-line no-var
  var __awandriveBucketReady: boolean | undefined;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

export function getSupabaseAdmin(): SupabaseClient {
  if (!globalThis.__awandriveSupabase) {
    const url = process.env.SUPABASE_URL?.trim();
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (!url || !key) {
      throw new Error("SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing");
    }
    globalThis.__awandriveSupabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return globalThis.__awandriveSupabase;
}

export async function ensureStorageBucket(): Promise<void> {
  if (globalThis.__awandriveBucketReady) return;
  const supabase = getSupabaseAdmin();
  const { data } = await supabase.storage.getBucket(SUPABASE_BUCKET);
  if (!data) {
    await supabase.storage.createBucket(SUPABASE_BUCKET, { public: false });
  }
  globalThis.__awandriveBucketReady = true;
}
