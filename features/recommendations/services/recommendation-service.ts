import type { Internship } from "@/features/internships/types/internship"
import { validateAndDeduplicateInternships } from "@/features/internships/services/internship-adapter"
import type {
  RecommendationProfile,
  RecommendationResult,
  ScoredInternship,
  ScoringWeights,
  StudentRecommendationProfile,
} from "@/features/recommendations/types"
import { evaluateEligibility, parseDeadlineInIST } from "./eligibility-engine"
import { calculateRelevanceScore } from "./scoring-engine"

export interface RecommendationServiceOptions {
  weights?: ScoringWeights
  referenceDate?: Date | string
  limit?: number
}

/**
 * Normalizes legacy single-string RecommendationProfile to canonical StudentRecommendationProfile.
 */
export function normalizeProfileInput(
  input: StudentRecommendationProfile | RecommendationProfile,
): StudentRecommendationProfile {
  if (Array.isArray((input as StudentRecommendationProfile).skills)) {
    return input as StudentRecommendationProfile
  }

  const legacy = input as RecommendationProfile
  const skillsArray = legacy.skills
    ? legacy.skills
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
    : []

  const interestsArray = legacy.interest && legacy.interest.trim().length > 0
    ? [legacy.interest.trim()]
    : []

  return {
    education: legacy.education?.trim() || undefined,
    skills: skillsArray,
    interests: interestsArray,
    location: legacy.location?.trim() || undefined,
  }
}

/**
 * Compares two deadline strings.
 * Valid deadlines are sorted earliest first.
 * Missing or invalid deadlines are sorted after valid deadlines.
 */
export function compareDeadlines(
  aDeadlineStr: string | undefined,
  bDeadlineStr: string | undefined,
): number {
  const aParsed = aDeadlineStr ? parseDeadlineInIST(aDeadlineStr) : null
  const bParsed = bDeadlineStr ? parseDeadlineInIST(bDeadlineStr) : null

  const aHasValid = aParsed && aParsed.isValid && aParsed.date !== null
  const bHasValid = bParsed && bParsed.isValid && bParsed.date !== null

  if (aHasValid && bHasValid) {
    const diff = aParsed!.date!.getTime() - bParsed!.date!.getTime()
    if (diff !== 0) return diff
  } else if (aHasValid && !bHasValid) {
    return -1 // A has valid deadline, comes first
  } else if (!aHasValid && bHasValid) {
    return 1 // B has valid deadline, comes first
  }
  return 0
}

/**
 * Deterministic comparator for ScoredInternship items within the same eligibility partition:
 * 1. Score descending
 * 2. Earliest valid deadline first (missing/invalid deadlines after)
 * 3. Stable tie-breaker: a.id.localeCompare(b.id)
 */
export function deterministicRankComparator(
  a: ScoredInternship,
  b: ScoredInternship,
): number {
  // 1. Score descending
  if (Math.abs(b.score - a.score) > 0.0001) {
    return b.score - a.score
  }

  // 2. Earliest valid deadline first
  const deadlineDiff = compareDeadlines(
    a.applicationDeadline,
    b.applicationDeadline,
  )
  if (deadlineDiff !== 0) {
    return deadlineDiff
  }

  // 3. Stable identifier tie-breaker
  return a.id.localeCompare(b.id)
}

/**
 * Builds user-facing badge summary strings for backwards compatibility with existing UI.
 */
export function buildMatchReasons(
  scored: Pick<ScoredInternship, "scoreBreakdown" | "eligibility">,
): string[] {
  const badges: string[] = []
  const { scoreBreakdown, eligibility } = scored

  if (eligibility.status === "UNKNOWN") {
    badges.push("Verification Needed")
  }

  if (scoreBreakdown.skills.status === "MATCH") {
    badges.push("Skills Match")
  } else if (scoreBreakdown.skills.status === "PARTIAL") {
    badges.push("Partial Skills Match")
  }

  if (scoreBreakdown.education.status === "MATCH") {
    badges.push("Education Match")
  } else if (scoreBreakdown.education.status === "PARTIAL") {
    badges.push("General Education Fit")
  }

  if (scoreBreakdown.location.status === "MATCH") {
    if (scoreBreakdown.location.reason?.toLowerCase().includes("remote")) {
      badges.push("Remote Flexibility")
    } else {
      badges.push("Location Match")
    }
  } else if (scoreBreakdown.location.status === "PARTIAL") {
    badges.push("Hybrid Option")
  }

  if (scoreBreakdown.interest.status === "MATCH") {
    badges.push("Sector Interest")
  }

  return badges
}

export class RecommendationService {
  /**
   * Main recommendation pipeline.
   * Evaluates eligibility, computes normalized relevance score, generates explanations,
   * partitions results into eligible, requiresVerification, and ineligible,
   * and applies deterministic sorting.
   */
  static getRecommendations(
    profileInput: StudentRecommendationProfile | RecommendationProfile,
    internships: Internship[],
    options: RecommendationServiceOptions = {},
  ): RecommendationResult {
    const profile = normalizeProfileInput(profileInput)
    const { weights, referenceDate, limit } = options

    const eligibleList: ScoredInternship[] = []
    const requiresVerificationList: ScoredInternship[] = []
    const ineligibleList: ScoredInternship[] = []

    // Explicit duplicate validation: detect collisions and log data errors without silent loss
    const { validated: uniqueInternships, errors, warnings } = validateAndDeduplicateInternships(internships)
    if (errors.length > 0) {
      console.error("[RecommendationService] Duplicate ID conflicts detected in dataset:", errors)
    }
    if (warnings.length > 0) {
      console.warn("[RecommendationService] Duplicate identical records discarded:", warnings)
    }

    for (const internship of uniqueInternships) {
      const eligibility = evaluateEligibility(profile, internship, referenceDate)
      const { scoreBreakdown, explanation } = calculateRelevanceScore(
        profile,
        internship,
        weights,
      )

      const scoredInternship: ScoredInternship = {
        ...internship,
        score: scoreBreakdown.totalScore,
        eligibility,
        scoreBreakdown,
        explanation,
        matchReasons: buildMatchReasons({ scoreBreakdown, eligibility }),
      }

      if (eligibility.status === "ELIGIBLE") {
        eligibleList.push(scoredInternship)
      } else if (eligibility.status === "UNKNOWN") {
        requiresVerificationList.push(scoredInternship)
      } else {
        ineligibleList.push(scoredInternship)
      }
    }

    eligibleList.sort(deterministicRankComparator)
    requiresVerificationList.sort(deterministicRankComparator)
    ineligibleList.sort(deterministicRankComparator)

    return {
      eligible: limit ? eligibleList.slice(0, limit) : eligibleList,
      requiresVerification: limit
        ? requiresVerificationList.slice(0, limit)
        : requiresVerificationList,
      ineligible: limit ? ineligibleList.slice(0, limit) : ineligibleList,
    }
  }

  /**
   * Flat ranked recommendations for consumers expecting a single array:
   * Confirmed ELIGIBLE opportunities first, followed by UNKNOWN (requires verification).
   * INELIGIBLE opportunities are strictly excluded.
   */
  static getAllRankedRecommendations(
    profileInput: StudentRecommendationProfile | RecommendationProfile,
    internships: Internship[],
    options: RecommendationServiceOptions = {},
  ): ScoredInternship[] {
    const result = this.getRecommendations(profileInput, internships, options)
    const combined = [...result.eligible, ...result.requiresVerification]
    return options.limit ? combined.slice(0, options.limit) : combined
  }
}
