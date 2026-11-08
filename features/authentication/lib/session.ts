import crypto from 'node:crypto'
import { prisma } from '@/lib/db'
import { readSessionCookie } from './auth-cookie'
import type { User, Session } from '@/lib/db'

export const IDLE_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days
export const ABSOLUTE_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days
export const THROTTLE_WINDOW_MS = 60 * 60 * 1000 // 1 hour

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}

export function generateSessionToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('hex') // 256 bits of entropy
  const tokenHash = hashSessionToken(rawToken)
  return { rawToken, tokenHash }
}

export async function createSession(userId: string): Promise<{ rawToken: string; session: Session }> {
  const { rawToken, tokenHash } = generateSessionToken()
  const expiresAt = new Date(Date.now() + IDLE_SESSION_TTL_MS)

  const session = await prisma.session.create({
    data: {
      userId,
      sessionTokenHash: tokenHash,
      expiresAt,
    },
  })

  return { rawToken, session }
}

export async function validateSession(rawToken: string): Promise<{ user: User; session: Session } | null> {
  if (!rawToken || typeof rawToken !== 'string') {
    return null
  }

  const tokenHash = hashSessionToken(rawToken)
  const session = await prisma.session.findUnique({
    where: { sessionTokenHash: tokenHash },
    include: { user: true },
  })

  if (!session) {
    return null
  }

  const now = Date.now()
  const isExpired = session.expiresAt.getTime() <= now
  const isPastAbsoluteCeiling = now - session.createdAt.getTime() >= ABSOLUTE_SESSION_TTL_MS

  // 1. Check expiration, absolute 30-day ceiling, and account active status
  if (isExpired || isPastAbsoluteCeiling || !session.user.isActive) {
    // Purge expired or deactivated session row asynchronously
    prisma.session.delete({ where: { id: session.id } }).catch(() => {})
    return null
  }

  // 2. Sliding window check (throttled to at most once per hour)
  if (now - session.lastActiveAt.getTime() > THROTTLE_WINDOW_MS) {
    const maxExpiry = session.createdAt.getTime() + ABSOLUTE_SESSION_TTL_MS
    const idleExpiry = now + IDLE_SESSION_TTL_MS
    const newExpiresAt = new Date(Math.min(idleExpiry, maxExpiry))

    // Asynchronously update DB touch without mutating cookies during Server Component rendering
    prisma.session
      .update({
        where: { id: session.id },
        data: {
          lastActiveAt: new Date(now),
          expiresAt: newExpiresAt,
        },
      })
      .catch((err) => {
        console.error('Failed to slide session expiry:', err)
      })
  }

  return {
    user: session.user,
    session,
  }
}

export async function revokeSession(rawToken: string): Promise<void> {
  if (!rawToken) return
  const tokenHash = hashSessionToken(rawToken)
  await prisma.session.deleteMany({
    where: { sessionTokenHash: tokenHash },
  })
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  if (!userId) return
  await prisma.session.deleteMany({
    where: { userId },
  })
}

export async function getSession(): Promise<{ user: User; session: Session } | null> {
  const token = readSessionCookie()
  if (!token) return null
  return validateSession(token)
}
