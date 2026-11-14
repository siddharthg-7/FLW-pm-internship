"use client"

import { useState, useMemo } from "react"
import { Globe, Loader2, Search, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLanguage } from "@/hooks/use-language"
import { LANGUAGES, getLanguageByCode } from "@/lib/languages"

interface LanguageSwitcherProps {
  className?: string
  align?: "start" | "end" | "center"
}

export function LanguageSwitcher({ className = "", align = "end" }: LanguageSwitcherProps) {
  const { language, setLanguage, isTranslating } = useLanguage()
  const [search, setSearch] = useState("")

  const currentLang = useMemo(() => getLanguageByCode(language), [language])

  const filteredLanguages = useMemo(() => {
    if (!search.trim()) return LANGUAGES
    const q = search.toLowerCase()
    return LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    )
  }, [search])

  return (
    <DropdownMenu onOpenChange={(open) => !open && setSearch("")}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={isTranslating}
          className={`gap-2 bg-white/70 hover:bg-gray-100/80 border-gray-200/80 text-gray-700 h-9 rounded-lg font-medium text-xs sm:text-sm px-2.5 sm:px-3 focus-visible:ring-2 focus-visible:ring-blue-600 transition-all ${className}`}
          aria-label={`Select language. Current language: ${currentLang.name}`}
        >
          {isTranslating ? (
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          ) : (
            <Globe className="h-4 w-4 text-gray-500" />
          )}
          <span className="hidden sm:inline font-medium">
            {isTranslating ? "Translating..." : currentLang.nativeName}
          </span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align={align}
        className="w-64 rounded-xl shadow-xl border-gray-200/80 p-2 bg-white/95 backdrop-blur-md"
      >
        {/* Search Input for fast language discovery */}
        <div className="relative mb-2 px-1">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search 26 Indian languages..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-2 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-600 placeholder:text-gray-400"
            autoFocus
          />
        </div>

        {/* Scrollable Language List */}
        <div className="max-h-64 overflow-y-auto space-y-0.5 pr-1 text-xs">
          {filteredLanguages.length === 0 ? (
            <div className="py-4 text-center text-gray-400 text-xs">
              No language found matching &ldquo;{search}&rdquo;
            </div>
          ) : (
            filteredLanguages.map((lang) => {
              const active = language === lang.code
              return (
                <DropdownMenuItem
                  key={lang.code}
                  onClick={() => setLanguage(lang.code)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1.5 flex items-center justify-between text-xs transition-colors ${
                    active
                      ? "bg-blue-50 text-blue-700 font-semibold"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <div className="flex flex-col">
                    <span className="font-medium text-gray-900">{lang.nativeName}</span>
                    <span className="text-[10px] text-gray-500">{lang.name}</span>
                  </div>
                  {active && <Check className="h-3.5 w-3.5 text-blue-600 ml-auto" />}
                </DropdownMenuItem>
              )
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
