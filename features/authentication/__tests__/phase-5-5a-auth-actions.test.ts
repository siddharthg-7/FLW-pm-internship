import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest'
import { prisma } from '@/lib/db'
import { loginAction } from '../actions/login'
import { registerStudentAction } from '../actions/register'
import { hashPassword } from '../lib/password'
import { getRateLimiter } from '@/features/security/lib/rate-limiter'

// In-memory cookie jar to simulate browser cookies across requests
const cookieStore = new Map<string, string>()

vi.mock('next/headers', () => ({
  headers: () => ({
    get: (headerName: string) => {
      if (headerName.toLowerCase() === 'x-forwarded-for') return '192.168.1.100'
      return null
    },
  }),
  cookies: () => ({
    get: (name: string) => (cookieStore.has(name) ? { value: cookieStore.get(name) } : undefined),
    set: (name: string, value: string) => cookieStore.set(name, value),
    delete: (name: string) => cookieStore.delete(name),
  }),
}))

describe('Phase 5.5A: Login and Registration Server Action Suite', () => {
  beforeEach(() => {
    cookieStore.clear()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  describe('Login Server Action (loginAction)', () => {
    it('authenticates valid credentials, sets session cookie, and returns user profile', async () => {
      const email = `login-success-${Date.now()}@example.com`
      const password = 'valid-secure-student-passphrase-2026'
      const passwordHash = await hashPassword(password)

      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          role: 'STUDENT',
          studentProfile: {
            create: {
              fullName: 'Aarav Mehta',
              city: 'Mumbai',
              state: 'Maharashtra',
            },
          },
        },
      })

      const res = await loginAction({ email, password })

      expect(res.success).toBe(true)
      expect(res.user?.id).toBe(user.id)
      expect(res.user?.email).toBe(email)
      expect(res.user?.fullName).toBe('Aarav Mehta')
      expect(res.user?.role).toBe('STUDENT')

      // Session cookie must be issued
      expect(cookieStore.has('flw-session')).toBe(true)
      const sessionToken = cookieStore.get('flw-session')
      expect(sessionToken).toBeDefined()
      expect(sessionToken).toHaveLength(64)

      // Clean up
      await prisma.user.delete({ where: { id: user.id } })
    })

    it('rejects invalid password with generic error without issuing cookie', async () => {
      const email = `login-invalid-pw-${Date.now()}@example.com`
      const password = 'valid-secure-student-passphrase-2026'
      const passwordHash = await hashPassword(password)

      const user = await prisma.user.create({
        data: { email, passwordHash, role: 'STUDENT' },
      })

      const res = await loginAction({ email, password: 'wrong-password-here' })

      expect(res.success).toBe(false)
      expect(res.error).toBe('Invalid email or password.')
      expect(cookieStore.has('flw-session')).toBe(false)

      // Clean up
      await prisma.user.delete({ where: { id: user.id } })
    })

    it('rejects nonexistent user with identical generic error to prevent enumeration', async () => {
      const res = await loginAction({
        email: `nonexistent-${Date.now()}@example.com`,
        password: 'some-random-passphrase-here',
      })

      expect(res.success).toBe(false)
      expect(res.error).toBe('Invalid email or password.')
      expect(cookieStore.has('flw-session')).toBe(false)
    })

    it('rejects empty fields via schema validation with structured field errors', async () => {
      const res = await loginAction({
        email: '',
        password: '',
      })

      expect(res.success).toBe(false)
      expect(res.error).toBe('Invalid login credentials.')
      expect(res.fieldErrors?.email).toBeDefined()
      expect(res.fieldErrors?.password).toBeDefined()
    })

    it('blocks login attempts when rate limiting threshold is exceeded', async () => {
      const email = `rate-limit-test-${Date.now()}@example.com`
      const rateLimiter = getRateLimiter()

      // Exhaust login attempts for this IP + email
      for (let i = 0; i < 5; i++) {
        await rateLimiter.recordFailedAttempt('192.168.1.100', email)
      }

      const res = await loginAction({
        email,
        password: 'any-password-after-rate-limit',
      })

      expect(res.success).toBe(false)
      expect(res.error).toMatch(/Too many (failed|login) attempts/i)
      expect(cookieStore.has('flw-session')).toBe(false)
    })

    it('rejects login for deactivated accounts', async () => {
      const email = `deactivated-user-${Date.now()}@example.com`
      const password = 'valid-secure-passphrase-2026'
      const passwordHash = await hashPassword(password)

      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          role: 'STUDENT',
          isActive: false, // Deactivated
        },
      })

      const res = await loginAction({ email, password })

      expect(res.success).toBe(false)
      expect(res.error).toContain('deactivated')
      expect(cookieStore.has('flw-session')).toBe(false)

      // Clean up
      await prisma.user.delete({ where: { id: user.id } })
    })
  })

  describe('Registration Server Action (registerStudentAction)', () => {
    it('creates a complete student profile with academic and preference graphs atomically', async () => {
      const email = `new-student-${Date.now()}@example.com`
      const password = 'student-secure-passphrase-2026'

      const res = await registerStudentAction({
        email,
        password,
        fullName: 'Diya Sen',
        contactNumber: '9123456780',
        city: 'Kolkata',
        state: 'West Bengal',
        collegeName: 'Jadavpur University',
        degree: 'B.Tech',
        specialization: 'Information Technology',
        currentYear: '3rd Year',
        academicScoreValue: 9.1,
        academicScoreType: 'CGPA',
        academicScoreScale: 10,
      })

      expect(res.success).toBe(true)
      expect(res.user?.id).toBeDefined()
      expect(res.user?.email).toBe(email)
      expect(res.user?.fullName).toBe('Diya Sen')
      expect(res.user?.role).toBe('STUDENT')

      // Verify in database
      const dbUser = await prisma.user.findUnique({
        where: { email },
        include: {
          studentProfile: {
            include: {
              academic: true,
              preferences: true,
            },
          },
        },
      })

      expect(dbUser).toBeDefined()
      expect(dbUser?.role).toBe('STUDENT')
      expect(dbUser?.studentProfile?.fullName).toBe('Diya Sen')
      expect(dbUser?.studentProfile?.academic?.collegeName).toBe('Jadavpur University')
      expect(dbUser?.studentProfile?.academic?.academicScoreValue).toBe(9.1)
      expect(dbUser?.studentProfile?.preferences).toBeDefined()

      // Session cookie is issued
      expect(cookieStore.has('flw-session')).toBe(true)

      // Clean up
      await prisma.user.delete({ where: { id: dbUser!.id } })
    })

    it('rejects registration with duplicate email address with a clear user message', async () => {
      const email = `duplicate-email-${Date.now()}@example.com`
      const password = 'initial-student-passphrase-2026'

      // First registration
      const firstRes = await registerStudentAction({
        email,
        password,
        fullName: 'First Student',
      })
      expect(firstRes.success).toBe(true)

      // Second registration with the same email
      const secondRes = await registerStudentAction({
        email,
        password: 'second-student-passphrase-2026',
        fullName: 'Second Student',
      })

      expect(secondRes.success).toBe(false)
      expect(secondRes.error).toContain('already exists')

      // Clean up
      await prisma.user.delete({ where: { id: firstRes.user!.id } })
    })

    it('rejects registration when password is shorter than 15 characters', async () => {
      const res = await registerStudentAction({
        email: `short-pw-${Date.now()}@example.com`,
        password: 'ShortPass123',
        fullName: 'Ananya Roy',
      })

      expect(res.success).toBe(false)
      expect(res.fieldErrors?.password?.[0] || res.error).toContain('at least 15 characters')
    })

    it('rejects registration when required fields are missing', async () => {
      const res = await registerStudentAction({
        email: 'invalid-email-format',
        password: 'valid-length-passphrase-here-2026',
        fullName: '',
      })

      expect(res.success).toBe(false)
      expect(res.fieldErrors?.email).toBeDefined()
      expect(res.fieldErrors?.fullName).toBeDefined()
    })

    it('guarantees that public registration cannot assign an ADMIN role', async () => {
      const email = `role-tamper-${Date.now()}@example.com`
      const password = 'tamper-resistant-passphrase-2026'

      // Attempt to pass role property (simulating untrusted client JSON payload)
      const untrustedPayload = {
        email,
        password,
        fullName: 'Attacker User',
        role: 'ADMIN',
      } as any

      const res = await registerStudentAction(untrustedPayload)
      expect(res.success).toBe(true)

      const dbUser = await prisma.user.findUnique({
        where: { email },
      })

      // Must strictly be STUDENT, never ADMIN
      expect(dbUser?.role).toBe('STUDENT')

      // Clean up
      await prisma.user.delete({ where: { id: dbUser!.id } })
    })
  })
})
