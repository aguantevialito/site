"use server";

import { createHash, randomBytes } from "node:crypto";
import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { sendMail } from "@/lib/mail";
import { tooMany } from "@/lib/ratelimit";
import { SITE_NAME, SITE_URL } from "@/lib/site";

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

// ------------------------------------------------------------ recuperar contrasena
// La contrasena se guarda cifrada (hash) y no se puede reenviar: se envia un enlace de un solo uso para crear una nueva.

const RESET_TTL_MS = 60 * 60_000; // 1 hora
const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (tooMany(`reset-ip:${ip}`, 8, 60 * 60_000)) redirect("/recuperar?error=limite");
  if (!EMAIL_RE.test(email) || email.length > 254) redirect("/recuperar?error=correo");

  // Misma respuesta exista o no la cuenta, para no revelar quien esta registrado
  if (!tooMany(`reset-mail:${email}`, 3, 60 * 60_000)) {
    const user = await db.user.findUnique({
      where: { provider_providerId: { provider: "credentials", providerId: email } },
      select: { id: true, name: true },
    });
    if (user) {
      const token = randomBytes(32).toString("base64url");
      await db.$transaction([
        db.passwordResetToken.deleteMany({ where: { userId: user.id } }),
        db.passwordResetToken.create({
          data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_TTL_MS) },
        }),
      ]);
      const link = `${SITE_URL}/restablecer?token=${token}`;
      const sent = await sendMail({
        to: email,
        subject: `Recupera tu contraseña | ${SITE_NAME}`,
        text: `Hola ${user.name}:\n\nRecibimos una solicitud para crear una nueva contraseña en ${SITE_NAME}.\nUsa este enlace (vale 1 hora y se puede usar una sola vez):\n\n${link}\n\nSi no fuiste tú, ignora este correo: tu contraseña actual sigue siendo la misma.`,
        html: `<p>Hola ${user.name.replace(/[<>&]/g, "")}:</p><p>Recibimos una solicitud para crear una nueva contraseña en <strong>${SITE_NAME}</strong>. El enlace vale 1 hora y se puede usar una sola vez.</p><p><a href="${link}" style="display:inline-block;background:#0b0b0b;color:#fbb82b;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:bold">Crear nueva contraseña</a></p><p style="font-size:13px;color:#555">Si no fuiste tú, ignora este correo: tu contraseña actual sigue siendo la misma.</p>`,
      });
      // Sin SMTP configurado (desarrollo) el enlace se muestra en la consola del servidor
      if (!sent && process.env.NODE_ENV !== "production") console.log(`[recuperar] enlace para ${email}: ${link}`);
    }
  }
  redirect("/recuperar?enviado=1");
}

export async function resetPassword(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const back = (err: string) => redirect(`/restablecer?token=${encodeURIComponent(token)}&error=${err}`);

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (tooMany(`reset-use:${ip}`, 20, 60 * 60_000)) back("limite");
  if (password.length < 8 || password.length > 72) back("clave");
  if (password !== confirm) back("distinta");

  const rec = await db.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!rec || rec.usedAt || rec.expiresAt < new Date()) redirect("/restablecer?error=invalido");

  await db.$transaction([
    db.user.update({ where: { id: rec.userId }, data: { passwordHash: await hashPassword(password) } }),
    db.passwordResetToken.deleteMany({ where: { userId: rec.userId } }),
  ]);
  redirect("/ingresar?restablecida=1");
}
