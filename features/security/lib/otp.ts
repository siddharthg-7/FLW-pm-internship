import crypto from 'node:crypto'
import { prisma } from '@/lib/db'
import type { OtpPurpose } from '@/lib/db'

export const OTP_EXPIRY_MS = 5 * 60 * 1000 // 5 minutes
export const RESEND_COOLDOWN_MS = 60 * 1000 // 60 seconds
export const MAX_VERIFICATION_ATTEMPTS = 3
export const MAX_HOURLY_OTPS = 3

export function getOtpCurrentSecret(): string {
  return process.env.OTP_HMAC_SECRET_CURRENT || 'flw-default-dev-otp-hmac-secret-2026'
}

export function getOtpPreviousSecret(): string | undefined {
  return process.env.OTP_HMAC_SECRET_PREVIOUS
}

/**
 * Generates a uniform 6-digit numeric OTP with zero-padding (000000 - 999999)
 */
export function generateNumericOtp(): string {
  return crypto.randomInt(0, 1000000).toString().padStart(6, '0')
}

/**
 * Computes a keyed HMAC-SHA-256 digest binding userId, purpose, and raw OTP
 */
export function computeOtpHmac(userId: string, purpose: string, rawOtp: string, secret?: string): string {
  const activeSecret = secret || getOtpCurrentSecret()
  const payload = `${userId}:${purpose}:${rawOtp}`
  return crypto.createHmac('sha256', activeSecret).update(payload).digest('hex')
}

/**
 * Performs constant-time comparison to prevent timing side-channels
 */
export function verifyOtpHmac(providedHmac: string, storedHmac: string): boolean {
  if (!providedHmac || !storedHmac) return false
  const bufA = Buffer.from(providedHmac, 'hex')
  const bufB = Buffer.from(storedHmac, 'hex')
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(new Uint8Array(bufA), new Uint8Array(bufB))
}

export type CreateOtpResult =
  | { success: true; rawOtp: string; otpId: string; expiresAt: Date }
  | { success: false; error: string; cooldownRemainingSeconds?: number }

export async function createSecurityOtp(userId: string, purpose: OtpPurpose): Promise<CreateOtpResult> {
  const now = Date.now()

  // 1. Check for active resend cooldown on this user and purpose
  const latestOtp = await prisma.securityOtp.findFirst({
    where: { userId, purpose },
    orderBy: { createdAt: 'desc' },
  })

  if (latestOtp && latestOtp.resendCooldown.getTime() > now) {
    const remainingSeconds = Math.ceil((latestOtp.resendCooldown.getTime() - now) / 1000)
    return {
      success: false,
      error: `Please wait ${remainingSeconds} seconds before requesting another verification code.`,
      cooldownRemainingSeconds: remainingSeconds,
    }
  }

  // 2. Check hourly cap (max 3 OTPs per hour per user/purpose)
  const oneHourAgo = new Date(now - 60 * 60 * 1000)
  const hourlyCount = await prisma.securityOtp.count({
    where: {
      userId,
      purpose,
      createdAt: { gte: oneHourAgo },
    },
  })

  if (hourlyCount >= MAX_HOURLY_OTPS) {
    return {
      success: false,
      error: 'You have reached the maximum number of verification requests for this hour. Please try again later.',
    }
  }

  // 3. Invalidate any existing unused OTPs for this purpose
  await prisma.securityOtp.updateMany({
    where: {
      userId,
      purpose,
      usedAt: null,
      isRevoked: false,
    },
    data: { isRevoked: true },
  })

  // 4. Generate fresh zero-padded 6-digit OTP
  const rawOtp = generateNumericOtp()
  const keyedHmac = computeOtpHmac(userId, purpose, rawOtp)
  const expiresAt = new Date(now + OTP_EXPIRY_MS)
  const resendCooldown = new Date(now + RESEND_COOLDOWN_MS)

  const record = await prisma.securityOtp.create({
    data: {
      userId,
      purpose,
      keyedHmac,
      expiresAt,
      resendCooldown,
    },
  })

  return {
    success: true,
    rawOtp,
    otpId: record.id,
    expiresAt,
  }
}

export type VerifyOtpResult = {
  valid: boolean
  error?: string
  attemptsRemaining?: number
}

export async function verifySecurityOtp(
  userId: string,
  purpose: OtpPurpose,
  submittedOtp: string
): Promise<VerifyOtpResult> {
  if (!submittedOtp || submittedOtp.trim().length !== 6) {
    return { valid: false, error: 'Please enter a valid 6-digit verification code.' }
  }

  const cleanOtp = submittedOtp.trim()
  const now = Date.now()

  // Find the active OTP for this user and purpose
  const record = await prisma.securityOtp.findFirst({
    where: {
      userId,
      purpose,
      usedAt: null,
      isRevoked: false,
    },
    orderBy: { createdAt: 'desc' },
  })

  if (!record) {
    return { valid: false, error: 'No active verification code found. Please request a new one.' }
  }

  // Check expiration
  if (record.expiresAt.getTime() <= now) {
    await prisma.securityOtp.updateMany({
      where: { id: record.id, isRevoked: false },
      data: { isRevoked: true },
    })
    return { valid: false, error: 'Verification code has expired. Please request a new code.' }
  }

  // Check attempt limit
  if (record.attempts >= MAX_VERIFICATION_ATTEMPTS) {
    await prisma.securityOtp.updateMany({
      where: { id: record.id, isRevoked: false },
      data: { isRevoked: true },
    })
    return {
      valid: false,
      error: 'Maximum verification attempts exceeded. This code is now invalid. Please request a new code.',
      attemptsRemaining: 0,
    }
  }

  // Compute HMAC with CURRENT secret
  const currentHmac = computeOtpHmac(userId, purpose, cleanOtp, getOtpCurrentSecret())
  let isMatch = verifyOtpHmac(currentHmac, record.keyedHmac)

  // Fallback to PREVIOUS secret for rotation grace period if needed
  const previousSecret = getOtpPreviousSecret()
  if (!isMatch && previousSecret) {
    const prevHmac = computeOtpHmac(userId, purpose, cleanOtp, previousSecret)
    isMatch = verifyOtpHmac(prevHmac, record.keyedHmac)
  }

  const nowObj = new Date(now)

  if (isMatch) {
    // Atomic Compare-And-Swap (CAS) single-use consumption:
    // Enforces:
    // 1. usedAt: null (not previously consumed)
    // 2. isRevoked: false (not revoked)
    // 3. expiresAt > now (not expired)
    // 4. attempts < MAX_VERIFICATION_ATTEMPTS (not exhausted)
    const updateResult = await prisma.securityOtp.updateMany({
      where: {
        id: record.id,
        usedAt: null,
        isRevoked: false,
        expiresAt: { gt: nowObj },
        attempts: { lt: MAX_VERIFICATION_ATTEMPTS },
      },
      data: {
        usedAt: nowObj,
      },
    })

    if (updateResult.count === 0) {
      return {
        valid: false,
        error: 'Verification code has already been consumed, expired, or revoked.',
      }
    }

    return { valid: true }
  } else {
    // Database-level atomic increment with conditional constraints to prevent lost-update races
    const incResult = await prisma.securityOtp.updateMany({
      where: {
        id: record.id,
        usedAt: null,
        isRevoked: false,
        expiresAt: { gt: nowObj },
        attempts: { lt: MAX_VERIFICATION_ATTEMPTS },
      },
      data: {
        attempts: { increment: 1 },
      },
    })

    if (incResult.count === 0) {
      // The OTP was already revoked, consumed, expired, or reached max attempts
      return {
        valid: false,
        error: 'Maximum verification attempts exceeded or code has been invalidated. Please request a new code.',
        attemptsRemaining: 0,
      }
    }

    // Fetch the post-increment state to determine remaining attempts and trigger revocation
    const updatedRecord = await prisma.securityOtp.findUnique({
      where: { id: record.id },
    })

    const currentAttempts = updatedRecord?.attempts ?? MAX_VERIFICATION_ATTEMPTS
    const isNowExhausted = currentAttempts >= MAX_VERIFICATION_ATTEMPTS

    if (isNowExhausted) {
      await prisma.securityOtp.updateMany({
        where: { id: record.id, isRevoked: false },
        data: { isRevoked: true },
      })
    }

    const attemptsRemaining = Math.max(0, MAX_VERIFICATION_ATTEMPTS - currentAttempts)
    const errorMsg = isNowExhausted
      ? 'Incorrect verification code. Maximum attempts exceeded. Code has been revoked.'
      : `Incorrect verification code. ${attemptsRemaining} attempt(s) remaining.`

    return {
      valid: false,
      error: errorMsg,
      attemptsRemaining,
    }
  }
}
