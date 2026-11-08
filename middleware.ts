import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Layer 1: Edge UX Gate for admin routes
  // Fast client redirect if session cookie is missing; zero DB calls at Edge
  if (pathname.startsWith('/admin')) {
    const hasSessionCookie =
      request.cookies.has('__Host-flw-session') ||
      request.cookies.has('flw-session')

    if (!hasSessionCookie) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
