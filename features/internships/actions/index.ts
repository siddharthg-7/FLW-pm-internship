'use server'

import { getSession } from '@/features/authentication/lib/session'
import {
  getStudentProfileByUserId,
  adaptStudentProfileToRecommendationProfile,
} from '@/features/student/lib/profile'
import {
  getDatabaseInternships,
  getDatabaseInternshipById,
  getDatabaseScoredRecommendations,
  searchDatabaseInternships,
  type InternshipQueryFilter,
  type PaginatedInternshipsResult,
} from '../services/internship-service'
import type {
  RecommendationProfile,
  ScoredInternship,
  StudentRecommendationProfile,
} from '@/features/recommendations/types'
import type { Internship } from '../types/internship'
import { prisma } from '@/lib/db'

export interface OpportunitiesActionResult {
  success: boolean
  data?: Internship[]
  error?: string
}

export interface OpportunityDetailResult {
  success: boolean
  data?: Internship | null
  error?: string
}

export interface RecommendationsActionResult {
  success: boolean
  data?: (ScoredInternship & { isSaved?: boolean })[]
  isAuthenticated?: boolean
  error?: string
}

/**
 * Server Action: Fetches real opportunities from the database with active filters.
 */
export async function getOpportunitiesAction(
  filters?: InternshipQueryFilter
): Promise<OpportunitiesActionResult> {
  try {
    const data = await getDatabaseInternships(filters)
    return { success: true, data }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

export interface SearchOpportunitiesActionResult {
  success: boolean
  data?: PaginatedInternshipsResult
  error?: string
}

/**
 * Server Action: Executes a paginated database search with filters and sorting.
 */
export async function searchOpportunitiesAction(
  filters?: InternshipQueryFilter
): Promise<SearchOpportunitiesActionResult> {
  try {
    const data = await searchDatabaseInternships(filters)
    return { success: true, data }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Server Action: Fetches a single real opportunity by its ID.
 */
export async function getOpportunityByIdAction(
  id: string
): Promise<OpportunityDetailResult> {
  try {
    const data = await getDatabaseInternshipById(id)
    return { success: true, data }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Server Action: Generates deterministic recommendations against real database opportunities.
 * Reuses authenticated student profile when logged in, or form input when unauthenticated.
 */
export async function getRecommendationsAction(
  profileInput?: RecommendationProfile
): Promise<RecommendationsActionResult> {
  try {
    const session = await getSession()
    let profileToScore: StudentRecommendationProfile | RecommendationProfile =
      profileInput || { skills: [], interests: [] }
    let isAuthenticated = false
    let savedIds = new Set<string>()

    if (session?.user && session.user.role === 'STUDENT') {
      isAuthenticated = true
      const studentProfile = await getStudentProfileByUserId(session.user.id)
      if (studentProfile) {
        const adapted = adaptStudentProfileToRecommendationProfile(studentProfile)

        // If the user submitted new form inputs, merge them over persisted profile
        profileToScore = {
          ...adapted,
          education: profileInput?.education || adapted.education,
          skills:
            profileInput?.skills
              ? profileInput.skills.split(',').map((s) => s.trim()).filter(Boolean)
              : adapted.skills,
          interests: profileInput?.interest ? [profileInput.interest.trim()] : adapted.interests,
          location: profileInput?.location || adapted.location,
        }

        // Fetch student's existing saved internships
        const savedRecords = await prisma.savedInternship.findMany({
          where: { studentProfileId: studentProfile.id },
          select: { internshipId: true },
        })
        savedIds = new Set(savedRecords.map((r) => r.internshipId))
      }
    }

    const scored = await getDatabaseScoredRecommendations(profileToScore)

    // Augment with persistent saved status
    const augmented = scored.map((item) => ({
      ...item,
      isSaved: savedIds.has(item.id),
    }))

    return {
      success: true,
      data: augmented,
      isAuthenticated,
    }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}
