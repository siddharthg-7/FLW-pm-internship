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

  // 2. Direct redirect from root '/' to '/hi' (or preferred language)
  if (pathname === "/") {
    const savedLocale = request.cookies.get("NEXT_LOCALE")?.value
    const targetLocale = savedLocale && locales.includes(savedLocale) ? savedLocale : "hi"
    return NextResponse.redirect(new URL(`/${targetLocale}`, request.url))
  }

  // 3. Inspect locale prefix
  const segments = pathname.split("/").filter(Boolean)
  const potentialLocale = segments[0]
  const isLocalePrefixed = potentialLocale && locales.includes(potentialLocale)
  const currentLocale = isLocalePrefixed ? potentialLocale : "hi"

  // 4. If path lacks locale prefix (e.g. /about, /login, /admin), redirect to localized version
  if (!isLocalePrefixed) {
    const savedLocale = request.cookies.get("NEXT_LOCALE")?.value
    const targetLocale = savedLocale && locales.includes(savedLocale) ? savedLocale : "hi"
    return NextResponse.redirect(new URL(`/${targetLocale}${pathname}${search}`, request.url))
  }

  // Subpath without the locale prefix (e.g. /hi/about -> /about, /hi -> /)
  const subpath = "/" + segments.slice(1).join("/")

  // 5. Layer 1: Edge UX Gate for admin routes (/hi/admin, /<locale>/admin/*)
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

  // 6. Rewrite internally to the matching Next.js App Router route
  // e.g. /hi -> /, /hi/about -> /about, /te/support -> /support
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

export const config = {
  matcher: [
    "/",
    "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|animations|images).*)",
  ],
}
