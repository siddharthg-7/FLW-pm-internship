"use client"

import { InternshipCard } from "./internship-card"
import { useLanguage } from "@/hooks/use-language"
import type { ScoredInternship } from "@/features/recommendations/types"
import type { InternshipFilterState } from "@/features/internships/types"
import { AlertCircle, Sparkles } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface ResultsSectionProps {
  recommendations: (ScoredInternship & { isSaved?: boolean })[]
  loading: boolean
  error: string | null
  onApply: (internshipId: string) => void
  onToggleBookmark?: (internshipId: string) => void
  filters?: InternshipFilterState
}

export function ResultsSection({
  recommendations,
  loading,
  error,
  onApply,
  onToggleBookmark,
  filters,
}: ResultsSectionProps) {
  const { t } = useLanguage()

  const filteredRecommendations = recommendations.filter((internship) => {
    if (!filters) return true

    // 1. Filter by stipend range using canonical compensation & fallback
    if (filters.stipendRange && filters.stipendRange.length > 0) {
      const isPaid =
        internship.compensation !== undefined
          ? internship.compensation.isPaid
          : !internship.stipend?.toLowerCase().includes("unpaid")

      const stipendAmount =
        internship.compensation?.amount ??
        (internship.stipend
          ? Number.parseInt(internship.stipend.replace(/[^\d]/g, ""), 10) || 0
          : 0)

      const stipendMatch = filters.stipendRange.some((range) => {
        if (range === "unpaid") return !isPaid || stipendAmount === 0
        if (range === "low") return isPaid && stipendAmount > 0 && stipendAmount <= 5000
        if (range === "medium") return isPaid && stipendAmount > 5000 && stipendAmount <= 10000
        if (range === "high") return isPaid && stipendAmount > 10000
        return false
      })
      if (!stipendMatch) return false
    }

    // 2. Filter by skills
    if (filters.skills && filters.skills.length > 0) {
      const skillMatch = filters.skills.some((filterSkill) =>
        (internship.requiredSkills ?? []).some(
          (reqSkill) =>
            reqSkill.toLowerCase().includes(filterSkill.toLowerCase()) ||
            filterSkill.toLowerCase().includes(reqSkill.toLowerCase()),
        ),
      )
      if (!skillMatch) return false
    }

    // 3a. Filter by work mode (remote, onsite, hybrid)
    if (filters.workMode && filters.workMode.length > 0) {
      const modeMatch = filters.workMode.some((m) =>
        (internship.workMode ?? internship.type ?? "").toLowerCase() === m.toLowerCase(),
      )
      if (!modeMatch) return false
    }

    // 3b. Filter by work schedule (full_time, part_time)
    const activeSchedules = filters.workSchedule?.length
      ? filters.workSchedule
      : filters.mode ?? []

    if (activeSchedules.length > 0) {
      const scheduleMatch = activeSchedules.some((s) => {
        const lower = s.toLowerCase()
        if (lower === "parttime" || lower === "part_time") {
          return internship.workSchedule === "part_time"
        }
        if (lower === "fulltime" || lower === "full_time") {
          return internship.workSchedule === "full_time"
        }
        // WorkMode fallback compatibility if legacy filters.mode passed "remote"/"hybrid"
        const currentMode = (internship.workMode ?? internship.type ?? "").toLowerCase()
        return currentMode.includes(lower.replace("-", ""))
      })
      if (!scheduleMatch) return false
    }

    // 4. Filter by organization type
    if (filters.orgType && filters.orgType.length > 0) {
      const orgMatch = filters.orgType.some((targetOrg) => {
        const orgType = internship.organizationType?.toLowerCase() || ""
        if (targetOrg === "startup") return orgType === "startup"
        if (targetOrg === "mnc") return orgType === "corporate"
        if (targetOrg === "ngo") return orgType === "ngo" || orgType === "government"
        return orgType === targetOrg.toLowerCase()
      })
      if (!orgMatch) return false
    }

    // 5. Filter by eligibility / academic years
    if (filters.eligibility && filters.eligibility.length > 0) {
      const eligibilityMatch = filters.eligibility.some((targetYear) => {
        const allowedYears = internship.eligibleAcademicYears
        if (!allowedYears || allowedYears.length === 0) return true
        if (allowedYears.includes("Any")) return true

        if (targetYear === "firstYear") return allowedYears.includes("1st Year")
        if (targetYear === "secondYear") return allowedYears.includes("2nd Year")
        if (targetYear === "finalYear") return allowedYears.includes("Final Year")
        if (targetYear === "freshGraduates") return allowedYears.includes("Fresh Graduate")
        return true
      })
      if (!eligibilityMatch) return false
    }

    return true
  })

  const sortedRecommendations = [...filteredRecommendations].sort((a, b) => {
    if (!filters || filters.sortBy === "relevance") {
      return b.score - a.score
    }

    switch (filters.sortBy) {
      case "stipend": {
        const aAmount =
          a.compensation?.amount ??
          (a.stipend ? Number.parseInt(a.stipend.replace(/[^\d]/g, ""), 10) || 0 : 0)
        const bAmount =
          b.compensation?.amount ??
          (b.stipend ? Number.parseInt(b.stipend.replace(/[^\d]/g, ""), 10) || 0 : 0)
        return bAmount - aAmount
      }
      case "duration":
        return (a.duration ?? "").localeCompare(b.duration ?? "")
      case "location":
        return (a.location ?? "").localeCompare(b.location ?? "")
      case "recent":
        return b.id.localeCompare(a.id)
      default:
        return b.score - a.score
    }
  })

  if (loading) {
    return (
      <div className="w-full max-w-2xl mx-auto px-4">
        <div className="text-center py-12">
          <div className="inline-flex items-center gap-3 text-blue-600 mb-4">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-current border-t-transparent" />
            <Sparkles className="h-6 w-6 animate-pulse" />
          </div>
          <p className="text-lg font-medium text-muted-foreground">{t.loading}</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="w-full max-w-2xl mx-auto px-4">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    )
  }

  if (sortedRecommendations.length === 0) {
    return (
      <div className="w-full max-w-2xl mx-auto px-4">
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-lg font-medium text-gray-600">{t.noResults}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-2xl mx-auto px-4">
      <div className="mb-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Sparkles className="h-5 w-5 text-blue-600" />
          <h2 className="text-xl font-semibold text-balance">{t.topMatches}</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          {sortedRecommendations.length} {sortedRecommendations.length === 1 ? t.match : `${t.match}es`} found
        </p>
      </div>

      <div className="space-y-4">
        {sortedRecommendations.map((internship) => (
          <InternshipCard
            key={internship.id}
            internship={internship}
            onApply={onApply}
            onToggleBookmark={onToggleBookmark}
          />
        ))}
      </div>
    </div>
  )
}
