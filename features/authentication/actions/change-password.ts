'use server'

import { prisma } from '@/lib/db'
import { getSession, createSession, revokeAllUserSessions } from '../lib/session'
import { setSessionCookie } from '../lib/auth-cookie'
import { verifyPassword, hashPassword, validatePasswordStrength } from '../lib/password'
import { ChangePasswordSchema, type ChangePasswordInput } from '../schemas'

export async function changePasswordAction(input: ChangePasswordInput): Promise<{ success: boolean; error?: string }> {
  const session = await getSession()
  if (!session) {
    return { success: false, error: 'You must be logged in to change your password' }
  }

  const parsed = ChangePasswordSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0]?.message || 'Invalid input' }
  }

  const { currentPassword, newPassword } = parsed.data

  const isCurrentValid = await verifyPassword(session.user.passwordHash, currentPassword)
  if (!isCurrentValid) {
    return { success: false, error: 'Incorrect current password' }
  }

  const strengthCheck = validatePasswordStrength(newPassword)
  if (!strengthCheck.valid) {
    return { success: false, error: strengthCheck.error || 'Password does not meet requirements' }
  }

  const newHash = await hashPassword(newPassword)

  // Update password in database
  await prisma.user.update({
    where: { id: session.user.id },
    data: { passwordHash: newHash },
  })

  // Revoke all existing sessions across devices
  await revokeAllUserSessions(session.user.id)

  // Re-authenticate current device with fresh session
  const { rawToken } = await createSession(session.user.id)
  setSessionCookie(rawToken)

  return { success: true }
}
