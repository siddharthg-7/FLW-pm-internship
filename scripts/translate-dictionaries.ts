import fs from "fs"
import path from "path"
import dotenv from "dotenv"

// Load environment variables from .env.local and .env
dotenv.config({ path: ".env.local" })
dotenv.config()

export interface TargetLanguage {
  code: string
  name: string
  nativeName: string
}

// 26 Indian languages + English
export const INDIAN_LANGUAGES: TargetLanguage[] = [
  { code: "hi", name: "Hindi", nativeName: "हिन्दी" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்" },
  { code: "bn", name: "Bengali", nativeName: "বাংলা" },
  { code: "mr", name: "Marathi", nativeName: "मराठी" },
  { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ" },
  { code: "ml", name: "Malayalam", nativeName: "മലയാളം" },
  { code: "or", name: "Odia", nativeName: "ଓଡ଼ିଆ" },
  { code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ" },
  { code: "as", name: "Assamese", nativeName: "অসমীয়া" },
  { code: "ur", name: "Urdu", nativeName: "اردو" },
  { code: "ks", name: "Kashmiri", nativeName: "کٲشُر / कॉशुर" },
  { code: "sd", name: "Sindhi", nativeName: "سنڌي / सिन्धी" },
  { code: "ne", name: "Nepali", nativeName: "नेपाली" },
  { code: "doi", name: "Dogri", nativeName: "डोगरी" },
  { code: "kok", name: "Konkani", nativeName: "कोंकणी" },
  { code: "mni", name: "Manipuri", nativeName: "মৈতৈলোন্" },
  { code: "mai", name: "Maithili", nativeName: "मैथिली" },
  { code: "sat", name: "Santali", nativeName: "ᱥᱟᱱᱛᱟᱲᱤ" },
  { code: "sa", name: "Sanskrit", nativeName: "संस्कृतम्" },
  { code: "brx", name: "Bodo", nativeName: "बड़ो" },
  { code: "lus", name: "Mizo", nativeName: "Mizo ṭawng" },
  { code: "ilo", name: "Indian English / Regional", nativeName: "Indian English" },
  { code: "kkh", name: "Khasi", nativeName: "Ka Ktien Khasi" },
  { code: "bho", name: "Bhojpuri", nativeName: "भोजपुरी" },
]

const MESSAGES_DIR = path.resolve(process.cwd(), "messages")
const SOURCE_FILE = path.join(MESSAGES_DIR, "en.json")
const TRANSLATIONS_JSON_FILE = path.resolve(process.cwd(), "lib/translations.json")

async function callLlmTranslation(
  englishJsonString: string,
  targetLang: TargetLanguage
): Promise<any> {
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
  const openaiKey = process.env.OPENAI_API_KEY || process.env.NEON_AI_GATEWAY_TOKEN

  const prompt = `You are a professional linguist and translator specializing in Indian languages for government digital portals.
Translate the following JSON dictionary from English into ${targetLang.name} (${targetLang.nativeName}, ISO code: "${targetLang.code}").

CRITICAL RULES:
1. Preserve ALL JSON keys, hierarchy, and data structure exactly. Only translate string values.
2. Maintain all interpolation tokens, variables ({count}, {name}), currency symbols (₹), and HTML/formatting tags intact.
3. Use culturally natural, respectful, and official administrative terminology appropriate for a Government of India scholarship/internship platform (PM Internship Scheme).
4. Return ONLY valid, parseable JSON. Do NOT wrap in markdown code blocks (\`\`\`json). Do NOT add conversational preambles or notes.

JSON TO TRANSLATE:
${englishJsonString}`

  // 1. Prefer Gemini API if key is present
  if (geminiKey) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`
    let attempts = 0
    while (attempts < 3) {
      attempts++
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.2,
            },
          }),
        })

        if (!response.ok) {
          const errText = await response.text()
          if (response.status === 429 && attempts < 3) {
            console.log(`     ⏳ Rate limited. Backing off 4s before retry ${attempts}...`)
            await new Promise((r) => setTimeout(r, 4000))
            continue
          }
          throw new Error(`Gemini translation error (HTTP ${response.status}): ${errText}`)
        }

        const data = await response.json()
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}"
        return JSON.parse(text)
      } catch (err: any) {
        if (attempts >= 3) throw err
        await new Promise((r) => setTimeout(r, 3000))
      }
    }
  }

  // 2. Fallback to OpenAI / Neon AI Gateway
  if (openaiKey) {
    const isNeon = openaiKey.startsWith("nt_")
    const baseUrl = isNeon
      ? (process.env.NEON_AI_GATEWAY_BASE_URL || "https://br-billowing-dream-be7pk4z7-api.ai.us-east-2.aws.neon.tech").replace(/\/+$/, "")
      : "https://api.openai.com"

    const response = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: isNeon ? "gpt-4o-mini" : "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are an expert Indian language translator returning raw JSON without code blocks or commentary.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.2,
        response_format: { type: "json_object" },
      }),
    })

    if (!response.ok) {
      throw new Error(`OpenAI translation error: ${await response.text()}`)
    }

    const result = await response.json()
    const rawContent = result.choices?.[0]?.message?.content?.trim() || ""
    const cleaned = rawContent.replace(/^```json\s*/i, "").replace(/```$/i, "").trim()
    return JSON.parse(cleaned)
  }

  throw new Error("No API key found. Add GEMINI_API_KEY to .env.local")
}

export async function runTranslationAutomation() {
  const force = process.argv.includes("--force")
  const syncLib = true

  console.log("==================================================")
  console.log("  🇮🇳 PM Internship Multi-Language Translation Pipeline")
  console.log("==================================================")

  if (!fs.existsSync(MESSAGES_DIR)) {
    fs.mkdirSync(MESSAGES_DIR, { recursive: true })
  }

  if (!fs.existsSync(SOURCE_FILE)) {
    console.error(`Source file not found at ${SOURCE_FILE}`)
    process.exit(1)
  }

  const sourceContent = fs.readFileSync(SOURCE_FILE, "utf8")
  const sourceJson = JSON.parse(sourceContent)
  const sourceKeysCount = Object.keys(sourceJson).length

  console.log(`Source language: English (en) [${sourceKeysCount} top-level sections]`)
  console.log(`Target languages: ${INDIAN_LANGUAGES.length} Indian languages`)
  console.log(`Mode: ${force ? "Force re-translate all" : "Incremental (skip existing)"}\n`)

  const hasApiKey = Boolean(
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.NEON_AI_GATEWAY_TOKEN
  )

  if (!hasApiKey) {
    console.warn("⚠️  No translation API key detected.")
    console.warn("To automatically translate into all 26 Indian languages, add one of the following to your .env.local:")
    console.warn("  • GEMINI_API_KEY=\"AIza...\"     (Google Gemini API Key)")
    console.warn("  • OPENAI_API_KEY=\"sk-...\"       (OpenAI GPT-4o-mini)")
    console.warn("  • NEON_AI_GATEWAY_TOKEN=\"nt_...\" (Neon AI Gateway proxy)")
    console.warn("\nExisting language files in /messages remain intact:")
    const existing = fs.readdirSync(MESSAGES_DIR).filter((f) => f.endsWith(".json"))
    console.log(`Available (${existing.length}): ${existing.map((f) => f.replace(".json", "")).join(", ")}`)
    return
  }

  const summary = {
    translated: 0,
    skipped: 0,
    failed: 0,
  }

  for (let i = 0; i < INDIAN_LANGUAGES.length; i++) {
    const lang = INDIAN_LANGUAGES[i]
    const targetPath = path.join(MESSAGES_DIR, `${lang.code}.json`)
    const exists = fs.existsSync(targetPath)

    if (exists && !force) {
      console.log(`[${i + 1}/${INDIAN_LANGUAGES.length}] ⏭️  ${lang.name} (${lang.code}) already exists. Skipping.`)
      summary.skipped++
      continue
    }

    console.log(`[${i + 1}/${INDIAN_LANGUAGES.length}] 🌐 Translating into ${lang.name} (${lang.nativeName} - ${lang.code}) with Gemini AI...`)

    try {
      const translatedJson = await callLlmTranslation(sourceContent, lang)
      fs.writeFileSync(targetPath, JSON.stringify(translatedJson, null, 2), "utf8")
      console.log(`     ✅ Saved ${lang.code}.json`)
      summary.translated++
    } catch (err: any) {
      console.error(`     ❌ Error translating ${lang.name}:`, err.message)
      summary.failed++
    }

    // Small rate limit delay
    await new Promise((resolve) => setTimeout(resolve, 800))
  }

  console.log("\n==================================================")
  console.log(`Translation Complete: ${summary.translated} generated, ${summary.skipped} skipped, ${summary.failed} failed.`)
  console.log("==================================================")

  if (syncLib && fs.existsSync(TRANSLATIONS_JSON_FILE)) {
    console.log("\n🔄 Syncing /messages/*.json into lib/translations.json...")
    const combined: Record<string, any> = {}

    const files = fs.readdirSync(MESSAGES_DIR).filter((f) => f.endsWith(".json"))
    for (const f of files) {
      const locale = path.basename(f, ".json")
      combined[locale] = JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, f), "utf8"))
    }

    fs.writeFileSync(TRANSLATIONS_JSON_FILE, JSON.stringify(combined, null, 2), "utf8")
    console.log(`✅ Synced ${Object.keys(combined).length} languages into lib/translations.json!`)
  }
}

// Execute if run directly
if (require.main === module || process.argv[1]?.includes("translate-dictionaries")) {
  runTranslationAutomation().catch((err) => {
    console.error("Fatal error during translation:", err)
    process.exit(1)
  })
}
