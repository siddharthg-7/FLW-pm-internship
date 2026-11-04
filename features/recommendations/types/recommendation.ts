import type { Internship } from "@/features/internships/types/internship"

export type EligibilityStatus = "ELIGIBLE" | "INELIGIBLE" | "UNKNOWN"

export interface EligibilityResult {
  status: EligibilityStatus
  reasons: string[]
  missingCriteria: string[]
}

/**
 * Canonical student recommendation profile.
 * Optional fields explicitly distinguish between missing data (undefined)
 * and explicitly empty data ([] or "").
 */
export interface StudentRecommendationProfile {
  education?: string
  skills?: string[]
  interests?: string[]
  location?: string
  academicScore?: number
  currentYear?: string
}

/**
 * Legacy single-string form input profile.
 * Retained for backwards compatibility with the existing UI form.
 */
export interface RecommendationProfile {
  education: string
  skills: string
  interest: string
  location: string
}

export type UserProfile = RecommendationProfile

export interface ScoringWeights {
  skills: number
  education: number
  location: number
  interest: number
}

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  skills: 40,
  education: 30,
  location: 15,
  interest: 15,
}

export type ComponentStatus = "MATCH" | "PARTIAL" | "MISMATCH" | "UNAVAILABLE"

export interface ComponentScore {
  rawRatio: number | null
  effectiveWeight: number
  pointsEarned: number
  status: ComponentStatus
  reason?: string
}

export interface ScoringCoverage {
  availableComponents: number
  totalComponents: number
  coverageRatio: number
  summary: string
}

export interface RecommendationScoreBreakdown {
  totalScore: number
  coverage: ScoringCoverage
  skills: ComponentScore
  education: ComponentScore
  location: ComponentScore
  interest: ComponentScore
  availableWeightSum: number
}

export interface RecommendationExplanation {
  matchingSkills: string[]
  missingSkills: string[]
  educationRelevance: string
  locationCompatibility: string
  interestAlignment: string
  unavailableComponents: string[]
}

export interface ScoredInternship extends Internship {
  score: number
  eligibility: EligibilityResult
  scoreBreakdown: RecommendationScoreBreakdown
  explanation: RecommendationExplanation
  matchReasons: string[]
}

export interface RecommendationResult {
  eligible: ScoredInternship[]
  requiresVerification: ScoredInternship[]
  ineligible: ScoredInternship[]
}
