'use server'

import { prisma } from '@/lib/db'
import { requireStudent } from './index'
import { isSafeHttpsUrl } from '@/features/internships/utils/url'

/**
 * Records a student's external application redirect activity with an immutable snapshot
 * of the internship title, organization, and URL so historical activity survives even if
 * the internship is later updated, archived, or deleted.
 */
export async function trackExternalApplicationAction(internshipId: string): Promise<{
  success: boolean
  activityId?: string
  applicationUrl?: string
  error?: string
}> {
  try {
    const { studentProfile } = await requireStudent()

    const internship = await prisma.internship.findUnique({
      where: { id: internshipId },
    })

    if (!internship || internship.status !== 'active') {
      return { success: false, error: 'Internship is no longer active or available.' }
    }

    if (!isSafeHttpsUrl(internship.applicationUrl)) {
      return {
        success: false,
        error: 'Official external application URL is missing or invalid.',
      }
    }

    const activity = await prisma.applicationActivity.create({
      data: {
        studentProfileId: studentProfile.id,
        internshipId: internship.id,
        snapshotTitle: internship.title,
        snapshotOrganization: internship.organization,
        snapshotUrl: internship.applicationUrl!,
        status: 'REDIRECTED',
      },
    })

    return {
      success: true,
      activityId: activity.id,
      applicationUrl: internship.applicationUrl!,
    }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

/**
 * Retrieves the authenticated student's historical external application activity.
 */
export async function getStudentApplicationActivityAction() {
  try {
    const { studentProfile } = await requireStudent()

    const activities = await prisma.applicationActivity.findMany({
      where: { studentProfileId: studentProfile.id },
      include: {
        internship: {
          select: {
            id: true,
            status: true,
            applicationDeadline: true,
            verificationStatus: true,
          },
        },
      },
      orderBy: { appliedAt: 'desc' },
    })

    return { success: true, activities }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}
