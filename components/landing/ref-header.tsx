"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { LanguageSwitcher } from "@/components/language-switcher"
import { SchemeLogo } from "@/components/ui/scheme-logo"
import { useLanguage } from "@/hooks/use-language"
import { getLandingCopy } from "@/lib/landing-i18n"
import { LOCALES } from "@/lib/languages"
import { getCurrentUserAction } from "@/features/authentication/actions/login"
import { logoutAction } from "@/features/authentication/actions/logout"
import { toast } from "sonner"
import { Sparkles, Bookmark, LogOut } from "lucide-react"

interface HeaderUser {
  id: string
  email: string
  fullName: string
  role: "STUDENT" | "ADMIN"
}

export function RefHeader() {
  const { language } = useLanguage()
  const copy = getLandingCopy(language)
  const pathname = usePathname() || "/"
  const router = useRouter()
  const [scrolled, setScrolled] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [currentUser, setCurrentUser] = useState<HeaderUser | null>(null)

  const isLandingPage =
    pathname === "/" ||
    LOCALES.some((l) => pathname === `/${l}`)

  const normalizePath = (p: string) => {
    const segs = p.split("/").filter(Boolean)
    if (segs[0] && LOCALES.includes(segs[0])) {
      return "/" + segs.slice(1).join("/")
    }
    return p || "/"
  }
  const cleanPathname = normalizePath(pathname)

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    let isMounted = true
    getCurrentUserAction()
      .then((user) => {
        if (isMounted) setCurrentUser(user)
      })
      .catch((err) => {
        console.warn("[RefHeader] Could not fetch current user session:", err)
      })
    return () => {
      isMounted = false
    }
  }, [pathname])

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  const handleLogout = async () => {
    await logoutAction()
    setCurrentUser(null)
    toast.success("Signed out successfully.")
    router.push("/")
    router.refresh()
  }

  const getLocalizedHref = (href: string) => {
    const targetLang = language || "en"
    if (targetLang === "en") return href
    if (href === "/") return `/${targetLang}`
    if (href.startsWith("/#")) return `/${targetLang}${href.slice(1)}`
    return `/${targetLang}${href}`
  }

  return (
    <>
      <header
        className={`header ${scrolled || !isLandingPage ? "scrolled" : ""} ${!isLandingPage ? "!sticky !top-0" : ""}`}
        id="header"
      >
        <div className="wrap header__inner">
          {/* Professional Scheme Logo */}
          <Link href={getLocalizedHref("/")} className="flex-shrink-0 hover:opacity-95 transition-opacity">
            <SchemeLogo />
          </Link>

          {/* Unified Desktop Navigation */}
          <nav className="nav">
            <Link href={getLocalizedHref("/")} className={cleanPathname === "/" ? "active" : ""}>
              {copy.nav.home}
            </Link>
            <Link href={getLocalizedHref("/about")} className={cleanPathname === "/about" ? "active" : ""}>
              {copy.nav.about}
            </Link>
            <Link href={getLocalizedHref("/#internship-form")}>
              {copy.nav.opportunities}
            </Link>
            <Link href={getLocalizedHref("/success-stories")} className={cleanPathname === "/success-stories" ? "active" : ""}>
              {copy.nav.stories}
            </Link>
            <Link href={getLocalizedHref("/faq")} className={cleanPathname === "/faq" ? "active" : ""}>
              {copy.nav.faq}
            </Link>
            <Link href={getLocalizedHref("/support")} className={cleanPathname === "/support" ? "active" : ""}>
              {copy.nav.support}
            </Link>
            {currentUser?.role === "STUDENT" && (
              <>
                <Link
                  href={getLocalizedHref("/student")}
                  className={`inline-flex items-center gap-1.5 font-semibold !text-emerald-800 ${cleanPathname === "/student" ? "active" : ""}`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  {copy.nav.myMatches}
                </Link>
                <Link
                  href={getLocalizedHref("/student/saved")}
                  className={`inline-flex items-center gap-1.5 ${cleanPathname === "/student/saved" ? "active" : ""}`}
                >
                  <Bookmark className="w-3.5 h-3.5 text-slate-500" />
                  {copy.nav.saved}
                </Link>
              </>
            )}
            {currentUser?.role === "ADMIN" && (
              <Link
                href="/admin"
                className={`font-semibold !text-rose-700 ${cleanPathname.startsWith("/admin") ? "active" : ""}`}
              >
                {copy.nav.adminPortal}
              </Link>
            )}
          </nav>

          {/* Header Right Actions */}
          <div className="header__cta">
            <div className="scale-90 origin-right">
              <LanguageSwitcher />
            </div>

            {currentUser ? (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-flex text-xs font-semibold px-2.5 py-1 rounded-full bg-[#0f2b48]/10 text-[#0f2b48]">
                  {currentUser.fullName || currentUser.email.split("@")[0]}
                </span>
                <button
                  onClick={handleLogout}
                  className="pill pill--ghost !py-1.5 !px-3 !text-xs"
                  title={copy.nav.signOut}
                >
                  <LogOut className="w-3.5 h-3.5 text-[#0f2b48]" />
                  <span className="hidden md:inline">{copy.nav.signOut}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href={getLocalizedHref("/login")}
                  className={`pill pill--ghost !py-2 !px-4 !text-xs sm:!text-sm ${cleanPathname === "/login" ? "!border-[#0f2b48] !bg-[#0f2b48]/5" : ""}`}
                >
                  {copy.nav.signIn}
                </Link>
                <Link
                  href={getLocalizedHref("/register")}
                  className="pill pill--moss !py-2 !px-4 !text-xs sm:!text-sm"
                >
                  <span>{copy.nav.registerFree}</span>
                  <span className="ico !w-6 !h-6">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </Link>
              </div>
            )}

            {/* Mobile Hamburger */}
            <button
              className={`burger ${drawerOpen ? "open" : ""}`}
              id="burger"
              aria-label="Menu"
              onClick={() => setDrawerOpen(!drawerOpen)}
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <div className={`drawer ${drawerOpen ? "open" : ""}`} id="drawer">
        <Link href={getLocalizedHref("/")} onClick={() => setDrawerOpen(false)}>{copy.nav.home}</Link>
        <Link href={getLocalizedHref("/about")} onClick={() => setDrawerOpen(false)}>{copy.nav.about}</Link>
        <Link href={getLocalizedHref("/#internship-form")} onClick={() => setDrawerOpen(false)}>{copy.nav.opportunities}</Link>
        <Link href={getLocalizedHref("/success-stories")} onClick={() => setDrawerOpen(false)}>{copy.nav.stories}</Link>
        <Link href={getLocalizedHref("/faq")} onClick={() => setDrawerOpen(false)}>{copy.nav.faq}</Link>
        <Link href={getLocalizedHref("/support")} onClick={() => setDrawerOpen(false)}>{copy.nav.support}</Link>

        {currentUser?.role === "STUDENT" && (
          <>
            <Link href={getLocalizedHref("/student")} onClick={() => setDrawerOpen(false)} className="text-emerald-800">
              {copy.nav.myMatches}
            </Link>
            <Link href={getLocalizedHref("/student/saved")} onClick={() => setDrawerOpen(false)}>
              {copy.nav.saved}
            </Link>
          </>
        )}

        {currentUser?.role === "ADMIN" && (
          <Link href="/admin" onClick={() => setDrawerOpen(false)} className="text-rose-700">
            {copy.nav.adminPortal}
          </Link>
        )}

        <div className="pt-6 flex flex-col gap-3">
          {currentUser ? (
            <button onClick={handleLogout} className="pill pill--ghost">
              {copy.nav.signOut}
            </button>
          ) : (
            <>
              <Link href={getLocalizedHref("/login")} className="pill pill--ghost" onClick={() => setDrawerOpen(false)}>
                {copy.nav.signIn}
              </Link>
              <Link href={getLocalizedHref("/register")} className="pill pill--moss" onClick={() => setDrawerOpen(false)}>
                {copy.nav.registerFree}
              </Link>
            </>
          )}
        </div>
      </div>
    </>
  )
}
