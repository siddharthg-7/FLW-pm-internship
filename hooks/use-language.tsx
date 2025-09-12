"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import translations from "@/lib/translations.json"

type Language = "en" | "hi" | "te" | "bn"
type Translations = typeof translations.en

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: Translations
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("en")

  useEffect(() => {
    // Check for saved language preference or browser language
    const savedLang = localStorage.getItem("preferred-language") as Language
    const browserLang = navigator.language.split("-")[0] as Language

    if (savedLang && ["en", "hi", "te", "bn"].includes(savedLang)) {
      setLanguage(savedLang)
    } else if (["hi", "te", "bn"].includes(browserLang)) {
      setLanguage(browserLang)
    }
  }, [])

  const handleSetLanguage = (lang: Language) => {
    setLanguage(lang)
    localStorage.setItem("preferred-language", lang)
  }

  const t = translations[language] as Translations

  return (
    <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider")
  }
  return context
}
