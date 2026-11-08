import { describe, it, expect, afterAll } from 'vitest'
import { prisma } from '@/lib/db'
import {
  generateNumericOtp,
  computeOtpHmac,
  verifyOtpHmac,
  createSecurityOtp,
  verifySecurityOtp,
} from '../lib/otp'
import { DevRateLimiter } from '../lib/rate-limiter'

describe('Security OTP & Rate Limiting Infrastructure', () => {
  afterAll(async () => {
    await prisma.$disconnect()
  })

  describe('Zero-Padded CSPRNG OTP Generation & HMAC-SHA-256 Math', () => {
    it('generates strictly 6-digit zero-padded numeric codes', () => {
      for (let i = 0; i < 50; i++) {
        const otp = generateNumericOtp()
        expect(otp).toHaveLength(6)
        expect(/^\d{6}$/.test(otp)).toBe(true)
      }
    })

    it('computes distinct keyed HMACs across different users and purposes', () => {
      const otp = '012345'
      const secret = 'test-server-secret-key-2026'

      const hmac1 = computeOtpHmac('user-1', 'PASSWORD_RESET', otp, secret)
      const hmac2 = computeOtpHmac('user-2', 'PASSWORD_RESET', otp, secret)
      const hmac3 = computeOtpHmac('user-1', 'LOGIN_CHALLENGE', otp, secret)

      expect(hmac1).not.toBe(hmac2)
      expect(hmac1).not.toBe(hmac3)
      expect(hmac1).toHaveLength(64) // 256 bits = 64 hex chars
    })

    it('constant-time verification validates identical HMACs and rejects mismatches', () => {
      const hmac = computeOtpHmac('u1', 'PASSWORD_RESET', '999888')
      expect(verifyOtpHmac(hmac, hmac)).toBe(true)

      const wrongHmac = computeOtpHmac('u1', 'PASSWORD_RESET', '999889')
      expect(verifyOtpHmac(hmac, wrongHmac)).toBe(false)
      expect(verifyOtpHmac(hmac, '')).toBe(false)
    })
  })

  describe('SecurityOtp Lifecycle, Attempt Limits & Revocation', () => {
    it('enforces single-use verification and rejects reused OTPs', async () => {
      const email = `otp-single-${Date.now()}@example.com`
      const user = await prisma.user.create({
        data: { email, passwordHash: 'dummy', role: 'STUDENT' },
      })

      const res = await createSecurityOtp(user.id, 'PASSWORD_RESET')
      expect(res.success).toBe(true)
      if (!res.success) return

      // First verification succeeds
      const verify1 = await verifySecurityOtp(user.id, 'PASSWORD_RESET', res.rawOtp)
      expect(verify1.valid).toBe(true)

      // Second verification of the same code fails (single-use)
      const verify2 = await verifySecurityOtp(user.id, 'PASSWORD_RESET', res.rawOtp)
      expect(verify2.valid).toBe(false)
      expect(verify2.error).toContain('No active verification code found')

      // Cleanup
      await prisma.user.delete({ where: { id: user.id } })
    })

    it('enforces strict purpose isolation (cannot verify reset OTP as login challenge)', async () => {
      const email = `otp-purpose-${Date.now()}@example.com`
      const user = await prisma.user.create({
        data: { email, passwordHash: 'dummy', role: 'STUDENT' },
      })

      const res = await createSecurityOtp(user.id, 'PASSWORD_RESET')
      expect(res.success).toBe(true)
      if (!res.success) return

      // Attempting to verify for LOGIN_CHALLENGE must fail
      const wrongPurpose = await verifySecurityOtp(user.id, 'LOGIN_CHALLENGE', res.rawOtp)
      expect(wrongPurpose.valid).toBe(false)

      // Cleanup
      await prisma.user.delete({ where: { id: user.id } })
    })

    it('permanently revokes OTP after 3 failed attempts', async () => {
      const email = `otp-attempts-${Date.now()}@example.com`
      const user = await prisma.user.create({
        data: { email, passwordHash: 'dummy', role: 'STUDENT' },
      })

      const res = await createSecurityOtp(user.id, 'PASSWORD_RESET')
      expect(res.success).toBe(true)
      if (!res.success) return

      // Attempt 1: wrong code
      const a1 = await verifySecurityOtp(user.id, 'PASSWORD_RESET', '000000')
      expect(a1.valid).toBe(false)
      expect(a1.attemptsRemaining).toBe(2)

      // Attempt 2: wrong code
      const a2 = await verifySecurityOtp(user.id, 'PASSWORD_RESET', '000001')
      expect(a2.valid).toBe(false)
      expect(a2.attemptsRemaining).toBe(1)

      // Attempt 3: wrong code -> revokes
      const a3 = await verifySecurityOtp(user.id, 'PASSWORD_RESET', '000002')
      expect(a3.valid).toBe(false)
      expect(a3.attemptsRemaining).toBe(0)

      // Even if the correct code is now provided, it must be rejected because it is revoked
      const a4 = await verifySecurityOtp(user.id, 'PASSWORD_RESET', res.rawOtp)
      expect(a4.valid).toBe(false)

      // Cleanup
      await prisma.user.delete({ where: { id: user.id } })
    })

    it('enforces 60-second resend cooldown', async () => {
      const email = `otp-cooldown-${Date.now()}@example.com`
      const user = await prisma.user.create({
        data: { email, passwordHash: 'dummy', role: 'STUDENT' },
      })

      const first = await createSecurityOtp(user.id, 'PASSWORD_RESET')
      expect(first.success).toBe(true)

      // Immediate second request must be rejected by cooldown
      const second = await createSecurityOtp(user.id, 'PASSWORD_RESET')
      expect(second.success).toBe(false)
      if (!second.success) {
        expect(second.error).toContain('wait')
        expect(second.cooldownRemainingSeconds).toBeGreaterThan(0)
      }

      // Cleanup
      await prisma.user.delete({ where: { id: user.id } })
    })
  })

  describe('Rate Limiter Concurrency & Backoff Logic', () => {
    it('blocks IP after 20 attempts', async () => {
      const limiter = new DevRateLimiter()
      const testIp = '198.51.100.5'

      // First 19 attempts allowed
      for (let i = 0; i < 19; i++) {
        const check = await limiter.checkLoginAttempt(testIp, `user${i}@example.com`)
        expect(check.allowed).toBe(true)
        await limiter.recordFailedAttempt(testIp, `user${i}@example.com`)
      }

      // 20th attempt allowed
      const check20 = await limiter.checkLoginAttempt(testIp, 'user20@example.com')
      expect(check20.allowed).toBe(true)
      await limiter.recordFailedAttempt(testIp, 'user20@example.com')

      // 21st attempt blocked
      const check21 = await limiter.checkLoginAttempt(testIp, 'user21@example.com')
      expect(check21.allowed).toBe(false)
      expect(check21.reason).toContain('Too many login attempts from this network')
    })

    it('imposes progressive backoff delay after 5 failed attempts on an account', async () => {
      const limiter = new DevRateLimiter()
      const accountEmail = 'target-victim@example.com'

      for (let i = 0; i < 5; i++) {
        await limiter.recordFailedAttempt('10.0.0.1', accountEmail)
      }

      // Immediate next attempt on this account must be delayed
      const check = await limiter.checkLoginAttempt('10.0.0.2', accountEmail)
      expect(check.allowed).toBe(false)
      expect(check.reason).toContain('Too many failed attempts for this account')

      // Successful login resets failure counter
      await limiter.recordSuccessfulAttempt('10.0.0.1', accountEmail)
      const afterSuccess = await limiter.checkLoginAttempt('10.0.0.2', accountEmail)
      expect(afterSuccess.allowed).toBe(true)
    })
  })
})
