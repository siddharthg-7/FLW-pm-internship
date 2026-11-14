"use client"

import { Globe } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useLanguage } from "@/hooks/use-language"

const languages = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "hi", name: "Hindi", nativeName: "हिंदी" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు" },
  { code: "bn", name: "Bengali", nativeName: "বাংলা" },
] as const

interface LanguageSwitcherProps {
  className?: string
  align?: "start" | "end" | "center"
}

export function LanguageSwitcher({ className = "", align = "end" }: LanguageSwitcherProps) {
  const { language, setLanguage } = useLanguage()

  const currentLang = languages.find((l) => l.code === language) || languages[0]

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={`gap-2 bg-white/70 hover:bg-gray-100/80 border-gray-200/80 text-gray-700 h-9 rounded-lg font-medium text-xs sm:text-sm px-2.5 sm:px-3 focus-visible:ring-2 focus-visible:ring-blue-600 ${className}`}
          aria-label={`Select language. Current language: ${currentLang.name}`}
        >
          <Globe className="h-4 w-4 text-gray-500" />
          <span className="hidden sm:inline">{currentLang.nativeName}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-40 rounded-xl shadow-lg border-gray-200/80">
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => setLanguage(lang.code)}
            className={`cursor-pointer rounded-lg text-sm py-2 ${
              language === lang.code ? "bg-blue-50 text-blue-700 font-semibold" : "text-gray-700 hover:bg-gray-50"
            }`}
          >
            <span className="font-medium">{lang.nativeName}</span>
            <span className="ml-auto text-xs text-muted-foreground">({lang.name})</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
