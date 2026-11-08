import { cookies } from 'next/headers'

export function getSessionCookieName(): string {
  return process.env.NODE_ENV === 'production' ? '__Host-flw-session' : 'flw-session'
}

export function getSessionCookieOptions(maxAgeSeconds: number = 30 * 24 * 60 * 60) {
  const isProd = process.env.NODE_ENV === 'production'
  return {
    name: getSessionCookieName(),
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  }
}

export function setSessionCookie(token: string, maxAgeSeconds?: number) {
  const options = getSessionCookieOptions(maxAgeSeconds)
  cookies().set(options.name, token, options)
}

export function clearSessionCookie() {
  const cookieStore = cookies()
  const options = getSessionCookieOptions(0)
  cookieStore.set(options.name, '', { ...options, maxAge: 0 })
  // Purge alternate name as well to prevent token persistence across environment changes
  const fallbackName = options.name === '__Host-flw-session' ? 'flw-session' : '__Host-flw-session'
  try {
    cookieStore.set(fallbackName, '', { ...options, name: fallbackName, maxAge: 0 })
  } catch {}
}

export function readSessionCookie(): string | undefined {
  const cookieName = getSessionCookieName()
  const primary = cookies().get(cookieName)?.value
  if (primary) return primary
  // Fallback to secondary name to handle environment switching
  const secondaryName = cookieName === '__Host-flw-session' ? 'flw-session' : '__Host-flw-session'
  return cookies().get(secondaryName)?.value
}
