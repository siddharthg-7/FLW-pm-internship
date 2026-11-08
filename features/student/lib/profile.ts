import { prisma } from '@/lib/db'
import type {
  StudentProfile,
  AcademicProfile,
  StudentPreference,
  StudentPreferredLocation,
  StudentPreferredWorkMode,
  StudentPreferredWorkSchedule,
  StudentSkill,
  StudentInterest,
  SavedInternship,
  Internship,
  AcademicScoreType,
  WorkMode,
  WorkSchedule,
} from '@/lib/db'
import type { StudentRecommendationProfile } from '@/features/recommendations/types'
import { mapPrismaToDomainInternship } from '@/features/internships/services/internship-service'
import type { Internship as DomainInternship } from '@/features/internships/types/internship'

export type FullStudentProfile = StudentProfile & {
  academic: AcademicProfile | null
  preferences: (StudentPreference & {
    preferredLocations: StudentPreferredLocation[]
    preferredWorkModes: StudentPreferredWorkMode[]
    preferredWorkSchedules: StudentPreferredWorkSchedule[]
  }) | null
  skills: StudentSkill[]
  interests: StudentInterest[]
  savedInternships?: (SavedInternship & { internship: Internship })[]
}

export interface UpdateProfileInput {
  fullName?: string
  contactNumber?: string | null
  city?: string | null
  state?: string | null
}

export interface UpdateAcademicInput {
  collegeName?: string | null
  degree?: string | null
  specialization?: string | null
  currentYear?: string | null
  academicScoreValue?: number | null
  academicScoreType?: AcademicScoreType | null
  academicScoreScale?: number | null
}

export interface UpdatePreferencesInput {
  expectedMinStipend?: number | null
  preferredLocations?: string[]
  preferredWorkModes?: WorkMode[]
  preferredWorkSchedules?: WorkSchedule[]
}

export async function getStudentProfileByUserId(userId: string): Promise<FullStudentProfile | null> {
  if (!userId) return null

  return prisma.studentProfile.findUnique({
    where: { userId },
    include: {
      academic: true,
      preferences: {
        include: {
          preferredLocations: true,
          preferredWorkModes: true,
          preferredWorkSchedules: true,
        },
      },
      skills: true,
      interests: true,
      savedInternships: {
        include: {
          internship: true,
        },
      },
    },
  })
}

export async function updateStudentProfile(
  userId: string,
  data: UpdateProfileInput
): Promise<StudentProfile> {
  return prisma.studentProfile.update({
    where: { userId },
    data: {
      fullName: data.fullName,
      contactNumber: data.contactNumber,
      city: data.city,
      state: data.state,
    },
  })
}

export async function updateAcademicProfile(
  studentProfileId: string,
  data: UpdateAcademicInput
): Promise<AcademicProfile> {
  return prisma.academicProfile.upsert({
    where: { studentProfileId },
    update: {
      collegeName: data.collegeName,
      degree: data.degree,
      specialization: data.specialization,
      currentYear: data.currentYear,
      academicScoreValue: data.academicScoreValue,
      academicScoreType: data.academicScoreType,
      academicScoreScale: data.academicScoreScale,
    },
    create: {
      studentProfileId,
      collegeName: data.collegeName,
      degree: data.degree,
      specialization: data.specialization,
      currentYear: data.currentYear,
      academicScoreValue: data.academicScoreValue,
      academicScoreType: data.academicScoreType,
      academicScoreScale: data.academicScoreScale,
    },
  })
}

export async function updateStudentPreferences(
  studentProfileId: string,
  data: UpdatePreferencesInput
): Promise<
  StudentPreference & {
    preferredLocations: StudentPreferredLocation[]
    preferredWorkModes: StudentPreferredWorkMode[]
    preferredWorkSchedules: StudentPreferredWorkSchedule[]
  }
> {
  return prisma.$transaction(async (tx) => {
    const preference = await tx.studentPreference.upsert({
      where: { studentProfileId },
      update: {
        expectedMinStipend: data.expectedMinStipend,
      },
      create: {
        studentProfileId,
        expectedMinStipend: data.expectedMinStipend,
      },
    })

    if (data.preferredLocations !== undefined) {
      await tx.studentPreferredLocation.deleteMany({
        where: { preferenceId: preference.id },
      })
      const uniqueLocs = Array.from(
        new Set(data.preferredLocations.map((l) => l.trim()).filter((l) => l.length > 0))
      )
      if (uniqueLocs.length > 0) {
        await tx.studentPreferredLocation.createMany({
          data: uniqueLocs.map((locationName) => ({
            preferenceId: preference.id,
            locationName,
          })),
        })
      }
    }

    if (data.preferredWorkModes !== undefined) {
      await tx.studentPreferredWorkMode.deleteMany({
        where: { preferenceId: preference.id },
      })
      const uniqueModes = Array.from(new Set(data.preferredWorkModes))
      if (uniqueModes.length > 0) {
        await tx.studentPreferredWorkMode.createMany({
          data: uniqueModes.map((workMode) => ({
            preferenceId: preference.id,
            workMode,
          })),
        })
      }
    }

    if (data.preferredWorkSchedules !== undefined) {
      await tx.studentPreferredWorkSchedule.deleteMany({
        where: { preferenceId: preference.id },
      })
      const uniqueSchedules = Array.from(new Set(data.preferredWorkSchedules))
      if (uniqueSchedules.length > 0) {
        await tx.studentPreferredWorkSchedule.createMany({
          data: uniqueSchedules.map((workSchedule) => ({
            preferenceId: preference.id,
            workSchedule,
          })),
        })
      }
    }

    return tx.studentPreference.findUniqueOrThrow({
      where: { id: preference.id },
      include: {
        preferredLocations: true,
        preferredWorkModes: true,
        preferredWorkSchedules: true,
      },
    })
  })
}

export async function setStudentSkills(
  studentProfileId: string,
  skillNames: string[]
): Promise<StudentSkill[]> {
  const normalized = Array.from(
    new Set(
      skillNames
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
    )
  )

  await prisma.$transaction(async (tx) => {
    await tx.studentSkill.deleteMany({
      where: { studentProfileId },
    })

    if (normalized.length > 0) {
      await tx.studentSkill.createMany({
        data: normalized.map((skillName) => ({
          studentProfileId,
          skillName,
        })),
      })
    }
  })

  return prisma.studentSkill.findMany({
    where: { studentProfileId },
    orderBy: { skillName: 'asc' },
  })
}

export async function setStudentInterests(
  studentProfileId: string,
  sectorNames: string[]
): Promise<StudentInterest[]> {
  const normalized = Array.from(
    new Set(
      sectorNames
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
    )
  )

  await prisma.$transaction(async (tx) => {
    await tx.studentInterest.deleteMany({
      where: { studentProfileId },
    })

    if (normalized.length > 0) {
      await tx.studentInterest.createMany({
        data: normalized.map((sectorName) => ({
          studentProfileId,
          sectorName,
        })),
      })
    }
  })

  return prisma.studentInterest.findMany({
    where: { studentProfileId },
    orderBy: { sectorName: 'asc' },
  })
}

export async function toggleSavedInternship(
  studentProfileId: string,
  internshipId: string
): Promise<{ saved: boolean }> {
  const existing = await prisma.savedInternship.findUnique({
    where: {
      studentProfileId_internshipId: {
        studentProfileId,
        internshipId,
      },
    },
  })

  if (existing) {
    await prisma.savedInternship.delete({
      where: { id: existing.id },
    })
    return { saved: false }
  }

  await prisma.savedInternship.create({
    data: {
      studentProfileId,
      internshipId,
    },
  })
  return { saved: true }
}

export async function getSavedInternships(studentProfileId: string): Promise<DomainInternship[]> {
  const records = await prisma.savedInternship.findMany({
    where: { studentProfileId },
    include: {
      internship: {
        include: {
          mandatoryEducations: true,
          preferredEducations: true,
          requiredSkills: true,
          eligibleAcademicYears: true,
        },
      },
    },
    orderBy: { savedAt: 'desc' },
  })

  return records
    .filter((r) => Boolean(r.internship))
    .map((r) => mapPrismaToDomainInternship(r.internship))
}

/**
 * Bridges the database StudentProfile model to the canonical StudentRecommendationProfile
 * required by the deterministic recommendation scoring engine.
 */
export function adaptStudentProfileToRecommendationProfile(
  profile: FullStudentProfile
): StudentRecommendationProfile {
  const skills = profile.skills.map((s) => s.skillName)
  const interests = profile.interests.map((i) => i.sectorName)

  // Education: fallback degree or specialization
  const education =
    profile.academic?.degree ||
    profile.academic?.specialization ||
    undefined

  // Location: first preferred location or student residence city
  const location =
    profile.preferences?.preferredLocations?.[0]?.locationName ||
    profile.city ||
    undefined

  const currentYear = profile.academic?.currentYear || undefined
  const academicScore = profile.academic?.academicScoreValue ?? undefined

  return {
    education,
    skills,
    interests,
    location,
    academicScore,
    currentYear,
  }
}
