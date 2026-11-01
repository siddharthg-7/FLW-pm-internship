"use client"

import { InternshipCard } from "./internship-card"
import { useLanguage } from "@/hooks/use-language"
import type { Internship } from "@/lib/internship-data"
import { AlertCircle, Sparkles } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface ScoredInternship extends Internship {
  score: number
  matchReasons: string[]
}

interface FilterState {
  stipendRange: string[]
  skills: string[]
  mode: string[]
  orgType: string[]
  eligibility: string[]
  sortBy: string
}

interface ResultsSectionProps {
  recommendations: ScoredInternship[]
  loading: boolean
  error: string | null
  onApply: (internshipId: string) => void
  filters?: FilterState
}

export function ResultsSection({ recommendations, loading, error, onApply, filters }: ResultsSectionProps) {
  const { t } = useLanguage()

  const filteredRecommendations = recommendations.filter((internship) => {
    if (!filters) return true

    // Filter by stipend range
    if (filters.stipendRange.length > 0) {
      const stipendMatch = filters.stipendRange.some((range) => {
        if (range === "unpaid" && (!internship.stipend || internship.stipend === "Unpaid")) return true
        if (!internship.stipend) return false
        const stipendAmount = Number.parseInt(internship.stipend.replace(/[^\d]/g, "")) || 0
        if (range === "low" && internship.stipend.includes("₹") && stipendAmount <= 5000) return true
        if (
          range === "medium" &&
          internship.stipend.includes("₹") &&
          stipendAmount > 5000 &&
          stipendAmount <= 10000
        )
          return true
        if (range === "high" && internship.stipend.includes("₹") && stipendAmount > 10000) return true
        return false
      })
      if (!stipendMatch) return false
    }

    // Filter by skills
    if (filters.skills.length > 0) {
      const skillMatch = filters.skills.some((filterSkill) =>
        internship.requiredSkills.some(
          (reqSkill) =>
            reqSkill.toLowerCase().includes(filterSkill.toLowerCase()) ||
            filterSkill.toLowerCase().includes(reqSkill.toLowerCase()),
        ),
      )
      if (!skillMatch) return false
    }

    // Filter by mode
    if (filters.mode.length > 0) {
      const modeMatch = filters.mode.some((mode) =>
        internship.type.toLowerCase().includes(mode.toLowerCase().replace("-", "")),
      )
      if (!modeMatch) return false
    }

    return true
  })

  const sortedRecommendations = [...filteredRecommendations].sort((a, b) => {
    if (!filters || filters.sortBy === "relevance") {
      return b.score - a.score
    }

    switch (filters.sortBy) {
      case "stipend": {
        const aStipend =
          !a.stipend || a.stipend === "Unpaid" ? 0 : Number.parseInt(a.stipend.replace(/[^\d]/g, "")) || 0
        const bStipend =
          !b.stipend || b.stipend === "Unpaid" ? 0 : Number.parseInt(b.stipend.replace(/[^\d]/g, "")) || 0
        return bStipend - aStipend
      }
      case "duration":
        return a.duration.localeCompare(b.duration)
      case "location":
        return a.location.localeCompare(b.location)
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
          <InternshipCard key={internship.id} internship={internship} onApply={onApply} />
        ))}
      </div>
    </div>
  )
}
