import { loadEnvConfig } from "@next/env";
import path from "node:path";

export const GEMINI_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-flash-latest",
];

function findKeyInObject(
  envObj: Record<string, string | undefined>
): string | undefined {
  for (const [rawName, rawVal] of Object.entries(envObj)) {
    const cleanName = rawName.replace(/^\uFEFF/, "").trim().toLowerCase();
    if (
      cleanName === "gemini_api_key" ||
      cleanName === "google_api_key" ||
      cleanName === "gemini_key" ||
      cleanName === "next_public_gemini_api_key"
    ) {
      const cleaned = rawVal?.trim().replace(/^["']|["']$/g, "");
      if (cleaned) return cleaned;
    }
  }
  return undefined;
}

export function getGeminiApiKey(): string | undefined {
  const fromProc =
    process.env.Gemini_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    findKeyInObject(process.env as Record<string, string | undefined>);

  if (fromProc) {
    return fromProc.trim().replace(/^["']|["']$/g, "");
  }

  for (const dir of [
    process.cwd(),
    path.resolve(process.cwd(), "AKSESRUANG-AI"),
  ]) {
    try {
      const loaded = loadEnvConfig(
        dir,
        process.env.NODE_ENV !== "production",
        undefined,
        true
      );
      const found = findKeyInObject(loaded.combinedEnv);
      if (found) return found;
    } catch {
      // Ignore missing directory in serverless runtime
    }
  }

  return undefined;
}

export interface GeminiPart {
  text?: string;
  thought?: boolean;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

export interface GeminiContent {
  role: "user" | "model";
  parts: GeminiPart[];
}

export async function callGeminiGenerateContent({
  apiKey,
  systemInstruction,
  contents,
  temperature = 0.3,
  maxOutputTokens = 2048,
  responseMimeType,
}: {
  apiKey: string;
  systemInstruction?: string;
  contents: GeminiContent[];
  temperature?: number;
  maxOutputTokens?: number;
  responseMimeType?: string;
}): Promise<
  | { ok: true; text: string; model: string; truncated: boolean }
  | { ok: false; error: string }
> {
  let lastErrorMsg = "Layanan AI sedang sibuk. Silakan coba sesaat lagi.";

  for (const model of GEMINI_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    for (const withThinkingOff of [true, false]) {
      try {
        const generationConfig: Record<string, unknown> = {
          temperature,
          maxOutputTokens,
        };
        if (responseMimeType) {
          generationConfig.responseMimeType = responseMimeType;
        }
        if (withThinkingOff) {
          generationConfig.thinkingConfig = { thinkingBudget: 0 };
        }

        const bodyPayload: Record<string, unknown> = {
          contents,
          generationConfig,
        };
        if (systemInstruction) {
          bodyPayload.systemInstruction = {
            parts: [{ text: systemInstruction }],
          };
        }

        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyPayload),
        });

        const data = await res.json().catch(() => null);

        if (res.ok) {
          const candidate = data?.candidates?.[0];
          const replyText: string | undefined = candidate?.content?.parts
            ?.filter((p: { thought?: boolean }) => !p.thought)
            .map((p: { text?: string }) => p.text ?? "")
            .join("")
            .trim();

          if (replyText) {
            return {
              ok: true,
              text: replyText,
              model,
              truncated: candidate?.finishReason === "MAX_TOKENS",
            };
          }
          break;
        }

        const apiMsg = data?.error?.message;
        if (apiMsg) lastErrorMsg = apiMsg;

        if (res.status === 400 && withThinkingOff) continue;
        break;
      } catch {
        break;
      }
    }
  }

  return { ok: false, error: lastErrorMsg };
}
