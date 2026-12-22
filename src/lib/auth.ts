import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { findUserByEmailAsync, upsertGoogleUserAsync } from "./store";

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async signIn({ user }) {
      if (!user.email) return false;
      await upsertGoogleUserAsync({
        email: user.email,
        name: user.name ?? user.email.split("@")[0],
        avatarUrl: user.image,
      });
      return true;
    },
    async jwt({ token, user }) {
      if (user?.email) {
        const dbUser = await findUserByEmailAsync(user.email);
        if (dbUser) {
          token.userId = dbUser.id;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.email) {
        const dbUser = await findUserByEmailAsync(token.email);
        if (dbUser) {
          (session.user as { id?: string; role?: string }).id = dbUser.id;
          (session.user as { id?: string; role?: string }).role = dbUser.role;
        }
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
