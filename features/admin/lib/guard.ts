import { prisma, type User, type AdminPermissionKey } from '@/lib/db'
import { getSession } from '@/features/authentication/lib/session'

/**
 * Enforces that the caller is an active, non-suspended ADMIN or SUPER_ADMIN.
 * If an admin's profile is suspended, revokes their active sessions immediately.
 */
export async function requireAdmin(): Promise<User> {
  const session = await getSession()

  if (!session || !session.user) {
    throw new Error('Unauthorized: Authentication required')
  }

  if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPER_ADMIN') {
    throw new Error('Forbidden: Administrative privileges required')
  }

  if (!session.user.isActive) {
    throw new Error('Forbidden: Account has been deactivated')
  }

  if (session.user.role === 'ADMIN') {
    const adminProfile = await prisma.adminProfile.findUnique({
      where: { userId: session.user.id },
      select: { isSuspended: true },
    })

    if (adminProfile?.isSuspended) {
      await prisma.session.deleteMany({ where: { userId: session.user.id } })
      throw new Error('Forbidden: Administrative access has been suspended')
    }
  }

  return session.user
}

/**
 * Enforces that the caller is an active SUPER_ADMIN (central platform authority).
 */
export async function requireSuperAdmin(): Promise<User> {
  const user = await requireAdmin()
  if (user.role !== 'SUPER_ADMIN') {
    throw new Error('Forbidden: Super Admin privileges required')
  }
  return user
}

/**
 * Enforces granular permission checks for ADMIN contributors.
 * SUPER_ADMIN implicitly holds all permissions.
 */
export async function requirePermission(permission: AdminPermissionKey): Promise<User> {
  const user = await requireAdmin()
  if (user.role === 'SUPER_ADMIN') {
    return user
  }

  const adminProfile = await prisma.adminProfile.findUnique({
    where: { userId: user.id },
    include: { permissions: true },
  })

  if (!adminProfile) {
    throw new Error(`Forbidden: Missing administrative profile for permission ${permission}`)
  }

  const hasPerm = adminProfile.permissions.some((p) => p.permission === permission)
  if (!hasPerm) {
    throw new Error(`Forbidden: Missing required permission "${permission}"`)
  }

  return user
}

/**
 * Prevents privilege escalation: an ADMIN can never promote themselves or assign SUPER_ADMIN.
 */
export function assertNoPrivilegeEscalation(actor: User, targetUserId: string, requestedRole?: string): void {
  if (actor.role !== 'SUPER_ADMIN') {
    if (actor.id === targetUserId || requestedRole === 'SUPER_ADMIN') {
      throw new Error('Forbidden: Privilege escalation attempt rejected')
    }
  }
}

/**
 * Protects the last active SUPER_ADMIN from accidental deletion, suspension, or demotion.
 */
export async function assertNotLastSuperAdmin(targetUserId: string): Promise<void> {
  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { role: true, isActive: true },
  })

  if (!target || target.role !== 'SUPER_ADMIN') {
    return
  }

  const activeSuperAdminCount = await prisma.user.count({
    where: {
      role: 'SUPER_ADMIN',
      isActive: true,
    },
  })

  if (activeSuperAdminCount <= 1) {
    throw new Error('Forbidden: Cannot demote or deactivate the last active Super Admin')
  }
}
