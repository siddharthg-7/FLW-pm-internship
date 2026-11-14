import { getRequestConfig } from "next-intl/server"
import { LOCALES } from "@/lib/languages"

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale

  // Fallback if locale is invalid
  if (!locale || !LOCALES.includes(locale)) {
    locale = "en"
  }

  let messages = {}
  try {
    messages = (await import(`../messages/${locale}.json`)).default
  } catch {
    // If not yet translated, safely fallback to English
    try {
      messages = (await import("../messages/en.json")).default
    } catch {
      messages = {}
    }
  }

  return {
    locale,
    messages,
  }
})
