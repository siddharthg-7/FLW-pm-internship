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
 * Normalizes academic year strings (e.g. "Third year" -> "3rd year", "Final year" -> "final year")
 * for robust equivalence comparisons.
 */
export function normalizeAcademicYear(year: string): string {
  const norm = year.trim().toLowerCase().replace(/[-_]/g, " ")
  if (norm.includes("1st") || norm.includes("first")) return "1st year"
  if (norm.includes("2nd") || norm.includes("second")) return "2nd year"
  if (norm.includes("3rd") || norm.includes("third")) return "3rd year"
  if (norm.includes("4th") || norm.includes("fourth") || norm.includes("final")) return "final year"
  if (norm.includes("grad") || norm.includes("alumni") || norm.includes("passed out")) return "fresh graduate"
  if (norm === "any" || norm.includes("all")) return "any"
  return norm
}

/**
 * Strict calendar validator for year, month (1-12), and day (1-31).
 * Accounts for leap years and rejects impossible dates (e.g., Feb 30, Feb 29 non-leap, month 13, day 00).
 */
export function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false
  const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0)
  const daysInMonth = [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return day <= daysInMonth[month - 1]
}

/**
 * Parses deadline string into a deterministic Date object in Indian Standard Time (IST, UTC+05:30).
 * Rejects impossible calendar dates (e.g. 2026-02-30) and malformed timezone offsets.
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

  // 1. Check Date-Only format: YYYY-MM-DD
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)
  if (dateOnlyMatch) {
    const [, yearStr, monthStr, dayStr] = dateOnlyMatch
    const year = Number.parseInt(yearStr, 10)
    const month = Number.parseInt(monthStr, 10)
    const day = Number.parseInt(dayStr, 10)

    if (!isValidCalendarDate(year, month, day)) {
      return { date: null, isValid: false, isDateOnly: true }
    }

    const istIsoString = `${yearStr}-${monthStr}-${dayStr}T23:59:59.999+05:30`
    const parsed = new Date(istIsoString)
    if (!isNaN(parsed.getTime())) {
      return { date: parsed, isValid: true, isDateOnly: true }
    }
  }

  // 2. Check ISO Datetime format with calendar and offset validation
  const isoMatch =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(?:Z|([+-])(\d{2}):?(\d{2}))?$/.exec(
      trimmed,
    )

  if (isoMatch) {
    const year = Number.parseInt(isoMatch[1], 10)
    const month = Number.parseInt(isoMatch[2], 10)
    const day = Number.parseInt(isoMatch[3], 10)
    const hours = Number.parseInt(isoMatch[4], 10)
    const minutes = Number.parseInt(isoMatch[5], 10)
    const seconds = Number.parseInt(isoMatch[6], 10)

    if (!isValidCalendarDate(year, month, day)) {
      return { date: null, isValid: false, isDateOnly: false }
    }

    if (hours > 23 || minutes > 59 || seconds > 59) {
      return { date: null, isValid: false, isDateOnly: false }
    }

    // Check timezone offset validity if explicit
    if (isoMatch[8] && isoMatch[9]) {
      const offsetH = Number.parseInt(isoMatch[8], 10)
      const offsetM = Number.parseInt(isoMatch[9], 10)
      if (offsetH > 14 || offsetM > 59) {
        return { date: null, isValid: false, isDateOnly: false }
      }
    }

    const parsed = new Date(trimmed)
    if (!isNaN(parsed.getTime())) {
      return { date: parsed, isValid: true, isDateOnly: false }
    }
  }

  return { date: null, isValid: false, isDateOnly: false }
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

  // 3. Academic Year Eligibility Check
  if (internship.eligibleAcademicYears && internship.eligibleAcademicYears.length > 0) {
    const allowsAnyYear = internship.eligibleAcademicYears.some(
      (yr) => normalizeAcademicYear(yr) === "any",
    )

    if (!allowsAnyYear) {
      if (!profile.currentYear || profile.currentYear.trim() === "") {
        isUnknown = true
        missingCriteria.push("currentYear")
        reasons.push("Student academic year not provided; cannot verify year eligibility")
      } else {
        const studentYrNorm = normalizeAcademicYear(profile.currentYear)
        const isEligibleYear = internship.eligibleAcademicYears.some(
          (allowed) => normalizeAcademicYear(allowed) === studentYrNorm,
        )

        if (isEligibleYear) {
          reasons.push(`Academic year "${profile.currentYear}" satisfies eligibility requirement`)
        } else {
          return {
            status: "INELIGIBLE",
            reasons: [
              `Opportunity restricted to academic years: [${internship.eligibleAcademicYears.join(", ")}], but student is in "${profile.currentYear}"`,
            ],
            missingCriteria: [],
          }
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
