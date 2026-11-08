'use server'

import { prisma } from '@/lib/db'
import { hashPassword, validatePasswordStrength } from '../lib/password'
import { createSession } from '../lib/session'
import { setSessionCookie } from '../lib/auth-cookie'
import { RegisterSchema, type RegisterInput } from '../schemas'

export type AuthActionResult = {
  success: boolean
  error?: string
  fieldErrors?: Record<string, string[]>
  user?: {
    id: string
    email: string
    fullName: string
    role: string
  }
}

export async function registerStudentAction(input: RegisterInput): Promise<AuthActionResult> {
  try {
    const parsed = RegisterSchema.safeParse(input)
    if (!parsed.success) {
      return {
        success: false,
        error: 'Invalid registration details. Please correct the highlighted errors.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      }
    }

    const {
      email,
      password,
      fullName,
      contactNumber,
      city,
      state,
      collegeName,
      degree,
      specialization,
      currentYear,
      academicScoreValue,
      academicScoreType,
      academicScoreScale,
    } = parsed.data

    const passwordValidation = validatePasswordStrength(password)
    if (!passwordValidation.valid) {
      return {
        success: false,
        error: passwordValidation.error || 'Password does not meet security requirements',
      }
    }

    // Check for duplicate account
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return {
        success: false,
        error: 'An account with this email address already exists. Please log in instead.',
      }
    }

    const passwordHash = await hashPassword(password)

    // Transactional creation of User, StudentProfile, and AcademicProfile
    let createdUser
    try {
      createdUser = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email,
            passwordHash,
            role: 'STUDENT',
            isActive: true,
          },
        })

        const profile = await tx.studentProfile.create({
          data: {
            userId: user.id,
            fullName,
            contactNumber: contactNumber || null,
            city: city || null,
            state: state || null,
          },
        })

        await tx.academicProfile.create({
          data: {
            studentProfileId: profile.id,
            collegeName: collegeName || null,
            degree: degree || null,
            specialization: specialization || null,
            currentYear: currentYear || null,
            academicScoreValue: academicScoreValue ?? null,
            academicScoreType: academicScoreType ?? null,
            academicScoreScale: academicScoreScale ?? null,
          },
        })

        await tx.studentPreference.create({
          data: {
            studentProfileId: profile.id,
          },
        })

        return {
          id: user.id,
          email: user.email,
          fullName: profile.fullName,
          role: user.role,
        }
      })
    } catch (err) {
      if ((err as { code?: string })?.code === 'P2002') {
        return {
          success: false,
          error: 'An account with this email address already exists. Please log in instead.',
        }
      }
      console.error('Registration transaction failure:', err)
      return {
        success: false,
        error: 'Unable to complete account registration due to a database error. Please try again.',
      }
    }

    // Issue persistent session safely
    try {
      const { rawToken } = await createSession(createdUser.id)
      setSessionCookie(rawToken)
    } catch (sessionErr) {
      console.error('Registration session cookie establishment error:', sessionErr)
      // Account was successfully created in the database; allow user to proceed to login
    }

    return {
      success: true,
      user: createdUser,
    }
  } catch (unexpectedError) {
    console.error('registerStudentAction unhandled error:', unexpectedError)
    return {
      success: false,
      error: 'An unexpected server error occurred during registration. Please try again.',
    }
  }
}

export const registerAction = registerStudentAction

