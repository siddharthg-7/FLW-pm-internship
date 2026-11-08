"use client"

import { useState } from "react"
import type { RecommendationProfile, ScoredInternship } from "@/features/recommendations/types"
import { getRecommendationsAction } from "@/features/internships/actions"
import { toggleSaveInternshipAction } from "@/features/student/actions"
import { toast } from "sonner"

export type EnrichedScoredInternship = ScoredInternship & { isSaved?: boolean }

export function useRecommendations() {
  const [recommendations, setRecommendations] = useState<EnrichedScoredInternship[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  const getRecommendations = async (profile?: RecommendationProfile) => {
    setLoading(true)
    setError(null)

    try {
      const result = await getRecommendationsAction(profile)

      if (!result.success || !result.data) {
        throw new Error(result.error || "Failed to retrieve opportunities from the database.")
      }

      setRecommendations(result.data)
      setIsAuthenticated(Boolean(result.isAuthenticated))
    } catch (err) {
      const msg = (err as Error).message || "Failed to get recommendations. Please try again."
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleBookmark = async (internshipId: string): Promise<boolean> => {
    try {
      const result = await toggleSaveInternshipAction(internshipId)

      if (!result.success) {
        if (result.error?.includes("Authentication required") || result.error?.includes("Unauthorized")) {
          toast.error("Please sign in as a student to save and bookmark internships.", {
            action: {
              label: "Sign In",
              onClick: () => (window.location.href = `/login?redirect=/`),
            },
          })
        } else {
          toast.error(result.error || "Unable to save bookmark.")
        }
        return false
      }

      // Optimistically update local recommendation item isSaved
      setRecommendations((prev) =>
        prev.map((item) =>
          item.id === internshipId ? { ...item, isSaved: result.saved } : item
        )
      )

      if (result.saved) {
        toast.success("Opportunity saved to your bookmarks!")
      } else {
        toast.info("Bookmark removed.")
      }

      return Boolean(result.saved)
    } catch {
      toast.error("An error occurred while updating bookmarks.")
      return false
    }
  }

  const clearRecommendations = () => {
    setRecommendations([])
    setError(null)
  }

  return {
    recommendations,
    loading,
    error,
    isAuthenticated,
    getRecommendations,
    clearRecommendations,
    handleToggleBookmark,
  }
}
