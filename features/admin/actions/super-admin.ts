'use server'

import { prisma, type AdminPermissionKey } from '@/lib/db'
import { requireStudent } from '@/features/student/actions'
import {
  requireSuperAdmin,
  assertNotLastSuperAdmin,
  assertNoPrivilegeEscalation,
  requireAdmin,
} from '../lib/guard'
import { recordAdminAuditLog } from '../lib/audit'

export interface ApplyForAdminInput {
  organization: string
  designation: string
  justification: string
}

/**
 * Allows an authenticated Student to submit an Admin Authorization Application.
 * Does NOT grant admin privileges until reviewed and approved by a Super Admin.
 */
export async function applyForAdminAction(input: ApplyForAdminInput): Promise<{
  success: boolean
  applicationId?: string
  error?: string
}> {
  try {
    const { userId } = await requireStudent()

    const org = input.organization?.trim()
    const desig = input.designation?.trim()
    const just = input.justification?.trim()

    if (!org || !desig || !just || just.length < 10) {
      return {
        success: false,
        error: 'Organization, designation, and a substantive justification (>= 10 chars) are required.',
      }
    }

    const existingPending = await prisma.adminApplication.findFirst({
      where: { userId, status: 'PENDING' },
    })

    if (existingPending) {
      return {
        success: false,
        error: 'You already have a pending admin authorization application under review.',
      }
    }

    const app = await prisma.adminApplication.create({
      data: {
        userId,
        organization: org,
        designation: desig,
        justification: just,
        status: 'PENDING',
      },
    })

    return { success: true, applicationId: app.id }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Super Admin reviews an Admin Application: Approves (with granular permissions) or Rejects.
 */
export async function reviewAdminApplicationAction(
  applicationId: string,
  decision: 'APPROVED' | 'REJECTED',
  permissions: AdminPermissionKey[] = ['JOB_CREATE', 'JOB_EDIT_OWN'],
  reviewNotes?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const superAdmin = await requireSuperAdmin()

    const app = await prisma.adminApplication.findUnique({
      where: { id: applicationId },
      include: { applicant: true },
    })

    if (!app) {
      return { success: false, error: 'Admin application not found.' }
    }

    if (app.status !== 'PENDING') {
      return { success: false, error: `Application has already been ${app.status.toLowerCase()}.` }
    }

    assertNoPrivilegeEscalation(superAdmin, app.userId, 'ADMIN')

    await prisma.$transaction(async (tx) => {
      await tx.adminApplication.update({
        where: { id: applicationId },
        data: {
          status: decision,
          reviewedById: superAdmin.id,
          reviewNotes: reviewNotes?.trim() || null,
          reviewedAt: new Date(),
        },
      })

      if (decision === 'APPROVED') {
        await tx.user.update({
          where: { id: app.userId },
          data: { role: 'ADMIN' },
        })

        const adminProfile = await tx.adminProfile.upsert({
          where: { userId: app.userId },
          update: {
            organization: app.organization,
            designation: app.designation,
            isSuspended: false,
            suspendedReason: null,
          },
          create: {
            userId: app.userId,
            organization: app.organization,
            designation: app.designation,
          },
        })

        await tx.adminPermission.deleteMany({
          where: { adminProfileId: adminProfile.id },
        })

        const uniquePerms = Array.from(new Set(permissions))
        for (const perm of uniquePerms) {
          await tx.adminPermission.create({
            data: {
              adminProfileId: adminProfile.id,
              permission: perm,
              grantedById: superAdmin.id,
            },
          })
        }
      }
    })

    await recordAdminAuditLog({
      admin: superAdmin,
      action: `ADMIN_APPLICATION_${decision}`,
      details: `Application ${applicationId} for ${app.applicant.email} ${decision.toLowerCase()} with permissions [${permissions.join(', ')}]`,
    })

    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Super Admin assigns or updates granular permissions for an existing Admin.
 */
export async function assignAdminPermissionsAction(
  targetUserId: string,
  permissions: AdminPermissionKey[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const superAdmin = await requireSuperAdmin()

    const target = await prisma.user.findUnique({
      where: { id: targetUserId },
      include: { adminProfile: true },
    })

    if (!target || (target.role !== 'ADMIN' && target.role !== 'SUPER_ADMIN')) {
      return { success: false, error: 'Target user is not an administrator.' }
    }

    const adminProfile =
      target.adminProfile ||
      (await prisma.adminProfile.create({
        data: { userId: target.id },
      }))

    await prisma.$transaction(async (tx) => {
      await tx.adminPermission.deleteMany({
        where: { adminProfileId: adminProfile.id },
      })

      const uniquePerms = Array.from(new Set(permissions))
      for (const perm of uniquePerms) {
        await tx.adminPermission.create({
          data: {
            adminProfileId: adminProfile.id,
            permission: perm,
            grantedById: superAdmin.id,
          },
        })
      }
    })

    await recordAdminAuditLog({
      admin: superAdmin,
      action: 'ADMIN_PERMISSIONS_UPDATED',
      details: `Assigned permissions [${permissions.join(', ')}] to ${target.email}`,
    })

    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Super Admin suspends or reactivates an Admin.
 * Revokes all active sessions immediately upon suspension and protects the last Super Admin.
 */
export async function setAdminSuspensionAction(
  targetUserId: string,
  suspend: boolean,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const superAdmin = await requireSuperAdmin()

    if (suspend) {
      await assertNotLastSuperAdmin(targetUserId)
    }

    const target = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, email: true, role: true },
    })

    if (!target) {
      return { success: false, error: 'User not found.' }
    }

    await prisma.$transaction(async (tx) => {
      await tx.adminProfile.upsert({
        where: { userId: targetUserId },
        update: {
          isSuspended: suspend,
          suspendedReason: suspend ? reason?.trim() || 'Suspended by Super Admin' : null,
        },
        create: {
          userId: targetUserId,
          isSuspended: suspend,
          suspendedReason: suspend ? reason?.trim() || 'Suspended by Super Admin' : null,
        },
      })

      if (suspend) {
        await tx.session.deleteMany({ where: { userId: targetUserId } })
      }
    })

    await recordAdminAuditLog({
      admin: superAdmin,
      action: suspend ? 'ADMIN_SUSPENDED' : 'ADMIN_REACTIVATED',
      details: `${suspend ? 'Suspended' : 'Reactivated'} admin ${target.email}${reason ? `: ${reason}` : ''}`,
    })

    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Lists all Admin Applications for Super Admin review.
 */
export async function getAdminApplicationsAction() {
  try {
    await requireSuperAdmin()
    const applications = await prisma.adminApplication.findMany({
      include: {
        applicant: { select: { id: true, email: true, role: true } },
        reviewedBy: { select: { id: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    })
    return { success: true, applications }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Prevents non-Super-Admins from promoting any user to SUPER_ADMIN.
 */
export async function promoteUserRoleAction(
  targetUserId: string,
  newRole: 'STUDENT' | 'ADMIN' | 'SUPER_ADMIN'
): Promise<{ success: boolean; error?: string }> {
  try {
    const actor = await requireAdmin()
    assertNoPrivilegeEscalation(actor, targetUserId, newRole)

    if (actor.role !== 'SUPER_ADMIN') {
      throw new Error('Forbidden: Only Super Admin can modify user roles')
    }

    if (newRole !== 'SUPER_ADMIN') {
      await assertNotLastSuperAdmin(targetUserId)
    }

    await prisma.user.update({
      where: { id: targetUserId },
      data: { role: newRole },
    })

    await recordAdminAuditLog({
      admin: actor,
      action: 'USER_ROLE_CHANGED',
      details: `Changed role of ${targetUserId} to ${newRole}`,
    })

    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}
