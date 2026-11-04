import type {
  Compensation,
  Internship,
  ListingProvenance,
  OrganizationType,
  WorkMode,
} from "@/features/internships/types/internship"

/**
 * Parses legacy stipend strings like "₹15,000/month" or "Unpaid" into structured Compensation.
 * Rejects ambiguous descriptions (ranges, ceilings like "up to", or qualitative descriptions like "competitive")
 * without fabricating exact numbers or periods.
 */
export function parseLegacyStipend(stipendStr?: string): Compensation | undefined {
  if (!stipendStr || typeof stipendStr !== "string") {
    return undefined
  }

  const trimmed = stipendStr.trim()
  const lower = trimmed.toLowerCase()

  // 1. Explicitly unpaid opportunities
  if (
    lower === "unpaid" ||
    lower === "nil" ||
    lower.includes("unpaid") ||
    lower.includes("no stipend") ||
    lower.includes("voluntary")
  ) {
    return {
      amount: 0,
      currency: "INR",
      period: "month",
      isPaid: false,
    }
  }

  // 2. Reject ambiguous descriptions to avoid fabricating exact amounts:
  // - Ranges: e.g. "₹10,000 – ₹15,000/month", "10k to 15k"
  if (
    /(\d[\d,]*)\s*(?:-|–|to)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)/i.test(lower) ||
    lower.includes("–")
  ) {
    return undefined
  }
  // - Ceilings or minimums: e.g. "Up to ₹20,000", "Starting from ₹10,000"
  if (
    lower.includes("up to") ||
    lower.includes("upto") ||
    lower.includes("starting from") ||
    lower.includes("minimum") ||
    lower.includes("max")
  ) {
    return undefined
  }
  // - Qualitative descriptions: e.g. "Competitive stipend", "Negotiable"
  if (
    lower.includes("competitive") ||
    lower.includes("negotiable") ||
    lower.includes("performance") ||
    lower.includes("disclosed") ||
    lower.includes("industry standard") ||
    lower.includes("best in industry")
  ) {
    return undefined
  }

  // 3. Exact single numeric amount extraction
  const singleAmountMatch = /(?:₹|rs\.?|inr)?\s*(\d{1,3}(?:,\d{3})+|\d+)\s*(?:\/|\s*per\s*)?(month|pm|day|hour|total|lump\s*sum)?/i.exec(
    lower,
  )

  if (!singleAmountMatch) {
    return undefined
  }

  const rawDigits = singleAmountMatch[1].replace(/,/g, "")
  const parsedAmount = Number.parseInt(rawDigits, 10)
  if (isNaN(parsedAmount) || parsedAmount < 0) {
    return undefined
  }

  // Determine payment period confidently
  let period: Compensation["period"] = "month"
  const rawPeriod = singleAmountMatch[2]?.toLowerCase()

  if (rawPeriod === "day" || lower.includes("/day") || lower.includes("per day")) {
    period = "day"
  } else if (rawPeriod === "hour" || lower.includes("/hour") || lower.includes("per hour")) {
    period = "hour"
  } else if (rawPeriod === "total" || lower.includes("total") || lower.includes("lump sum")) {
    period = "total"
  } else if (
    rawPeriod === "month" ||
    rawPeriod === "pm" ||
    lower.includes("/month") ||
    lower.includes("per month") ||
    lower.includes("/m")
  ) {
    period = "month"
  } else {
    // If no payment period is stated (e.g. "₹15,000" without /month or /day), period is ambiguous
    return undefined
  }

  return {
    amount: parsedAmount,
    currency: "INR",
    period,
    isPaid: parsedAmount > 0,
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
