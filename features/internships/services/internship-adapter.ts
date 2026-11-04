import type {
  Compensation,
  Internship,
  ListingProvenance,
  OrganizationType,
  WorkMode,
} from "@/features/internships/types/internship"

/**
 * Parses legacy stipend strings like "₹15,000/month" or "Unpaid" into structured Compensation.
 */
export function parseLegacyStipend(stipendStr?: string): Compensation | undefined {
  if (!stipendStr || typeof stipendStr !== "string") {
    return undefined
  }

  const trimmed = stipendStr.trim()
  if (trimmed.toLowerCase().includes("unpaid")) {
    return {
      amount: 0,
      currency: "INR",
      period: "month",
      isPaid: false,
    }
  }

  const numericOnly = trimmed.replace(/[^\d]/g, "")
  const parsedAmount = numericOnly.length > 0 ? Number.parseInt(numericOnly, 10) : undefined

  let period: Compensation["period"] = "month"
  if (trimmed.toLowerCase().includes("/day") || trimmed.toLowerCase().includes("per day")) {
    period = "day"
  } else if (trimmed.toLowerCase().includes("/hour") || trimmed.toLowerCase().includes("per hour")) {
    period = "hour"
  } else if (trimmed.toLowerCase().includes("total") || trimmed.toLowerCase().includes("lump sum")) {
    period = "total"
  }

  return {
    amount: parsedAmount,
    currency: "INR",
    period,
    isPaid: (parsedAmount ?? 0) > 0,
  }
}

/**
 * Infers an organization type from organization name heuristics if not explicitly given.
 */
export function inferOrganizationType(orgName: string): OrganizationType {
  const lower = orgName.toLowerCase()
  if (lower.includes("government") || lower.includes("ministry") || lower.includes("dept") || lower.includes("authority")) {
    return "government"
  }
  if (lower.includes("ngo") || lower.includes("foundation") || lower.includes("trust") || lower.includes("society")) {
    return "ngo"
  }
  if (lower.includes("startup") || lower.includes("labs") || lower.includes("hub")) {
    return "startup"
  }
  return "corporate"
}

/**
 * Adapts legacy internship objects into canonical Internship entities.
 * Resolves conflated workMode, structured compensation, and provenance.
 */
export function adaptLegacyInternship(
  legacy: Partial<Internship> & Record<string, any>,
): Internship {
  const workMode: WorkMode = legacy.workMode ?? legacy.type ?? "onsite"
  const mandatoryEducation = legacy.mandatoryEducation ?? legacy.requiredEducation ?? []
  const compensation = legacy.compensation ?? parseLegacyStipend(legacy.stipend)
  const organizationType = legacy.organizationType ?? inferOrganizationType(legacy.organization || "")

  const provenance: ListingProvenance = legacy.provenance ?? {
    sourceOrganization: legacy.organization || "PM Internship Portal",
    sourceType: organizationType === "government" ? "government_portal" : "official_organization",
    sourceUrl: legacy.sourceUrl || undefined,
    officialApplicationUrl: legacy.officialApplicationUrl || legacy.applyUrl || undefined,
    lastVerifiedAt: legacy.lastVerifiedAt || undefined,
    verificationStatus: legacy.verificationStatus ?? "source_checked",
  }

  return {
    id: String(legacy.id),
    title: legacy.title || "Untitled Internship",
    organization: legacy.organization || "Unspecified Organization",
    organizationType,
    description: legacy.description || "",
    sector: legacy.sector || "General",

    workMode,
    location: legacy.location,
    engagementType: legacy.engagementType ?? "internship",
    workSchedule: legacy.workSchedule ?? "full_time",
    duration: legacy.duration || "Unspecified duration",
    compensation,

    mandatoryEducation,
    preferredEducation: legacy.preferredEducation,
    requiredSkills: legacy.requiredSkills,
    eligibleAcademicYears: legacy.eligibleAcademicYears,

    applicationDeadline: legacy.applicationDeadline,
    postedAt: legacy.postedAt,
    updatedAt: legacy.updatedAt,
    status: legacy.status ?? "active",
    provenance,

    // Deprecated legacy aliases
    type: workMode,
    requiredEducation: mandatoryEducation,
    stipend:
      legacy.stipend ??
      (compensation
        ? compensation.isPaid
          ? `₹${compensation.amount?.toLocaleString("en-IN")}/${compensation.period}`
          : "Unpaid"
        : undefined),
  }
}

export class DuplicateInternshipIdError extends Error {
  constructor(message: string, public readonly duplicateId: string) {
    super(message)
    this.name = "DuplicateInternshipIdError"
  }
}

export interface DuplicateValidationResult {
  validated: Internship[]
  errors: string[]
  warnings: string[]
}

/**
 * Validates a collection of internships for duplicate IDs.
 * Rather than silently discarding conflicting records, it detects collisions,
 * reports explicit data errors if conflicting content exists, and deduplicates identical records with a warning.
 */
export function validateAndDeduplicateInternships(
  internships: Internship[],
): DuplicateValidationResult {
  const seenMap = new Map<string, Internship>()
  const validated: Internship[] = []
  const errors: string[] = []
  const warnings: string[] = []

  for (const item of internships) {
    if (!item.id || typeof item.id !== "string") {
      errors.push(`Internship missing valid ID: "${item.title || "Unknown"}"`)
      continue
    }

    const existing = seenMap.get(item.id)
    if (!existing) {
      seenMap.set(item.id, item)
      validated.push(item)
      continue
    }

    // Duplicate ID detected: check if data is identical or conflicting
    const isConflict =
      existing.title !== item.title ||
      existing.organization !== item.organization ||
      existing.applicationDeadline !== item.applicationDeadline ||
      existing.workMode !== item.workMode

    if (isConflict) {
      const errorMsg = `Duplicate internship ID "${item.id}" detected with conflicting data: "${existing.title}" (${existing.organization}) vs "${item.title}" (${item.organization})`
      errors.push(errorMsg)
    } else {
      warnings.push(`Duplicate identical internship record discarded for ID "${item.id}"`)
    }
  }

  return { validated, errors, warnings }
}
