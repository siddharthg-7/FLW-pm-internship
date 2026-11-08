import { describe, it, expect, beforeEach, vi } from 'vitest'
import { prisma } from '@/lib/db'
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
} from '../lib/profile'
import {
  requireStudent,
  updateStudentProfileAction,
  updateAcademicProfileAction,
  updateStudentPreferencesAction,
  updateStudentSkillsAction,
  updateStudentInterestsAction,
  getStudentRecommendationProfileAction,
} from '../actions'
import { createSession } from '@/features/authentication/lib/session'
import { RecommendationService } from '@/features/recommendations/services/recommendation-service'
import type { Internship as EngineInternship } from '@/features/internships/types/internship'

// Mock next/headers
let mockCookieStore: Map<string, string> = new Map()

vi.mock('next/headers', () => ({
  cookies: () => ({
    get: (name: string) => {
      const val = mockCookieStore.get(name)
      return val ? { name, value: val } : undefined
    },
    set: (name: string, value: string) => {
      mockCookieStore.set(name, value)
    },
    delete: (name: string) => {
      mockCookieStore.delete(name)
    },
  }),
}))

describe('Phase 5: Student Profile & Persistence Integration', () => {
  beforeEach(async () => {
    mockCookieStore.clear()
    await prisma.savedInternship.deleteMany()
    await prisma.studentInterest.deleteMany()
    await prisma.studentSkill.deleteMany()
    await prisma.studentPreferredLocation.deleteMany()
    await prisma.studentPreferredWorkMode.deleteMany()
    await prisma.studentPreferredWorkSchedule.deleteMany()
    await prisma.studentPreference.deleteMany()
    await prisma.academicProfile.deleteMany()
    await prisma.studentProfile.deleteMany()
    await prisma.session.deleteMany()
    await prisma.user.deleteMany()
    await prisma.internshipMandatoryEducation.deleteMany()
    await prisma.internshipPreferredEducation.deleteMany()
    await prisma.internshipSkill.deleteMany()
    await prisma.internshipAcademicYear.deleteMany()
    await prisma.internship.deleteMany()
  })

  async function createTestStudent(email = 'test.student@example.com') {
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: 'dummy-hash',
        role: 'STUDENT',
        isActive: true,
      },
    })

    const profile = await prisma.studentProfile.create({
      data: {
        userId: user.id,
        fullName: 'Test Student',
        city: 'New Delhi',
        state: 'Delhi',
        academic: {
          create: {
            collegeName: 'IIT Delhi',
            degree: 'B.Tech',
            specialization: 'Computer Science',
            currentYear: '3rd Year',
            academicScoreValue: 8.8,
            academicScoreType: 'CGPA',
            academicScoreScale: 10,
          },
        },
      },
    })

    return { user, profile }
  }

  async function createTestInternship(id = 'test-int-1', title = 'Software Engineering Intern') {
    return prisma.internship.create({
      data: {
        id,
        title,
        organization: 'Tech Corp',
        organizationType: 'CORPORATE',
        description: 'Building modern web applications.',
        sector: 'Information Technology',
        workMode: 'REMOTE',
        duration: '3 months',
        stipendAmount: 25000,
        stipendCurrency: 'INR',
        stipendPeriod: 'month',
        isPaid: true,
        sourceOrganization: 'Tech Careers',
        sourceType: 'API',
        verificationStatus: 'INDEPENDENTLY_VERIFIED',
      },
    })
  }

  it('fetches complete student profile graph by userId', async () => {
    const { user } = await createTestStudent()

    const fullProfile = await getStudentProfileByUserId(user.id)
    expect(fullProfile).not.toBeNull()
    expect(fullProfile?.fullName).toBe('Test Student')
    expect(fullProfile?.academic?.degree).toBe('B.Tech')
    expect(fullProfile?.academic?.collegeName).toBe('IIT Delhi')
    expect(fullProfile?.skills).toEqual([])
    expect(fullProfile?.interests).toEqual([])
  })

  it('updates basic profile, academic profile, and preferences', async () => {
    const { user, profile } = await createTestStudent()

    // 1. Update basic profile
    const updatedProfile = await updateStudentProfile(user.id, {
      fullName: 'Ananya Verma',
      contactNumber: '+91 9876543210',
      city: 'Bengaluru',
      state: 'Karnataka',
    })
    expect(updatedProfile.fullName).toBe('Ananya Verma')
    expect(updatedProfile.city).toBe('Bengaluru')

    // 2. Update academic profile
    const updatedAcademic = await updateAcademicProfile(profile.id, {
      degree: 'M.Tech',
      currentYear: '1st Year',
      academicScoreValue: 9.1,
    })
    expect(updatedAcademic.degree).toBe('M.Tech')
    expect(updatedAcademic.academicScoreValue).toBe(9.1)

    // 3. Upsert preferences with child relations
    const preferences = await updateStudentPreferences(profile.id, {
      preferredWorkModes: ['REMOTE', 'HYBRID'],
      preferredLocations: ['Bengaluru', 'Delhi'],
      expectedMinStipend: 30000,
    })
    expect(preferences.preferredWorkModes.length).toBe(2)
    expect(preferences.preferredLocations.length).toBe(2)
    expect(preferences.expectedMinStipend).toBe(30000)
  })

  it('atomically sets skills and interests with deduplication and trimming', async () => {
    const { profile } = await createTestStudent()

    // Set skills
    const rawSkills = ['  React ', 'Node.js', 'React', ' TypeScript  ', '']
    const skills = await setStudentSkills(profile.id, rawSkills)
    expect(skills.length).toBe(3)
    const skillNames = skills.map((s) => s.skillName).sort()
    expect(skillNames).toEqual(['Node.js', 'React', 'TypeScript'])

    // Replace skills atomically
    const newSkills = await setStudentSkills(profile.id, ['Python', 'SQL'])
    expect(newSkills.length).toBe(2)
    expect(newSkills.map((s) => s.skillName).sort()).toEqual(['Python', 'SQL'])

    // Set interests
    const interests = await setStudentInterests(profile.id, [' Fintech ', 'Healthcare', 'Fintech'])
    expect(interests.length).toBe(2)
    expect(interests.map((i) => i.sectorName).sort()).toEqual(['Fintech', 'Healthcare'])
  })

  it('toggles saved internships and retrieves saved listings', async () => {
    const { profile } = await createTestStudent()
    const internship = await createTestInternship()

    // 1. First toggle saves
    const toggle1 = await toggleSavedInternship(profile.id, internship.id)
    expect(toggle1.saved).toBe(true)

    let saved = await getSavedInternships(profile.id)
    expect(saved.length).toBe(1)
    expect(saved[0].id).toBe(internship.id)

    // 2. Second toggle unsaves
    const toggle2 = await toggleSavedInternship(profile.id, internship.id)
    expect(toggle2.saved).toBe(false)

    saved = await getSavedInternships(profile.id)
    expect(saved.length).toBe(0)
  })

  it('adapts student database profile to recommendation profile and scores successfully', async () => {
    const { user, profile } = await createTestStudent()
    await setStudentSkills(profile.id, ['TypeScript', 'React', 'Next.js'])
    await setStudentInterests(profile.id, ['Information Technology'])
    await updateStudentPreferences(profile.id, { preferredLocations: ['Remote'] })

    const fullProfile = await getStudentProfileByUserId(user.id)
    expect(fullProfile).not.toBeNull()

    const recommendationProfile = adaptStudentProfileToRecommendationProfile(fullProfile!)
    expect(recommendationProfile.education).toBe('B.Tech')
    expect(recommendationProfile.skills).toEqual(['Next.js', 'React', 'TypeScript'])
    expect(recommendationProfile.interests).toEqual(['Information Technology'])
    expect(recommendationProfile.location).toBe('Remote')

    // Feed adapted profile directly to existing recommendation engine
    const testInternship: EngineInternship = {
      id: 'eng-1',
      title: 'Full Stack Engineer Intern',
      organization: 'Tech Labs',
      organizationType: 'corporate',
      description: 'Building cloud apps with TypeScript and React.',
      location: 'Remote',
      workMode: 'remote',
      engagementType: 'internship',
      workSchedule: 'full_time',
      duration: '3 months',
      requiredSkills: ['TypeScript', 'React'],
      mandatoryEducation: ['B.Tech'],
      sector: 'Information Technology',
      status: 'active',
      provenance: {
        sourceOrganization: 'Tech Labs Careers',
        sourceType: 'official_organization',
        verificationStatus: 'independently_verified',
      },
    }

    const recResult = RecommendationService.getRecommendations(recommendationProfile, [testInternship])
    expect(recResult.eligible.length).toBe(1)
    expect(recResult.eligible[0].id).toBe('eng-1')
    expect(recResult.eligible[0].score).toBeGreaterThan(70)
  })

  it('cascades deletion cleanly when User is deleted', async () => {
    const { user, profile } = await createTestStudent()
    const internship = await createTestInternship()

    await updateStudentPreferences(profile.id, { preferredWorkModes: ['REMOTE'] })
    await setStudentSkills(profile.id, ['Python'])
    await setStudentInterests(profile.id, ['AI'])
    await toggleSavedInternship(profile.id, internship.id)

    // Delete User
    await prisma.user.delete({ where: { id: user.id } })

    // Verify all child relations are cascaded
    expect(await prisma.studentProfile.findUnique({ where: { id: profile.id } })).toBeNull()
    expect(await prisma.academicProfile.findFirst({ where: { studentProfileId: profile.id } })).toBeNull()
    expect(await prisma.studentPreference.findFirst({ where: { studentProfileId: profile.id } })).toBeNull()
    expect(await prisma.studentPreferredWorkMode.findMany()).toHaveLength(0)
    expect(await prisma.studentSkill.findMany({ where: { studentProfileId: profile.id } })).toHaveLength(0)
    expect(await prisma.studentInterest.findMany({ where: { studentProfileId: profile.id } })).toHaveLength(0)
    expect(await prisma.savedInternship.findMany({ where: { studentProfileId: profile.id } })).toHaveLength(0)
  })

  it('enforces requireStudent security guard on student actions', async () => {
    // 1. Unauthenticated throws
    await expect(requireStudent()).rejects.toThrow('Unauthorized: Authentication required')

    // 2. Admin cannot access student actions
    const adminUser = await prisma.user.create({
      data: {
        email: 'admin@platform.internal',
        passwordHash: 'dummy',
        role: 'ADMIN',
        isActive: true,
      },
    })
    const adminSession = await createSession(adminUser.id)
    mockCookieStore.set('flw-session', adminSession.rawToken)

    await expect(requireStudent()).rejects.toThrow('Forbidden: Student account required')

    // 3. Valid student succeeds
    const { user } = await createTestStudent('loggedinstudent@example.com')
    const studentSession = await createSession(user.id)
    mockCookieStore.set('flw-session', studentSession.rawToken)

    const authenticatedStudent = await requireStudent()
    expect(authenticatedStudent.userId).toBe(user.id)

    // 4. Test Student Actions with logged in session
    const updateRes = await updateStudentProfileAction({ fullName: 'Updated Student Name' })
    expect(updateRes.success).toBe(true)

    const skillsRes = await updateStudentSkillsAction(['Rust', 'WebAssembly'])
    expect(skillsRes.success).toBe(true)

    const recProfileRes = await getStudentRecommendationProfileAction()
    expect(recProfileRes.success).toBe(true)
    expect(recProfileRes.profile?.skills).toEqual(['Rust', 'WebAssembly'])
  })
})
