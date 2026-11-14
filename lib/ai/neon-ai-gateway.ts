/**
 * Neon AI Gateway Integration Client
 * Provides unified access to models (Gemini, Claude, GPT) via Neon's Databricks-backed AI Gateway.
 * Endpoint: https://<branch-id>-api.ai.<region>.aws.neon.tech
 */

export interface NeonChatMessage {
  role: "system" | "user" | "assistant"
  content: string
}

export interface NeonChatCompletionOptions {
  model?: string
  messages: NeonChatMessage[]
  temperature?: number
  maxTokens?: number
}

export function getNeonAiGatewayConfig() {
  const baseUrl =
    process.env.NEON_AI_GATEWAY_BASE_URL ||
    "https://br-billowing-dream-be7pk4z7-api.ai.us-east-2.aws.neon.tech"
  const token = process.env.NEON_AI_GATEWAY_TOKEN || ""

  return {
    baseUrl: baseUrl.replace(/\/+$/, ""),
    token,
    isConfigured: Boolean(token),
  }
}

export async function createNeonChatCompletion(options: NeonChatCompletionOptions) {
  const { baseUrl, token, isConfigured } = getNeonAiGatewayConfig()

  if (!isConfigured) {
    throw new Error(
      "NEON_AI_GATEWAY_TOKEN is not configured. Add your Neon AI Gateway token (nt_live_...) to .env.local"
    )
  }

  const endpoint = `${baseUrl}/v1/chat/completions`

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      model: options.model || "gpt-5-mini",
      messages: options.messages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 1000,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Neon AI Gateway returned HTTP ${response.status}: ${errorText}`)
  }

  return await response.json()
}
