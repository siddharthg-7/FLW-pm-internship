import type { Internship, WorkMode } from "@/features/internships/types/internship"
import type {
  ComponentScore,
  EligibilityResult,
  RecommendationExplanation,
  RecommendationScoreBreakdown,
  ScoringWeights,
  StudentRecommendationProfile,
} from "@/features/recommendations/types"
import { DEFAULT_SCORING_WEIGHTS } from "@/features/recommendations/types"
import { isDegreeEquivalent } from "./eligibility-engine"

/**
 * Curated, unambiguous skill aliases.
 * Maps informal abbreviations to canonical skill names.
 */
export const SKILL_ALIASES: Record<string, string> = {
  js: "javascript",
  "react.js": "react",
  reactjs: "react",
  node: "node.js",
  nodejs: "node.js",
  py: "python",
  golang: "go",
  postgres: "postgresql",
  ml: "machine learning",
  ai: "artificial intelligence",
}

/**
 * Normalizes skill string: trims, lowercases, removes extraneous whitespace,
 * and resolves canonical aliases without removing meaningful distinguishing symbols (like + or #).
 */
export function normalizeSkill(skill: string): string {
  const cleaned = skill.trim().toLowerCase().replace(/\s+/g, " ")
  return SKILL_ALIASES[cleaned] ?? cleaned
}

/**
 * Validates custom scoring weights.
 * Throws an error for negative weights or non-positive total weight.
 */
export function validateWeights(weights: ScoringWeights): void {
  const values = [weights.skills, weights.education, weights.location, weights.interest]
  for (const v of values) {
    if (!Number.isFinite(v)) {
      throw new Error("Scoring weights must be finite numbers")
    }
    if (v < 0) {
      throw new Error("Scoring weights cannot be negative")
    }
  }

  const sum = values.reduce((a, b) => a + b, 0)
  if (sum <= 0) {
    throw new Error("Total scoring weights must sum to a positive number")
  }
}

export interface SkillCoverageResult {
  isAvailable: boolean
  ratio: number | null
  matchingSkills: string[]
  missingSkills: string[]
  reason?: string
}

/**
 * Evaluates required-skill coverage with strict canonical token matching.
 * Preserves the distinction between missing data (undefined) and explicitly empty data ([]).
 */
export function evaluateSkillCoverage(
  studentSkills: string[] | undefined,
  requiredSkills: string[] | undefined,
): SkillCoverageResult {
  // Situation B: Internship requiredSkills field is absent/undefined
  if (requiredSkills === undefined || requiredSkills === null) {
    return {
      isAvailable: false,
      ratio: null,
      matchingSkills: [],
      missingSkills: [],
      reason: "Internship does not specify required skills",
    }
  }

  // Student skills field is absent/undefined (profile incomplete)
  if (studentSkills === undefined || studentSkills === null) {
    return {
      isAvailable: false,
      ratio: null,
      matchingSkills: [],
      missingSkills: requiredSkills,
      reason: "Student skills not provided in profile",
    }
  }

  // Situation A: Internship explicitly specifies requiredSkills: [] (no prerequisites)
  if (requiredSkills.length === 0) {
    return {
      isAvailable: true,
      ratio: 1.0,
      matchingSkills: [],
      missingSkills: [],
      reason: "No prerequisite technical skills required (open to all)",
    }
  }

  // Student explicitly has 0 skills (skills: [])
  if (studentSkills.length === 0) {
    return {
      isAvailable: true,
      ratio: 0.0,
      matchingSkills: [],
      missingSkills: [...requiredSkills],
      reason: "Student lists no skills for this role",
    }
  }

  const normalizedStudentSkills = new Set(
    studentSkills.map((s) => normalizeSkill(s)),
  )

  const matching: string[] = []
  const missing: string[] = []

  for (const req of requiredSkills) {
    const normReq = normalizeSkill(req)
    if (normalizedStudentSkills.has(normReq)) {
      matching.push(req)
    } else {
      missing.push(req)
    }
  }

  const ratio = matching.length / requiredSkills.length

  return {
    isAvailable: true,
    ratio,
    matchingSkills: matching,
    missingSkills: missing,
    reason: `${matching.length} of ${requiredSkills.length} required skills matched`,
  }
}

/**
 * Evaluates education relevance (how closely student background aligns).
 * Kept separate from mandatory qualification eligibility.
 */
export function evaluateEducationRelevance(
  studentEducation: string | undefined,
  internship: Internship,
): { isAvailable: boolean; ratio: number | null; reason: string } {
  if (
    studentEducation === undefined ||
    studentEducation === null ||
    studentEducation.trim() === ""
  ) {
    return {
      isAvailable: false,
      ratio: null,
      reason: "Student education not provided",
    }
  }

  const targetDegrees =
    internship.preferredEducation ?? internship.requiredEducation

  if (!targetDegrees || targetDegrees.length === 0) {
    return {
      isAvailable: false,
      ratio: null,
      reason: "Internship does not specify relevant degree fields",
    }
  }

  const matchesDirectlyOrEquiv = targetDegrees.some((deg) =>
    isDegreeEquivalent(studentEducation, deg),
  )

  if (matchesDirectlyOrEquiv) {
    return {
      isAvailable: true,
      ratio: 1.0,
      reason: `Direct field alignment for "${studentEducation}"`,
    }
  }

  const acceptsAnyGraduate = targetDegrees.some(
    (deg) => deg.trim().toLowerCase() === "any graduate",
  )

  if (acceptsAnyGraduate) {
    return {
      isAvailable: true,
      ratio: 0.7,
      reason: "General graduate fit ('Any Graduate')",
    }
  }

  return {
    isAvailable: true,
    ratio: 0.0,
    reason: `Educational background differs from preferred: [${targetDegrees.join(", ")}]`,
  }
}

/**
 * Evaluates location and work mode compatibility.
 * Remote opportunities are location-independent, even if student location is missing.
 */
export function evaluateLocationCompatibility(
  studentLocation: string | undefined,
  internship: Internship,
): { isAvailable: boolean; ratio: number | null; reason: string } {
  const mode: WorkMode = internship.workMode ?? internship.type ?? "onsite"

  // T21: Remote internship is location-independent, matching even if student location is missing.
  if (mode === "remote") {
    return {
      isAvailable: true,
      ratio: 1.0,
      reason: "Remote work mode (location-independent)",
    }
  }

  if (
    studentLocation === undefined ||
    studentLocation === null ||
    studentLocation.trim() === ""
  ) {
    return {
      isAvailable: false,
      ratio: null,
      reason: "Student location not specified for onsite/hybrid opportunity",
    }
  }

  if (
    internship.location === undefined ||
    internship.location === null ||
    internship.location.trim() === ""
  ) {
    return {
      isAvailable: false,
      ratio: null,
      reason: "Internship location not specified",
    }
  }

  const normStudentLoc = studentLocation.trim().toLowerCase()
  const normInternLoc = internship.location.trim().toLowerCase()

  if (
    normStudentLoc === normInternLoc ||
    normInternLoc.includes(normStudentLoc) ||
    normStudentLoc.includes(normInternLoc)
  ) {
    return {
      isAvailable: true,
      ratio: 1.0,
      reason: `Direct location match (${internship.location})`,
    }
  }

  if (mode === "hybrid") {
    return {
      isAvailable: true,
      ratio: 0.4,
      reason: "Hybrid work mode in different location (partial flexibility)",
    }
  }

  return {
    isAvailable: true,
    ratio: 0.0,
    reason: `Onsite role in ${internship.location}; differs from student base ${studentLocation}`,
  }
}

/**
 * Evaluates sector/interest alignment.
 */
export function evaluateInterestAlignment(
  studentInterests: string[] | undefined,
  internshipSector: string | undefined,
): { isAvailable: boolean; ratio: number | null; reason: string } {
  if (
    internshipSector === undefined ||
    internshipSector === null ||
    internshipSector.trim() === ""
  ) {
    return {
      isAvailable: false,
      ratio: null,
      reason: "Internship sector not specified",
    }
  }

  if (
    studentInterests === undefined ||
    studentInterests === null ||
    studentInterests.length === 0
  ) {
    return {
      isAvailable: false,
      ratio: null,
      reason: "Student interests not specified in profile",
    }
  }

  const normSector = internshipSector.trim().toLowerCase()
  const matched = studentInterests.some(
    (interest) => interest.trim().toLowerCase() === normSector,
  )

  if (matched) {
    return {
      isAvailable: true,
      ratio: 1.0,
      reason: `Direct sector alignment with "${internshipSector}"`,
    }
  }

  return {
    isAvailable: true,
    ratio: 0.0,
    reason: `Sector "${internshipSector}" not in student primary interests`,
  }
}

/**
 * Pure, deterministic scoring calculation using dynamic weight normalization.
 */
export function calculateRelevanceScore(
  profile: StudentRecommendationProfile,
  internship: Internship,
  weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS,
): {
  scoreBreakdown: RecommendationScoreBreakdown
  explanation: RecommendationExplanation
} {
  validateWeights(weights)

  const skillEval = evaluateSkillCoverage(profile.skills, internship.requiredSkills)
  const eduEval = evaluateEducationRelevance(profile.education, internship)
  const locEval = evaluateLocationCompatibility(profile.location, internship)
  const intEval = evaluateInterestAlignment(profile.interests, internship.sector)

  // Determine available components and sum of applicable weights
  let availableWeightSum = 0
  let availableComponentsCount = 0
  if (skillEval.isAvailable) {
    availableWeightSum += weights.skills
    availableComponentsCount += 1
  }
  if (eduEval.isAvailable) {
    availableWeightSum += weights.education
    availableComponentsCount += 1
  }
  if (locEval.isAvailable) {
    availableWeightSum += weights.location
    availableComponentsCount += 1
  }
  if (intEval.isAvailable) {
    availableWeightSum += weights.interest
    availableComponentsCount += 1
  }

  const coverageRatio = availableComponentsCount / 4
  const coverageSummary = `${availableComponentsCount} of 4 criteria evaluated (${Math.round(coverageRatio * 100)}% coverage)`

  const unavailableComponents: string[] = []
  if (!skillEval.isAvailable) unavailableComponents.push(`Skills (${skillEval.reason})`)
  if (!eduEval.isAvailable) unavailableComponents.push(`Education (${eduEval.reason})`)
  if (!locEval.isAvailable) unavailableComponents.push(`Location (${locEval.reason})`)
  if (!intEval.isAvailable) unavailableComponents.push(`Interest (${intEval.reason})`)

  // T22: If no components are available, score is 0 with an insufficient-data explanation
  if (availableWeightSum === 0) {
    const emptyComponent = (reason: string): ComponentScore => ({
      rawRatio: null,
      effectiveWeight: 0,
      pointsEarned: 0,
      status: "UNAVAILABLE",
      reason,
    })

    const breakdown: RecommendationScoreBreakdown = {
      totalScore: 0,
      coverage: {
        availableComponents: 0,
        totalComponents: 4,
        coverageRatio: 0,
        summary: "0 of 4 criteria evaluated (0% coverage)",
      },
      skills: emptyComponent(skillEval.reason ?? "Unavailable"),
      education: emptyComponent(eduEval.reason ?? "Unavailable"),
      location: emptyComponent(locEval.reason ?? "Unavailable"),
      interest: emptyComponent(intEval.reason ?? "Unavailable"),
      availableWeightSum: 0,
    }

    const explanation: RecommendationExplanation = {
      matchingSkills: [],
      missingSkills: internship.requiredSkills ?? [],
      educationRelevance: "Insufficient data to calculate educational relevance",
      locationCompatibility: "Insufficient data to calculate location compatibility",
      interestAlignment: "Insufficient data to calculate interest alignment",
      unavailableComponents,
    }

    return { scoreBreakdown: breakdown, explanation }
  }

  // Calculate normalized effective weights and points
  const computeComponent = (
    evalResult: { isAvailable: boolean; ratio: number | null; reason?: string },
    nominalWeight: number,
  ): ComponentScore => {
    if (!evalResult.isAvailable || evalResult.ratio === null) {
      return {
        rawRatio: null,
        effectiveWeight: 0,
        pointsEarned: 0,
        status: "UNAVAILABLE",
        reason: evalResult.reason,
      }
    }

    const effectiveWeight = (nominalWeight / availableWeightSum) * 100
    const pointsEarned = evalResult.ratio * effectiveWeight
    const status =
      evalResult.ratio >= 1.0
        ? "MATCH"
        : evalResult.ratio > 0
          ? "PARTIAL"
          : "MISMATCH"

    return {
      rawRatio: evalResult.ratio,
      effectiveWeight,
      pointsEarned,
      status,
      reason: evalResult.reason,
    }
  }

  const skillsComp = computeComponent(skillEval, weights.skills)
  const eduComp = computeComponent(eduEval, weights.education)
  const locComp = computeComponent(locEval, weights.location)
  const intComp = computeComponent(intEval, weights.interest)

  const rawTotal =
    skillsComp.pointsEarned +
    eduComp.pointsEarned +
    locComp.pointsEarned +
    intComp.pointsEarned

  // Ensure score is valid finite number and clamped to [0, 100]
  const clampedTotal = Math.max(0, Math.min(100, Number.isFinite(rawTotal) ? rawTotal : 0))
  const totalScore = Math.round(clampedTotal * 100) / 100

  const breakdown: RecommendationScoreBreakdown = {
    totalScore,
    coverage: {
      availableComponents: availableComponentsCount,
      totalComponents: 4,
      coverageRatio,
      summary: coverageSummary,
    },
    skills: skillsComp,
    education: eduComp,
    location: locComp,
    interest: intComp,
    availableWeightSum,
  }

  const explanation: RecommendationExplanation = {
    matchingSkills: skillEval.matchingSkills,
    missingSkills: skillEval.missingSkills,
    educationRelevance: eduEval.reason,
    locationCompatibility: locEval.reason,
    interestAlignment: intEval.reason,
    unavailableComponents,
  }

  return { scoreBreakdown: breakdown, explanation }
}
