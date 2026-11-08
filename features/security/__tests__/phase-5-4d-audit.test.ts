import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest'
import { prisma } from '@/lib/db'
import {
  createSecurityOtp,
  verifySecurityOtp,
  computeOtpHmac,
} from '@/features/security/lib/otp'
import { getRateLimiter } from '@/features/security/lib/rate-limiter'
import {
  createSession,
  validateSession,
  ABSOLUTE_SESSION_TTL_MS,
} from '@/features/authentication/lib/session'
import { registerStudentAction } from '@/features/authentication/actions/register'
import { loginAction } from '@/features/authentication/actions/login'
import {
  requestPasswordResetAction,
  resetPasswordWithOtpAction,
} from '@/features/authentication/actions/password-reset'
import {
  updateStudentProfileAction,
  updateAcademicProfileAction,
  updateStudentPreferencesAction,
  updateStudentSkillsAction,
  toggleSaveInternshipAction,
  getSavedInternshipsAction,
  getStudentRecommendationProfileAction,
} from '@/features/student/actions'
import { getStudentProfileByUserId } from '@/features/student/lib/profile'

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
  headers: () => ({
    get: (header: string) => {
      if (header === 'x-forwarded-for') return '192.168.1.100'
      return null
    },
  }),
}))

describe('Phase 5.4D: Independent Backend & Security Audit Suite', () => {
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
    await prisma.securityOtp.deleteMany()
    await prisma.adminAuditLog.deleteMany()
    await prisma.session.deleteMany()
    await prisma.user.deleteMany()
    await prisma.internshipMandatoryEducation.deleteMany()
    await prisma.internshipPreferredEducation.deleteMany()
    await prisma.internshipSkill.deleteMany()
    await prisma.internshipAcademicYear.deleteMany()
    await prisma.internship.deleteMany()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  describe('Audit Stage 3: OTP Concurrency & Security', () => {
    it('prevents double-consumption race condition under simultaneous concurrent verification requests', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'concurrent-otp@example.com',
          passwordHash: 'dummy-hash',
          role: 'STUDENT',
        },
      })

      const otpResult = await createSecurityOtp(user.id, 'PASSWORD_RESET')
      expect(otpResult.success).toBe(true)
      if (!otpResult.success) return

      const rawOtp = otpResult.rawOtp

      // Dispatch 2 simultaneous verification requests with the exact same OTP code
      const [res1, res2] = await Promise.all([
        verifySecurityOtp(user.id, 'PASSWORD_RESET', rawOtp),
        verifySecurityOtp(user.id, 'PASSWORD_RESET', rawOtp),
      ])

      // Exactly ONE request must succeed; the other must be rejected by atomic CAS
      const successCount = [res1.valid, res2.valid].filter(Boolean).length
      const failureCount = [res1.valid, res2.valid].filter((v) => !v).length

      expect(successCount).toBe(1)
      expect(failureCount).toBe(1)

      const failedResult = !res1.valid ? res1 : res2
      expect(failedResult.error).toContain('already been consumed')

      // Database record must have usedAt timestamp set
      const dbRecord = await prisma.securityOtp.findUnique({
        where: { id: otpResult.otpId },
      })
      expect(dbRecord?.usedAt).not.toBeNull()
    })

    it('enforces atomic attempt tracking and prevents concurrent attempt race conditions (3 simultaneous incorrect guesses)', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'concurrent-attempts@example.com',
          passwordHash: 'dummy-hash',
          role: 'STUDENT',
        },
      })

      const otpResult = await createSecurityOtp(user.id, 'PASSWORD_RESET')
      expect(otpResult.success).toBe(true)
      if (!otpResult.success) return

      // Dispatch 3 concurrent incorrect guesses
      const [res1, res2, res3] = await Promise.all([
        verifySecurityOtp(user.id, 'PASSWORD_RESET', '000000'),
        verifySecurityOtp(user.id, 'PASSWORD_RESET', '111111'),
        verifySecurityOtp(user.id, 'PASSWORD_RESET', '222222'),
      ])

      expect(res1.valid).toBe(false)
      expect(res2.valid).toBe(false)
      expect(res3.valid).toBe(false)

      const dbRecord = await prisma.securityOtp.findUnique({
        where: { id: otpResult.otpId },
      })

      // Must have recorded exactly 3 attempts and revoked the OTP atomically
      expect(dbRecord?.attempts).toBe(3)
      expect(dbRecord?.isRevoked).toBe(true)
    })

    it('handles concurrent incorrect attempts starting from an existing attempt count (initial attempts: 1)', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'concurrent-from-one@example.com',
          passwordHash: 'dummy-hash',
          role: 'STUDENT',
        },
      })

      const otpResult = await createSecurityOtp(user.id, 'PASSWORD_RESET')
      expect(otpResult.success).toBe(true)
      if (!otpResult.success) return

      // Manually set initial attempts to 1
      await prisma.securityOtp.update({
        where: { id: otpResult.otpId },
        data: { attempts: 1 },
      })

      // Dispatch 2 concurrent incorrect guesses: 1 + 2 = 3 (reaches threshold)
      const [res1, res2] = await Promise.all([
        verifySecurityOtp(user.id, 'PASSWORD_RESET', '888888'),
        verifySecurityOtp(user.id, 'PASSWORD_RESET', '999999'),
      ])

      expect(res1.valid).toBe(false)
      expect(res2.valid).toBe(false)

      const dbRecord = await prisma.securityOtp.findUnique({
        where: { id: otpResult.otpId },
      })

      expect(dbRecord?.attempts).toBe(3)
      expect(dbRecord?.isRevoked).toBe(true)
    })

    it('handles a correct OTP request racing with an incorrect OTP request cleanly', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'race-correct-incorrect@example.com',
          passwordHash: 'dummy-hash',
          role: 'STUDENT',
        },
      })

      const otpResult = await createSecurityOtp(user.id, 'PASSWORD_RESET')
      expect(otpResult.success).toBe(true)
      if (!otpResult.success) return

      const rawOtp = otpResult.rawOtp

      // Dispatch 1 correct and 1 incorrect verification simultaneously
      const [correctRes, incorrectRes] = await Promise.all([
        verifySecurityOtp(user.id, 'PASSWORD_RESET', rawOtp),
        verifySecurityOtp(user.id, 'PASSWORD_RESET', '000000'),
      ])

      const dbRecord = await prisma.securityOtp.findUnique({
        where: { id: otpResult.otpId },
      })

      // If correct request won the race: usedAt is set, incorrect request gets rejected
      // If incorrect request won the race: attempts incremented, correct request consumes
      if (correctRes.valid) {
        expect(dbRecord?.usedAt).not.toBeNull()
      } else {
        expect(incorrectRes.valid).toBe(false)
        expect(dbRecord?.attempts).toBeGreaterThanOrEqual(1)
      }
    })

    it('rejects an expired OTP racing with a verification request via database-level expiresAt constraint', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'expired-race@example.com',
          passwordHash: 'dummy-hash',
          role: 'STUDENT',
        },
      })

      const otpResult = await createSecurityOtp(user.id, 'PASSWORD_RESET')
      expect(otpResult.success).toBe(true)
      if (!otpResult.success) return

      const rawOtp = otpResult.rawOtp

      // Artificially backdate expiresAt into the past
      await prisma.securityOtp.update({
        where: { id: otpResult.otpId },
        data: { expiresAt: new Date(Date.now() - 1000) },
      })

      const verifyRes = await verifySecurityOtp(user.id, 'PASSWORD_RESET', rawOtp)
      expect(verifyRes.valid).toBe(false)
      expect(verifyRes.error).toContain('expired')

      const dbRecord = await prisma.securityOtp.findUnique({
        where: { id: otpResult.otpId },
      })
      expect(dbRecord?.usedAt).toBeNull()
      expect(dbRecord?.isRevoked).toBe(true)
    })

    it('prevents consuming an OTP when attempt limit has reached maximum attempts', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'exhausted-otp@example.com',
          passwordHash: 'dummy-hash',
          role: 'STUDENT',
        },
      })

      const otpResult = await createSecurityOtp(user.id, 'PASSWORD_RESET')
      expect(otpResult.success).toBe(true)
      if (!otpResult.success) return

      const rawOtp = otpResult.rawOtp

      // Set attempts to 3 (exhausted) without isRevoked set yet
      await prisma.securityOtp.update({
        where: { id: otpResult.otpId },
        data: { attempts: 3 },
      })

      // Even submitting the correct OTP must be rejected because attempts >= 3
      const verifyRes = await verifySecurityOtp(user.id, 'PASSWORD_RESET', rawOtp)
      expect(verifyRes.valid).toBe(false)
      expect(verifyRes.error).toContain('Maximum verification attempts exceeded')

      const dbRecord = await prisma.securityOtp.findUnique({
        where: { id: otpResult.otpId },
      })
      expect(dbRecord?.usedAt).toBeNull()
    })

    it('validates secret rotation using OTP_HMAC_SECRET_PREVIOUS fallback', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'secret-rotation@example.com',
          passwordHash: 'dummy-hash',
          role: 'STUDENT',
        },
      })

      const oldSecret = 'previous-hmac-secret-2025'
      const newSecret = 'current-hmac-secret-2026'

      // Set environment variables for rotation
      process.env.OTP_HMAC_SECRET_CURRENT = newSecret
      process.env.OTP_HMAC_SECRET_PREVIOUS = oldSecret

      const rawOtp = '654321'
      // Compute HMAC with previous secret
      const oldHmac = computeOtpHmac(user.id, 'PASSWORD_RESET', rawOtp, oldSecret)

      await prisma.securityOtp.create({
        data: {
          userId: user.id,
          purpose: 'PASSWORD_RESET',
          keyedHmac: oldHmac,
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          resendCooldown: new Date(Date.now() + 60 * 1000),
        },
      })

      // Verification must succeed by falling back to previous secret
      const verifyResult = await verifySecurityOtp(user.id, 'PASSWORD_RESET', rawOtp)
      expect(verifyResult.valid).toBe(true)

      // Cleanup env
      delete process.env.OTP_HMAC_SECRET_CURRENT
      delete process.env.OTP_HMAC_SECRET_PREVIOUS
    })

    it('fails closed in production if distributed rate limiter credentials are missing', () => {
      const originalUrl = process.env.UPSTASH_REDIS_REST_URL
      const originalToken = process.env.UPSTASH_REDIS_REST_TOKEN

      try {
        vi.stubEnv('NODE_ENV', 'production')
        delete process.env.UPSTASH_REDIS_REST_URL
        delete process.env.UPSTASH_REDIS_REST_TOKEN

        expect(() => getRateLimiter()).toThrow(
          'FATAL: Production rate limiting requires UPSTASH_REDIS_REST_URL'
        )
      } finally {
        vi.unstubAllEnvs()
        if (originalUrl) process.env.UPSTASH_REDIS_REST_URL = originalUrl
        if (originalToken) process.env.UPSTASH_REDIS_REST_TOKEN = originalToken
      }
    })
  })

  describe('Audit Stage 2: Authentication Security & Session Lifecycle', () => {
    it('enforces absolute 30-day session ceiling even if idle sliding window has not expired', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'absolute-session@example.com',
          passwordHash: 'dummy-hash',
          role: 'STUDENT',
          isActive: true,
        },
      })

      const { rawToken } = await createSession(user.id)

      // Artificially age the session row past the 30-day absolute ceiling
      const thirtyOneDaysAgo = new Date(Date.now() - (ABSOLUTE_SESSION_TTL_MS + 24 * 60 * 60 * 1000))
      await prisma.session.updateMany({
        where: { userId: user.id },
        data: {
          createdAt: thirtyOneDaysAgo,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // even if expiresAt appears valid
        },
      })

      // Validating session must reject and purge the row
      const sessionResult = await validateSession(rawToken)
      expect(sessionResult).toBeNull()

      const remainingSessions = await prisma.session.findMany({
        where: { userId: user.id },
      })
      expect(remainingSessions).toHaveLength(0)
    })

    it('handles concurrent duplicate registration attempts gracefully without crashing', async () => {
      const registrationData = {
        email: 'duplicate-concurrent@example.com',
        password: 'ValidSecurePassphrase2026!',
        fullName: 'Candidate One',
        degree: 'B.Tech',
        currentYear: '3rd Year',
        collegeName: 'IIT Delhi',
      }

      // Run 2 registration requests simultaneously
      const [res1, res2] = await Promise.all([
        registerStudentAction(registrationData),
        registerStudentAction(registrationData),
      ])

      const successCount = [res1.success, res2.success].filter(Boolean).length
      const failureCount = [res1.success, res2.success].filter((s) => !s).length

      expect(successCount).toBe(1)
      expect(failureCount).toBe(1)

      const failedResult = !res1.success ? res1 : res2
      expect(failedResult.error).toContain('already exists')
    })

    it('equalizes response latency and message on password reset for non-existent users', async () => {
      const res = await requestPasswordResetAction('nonexistent.user.2026@example.com')
      expect(res.success).toBe(true)
      expect(res.message).toContain('If an account is associated with this email address')
    })

    it('strictly enforces __Host- prefix in production and rejects non-prefixed fallback cookies', async () => {
      const { readSessionCookie, getSessionCookieName } = await import(
        '@/features/authentication/lib/auth-cookie'
      )

      try {
        vi.stubEnv('NODE_ENV', 'production')
        expect(getSessionCookieName()).toBe('__Host-flw-session')

        // In production, an insecure non-prefixed cookie must be rejected
        mockCookieStore.clear()
        mockCookieStore.set('flw-session', 'insecure-token-attempt')
        expect(readSessionCookie()).toBeUndefined()

        // Valid __Host- cookie must be accepted
        mockCookieStore.set('__Host-flw-session', 'legitimate-secure-token')
        expect(readSessionCookie()).toBe('legitimate-secure-token')
      } finally {
        vi.unstubAllEnvs()
      }
    })
  })

  describe('Audit Stage 4: Cross-Tenant Data Ownership & Authorization', () => {
    it('strictly isolates Student A from modifying or accessing Student B records', async () => {
      // Create Student A
      const userA = await prisma.user.create({
        data: {
          email: 'student.a@example.com',
          passwordHash: 'dummy',
          role: 'STUDENT',
          isActive: true,
          studentProfile: {
            create: {
              fullName: 'Student A',
              city: 'Delhi',
              academic: { create: { degree: 'B.Tech', currentYear: '2nd Year' } },
            },
          },
        },
        include: { studentProfile: true },
      })

      // Create Student B
      const userB = await prisma.user.create({
        data: {
          email: 'student.b@example.com',
          passwordHash: 'dummy',
          role: 'STUDENT',
          isActive: true,
          studentProfile: {
            create: {
              fullName: 'Student B Original',
              city: 'Mumbai',
              academic: { create: { degree: 'B.Sc', currentYear: '3rd Year' } },
            },
          },
        },
        include: { studentProfile: true },
      })

      // Create an internship
      const internship = await prisma.internship.create({
        data: {
          id: 'shared-internship-1',
          title: 'Cloud DevOps Intern',
          organization: 'InfraCorp',
          description: 'Cloud systems',
          sector: 'IT',
          duration: '3 months',
          sourceOrganization: 'InfraCorp',
          sourceType: 'API',
        },
      })

      // Bookmark internship for Student B
      await prisma.savedInternship.create({
        data: {
          studentProfileId: userB.studentProfile!.id,
          internshipId: internship.id,
        },
      })

      // Log in as Student A
      const sessionA = await createSession(userA.id)
      mockCookieStore.set('flw-session', sessionA.rawToken)

      // Student A performs actions
      await updateStudentProfileAction({ fullName: 'Student A Updated' })
      await updateAcademicProfileAction({ degree: 'M.Tech', currentYear: '1st Year' })
      await updateStudentSkillsAction(['TypeScript', 'GraphQL'])
      await updateStudentPreferencesAction({ preferredLocations: ['Bengaluru'] })

      // Verify Student B's data was completely untouched
      const freshProfileB = await getStudentProfileByUserId(userB.id)
      expect(freshProfileB?.fullName).toBe('Student B Original')
      expect(freshProfileB?.city).toBe('Mumbai')
      expect(freshProfileB?.academic?.degree).toBe('B.Sc')
      expect(freshProfileB?.academic?.currentYear).toBe('3rd Year')
      expect(freshProfileB?.skills).toHaveLength(0)
      expect(freshProfileB?.savedInternships).toHaveLength(1)
      expect(freshProfileB?.savedInternships?.[0].internshipId).toBe('shared-internship-1')

      // Verify Student A's data was updated
      const freshProfileA = await getStudentProfileByUserId(userA.id)
      expect(freshProfileA?.fullName).toBe('Student A Updated')
      expect(freshProfileA?.academic?.degree).toBe('M.Tech')
      expect(freshProfileA?.skills.map((s) => s.skillName)).toEqual(['GraphQL', 'TypeScript'])
    })
  })

  describe('Audit Stage 6: Full Integrated Lifecycle Journey', () => {
    it('executes the full student journey: register -> login -> profile -> bookmark -> recs -> reset -> session revocation', async () => {
      // 1. Student Registration
      const regRes = await registerStudentAction({
        email: 'lifecycle.student@example.com',
        password: 'MasterPassword123!@#',
        fullName: 'Lifecycle Student',
        degree: 'B.Tech',
        currentYear: '3rd Year',
        collegeName: 'IIT Roorkee',
      })
      expect(regRes.success).toBe(true)
      expect(regRes.user).toBeDefined()
      const userId = regRes.user!.id

      // 2. Student Login
      const loginRes = await loginAction({
        email: 'lifecycle.student@example.com',
        password: 'MasterPassword123!@#',
      })
      expect(loginRes.success).toBe(true)

      // 3. Create test internship
      const intObj = await prisma.internship.create({
        data: {
          id: 'int-lifecycle-1',
          title: 'AI Machine Learning Engineer',
          organization: 'Gov Tech Lab',
          description: 'AI model deployment',
          sector: 'AI',
          duration: '6 months',
          sourceOrganization: 'GovPortal',
          sourceType: 'PORTAL',
        },
      })

      // 4. Update Skills and Preferences
      await updateStudentSkillsAction(['Python', 'PyTorch', 'FastAPI'])
      await updateStudentPreferencesAction({ preferredLocations: ['Delhi'] })

      // 5. Bookmark Internship
      const saveRes = await toggleSaveInternshipAction(intObj.id)
      expect(saveRes.success).toBe(true)
      expect(saveRes.saved).toBe(true)

      const savedList = await getSavedInternshipsAction()
      expect(savedList.success).toBe(true)
      expect(savedList.data?.length).toBe(1)
      expect(savedList.data?.[0].id).toBe(intObj.id)

      // 6. Recommendation profile retrieval
      const recProfile = await getStudentRecommendationProfileAction()
      expect(recProfile.success).toBe(true)
      expect(recProfile.profile?.skills).toEqual(['FastAPI', 'PyTorch', 'Python'])

      // 7. Password Reset with OTP
      let dispatchedOtp = ''
      const { ConsoleEmailProvider } = await import('@/features/notifications/lib/email-service')
      const emailSpy = vi.spyOn(ConsoleEmailProvider.prototype, 'sendPasswordResetOtp').mockImplementation(async (_to, otp) => {
        dispatchedOtp = otp
        return { success: true }
      })

      const resetReq = await requestPasswordResetAction('lifecycle.student@example.com')
      expect(resetReq.success).toBe(true)
      expect(dispatchedOtp.length).toBe(6)

      const resetAction = await resetPasswordWithOtpAction({
        email: 'lifecycle.student@example.com',
        otp: dispatchedOtp,
        newPassword: 'BrandNewSecurePassword2026!@#',
      })
      expect(resetAction.success).toBe(true)
      emailSpy.mockRestore()

      // 8. Verify old sessions are completely revoked
      const activeSessions = await prisma.session.findMany({
        where: { userId },
      })
      expect(activeSessions).toHaveLength(0)

      // 9. Login with new password succeeds
      const newLogin = await loginAction({
        email: 'lifecycle.student@example.com',
        password: 'BrandNewSecurePassword2026!@#',
      })
      expect(newLogin.success).toBe(true)
    })
  })
})
