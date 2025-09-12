"use client"

import { useState } from "react"
import { RecommendationEngine } from "@/lib/recommendation-engine"
import type { Internship } from "@/lib/internship-data"

interface UserProfile {
  education: string
  skills: string
  interest: string
  location: string
}

interface ScoredInternship extends Internship {
  score: number
  matchReasons: string[]
}

export function useRecommendations() {
  const [recommendations, setRecommendations] = useState<ScoredInternship[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const getRecommendations = async (profile: UserProfile) => {
    setLoading(true)
    setError(null)

    try {
      const results = await RecommendationEngine.simulateAPICall(profile)
      setRecommendations(results)
    } catch (err) {
      setError("Failed to get recommendations. Please try again.")
      console.error("Recommendation error:", err)
    } finally {
      setLoading(false)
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
    getRecommendations,
    clearRecommendations,
  }
}
