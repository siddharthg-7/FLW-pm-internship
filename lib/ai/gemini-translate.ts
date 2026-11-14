import fs from "fs"
import path from "path"
import { LanguageMeta } from "@/lib/languages"

export async function translateWithGemini(
  targetLang: LanguageMeta,
  sourceDict: Record<string, any>
): Promise<Record<string, any>> {
  const geminiApiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY

  if (!geminiApiKey) {
    // Check OpenAI or Neon AI Gateway fallback
    const openaiKey = process.env.OPENAI_API_KEY || process.env.NEON_AI_GATEWAY_TOKEN
    if (openaiKey) {
      return translateWithOpenAI(targetLang, sourceDict, openaiKey)
    }
    throw new Error(
      "No AI API key found. Please add GEMINI_API_KEY to your .env.local file to enable auto-translation."
    )
  }

  const prompt = `You are a professional linguist and translator specializing in Indian languages for government and enterprise digital platforms.
Translate the following JSON translation dictionary for the Prime Minister's Internship Scheme portal (PM Internship Scheme) from English into ${targetLang.name} (${targetLang.nativeName}, ISO code: "${targetLang.code}").

STRICT TRANSLATION RULES:
1. Preserve all JSON keys, hierarchy, and nested structure identically. Only translate string values.
2. Preserve all dynamic tokens ({count}, {name}), currency symbols (₹), percentages (%), URLs, and punctuation.
3. Use official, natural, respectful administrative terminology appropriate for a Government of India national portal.
4. Output MUST be valid raw JSON. Do not wrap in markdown or explanation.

JSON TO TRANSLATE:
${JSON.stringify(sourceDict, null, 2)}`

  const geminiModels = ["gemini-2.5-flash", "gemini-2.5-flash-lite"]
  let parsed: Record<string, any> | null = null

  for (const model of geminiModels) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiApiKey}`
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

      if (response.ok) {
        const data = await response.json()
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}"
        parsed = JSON.parse(rawText)
        break
      } else if (response.status === 429 && model !== geminiModels[geminiModels.length - 1]) {
        continue
      } else {
        const errorBody = await response.text()
        throw new Error(`Gemini translation failed (${model}): ${errorBody}`)
      }
    } catch (err: any) {
      if (model === geminiModels[geminiModels.length - 1]) throw err
    }
  }

  if (!parsed) {
    throw new Error("Gemini translation could not be completed.")
  }

  // Persist to messages directory if available
  try {
    const messagesDir = path.resolve(process.cwd(), "messages")
    if (fs.existsSync(messagesDir)) {
      const targetFilePath = path.join(messagesDir, `${targetLang.code}.json`)
      fs.writeFileSync(targetFilePath, JSON.stringify(parsed, null, 2), "utf8")
    }
  } catch (fsErr) {
    console.warn("Could not cache translation to file system:", fsErr)
  }

  return parsed
}

async function translateWithOpenAI(
  targetLang: LanguageMeta,
  sourceDict: Record<string, any>,
  apiKey: string
): Promise<Record<string, any>> {
  const isNeon = apiKey.startsWith("nt_")
  const baseUrl = isNeon
    ? (process.env.NEON_AI_GATEWAY_BASE_URL || "https://br-billowing-dream-be7pk4z7-api.ai.us-east-2.aws.neon.tech").replace(/\/+$/, "")
    : "https://api.openai.com"

  const prompt = `Translate this JSON dictionary from English into ${targetLang.name} (${targetLang.nativeName}):
${JSON.stringify(sourceDict, null, 2)}`

  const res = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: isNeon ? "gpt-4o-mini" : "gpt-4o-mini",
      messages: [
        { role: "system", content: "You are an Indian language translator. Output raw JSON only." },
        { role: "user", content: prompt },
      ],
      temperature: 0.2,
      response_format: { type: "json_object" },
    }),
  })

  if (!res.ok) {
    throw new Error(`Fallback translation failed: ${await res.text()}`)
  }

  const data = await res.json()
  const content = data.choices?.[0]?.message?.content || "{}"
  return JSON.parse(content)
}
