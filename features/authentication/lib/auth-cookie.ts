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
  const options = getSessionCookieOptions(0)
  cookies().set(options.name, '', { ...options, maxAge: 0 })
}

export function readSessionCookie(): string | undefined {
  const cookieName = getSessionCookieName()
  return cookies().get(cookieName)?.value
}
