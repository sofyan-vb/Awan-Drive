import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import { type DbUser } from "./db";
import { findUserByEmailAsync, upsertGoogleUserAsync } from "./store";

export async function getAuthenticatedUser(): Promise<DbUser | null> {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) return null;

  const existing = await findUserByEmailAsync(email);
  if (existing) return existing;

  return upsertGoogleUserAsync({
    email,
    name: session.user?.name ?? email.split("@")[0],
    avatarUrl: session.user?.image,
  });
}
