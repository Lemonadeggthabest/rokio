import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { authConfig } from "./auth.config";
import { ensureStoreReady, findUserRecordByLogin, getUserRecord, toPublicUser } from "@/app/lib/store";
import { findProfanity } from "@/app/lib/profanity";

export const { handlers, auth, signIn, signOut } = NextAuth({
    ...authConfig,
    // Stay signed in after the browser tab is closed.
    session: {
        strategy: "jwt",
        maxAge: 60 * 60 * 24 * 90,
    },
    providers: [
        Credentials({
            name: "Credentials",
            credentials: {
                username: { label: "Username", type: "text" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                const username = typeof credentials?.username === "string" ? credentials.username.trim() : "";
                const password = typeof credentials?.password === "string" ? credentials.password : "";
                if (!username || !password) return null;
                if (findProfanity(username)) return null;

                await ensureStoreReady();
                const user = findUserRecordByLogin(username);
                if (!user?.passwordHash) return null;

                const passwordMatch = await bcrypt.compare(password, user.passwordHash);
                if (!passwordMatch) return null;

                return { id: String(user.id), name: user.username };
            },
        }),
    ],
    callbacks: {
        ...authConfig.callbacks,
        async jwt({ token, user }) {
            if (user) {
                await ensureStoreReady();
                token.userId = Number(user.id);
                const record = getUserRecord(token.userId);
                token.sessionVersion = record ? Number(record.sessionVersion) || 0 : 0;
            }
            return token;
        },
        async session({ session, token }) {
            await ensureStoreReady();
            const record = token?.userId ? getUserRecord(token.userId) : null;
            const tokenVersion = Number(token?.sessionVersion ?? 0);
            const recordVersion = record ? Number(record.sessionVersion) || 0 : -1;
            // Being kicked, banned or deleted bumps the session version and
            // signs the player out on their next request.
            if (record && !record.isBanned && tokenVersion === recordVersion) {
                session.userData = toPublicUser(record);
            } else {
                delete session.userData;
            }
            return session;
        },
    },
});
