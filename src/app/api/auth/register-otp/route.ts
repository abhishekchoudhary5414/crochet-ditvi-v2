import { NextResponse } from 'next/server';
import { sendRegistrationOTP } from '@/lib/registration-otp';
import { getEmailSendError } from '@/lib/email';

export async function POST(req: Request) {
  try {
    const { email, name } = await req.json();

    if (!email) {
      return NextResponse.json({ error: 'Valid email address is required.' }, { status: 400 });
    }

    const cleanEmail = String(email).trim().toLowerCase();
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
