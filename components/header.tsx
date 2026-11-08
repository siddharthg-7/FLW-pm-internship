"use client"

import { Button } from "@/components/ui/button"
import { LanguageSwitcher } from "@/components/language-switcher"
import { useLanguage } from "@/hooks/use-language"
import { User, Settings, Bookmark } from "lucide-react"
import Link from "next/link"

export function Header() {
  const { t } = useLanguage()

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <div className="bg-blue-600 text-white px-3 py-2 rounded-lg font-bold text-lg">PM</div>
            <div className="hidden sm:block">
              <div className="font-bold text-gray-900 text-lg">{t.title}</div>
              <div className="text-xs text-gray-500">AI-Powered Recommendations</div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8">
            <Link href="/" className="text-blue-600 font-medium hover:text-blue-700">
              {t.nav.home}
            </Link>
            <Link href="/about" className="text-gray-600 hover:text-gray-900">
              {t.nav.about}
            </Link>
            <Link href="/success-stories" className="text-gray-600 hover:text-gray-900">
              {t.nav.success}
            </Link>
            <Link href="/faq" className="text-gray-600 hover:text-gray-900">
              {t.nav.faq}
            </Link>
            <Link href="/support" className="text-gray-600 hover:text-gray-900">
              {t.nav.support}
            </Link>
            <Link href="/student/saved" className="text-gray-600 hover:text-blue-600 flex items-center gap-1.5 font-medium transition-colors">
              <Bookmark className="h-4 w-4" />
              <span>Saved</span>
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link href="/login">
              <Button variant="ghost" size="sm" className="gap-2 text-gray-600 hover:text-gray-900">
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">{t.nav.studentLogin}</span>
              </Button>
            </Link>
            <Link href="/admin">
              <Button size="sm" className="gap-2 bg-blue-600 hover:bg-blue-700">
                <Settings className="h-4 w-4" />
                <span className="hidden sm:inline">{t.nav.adminPortal}</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </header>
  )
}
