/**
 * URL validation utilities for external internship application and source links.
 * Enforces strict HTTPS protocol and guards against pseudo-protocols, XSS vectors, and malformed inputs.
 */

export function isSafeHttpsUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!trimmed) return false

  // Reject dangerous pseudo-protocols or embedded schemes
  const lower = trimmed.toLowerCase()
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:') ||
    lower.startsWith('http:')
  ) {
    return false
  }

  try {
    const parsed = new URL(trimmed)
    // Strictly permit only https: protocol
    if (parsed.protocol !== 'https:') {
      return false
    }
    // Hostname must be present and non-empty
    if (!parsed.hostname || parsed.hostname.trim().length === 0) {
      return false
    }
    return true
  } catch {
    return false
  }
}
