"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { LanguageSwitcher } from "@/components/language-switcher"
import { useLanguage } from "@/hooks/use-language"
import { LOCALES } from "@/lib/languages"
import { User, ShieldCheck, Menu, X, Bookmark, Sparkles, LogOut } from "lucide-react"
import { getCurrentUserAction } from "@/features/authentication/actions/login"
import { logoutAction } from "@/features/authentication/actions/logout"
import { toast } from "sonner"

interface HeaderUser {
  id: string
  email: string
  fullName: string
  role: "STUDENT" | "ADMIN"
}

export function Header() {
  const { t, language } = useLanguage()
  const pathname = usePathname()
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeHash, setActiveHash] = useState("")
  const [currentUser, setCurrentUser] = useState<HeaderUser | null>(null)

  useEffect(() => {
    let isMounted = true
    getCurrentUserAction()
      .then((user) => {
        if (isMounted) setCurrentUser(user)
      })
      .catch((err) => {
        console.warn("[Header] Could not fetch current user session:", err)
      })
    return () => {
      isMounted = false
    }
  }, [pathname])

  useEffect(() => {
    if (typeof window !== "undefined") {
      setActiveHash(window.location.hash)
      const handleHashChange = () => setActiveHash(window.location.hash)
      window.addEventListener("hashchange", handleHashChange)
      return () => window.removeEventListener("hashchange", handleHashChange)
    }
  }, [])

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false)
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
    if (targetLang === "en") {
      return href
    }
    if (href === "/") return `/${targetLang}`
    if (href.startsWith("/#")) return `/${targetLang}${href.slice(1)}`
    return `/${targetLang}${href}`
  }

  const baseNavLinks = [
    { href: "/", label: t.nav.home, key: "home" },
    { href: "/about", label: t.nav.about, key: "about" },
    { href: "/#internship-form", label: t.nav.opportunities || "Opportunities", key: "opportunities" },
    { href: "/success-stories", label: t.nav.success, key: "success" },
    { href: "/faq", label: t.nav.faq, key: "faq" },
    { href: "/support", label: t.nav.support, key: "support" },
  ]

  const studentNavLinks = currentUser?.role === "STUDENT"
    ? [
        { href: "/student", label: "My Matches", key: "matches" },
        { href: "/student/saved", label: "Saved", key: "saved" },
      ]
    : []

  const navLinks = [...studentNavLinks, ...baseNavLinks]

  const checkIsActive = (href: string) => {
    const segments = pathname.split("/").filter(Boolean)
    const normalizedPath =
      segments[0] && LOCALES.includes(segments[0])
        ? "/" + segments.slice(1).join("/")
        : pathname

    if (href === "/") {
      return (normalizedPath === "/" || normalizedPath === "") && !activeHash
    }
    if (href === "/#internship-form") {
      return (normalizedPath === "/" || normalizedPath === "") && activeHash === "#internship-form"
    }
    return normalizedPath === href || normalizedPath.startsWith(`${href}/`)
  }

  return (
    <header className="sticky top-0 z-50 w-full px-3 sm:px-6 lg:px-8 pt-3 pb-2 transition-all">
      <div className="max-w-7xl mx-auto bg-white/90 backdrop-blur-md border border-gray-200/80 shadow-[0_2px_12px_rgba(0,0,0,0.04)] rounded-2xl px-4 sm:px-6 py-2.5 transition-all">
        <div className="flex items-center justify-between">
          {/* LEFT — Brand Identity */}
          <Link
            href={getLocalizedHref("/")}
            className="flex items-center gap-3 group focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-xl"
            aria-label={`${t.title} - Home`}
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-blue-600 text-white rounded-xl font-bold text-base flex items-center justify-center shadow-sm shadow-blue-500/20 group-hover:bg-blue-700 transition-colors">
              PM
            </div>
            <div className="flex flex-col text-left">
              <span className="font-semibold text-gray-900 text-sm sm:text-base leading-tight tracking-tight">
                {t.title}
              </span>
              <span className="text-[11px] font-medium text-gray-500 leading-tight">
                AI-Powered Recommendations
              </span>
            </div>
          </Link>

          {/* CENTER — Navigation Links (Desktop) */}
          <nav
            className="hidden lg:flex items-center gap-1 xl:gap-2"
            aria-label="Primary Navigation"
          >
            {navLinks.map((link) => {
              const active = checkIsActive(link.href)
              return (
                <Link
                  key={link.key}
                  href={getLocalizedHref(link.href)}
                  className={`relative px-3 py-1.5 text-sm font-medium transition-all rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 group ${
                    active
                      ? "text-blue-600 font-semibold"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/70"
                  }`}
                  aria-current={active ? "page" : undefined}
                >
                  <span>{link.label}</span>
                  {active && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-blue-600 rounded-full animate-in fade-in duration-200" />
                  )}
                </Link>
              )
            })}
          </nav>

          {/* RIGHT — Actions (Desktop) */}
          <div className="hidden sm:flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />

            {currentUser ? (
              <div className="flex items-center gap-2">
                {currentUser.role === "STUDENT" ? (
                  <Link href={getLocalizedHref("/student")} tabIndex={-1}>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 text-blue-700 border-blue-200 bg-blue-50/50 hover:bg-blue-100/60 font-medium text-xs sm:text-sm h-9 px-3 rounded-lg"
                    >
                      <Sparkles className="h-4 w-4 text-blue-600" />
                      <span className="max-w-[120px] truncate">{currentUser.fullName}</span>
                    </Button>
                  </Link>
                ) : (
                  <Link href={getLocalizedHref("/admin")} tabIndex={-1}>
                    <Button
                      size="sm"
                      className="gap-2 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs sm:text-sm h-9 px-3.5 rounded-lg shadow-sm"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>Admin Portal</span>
                    </Button>
                  </Link>
                )}

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="gap-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 text-xs sm:text-sm h-9 px-2.5 rounded-lg"
                  title="Sign Out"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden md:inline">Sign Out</span>
                </Button>
              </div>
            ) : (
              <>
                <Link href={getLocalizedHref("/login")} tabIndex={-1}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100/80 font-medium text-xs sm:text-sm h-9 px-3 rounded-lg focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <User className="h-4 w-4 text-gray-500" />
                    <span>{t.nav.studentLogin}</span>
                  </Button>
                </Link>

                <Link href={getLocalizedHref("/admin")} tabIndex={-1}>
                  <Button
                    size="sm"
                    className="gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs sm:text-sm h-9 px-3.5 rounded-lg shadow-sm shadow-blue-500/20 hover:shadow transition-all focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>{t.nav.adminPortal}</span>
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle Button */}
          <div className="flex sm:hidden items-center gap-2">
            <LanguageSwitcher align="end" />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {/* Mobile Menu Toggle for Tablet (sm to lg screens) */}
          <div className="hidden sm:flex lg:hidden items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors ml-1"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Responsive Mobile / Tablet Drawer Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-3 pt-3 border-t border-gray-100 flex flex-col gap-1.5 animate-in slide-in-from-top-2 duration-200">
            <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
              {navLinks.map((link) => {
                const active = checkIsActive(link.href)
                return (
                  <Link
                    key={link.key}
                    href={getLocalizedHref(link.href)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors flex items-center justify-between ${
                      active
                        ? "bg-blue-50 text-blue-700 font-semibold"
                        : "text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                    }`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span>{link.label}</span>
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
                  </Link>
                )
              })}
            </nav>

            {/* Mobile Actions */}
            <div className="pt-2 mt-1 border-t border-gray-100 flex flex-col gap-2 sm:hidden">
              {currentUser ? (
                <>
                  <div className="px-3 py-1.5 text-xs text-gray-500 font-medium">
                    Signed in as: <span className="text-gray-900 font-semibold">{currentUser.fullName}</span>
                  </div>
                  {currentUser.role === "STUDENT" && (
                    <Link href={getLocalizedHref("/student")} onClick={() => setMobileMenuOpen(false)}>
                      <Button variant="outline" size="sm" className="w-full justify-center gap-2 text-blue-700 h-9 rounded-lg font-medium">
                        <Sparkles className="h-4 w-4" />
                        <span>My Matches Dashboard</span>
                      </Button>
                    </Link>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setMobileMenuOpen(false)
                      handleLogout()
                    }}
                    className="w-full justify-center gap-2 text-red-600 hover:bg-red-50 h-9 rounded-lg font-medium"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </Button>
                </>
              ) : (
                <>
                  <Link href={getLocalizedHref("/login")} onClick={() => setMobileMenuOpen(false)}>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-center gap-2 text-gray-700 h-9 rounded-lg font-medium"
                    >
                      <User className="h-4 w-4 text-gray-500" />
                      <span>{t.nav.studentLogin}</span>
                    </Button>
                  </Link>
                  <Link href={getLocalizedHref("/admin")} onClick={() => setMobileMenuOpen(false)}>
                    <Button
                      size="sm"
                      className="w-full justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white h-9 rounded-lg font-medium shadow-sm"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>{t.nav.adminPortal}</span>
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
