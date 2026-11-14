import { NextRequest, NextResponse } from "next/server"
import fs from "fs"
import path from "path"
import { getLanguageByCode, LOCALES } from "@/lib/languages"
import { translateWithGemini } from "@/lib/ai/gemini-translate"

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
  if (!LOCALES.includes(locale)) {
    return NextResponse.json(
      { success: false, error: `Invalid locale "${locale}". Supported locales: ${LOCALES.join(", ")}` },
      { status: 400 }
    )
  }

  const messagesDir = path.resolve(process.cwd(), "messages")
  const targetPath = path.join(messagesDir, `${locale}.json`)
  const enPath = path.join(messagesDir, "en.json")

  // 1. Check if already cached on disk
  if (fs.existsSync(targetPath)) {
    try {
      const cached = JSON.parse(fs.readFileSync(targetPath, "utf8"))
      return NextResponse.json({
        success: true,
        locale,
        messages: cached,
        cached: true,
      })
    } catch {
      // If corrupted, re-generate below
    }
  }

  // 2. Read English source
  let enDict: Record<string, any> = {}
  if (fs.existsSync(enPath)) {
    enDict = JSON.parse(fs.readFileSync(enPath, "utf8"))
  } else {
    // Fallback to translations.json
    const transPath = path.resolve(process.cwd(), "lib/translations.json")
    if (fs.existsSync(transPath)) {
      const full = JSON.parse(fs.readFileSync(transPath, "utf8"))
      enDict = full.en || {}
    }
  }

  // If requesting English itself
  if (locale === "en") {
    return NextResponse.json({
      success: true,
      locale: "en",
      messages: enDict,
      cached: true,
    })
  }

  // 3. Generate on-demand using Gemini
  try {
    const langMeta = getLanguageByCode(locale)
    const translated = await translateWithGemini(langMeta, enDict)

    return NextResponse.json({
      success: true,
      locale,
      messages: translated,
      cached: false,
    })
  } catch (err: any) {
    console.error(`[Translate API] Failed to auto-translate for ${locale}:`, err.message)
    return NextResponse.json(
      {
        success: false,
        error: err.message,
        fallbackLocale: "en",
        messages: enDict,
      },
      { status: 500 }
    )
  }
}
