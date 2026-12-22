import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/session-user";
import { getDb } from "@/lib/db";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-admin";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseAdmin()
      .from("users")
      .select("id, email, name, avatar_url, role, access_status, created_at")
      .neq("id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    const users = data ?? [];
    const pendingCount = users.filter(
      (u) => (u as { access_status?: string }).access_status === "pending"
    ).length;
    return NextResponse.json({ users, pendingCount });
  }

  const users = getDb()
    .prepare(
      "SELECT id, email, name, avatar_url, role, access_status, created_at FROM users WHERE id != ? ORDER BY created_at DESC"
    )
    .all(user.id) as Array<{ access_status?: string }>;

  const pendingCount = users.filter((u) => u.access_status === "pending").length;
  return NextResponse.json({ users, pendingCount });
}

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json()) as {
    userId?: string;
    accessStatus?: "approved" | "rejected" | "pending";
  };

  if (
    !body.userId ||
    !body.accessStatus ||
    !["approved", "rejected", "pending"].includes(body.accessStatus)
  ) {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }

  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseAdmin()
      .from("users")
      .update({ access_status: body.accessStatus, updated_at: now })
      .eq("id", body.userId)
      .select("id, email, name, avatar_url, role, access_status, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ user: data });
  }

  const db = getDb();
  db.prepare("UPDATE users SET access_status = ?, updated_at = ? WHERE id = ?").run(
    body.accessStatus,
    now,
    body.userId
  );
  const updated = db
    .prepare(
      "SELECT id, email, name, avatar_url, role, access_status, created_at FROM users WHERE id = ?"
    )
    .get(body.userId);
  return NextResponse.json({ user: updated });
}
