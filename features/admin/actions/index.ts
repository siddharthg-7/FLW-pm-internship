'use server'

import { prisma } from '@/lib/db'
import { requireAdmin } from '../lib/guard'
import { recordAdminAuditLog } from '../lib/audit'
import type { VerificationStatus, OrganizationType, WorkMode, EngagementType, WorkSchedule } from '@/lib/db'

export interface CreateInternshipInput {
  title: string
  organization: string
  organizationType: OrganizationType
  description: string
  sector: string
  workMode: WorkMode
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
  sourceOrganization: string
  sourceType: string
  sourceUrl?: string | null
  applicationUrl?: string | null
  verificationStatus?: VerificationStatus
  mandatoryEducations?: string[]
  preferredEducations?: string[]
  requiredSkills?: string[]
  eligibleAcademicYears?: string[]
}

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

    await prisma.internship.update({
      where: { id: internshipId },
      data: {
        verificationStatus,
        lastVerifiedAt: new Date(),
        verifiedByAdminId: admin.id,
        verificationEvidenceUrl: evidenceUrl || null,
        verificationNotes: notes || null,
      },
    })

    await recordAdminAuditLog({
      admin,
      action: 'VERIFY_LINK',
      internshipId,
      details: {
        previousStatus: internship.verificationStatus,
        newStatus: verificationStatus,
        evidenceUrl,
        notes,
      },
    })

    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

export async function createListingAction(
  input: CreateInternshipInput
): Promise<{ success: boolean; internshipId?: string; error?: string }> {
  try {
    const admin = await requireAdmin()

    const internship = await prisma.internship.create({
      data: {
        title: input.title,
        organization: input.organization,
        organizationType: input.organizationType || 'CORPORATE',
        description: input.description,
        sector: input.sector,
        workMode: input.workMode || 'ONSITE',
        location: input.location || null,
        engagementType: input.engagementType || 'INTERNSHIP',
        workSchedule: input.workSchedule || 'FULL_TIME',
        duration: input.duration,
        stipendAmount: input.stipendAmount ?? null,
        stipendCurrency: input.stipendCurrency || 'INR',
        stipendPeriod: input.stipendPeriod || 'month',
        isPaid: input.isPaid ?? null,
        stipendRaw: input.stipendRaw || null,
        applicationDeadline: input.applicationDeadline || null,
        sourceOrganization: input.sourceOrganization,
        sourceType: input.sourceType,
        sourceUrl: input.sourceUrl || null,
        applicationUrl: input.applicationUrl || null,
        verificationStatus: input.verificationStatus || 'UNVERIFIED',
        lastVerifiedAt: input.verificationStatus && input.verificationStatus !== 'UNVERIFIED' ? new Date() : null,
        verifiedByAdminId: input.verificationStatus && input.verificationStatus !== 'UNVERIFIED' ? admin.id : null,
        mandatoryEducations: input.mandatoryEducations?.length
          ? { create: input.mandatoryEducations.map((deg) => ({ degreeName: deg })) }
          : undefined,
        preferredEducations: input.preferredEducations?.length
          ? { create: input.preferredEducations.map((deg) => ({ degreeName: deg })) }
          : undefined,
        requiredSkills: input.requiredSkills?.length
          ? { create: input.requiredSkills.map((sk) => ({ skillName: sk })) }
          : undefined,
        eligibleAcademicYears: input.eligibleAcademicYears?.length
          ? { create: input.eligibleAcademicYears.map((yr) => ({ yearName: yr })) }
          : undefined,
      },
    })

    await recordAdminAuditLog({
      admin,
      action: 'CREATE_LISTING',
      internshipId: internship.id,
      details: { title: input.title, organization: input.organization },
    })

    return { success: true, internshipId: internship.id }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

export async function archiveListingAction(internshipId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await requireAdmin()

    await prisma.internship.update({
      where: { id: internshipId },
      data: { status: 'archived' },
    })

    await recordAdminAuditLog({
      admin,
      action: 'ARCHIVE_LISTING',
      internshipId,
      details: { status: 'archived' },
    })

    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}
