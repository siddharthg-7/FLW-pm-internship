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
  const pathname = usePathname()
  const router = useRouter()
  const [scrolled, setScrolled] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [currentUser, setCurrentUser] = useState<HeaderUser | null>(null)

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
      <header className={`header ${scrolled ? "scrolled" : ""}`} id="header">
        <div className="wrap header__inner">
          {/* Professional Scheme Logo */}
          <Link href={getLocalizedHref("/")} className="hover:opacity-95 transition-opacity">
            <SchemeLogo />
          </Link>

          {/* Desktop Navigation */}
          <nav className="nav">
            <a href="#streams">{copy.nav.pillars}</a>
            <a href="#journey">{copy.nav.journey}</a>
            <a href="#packages">{copy.nav.streams}</a>
            <a href="#stories">{copy.nav.stories}</a>
            <a href="#faq">{copy.nav.faq}</a>
            {currentUser?.role === "STUDENT" && (
              <>
                <Link href={getLocalizedHref("/student")} className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  {copy.nav.myMatches}
                </Link>
                <Link href={getLocalizedHref("/student/saved")} className="inline-flex items-center gap-1.5">
                  <Bookmark className="w-3.5 h-3.5 text-slate-500" />
                  {copy.nav.saved}
                </Link>
              </>
            )}
            {currentUser?.role === "ADMIN" && (
              <Link href="/admin" className="font-semibold text-rose-700">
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
                <Link href="/login" className="pill pill--ghost !py-2 !px-4 !text-xs sm:!text-sm">
                  {copy.nav.signIn}
                </Link>
                <a href="#internship-form" className="pill pill--moss !py-2 !px-4 !text-xs sm:!text-sm">
                  <span>{copy.nav.explore}</span>
                  <span className="ico !w-6 !h-6">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </a>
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
        <a href="#streams" onClick={() => setDrawerOpen(false)}>{copy.nav.pillars}</a>
        <a href="#journey" onClick={() => setDrawerOpen(false)}>{copy.nav.journey}</a>
        <a href="#packages" onClick={() => setDrawerOpen(false)}>{copy.nav.streams}</a>
        <a href="#stories" onClick={() => setDrawerOpen(false)}>{copy.nav.stories}</a>
        <a href="#faq" onClick={() => setDrawerOpen(false)}>{copy.nav.faq}</a>
        <a href="#internship-form" onClick={() => setDrawerOpen(false)}>{copy.nav.findOpportunities}</a>

        {currentUser?.role === "STUDENT" && (
          <Link href="/student" onClick={() => setDrawerOpen(false)} className="text-emerald-800">
            {copy.nav.myMatches}
          </Link>
        )}

        <div className="pt-6 flex flex-col gap-3">
          {currentUser ? (
            <button onClick={handleLogout} className="pill pill--ghost">
              {copy.nav.signOut}
            </button>
          ) : (
            <>
              <Link href="/login" className="pill pill--ghost" onClick={() => setDrawerOpen(false)}>
                {copy.nav.signIn}
              </Link>
              <Link href="/register" className="pill pill--moss" onClick={() => setDrawerOpen(false)}>
                {copy.nav.registerFree}
              </Link>
            </>
          )}
        </div>
      </div>
    </>
  )
}
