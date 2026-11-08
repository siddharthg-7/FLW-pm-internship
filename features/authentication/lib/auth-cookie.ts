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
  const isProd = process.env.NODE_ENV === 'production'
  const options = getSessionCookieOptions(0)

  // In production, strictly clear the __Host- prefix cookie with secure flag
  cookieStore.set(options.name, '', { ...options, maxAge: 0 })

  // If in development or transition, ensure any dev cookie is also cleared
  if (!isProd) {
    try {
      cookieStore.set('flw-session', '', { ...options, name: 'flw-session', secure: false, maxAge: 0 })
    } catch {}
  }
}

export function readSessionCookie(): string | undefined {
  const isProd = process.env.NODE_ENV === 'production'
  const cookieName = getSessionCookieName()
  const token = cookies().get(cookieName)?.value

  // In production, strictly enforce the __Host- prefix; never downgrade to insecure non-prefixed cookie
  if (isProd) {
    return token
  }

  // In development, accept flw-session or fallback to __Host-flw-session if testing SSL locally
  return token || cookies().get('flw-session')?.value
}
