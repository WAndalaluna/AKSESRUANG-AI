import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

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

function getApiKey(): string | undefined {
  const raw =
    process.env.Gemini_API_KEY ||
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY;
  return raw?.trim().replace(/^["']|["']$/g, "");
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

  const payload = {
    systemInstruction: {
      parts: [{ text: buildSystemInstruction(body.corridorContext) }],
    },
    contents,
    generationConfig: {
      temperature: 0.35,
      maxOutputTokens: 600,
    },
  };

  let lastErrorMsg = "Layanan AI sedang sibuk. Silakan coba sesaat lagi.";

  for (const model of GEMINI_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        const replyText: string | undefined =
          data?.candidates?.[0]?.content?.parts
            ?.map((p: { text?: string }) => p.text ?? "")
            .join("")
            .trim();

        if (replyText) {
          return NextResponse.json({
            reply: replyText,
            model,
          });
        }
      }

      // Retry next fallback model on 404 (deprecated), 429 (quota/rate), or 503 (overload)
      const errJson = await res.json().catch(() => null);
      const apiMsg = errJson?.error?.message;
      if (apiMsg) {
        lastErrorMsg = apiMsg;
      }
      if (res.status !== 404 && res.status !== 429 && res.status !== 503) {
        break;
      }
    } catch {
      // Network error on this attempt; try next fallback model
    }
  }

  return NextResponse.json(
    {
      error: `Maaf, asisten AI belum dapat merespons saat ini (${lastErrorMsg}).`,
    },
    { status: 502 }
  );
}
