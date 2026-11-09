import { prisma } from '@/lib/db'
import type { User } from '@/lib/db'

export interface AuditLogParams {
  admin: User
  action:
    | 'CREATE_LISTING'
    | 'UPDATE_LISTING'
    | 'VERIFY_LINK'
    | 'ARCHIVE_LISTING'
    | 'REJECT_LISTING'
    | 'PUBLISH_LISTING'
    | 'UNPUBLISH_LISTING'
  internshipId?: string | null
  details?: Record<string, unknown> | string | null
  ipAddress?: string | null
  userAgent?: string | null
}

export async function recordAdminAuditLog(params: AuditLogParams) {
  const { admin, action, internshipId, details, ipAddress, userAgent } = params

  const serializedDetails =
    typeof details === 'string'
      ? details
      : details
        ? JSON.stringify(details)
        : null

  return prisma.adminAuditLog.create({
    data: {
      adminId: admin.id,
      adminEmail: admin.email,
      adminRole: admin.role,
      action,
      internshipId: internshipId || null,
      details: serializedDetails,
      ipAddress: ipAddress || null,
      userAgent: userAgent || null,
    },
  })
}
