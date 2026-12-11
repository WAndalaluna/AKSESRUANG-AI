"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Camera,
  CheckCircle2,
  Clock,
  Flag,
  Loader2,
  LocateFixed,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { useAksesRuang } from "@/context/AksesRuangContext";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import {
  AccessibilityReport,
  CorridorNode,
  NodeStatus,
  ReportStatus,
  STATUS_META,
} from "@/data/corridor";

const CATEGORIES: {
  id: AccessibilityReport["category"];
  label: string;
}[] = [
  { id: "jalur-terhalang", label: "Perbaikan / jalur menyempit" },
  { id: "lift-rusak", label: "Status lift / fasilitas" },
  { id: "permukaan-licin", label: "Permukaan licin / genangan" },
  { id: "penerangan", label: "Penerangan / penanda" },
  { id: "petugas", label: "Ketersediaan petugas bantuan" },
];

const REPORT_STATUS_BADGE: Record<
  ReportStatus,
  { label: string; className: string }
> = {
  menunggu: {
    label: "Menunggu verifikasi",
    className: "bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]",
  },
  disetujui: {
    label: "Disetujui",
    className: "bg-[#E7F4EC] text-[#134E3A] border-[#B8DEC7]",
  },
  ditolak: {
    label: "Ditolak",
    className: "bg-[#F3F4F6] text-[#4B5563] border-[#D1D5DB]",
  },
  selesai: {
    label: "Selesai ditangani",
    className: "bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]",
  },
};

function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca berkas foto."));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Format gambar tidak didukung."));
      img.onload = () => {
        const maxDim = 640;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Gagal memproses gambar."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function LaporanView() {
  const {
    nodes,
    reports,
    submitReport,
    setActiveTab,
    selectedNodeId,
    announce,
  } = useAksesRuang();

  const [nodeId, setNodeId] = useState(
    selectedNodeId || "ramp-pelataran-timur"
  );
  const [category, setCategory] =
    useState<AccessibilityReport["category"]>("jalur-terhalang");
  const [severity, setSeverity] = useState<NodeStatus>("ada-hambatan");
  const [description, setDescription] = useState("");
  const [reporterName, setReporterName] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(
    undefined
  );
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isAnalyzingPhoto, setIsAnalyzingPhoto] = useState(false);
  const [aiAnalysis, setAiAnalysis] =
    useState<AccessibilityReport["aiAnalysis"]>(undefined);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [filter, setFilter] = useState<"semua" | ReportStatus>("semua");

  const {
    isListening: isDictating,
    error: dictateError,
    toggleListening: toggleDictation,
  } = useSpeechRecognition((transcript) => {
    setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (selectedNodeId) {
      setNodeId(selectedNodeId);
    }
  }, [selectedNodeId]);

  const handleDetectNearestNode = () => {
    setGpsStatus(null);
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGpsStatus("Peramban Anda tidak mendukung deteksi lokasi GPS.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let nearest: CorridorNode = nodes[0];
        let minDist = Infinity;

        for (const node of nodes) {
          const dist = haversineMeters(latitude, longitude, node.lat, node.lng);
          if (dist < minDist) {
            minDist = dist;
            nearest = node;
          }
        }

        setNodeId(nearest.id);
        const distLabel =
          minDist < 1000
            ? `±${Math.round(minDist)} m`
            : `±${(minDist / 1000).toFixed(1)} km`;
        setGpsStatus(
          `Titik koridor terdekat: ${nearest.name} (${distLabel} dari lokasi Anda).`
        );
        setIsLocating(false);
      },
      () => {
        setGpsStatus(
          "Izin lokasi ditolak atau sinyal GPS tidak tersedia. Silakan pilih titik secara manual."
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const analyzePhotoWithGemini = async (dataUrl: string) => {
    setIsAnalyzingPhoto(true);
    setPhotoError(null);
    const targetNode = nodes.find((n) => n.id === nodeId);

    try {
      const res = await fetch("/api/analyze-obstacle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageDataUrl: dataUrl,
          nodeName: targetNode?.name,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setPhotoError(
          data?.error ||
            "Analisis AI belum berhasil. Anda tetap dapat mengisi deskripsi manual."
        );
        return;
      }

      if (data.category) setCategory(data.category);
      if (data.severity) setSeverity(data.severity);
      if (data.description) setDescription(data.description);

      const analysisObj: AccessibilityReport["aiAnalysis"] = {
        summary: data.aiSummary || "Terdeteksi oleh Gemini Vision",
        confidence: data.confidence || "sedang",
      };
      setAiAnalysis(analysisObj);
      announce(
        `Foto selesai dianalisis AI: ${analysisObj.summary}. Form otomatis terisi.`
      );
    } catch {
      setPhotoError(
        "Koneksi ke layanan AI Vision terputus. Silakan isi deskripsi secara manual."
      );
    } finally {
      setIsAnalyzingPhoto(false);
    }
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    setAiAnalysis(undefined);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setPhotoError("Harap pilih berkas gambar (JPG, PNG, atau WebP).");
      return;
    }

    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoDataUrl(compressed);
      await analyzePhotoWithGemini(compressed);
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : "Gagal memuat lampiran foto."
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    const catObj = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];
    submitReport({
      nodeId,
      category,
      categoryLabel: catObj.label,
      severity,
      description,
      reporterName,
      photoDataUrl,
      aiAnalysis,
    });
    setDescription("");
    setPhotoDataUrl(undefined);
    setAiAnalysis(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setSubmitted(true);
  };

  const filteredReports =
    filter === "semua"
      ? reports
      : reports.filter((r) => r.status === filter);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#526559]">
          <span
            className="inline-block h-[2px] w-5 bg-[#134E3A]"
            aria-hidden="true"
          />
          KORIDOR BLOK M
        </div>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#18201A] sm:text-3xl">
          Laporan kondisi akses
        </h1>
        <p className="mt-1 text-sm text-[#57615A]">
          Laporkan hambatan atau konfirmasi fasilitas yang berfungsi baik agar
          pengguna lain mendapat informasi terkini.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form */}
        <section className="rounded-2xl border border-[#E2E5DC] bg-white p-5 shadow-2xs lg:col-span-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDF5F0] text-[#134E3A]">
              <Flag className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <h2 className="text-base font-bold text-[#1C241E]">
              Buat laporan baru
            </h2>
          </div>

          {submitted && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-[#B8DEC7] bg-[#E7F4EC] p-3.5 text-xs text-[#134E3A]"
            >
              <p className="font-bold">
                Laporan terkirim ke antrean verifikasi!
              </p>
              <p className="mt-1">
                Anda dapat meninjau dan menyetujuinya di tab{" "}
                <button
                  type="button"
                  onClick={() => setActiveTab("moderator")}
                  className="font-bold underline"
                >
                  Moderator
                </button>{" "}
                untuk memperbarui status rute di Perencana.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="report-node"
                  className="block text-xs font-bold text-[#1C241E]"
                >
                  Titik / segmen koridor
                </label>
                <button
                  type="button"
                  onClick={handleDetectNearestNode}
                  disabled={isLocating}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#134E3A] hover:underline disabled:opacity-50"
                >
                  <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isLocating ? "Mendeteksi GPS…" : "Titik terdekat (GPS)"}
                  </span>
                </button>
              </div>
              <select
                id="report-node"
                value={nodeId}
                onChange={(e) => setNodeId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D8DDD2] bg-[#FBFBF9] px-3.5 py-2.5 text-sm font-semibold text-[#1C241E] focus:border-[#134E3A] focus:outline-none"
              >
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
              {gpsStatus && (
                <p
                  role="status"
                  className="mt-1.5 text-xs font-medium text-[#134E3A]"
                >
                  {gpsStatus}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="report-cat"
                className="block text-xs font-bold text-[#1C241E]"
              >
                Kategori kondisi
              </label>
              <select
                id="report-cat"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as AccessibilityReport["category"])
                }
                className="mt-1.5 w-full rounded-xl border border-[#D8DDD2] bg-[#FBFBF9] px-3.5 py-2.5 text-sm font-semibold text-[#1C241E] focus:border-[#134E3A] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-bold text-[#1C241E]">
                Tingkat kondisi
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(
                  [
                    "bisa-dilalui",
                    "ada-hambatan",
                    "tidak-dapat-dilalui",
                  ] as NodeStatus[]
                ).map((st) => {
                  const active = severity === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSeverity(st)}
                      className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                        active
                          ? "border-[#134E3A] bg-[#E7F4EC] text-[#134E3A]"
                          : "border-[#E2E5DC] bg-[#F8F9F6] text-[#4A554E] hover:border-[#C2C9BC]"
                      }`}
                    >
                      {STATUS_META[st].shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="report-desc"
                  className="block text-xs font-bold text-[#1C241E]"
                >
                  Deskripsi singkat
                </label>
                <button
                  type="button"
                  onClick={toggleDictation}
                  aria-pressed={isDictating}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    isDictating
                      ? "bg-[#991B1B] text-white"
                      : "text-[#134E3A] hover:bg-[#E7F4EC]"
                  }`}
                >
                  {isDictating ? (
                    <>
                      <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Berhenti dikte</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Dikte suara (tanpa ketik)</span>
                    </>
                  )}
                </button>
              </div>
              <textarea
                id="report-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ketik atau klik 'Dikte suara' lalu ucapkan kondisi di lapangan..."
                className="mt-1.5 w-full rounded-xl border border-[#D8DDD2] bg-[#FBFBF9] px-3.5 py-2.5 text-sm text-[#1C241E] focus:border-[#134E3A] focus:outline-none"
              />
              {dictateError && (
                <p role="alert" className="mt-1 text-xs text-[#991B1B]">
                  {dictateError}
                </p>
              )}
            </div>

            {/* 1-Tap Gemini Vision Photo Detection */}
            <div className="rounded-xl border border-[#CFE0D5] bg-[#F4FAF6] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="report-photo"
                  className="flex items-center gap-1.5 text-xs font-bold text-[#134E3A]"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Deteksi foto otomatis (Gemini Vision AI)
                </label>
              </div>
              <p className="mt-1 text-[11px] text-[#3B4E42]">
                Unggah/potret kondisi jalur—AI otomatis mengisi kategori, tingkat
                bahaya, dan deskripsi tanpa perlu mengetik.
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <label
                  htmlFor="report-photo"
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl border border-[#134E3A] bg-white px-3.5 py-2 text-xs font-bold text-[#134E3A] transition hover:bg-[#E7F4EC]"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {photoDataUrl
                      ? "Ganti foto & analisis ulang"
                      : "Pilih / Ambil foto kondisi"}
                  </span>
                </label>
                <input
                  ref={fileInputRef}
                  id="report-photo"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="sr-only"
                />
                {photoDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoDataUrl(undefined);
                      setAiAnalysis(undefined);
                      if (fileInputRef.current) {
                        fileInputRef.current.value = "";
                      }
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#E2E5DC] bg-white px-2.5 py-2 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus
                  </button>
                )}
              </div>

              {isAnalyzingPhoto && (
                <div
                  role="status"
                  className="mt-2.5 flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#134E3A]"
                >
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Gemini Vision sedang mendeteksi hambatan di foto…</span>
                </div>
              )}

              {aiAnalysis && !isAnalyzingPhoto && (
                <div
                  role="status"
                  className="mt-2.5 rounded-lg border border-[#B8DEC7] bg-white px-3 py-2 text-xs text-[#134E3A]"
                >
                  <p className="font-bold">
                    ✓ {aiAnalysis.summary}{" "}
                    <span className="font-normal text-[#4E6155]">
                      (Keyakinan AI: {aiAnalysis.confidence})
                    </span>
                  </p>
                </div>
              )}

              {photoError && (
                <p role="alert" className="mt-2 text-xs font-medium text-[#991B1B]">
                  {photoError}
                </p>
              )}

              {photoDataUrl && (
                <div className="mt-2.5 overflow-hidden rounded-xl border border-[#D8DDD2] bg-white">
                  <Image
                    src={photoDataUrl}
                    alt="Pratinjau foto kondisi lapangan"
                    width={480}
                    height={270}
                    unoptimized
                    className="h-36 w-full object-cover"
                  />
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="report-name"
                className="block text-xs font-bold text-[#1C241E]"
              >
                Nama pelapor (opsional)
              </label>
              <input
                id="report-name"
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Contoh: Andi W."
                className="mt-1.5 w-full rounded-xl border border-[#D8DDD2] bg-[#FBFBF9] px-3.5 py-2.5 text-sm text-[#1C241E] focus:border-[#134E3A] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#134E3A] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#0E3D2D]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Kirim laporan
            </button>
          </form>
        </section>

        {/* Recent Reports */}
        <section className="rounded-2xl border border-[#E2E5DC] bg-white p-5 shadow-2xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#1C241E]">
              Riwayat laporan warga
            </h2>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "semua", label: "Semua" },
                  { id: "menunggu", label: "Menunggu" },
                  { id: "disetujui", label: "Disetujui" },
                  { id: "selesai", label: "Selesai" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    filter === tab.id
                      ? "border-[#134E3A] bg-[#134E3A] text-white"
                      : "border-[#E2E5DC] bg-[#F8F9F6] text-[#4A554E] hover:border-[#134E3A]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {filteredReports.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#D8DDD2] bg-[#FBFBF9] p-6 text-center text-xs text-[#5E6861]">
                Belum ada laporan pada kategori filter ini.
              </p>
            ) : (
              filteredReports.map((rep) => {
                const stBadge = REPORT_STATUS_BADGE[rep.status];
                const sevMeta = STATUS_META[rep.severity];
                return (
                  <article
                    key={rep.id}
                    className="rounded-xl border border-[#E2E5DC] bg-[#FBFBF9] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#1C241E]">
                          {rep.nodeName}
                        </p>
                        <p className="text-xs font-medium text-[#5E6861]">
                          {rep.categoryLabel} · oleh {rep.reporterName}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${stBadge.className}`}
                      >
                        {rep.status === "menunggu" ? (
                          <Clock className="h-3 w-3" aria-hidden="true" />
                        ) : rep.status === "ditolak" ? (
                          <XCircle className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        )}
                        {stBadge.label}
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm text-[#2E3831]">
                      {rep.description}
                    </p>

                    {rep.aiAnalysis && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#C6E2D1] bg-[#EDF7F1] px-2.5 py-1 text-[11px] font-semibold text-[#134E3A]">
                        <Sparkles
                          className="h-3 w-3 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          AI Vision: {rep.aiAnalysis.summary} (keyakinan{" "}
                          {rep.aiAnalysis.confidence})
                        </span>
                      </div>
                    )}

                    {rep.photoDataUrl && (
                      <div className="mt-2.5 overflow-hidden rounded-xl border border-[#E2E5DC] bg-white">
                        <Image
                          src={rep.photoDataUrl}
                          alt={`Foto laporan ${rep.nodeName}`}
                          width={480}
                          height={270}
                          unoptimized
                          className="max-h-44 w-full object-cover"
                        />
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      {rep.status === "selesai" ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#B8DEC7] bg-[#E7F4EC] px-2 py-0.5 font-semibold text-[#134E3A]">
                          Kondisi kini: Bisa dilalui (pulih)
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-semibold ${sevMeta.bgClass} ${sevMeta.textClass} ${sevMeta.borderClass}`}
                        >
                          Dampak: {sevMeta.label}
                        </span>
                      )}
                      <span className="text-[#6B746D]">{rep.createdAt}</span>
                    </div>

                    {rep.moderatorNote && (
                      <p className="mt-2 rounded-lg border border-[#E2E5DC] bg-white px-3 py-2 text-xs text-[#4A554E]">
                        <strong>Catatan moderator:</strong> {rep.moderatorNote}
                      </p>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
