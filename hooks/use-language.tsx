"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { usePathname, useRouter } from "next/navigation"
import initialTranslations from "@/lib/translations.json"
import { LOCALES, getLanguageByCode } from "@/lib/languages"
import { toast } from "sonner"

export type Translations = typeof initialTranslations.en

export type TranslationObject = Translations & {
  (key: string): any
}

interface LanguageContextType {
  language: string
  setLanguage: (lang: string) => Promise<void>
  t: TranslationObject
  isTranslating: boolean
  availableLanguages: string[]
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

function getTranslationValue(dict: any, path: string): any {
  if (!dict || typeof dict !== "object") return path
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
  const [language, setLanguageState] = useState<string>("en")
  const [dictionaries, setDictionaries] = useState<Record<string, any>>(initialTranslations)
  const [isTranslating, setIsTranslating] = useState<boolean>(false)
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    // 1. Detect locale from pathname (e.g. /hi, /te/about)
    const segments = pathname.split("/").filter(Boolean)
    const firstSegment = segments[0]

    if (firstSegment && LOCALES.includes(firstSegment)) {
      setLanguageState(firstSegment)
      return
    }

    // 2. Check saved preference or browser language
    const savedLang = localStorage.getItem("preferred-language")
    const browserLang = navigator.language.split("-")[0]

    if (savedLang && LOCALES.includes(savedLang)) {
      setLanguageState(savedLang)
    } else if (browserLang && LOCALES.includes(browserLang)) {
      setLanguageState(browserLang)
    }
  }, [pathname])

  const handleSetLanguage = async (newLang: string) => {
    if (!LOCALES.includes(newLang)) return

    const targetMeta = getLanguageByCode(newLang)

    // If dictionary is already loaded
    if (dictionaries[newLang]) {
      setLanguageState(newLang)
      localStorage.setItem("preferred-language", newLang)
      document.cookie = `NEXT_LOCALE=${newLang};path=/;max-age=31536000`
      updateUrlLocale(newLang)
      return
    }

    // Otherwise, fetch / generate on-demand via Gemini API
    setIsTranslating(true)
    const toastId = toast.loading(`Translating portal to ${targetMeta.name} with Gemini AI...`)

    try {
      const res = await fetch(`/api/translate?locale=${newLang}`)
      const data = await res.json()

      if (data.success && data.messages) {
        setDictionaries((prev) => ({
          ...prev,
          [newLang]: data.messages,
        }))
        setLanguageState(newLang)
        localStorage.setItem("preferred-language", newLang)
        document.cookie = `NEXT_LOCALE=${newLang};path=/;max-age=31536000`
        updateUrlLocale(newLang)

        toast.success(`Language switched to ${targetMeta.nativeName} (${targetMeta.name})`, {
          id: toastId,
        })
      } else {
        throw new Error(data.error || "Translation could not be completed.")
      }
    } catch (err: any) {
      console.error("Language translation error:", err)
      toast.error(
        err.message || `Failed to translate to ${targetMeta.name}. Please ensure GEMINI_API_KEY is configured.`,
        { id: toastId }
      )
    } finally {
      setIsTranslating(false)
    }
  }

  const updateUrlLocale = (targetLocale: string) => {
    if (typeof window === "undefined") return
    const currentPath = window.location.pathname
    const segments = currentPath.split("/").filter(Boolean)
    const firstSegment = segments[0]

    let newPath = currentPath
    if (firstSegment && LOCALES.includes(firstSegment)) {
      // Replace existing locale prefix
      const rest = segments.slice(1).join("/")
      newPath = targetLocale === "en" ? `/${rest}` : `/${targetLocale}/${rest}`
    } else {
      // Add locale prefix if not default 'en'
      newPath = targetLocale === "en" ? currentPath : `/${targetLocale}${currentPath === "/" ? "" : currentPath}`
    }

    // Clean double slashes and trailing slashes
    newPath = newPath.replace(/\/+/g, "/")
    if (newPath.length > 1 && newPath.endsWith("/")) {
      newPath = newPath.slice(0, -1)
    }

    if (newPath !== currentPath) {
      router.push(newPath)
    }
  }

  const currentDict = (dictionaries[language] || dictionaries.en || initialTranslations.en) as Translations
  const t = createTranslationObject(currentDict)

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage: handleSetLanguage,
        t,
        isTranslating,
        availableLanguages: LOCALES,
      }}
    >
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
