import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export const runtime = 'nodejs';

export async function GET() {
  const clean = (value: string | undefined) => (value || '').trim().replace(/^['"]|['"]$/g, '').trim();
  const host = clean(process.env.SMTP_HOST);
  const user = clean(process.env.SMTP_USER);
  const pass = clean(process.env.SMTP_PASSWORD || process.env.SMTP_PASS).replace(/\s+/g, '');
  const configuredPort = parseInt(clean(process.env.SMTP_PORT) || '465', 10);

  if (!host || !user || !pass) {
    return NextResponse.json({ ok: false, smtpConfigured: false }, { status: 200 });
  }

  for (const port of [...new Set([configuredPort, configuredPort === 465 ? 587 : 465])]) {
    const smtp = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 20_000,
    });

    try {
      await smtp.verify();
      return NextResponse.json({ ok: true, smtpConfigured: true, port }, { status: 200 });
    } catch (error: unknown) {
      const value = error as { code?: string; responseCode?: number };
      smtp.close?.();
      if (port === (configuredPort === 465 ? 587 : 465)) {
        return NextResponse.json({
          ok: false,
          smtpConfigured: true,
          code: value.code || 'SMTP_VERIFY_FAILED',
          responseCode: value.responseCode ?? null,
        }, { status: 200 });
      }
    }
  }

  return NextResponse.json({ ok: false, smtpConfigured: true }, { status: 200 });
}
