import { NextRequest, NextResponse } from "next/server";
import { callGeminiGenerateContent, getGeminiApiKey } from "@/lib/gemini";
import { AccessibilityReport, NodeStatus } from "@/data/corridor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_CATEGORIES: AccessibilityReport["category"][] = [
  "jalur-terhalang",
  "lift-rusak",
  "permukaan-licin",
  "penerangan",
  "petugas",
];

const VALID_SEVERITIES: NodeStatus[] = [
  "bisa-dilalui",
  "ada-hambatan",
  "tidak-dapat-dilalui",
];

export async function POST(req: NextRequest) {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "API key Gemini belum dikonfigurasi untuk fitur deteksi foto AI.",
      },
      { status: 500 }
    );
  }

  let body: { imageDataUrl?: string; nodeName?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan foto tidak valid." },
      { status: 400 }
    );
  }

  const dataUrl = body.imageDataUrl?.trim() ?? "";
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    return NextResponse.json(
      { error: "Data gambar base64 tidak ditemukan atau format tidak didukung." },
      { status: 400 }
    );
  }

  const mimeType = match[1];
  const base64Data = match[2];
  const locationHint = body.nodeName
    ? `Lokasi titik koridor: ${body.nodeName} (Koridor Blok M, Jakarta).`
    : "Lokasi: Jalur pedestrian / fasilitas aksesibilitas publik.";

  const prompt = [
    "Anda adalah sistem AI Computer Vision pemeriksa aksesibilitas jalur pejalan kaki & fasilitas disabilitas (AksesRuang).",
    locationHint,
    "Analisis foto ini untuk mendeteksi apakah ada hambatan bagi pengguna kursi roda, tunanetra (guiding block/ubin pemandu), lansia, atau pejalan kaki.",
    "Periksa apakah terdapat: ubin pemandu terhalang (kendaraan/barang/kerucut proyek), kerusakan permukaan/lubang, genangan air/lantai licin, tangga tanpa ramp/lift tutup, pencahayaan gelap, atau jalur yang bersih dan aman.",
    "Keluarkan HANYA objek JSON valid tanpa markdown backticks dengan skema persis berikut:",
    "{",
    '  "category": salah satu dari ["jalur-terhalang", "lift-rusak", "permukaan-licin", "penerangan", "petugas"],',
    '  "severity": salah satu dari ["bisa-dilalui", "ada-hambatan", "tidak-dapat-dilalui"],',
    '  "description": "Deskripsi objektif kondisi aksesibilitas pada foto dalam Bahasa Indonesia (1-2 kalimat jelas untuk laporan warga).",',
    '  "aiSummary": "Ringkasan singkat label deteksi AI (maksimal 12 kata, contoh: Terdeteksi kerucut proyek menyempitkan jalur pemandu).",',
    '  "confidence": salah satu dari ["tinggi", "sedang", "rendah"]',
    "}",
  ].join("\n");

  const result = await callGeminiGenerateContent({
    apiKey,
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: prompt },
        ],
      },
    ],
    temperature: 0.2,
    maxOutputTokens: 800,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: `Gagal menganalisis foto dengan AI (${result.error}).` },
      { status: 502 }
    );
  }

  // Extract JSON block cleanly even if model wraps it in ```json ... ```
  const cleaned = result.text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const jsonBraceMatch = cleaned.match(/\{[\s\S]*\}/);
  let parsed: {
    category?: string;
    severity?: string;
    description?: string;
    aiSummary?: string;
    confidence?: string;
  } | null = null;

  try {
    parsed = JSON.parse(jsonBraceMatch ? jsonBraceMatch[0] : cleaned);
  } catch {
    return NextResponse.json(
      {
        error: "Respons AI tidak dapat dipetakan. Silakan isi deskripsi manual.",
      },
      { status: 502 }
    );
  }

  const category: AccessibilityReport["category"] = VALID_CATEGORIES.includes(
    parsed?.category as AccessibilityReport["category"]
  )
    ? (parsed?.category as AccessibilityReport["category"])
    : "jalur-terhalang";

  const severity: NodeStatus = VALID_SEVERITIES.includes(
    parsed?.severity as NodeStatus
  )
    ? (parsed?.severity as NodeStatus)
    : "ada-hambatan";

  const confidence: "tinggi" | "sedang" | "rendah" =
    parsed?.confidence === "tinggi" ||
    parsed?.confidence === "sedang" ||
    parsed?.confidence === "rendah"
      ? parsed.confidence
      : "sedang";

  const description =
    parsed?.description?.trim() ||
    "Hasil deteksi visual menunjukkan perlunya pemeriksaan kondisi jalur pada titik ini.";

  const aiSummary =
    parsed?.aiSummary?.trim() || "Dianalisis otomatis oleh Gemini Vision";

  return NextResponse.json({
    category,
    severity,
    description,
    aiSummary,
    confidence,
    model: result.model,
  });
}
