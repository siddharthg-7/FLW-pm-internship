import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { LOCALES } from "./lib/languages"

export const locales = LOCALES

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  // 1. Check if the path starts with a supported locale (e.g. /hi/about, /te, /ta/login)
  const segments = pathname.split("/").filter(Boolean)
  const potentialLocale = segments[0]
  const isLocalePrefixed = potentialLocale && locales.includes(potentialLocale)
  const currentLocale = isLocalePrefixed ? potentialLocale : "en"

  // Subpath without the locale prefix (e.g. /hi/about -> /about, /hi -> /)
  const subpath = isLocalePrefixed
    ? "/" + segments.slice(1).join("/")
    : pathname

  // 2. Layer 1: Edge UX Gate for admin routes (/admin, /admin/*, /<locale>/admin, /<locale>/admin/*)
  const isAdminRoute = subpath === "/admin" || subpath.startsWith("/admin/")

  if (isAdminRoute) {
    const isProd = process.env.NODE_ENV === "production"
    const hasSessionCookie = isProd
      ? request.cookies.has("__Host-flw-session")
      : request.cookies.has("flw-session") || request.cookies.has("__Host-flw-session")

    if (!hasSessionCookie) {
      const loginPath = isLocalePrefixed ? `/${currentLocale}/login` : "/login"
      const loginUrl = new URL(loginPath, request.url)
      loginUrl.searchParams.set("redirect", pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  // 3. If locale-prefixed, rewrite internally to the actual Next.js App Router route
  // This allows URLs like /hi/about, /te/support, /ta/login to work without 404s
  if (isLocalePrefixed) {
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

  // 4. Default un-prefixed routes (English or root)
  const response = NextResponse.next()
  return response
}

export const config = {
  // Match all pathnames except for static files, api routes, icons and animations
  matcher: [
    "/",
    "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|animations|images).*)",
  ],
}
