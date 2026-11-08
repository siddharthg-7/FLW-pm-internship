import { getSession } from '@/features/authentication/lib/session'
import type { User } from '@/lib/db'

export async function requireAdmin(): Promise<User> {
  const session = await getSession()

  if (!session || !session.user) {
    throw new Error('Unauthorized: Authentication required')
  }

  if (session.user.role !== 'ADMIN') {
    throw new Error('Forbidden: Administrative privileges required')
  }

  if (!session.user.isActive) {
    throw new Error('Forbidden: Account has been deactivated')
  }

  return session.user
}
