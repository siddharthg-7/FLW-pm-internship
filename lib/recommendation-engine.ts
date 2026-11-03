import { internships } from "./internship-data"
import type {
  RecommendationProfile,
  ScoredInternship,
  StudentRecommendationProfile,
} from "@/features/recommendations/types"
import { RecommendationService } from "@/features/recommendations/services/recommendation-service"

export class RecommendationEngine {
  /**
   * Deterministic recommendation entrypoint.
   * Delegates to the modular RecommendationService.
   */
  static getRecommendations(
    profile: StudentRecommendationProfile | RecommendationProfile,
    limit = 5,
  ): ScoredInternship[] {
    return RecommendationService.getAllRankedRecommendations(
      profile,
      internships,
      { limit },
    )
  }

  /**
   * Asynchronous entrypoint for hook consumers.
   * Executes deterministically without artificial network delay.
   */
  static async simulateAPICall(
    profile: StudentRecommendationProfile | RecommendationProfile,
  ): Promise<ScoredInternship[]> {
    return this.getRecommendations(profile)
  }
}
