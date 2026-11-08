'use server'

import { getSession } from '@/features/authentication/lib/session'
import {
  getStudentProfileByUserId,
  updateStudentProfile,
  updateAcademicProfile,
  updateStudentPreferences,
  setStudentSkills,
  setStudentInterests,
  toggleSavedInternship,
  getSavedInternships,
  adaptStudentProfileToRecommendationProfile,
  type UpdateProfileInput,
  type UpdateAcademicInput,
  type UpdatePreferencesInput,
  type FullStudentProfile,
} from '../lib/profile'
import type { StudentRecommendationProfile } from '@/features/recommendations/types'

export async function requireStudent(): Promise<{
  userId: string
  studentProfile: FullStudentProfile
}> {
  const session = await getSession()

  if (!session || !session.user) {
    throw new Error('Unauthorized: Authentication required')
  }

  if (session.user.role !== 'STUDENT') {
    throw new Error('Forbidden: Student account required')
  }

  if (!session.user.isActive) {
    throw new Error('Forbidden: Account has been deactivated')
  }

  const profile = await getStudentProfileByUserId(session.user.id)
  if (!profile) {
    throw new Error('Profile not found: Student record does not exist')
  }

  return { userId: session.user.id, studentProfile: profile }
}

export async function updateStudentProfileAction(
  data: UpdateProfileInput
): Promise<{ success: boolean; error?: string }> {
  try {
    const { userId } = await requireStudent()
    await updateStudentProfile(userId, data)
    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

export async function updateAcademicProfileAction(
  data: UpdateAcademicInput
): Promise<{ success: boolean; error?: string }> {
  try {
    const { studentProfile } = await requireStudent()
    await updateAcademicProfile(studentProfile.id, data)
    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

export async function updateStudentPreferencesAction(
  data: UpdatePreferencesInput
): Promise<{ success: boolean; error?: string }> {
  try {
    const { studentProfile } = await requireStudent()
    await updateStudentPreferences(studentProfile.id, data)
    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

export async function updateStudentSkillsAction(
  skills: string[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const { studentProfile } = await requireStudent()
    await setStudentSkills(studentProfile.id, skills)
    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

export async function updateStudentInterestsAction(
  interests: string[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const { studentProfile } = await requireStudent()
    await setStudentInterests(studentProfile.id, interests)
    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

export async function toggleSaveInternshipAction(
  internshipId: string
): Promise<{ success: boolean; saved?: boolean; error?: string }> {
  try {
    const { studentProfile } = await requireStudent()
    const result = await toggleSavedInternship(studentProfile.id, internshipId)
    return { success: true, saved: result.saved }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

export async function getSavedInternshipsAction() {
  try {
    const { studentProfile } = await requireStudent()
    const saved = await getSavedInternships(studentProfile.id)
    return { success: true, data: saved }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

export async function getStudentRecommendationProfileAction(): Promise<{
  success: boolean
  profile?: StudentRecommendationProfile
  error?: string
}> {
  try {
    const { studentProfile } = await requireStudent()
    const adapted = adaptStudentProfileToRecommendationProfile(studentProfile)
    return { success: true, profile: adapted }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}
