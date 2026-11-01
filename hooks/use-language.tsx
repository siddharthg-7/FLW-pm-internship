"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import translations from "@/lib/translations.json"

type Language = "en" | "hi" | "te" | "bn"
export type Translations = typeof translations.en

export type TranslationObject = Translations & {
  (key: string): any
}

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: TranslationObject
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

function getTranslationValue(dict: any, path: string): any {
  const keys = path.split(".")
  let current = dict
  for (const k of keys) {
    if (current && typeof current === "object" && k in current) {
      current = current[k]
    } else {
      return path
    }
  }
  return current
}

function createTranslationObject(dict: Translations): TranslationObject {
  const fn = (path: string) => getTranslationValue(dict, path)
  return Object.assign(fn, dict)
}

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

  const currentDict = (translations[language] || translations.en) as Translations
  const t = createTranslationObject(currentDict)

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
