import nodemailer from "nodemailer";

export const mailEnabled = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

/** Envia un correo por SMTP. Devuelve false si no hay SMTP configurado o si el envio falla. */
export async function sendMail({ to, subject, text, html }: { to: string; subject: string; text: string; html: string }) {
  if (!mailEnabled()) return false;
  const port = Number(process.env.SMTP_PORT ?? 465);
  try {
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await transport.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
    return true;
  } catch (e) {
    console.error("[mail] no se pudo enviar:", (e as Error).message);
    return false;
  }
}
