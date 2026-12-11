"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock, Flag, Send } from "lucide-react";
import { useAksesRuang } from "@/context/AksesRuangContext";
import {
  AccessibilityReport,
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

export function LaporanView() {
  const { nodes, reports, submitReport, setActiveTab, selectedNodeId } =
    useAksesRuang();

  const [nodeId, setNodeId] = useState(
    selectedNodeId || "ramp-pelataran-timur"
  );
  const [category, setCategory] =
    useState<AccessibilityReport["category"]>("jalur-terhalang");
  const [severity, setSeverity] = useState<NodeStatus>("ada-hambatan");
  const [description, setDescription] = useState("");
  const [reporterName, setReporterName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [filter, setFilter] = useState<"semua" | ReportStatus>("semua");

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
    });
    setDescription("");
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
          <span className="inline-block h-[2px] w-5 bg-[#134E3A]" aria-hidden="true" />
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
              <label
                htmlFor="report-node"
                className="block text-xs font-bold text-[#1C241E]"
              >
                Titik / segmen koridor
              </label>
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
              <label
                htmlFor="report-desc"
                className="block text-xs font-bold text-[#1C241E]"
              >
                Deskripsi singkat
              </label>
              <textarea
                id="report-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Contoh: Lift Plaza Barat sedang perawatan teknisi selama 30 menit..."
                className="mt-1.5 w-full rounded-xl border border-[#D8DDD2] bg-[#FBFBF9] px-3.5 py-2.5 text-sm text-[#1C241E] focus:border-[#134E3A] focus:outline-none"
              />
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
            {filteredReports.map((rep) => {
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
                      ) : (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      )}
                      {stBadge.label}
                    </span>
                  </div>

                  <p className="mt-2.5 text-sm text-[#2E3831]">
                    {rep.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-semibold ${sevMeta.bgClass} ${sevMeta.textClass} ${sevMeta.borderClass}`}
                    >
                      Dampak: {sevMeta.label}
                    </span>
                    <span className="text-[#6B746D]">{rep.createdAt}</span>
                  </div>

                  {rep.moderatorNote && (
                    <p className="mt-2 rounded-lg border border-[#E2E5DC] bg-white px-3 py-2 text-xs text-[#4A554E]">
                      <strong>Catatan moderator:</strong> {rep.moderatorNote}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

