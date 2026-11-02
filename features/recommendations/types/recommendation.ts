import type { Internship } from "@/features/internships/types/internship"

export interface RecommendationProfile {
  education: string
  skills: string
  interest: string
  location: string
}

// Backward-compatible alias for existing recommendation consumers
export type UserProfile = RecommendationProfile

export interface ScoredInternship extends Internship {
  score: number
  matchReasons: string[]
}
