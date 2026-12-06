import { NextResponse } from 'next/server';
import { sendRegistrationOTP } from '@/lib/registration-otp';
import { getEmailSendError } from '@/lib/email';
import { prisma } from '@/lib/prisma';
import { isValidIndianMobile } from '@/lib/india-localization';

export async function POST(req: Request) {
  try {
    const { email, name, phone } = await req.json();

    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').replace(/\D/g, '') || null;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    if (cleanPhone && !isValidIndianMobile(cleanPhone)) {
      return NextResponse.json({ error: 'Please enter a valid 10-digit Indian mobile number.' }, { status: 400 });
    }

    const existingEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existingEmail) {
      return NextResponse.json({ error: 'An account with this email already exists. Please sign in.' }, { status: 409 });
    }

    if (cleanPhone) {
      const existingPhone = await prisma.user.findUnique({ where: { phone: cleanPhone } });
      if (existingPhone) {
        return NextResponse.json({ error: 'This mobile number is already linked to another account. Please sign in or use another number.' }, { status: 409 });
      }
    }

    const result = await sendRegistrationOTP(cleanEmail, name);

    return NextResponse.json({
      success: true,
      message: `Verification code sent to ${result.email}. Please check your inbox or spam.`,
      email: result.email,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to send registration OTP.';
    const smtpConfigured = Boolean(
      process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      (process.env.SMTP_PASSWORD || process.env.SMTP_PASS)
    );
    const diagnostic = process.env.NODE_ENV === 'production'
      ? { smtpConfigured, smtpError: getEmailSendError() }
      : undefined;

    return NextResponse.json({
      error: message,
      diagnostic,
    }, { status: 400 });
  }
}
