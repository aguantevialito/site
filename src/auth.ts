import NextAuth from "next-auth";
import Facebook from "next-auth/providers/facebook";
import Google from "next-auth/providers/google";
import { verifyPassword } from "@/lib/password";
import { clearHits, tooMany } from "@/lib/ratelimit";
import Credentials from "next-auth/providers/credentials";
import type { OAuthConfig } from "next-auth/providers";
import { db } from "@/lib/db";

const adminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const facebookEnabled = !!(process.env.AUTH_FACEBOOK_ID && process.env.AUTH_FACEBOOK_SECRET);
/** Login de prueba: solo fuera de produccion. */
export const devLoginEnabled = process.env.NODE_ENV !== "production";

export const googleEnabled = !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
export const instagramEnabled = !!(process.env.AUTH_INSTAGRAM_ID && process.env.AUTH_INSTAGRAM_SECRET);

type InstagramProfile = { user_id?: string; id?: string; username?: string; name?: string; profile_picture_url?: string };

/**
 * Instagram API with Instagram Login (Business Login). Solo funciona con cuentas profesionales
 * (Business o Creator). Scope minimo: instagram_business_basic.
 */
const Instagram: OAuthConfig<InstagramProfile> = {
  id: "instagram",
  name: "Instagram",
  type: "oauth",
  clientId: process.env.AUTH_INSTAGRAM_ID,
  clientSecret: process.env.AUTH_INSTAGRAM_SECRET,
  checks: ["state"],
  authorization: {
    url: "https://www.instagram.com/oauth/authorize",
    params: { scope: "instagram_business_basic", response_type: "code" },
  },
  token: {
    url: "https://api.instagram.com/oauth/access_token",
    // Instagram responde { data: [{ access_token, user_id, permissions }] }
    async conform(response: Response) {
      const json = await response.clone().json();
      const d = json?.data?.[0] ?? json;
      if (!d?.access_token) return response;
      return Response.json({ access_token: d.access_token, token_type: "bearer", user_id: String(d.user_id ?? "") });
    },
  },
  userinfo: {
    url: "https://graph.instagram.com/v21.0/me",
    async request({ tokens }: { tokens: { access_token?: string } }) {
      const u = new URL("https://graph.instagram.com/v21.0/me");
      u.searchParams.set("fields", "user_id,username,name,profile_picture_url");
      u.searchParams.set("access_token", tokens.access_token ?? "");
      const res = await fetch(u);
      if (!res.ok) throw new Error(`Instagram userinfo ${res.status}`);
      return res.json();
    },
  },
  profile(p) {
    const id = String(p.user_id ?? p.id ?? "");
    return { id, name: p.username ? `@${p.username}` : (p.name ?? "Hincha"), image: p.profile_picture_url ?? null };
  },
};

const providers = [
  ...(googleEnabled ? [Google] : []),
  ...(facebookEnabled ? [Facebook] : []),
  ...(instagramEnabled ? [Instagram] : []),
  Credentials({
    id: "credentials",
    name: "Correo y contraseña",
    credentials: { email: {}, password: {} },
    async authorize(c) {
      const email = String(c?.email ?? "").trim().toLowerCase();
      const password = String(c?.password ?? "");
      if (!email || !password || password.length > 200) return null;
      const key = `login:${email}`;
      if (tooMany(key, 8, 15 * 60_000)) return null;
      const u = await db.user.findUnique({
        where: { provider_providerId: { provider: "credentials", providerId: email } },
      });
      // Se verifica siempre una contrasena para igualar tiempos cuando el usuario no existe
      const ok = await verifyPassword(password, u?.passwordHash ?? "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$AAAA");
      if (!u || !u.passwordHash || !ok) return null;
      clearHits(key);
      return { id: u.providerId, name: u.name, email: u.email ?? email };
    },
  }),
  ...(devLoginEnabled
    ? [
        Credentials({
          id: "dev",
          name: "Acceso de prueba",
          credentials: { name: {}, email: {} },
          authorize: (c) => {
            const name = String(c?.name ?? "").trim().slice(0, 60);
            if (!name) return null;
            const email = String(c?.email ?? "").trim().toLowerCase() || undefined;
            return { id: `dev-${email ?? name.toLowerCase()}`, name, email };
          },
        }),
      ]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  session: { strategy: "jwt" },
  trustHost: true,
  callbacks: {
    async jwt({ token, user, account, profile }) {
      if (user && account) {
        const email = user.email?.toLowerCase();
        // Solo se otorga rol de administrador si el correo esta verificado por el proveedor.
        // Las cuentas creadas con correo y contrasena no verifican el correo, por eso nunca son admin.
        const verified =
          account.provider === "dev" ||
          account.provider === "facebook" ||
          (account.provider === "google" && (profile as { email_verified?: boolean } | undefined)?.email_verified === true);
        const role = verified && email && adminEmails.includes(email) ? "ADMIN" : "FAN";
        const dbUser = await db.user.upsert({
          where: { provider_providerId: { provider: account.provider, providerId: String(user.id) } },
          create: {
            provider: account.provider,
            providerId: String(user.id),
            name: user.name ?? "Hincha",
            email,
            image: user.image,
            role,
          },
          update: { name: user.name ?? "Hincha", image: user.image, role },
        });
        token.uid = dbUser.id;
        token.role = dbUser.role;
      }
      return token;
    },
    session({ session, token }) {
      if (token.uid) {
        session.user.id = token.uid as string;
        session.user.role = token.role as "FAN" | "ADMIN";
      }
      return session;
    },
  },
});
