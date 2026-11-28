'use server'

import { prisma } from '@/lib/db'
import { requireAdmin } from '../lib/guard'
import { recordAdminAuditLog } from '../lib/audit'
import { computeInternshipFingerprint } from './bulk-import'
import { isSafeHttpsUrl } from '@/features/internships/utils/url'
import type { VerificationStatus, OrganizationType, WorkMode, EngagementType, WorkSchedule } from '@/lib/db'

export interface CreateInternshipInput {
  title: string
  organization: string
  organizationType?: OrganizationType
  description: string
  sector: string
  workMode?: WorkMode
  location?: string | null
  engagementType?: EngagementType
  workSchedule?: WorkSchedule
  duration: string
  stipendAmount?: number | null
  stipendCurrency?: string
  stipendPeriod?: string
  isPaid?: boolean | null
  stipendRaw?: string | null
  applicationDeadline?: string | null
  status?: string // 'active' | 'draft'
  sourceOrganization: string
  sourceType: string
  sourceUrl?: string | null
  applicationUrl?: string | null
  mandatoryEducations?: string[]
  preferredEducations?: string[]
  requiredSkills?: string[]
  eligibleAcademicYears?: string[]
}

export interface UpdateInternshipInput extends Partial<CreateInternshipInput> {}

export interface AdminDashboardStats {
  totalOpportunities: number
  activeOpportunities: number
  draftOpportunities: number
  archivedOpportunities: number
  rejectedOpportunities: number
  unverifiedOpportunities: number
  verifiedOpportunities: number
  expiredOpportunities: number
  totalStudents: number
  totalAuditLogs: number
}

export interface AdminOpportunitiesFilter {
  search?: string
  status?: 'all' | 'active' | 'draft' | 'archived' | 'rejected'
  verificationStatus?: 'all' | VerificationStatus
  organizationType?: 'all' | OrganizationType
  workMode?: 'all' | WorkMode
  page?: number
  pageSize?: number
  sortBy?: 'postedAt' | 'title' | 'organization' | 'deadline'
  sortOrder?: 'asc' | 'desc'
}

/**
 * Retrieves dashboard statistics derived strictly from live database queries.
 */
export async function getAdminDashboardStatsAction(): Promise<{
  success: boolean
  stats?: AdminDashboardStats
  error?: string
}> {
  try {
    await requireAdmin()

    const now = new Date().toISOString()

    const [
      totalOpportunities,
      activeOpportunities,
      draftOpportunities,
      archivedOpportunities,
      rejectedOpportunities,
      unverifiedOpportunities,
      verifiedOpportunities,
      expiredOpportunities,
      totalStudents,
      totalAuditLogs,
    ] = await Promise.all([
      prisma.internship.count(),
      prisma.internship.count({ where: { status: 'active' } }),
      prisma.internship.count({ where: { status: 'draft' } }),
      prisma.internship.count({ where: { status: 'archived' } }),
      prisma.internship.count({ where: { status: 'rejected' } }),
      prisma.internship.count({ where: { verificationStatus: 'UNVERIFIED', status: 'active' } }),
      prisma.internship.count({ where: { verificationStatus: 'INDEPENDENTLY_VERIFIED' } }),
      prisma.internship.count({ where: { applicationDeadline: { lt: now }, status: 'active' } }),
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.adminAuditLog.count(),
    ])

    return {
      success: true,
      stats: {
        totalOpportunities,
        activeOpportunities,
        draftOpportunities,
        archivedOpportunities,
        rejectedOpportunities,
        unverifiedOpportunities,
        verifiedOpportunities,
        expiredOpportunities,
        totalStudents,
        totalAuditLogs,
      },
    }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Retrieves a paginated list of opportunities for administration.
 */
export async function getAdminOpportunitiesAction(filter: AdminOpportunitiesFilter = {}): Promise<{
  success: boolean
  opportunities?: any[]
  pagination?: {
    total: number
    page: number
    pageSize: number
    totalPages: number
    hasNextPage: boolean
    hasPreviousPage: boolean
  }
  error?: string
}> {
  try {
    await requireAdmin()

    const page = Math.max(1, filter.page || 1)
    const pageSize = Math.min(100, Math.max(1, filter.pageSize || 10))

    const where: any = {}

    // Status filter
    if (filter.status && filter.status !== 'all') {
      where.status = filter.status
    }

    // Verification status filter
    if (filter.verificationStatus && filter.verificationStatus !== 'all') {
      where.verificationStatus = filter.verificationStatus
    }

    // Organization type filter
    if (filter.organizationType && filter.organizationType !== 'all') {
      where.organizationType = filter.organizationType
    }

    // Work mode filter
    if (filter.workMode && filter.workMode !== 'all') {
      where.workMode = filter.workMode
    }

    // Keyword search
    if (filter.search && filter.search.trim().length > 0) {
      const kw = filter.search.trim()
      where.OR = [
        { title: { contains: kw } },
        { organization: { contains: kw } },
        { description: { contains: kw } },
        { sector: { contains: kw } },
        { location: { contains: kw } },
      ]
    }

    let orderBy: any = { postedAt: 'desc' }
    if (filter.sortBy === 'title') orderBy = { title: filter.sortOrder || 'asc' }
    else if (filter.sortBy === 'organization') orderBy = { organization: filter.sortOrder || 'asc' }
    else if (filter.sortBy === 'deadline') orderBy = { applicationDeadline: filter.sortOrder || 'asc' }

    const [total, records] = await Promise.all([
      prisma.internship.count({ where }),
      prisma.internship.findMany({
        where,
        include: {
          mandatoryEducations: true,
          preferredEducations: true,
          requiredSkills: true,
          eligibleAcademicYears: true,
          verifiedByAdmin: {
            select: { id: true, email: true },
          },
        },
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ])

    const totalPages = Math.max(1, Math.ceil(total / pageSize))

    return {
      success: true,
      opportunities: records,
      pagination: {
        total,
        page,
        pageSize,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Creates a new internship listing.
 * Enforces strict rule: new listings ALWAYS start as UNVERIFIED.
 * Verification is an independent, subsequent administrative workflow.
 */
export async function createListingAction(
  input: CreateInternshipInput
): Promise<{ success: boolean; internshipId?: string; error?: string }> {
  try {
    const admin = await requireAdmin()

    // 1. Validate required fields
    if (!input.title || input.title.trim().length < 3) {
      return { success: false, error: 'Title is required (minimum 3 characters).' }
    }
    if (!input.organization || input.organization.trim().length === 0) {
      return { success: false, error: 'Organization name is required.' }
    }
    if (!input.description || input.description.trim().length < 10) {
      return { success: false, error: 'Description is required (minimum 10 characters).' }
    }
    if (!input.sector || input.sector.trim().length === 0) {
      return { success: false, error: 'Industry sector is required.' }
    }
    if (!input.duration || input.duration.trim().length === 0) {
      return { success: false, error: 'Duration is required.' }
    }
    if (!input.sourceOrganization || input.sourceOrganization.trim().length === 0) {
      return { success: false, error: 'Source organization is required.' }
    }
    if (!input.sourceType || input.sourceType.trim().length === 0) {
      return { success: false, error: 'Source type is required.' }
    }

    // 2. Validate URLs with strict HTTPS policy
    if (input.applicationUrl && input.applicationUrl.trim().length > 0) {
      if (!isSafeHttpsUrl(input.applicationUrl)) {
        return { success: false, error: 'Application URL must be a valid, secure HTTPS link.' }
      }
    }

    if (input.sourceUrl && input.sourceUrl.trim().length > 0) {
      if (!isSafeHttpsUrl(input.sourceUrl)) {
        return { success: false, error: 'Source URL must be a valid, secure HTTPS link.' }
      }
    }

    // 3. Insert record into database.
    // Explicit security invariant: verificationStatus is FORCED to UNVERIFIED on creation.
    const internship = await prisma.internship.create({
      data: {
        title: input.title.trim(),
        organization: input.organization.trim(),
        organizationType: input.organizationType || 'CORPORATE',
        description: input.description.trim(),
        sector: input.sector.trim(),
        workMode: input.workMode || 'ONSITE',
        location: input.location?.trim() || null,
        engagementType: input.engagementType || 'INTERNSHIP',
        workSchedule: input.workSchedule || 'FULL_TIME',
        duration: input.duration.trim(),
        stipendAmount: typeof input.stipendAmount === 'number' ? input.stipendAmount : null,
        stipendCurrency: input.stipendCurrency || 'INR',
        stipendPeriod: input.stipendPeriod || 'month',
        isPaid: input.isPaid ?? (typeof input.stipendAmount === 'number' && input.stipendAmount > 0),
        stipendRaw: input.stipendRaw?.trim() || null,
        applicationDeadline: input.applicationDeadline?.trim() || null,
        status: input.status === 'draft' ? 'draft' : 'active',
        sourceOrganization: input.sourceOrganization.trim(),
        sourceType: input.sourceType.trim(),
        sourceUrl: input.sourceUrl?.trim() || null,
        applicationUrl: input.applicationUrl?.trim() || null,
        verificationStatus: 'UNVERIFIED',
        lastVerifiedAt: null,
        verifiedByAdminId: null,
        createdByAdminId: admin.id,
        contentFingerprint: computeInternshipFingerprint({
          organization: input.organization,
          title: input.title,
          applicationUrl: input.applicationUrl,
          applicationDeadline: input.applicationDeadline,
        }),
        mandatoryEducations: input.mandatoryEducations?.length
          ? { create: input.mandatoryEducations.map((deg) => ({ degreeName: deg.trim() })) }
          : undefined,
        preferredEducations: input.preferredEducations?.length
          ? { create: input.preferredEducations.map((deg) => ({ degreeName: deg.trim() })) }
          : undefined,
        requiredSkills: input.requiredSkills?.length
          ? { create: input.requiredSkills.map((sk) => ({ skillName: sk.trim() })) }
          : undefined,
        eligibleAcademicYears: input.eligibleAcademicYears?.length
          ? { create: input.eligibleAcademicYears.map((yr) => ({ yearName: yr.trim() })) }
          : undefined,
      },
    })

    // 4. Record audit entry
    await recordAdminAuditLog({
      admin,
      action: 'CREATE_LISTING',
      internshipId: internship.id,
      details: {
        title: internship.title,
        organization: internship.organization,
        status: internship.status,
        verificationStatus: internship.verificationStatus,
      },
    })

    return { success: true, internshipId: internship.id }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Updates an existing internship listing.
 */
export async function updateListingAction(
  internshipId: string,
  input: UpdateInternshipInput
): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await requireAdmin()

    const existing = await prisma.internship.findUnique({
      where: { id: internshipId },
    })

    if (!existing) {
      return { success: false, error: 'Internship listing not found' }
    }

    // Validate URLs if updated
    if (input.applicationUrl !== undefined && input.applicationUrl !== null && input.applicationUrl.trim().length > 0) {
      if (!isSafeHttpsUrl(input.applicationUrl)) {
        return { success: false, error: 'Application URL must be a valid, secure HTTPS link.' }
      }
    }

    if (input.sourceUrl !== undefined && input.sourceUrl !== null && input.sourceUrl.trim().length > 0) {
      if (!isSafeHttpsUrl(input.sourceUrl)) {
        return { success: false, error: 'Source URL must be a valid, secure HTTPS link.' }
      }
    }

    const dataToUpdate: any = {}
    if (input.title !== undefined) dataToUpdate.title = input.title.trim()
    if (input.organization !== undefined) dataToUpdate.organization = input.organization.trim()
    if (input.organizationType !== undefined) dataToUpdate.organizationType = input.organizationType
    if (input.description !== undefined) dataToUpdate.description = input.description.trim()
    if (input.sector !== undefined) dataToUpdate.sector = input.sector.trim()
    if (input.workMode !== undefined) dataToUpdate.workMode = input.workMode
    if (input.location !== undefined) dataToUpdate.location = input.location?.trim() || null
    if (input.engagementType !== undefined) dataToUpdate.engagementType = input.engagementType
    if (input.workSchedule !== undefined) dataToUpdate.workSchedule = input.workSchedule
    if (input.duration !== undefined) dataToUpdate.duration = input.duration.trim()
    if (input.stipendAmount !== undefined) dataToUpdate.stipendAmount = input.stipendAmount
    if (input.isPaid !== undefined) dataToUpdate.isPaid = input.isPaid
    if (input.applicationDeadline !== undefined) dataToUpdate.applicationDeadline = input.applicationDeadline?.trim() || null
    if (input.sourceOrganization !== undefined) dataToUpdate.sourceOrganization = input.sourceOrganization.trim()
    if (input.sourceType !== undefined) dataToUpdate.sourceType = input.sourceType.trim()
    if (input.sourceUrl !== undefined) dataToUpdate.sourceUrl = input.sourceUrl?.trim() || null
    if (input.applicationUrl !== undefined) dataToUpdate.applicationUrl = input.applicationUrl?.trim() || null

    await prisma.$transaction(async (tx) => {
      await tx.internship.update({
        where: { id: internshipId },
        data: dataToUpdate,
      })

      // Replace education relations if provided
      if (input.mandatoryEducations !== undefined) {
        await tx.internshipMandatoryEducation.deleteMany({ where: { internshipId } })
        if (input.mandatoryEducations.length > 0) {
          await tx.internshipMandatoryEducation.createMany({
            data: input.mandatoryEducations.map((deg) => ({ internshipId, degreeName: deg.trim() })),
          })
        }
      }

      // Replace skill relations if provided
      if (input.requiredSkills !== undefined) {
        await tx.internshipSkill.deleteMany({ where: { internshipId } })
        if (input.requiredSkills.length > 0) {
          await tx.internshipSkill.createMany({
            data: input.requiredSkills.map((sk) => ({ internshipId, skillName: sk.trim() })),
          })
        }
      }

      // Replace academic years if provided
      if (input.eligibleAcademicYears !== undefined) {
        await tx.internshipAcademicYear.deleteMany({ where: { internshipId } })
        if (input.eligibleAcademicYears.length > 0) {
          await tx.internshipAcademicYear.createMany({
            data: input.eligibleAcademicYears.map((yr) => ({ internshipId, yearName: yr.trim() })),
          })
        }
      }
    })

    // Record audit log
    await recordAdminAuditLog({
      admin,
      action: 'UPDATE_LISTING',
      internshipId,
      details: {
        updatedFields: Object.keys(dataToUpdate),
        previousTitle: existing.title,
        newTitle: dataToUpdate.title || existing.title,
      },
    })

    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Verifies or revokes verification of an opportunity.
 * Requires verification evidence and preserves verifier identity.
 */
export async function verifyListingAction(
  internshipId: string,
  verificationStatus: VerificationStatus,
  evidenceUrl?: string | null,
  notes?: string | null
): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await requireAdmin()

    const internship = await prisma.internship.findUnique({
      where: { id: internshipId },
    })

    if (!internship) {
      return { success: false, error: 'Internship listing not found' }
    }

    // Validate evidence URL if provided
    if (evidenceUrl && evidenceUrl.trim().length > 0) {
      if (!isSafeHttpsUrl(evidenceUrl)) {
        return { success: false, error: 'Verification evidence URL must be a valid, secure HTTPS link.' }
      }
    }

    // Enforce evidence requirement when marking INDEPENDENTLY_VERIFIED
    if (verificationStatus === 'INDEPENDENTLY_VERIFIED') {
      const trimmedNotes = notes?.trim() || ''
      const trimmedEvidenceUrl = evidenceUrl?.trim() || ''

      if (!trimmedEvidenceUrl && trimmedNotes.length === 0) {
        return {
          success: false,
          error: 'Verification requires evidence: administrators must record what was checked (official portal URL or verification notes).',
        }
      }

      if (trimmedNotes.length > 0 && trimmedNotes.length < 10) {
        return {
          success: false,
          error: 'Verification notes must substantively describe what was checked (minimum 10 characters).',
        }
      }

      if (!trimmedEvidenceUrl && trimmedNotes.length < 15) {
        return {
          success: false,
          error: 'When no official verification URL is provided, detailed verification notes explaining how the opportunity was authenticated are mandatory (minimum 15 characters).',
        }
      }
    }

    const isVerified = verificationStatus !== 'UNVERIFIED'

    await prisma.internship.update({
      where: { id: internshipId },
      data: {
        verificationStatus,
        lastVerifiedAt: isVerified ? new Date() : null,
        verifiedByAdminId: isVerified ? admin.id : null,
        verificationEvidenceUrl: evidenceUrl?.trim() || null,
        verificationNotes: notes?.trim() || null,
      },
    })

    await recordAdminAuditLog({
      admin,
      action: 'VERIFY_LINK',
      internshipId,
      details: {
        previousStatus: internship.verificationStatus,
        newStatus: verificationStatus,
        evidenceUrl: evidenceUrl || null,
        notes: notes || null,
      },
    })

    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Rejects an opportunity listing with an administrative reason.
 */
export async function rejectListingAction(
  internshipId: string,
  rejectionReason: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await requireAdmin()

    if (!rejectionReason || rejectionReason.trim().length === 0) {
      return { success: false, error: 'A rejection reason is required.' }
    }

    const existing = await prisma.internship.findUnique({
      where: { id: internshipId },
    })

    if (!existing) {
      return { success: false, error: 'Internship listing not found.' }
    }

    await prisma.internship.update({
      where: { id: internshipId },
      data: {
        status: 'rejected',
        verificationStatus: 'UNVERIFIED',
        verificationNotes: rejectionReason.trim(),
      },
    })

    await recordAdminAuditLog({
      admin,
      action: 'REJECT_LISTING',
      internshipId,
      details: {
        reason: rejectionReason.trim(),
        previousStatus: existing.status,
      },
    })

    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Archives an opportunity listing with an administrative reason.
 */
export async function archiveListingAction(
  internshipId: string,
  archiveReason?: string | null
): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await requireAdmin()

    const reason = archiveReason?.trim() || 'Archived by administrator'

    const existing = await prisma.internship.findUnique({
      where: { id: internshipId },
    })

    if (!existing) {
      return { success: false, error: 'Internship listing not found' }
    }

    await prisma.internship.update({
      where: { id: internshipId },
      data: { status: 'archived' },
    })

    await recordAdminAuditLog({
      admin,
      action: 'ARCHIVE_LISTING',
      internshipId,
      details: {
        reason,
        previousStatus: existing.status,
      },
    })

    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Toggles publication status of an opportunity between 'active' and 'draft'.
 */
export async function togglePublishListingAction(
  internshipId: string,
  publish: boolean
): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await requireAdmin()

    const existing = await prisma.internship.findUnique({
      where: { id: internshipId },
    })

    if (!existing) {
      return { success: false, error: 'Internship listing not found' }
    }

    const newStatus = publish ? 'active' : 'draft'

    await prisma.internship.update({
      where: { id: internshipId },
      data: { status: newStatus },
    })

    await recordAdminAuditLog({
      admin,
      action: publish ? 'PUBLISH_LISTING' : 'UNPUBLISH_LISTING',
      internshipId,
      details: {
        previousStatus: existing.status,
        newStatus,
      },
    })

    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Retrieves system-wide administrative audit logs.
 */
export async function getAdminAuditLogsAction(
  page: number = 1,
  pageSize: number = 20,
  internshipId?: string
): Promise<{
  success: boolean
  logs?: any[]
  pagination?: {
    total: number
    page: number
    pageSize: number
    totalPages: number
  }
  error?: string
}> {
  try {
    await requireAdmin()

    const safePage = Math.max(1, page)
    const safePageSize = Math.min(100, Math.max(1, pageSize))

    const where: any = {}
    if (internshipId) {
      where.internshipId = internshipId
    }

    const [total, records] = await Promise.all([
      prisma.adminAuditLog.count({ where }),
      prisma.adminAuditLog.findMany({
        where,
        include: {
          admin: {
            select: { id: true, email: true, role: true },
          },
          internship: {
            select: { id: true, title: true, organization: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safePageSize,
        take: safePageSize,
      }),
    ])

    return {
      success: true,
      logs: records,
      pagination: {
        total,
        page: safePage,
        pageSize: safePageSize,
        totalPages: Math.max(1, Math.ceil(total / safePageSize)),
      },
    }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Retrieves complete opportunity details including verifier admin and audit history.
 */
export async function getOpportunityDetailsAction(internshipId: string): Promise<{
  success: boolean
  opportunity?: any
  error?: string
}> {
  try {
    await requireAdmin()

    const opportunity = await prisma.internship.findUnique({
      where: { id: internshipId },
      include: {
        mandatoryEducations: true,
        preferredEducations: true,
        requiredSkills: true,
        eligibleAcademicYears: true,
        verifiedByAdmin: {
          select: { id: true, email: true, role: true },
        },
        auditLogs: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
      },
    })

    if (!opportunity) {
      return { success: false, error: 'Opportunity not found' }
    }

    return { success: true, opportunity }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}
