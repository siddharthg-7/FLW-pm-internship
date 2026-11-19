'use server'

import { headers } from 'next/headers'
import { prisma } from '@/lib/db'
import { verifyPassword, verifyDummyPassword } from '../lib/password'
import { createSession, getSession } from '../lib/session'
import { setSessionCookie } from '../lib/auth-cookie'
import { getRateLimiter } from '@/features/security/lib/rate-limiter'
import { LoginSchema, type LoginInput } from '../schemas'
import type { AuthActionResult } from './register'

function getClientIp(): string {
  try {
    const reqHeaders = headers()
    const forwarded = reqHeaders.get('x-forwarded-for')
    if (forwarded) {
      return forwarded.split(',')[0].trim()
    }
    return reqHeaders.get('x-real-ip') || '127.0.0.1'
  } catch {
    return '127.0.0.1'
  }
}

export async function loginAction(input: LoginInput): Promise<AuthActionResult> {
  try {
    const parsed = LoginSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: 'Invalid login credentials.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      }
    }

    const { email, password } = parsed.data
    const clientIp = getClientIp()
    const rateLimiter = getRateLimiter()

    // 1. Rate limiter check executes BEFORE expensive Argon2id hashing
    const rateLimitCheck = await rateLimiter.checkLoginAttempt(clientIp, email)
    if (!rateLimitCheck.allowed) {
      return {
        success: false,
        error: rateLimitCheck.reason || 'Too many login attempts. Please try again later.',
      }
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { studentProfile: true },
    })

    // Equalize failure timing / response message to prevent account enumeration
    if (!user) {
      await verifyDummyPassword(password)
      await rateLimiter.recordFailedAttempt(clientIp, email)
      return {
        success: false,
        error: 'Invalid email or password.',
      }
    }

    const isValidPassword = await verifyPassword(user.passwordHash, password)
    if (!isValidPassword) {
      await rateLimiter.recordFailedAttempt(clientIp, email)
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

    // Login successful: reset account failure counter
    await rateLimiter.recordSuccessfulAttempt(clientIp, email)

    const { rawToken } = await createSession(user.id)
    try {
      setSessionCookie(rawToken)
    } catch (cookieErr) {
      console.error('Login session cookie establishment error:', cookieErr)
    }

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.studentProfile?.fullName || 'Administrator',
        role: user.role,
      },
    }
  } catch (unexpectedError) {
    console.error('loginAction unhandled error:', unexpectedError)
    return {
      success: false,
      error: 'An unexpected server error occurred during login. Please try again.',
    }
  }
}

export async function getCurrentUserAction(): Promise<{
  id: string
  email: string
  fullName: string
  role: 'STUDENT' | 'ADMIN'
} | null> {
  try {
    const session = await getSession()
    if (!session?.user || !session.user.isActive) return null

    const profile =
      session.user.role === 'STUDENT'
        ? await prisma.studentProfile.findUnique({ where: { userId: session.user.id } })
        : null

    return {
      id: session.user.id,
      email: session.user.email,
      fullName: profile?.fullName || (session.user.role === 'ADMIN' ? 'Administrator' : 'Student'),
      role: session.user.role as 'STUDENT' | 'ADMIN',
    }
  } catch {
    return null
  }
}
