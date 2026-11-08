import { prisma } from '@/lib/db'
import type {
  Internship,
  WorkMode,
  EngagementType,
  WorkSchedule,
  OrganizationType,
  VerificationStatus,
  SourceType,
  AcademicYearRequirement,
  Compensation,
  ListingProvenance,
} from '@/features/internships/types/internship'
import {
  RecommendationService,
  type RecommendationServiceOptions,
} from '@/features/recommendations/services/recommendation-service'
import type {
  RecommendationProfile,
  ScoredInternship,
  StudentRecommendationProfile,
} from '@/features/recommendations/types'

import { isSafeHttpsUrl } from '../utils/url'
export { isSafeHttpsUrl }

/**
 * Maps a Prisma Internship database record (with relation joins) to the
 * canonical domain Internship model.
 */
export function mapPrismaToDomainInternship(dbItem: any): Internship {
  const workMode = (dbItem.workMode?.toLowerCase() || 'onsite') as WorkMode
  const engagementType = (dbItem.engagementType?.toLowerCase() || 'internship') as EngagementType
  const workSchedule = (dbItem.workSchedule?.toLowerCase() || 'full_time') as WorkSchedule
  const organizationType = (dbItem.organizationType?.toLowerCase() || 'corporate') as OrganizationType
  const verificationStatus = (dbItem.verificationStatus?.toLowerCase() || 'unverified') as VerificationStatus
  const sourceType = (dbItem.sourceType?.toLowerCase() || 'official_organization') as SourceType

  const compensation: Compensation = {
    amount: dbItem.stipendAmount ?? 0,
    currency: 'INR',
    period: (dbItem.stipendPeriod || 'month') as 'month',
    isPaid: Boolean(dbItem.isPaid ?? (dbItem.stipendAmount && dbItem.stipendAmount > 0)),
  }

  const provenance: ListingProvenance = {
    sourceOrganization: dbItem.sourceOrganization,
    sourceType,
    sourceUrl: dbItem.sourceUrl || undefined,
    officialApplicationUrl: isSafeHttpsUrl(dbItem.applicationUrl) ? dbItem.applicationUrl : undefined,
    lastVerifiedAt: dbItem.lastVerifiedAt ? new Date(dbItem.lastVerifiedAt).toISOString() : undefined,
    verificationStatus,
  }

  const mandatoryEducation = (dbItem.mandatoryEducations || []).map((m: any) => m.degreeName)
  const preferredEducation = (dbItem.preferredEducations || []).map((p: any) => p.degreeName)
  const requiredSkills = (dbItem.requiredSkills || []).map((s: any) => s.skillName)
  const eligibleAcademicYears = (dbItem.eligibleAcademicYears || [])
    .map((y: any) => (y.yearName || y.academicYear || '') as AcademicYearRequirement)
    .filter(Boolean)

  return {
    id: dbItem.id,
    title: dbItem.title,
    organization: dbItem.organization,
    organizationType,
    description: dbItem.description,
    sector: dbItem.sector,
    workMode,
    location: dbItem.location || undefined,
    engagementType,
    workSchedule,
    duration: dbItem.duration,
    compensation,
    mandatoryEducation,
    preferredEducation,
    requiredSkills,
    eligibleAcademicYears,
    applicationDeadline: dbItem.applicationDeadline || undefined,
    postedAt: dbItem.postedAt ? new Date(dbItem.postedAt).toISOString() : undefined,
    updatedAt: dbItem.updatedAt ? new Date(dbItem.updatedAt).toISOString() : undefined,
    status: dbItem.status || 'active',
    provenance,
    // Deprecated aliases for backwards compatibility
    type: workMode,
    requiredEducation: mandatoryEducation,
    stipend: compensation.isPaid
      ? `₹${compensation.amount?.toLocaleString('en-IN')}/${compensation.period}`
      : 'Unpaid',
  }
}

export interface InternshipQueryFilter {
  search?: string
  skills?: string[]
  workMode?: string | string[]
  location?: string
  organizationType?: string | string[]
  isPaid?: boolean
  minStipend?: number
  maxStipend?: number
  status?: string
}

/**
 * Fetches opportunities directly from the database with real filtering.
 */
export async function getDatabaseInternships(
  filter: InternshipQueryFilter = {}
): Promise<Internship[]> {
  const where: any = {
    status: filter.status || 'active',
  }

  if (filter.search) {
    const kw = filter.search.trim()
    where.OR = [
      { title: { contains: kw } },
      { organization: { contains: kw } },
      { description: { contains: kw } },
      { sector: { contains: kw } },
      { location: { contains: kw } },
    ]
  }

  if (filter.workMode) {
    const rawModes = Array.isArray(filter.workMode) ? filter.workMode : [filter.workMode]
    const validModes = rawModes.filter(Boolean).map((m) => m.toUpperCase())
    if (validModes.length > 0) {
      where.workMode = { in: validModes }
    }
  }

  if (filter.location) {
    where.location = { contains: filter.location.trim() }
  }

  if (filter.organizationType) {
    const rawOrgs = Array.isArray(filter.organizationType)
      ? filter.organizationType
      : [filter.organizationType]
    const validOrgs = rawOrgs.filter(Boolean).map((o) => o.toUpperCase())
    if (validOrgs.length > 0) {
      where.organizationType = { in: validOrgs }
    }
  }

  if (filter.isPaid !== undefined) {
    where.isPaid = filter.isPaid
  }

  if (filter.minStipend !== undefined || filter.maxStipend !== undefined) {
    where.stipendAmount = {}
    if (filter.minStipend !== undefined) where.stipendAmount.gte = filter.minStipend
    if (filter.maxStipend !== undefined) where.stipendAmount.lte = filter.maxStipend
  }

  if (filter.skills && filter.skills.length > 0) {
    where.requiredSkills = {
      some: {
        skillName: { in: filter.skills },
      },
    }
  }

  const records = await prisma.internship.findMany({
    where,
    include: {
      mandatoryEducations: true,
      preferredEducations: true,
      requiredSkills: true,
      eligibleAcademicYears: true,
    },
    orderBy: { postedAt: 'desc' },
  })

  return records.map(mapPrismaToDomainInternship)
}

/**
 * Fetches a single internship by its unique database ID.
 */
export async function getDatabaseInternshipById(id: string): Promise<Internship | null> {
  if (!id || typeof id !== 'string') return null

  const record = await prisma.internship.findUnique({
    where: { id },
    include: {
      mandatoryEducations: true,
      preferredEducations: true,
      requiredSkills: true,
      eligibleAcademicYears: true,
    },
  })

  if (!record) return null
  return mapPrismaToDomainInternship(record)
}

/**
 * Runs the deterministic recommendation scoring engine against real database opportunities.
 */
export async function getDatabaseScoredRecommendations(
  profile: StudentRecommendationProfile | RecommendationProfile,
  options?: RecommendationServiceOptions
): Promise<ScoredInternship[]> {
  const dbOpportunities = await getDatabaseInternships()
  return RecommendationService.getAllRankedRecommendations(profile, dbOpportunities, options)
}
