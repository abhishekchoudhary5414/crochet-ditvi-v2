import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { sendPasswordResetOtpEmail } from '@/lib/email';

const PURPOSE = 'PASSWORD_RESET';
const OTP_LENGTH = 6;
const OTP_TTL_MINUTES = 15;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MIN_PASSWORD_LENGTH = 8;

const normalizeEmail = (email: string) => email.trim().toLowerCase();

function assertPassword(password: string, label: string) {
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`${label} must be at least ${MIN_PASSWORD_LENGTH} characters long`);
  }
}

/**
 * Cryptographically secure numeric OTP.
 * randomInt picks every digit with equal chance (the old "byte % 10" favored 0 to 5).
 */
export function generateNumericOTP(length = OTP_LENGTH): string {
  return crypto.randomInt(0, 10 ** length).toString().padStart(length, '0');
}

/**
 * Create a password reset code and email it.
 * The answer is the same whether or not the email has an account, so this form
 * cannot be used to find out who is registered.
 */
export async function sendPasswordResetOTP(email: string) {
  const cleanEmail = normalizeEmail(email);
  const result = { success: true, email: cleanEmail };

  const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (!user) return result;

  // Do not send another email if a fresh code was created in the last minute.
  const recent = await prisma.userOtp.findFirst({
    where: { email: cleanEmail, purpose: PURPOSE, isUsed: false, createdAt: { gt: new Date(Date.now() - RESEND_COOLDOWN_MS) } },
    select: { id: true },
  });
  if (recent) return result;

  const rawOtpCode = generateNumericOTP();
  const hashedOtp = await bcrypt.hash(rawOtpCode, 10); // only the hash is stored

  // Cancel older codes and save the new one together, so there is never more than one live code.
  const [, otp] = await prisma.$transaction(async (tx: any) => {
    await tx.userOtp.updateMany({
      where: { email: cleanEmail, purpose: PURPOSE, isUsed: false },
      data: { isUsed: true },
    });

    return [null, await tx.userOtp.create({
      data: {
        userId: user.id,
        email: cleanEmail,
        otpCode: hashedOtp,
        purpose: PURPOSE,
        expiresAt: new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000),
      },
    })];
  });

  const sent = await sendPasswordResetOtpEmail({
    to: cleanEmail,
    name: user.name || 'there',
    code: rawOtpCode,
    expiresInMinutes: OTP_TTL_MINUTES,
  });

  if (!sent) {
    await prisma.userOtp.update({ where: { id: otp.id }, data: { isUsed: true } });
    throw new Error('We could not send the email right now. Please try again in a few minutes.');
  }

  return result;
}

/**
 * Check the code and set the new password.
 * Attempts are counted in one database step, so many parallel guesses cannot beat the limit.
 */
export async function verifyOTPAndResetPassword({ email, otpCode, newPassword }: { email: string; otpCode: string; newPassword: string }) {
  const cleanEmail = normalizeEmail(email);
  assertPassword(newPassword, 'Password');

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

  const passwordHash = await bcrypt.hash(newPassword, 10);
  const now = new Date();

  // All three changes succeed together or not at all, and a code can only be used once.
  await prisma.$transaction(async (tx: any) => {
    const used = await tx.userOtp.updateMany({ where: { id: otpRecord.id, isUsed: false }, data: { isUsed: true, usedAt: now } });
    if (used.count !== 1) throw new Error('This code was already used. Please request a new code.');

    await tx.user.update({ where: { email: cleanEmail }, data: { passwordHash, passwordChangedAt: now } });

    if (otpRecord.userId) {
      await tx.authSession.updateMany({ where: { userId: otpRecord.userId, revokedAt: null }, data: { revokedAt: now } });
    }
  });

  return { success: true };
}

/**
 * Change password for a signed-in user.
 */
export async function changeUserPassword({ userId, currentPassword, newPassword }: { userId: string; currentPassword: string; newPassword: string }) {
  assertPassword(newPassword, 'New password');

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new Error('User not found');
  }

  const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isValid) {
    throw new Error('Current password is incorrect');
  }

  if (currentPassword === newPassword) {
    throw new Error('Please choose a password you have not used before');
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  const now = new Date();

  await prisma.$transaction(async (tx: any) => {
    await tx.user.update({
      where: { id: userId },
      data: { passwordHash, passwordChangedAt: now },
    });
    await tx.authSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    });
  });

  return { success: true };
}