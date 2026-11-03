import type { Internship } from "@/features/internships/types/internship"
import type {
  EligibilityResult,
  StudentRecommendationProfile,
} from "@/features/recommendations/types"

export const DEGREE_EQUIVALENCE_GROUPS: Record<string, string[]> = {
  btech_cs: [
    "b.tech computer science",
    "b.tech cs",
    "b.e. computer science",
    "b.e. cs",
    "bachelor of technology in computer science",
    "bachelor of engineering in computer science",
  ],
  bca: ["bca", "bachelor of computer applications"],
  bsc_botany: ["b.sc botany", "b.sc. botany", "bachelor of science in botany"],
  bsc_env: [
    "b.sc environmental science",
    "b.sc. environmental science",
    "bachelor of science in environmental science",
  ],
  btech_env: [
    "b.tech environmental",
    "b.tech environmental engineering",
    "bachelor of technology in environmental engineering",
  ],
  bsc_agri: [
    "b.sc agriculture",
    "b.sc. agriculture",
    "bachelor of science in agriculture",
  ],
  bcom: ["b.com", "b.com.", "bachelor of commerce"],
  bba: ["bba", "bachelor of business administration"],
  ba_econ: ["b.a economics", "b.a. economics", "bachelor of arts in economics"],
  ba_social: ["b.a social work", "b.a. social work", "bachelor of arts in social work"],
  bsc_stats: [
    "b.sc statistics",
    "b.sc. statistics",
    "bachelor of science in statistics",
  ],
}

/**
 * Normalizes degree title for equivalence comparisons.
 */
export function normalizeDegree(degree: string): string {
  return degree
    .trim()
    .toLowerCase()
    .replace(/[,\/]/g, " ")
    .replace(/\s+/g, " ")
}

/**
 * Returns true if student degree matches target degree directly or via canonical degree group.
 */
export function isDegreeEquivalent(studentDegree: string, targetDegree: string): boolean {
  const normStudent = normalizeDegree(studentDegree)
  const normTarget = normalizeDegree(targetDegree)

  if (normTarget === "any graduate") {
    return true
  }

  if (normStudent === normTarget) {
    return true
  }

  for (const group of Object.values(DEGREE_EQUIVALENCE_GROUPS)) {
    const studentInGroup = group.some((d) => normalizeDegree(d) === normStudent)
    const targetInGroup = group.some((d) => normalizeDegree(d) === normTarget)
    if (studentInGroup && targetInGroup) {
      return true
    }
  }

  return false
}

/**
 * Parses deadline string into a deterministic Date object in Indian Standard Time (IST, UTC+05:30).
 * Date-only deadlines (YYYY-MM-DD) evaluate to 23:59:59.999 IST of that day.
 */
export function parseDeadlineInIST(deadlineStr: string): {
  date: Date | null
  isValid: boolean
  isDateOnly: boolean
} {
  if (!deadlineStr || typeof deadlineStr !== "string") {
    return { date: null, isValid: false, isDateOnly: false }
  }

  const trimmed = deadlineStr.trim()
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)

  if (dateOnlyMatch) {
    const [, year, month, day] = dateOnlyMatch
    const istIsoString = `${year}-${month}-${day}T23:59:59.999+05:30`
    const parsed = new Date(istIsoString)
    if (!isNaN(parsed.getTime())) {
      return { date: parsed, isValid: true, isDateOnly: true }
    }
  }

  const parsed = new Date(trimmed)
  if (isNaN(parsed.getTime())) {
    return { date: null, isValid: false, isDateOnly: false }
  }

  return { date: parsed, isValid: true, isDateOnly: false }
}

/**
 * Pure, deterministic eligibility evaluator.
 * Evaluates explicitly defined mandatory criteria only.
 */
export function evaluateEligibility(
  profile: StudentRecommendationProfile,
  internship: Internship,
  referenceDateInput?: Date | string,
): EligibilityResult {
  const reasons: string[] = []
  const missingCriteria: string[] = []
  let isUnknown = false

  const referenceDate = referenceDateInput
    ? typeof referenceDateInput === "string"
      ? new Date(referenceDateInput)
      : referenceDateInput
    : new Date()

  // 1. Mandatory Application Deadline Check
  if (internship.applicationDeadline !== undefined && internship.applicationDeadline !== null) {
    const { date: deadlineDate, isValid } = parseDeadlineInIST(internship.applicationDeadline)
    if (!isValid) {
      // Invalid deadline: flagged as unavailable; never automatically treated as expired.
      reasons.push(`Application deadline format is invalid ("${internship.applicationDeadline}"); not expired`)
    } else if (deadlineDate && referenceDate.getTime() > deadlineDate.getTime()) {
      return {
        status: "INELIGIBLE",
        reasons: [`Application deadline has passed (${internship.applicationDeadline})`],
        missingCriteria: [],
      }
    } else {
      reasons.push("Application deadline is active")
    }
  }

  // 2. Mandatory Education Qualification Check
  // Note: mandatoryEducation takes precedence over general requiredEducation.
  // Preferred education is strictly ignored here so it NEVER causes ineligibility.
  const mandatoryDegrees =
    internship.mandatoryEducation ??
    (internship.requiredEducation && internship.requiredEducation.length > 0
      ? internship.requiredEducation
      : undefined)

  if (mandatoryDegrees && mandatoryDegrees.length > 0) {
    const hasAnyGraduate = mandatoryDegrees.some(
      (deg) => normalizeDegree(deg) === "any graduate",
    )

    if (profile.education === undefined || profile.education === null || profile.education.trim() === "") {
      isUnknown = true
      missingCriteria.push("education")
      reasons.push("Student education level not provided; cannot verify mandatory degree requirement")
    } else if (hasAnyGraduate) {
      reasons.push("Satisfies general graduate requirement ('Any Graduate')")
    } else {
      const isEligibleDegree = mandatoryDegrees.some((targetDeg) =>
        isDegreeEquivalent(profile.education!, targetDeg),
      )

      if (isEligibleDegree) {
        reasons.push(`Degree "${profile.education}" satisfies mandatory educational requirement`)
      } else {
        return {
          status: "INELIGIBLE",
          reasons: [
            `Student degree "${profile.education}" does not meet mandatory requirements: [${mandatoryDegrees.join(", ")}]`,
          ],
          missingCriteria: [],
        }
      }
    }
  }

  if (isUnknown) {
    return {
      status: "UNKNOWN",
      reasons,
      missingCriteria,
    }
  }

  if (reasons.length === 0) {
    reasons.push("No mandatory restricting criteria; student is eligible")
  }

  return {
    status: "ELIGIBLE",
    reasons,
    missingCriteria: [],
  }
}
