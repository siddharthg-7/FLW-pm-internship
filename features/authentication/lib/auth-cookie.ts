import { cookies, headers } from 'next/headers'

function isLocalhostOrigin(): boolean {
  try {
    const host = headers().get('host') || ''
    const proto = headers().get('x-forwarded-proto') || ''
    if (host.includes('localhost') || host.includes('127.0.0.1')) {
      return proto !== 'https'
    }
  } catch {}
  return false
}

export function getSessionCookieName(): string {
  const isLocal = isLocalhostOrigin()
  return process.env.NODE_ENV === 'production' && !isLocal ? '__Host-flw-session' : 'flw-session'
}

export function getSessionCookieOptions(maxAgeSeconds: number = 30 * 24 * 60 * 60) {
  const isLocal = isLocalhostOrigin()
  const isProd = process.env.NODE_ENV === 'production' && !isLocal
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
  try {
    const options = getSessionCookieOptions(maxAgeSeconds)
    cookies().set(options.name, token, options)
  } catch (err) {
    // Gracefully handled outside request context
  }
}

export function clearSessionCookie() {
  try {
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
  } catch (err) {
    // Gracefully handled outside request context
  }
}

export function readSessionCookie(): string | undefined {
  try {
    const isProd = process.env.NODE_ENV === 'production'
    const cookieName = getSessionCookieName()
    const token = cookies().get(cookieName)?.value

    // In production, strictly enforce the __Host- prefix; never downgrade to insecure non-prefixed cookie
    if (isProd) {
      return token
    }

    // In development, accept flw-session or fallback to __Host-flw-session if testing SSL locally
    return token || cookies().get('flw-session')?.value
  } catch {
    return undefined
  }
}
