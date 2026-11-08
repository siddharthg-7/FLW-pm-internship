"use client"

import { useState, useEffect } from "react"
import { InternshipCard } from "./internship-card"
import { useLanguage } from "@/hooks/use-language"
import type { ScoredInternship } from "@/features/recommendations/types"
import type { InternshipFilterState } from "@/features/internships/types"
import { AlertCircle, Sparkles, Search, X, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

interface ResultsSectionProps {
  recommendations: (ScoredInternship & { isSaved?: boolean })[]
  loading: boolean
  error: string | null
  onApply: (internshipId: string) => void
  onToggleBookmark?: (internshipId: string) => void
  filters?: InternshipFilterState
  onFiltersChange?: (filters: InternshipFilterState) => void
}

export function ResultsSection({
  recommendations,
  loading,
  error,
  onApply,
  onToggleBookmark,
  filters,
  onFiltersChange,
}: ResultsSectionProps) {
  const { t } = useLanguage()
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 6

  // 1. Multi-field filtering
  const filteredRecommendations = recommendations.filter((internship) => {
    if (!filters) return true

    // a. Keyword Search (title, org, desc, sector, location, skills)
    if (filters.searchQuery && filters.searchQuery.trim().length > 0) {
      const q = filters.searchQuery.trim().toLowerCase()
      const title = (internship.title || "").toLowerCase()
      const org = (internship.organization || "").toLowerCase()
      const desc = (internship.description || "").toLowerCase()
      const sector = (internship.sector || "").toLowerCase()
      const loc = (internship.location || "").toLowerCase()
      const skills = (internship.requiredSkills || []).map((s) => s.toLowerCase())

      const matchesSearch =
        title.includes(q) ||
        org.includes(q) ||
        desc.includes(q) ||
        sector.includes(q) ||
        loc.includes(q) ||
        skills.some((s) => s.includes(q))

      if (!matchesSearch) return false
    }

    // b. Location / State filter
    if (filters.location && filters.location.trim().length > 0) {
      const locTarget = filters.location.trim().toLowerCase()
      const loc = (internship.location || "").toLowerCase()
      if (!loc.includes(locTarget)) return false
    }

    // c. Active deadlines only
    if (filters.activeOnly) {
      if (internship.applicationDeadline) {
        const today = new Date().toISOString().split("T")[0]
        if (internship.applicationDeadline < today) return false
      }
    }

    // d. Verification Status
    if (filters.verificationStatus && filters.verificationStatus.length > 0) {
      const status = (internship.provenance?.verificationStatus || "unverified").toLowerCase()
      const matchesVerif = filters.verificationStatus.some((v) => v.toLowerCase() === status)
      if (!matchesVerif) return false
    }

    // e. Stipend range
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

    // f. Skills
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

    // g. Work mode
    if (filters.workMode && filters.workMode.length > 0) {
      const modeMatch = filters.workMode.some((m) =>
        (internship.workMode ?? internship.type ?? "").toLowerCase() === m.toLowerCase(),
      )
      if (!modeMatch) return false
    }

    // h. Work schedule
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
        const currentMode = (internship.workMode ?? internship.type ?? "").toLowerCase()
        return currentMode.includes(lower.replace("-", ""))
      })
      if (!scheduleMatch) return false
    }

    // i. Organization type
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

    // j. Eligibility / Academic Years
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

  // 2. Sorting
  const sortedRecommendations = [...filteredRecommendations].sort((a, b) => {
    if (!filters || filters.sortBy === "relevance") {
      return (b.score || 0) - (a.score || 0)
    }

    switch (filters.sortBy) {
      case "deadline": {
        const dA = a.applicationDeadline || "9999-99-99"
        const dB = b.applicationDeadline || "9999-99-99"
        return dA.localeCompare(dB)
      }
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
        return (b.postedAt || b.id).localeCompare(a.postedAt || a.id)
      default:
        return (b.score || 0) - (a.score || 0)
    }
  })

  // Reset pagination when filter criteria changes
  useEffect(() => {
    setCurrentPage(1)
  }, [filters, recommendations.length])

  // Pagination bounds
  const totalPages = Math.max(1, Math.ceil(sortedRecommendations.length / pageSize))
  const pagedRecommendations = sortedRecommendations.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  )

  // Chip removal helpers
  const removeFilterValue = (key: keyof InternshipFilterState, value?: string) => {
    if (!filters || !onFiltersChange) return
    if (value && Array.isArray(filters[key])) {
      const arr = (filters[key] as string[]).filter((v) => v !== value)
      onFiltersChange({ ...filters, [key]: arr })
    } else {
      onFiltersChange({ ...filters, [key]: Array.isArray(filters[key]) ? [] : "" })
    }
  }

  const handleClearAll = () => {
    if (!onFiltersChange) return
    onFiltersChange({
      searchQuery: "",
      stipendRange: [],
      skills: [],
      workMode: [],
      workSchedule: [],
      mode: [],
      orgType: [],
      eligibility: [],
      verificationStatus: [],
      location: "",
      activeOnly: false,
      sortBy: "relevance",
    })
  }

  // Active filter chip descriptors
  const activeChips: { label: string; onRemove: () => void }[] = []
  if (filters?.searchQuery) {
    activeChips.push({
      label: `"${filters.searchQuery}"`,
      onRemove: () => removeFilterValue("searchQuery"),
    })
  }
  if (filters?.location) {
    activeChips.push({
      label: `Location: ${filters.location}`,
      onRemove: () => removeFilterValue("location"),
    })
  }
  if (filters?.activeOnly) {
    activeChips.push({
      label: "Upcoming Deadlines Only",
      onRemove: () => removeFilterValue("activeOnly"),
    })
  }
  filters?.workMode?.forEach((m) => {
    activeChips.push({
      label: `Mode: ${m}`,
      onRemove: () => removeFilterValue("workMode", m),
    })
  })
  filters?.workSchedule?.forEach((s) => {
    activeChips.push({
      label: `Schedule: ${s.replace("_", " ")}`,
      onRemove: () => removeFilterValue("workSchedule", s),
    })
  })
  filters?.orgType?.forEach((o) => {
    activeChips.push({
      label: `Org: ${o}`,
      onRemove: () => removeFilterValue("orgType", o),
    })
  })
  filters?.verificationStatus?.forEach((v) => {
    activeChips.push({
      label: `Audit: ${v.replace(/_/g, " ")}`,
      onRemove: () => removeFilterValue("verificationStatus", v),
    })
  })
  filters?.stipendRange?.forEach((sr) => {
    activeChips.push({
      label: `Stipend: ${sr}`,
      onRemove: () => removeFilterValue("stipendRange", sr),
    })
  })
  filters?.skills?.forEach((sk) => {
    activeChips.push({
      label: `Skill: ${sk}`,
      onRemove: () => removeFilterValue("skills", sk),
    })
  })

  if (loading) {
    return (
      <div className="w-full max-w-3xl mx-auto px-4">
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
      <div className="w-full max-w-3xl mx-auto px-4">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="w-full max-w-3xl mx-auto px-4 space-y-4">
      {/* Search Input Box */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search opportunities by title, organization, skill, or location..."
          value={filters?.searchQuery || ""}
          onChange={(e) => {
            if (onFiltersChange && filters) {
              onFiltersChange({ ...filters, searchQuery: e.target.value })
            }
          }}
          className="pl-10 pr-4 h-11 bg-white border-gray-300 shadow-sm text-sm"
        />
      </div>

      {/* Active Filter Chips & Clear Action */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-xs text-muted-foreground mr-1">Active Filters:</span>
          {activeChips.map((chip, idx) => (
            <Badge
              key={idx}
              variant="secondary"
              className="text-xs bg-blue-50 text-blue-800 border-blue-200 gap-1 pr-1.5 py-0.5"
            >
              <span>{chip.label}</span>
              <button
                onClick={chip.onRemove}
                className="hover:bg-blue-200 rounded p-0.5"
                title="Remove filter"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearAll}
            className="h-6 px-2 text-xs text-blue-600 hover:text-blue-800"
          >
            Clear All
          </Button>
        </div>
      )}

      {/* Results Header Count */}
      <div className="flex items-center justify-between pt-2 pb-1 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-blue-600" />
          <h2 className="text-base font-semibold text-gray-900">{t.topMatches}</h2>
        </div>
        <p className="text-xs text-muted-foreground">
          Showing {sortedRecommendations.length}{" "}
          {sortedRecommendations.length === 1 ? "opportunity" : "opportunities"}
          {recommendations.length !== sortedRecommendations.length && ` (of ${recommendations.length} total)`}
        </p>
      </div>

      {/* Empty State */}
      {sortedRecommendations.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-10 text-center shadow-sm">
          <AlertCircle className="h-10 w-10 text-gray-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-gray-900 mb-1">
            No matching opportunities found
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mb-4">
            None of the available database opportunities matched your selected filters and search query.
          </p>
          {activeChips.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearAll}
              className="gap-1.5 text-xs text-blue-600 border-blue-200 hover:bg-blue-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All Filters
            </Button>
          )}
        </div>
      ) : (
        /* Opportunity Listings */
        <div className="space-y-4">
          {pagedRecommendations.map((internship) => (
            <InternshipCard
              key={internship.id}
              internship={internship}
              onApply={onApply}
              onToggleBookmark={onToggleBookmark}
            />
          ))}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-gray-200">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="gap-1 text-xs"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </Button>

              <span className="text-xs text-muted-foreground font-medium">
                Page {currentPage} of {totalPages}
              </span>

              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="gap-1 text-xs"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
