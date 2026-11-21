import { NextRequest, NextResponse } from "next/server"
import fs from "fs"
import path from "path"
import { getLanguageByCode, LOCALES } from "@/lib/languages"
import initialTranslations from "@/lib/translations.json"
import { translateWithGemini } from "@/lib/ai/gemini-translate"

const allBundledTranslations = initialTranslations as Record<string, any>

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const locale = searchParams.get("locale") || "en"
  return handleTranslation(locale)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const locale = body?.locale || "en"
    return handleTranslation(locale)
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 })
  }
}

async function handleTranslation(locale: string) {
  // 1. Validate locale
  if (!LOCALES.includes(locale)) {
    return NextResponse.json(
      { success: false, error: `Invalid locale "${locale}". Supported locales: ${LOCALES.join(", ")}` },
      { status: 400 }
    )
  }

  // 2. English baseline dictionary
  const enDict = allBundledTranslations.en || {}

  if (locale === "en") {
    return NextResponse.json({
      success: true,
      locale: "en",
      messages: enDict,
      cached: true,
    })
  }

  // 3. Priority A: Check pre-bundled in-memory translation dictionaries (Zero I/O, Sub-1ms)
  if (allBundledTranslations[locale] && Object.keys(allBundledTranslations[locale]).length > 0) {
    return NextResponse.json({
      success: true,
      locale,
      messages: allBundledTranslations[locale],
      cached: true,
      source: "bundled",
    })
  }

  // 4. Priority B: Check messages directory on disk
  try {
    const messagesDir = path.resolve(process.cwd(), "messages")
    const targetPath = path.join(messagesDir, `${locale}.json`)
    if (fs.existsSync(targetPath)) {
      const fileContent = fs.readFileSync(targetPath, "utf8")
      const parsed = JSON.parse(fileContent)
      if (parsed && Object.keys(parsed).length > 0) {
        return NextResponse.json({
          success: true,
          locale,
          messages: parsed,
          cached: true,
          source: "disk",
        })
      }
    }
  } catch (diskErr) {
    console.warn(`[Translate API] Disk lookup skipped for ${locale}:`, diskErr)
  }

  // 5. Priority C: Attempt dynamic translation via Gemini API if key is present
  try {
    const langMeta = getLanguageByCode(locale)
    const translated = await translateWithGemini(langMeta, enDict)

    return NextResponse.json({
      success: true,
      locale,
      messages: translated,
      cached: false,
      source: "gemini",
    })
  } catch (geminiErr: any) {
    console.warn(`[Translate API] Gemini auto-translation unavailable for ${locale} (${geminiErr.message}); serving graceful fallback.`)
    // 6. Graceful Degradation: Never return 500 to client. Serve English fallback cleanly.
    return NextResponse.json({
      success: true,
      locale,
      fallbackLocale: "en",
      messages: enDict,
      cached: true,
      source: "fallback",
      warning: geminiErr.message,
    })
  }
}
