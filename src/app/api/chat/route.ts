import { NextRequest, NextResponse } from "next/server";
import { loadEnvConfig } from "@next/env";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GEMINI_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-flash-latest",
];

interface ChatMessageInput {
  role: "user" | "assistant";
  content: string;
}

interface CorridorContextPayload {
  originLabel?: string;
  destinationLabel?: string;
  profileLabel?: string;
  selectedNeeds?: string[];
  simpleMode?: boolean;
  routesSummary?: string;
  nodesSummary?: string;
  activeReportsSummary?: string;
}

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

function getApiKey(): string | undefined {
  // 1. Direct & case-insensitive lookup on process.env (works on Vercel & normal Next.js)
  const fromProc =
    process.env.Gemini_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    findKeyInObject(process.env as Record<string, string | undefined>);

  if (fromProc) {
    return fromProc.trim().replace(/^["']|["']$/g, "");
  }

  // 2. Fallback: force-reload .env from disk if dev server was started before .env was saved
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
      // Ignore if directory does not exist in serverless runtime
    }
  }

  return undefined;
}

function buildSystemInstruction(ctx?: CorridorContextPayload): string {
  const styleRule = ctx?.simpleMode
    ? "Gunakan kalimat yang SANGAT singkat, sederhana, langsung ke inti, maksimal 3-4 poin bernomor agar ramah lansia dan fokus kognitif."
    : "Gunakan bahasa Indonesia yang hangat, jelas, sopan, ringkas (maksimal 120-160 kata), dan menghormati komunitas disabilitas (gunakan istilah seperti Teman Tuli, Teman Netra, pengguna kursi roda).";

  return [
    "Anda adalah 'Asisten AksesRuang', asisten perjalanan inklusif untuk Koridor Blok M, Jakarta Selatan (Terminal Blok M <-> Taman Literasi Martha Christina Tiahahu).",
    "Tugas Anda: membantu pengguna memilih rute paling aman & aksesibel, menjelaskan kondisi fasilitas terkini (lift, ramp, jalur pemandu/guiding block, pelican crossing, toilet aksesibel, pos petugas), serta membantu merangkai pesan komunikasi dengan petugas.",
    styleRule,
    "Jangan mengarang fasilitas di luar data koridor berikut. Jika suatu jalur sedang ada hambatan atau tutup sementara, peringatkan pengguna dengan jelas dan sarankan rute alternatifnya.",
    "",
    "=== KONTEKS PERJALANAN PENGGUNA SAAT INI ===",
    `- Arah perjalanan: ${ctx?.originLabel || "Terminal Blok M"} -> ${ctx?.destinationLabel || "Taman Literasi"}`,
    `- Profil inklusif aktif: ${ctx?.profileLabel || "Umum"}`,
    `- Kebutuhan akses dipilih: ${ctx?.selectedNeeds?.length ? ctx.selectedNeeds.join(", ") : "Belum dipilih"}`,
    "",
    "=== STATUS RUTE REAL-TIME ===",
    ctx?.routesSummary ||
      "- Rute A (Via Plaza Barat): 783 m, 10 menit, kemiringan landai 1:14, memiliki Lift Plaza Barat & selasar beratap teduh dengan ubin pemandu.\n- Rute B (Via Pelataran Timur): 722 m, 11 menit, kemiringan sedang 1:10, melalui Ramp Pelataran Timur & pelican crossing audio-visual.",
    "",
    "=== KONDISI 8 TITIK KORIDOR SAAT INI ===",
    ctx?.nodesSummary || "Semua data mengacu pada status koridor di aplikasi.",
    "",
    "=== LAPORAN WARGA TERBARU ===",
    ctx?.activeReportsSummary || "Tidak ada laporan tambahan.",
    "",
    "=== FASILITAS PENDUKUNG INKLUSIF ===",
    "- Lift Plaza Barat (Rute A): tombol Braille, audio lantai, layar indikator visual, pintu >= 90 cm.",
    "- Toilet Aksesibel & Ruang Laktasi: Taman Literasi Lantai Dasar (grab bar, pintu geser ringan, wastafel rendah).",
    "- Pelican Crossing Audio-Visual: Penyeberangan Timur (Rute B).",
    "- Pos Bantuan Petugas: Terminal Blok M & Pintu Barat Taman Literasi.",
  ].join("\n");
}

export async function POST(req: NextRequest) {
  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "API key Gemini belum dikonfigurasi. Pastikan variabel Gemini_API_KEY atau GEMINI_API_KEY tersedia di .env / pengaturan Environment Variables Vercel.",
      },
      { status: 500 }
    );
  }

  let body: {
    messages?: ChatMessageInput[];
    corridorContext?: CorridorContextPayload;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const trimmedHistory = rawMessages
    .filter(
      (m) =>
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-12);

  if (trimmedHistory.length === 0) {
    return NextResponse.json(
      { error: "Pesan tidak boleh kosong." },
      { status: 400 }
    );
  }

  const contents = trimmedHistory.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content.trim().slice(0, 2000) }],
  }));

  const systemInstruction = {
    parts: [{ text: buildSystemInstruction(body.corridorContext) }],
  };

  let lastErrorMsg = "Layanan AI sedang sibuk. Silakan coba sesaat lagi.";

  for (const model of GEMINI_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    // Thinking models count internal "thought" tokens against maxOutputTokens,
    // which previously cut replies off mid-sentence. Disable thinking where
    // supported and give the answer a generous token budget. Some models (e.g.
    // flash-lite) reject thinkingConfig, so retry once without it on HTTP 400.
    for (const withThinkingOff of [true, false]) {
      try {
        const generationConfig: Record<string, unknown> = {
          temperature: 0.35,
          maxOutputTokens: 2048,
        };
        if (withThinkingOff) {
          generationConfig.thinkingConfig = { thinkingBudget: 0 };
        }

        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ systemInstruction, contents, generationConfig }),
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
            const truncated = candidate?.finishReason === "MAX_TOKENS";
            return NextResponse.json({
              reply: truncated
                ? `${replyText}…\n\n(Jawaban dipersingkat. Ketik "lanjutkan" untuk melihat sisanya.)`
                : replyText,
              model,
            });
          }
          // Empty reply (e.g. safety block): try the next model
          break;
        }

        const apiMsg = data?.error?.message;
        if (apiMsg) lastErrorMsg = apiMsg;

        // 400 with thinkingConfig → retry this model without it
        if (res.status === 400 && withThinkingOff) continue;
        // Any other failure → move on to the next fallback model
        break;
      } catch {
        // Network error on this attempt; move on to the next fallback model
        break;
      }
    }
  }

  return NextResponse.json(
    {
      error: `Maaf, asisten AI belum dapat merespons saat ini (${lastErrorMsg}).`,
    },
    { status: 502 }
  );
}
