import { type Internship, internships } from "./internship-data"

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

export class RecommendationEngine {
  private static calculateScore(internship: Internship, profile: UserProfile): { score: number; reasons: string[] } {
    let score = 0
    const reasons: string[] = []

    // Education match (highest priority - 40 points)
    if (internship.requiredEducation.includes(profile.education)) {
      score += 40
      reasons.push("Education Match")
    } else if (internship.requiredEducation.includes("Any Graduate")) {
      score += 25
      reasons.push("General Education Fit")
    }

    // Skills match (high priority - 30 points)
    if (internship.requiredSkills.includes(profile.skills)) {
      score += 30
      reasons.push("Skill Match")
    }

    // Sector interest match (medium priority - 20 points)
    if (internship.sector === profile.interest) {
      score += 20
      reasons.push("Sector Interest")
    }

    // Location preference (lower priority - 10 points)
    if (internship.location === profile.location) {
      score += 10
      reasons.push("Location Match")
    } else if (internship.type === "remote") {
      score += 8
      reasons.push("Remote Flexibility")
    } else if (internship.type === "hybrid") {
      score += 5
      reasons.push("Hybrid Option")
    }

    // Bonus points for multiple skill matches
    const skillMatches = internship.requiredSkills.filter(
      (skill) =>
        skill.toLowerCase().includes(profile.skills.toLowerCase()) ||
        profile.skills.toLowerCase().includes(skill.toLowerCase()),
    ).length

    if (skillMatches > 1) {
      score += skillMatches * 5
      reasons.push("Multiple Skills")
    }

    // Diversity bonus - prefer different organizations
    score += Math.random() * 5 // Small randomization for diversity

    return { score, reasons }
  }

  static getRecommendations(profile: UserProfile, limit = 5): ScoredInternship[] {
    const scoredInternships: ScoredInternship[] = internships.map((internship) => {
      const { score, reasons } = this.calculateScore(internship, profile)
      return {
        ...internship,
        score,
        matchReasons: reasons,
      }
    })

    // Sort by score (descending) and return top matches
    return scoredInternships
      .sort((a, b) => b.score - a.score)
      .filter((internship) => internship.score > 15) // Minimum threshold
      .slice(0, limit)
  }

  static async simulateAPICall(profile: UserProfile): Promise<ScoredInternship[]> {
    // Simulate API delay for realistic UX
    await new Promise((resolve) => setTimeout(resolve, 1500))
    return this.getRecommendations(profile)
  }
}
