import crypto from "node:crypto";
import { APP_CONFIG } from "./config";
import {
  getDb,
  recalcUserUsage,
  upsertGoogleUser,
  type DbUser,
} from "./db";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase-admin";

export async function findUserByEmailAsync(email: string): Promise<DbUser | null> {
  if (!isSupabaseConfigured()) {
    const row = getDb()
      .prepare("SELECT * FROM users WHERE LOWER(email) = LOWER(?)")
      .get(email) as DbUser | undefined;
    return row ?? null;
  }

  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("users")
    .select("*")
    .ilike("email", email)
    .maybeSingle();
  return (data as DbUser | null) ?? null;
}

export async function upsertGoogleUserAsync(params: {
  email: string;
  name: string;
  avatarUrl?: string | null;
}): Promise<DbUser> {
  if (!isSupabaseConfigured()) {
    return upsertGoogleUser(params);
  }

  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();
  const existing = await findUserByEmailAsync(params.email);

  if (existing) {
    const { data, error } = await supabase
      .from("users")
      .update({
        name: params.name,
        avatar_url: params.avatarUrl ?? existing.avatar_url,
        updated_at: now,
      })
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) throw error;
    return data as DbUser;
  }

  const userId = crypto.randomUUID();
  const { data, error } = await supabase
    .from("users")
    .insert({
      id: userId,
      email: params.email.toLowerCase(),
      name: params.name,
      avatar_url: params.avatarUrl ?? null,
      role: "user",
      quota_bytes: APP_CONFIG.defaultQuotaBytes,
      used_bytes: 0,
      created_at: now,
      updated_at: now,
    })
    .select("*")
    .single();
  if (error) throw error;

  // Seed default starter folders
  const starterFolders = [
    { name: "Berkas Desain", shared: 5 },
    { name: "Foto Google", shared: 3 },
    { name: "Materi Pelatihan", shared: 4 },
  ];
  await supabase.from("folders").insert(
    starterFolders.map((f) => ({
      id: crypto.randomUUID(),
      user_id: userId,
      parent_id: null,
      name: f.name,
      is_starred: 0,
      is_trashed: 0,
      shared_count: f.shared,
      created_at: now,
      updated_at: now,
    }))
  );

  return data as DbUser;
}

export async function recalcUserUsageAsync(userId: string): Promise<number> {
  if (!isSupabaseConfigured()) {
    return recalcUserUsage(userId);
  }

  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("files")
    .select("size_bytes")
    .eq("user_id", userId)
    .eq("is_trashed", 0);

  const total = (data ?? []).reduce(
    (sum, r) => sum + Number((r as { size_bytes: number }).size_bytes ?? 0),
    0
  );

  await supabase
    .from("users")
    .update({ used_bytes: total, updated_at: new Date().toISOString() })
    .eq("id", userId);

  return total;
}
