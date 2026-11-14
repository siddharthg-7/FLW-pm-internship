import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import createMiddleware from "next-intl/middleware"
import { LOCALES } from "./lib/languages"

// 26 Indian languages + English locales
export const locales = LOCALES

const intlMiddleware = createMiddleware({
  locales,
  defaultLocale: "en",
  localePrefix: "as-needed",
})

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // 1. Layer 1: Edge UX Gate for admin routes (/admin or /<locale>/admin)
  // Fast client redirect if session cookie is missing; zero DB calls at Edge
  const isAdminRoute =
    pathname.startsWith("/admin") ||
    locales.some((l) => pathname.startsWith(`/${l}/admin`))

  if (isAdminRoute) {
    const isProd = process.env.NODE_ENV === "production"
    const hasSessionCookie = isProd
      ? request.cookies.has("__Host-flw-session")
      : request.cookies.has("flw-session") || request.cookies.has("__Host-flw-session")

    if (!hasSessionCookie) {
      const loginUrl = new URL("/login", request.url)
      loginUrl.searchParams.set("redirect", pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  // 2. Pass request through next-intl localization routing
  return intlMiddleware(request)
}

export const config = {
  // Match all pathnames except for static files, api routes, icons and animations
  matcher: [
    "/",
    "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|animations|images).*)",
  ],
}
