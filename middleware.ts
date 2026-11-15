import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { LOCALES } from "./lib/languages"

export const locales = LOCALES

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  // 1. Never intercept static assets, chunks, or api endpoints
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next()
  }

  // 2. Canonical redirect: /en or /en/* should redirect to clean unprefixed root or path
  if (pathname === "/en") {
    return NextResponse.redirect(new URL(`/${search}`, request.url))
  }
  if (pathname.startsWith("/en/")) {
    const cleanPath = pathname.replace(/^\/en/, "")
    return NextResponse.redirect(new URL(`${cleanPath}${search}`, request.url))
  }

  // 3. Inspect locale prefix (e.g. /hi, /te, /mr, etc.)
  const segments = pathname.split("/").filter(Boolean)
  const potentialLocale = segments[0]
  const isRegionalLocale = Boolean(
    potentialLocale && potentialLocale !== "en" && locales.includes(potentialLocale)
  )

  if (isRegionalLocale) {
    const currentLocale = potentialLocale!
    const subpath = "/" + segments.slice(1).join("/")

    // Layer 1: Edge UX Gate for regional admin routes (e.g. /hi/admin)
    const isAdminRoute = subpath === "/admin" || subpath.startsWith("/admin/")
    if (isAdminRoute) {
      const isProd = process.env.NODE_ENV === "production"
      const hasSessionCookie = isProd
        ? request.cookies.has("__Host-flw-session")
        : request.cookies.has("flw-session") || request.cookies.has("__Host-flw-session")

      if (!hasSessionCookie) {
        const loginUrl = new URL(`/${currentLocale}/login`, request.url)
        loginUrl.searchParams.set("redirect", pathname)
        return NextResponse.redirect(loginUrl)
      }
    }

    // Rewrite internally to the base route (e.g. /hi -> /, /hi/about -> /about)
    const rewriteUrl = new URL(`${subpath}${search}`, request.url)
    const response = NextResponse.rewrite(rewriteUrl)
    response.headers.set("x-next-locale", currentLocale)
    response.cookies.set("NEXT_LOCALE", currentLocale, {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
    })
    return response
  }

  // 4. Default locale (English) for all unprefixed routes (/, /about, /login, /admin, etc.)
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/")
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

  const response = NextResponse.next()
  response.headers.set("x-next-locale", "en")
  response.cookies.set("NEXT_LOCALE", "en", {
    path: "/",
    maxAge: 31536000,
    sameSite: "lax",
  })
  return response
}

export const config = {
  matcher: [
    "/",
    "/((?!api|_next|favicon.ico|icon.svg|animations|images|.*\\..*).*)",
  ],
}
