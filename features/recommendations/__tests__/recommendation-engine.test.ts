import { describe, expect, it } from "vitest"
import type { Internship } from "@/features/internships/types/internship"
import {
  adaptLegacyInternship,
  parseLegacyStipend,
  validateAndDeduplicateInternships,
} from "@/features/internships/services/internship-adapter"
import type {
  RecommendationProfile,
  ScoringWeights,
  StudentRecommendationProfile,
} from "@/features/recommendations/types"
import {
  evaluateEligibility,
  isDegreeEquivalent,
  isValidCalendarDate,
  normalizeAcademicYear,
  parseDeadlineInIST,
} from "../services/eligibility-engine"
import { isValidExternalUrl } from "@/components/internship-card"
import {
  SKILL_ALIASES,
  calculateRelevanceScore,
  evaluateSkillCoverage,
  normalizeSkill,
  validateWeights,
} from "../services/scoring-engine"
import {
  RecommendationService,
  deterministicRankComparator,
} from "../services/recommendation-service"

describe("Recommendation Engine & Eligibility Suite", () => {
  const baseInternship: Internship = adaptLegacyInternship({
    id: "int-1",
    title: "Fullstack Web Developer Intern",
    organization: "Tech India Corp",
    location: "Karnataka",
    workMode: "onsite",
    engagementType: "internship",
    workSchedule: "full_time",
    organizationType: "corporate",
    mandatoryEducation: ["B.Tech Computer Science"],
    requiredSkills: ["Python", "SQL"],
    sector: "Technology",
    duration: "6 months",
    stipend: "₹20,000/month",
    status: "active",
    provenance: {
      sourceOrganization: "Tech India Corp",
      sourceType: "official_organization",
      officialApplicationUrl: "https://techindia.example.com/apply",
      verificationStatus: "independently_verified",
    },
  })

  // T01: Exact Skill Matching
  it("T01: Exact skill matching achieves 100% skill coverage (40/40 pts)", () => {
    const profile: StudentRecommendationProfile = {
      skills: ["Python", "SQL"],
      education: "B.Tech Computer Science",
      location: "Karnataka",
      interests: ["Technology"],
    }
    const { scoreBreakdown } = calculateRelevanceScore(profile, baseInternship)

    expect(scoreBreakdown.skills.status).toBe("MATCH")
    expect(scoreBreakdown.skills.rawRatio).toBe(1.0)
    expect(scoreBreakdown.skills.pointsEarned).toBe(40)
  })

  // T02: Case-Insensitive & Alias Matching
  it("T02: Case-insensitive and alias matching resolves correctly", () => {
    const internship: Internship = {
      ...baseInternship,
      requiredSkills: ["Python", "JavaScript", "React"],
    }
    const profile: StudentRecommendationProfile = {
      skills: ["python", "js", "reactjs"],
    }
    const skillResult = evaluateSkillCoverage(profile.skills, internship.requiredSkills)

    expect(skillResult.isAvailable).toBe(true)
    expect(skillResult.ratio).toBe(1.0)
    expect(skillResult.matchingSkills).toEqual(["Python", "JavaScript", "React"])
    expect(skillResult.missingSkills).toEqual([])
  })

  // T03: Anti-Substring Verification
  it("T03: Anti-substring verification prevents false positives (Java != JS, C != C++, etc.)", () => {
    expect(normalizeSkill("Java")).not.toBe(normalizeSkill("JavaScript"))
    expect(normalizeSkill("C")).not.toBe(normalizeSkill("C++"))
    expect(normalizeSkill("SQL")).not.toBe(normalizeSkill("NoSQL"))
    expect(normalizeSkill("React")).not.toBe(normalizeSkill("ReactiveX"))

    const internship: Internship = {
      ...baseInternship,
      requiredSkills: ["JavaScript", "NoSQL", "C++", "ReactiveX"],
    }
    const profile: StudentRecommendationProfile = {
      skills: ["Java", "SQL", "C", "React"],
    }
    const skillResult = evaluateSkillCoverage(profile.skills, internship.requiredSkills)

    expect(skillResult.ratio).toBe(0)
    expect(skillResult.matchingSkills).toEqual([])
    expect(skillResult.missingSkills.length).toBe(4)
  })

  // T04: Empty Skill Lists
  it("T04: Explicitly empty requiredSkills awards 100% skill coverage with open notice", () => {
    const internship: Internship = {
      ...baseInternship,
      requiredSkills: [],
    }
    const profile: StudentRecommendationProfile = {
      skills: ["Python"],
    }
    const skillResult = evaluateSkillCoverage(profile.skills, internship.requiredSkills)

    expect(skillResult.isAvailable).toBe(true)
    expect(skillResult.ratio).toBe(1.0)
    expect(skillResult.reason).toContain("open to all")
  })

  // T05: Missing Student Education
  it("T05: Missing student education excludes education and normalizes remaining weights to 100", () => {
    const profile: StudentRecommendationProfile = {
      skills: ["Python", "SQL"], // 100% match (weight 40)
      location: "Karnataka",     // 100% match (weight 15)
      interests: ["Technology"],  // 100% match (weight 15)
      // education is undefined
    }
    const { scoreBreakdown, explanation } = calculateRelevanceScore(profile, baseInternship)

    expect(scoreBreakdown.education.status).toBe("UNAVAILABLE")
    expect(scoreBreakdown.education.pointsEarned).toBe(0)
    expect(scoreBreakdown.availableWeightSum).toBe(70) // 40 + 15 + 15
    // With all remaining components matching 100%, total score should be 100
    expect(scoreBreakdown.totalScore).toBe(100)
    expect(explanation.unavailableComponents.some((c) => c.includes("Education"))).toBe(true)
  })

  // T06: Missing Internship Location/Sector
  it("T06: Missing internship fields are excluded from scoring and remaining normalized to 100", () => {
    const internship: Internship = {
      ...baseInternship,
      location: undefined,
      workMode: "onsite",
      sector: undefined as unknown as string,
    }
    const profile: StudentRecommendationProfile = {
      skills: ["Python", "SQL"],
      education: "B.Tech Computer Science",
      location: "Delhi",
      interests: ["Agriculture"],
    }
    const { scoreBreakdown } = calculateRelevanceScore(profile, internship)

    expect(scoreBreakdown.location.status).toBe("UNAVAILABLE")
    expect(scoreBreakdown.interest.status).toBe("UNAVAILABLE")
    expect(scoreBreakdown.availableWeightSum).toBe(70) // Skills 40 + Education 30
    expect(scoreBreakdown.totalScore).toBe(100) // Both available components match 100%
  })

  // T07: Degree Normalization
  it("T07: Degree normalization equates synonymous degrees and rejects unrelated ones", () => {
    expect(isDegreeEquivalent("B.Tech CS", "Bachelor of Technology in Computer Science")).toBe(true)
    expect(isDegreeEquivalent("B.E. Computer Science", "B.Tech Computer Science")).toBe(true)
    expect(isDegreeEquivalent("BCA", "Bachelor of Computer Applications")).toBe(true)
    expect(isDegreeEquivalent("B.Com", "B.Tech Computer Science")).toBe(false)
    expect(isDegreeEquivalent("B.Com", "Any Graduate")).toBe(true)
  })

  // T08: Eligibility: Missing Info -> UNKNOWN
  it("T08: Missing student education returns UNKNOWN status for strict degree requirements", () => {
    const profile: StudentRecommendationProfile = {
      skills: ["Python"],
      // education is undefined
    }
    const eligibility = evaluateEligibility(profile, baseInternship)

    expect(eligibility.status).toBe("UNKNOWN")
    expect(eligibility.missingCriteria).toContain("education")
    expect(eligibility.reasons.some((r) => r.includes("cannot verify mandatory"))).toBe(true)
  })

  // T09: Eligibility: Expired Deadline
  it("T09: Expired deadline returns INELIGIBLE", () => {
    const internship: Internship = {
      ...baseInternship,
      applicationDeadline: "2026-11-01",
    }
    const profile: StudentRecommendationProfile = {
      education: "B.Tech Computer Science",
    }
    const eligibility = evaluateEligibility(profile, internship, "2026-11-02T10:00:00+05:30")

    expect(eligibility.status).toBe("INELIGIBLE")
    expect(eligibility.reasons.some((r) => r.includes("deadline has passed"))).toBe(true)
  })

  // T10: Eligibility: Active Deadline in IST
  it("T10: Date-only deadline active on same day in IST returns ELIGIBLE", () => {
    const internship: Internship = {
      ...baseInternship,
      applicationDeadline: "2026-11-30",
    }
    const profile: StudentRecommendationProfile = {
      education: "B.Tech Computer Science",
    }
    // Morning of deadline day in IST
    const eligibility = evaluateEligibility(profile, internship, "2026-11-30T10:00:00+05:30")

    expect(eligibility.status).toBe("ELIGIBLE")
  })

  // T11: Reproducibility
  it("T11: 100 consecutive executions produce bitwise-identical scores and ranking", () => {
    const profile: StudentRecommendationProfile = {
      skills: ["Python"],
      education: "B.Tech Computer Science",
      location: "Karnataka",
      interests: ["Technology"],
    }
    const firstRun = calculateRelevanceScore(profile, baseInternship)

    for (let i = 0; i < 100; i++) {
      const currentRun = calculateRelevanceScore(profile, baseInternship)
      expect(currentRun.scoreBreakdown.totalScore).toBe(firstRun.scoreBreakdown.totalScore)
      expect(currentRun.scoreBreakdown.skills.pointsEarned).toBe(firstRun.scoreBreakdown.skills.pointsEarned)
      expect(currentRun.explanation.educationRelevance).toBe(firstRun.explanation.educationRelevance)
    }
  })

  // T12: Deterministic Tie-Breaking
  it("T12: Identical scores and deadlines tie-break deterministically by ID ascending", () => {
    const internshipA: Internship = { ...baseInternship, id: "int-A", title: "Role A" }
    const internshipB: Internship = { ...baseInternship, id: "int-B", title: "Role B" }
    const profile: StudentRecommendationProfile = {
      skills: ["Python", "SQL"],
      education: "B.Tech Computer Science",
    }

    const res = RecommendationService.getRecommendations(profile, [internshipB, internshipA])
    expect(res.eligible[0].id).toBe("int-A")
    expect(res.eligible[1].id).toBe("int-B")
  })

  // T13: Result Partitioning
  it("T13: Correctly partitions results into eligible, requiresVerification, and ineligible", () => {
    const eligibleInt: Internship = { ...baseInternship, id: "el-1" }
    const unknownInt: Internship = { ...baseInternship, id: "un-1", requiredEducation: ["B.Tech CS"] }
    const ineligibleInt: Internship = {
      ...baseInternship,
      id: "in-1",
      applicationDeadline: "2026-10-01", // Past deadline
    }

    const profileMissingEdu: StudentRecommendationProfile = {
      skills: ["Python"],
      // education missing
    }

    const result = RecommendationService.getRecommendations(
      profileMissingEdu,
      [eligibleInt, unknownInt, ineligibleInt],
      { referenceDate: "2026-11-01" },
    )

    expect(result.requiresVerification.some((i) => i.id === "un-1")).toBe(true)
    expect(result.ineligible.some((i) => i.id === "in-1")).toBe(true)
  })

  // T14: Missing requiredSkills field
  it("T14: Missing requiredSkills field marks skill component as UNAVAILABLE", () => {
    const internship: Internship = {
      ...baseInternship,
      requiredSkills: undefined,
    }
    const profile: StudentRecommendationProfile = {
      skills: ["Python"],
      education: "B.Tech Computer Science",
    }
    const { scoreBreakdown } = calculateRelevanceScore(profile, internship)

    expect(scoreBreakdown.skills.status).toBe("UNAVAILABLE")
    expect(scoreBreakdown.skills.rawRatio).toBeNull()
  })

  // T15: Explicitly empty requiredSkills
  it("T15: Explicitly empty requiredSkills [] gives full skill coverage", () => {
    const internship: Internship = {
      ...baseInternship,
      requiredSkills: [],
    }
    const profile: StudentRecommendationProfile = {
      skills: [],
    }
    const { scoreBreakdown } = calculateRelevanceScore(profile, internship)

    expect(scoreBreakdown.skills.status).toBe("MATCH")
    expect(scoreBreakdown.skills.rawRatio).toBe(1.0)
  })

  // T16: Missing student skills
  it("T16: Missing student skills (undefined) marks skill component as UNAVAILABLE", () => {
    const profile: StudentRecommendationProfile = {
      skills: undefined,
      education: "B.Tech Computer Science",
    }
    const { scoreBreakdown } = calculateRelevanceScore(profile, baseInternship)

    expect(scoreBreakdown.skills.status).toBe("UNAVAILABLE")
    expect(scoreBreakdown.skills.rawRatio).toBeNull()
  })

  // T17: Explicitly empty student skills
  it("T17: Explicitly empty student skills [] scores 0 coverage if requirements exist", () => {
    const profile: StudentRecommendationProfile = {
      skills: [],
      education: "B.Tech Computer Science",
    }
    const { scoreBreakdown } = calculateRelevanceScore(profile, baseInternship)

    expect(scoreBreakdown.skills.status).toBe("MISMATCH")
    expect(scoreBreakdown.skills.rawRatio).toBe(0.0)
    expect(scoreBreakdown.skills.pointsEarned).toBe(0)
  })

  // T18: Mandatory vs preferred education
  it("T18: Preferred degree mismatch never causes ineligibility", () => {
    const internship: Internship = {
      ...baseInternship,
      mandatoryEducation: ["Any Graduate"],
      preferredEducation: ["B.Tech Computer Science"],
    }
    const bcomStudent: StudentRecommendationProfile = {
      education: "B.Com",
      skills: ["Python", "SQL"],
    }
    const eligibility = evaluateEligibility(bcomStudent, internship)
    expect(eligibility.status).toBe("ELIGIBLE")

    const { scoreBreakdown } = calculateRelevanceScore(bcomStudent, internship)
    expect(scoreBreakdown.education.status).toBe("MISMATCH") // Lower relevance, but eligible!
  })

  // T19: Internship without deadline
  it("T19: Internship without deadline does not outrank valid upcoming deadlines", () => {
    const intWithDeadline: Internship = {
      ...baseInternship,
      id: "a-deadline",
      applicationDeadline: "2026-11-20",
    }
    const intNoDeadline: Internship = {
      ...baseInternship,
      id: "b-nodeadline",
      applicationDeadline: undefined,
    }
    const profile: StudentRecommendationProfile = {
      skills: ["Python", "SQL"],
      education: "B.Tech Computer Science",
    }

    const res = RecommendationService.getRecommendations(
      profile,
      [intNoDeadline, intWithDeadline],
      { referenceDate: "2026-11-01" },
    )
    expect(res.eligible[0].id).toBe("a-deadline")
    expect(res.eligible[1].id).toBe("b-nodeadline")
  })

  // T20: Invalid deadline
  it("T20: Invalid deadline is flagged as unavailable and not automatically expired", () => {
    const internship: Internship = {
      ...baseInternship,
      applicationDeadline: "invalid-date-string-xyz",
    }
    const profile: StudentRecommendationProfile = {
      education: "B.Tech Computer Science",
    }
    const eligibility = evaluateEligibility(profile, internship)

    expect(eligibility.status).toBe("ELIGIBLE")
    expect(eligibility.reasons.some((r) => r.includes("invalid"))).toBe(true)
  })

  // T21: Remote internship with missing location
  it("T21: Remote internship matches 100% even if student location is missing", () => {
    const remoteInternship: Internship = {
      ...baseInternship,
      type: "remote",
      workMode: "remote",
      location: "Bangalore",
    }
    const profile: StudentRecommendationProfile = {
      location: undefined,
      skills: ["Python"],
    }
    const { scoreBreakdown } = calculateRelevanceScore(profile, remoteInternship)

    expect(scoreBreakdown.location.status).toBe("MATCH")
    expect(scoreBreakdown.location.rawRatio).toBe(1.0)
  })

  // T22: Missing all scoring components
  it("T22: Missing all scoring components yields score 0 and insufficient-data explanation", () => {
    const emptyInternship: Internship = adaptLegacyInternship({
      id: "empty-1",
      title: "Vague Role",
      organization: "Unknown Org",
      workMode: "onsite",
    })
    const emptyProfile: StudentRecommendationProfile = {}
    const { scoreBreakdown, explanation } = calculateRelevanceScore(emptyProfile, emptyInternship)

    expect(scoreBreakdown.totalScore).toBe(0)
    expect(scoreBreakdown.availableWeightSum).toBe(0)
    expect(explanation.unavailableComponents.length).toBe(4)
    expect(explanation.educationRelevance).toContain("Insufficient data")
  })

  // T23: Custom scoring weights & Edge Validation
  it("T23: Custom scoring weights normalize correctly and validate boundaries", () => {
    const customWeights: ScoringWeights = {
      skills: 50,
      education: 50,
      location: 0,
      interest: 0,
    }
    const profile: StudentRecommendationProfile = {
      skills: ["Python", "SQL"], // 100%
      education: "B.Tech Computer Science", // 100%
    }
    const { scoreBreakdown } = calculateRelevanceScore(profile, baseInternship, customWeights)

    expect(scoreBreakdown.skills.effectiveWeight).toBe(50)
    expect(scoreBreakdown.education.effectiveWeight).toBe(50)
    expect(scoreBreakdown.totalScore).toBe(100)

    // Negative weights throw error
    expect(() =>
      validateWeights({ skills: -10, education: 30, location: 15, interest: 15 }),
    ).toThrow("Scoring weights cannot be negative")

    // Zero sum throws error
    expect(() =>
      validateWeights({ skills: 0, education: 0, location: 0, interest: 0 }),
    ).toThrow("Total scoring weights must sum to a positive number")

    // Non-finite weight throws error
    expect(() =>
      validateWeights({ skills: Number.NaN, education: 30, location: 15, interest: 15 }),
    ).toThrow("Scoring weights must be finite numbers")
  })

  // Deduplication of Duplicate Internship IDs
  it("Deduplication: input internships with duplicate IDs are deterministically deduplicated", () => {
    const internship1: Internship = { ...baseInternship, id: "dup-1", title: "Original" }
    const internshipDuplicate: Internship = { ...baseInternship, id: "dup-1", title: "Duplicate Entry" }
    const profile: StudentRecommendationProfile = {
      skills: ["Python", "SQL"],
      education: "B.Tech Computer Science",
    }

    const results = RecommendationService.getRecommendations(profile, [
      internship1,
      internshipDuplicate,
    ])

    const totalEligible = results.eligible.filter((i) => i.id === "dup-1")
    expect(totalEligible.length).toBe(1)
  })

  // Skill Alias Consistency & Conflict Check
  it("Skill Aliases: alias mappings contain no circular, recursive, or conflicting targets", () => {
    for (const [alias, target] of Object.entries(SKILL_ALIASES)) {
      expect(alias).not.toBe(target)
      // Canonical target should not itself be an alias key (no recursive chains)
      expect(SKILL_ALIASES[target]).toBeUndefined()
      // Targets should be non-empty strings
      expect(target.length).toBeGreaterThan(0)
    }
  })

  // Legacy Input Compatibility
  it("Backward compatibility: legacy single-string RecommendationProfile is supported seamlessly", () => {
    const legacyProfile: RecommendationProfile = {
      education: "B.Tech Computer Science",
      skills: "Python, SQL",
      interest: "Technology",
      location: "Karnataka",
    }
    const results = RecommendationService.getAllRankedRecommendations(legacyProfile, [baseInternship])

    expect(results.length).toBe(1)
    expect(results[0].score).toBe(100)
    expect(results[0].matchReasons).toContain("Skills Match")
    expect(results[0].matchReasons).toContain("Education Match")
  })

  // Phase 5.3B: Strict Calendar Date & Leap-Year Validation
  it("Strict Calendar Validation: rejects impossible calendar dates and accepts valid leap years", () => {
    // 1. February 30 is impossible in any year
    expect(isValidCalendarDate(2026, 2, 30)).toBe(false)
    expect(parseDeadlineInIST("2026-02-30").isValid).toBe(false)

    // 2. February 29 in non-leap year (2025, 2026) is impossible
    expect(isValidCalendarDate(2025, 2, 29)).toBe(false)
    expect(parseDeadlineInIST("2025-02-29").isValid).toBe(false)

    // 3. February 29 in leap year (2024, 2028) is valid
    expect(isValidCalendarDate(2024, 2, 29)).toBe(true)
    expect(parseDeadlineInIST("2024-02-29").isValid).toBe(true)

    // 4. Month 13 is impossible
    expect(isValidCalendarDate(2026, 13, 1)).toBe(false)
    expect(parseDeadlineInIST("2026-13-01").isValid).toBe(false)

    // 5. Day 00 is impossible
    expect(isValidCalendarDate(2026, 5, 0)).toBe(false)
    expect(parseDeadlineInIST("2026-05-00").isValid).toBe(false)

    // 6. Malformed timezone offset
    expect(parseDeadlineInIST("2026-12-31T23:59:59+99:99").isValid).toBe(false)
  })

  // Phase 5.3B: Academic Year Eligibility
  it("Academic Year: evaluates eligibility with 3-state logic and supports 'Any'", () => {
    const yearRestrictedInternship: Internship = {
      ...baseInternship,
      eligibleAcademicYears: ["Final Year", "Fresh Graduate"],
    }

    // 1. Eligible student in matching year
    const finalYearStudent: StudentRecommendationProfile = {
      education: "B.Tech Computer Science",
      currentYear: "Final Year",
    }
    const resEligible = evaluateEligibility(finalYearStudent, yearRestrictedInternship)
    expect(resEligible.status).toBe("ELIGIBLE")

    // 2. Ineligible student in non-matching year
    const firstYearStudent: StudentRecommendationProfile = {
      education: "B.Tech Computer Science",
      currentYear: "1st Year",
    }
    const resIneligible = evaluateEligibility(firstYearStudent, yearRestrictedInternship)
    expect(resIneligible.status).toBe("INELIGIBLE")
    expect(resIneligible.reasons[0]).toContain("restricted to academic years")

    // 3. Incomplete profile (missing currentYear) does NOT reject; marks UNKNOWN
    const unknownStudent: StudentRecommendationProfile = {
      education: "B.Tech Computer Science",
      currentYear: undefined,
    }
    const resUnknown = evaluateEligibility(unknownStudent, yearRestrictedInternship)
    expect(resUnknown.status).toBe("UNKNOWN")
    expect(resUnknown.missingCriteria).toContain("currentYear")

    // 4. Internship allowing Any academic year accepts all students
    const anyYearInternship: Internship = {
      ...baseInternship,
      eligibleAcademicYears: ["Any"],
    }
    const resAny = evaluateEligibility(firstYearStudent, anyYearInternship)
    expect(resAny.status).toBe("ELIGIBLE")
  })

  // Phase 5.3B: Duplicate ID Collision Detection
  it("Duplicate ID Collision: reports explicit data conflicts and warns on identical duplicates", () => {
    const original = { ...baseInternship, id: "test-dup-1", title: "Original Role" }
    const identical = { ...baseInternship, id: "test-dup-1", title: "Original Role" }
    const conflicting = { ...baseInternship, id: "test-dup-1", title: "Completely Different Role" }

    // Identical duplicate should produce warning and keep 1 record
    const resIdentical = validateAndDeduplicateInternships([original, identical])
    expect(resIdentical.validated.length).toBe(1)
    expect(resIdentical.errors.length).toBe(0)
    expect(resIdentical.warnings.length).toBe(1)

    // Conflicting duplicate should produce error
    const resConflicting = validateAndDeduplicateInternships([original, conflicting])
    expect(resConflicting.errors.length).toBe(1)
    expect(resConflicting.errors[0]).toContain("conflicting data")
  })

  // Phase 5.3B: Structured Compensation Parsing
  it("Compensation Normalization: correctly parses legacy stipend strings to structured model", () => {
    // 1. Standard monthly stipend
    const comp1 = parseLegacyStipend("₹15,000/month")
    expect(comp1).toEqual({
      amount: 15000,
      currency: "INR",
      period: "month",
      isPaid: true,
    })

    // 2. Unpaid opportunity
    const compUnpaid = parseLegacyStipend("Unpaid")
    expect(compUnpaid).toEqual({
      amount: 0,
      currency: "INR",
      period: "month",
      isPaid: false,
    })

    // 3. Daily stipend
    const compDaily = parseLegacyStipend("₹500/day")
    expect(compDaily).toEqual({
      amount: 500,
      currency: "INR",
      period: "day",
      isPaid: true,
    })

    // 4. Undefined or empty stipend
    expect(parseLegacyStipend(undefined)).toBeUndefined()
  })

  // Phase 5.3B: Scoring Coverage Integration
  it("Scoring Coverage: calculates available components and coverage metrics accurately", () => {
    // Full profile (all 4 components available)
    const fullProfile: StudentRecommendationProfile = {
      skills: ["Python", "SQL"],
      education: "B.Tech Computer Science",
      location: "Karnataka",
      interests: ["Technology"],
    }
    const { scoreBreakdown: fullBreakdown } = calculateRelevanceScore(fullProfile, baseInternship)
    expect(fullBreakdown.coverage).toEqual({
      availableComponents: 4,
      totalComponents: 4,
      coverageRatio: 1,
      summary: "4 of 4 criteria evaluated (100% coverage)",
    })

    // Partial profile (only skills and education available)
    const partialProfile: StudentRecommendationProfile = {
      skills: ["Python"],
      education: "B.Tech Computer Science",
      location: undefined,
      interests: undefined,
    }
    const { scoreBreakdown: partialBreakdown } = calculateRelevanceScore(partialProfile, baseInternship)
    expect(partialBreakdown.coverage).toEqual({
      availableComponents: 2,
      totalComponents: 4,
      coverageRatio: 0.5,
      summary: "2 of 4 criteria evaluated (50% coverage)",
    })

    // Empty profile (0 components available)
    const emptyProfile: StudentRecommendationProfile = {}
    const emptyInternship = adaptLegacyInternship({ id: "e1", title: "Empty" })
    const { scoreBreakdown: emptyBreakdown } = calculateRelevanceScore(emptyProfile, emptyInternship)
    expect(emptyBreakdown.coverage).toEqual({
      availableComponents: 0,
      totalComponents: 4,
      coverageRatio: 0,
      summary: "0 of 4 criteria evaluated (0% coverage)",
    })
  })

  // Phase 5.3B: Work Mode vs Work Schedule Separation
  it("Work Arrangement: separates workMode from workSchedule cleanly", () => {
    const remotePartTime = adaptLegacyInternship({
      id: "rm-pt",
      title: "Remote Part Time Role",
      workMode: "remote",
      workSchedule: "part_time",
      engagementType: "internship",
      organizationType: "startup",
    })

    expect(remotePartTime.workMode).toBe("remote")
    expect(remotePartTime.workSchedule).toBe("part_time")
    expect(remotePartTime.engagementType).toBe("internship")
    expect(remotePartTime.organizationType).toBe("startup")
    // Legacy alias backwards compatibility
    expect(remotePartTime.type).toBe("remote")
  })

  // Phase 5.3B Audit A: Legacy Adapter Compatibility (Spread & Serialization)
  it("Audit A: Legacy adapter survives object spread, JSON serialization, and component props passing", () => {
    const adapted = adaptLegacyInternship({
      id: "leg-1",
      title: "Legacy Adapted Role",
      workMode: "remote",
      workSchedule: "part_time",
      mandatoryEducation: ["B.Tech Computer Science"],
      stipend: "₹15,000/month",
    })

    // 1. Enumerable property check
    expect(adapted.type).toBe("remote")
    expect(adapted.requiredEducation).toEqual(["B.Tech Computer Science"])
    expect(adapted.stipend).toBe("₹15,000/month")

    // 2. Object spreading preserves legacy aliases
    const spread = { ...adapted, customTag: "test" }
    expect(spread.type).toBe("remote")
    expect(spread.requiredEducation).toEqual(["B.Tech Computer Science"])
    expect(spread.stipend).toBe("₹15,000/month")

    // 3. JSON serialization preserves legacy aliases across server/client boundaries
    const serialized = JSON.parse(JSON.stringify(adapted))
    expect(serialized.type).toBe("remote")
    expect(serialized.requiredEducation).toEqual(["B.Tech Computer Science"])
    expect(serialized.stipend).toBe("₹15,000/month")
  })

  // Phase 5.3B Audit B: External Application Links Safety & URL Validation
  it("Audit B: External application links enforce safe HTTP/HTTPS schemes and reject javascript:", () => {
    // Safe URLs accepted
    expect(isValidExternalUrl("https://example.gov.in/apply")).toBe(true)
    expect(isValidExternalUrl("http://partner.org/fellowship")).toBe(true)
    expect(isValidExternalUrl("  https://spaces.com/apply  ")).toBe(true)

    // Unsafe and invalid schemes rejected
    expect(isValidExternalUrl("javascript:alert(1)")).toBe(false)
    expect(isValidExternalUrl("javascript:void(0)")).toBe(false)
    expect(isValidExternalUrl("data:text/html,<script>alert(1)</script>")).toBe(false)
    expect(isValidExternalUrl("vbscript:msgbox")).toBe(false)
    expect(isValidExternalUrl("not-a-valid-url")).toBe(false)
    expect(isValidExternalUrl("")).toBe(false)
    expect(isValidExternalUrl(undefined)).toBe(false)
  })

  // Phase 5.3B Audit C: Academic-Year Eligibility Matrix
  describe("Audit C: Academic-Year Eligibility Matrix", () => {
    // 1. Any requirement + Third year -> Eligible
    it("Listing 'Any' + Student 'Third year' -> Eligible", () => {
      const internship = { ...baseInternship, eligibleAcademicYears: ["Any" as const] }
      const res = evaluateEligibility(
        { education: "B.Tech Computer Science", currentYear: "Third year" },
        internship,
      )
      expect(res.status).toBe("ELIGIBLE")
    })

    // 2. Final year requirement + Final year -> Eligible
    it("Listing 'Final year' + Student 'Final year' -> Eligible", () => {
      const internship = { ...baseInternship, eligibleAcademicYears: ["Final Year" as const] }
      const res = evaluateEligibility(
        { education: "B.Tech Computer Science", currentYear: "Final year" },
        internship,
      )
      expect(res.status).toBe("ELIGIBLE")
    })

    // 3. Final year requirement + Second year -> Ineligible
    it("Listing 'Final year' + Student 'Second year' -> Ineligible", () => {
      const internship = { ...baseInternship, eligibleAcademicYears: ["Final Year" as const] }
      const res = evaluateEligibility(
        { education: "B.Tech Computer Science", currentYear: "Second year" },
        internship,
      )
      expect(res.status).toBe("INELIGIBLE")
    })

    // 4. Final year requirement + Missing student year -> Unknown
    it("Listing 'Final year' + Student year missing -> Unknown (no auto rejection)", () => {
      const internship = { ...baseInternship, eligibleAcademicYears: ["Final Year" as const] }
      const res = evaluateEligibility(
        { education: "B.Tech Computer Science", currentYear: undefined },
        internship,
      )
      expect(res.status).toBe("UNKNOWN")
      expect(res.missingCriteria).toContain("currentYear")
    })

    // 5. Not specified requirement + Third year -> No automatic rejection (Eligible)
    it("Listing requirement not specified + Student 'Third year' -> Eligible", () => {
      const internship = { ...baseInternship, eligibleAcademicYears: undefined }
      const res = evaluateEligibility(
        { education: "B.Tech Computer Science", currentYear: "Third year" },
        internship,
      )
      expect(res.status).toBe("ELIGIBLE")
    })

    // 6. Explicitly empty list [] does NOT reject students
    it("Listing requirement explicitly empty [] -> Eligible (not interpreted as zero eligible students)", () => {
      const internship = { ...baseInternship, eligibleAcademicYears: [] }
      const res = evaluateEligibility(
        { education: "B.Tech Computer Science", currentYear: "Third year" },
        internship,
      )
      expect(res.status).toBe("ELIGIBLE")
    })
  })

  // Phase 5.3B Audit D: Compensation Parsing & Ambiguity Handling
  describe("Audit D: Compensation Parsing Confidence & Ambiguity Handling", () => {
    it("Parses exact monthly stipend confidently", () => {
      expect(parseLegacyStipend("₹15,000/month")).toEqual({
        amount: 15000,
        currency: "INR",
        period: "month",
        isPaid: true,
      })
    })

    it("Parses daily stipend confidently", () => {
      expect(parseLegacyStipend("₹500/day")).toEqual({
        amount: 500,
        currency: "INR",
        period: "day",
        isPaid: true,
      })
    })

    it("Parses explicit unpaid opportunities", () => {
      expect(parseLegacyStipend("Unpaid")).toEqual({
        amount: 0,
        currency: "INR",
        period: "month",
        isPaid: false,
      })
      expect(parseLegacyStipend("Voluntary (no stipend)")).toEqual({
        amount: 0,
        currency: "INR",
        period: "month",
        isPaid: false,
      })
    })

    it("Rejects ambiguous stipend strings to prevent fabricating exact numbers", () => {
      // Range: must not fabricate exact number
      expect(parseLegacyStipend("₹10,000 – ₹15,000/month")).toBeUndefined()
      expect(parseLegacyStipend("10000 - 15000/month")).toBeUndefined()

      // Ceilings: must not fabricate max as fixed amount
      expect(parseLegacyStipend("Up to ₹20,000")).toBeUndefined()
      expect(parseLegacyStipend("Upto ₹25,000/month")).toBeUndefined()

      // Qualitative descriptions: must not fabricate 0 or unpaid
      expect(parseLegacyStipend("Competitive stipend")).toBeUndefined()
      expect(parseLegacyStipend("As per industry standards")).toBeUndefined()
      expect(parseLegacyStipend("Negotiable")).toBeUndefined()

      // Amount without payment period: ambiguous period
      expect(parseLegacyStipend("₹15,000")).toBeUndefined()
    })
  })

  // Phase 5.3B Audit E: Filter Combination & Conjunctive Application
  it("Audit E: Filter combinations apply conjunctively without overwriting each other", () => {
    const list: Internship[] = [
      adaptLegacyInternship({
        id: "1",
        title: "Remote Startup Role",
        organization: "AI Labs",
        organizationType: "startup",
        workMode: "remote",
        workSchedule: "part_time",
        eligibleAcademicYears: ["Final Year"],
        compensation: { amount: 15000, currency: "INR", period: "month", isPaid: true },
        requiredSkills: ["Python"],
      }),
      adaptLegacyInternship({
        id: "2",
        title: "Onsite Startup Role",
        organization: "AI Labs",
        organizationType: "startup",
        workMode: "onsite",
        workSchedule: "full_time",
        eligibleAcademicYears: ["Final Year"],
        compensation: { amount: 15000, currency: "INR", period: "month", isPaid: true },
        requiredSkills: ["Python"],
      }),
      adaptLegacyInternship({
        id: "3",
        title: "Remote Corporate Role",
        organization: "Big Corp",
        organizationType: "corporate",
        workMode: "remote",
        workSchedule: "full_time",
        eligibleAcademicYears: ["1st Year"],
        compensation: { amount: 25000, currency: "INR", period: "month", isPaid: true },
        requiredSkills: ["Python"],
      }),
    ]

    // Simulate results filtering logic with combinations: Remote + Startup + Final Year
    const combinedFilter = {
      workMode: ["remote"],
      orgType: ["startup"],
      eligibility: ["finalYear"],
    }

    const filtered = list.filter((item) => {
      // 1. Work mode
      if (combinedFilter.workMode.length > 0) {
        if (!combinedFilter.workMode.includes(item.workMode)) return false
      }
      // 2. Org type
      if (combinedFilter.orgType.length > 0) {
        if (!combinedFilter.orgType.includes(item.organizationType)) return false
      }
      // 3. Eligibility
      if (combinedFilter.eligibility.length > 0) {
        const matchesFinal = item.eligibleAcademicYears?.includes("Final Year")
        if (!matchesFinal) return false
      }
      return true
    })

    // Exactly 1 listing satisfies all 3 conditions simultaneously
    expect(filtered.length).toBe(1)
    expect(filtered[0].id).toBe("1")
  })
})
