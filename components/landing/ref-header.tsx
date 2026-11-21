"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { LanguageSwitcher } from "@/components/language-switcher"
import { useLanguage } from "@/hooks/use-language"
import { LOCALES } from "@/lib/languages"
import { getCurrentUserAction } from "@/features/authentication/actions/login"
import { logoutAction } from "@/features/authentication/actions/logout"
import { toast } from "sonner"
import { Sparkles, Bookmark, User, LogOut } from "lucide-react"

interface HeaderUser {
  id: string
  email: string
  fullName: string
  role: "STUDENT" | "ADMIN"
}

export function RefHeader() {
  const { t, language } = useLanguage()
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
    getCurrentUserAction().then((user) => {
      if (isMounted) setCurrentUser(user)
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
          {/* Brand */}
          <Link href={getLocalizedHref("/")} className="brand">
            <span className="brand__glyph">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 21s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 11c0 5.65-7 10-7 10Z"
                  fill="currentColor"
                />
              </svg>
            </span>
            <span className="brand__name">PM Internship</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="nav">
            <a href="#streams">Pillars</a>
            <a href="#journey">Journey</a>
            <a href="#packages">Streams</a>
            <a href="#stories">Stories</a>
            <a href="#faq">FAQ</a>
            {currentUser?.role === "STUDENT" && (
              <>
                <Link href={getLocalizedHref("/student")} className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  My Matches
                </Link>
                <Link href={getLocalizedHref("/student/saved")} className="inline-flex items-center gap-1.5">
                  <Bookmark className="w-3.5 h-3.5 text-slate-500" />
                  Saved
                </Link>
              </>
            )}
            {currentUser?.role === "ADMIN" && (
              <Link href="/admin" className="font-semibold text-rose-800">
                Admin Portal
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
                <span className="hidden sm:inline-flex text-xs font-semibold px-2.5 py-1 rounded-full bg-[#1e3626]/10 text-[#1e3626]">
                  {currentUser.fullName || currentUser.email.split("@")[0]}
                </span>
                <button
                  onClick={handleLogout}
                  className="pill pill--ghost !py-1.5 !px-3 !text-xs"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5 text-[#1e3626]" />
                  <span className="hidden md:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login" className="pill pill--ghost !py-2 !px-4 !text-xs sm:!text-sm">
                  Sign In
                </Link>
                <a href="#internship-form" className="pill pill--moss !py-2 !px-4 !text-xs sm:!text-sm">
                  <span>Explore</span>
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
        <a href="#streams" onClick={() => setDrawerOpen(false)}>Pillars</a>
        <a href="#journey" onClick={() => setDrawerOpen(false)}>Journey</a>
        <a href="#packages" onClick={() => setDrawerOpen(false)}>Streams</a>
        <a href="#stories" onClick={() => setDrawerOpen(false)}>Stories</a>
        <a href="#faq" onClick={() => setDrawerOpen(false)}>FAQ</a>
        <a href="#internship-form" onClick={() => setDrawerOpen(false)}>Find Opportunities</a>

        {currentUser?.role === "STUDENT" && (
          <Link href="/student" onClick={() => setDrawerOpen(false)} className="text-emerald-800">
            Student Dashboard
          </Link>
        )}

        <div className="pt-6 flex flex-col gap-3">
          {currentUser ? (
            <button onClick={handleLogout} className="pill pill--ghost">
              Sign Out
            </button>
          ) : (
            <>
              <Link href="/login" className="pill pill--ghost" onClick={() => setDrawerOpen(false)}>
                Sign In
              </Link>
              <Link href="/register" className="pill pill--moss" onClick={() => setDrawerOpen(false)}>
                Register Free
              </Link>
            </>
          )}
        </div>
      </div>
    </>
  )
}
