'use server'

import { prisma } from '@/lib/db'
import { createSecurityOtp, verifySecurityOtp, computeOtpHmac } from '@/features/security/lib/otp'
import { getEmailService } from '@/features/notifications/lib/email-service'
import { hashPassword, validatePasswordStrength } from '../lib/password'
import { revokeAllUserSessions } from '../lib/session'
import { ResetPasswordSchema, type ResetPasswordInput } from '../schemas'

export async function requestPasswordResetAction(emailInput: string): Promise<{ success: boolean; message: string }> {
  const genericMessage =
    'If an account is associated with this email address, a 6-digit verification code has been dispatched.'

  if (!emailInput || typeof emailInput !== 'string') {
    return { success: true, message: genericMessage }
  }

  const email = emailInput.toLowerCase().trim()

  const user = await prisma.user.findUnique({
    where: { email },
  })

  // Equalize timing and return generic message if user not found or inactive to prevent account enumeration
  if (!user || !user.isActive) {
    // Perform dummy constant-time HMAC calculation matching the computational weight of an existing user
    computeOtpHmac('dummy-constant-time-user-id', 'PASSWORD_RESET', '000000')
    return { success: true, message: genericMessage }
  }

  const otpResult = await createSecurityOtp(user.id, 'PASSWORD_RESET')
  if (!otpResult.success) {
    // If blocked by cooldown, return cooldown message
    return { success: false, message: otpResult.error }
  }

  const emailService = getEmailService()
  const dispatchResult = await emailService.sendPasswordResetOtp(user.email, otpResult.rawOtp)

  if (!dispatchResult.success) {
    console.error('Email dispatch error during password reset:', dispatchResult.error)
    return {
      success: false,
      message: 'Unable to deliver verification code email at this time. Please try again shortly.',
    }
  }

  return { success: true, message: genericMessage }
}

export async function resetPasswordWithOtpAction(
  input: ResetPasswordInput
): Promise<{ success: boolean; error?: string }> {
  const parsed = ResetPasswordSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0]?.message || 'Invalid input' }
  }

  const { email, otp, newPassword } = parsed.data

  const passwordValidation = validatePasswordStrength(newPassword)
  if (!passwordValidation.valid) {
    return { success: false, error: passwordValidation.error || 'Password does not meet security requirements' }
  }

  const user = await prisma.user.findUnique({
    where: { email },
  })

  if (!user || !user.isActive) {
    return { success: false, error: 'Invalid verification request.' }
  }

  // Verify OTP using Keyed HMAC-SHA-256
  const otpVerification = await verifySecurityOtp(user.id, 'PASSWORD_RESET', otp)
  if (!otpVerification.valid) {
    return { success: false, error: otpVerification.error || 'Invalid or expired verification code.' }
  }

  // Update password hash and revoke all existing sessions
  const newPasswordHash = await hashPassword(newPassword)
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: newPasswordHash },
  })

  await revokeAllUserSessions(user.id)

  return { success: true }
}
