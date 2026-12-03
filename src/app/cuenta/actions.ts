"use server";

import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { tooMany } from "@/lib/ratelimit";

/** Solo rutas internas, para evitar redirecciones abiertas. */
const safeNext = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") && !s.includes("\\") ? s : "/comunidad";
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function loginWithPassword(email: string, password: string, next: string): Promise<never> {
  try {
    await signIn("credentials", { email, password, redirectTo: next });
  } catch (e) {
    if (e instanceof AuthError) redirect(`/ingresar?error=credenciales&next=${encodeURIComponent(next)}`);
    throw e; // los redirect de Next se propagan
  }
  throw new Error("unreachable");
}

export async function registerUser(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const name = String(formData.get("name") ?? "").replace(/\s+/g, " ").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const back = (err: string) => redirect(`/registro?error=${err}&next=${encodeURIComponent(next)}`);

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (tooMany(`register:${ip}`, 10, 60 * 60_000)) back("limite");

  if (name.length < 2 || name.length > 40) back("nombre");
  if (!EMAIL_RE.test(email) || email.length > 254) back("correo");
  if (password.length < 8 || password.length > 72) back("clave");

  const exists = await db.user.findUnique({
    where: { provider_providerId: { provider: "credentials", providerId: email } },
    select: { id: true },
  });
  if (exists) back("existe");

  await db.user.create({
    data: {
      provider: "credentials",
      providerId: email,
      name,
      email,
      passwordHash: await hashPassword(password),
    },
  });
  await loginWithPassword(email, password, next);
}

export async function loginUser(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  await loginWithPassword(email, password, next);
}
