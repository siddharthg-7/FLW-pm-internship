'use server'

import { prisma } from '@/lib/db'
import { verifyPassword } from '../lib/password'
import { createSession } from '../lib/session'
import { setSessionCookie } from '../lib/auth-cookie'
import { LoginSchema, type LoginInput } from '../schemas'
import type { AuthActionResult } from './register'

export async function loginAction(input: LoginInput): Promise<AuthActionResult> {
  const parsed = LoginSchema.safeParse(input)
  if (!parsed.success) {
    return {
      success: false,
      error: 'Invalid login credentials.',
      fieldErrors: parsed.error.flatten().fieldErrors,
    }
  }

  const { email, password } = parsed.data

  const user = await prisma.user.findUnique({
    where: { email },
    include: { studentProfile: true },
  })

  // Equalize failure timing / response message to prevent account enumeration
  if (!user) {
    // Run dummy verify to simulate timing
    await verifyPassword('$argon2id$v=19$m=65536,t=3,p=1$c29tZXNhbHQ$dGVzdGhhc2g', password)
    return {
      success: false,
      error: 'Invalid email or password.',
    }
  }

  const isValidPassword = await verifyPassword(user.passwordHash, password)
  if (!isValidPassword) {
    return {
      success: false,
      error: 'Invalid email or password.',
    }
  }

  if (!user.isActive) {
    return {
      success: false,
      error: 'Your account has been deactivated. Please contact support.',
    }
  }

  const { rawToken } = await createSession(user.id)
  setSessionCookie(rawToken)

  return {
    success: true,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.studentProfile?.fullName || 'Administrator',
      role: user.role,
    },
  }
}
