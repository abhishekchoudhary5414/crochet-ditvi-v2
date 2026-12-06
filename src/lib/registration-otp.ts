import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { sendRegistrationOtpEmail } from '@/lib/email';
import { generateNumericOTP } from './auth-otp';

const PURPOSE = 'EMAIL_VERIFICATION';
const OTP_TTL_MINUTES = 15;
const RESEND_COOLDOWN_MS = 10 * 1000;

const normalizeEmail = (email: string) => email.trim().toLowerCase();

/**
 * Email a sign-up verification code.
 */
export async function sendRegistrationOTP(email: string, name?: string) {
  const cleanEmail = normalizeEmail(email);

  const existing = await prisma.user.findUnique({ where: { email: cleanEmail }, select: { id: true } });
  if (existing) {
    throw new Error('An account with this email already exists. Please sign in.');
  }

  // One new code per minute for each email address.
  const recent = await prisma.userOtp.findFirst({
    where: { email: cleanEmail, purpose: PURPOSE, isUsed: false, createdAt: { gt: new Date(Date.now() - RESEND_COOLDOWN_MS) } },
    select: { id: true },
  });
  if (recent) {
    throw new Error('A code was just sent. Please wait 10 seconds before asking for another one.');
  }

  const rawOtpCode = generateNumericOTP(6);
  const hashedOtp = await bcrypt.hash(rawOtpCode, 10); // only the hash is stored

  // Cancel older codes and save the new one together, so there is never more than one live code.
  const otp = await prisma.$transaction(async (tx: any) => {
    await tx.userOtp.updateMany({ where: { email: cleanEmail, purpose: PURPOSE, isUsed: false }, data: { isUsed: true } });
    return tx.userOtp.create({
      data: {
        email: cleanEmail,
        otpCode: hashedOtp,
        purpose: PURPOSE,
        expiresAt: new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000),
      },
    });
  });

  const sent = await sendRegistrationOtpEmail({
    to: cleanEmail,
    name: name?.trim() || 'there',
    code: rawOtpCode,
    expiresInMinutes: OTP_TTL_MINUTES,
  });

  if (!sent) {
    await prisma.userOtp.update({ where: { id: otp.id }, data: { isUsed: true } });
    throw new Error('Email delivery is temporarily unavailable. Please wait a moment and try again; your entered details will stay here.');
  }

  return { success: true, email: cleanEmail };
}

/**
 * Check a sign-up code.
 * Attempts are counted in one database step, so many parallel guesses cannot beat the limit,
 * and a code can only be used once.
 */
export async function verifyRegistrationOTP({ email, otpCode }: { email: string; otpCode: string }) {
  const cleanEmail = normalizeEmail(email);

  const otpRecord = await prisma.userOtp.findFirst({
    where: { email: cleanEmail, purpose: PURPOSE, isUsed: false },
    orderBy: { createdAt: 'desc' },
  });

  if (!otpRecord) {
    throw new Error('No active code found. Please request a new code.');
  }

  if (new Date() > otpRecord.expiresAt) {
    await prisma.userOtp.update({ where: { id: otpRecord.id }, data: { isUsed: true } });
    throw new Error('This code has expired. Please request a new code.');
  }

  const counted = await prisma.userOtp.updateMany({
    where: { id: otpRecord.id, isUsed: false, attempts: { lt: otpRecord.maxAttempts } },
    data: { attempts: { increment: 1 } },
  });
  if (counted.count === 0) {
    await prisma.userOtp.updateMany({ where: { id: otpRecord.id }, data: { isUsed: true } });
    throw new Error('Too many wrong attempts. Please request a new code.');
  }

  const isMatch = await bcrypt.compare(otpCode.trim(), otpRecord.otpCode);
  if (!isMatch) {
    throw new Error('That code is not correct. Please check it and try again.');
  }

  const used = await prisma.userOtp.updateMany({ where: { id: otpRecord.id, isUsed: false }, data: { isUsed: true, usedAt: new Date() } });
  if (used.count !== 1) {
    throw new Error('This code was already used. Please request a new code.');
  }

  return { verified: true, email: cleanEmail };
}