import { describe, it, expect, afterAll } from 'vitest'
import { prisma } from '@/lib/db'
import { hashPassword, verifyPassword, validatePasswordStrength } from '../lib/password'
import {
  generateSessionToken,
  createSession,
  validateSession,
  revokeSession,
  revokeAllUserSessions,
  hashSessionToken,
} from '../lib/session'

describe('Authentication & Session Infrastructure', () => {
  afterAll(async () => {
    await prisma.$disconnect()
  })

  describe('OWASP Password Policy & Argon2id Hashing', () => {
    it('rejects passwords shorter than 15 characters', () => {
      const res = validatePasswordStrength('Short123!@#')
      expect(res.valid).toBe(false)
      expect(res.error).toContain('at least 15 characters')
    })

    it('rejects passwords exceeding 128 characters', () => {
      const res = validatePasswordStrength('A'.repeat(129))
      expect(res.valid).toBe(false)
      expect(res.error).toContain('must not exceed 128 characters')
    })

    it('rejects common/breached passwords regardless of length', () => {
      const res = validatePasswordStrength('correcthorsebatterystaple')
      expect(res.valid).toBe(false)
      expect(res.error).toContain('too common')
    })

    it('accepts valid long passphrases with spaces and punctuation', () => {
      const res = validatePasswordStrength('innovative-student-discovery-platform-2026')
      expect(res.valid).toBe(true)
      expect(res.error).toBeUndefined()
    })

    it('hashes passwords using Argon2id and verifies correctly', async () => {
      const password = 'secure-internship-passphrase-2026'
      const hash = await hashPassword(password)

      // Never stores plaintext
      expect(hash).not.toBe(password)
      expect(hash.startsWith('$argon2id$')).toBe(true)

      const isValid = await verifyPassword(hash, password)
      expect(isValid).toBe(true)

      const isInvalid = await verifyPassword(hash, 'wrong-passphrase-attempt-here')
      expect(isInvalid).toBe(false)
    })
  })

  describe('Session Token Cryptography & Lifecycle', () => {
    it('generates 256-bit cryptographically random tokens and stores SHA-256 hash', async () => {
      const { rawToken, tokenHash } = generateSessionToken()

      // 64 hex characters = 32 bytes = 256 bits
      expect(rawToken).toHaveLength(64)
      expect(tokenHash).toHaveLength(64)
      expect(rawToken).not.toBe(tokenHash)

      // Database stores only the hash
      const email = `session-user-${Date.now()}@example.com`
      const passwordHash = await hashPassword('sample-session-passphrase-2026')
      const user = await prisma.user.create({
        data: { email, passwordHash, role: 'STUDENT' },
      })

      const { rawToken: issuedRaw, session } = await createSession(user.id)
      const foundSession = await prisma.session.findUnique({
        where: { id: session.id },
      })

      expect(foundSession).toBeDefined()
      expect(foundSession?.sessionTokenHash).toBe(hashSessionToken(issuedRaw))
      // Raw token is NEVER stored in database
      expect(foundSession?.sessionTokenHash).not.toBe(issuedRaw)

      // Cleanup
      await prisma.user.delete({ where: { id: user.id } })
    })

    it('validates active sessions and rejects expired sessions', async () => {
      const email = `expire-test-${Date.now()}@example.com`
      const passwordHash = await hashPassword('valid-passphrase-for-test-user-2026')
      const user = await prisma.user.create({
        data: { email, passwordHash, role: 'STUDENT' },
      })

      const { rawToken, session } = await createSession(user.id)

      // Active session validates cleanly
      const validRes = await validateSession(rawToken)
      expect(validRes).not.toBeNull()
      expect(validRes?.user.id).toBe(user.id)

      // Force session to be expired
      await prisma.session.update({
        where: { id: session.id },
        data: { expiresAt: new Date(Date.now() - 1000) },
      })

      const expiredRes = await validateSession(rawToken)
      expect(expiredRes).toBeNull()

      // Cleanup
      await prisma.user.delete({ where: { id: user.id } })
    })

    it('revokes session on logout and purges all sessions on password change', async () => {
      const email = `revoke-test-${Date.now()}@example.com`
      const passwordHash = await hashPassword('multi-device-test-passphrase-2026')
      const user = await prisma.user.create({
        data: { email, passwordHash, role: 'STUDENT' },
      })

      const session1 = await createSession(user.id)
      const session2 = await createSession(user.id)

      // Revoke single session
      await revokeSession(session1.rawToken)
      expect(await validateSession(session1.rawToken)).toBeNull()
      expect(await validateSession(session2.rawToken)).not.toBeNull()

      // Revoke all sessions
      await revokeAllUserSessions(user.id)
      expect(await validateSession(session2.rawToken)).toBeNull()

      // Cleanup
      await prisma.user.delete({ where: { id: user.id } })
    })

    it('rejects deactivated accounts immediately', async () => {
      const email = `deactivate-${Date.now()}@example.com`
      const passwordHash = await hashPassword('active-user-passphrase-sample-2026')
      const user = await prisma.user.create({
        data: { email, passwordHash, role: 'STUDENT', isActive: true },
      })

      const { rawToken } = await createSession(user.id)
      expect(await validateSession(rawToken)).not.toBeNull()

      // Deactivate account
      await prisma.user.update({
        where: { id: user.id },
        data: { isActive: false },
      })

      expect(await validateSession(rawToken)).toBeNull()

      // Cleanup
      await prisma.user.delete({ where: { id: user.id } })
    })
  })

  describe('Transactional Student Registration Integrity', () => {
    it('creates User, StudentProfile, and AcademicProfile atomically', async () => {
      const email = `transactional-student-${Date.now()}@example.com`
      const passwordHash = await hashPassword('academic-profile-test-passphrase')

      const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: { email, passwordHash, role: 'STUDENT' },
        })

        const profile = await tx.studentProfile.create({
          data: {
            userId: user.id,
            fullName: 'Rahul Sharma',
            contactNumber: '9876543210',
            city: 'Bengaluru',
            state: 'Karnataka',
          },
        })

        const academic = await tx.academicProfile.create({
          data: {
            studentProfileId: profile.id,
            collegeName: 'RV College of Engineering',
            degree: 'B.E.',
            specialization: 'Computer Science',
            currentYear: '3rd Year',
            academicScoreValue: 8.9,
            academicScoreType: 'CGPA',
            academicScoreScale: 10.0,
          },
        })

        return { user, profile, academic }
      })

      expect(result.user.id).toBeDefined()
      expect(result.profile.fullName).toBe('Rahul Sharma')
      expect(result.academic.academicScoreValue).toBe(8.9)
      expect(result.academic.academicScoreType).toBe('CGPA')

      // Clean up
      await prisma.user.delete({ where: { id: result.user.id } })
    })

    it('rolls back the entire transaction if academic profile creation fails', async () => {
      const email = `rollback-test-${Date.now()}@example.com`
      const passwordHash = await hashPassword('rollback-testing-passphrase-2026')

      await expect(
        prisma.$transaction(async (tx) => {
          const user = await tx.user.create({
            data: { email, passwordHash, role: 'STUDENT' },
          })

          await tx.studentProfile.create({
            data: {
              userId: user.id,
              fullName: 'Incomplete User',
            },
          })

          // Deliberate constraint violation: invalid foreign key ID
          await tx.academicProfile.create({
            data: {
              studentProfileId: 'non-existent-profile-id',
              degree: 'B.Sc.',
            },
          })
        })
      ).rejects.toThrow()

      // Assert no orphaned user or profile was persisted
      const userCount = await prisma.user.count({ where: { email } })
      expect(userCount).toBe(0)
    })
  })
})
