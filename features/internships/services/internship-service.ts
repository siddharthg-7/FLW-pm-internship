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
  state?: string
  organizationType?: string | string[]
  engagementType?: string | string[]
  workSchedule?: string | string[]
  verificationStatus?: string | string[]
  education?: string | string[]
  academicYears?: string | string[]
  isPaid?: boolean
  minStipend?: number
  maxStipend?: number
  status?: string
  activeOnly?: boolean
  sortBy?: 'relevance' | 'deadline' | 'stipend' | 'duration' | 'location' | 'recent' | string
  sortOrder?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}

export interface PaginatedInternshipsResult {
  internships: Internship[]
  pagination: {
    total: number
    page: number
    pageSize: number
    totalPages: number
    hasNextPage: boolean
    hasPreviousPage: boolean
  }
}

const VALID_WORK_MODES = new Set(['REMOTE', 'ONSITE', 'HYBRID'])
const VALID_ORG_TYPES = new Set(['GOVERNMENT', 'CORPORATE', 'STARTUP', 'NGO', 'OTHER'])
const VALID_ENGAGEMENT_TYPES = new Set(['INTERNSHIP', 'JOB', 'CONTRACT'])
const VALID_SCHEDULES = new Set(['FULL_TIME', 'PART_TIME'])
const VALID_VERIF_STATUSES = new Set([
  'UNVERIFIED',
  'SOURCE_CHECKED',
  'APPLICATION_LINK_CHECKED',
  'INDEPENDENTLY_VERIFIED',
])

/**
 * Builds a Prisma WHERE clause matching supported database fields.
 */
export function buildInternshipWhereClause(filter: InternshipQueryFilter = {}): any {
  const where: any = {
    status: filter.status || 'active',
  }
  const andConditions: any[] = []

  // 1. Keyword search (title, organization, description, sector, location, skills)
  if (filter.search && filter.search.trim().length > 0) {
    const kw = filter.search.trim()
    andConditions.push({
      OR: [
        { title: { contains: kw } },
        { organization: { contains: kw } },
        { description: { contains: kw } },
        { sector: { contains: kw } },
        { location: { contains: kw } },
        { requiredSkills: { some: { skillName: { contains: kw } } } },
      ],
    })
  }

  // 2. Work Mode
  if (filter.workMode) {
    const rawModes = Array.isArray(filter.workMode) ? filter.workMode : [filter.workMode]
    const validModes = rawModes
      .filter(Boolean)
      .map((m) => m.toUpperCase())
      .filter((m) => VALID_WORK_MODES.has(m))
    if (validModes.length > 0) {
      where.workMode = { in: validModes }
    }
  }

  // 3. Location & State
  if (filter.location && filter.location.trim().length > 0) {
    where.location = { contains: filter.location.trim() }
  } else if (filter.state && filter.state.trim().length > 0) {
    where.location = { contains: filter.state.trim() }
  }

  // 4. Organization Type
  if (filter.organizationType) {
    const rawOrgs = Array.isArray(filter.organizationType)
      ? filter.organizationType
      : [filter.organizationType]
    const validOrgs = rawOrgs
      .filter(Boolean)
      .map((o) => o.toUpperCase())
      .filter((o) => VALID_ORG_TYPES.has(o))
    if (validOrgs.length > 0) {
      where.organizationType = { in: validOrgs }
    }
  }

  // 5. Engagement Type
  if (filter.engagementType) {
    const rawTypes = Array.isArray(filter.engagementType)
      ? filter.engagementType
      : [filter.engagementType]
    const validTypes = rawTypes
      .filter(Boolean)
      .map((t) => t.toUpperCase())
      .filter((t) => VALID_ENGAGEMENT_TYPES.has(t))
    if (validTypes.length > 0) {
      where.engagementType = { in: validTypes }
    }
  }

  // 6. Work Schedule
  if (filter.workSchedule) {
    const rawSchedules = Array.isArray(filter.workSchedule)
      ? filter.workSchedule
      : [filter.workSchedule]
    const validSchedules = rawSchedules
      .filter(Boolean)
      .map((s) => s.toUpperCase())
      .filter((s) => VALID_SCHEDULES.has(s))
    if (validSchedules.length > 0) {
      where.workSchedule = { in: validSchedules }
    }
  }

  // 7. Verification Status
  if (filter.verificationStatus) {
    const rawStatuses = Array.isArray(filter.verificationStatus)
      ? filter.verificationStatus
      : [filter.verificationStatus]
    const validStatuses = rawStatuses
      .filter(Boolean)
      .map((s) => s.toUpperCase())
      .filter((s) => VALID_VERIF_STATUSES.has(s))
    if (validStatuses.length > 0) {
      where.verificationStatus = { in: validStatuses }
    }
  }

  // 8. Compensation
  if (filter.isPaid !== undefined) {
    where.isPaid = filter.isPaid
  }

  if (filter.minStipend !== undefined || filter.maxStipend !== undefined) {
    where.stipendAmount = {}
    if (filter.minStipend !== undefined) where.stipendAmount.gte = filter.minStipend
    if (filter.maxStipend !== undefined) where.stipendAmount.lte = filter.maxStipend
  }

  // 9. Required Skills
  if (filter.skills && filter.skills.length > 0) {
    where.requiredSkills = {
      some: {
        skillName: { in: filter.skills },
      },
    }
  }

  // 10. Education Eligibility
  if (filter.education && filter.education.length > 0) {
    const edus = Array.isArray(filter.education) ? filter.education : [filter.education]
    where.mandatoryEducations = {
      some: {
        degreeName: { in: edus },
      },
    }
  }

  // 11. Academic Year Eligibility
  if (filter.academicYears && filter.academicYears.length > 0) {
    const years = Array.isArray(filter.academicYears) ? filter.academicYears : [filter.academicYears]
    where.eligibleAcademicYears = {
      some: {
        yearName: { in: years },
      },
    }
  }

  // 12. Active / Upcoming Deadline (isolated in AND so it never merges with search OR)
  if (filter.activeOnly) {
    const todayStr = new Date().toISOString().split('T')[0]
    andConditions.push({
      OR: [
        { applicationDeadline: null },
        { applicationDeadline: { gte: todayStr } },
      ],
    })
  }

  if (andConditions.length > 0) {
    where.AND = andConditions
  }

  return where
}

/**
 * Builds a Prisma ORDER BY clause.
 */
export function buildInternshipOrderBy(sortBy?: string, sortOrder?: 'asc' | 'desc'): any {
  const dir = sortOrder === 'asc' ? 'asc' : 'desc'
  switch (sortBy) {
    case 'stipend':
      return { stipendAmount: dir }
    case 'deadline':
      return { applicationDeadline: sortOrder === 'desc' ? 'desc' : 'asc' }
    case 'location':
      return { location: sortOrder === 'desc' ? 'desc' : 'asc' }
    case 'duration':
      return { duration: sortOrder === 'desc' ? 'desc' : 'asc' }
    case 'recent':
    case 'relevance':
    default:
      return { postedAt: 'desc' }
  }
}

/**
 * Fetches opportunities directly from the database with real filtering and optional limit.
 */
export async function getDatabaseInternships(
  filter: InternshipQueryFilter = {}
): Promise<Internship[]> {
  const where = buildInternshipWhereClause(filter)
  const orderBy = buildInternshipOrderBy(filter.sortBy, filter.sortOrder)

  const queryOptions: any = {
    where,
    include: {
      mandatoryEducations: true,
      preferredEducations: true,
      requiredSkills: true,
      eligibleAcademicYears: true,
    },
    orderBy,
  }

  if (filter.pageSize) {
    const page = Math.max(1, filter.page || 1)
    queryOptions.skip = (page - 1) * filter.pageSize
    queryOptions.take = filter.pageSize
  }

  const records = await prisma.internship.findMany(queryOptions)
  return records.map(mapPrismaToDomainInternship)
}

/**
 * Executes a paginated query returning items and pagination metadata.
 */
export async function searchDatabaseInternships(
  filter: InternshipQueryFilter = {}
): Promise<PaginatedInternshipsResult> {
  const page = Math.max(1, filter.page || 1)
  const pageSize = Math.min(100, Math.max(1, filter.pageSize || 10))

  const where = buildInternshipWhereClause(filter)
  const orderBy = buildInternshipOrderBy(filter.sortBy, filter.sortOrder)

  const [total, records] = await Promise.all([
    prisma.internship.count({ where }),
    prisma.internship.findMany({
      where,
      include: {
        mandatoryEducations: true,
        preferredEducations: true,
        requiredSkills: true,
        eligibleAcademicYears: true,
      },
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ])

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return {
    internships: records.map(mapPrismaToDomainInternship),
    pagination: {
      total,
      page,
      pageSize,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  }
}

/**
 * Fetches a single internship by its unique database ID.
 * Blocks unpublished records (draft, archived, rejected) unless includeUnpublished is true.
 */
export async function getDatabaseInternshipById(
  id: string,
  options?: { includeUnpublished?: boolean }
): Promise<Internship | null> {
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
  if (!options?.includeUnpublished && record.status !== 'active') {
    return null
  }
  return mapPrismaToDomainInternship(record)
}

/**
 * Runs the deterministic recommendation scoring engine against active database opportunities.
 */
export async function getDatabaseScoredRecommendations(
  profile: StudentRecommendationProfile | RecommendationProfile,
  options?: RecommendationServiceOptions
): Promise<ScoredInternship[]> {
  const dbOpportunities = await getDatabaseInternships({ status: 'active' })
  return RecommendationService.getAllRankedRecommendations(profile, dbOpportunities, options)
}
