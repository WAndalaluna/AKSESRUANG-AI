import { NextRequest, NextResponse } from "next/server";
import { callGeminiGenerateContent, getGeminiApiKey } from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
  realtimeWeatherSummary?: string;
}

function buildSystemInstruction(ctx?: CorridorContextPayload): string {
  const styleRule = ctx?.simpleMode
    ? "Gunakan kalimat yang SANGAT singkat, sederhana, langsung ke inti, maksimal 3-4 poin bernomor agar ramah lansia dan fokus kognitif."
    : "Gunakan bahasa Indonesia yang hangat, jelas, sopan, ringkas (maksimal 120-160 kata), dan menghormati komunitas disabilitas (gunakan istilah seperti Teman Tuli, Teman Netra, pengguna kursi roda).";

  return [
    "Anda adalah 'Asisten AksesRuang', asisten perjalanan inklusif untuk Koridor Blok M, Jakarta Selatan (Terminal Blok M <-> Taman Literasi Martha Christina Tiahahu).",
    "Tugas Anda: membantu pengguna memilih rute paling aman & aksesibel, menjelaskan kondisi fasilitas terkini (lift, ramp, jalur pemandu/guiding block, pelican crossing, toilet aksesibel, pos petugas), mempertimbangkan cuaca & kepadatan real-time, serta membantu merangkai pesan komunikasi dengan petugas.",
    styleRule,
    "Jangan mengarang fasilitas di luar data koridor berikut. Jika sedang hujan/terik atau suatu jalur ada hambatan, peringatkan pengguna dengan jelas dan sarankan rute alternatif yang lebih aman/teduh.",
    "",
    "=== KONTEKS PERJALANAN PENGGUNA SAAT INI ===",
    `- Arah perjalanan: ${ctx?.originLabel || "Terminal Blok M"} -> ${ctx?.destinationLabel || "Taman Literasi"}`,
    `- Profil inklusif aktif: ${ctx?.profileLabel || "Umum"}`,
    `- Kebutuhan akses dipilih: ${ctx?.selectedNeeds?.length ? ctx.selectedNeeds.join(", ") : "Belum dipilih"}`,
    "",
    "=== CUACA & KEPADATAN REAL-TIME BLOK M ===",
    ctx?.realtimeWeatherSummary || "Data cuaca live belum dimuat.",
    "",
    "=== STATUS RUTE REAL-TIME ===",
    ctx?.routesSummary ||
      "- Rute A (Via Plaza Barat): 783 m, 10 menit, kemiringan landai 1:14, memiliki Lift Plaza Barat & selasar beratap teduh dengan ubin pemandu.\n- Rute B (Via Pelataran Timur): 722 m, 11 menit, kemiringan sedang 1:10, melalui Ramp Pelataran Timur (terbuka) & pelican crossing audio-visual.",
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
  const apiKey = getGeminiApiKey();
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
    role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
    parts: [{ text: m.content.trim().slice(0, 2000) }],
  }));

  const result = await callGeminiGenerateContent({
    apiKey,
    systemInstruction: buildSystemInstruction(body.corridorContext),
    contents,
    temperature: 0.35,
    maxOutputTokens: 2048,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        error: `Maaf, asisten AI belum dapat merespons saat ini (${result.error}).`,
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    reply: result.truncated
      ? `${result.text}…\n\n(Jawaban dipersingkat. Ketik "lanjutkan" untuk melihat sisanya.)`
      : result.text,
    model: result.model,
  });
}
