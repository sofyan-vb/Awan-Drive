import crypto from "node:crypto";
import { APP_CONFIG } from "./config";
import {
  getDb,
  recalcUserUsage,
  upsertGoogleUser,
  type DbUser,
} from "./db";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase-admin";
import { sendAccessRequestNotification } from "./mailer";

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

function isAdminEmail(email: string): boolean {
  const raw = process.env.ADMIN_EMAIL || "sofyanvabregas@gmail.com";
  const list = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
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
  const admin = isAdminEmail(params.email);

  if (existing) {
    const updatePayload: Record<string, unknown> = {
      name: params.name,
      avatar_url: params.avatarUrl ?? existing.avatar_url,
      role: admin ? "admin" : existing.role,
      updated_at: now,
    };
    if (admin) {
      updatePayload.access_status = "approved";
    }
    const { data, error } = await supabase
      .from("users")
      .update(updatePayload)
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) {
      // Fallback if access_status column is not yet migrated
      const { data: fallbackData, error: fallbackErr } = await supabase
        .from("users")
        .update({
          name: params.name,
          avatar_url: params.avatarUrl ?? existing.avatar_url,
          role: admin ? "admin" : existing.role,
          updated_at: now,
        })
        .eq("id", existing.id)
        .select("*")
        .single();
      if (fallbackErr) throw fallbackErr;
      return fallbackData as DbUser;
    }
    if (!admin) {
    void sendAccessRequestNotification({
      requesterEmail: params.email,
      requesterName: params.name,
    });
  }

  return data as DbUser;
  }

  const userId = crypto.randomUUID();
  const insertPayload: Record<string, unknown> = {
    id: userId,
    email: params.email.toLowerCase(),
    name: params.name,
    avatar_url: params.avatarUrl ?? null,
    role: admin ? "admin" : "user",
    access_status: admin ? "approved" : "pending",
    quota_bytes: APP_CONFIG.defaultQuotaBytes,
    used_bytes: 0,
    created_at: now,
    updated_at: now,
  };
  let { data, error } = await supabase
    .from("users")
    .insert(insertPayload)
    .select("*")
    .single();
  if (error && error.message?.includes("access_status")) {
    delete insertPayload.access_status;
    const retry = await supabase
      .from("users")
      .insert(insertPayload)
      .select("*")
      .single();
    data = retry.data;
    error = retry.error;
  }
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

  if (!admin) {
    void sendAccessRequestNotification({
      requesterEmail: params.email,
      requesterName: params.name,
    });
  }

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
