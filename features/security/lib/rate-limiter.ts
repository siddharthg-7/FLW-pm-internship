import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'
import { getEmailService } from '@/features/notifications/lib/email-service'

export interface RateLimitResult {
  allowed: boolean
  retryAfterSeconds?: number
  reason?: string
}

export interface RateLimiter {
  checkLoginAttempt(ip: string, email: string): Promise<RateLimitResult>
  recordFailedAttempt(ip: string, email: string): Promise<void>
  recordSuccessfulAttempt(ip: string, email: string): Promise<void>
}

// In-Memory Dev Rate Limiter with concurrency safety
export class DevRateLimiter implements RateLimiter {
  private ipAttempts: Map<string, number[]> = new Map()
  private accountFailures: Map<string, number[]> = new Map()

  private cleanOld(timestamps: number[], windowMs: number, now: number): number[] {
    return timestamps.filter((t) => now - t < windowMs)
  }

  async checkLoginAttempt(ip: string, email: string): Promise<RateLimitResult> {
    const now = Date.now()
    const ipWindow = 15 * 60 * 1000 // 15 minutes
    const accountWindow = 15 * 60 * 1000 // 15 minutes

    // 1. Check IP limit (max 20 per 15 min)
    const ipList = this.cleanOld(this.ipAttempts.get(ip) || [], ipWindow, now)
    this.ipAttempts.set(ip, ipList)
    if (ipList.length >= 20) {
      const oldest = ipList[0]
      const retryAfterSeconds = Math.ceil((oldest + ipWindow - now) / 1000)
      return {
        allowed: false,
        retryAfterSeconds,
        reason: 'Too many login attempts from this network. Please try again later.',
      }
    }

    // 2. Check Account limit (max 5 consecutive failures per 15 min)
    const accountList = this.cleanOld(this.accountFailures.get(email.toLowerCase()) || [], accountWindow, now)
    this.accountFailures.set(email.toLowerCase(), accountList)
    if (accountList.length >= 5) {
      // Exponential backoff delays: 5s, 15s, 30s
      const excess = accountList.length - 5
      const delaySeconds = excess === 0 ? 5 : excess === 1 ? 15 : 30
      const lastFailure = accountList[accountList.length - 1]
      const elapsed = Math.floor((now - lastFailure) / 1000)

      if (elapsed < delaySeconds) {
        return {
          allowed: false,
          retryAfterSeconds: delaySeconds - elapsed,
          reason: `Too many failed attempts for this account. Please wait ${delaySeconds - elapsed} seconds.`,
        }
      }
    }

    return { allowed: true }
  }

  async recordFailedAttempt(ip: string, email: string): Promise<void> {
    const now = Date.now()
    const ipList = this.ipAttempts.get(ip) || []
    ipList.push(now)
    this.ipAttempts.set(ip, ipList)

    const accountList = this.accountFailures.get(email.toLowerCase()) || []
    accountList.push(now)
    this.accountFailures.set(email.toLowerCase(), accountList)

    // Trigger security notification upon reaching 5 failures
    if (accountList.length === 5) {
      const emailService = getEmailService()
      emailService
        .sendSecurityAlert(
          email,
          'Multiple unsuccessful login attempts were detected on your PM Internship account. If this was not you, please reset your password immediately.'
        )
        .catch(() => {})
    }
  }

  async recordSuccessfulAttempt(_ip: string, email: string): Promise<void> {
    // Reset account failure counter upon successful login
    this.accountFailures.delete(email.toLowerCase())
  }
}

// Upstash Distributed Redis Rate Limiter for Vercel Serverless
export class UpstashRateLimiter implements RateLimiter {
  private ipRatelimit: Ratelimit
  private redis: Redis

  constructor(url: string, token: string) {
    this.redis = new Redis({ url, token })
    this.ipRatelimit = new Ratelimit({
      redis: this.redis,
      limiter: Ratelimit.slidingWindow(20, '15 m'),
      prefix: 'ratelimit:ip',
    })
  }

  async checkLoginAttempt(ip: string, email: string): Promise<RateLimitResult> {
    const ipResult = await this.ipRatelimit.limit(ip)
    if (!ipResult.success) {
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil((ipResult.reset - Date.now()) / 1000),
        reason: 'Too many login attempts from this network. Please try again later.',
      }
    }

    // Atomic check on account failure key
    const accountKey = `ratelimit:account:${email.toLowerCase()}`
    const failures = await this.redis.get<number>(accountKey)

    if (failures && failures >= 5) {
      return {
        allowed: false,
        retryAfterSeconds: 30,
        reason: 'Too many failed login attempts for this account. Please wait 30 seconds or reset your password.',
      }
    }

    return { allowed: true }
  }

  async recordFailedAttempt(_ip: string, email: string): Promise<void> {
    const accountKey = `ratelimit:account:${email.toLowerCase()}`
    // Atomic increment and 15-minute expiration
    const failures = await this.redis.incr(accountKey)
    if (failures === 1) {
      await this.redis.expire(accountKey, 15 * 60)
    }

    if (failures === 5) {
      const emailService = getEmailService()
      emailService
        .sendSecurityAlert(
          email,
          'Multiple unsuccessful login attempts were detected on your PM Internship account.'
        )
        .catch(() => {})
    }
  }

  async recordSuccessfulAttempt(_ip: string, email: string): Promise<void> {
    const accountKey = `ratelimit:account:${email.toLowerCase()}`
    await this.redis.del(accountKey)
  }
}

let activeRateLimiter: RateLimiter

export function getRateLimiter(): RateLimiter {
  if (activeRateLimiter) return activeRateLimiter

  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN
  const isProd = process.env.NODE_ENV === 'production'

  if (upstashUrl && upstashToken) {
    activeRateLimiter = new UpstashRateLimiter(upstashUrl, upstashToken)
  } else if (isProd) {
    throw new Error(
      'FATAL: Production rate limiting requires UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. ' +
      'Cannot silently downgrade to ephemeral in-memory rate limiting in production.'
    )
  } else {
    activeRateLimiter = new DevRateLimiter()
  }

  return activeRateLimiter
}
