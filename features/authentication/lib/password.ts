import crypto from 'node:crypto'
import * as argon2 from 'argon2'

export const PROVISIONAL_ARGON2_OPTIONS: argon2.HashOptions & { raw: false } = {
  type: argon2.argon2id,
  memoryCost: 65536, // 64 MiB (65,536 KiB)
  timeCost: 3,       // 3 iterations
  parallelism: 1,    // 1 thread for single-vCPU serverless lambda optimization
  hashLength: 32,    // 256-bit output hash
  raw: false,
}

// Common breached and weak passwords list to screen against
const COMMON_PASSWORDS = new Set([
  'password',
  '123456',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty',
  'qwertyuiop',
  'admin',
  'welcome',
  'letmein',
  'login',
  'password123',
  'passphrase',
  'internship',
  'pminternship',
  'changeme',
  'administrator',
  'iloveyou',
  'sunshine',
  'princess',
  'football',
  'monkey',
  'shadow',
  'master',
  'correcthorsebatterystaple', // common example passphrase to reject
])

export function validatePasswordStrength(password: string): { valid: boolean; error?: string } {
  if (!password || typeof password !== 'string') {
    return { valid: false, error: 'Password is required' }
  }

  // Modern OWASP standard: Minimum 15 characters for password-only accounts
  if (password.length < 15) {
    return {
      valid: false,
      error: 'Password must be at least 15 characters long (passphrases with spaces are encouraged)',
    }
  }

  // Bound maximum length to prevent ReDoS / CPU exhaustion attacks
  if (password.length > 128) {
    return {
      valid: false,
      error: 'Password must not exceed 128 characters',
    }
  }

  // Screen against common / dictionary passwords (case-insensitive)
  const normalized = password.toLowerCase().trim()
  if (COMMON_PASSWORDS.has(normalized)) {
    return {
      valid: false,
      error: 'This password is too common or has been previously breached. Please choose a more unique passphrase.',
    }
  }

  return { valid: true }
}

export async function hashPassword(password: string): Promise<string> {
  const validation = validatePasswordStrength(password)
  if (!validation.valid) {
    throw new Error(validation.error || 'Password does not meet security requirements')
  }

  return argon2.hash(password, PROVISIONAL_ARGON2_OPTIONS)
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password)
  } catch {
    return false
  }
}

let cachedDummyHash: string | null = null

/**
 * Performs a constant-time dummy Argon2id verification for nonexistent accounts.
 * Avoids hardcoding any static hash string or secret in source code by deriving
 * a synthetic dynamic hash on startup with cryptographically random entropy.
 */
export async function verifyDummyPassword(password: string): Promise<boolean> {
  if (!cachedDummyHash) {
    const syntheticEntropy = crypto.randomBytes(32).toString('hex')
    cachedDummyHash = await argon2.hash(syntheticEntropy, PROVISIONAL_ARGON2_OPTIONS)
  }

  try {
    await argon2.verify(cachedDummyHash, password)
  } catch {
    // Ignore verification errors
  }

  return false
}
