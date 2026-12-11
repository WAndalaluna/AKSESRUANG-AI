"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  Check,
  CheckCheck,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useAksesRuang } from "@/context/AksesRuangContext";
import { NodeStatus, ReportStatus, STATUS_META } from "@/data/corridor";

export function ModeratorView() {
  const {
    reports,
    moderateReport,
    nodes,
    updateNodeStatusDirect,
    resetSimulationData,
    setActiveTab,
  } = useAksesRuang();

  const [filter, setFilter] = useState<"semua" | ReportStatus>("semua");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [resetNotice, setResetNotice] = useState(false);

  const pendingReports = reports.filter((r) => r.status === "menunggu");
  const approvedCount = reports.filter((r) => r.status === "disetujui").length;
  const barrierNodes = nodes.filter((n) => n.status !== "bisa-dilalui").length;
  const clearNodes = nodes.filter((n) => n.status === "bisa-dilalui").length;

  const filteredReports =
    filter === "semua"
      ? reports
      : reports.filter((r) => r.status === filter);

  const handleReset = () => {
    resetSimulationData();
    setNoteDrafts({});
    setResetNotice(true);
    window.setTimeout(() => setResetNotice(false), 4000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#526559]">
            <span
              className="inline-block h-[2px] w-5 bg-[#134E3A]"
              aria-hidden="true"
            />
            KORIDOR BLOK M
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#18201A] sm:text-3xl">
            Panel moderator
          </h1>
          <p className="mt-1 text-sm text-[#57615A]">
            Verifikasi laporan warga untuk memperbarui status jalur di Perencana
            secara langsung (perubahan tersimpan otomatis di peramban).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8DDD2] bg-white px-3.5 py-2 text-xs font-bold text-[#3B443E] transition hover:border-[#991B1B] hover:text-[#991B1B]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset data simulasi
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("perencana")}
            className="inline-flex items-center gap-2 rounded-xl border border-[#134E3A] bg-white px-4 py-2 text-xs font-bold text-[#134E3A] transition hover:bg-[#E7F4EC] sm:text-sm"
          >
            Lihat hasil di Perencana →
          </button>
        </div>
      </div>

      {resetNotice && (
        <div
          role="status"
          className="rounded-xl border border-[#B8DEC7] bg-[#E7F4EC] px-4 py-2.5 text-xs font-semibold text-[#134E3A]"
        >
          Data simulasi koridor dan antrean laporan berhasil dikembalikan ke
          kondisi awal.
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E5DC] bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-[#5E6861]">
            Menunggu verifikasi
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#92400E]">
            {pendingReports.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E5DC] bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-[#5E6861]">
            Laporan disetujui
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#134E3A]">
            {approvedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E5DC] bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-[#5E6861]">
            Titik ada hambatan
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#B45309]">
            {barrierNodes}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E5DC] bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-[#5E6861]">
            Titik bisa dilalui
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#134E3A]">
            {clearNodes}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Verification Queue */}
        <section className="rounded-2xl border border-[#E2E5DC] bg-white p-5 shadow-2xs lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EDF5F0] text-[#134E3A]">
                <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#1C241E]">
                  Antrean verifikasi laporan
                </h2>
                <p className="text-xs text-[#5E6861]">
                  Menyetujui laporan akan memperbarui status titik koridor
                  terkait.
                </p>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "semua", label: "Semua" },
                  { id: "menunggu", label: "Menunggu" },
                  { id: "disetujui", label: "Disetujui" },
                  { id: "selesai", label: "Selesai" },
                  { id: "ditolak", label: "Ditolak" },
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
                Tidak ada laporan pada filter status ini.
              </p>
            ) : (
              filteredReports.map((rep) => {
                const effectiveStatus: NodeStatus =
                  rep.status === "selesai" ? "bisa-dilalui" : rep.severity;
                const badgeMeta = STATUS_META[effectiveStatus];
                const targetNode = nodes.find((n) => n.id === rep.nodeId);
                const routeLabels = targetNode
                  ? targetNode.routeIds
                      .map((rid) => (rid === "rute-a" ? "Rute A" : "Rute B"))
                      .join(" & ")
                  : "";
                const draftNote = noteDrafts[rep.id] ?? "";
                const canAddNote =
                  rep.status === "menunggu" ||
                  (rep.status === "disetujui" &&
                    rep.severity !== "bisa-dilalui");

                return (
                  <article
                    key={rep.id}
                    className="rounded-xl border border-[#E2E5DC] bg-[#FBFBF9] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-[#1C241E]">
                            {rep.nodeName}
                          </p>
                          {routeLabels && (
                            <span className="rounded-md bg-[#EEF1EA] px-2 py-0.5 text-[11px] font-semibold text-[#4A554E]">
                              {routeLabels}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#5E6861]">
                          {rep.categoryLabel} · {rep.reporterName} ·{" "}
                          {rep.createdAt}
                        </p>
                      </div>

                      {rep.status === "ditolak" ? (
                        <span className="inline-flex items-center rounded-full border border-[#D1D5DB] bg-[#F3F4F6] px-2.5 py-0.5 text-[11px] font-bold text-[#4B5563]">
                          Ditolak
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeMeta.bgClass} ${badgeMeta.textClass} ${badgeMeta.borderClass}`}
                        >
                          {rep.status === "selesai"
                            ? "Bisa dilalui (Pulih)"
                            : badgeMeta.label}
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-sm text-[#2E3831]">
                      {rep.description}
                    </p>

                    {rep.aiAnalysis && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#C6E2D1] bg-[#EDF7F1] px-2.5 py-1 text-[11px] font-semibold text-[#134E3A]">
                        <Sparkles
                          className="h-3 w-3 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          AI Triage (Gemini Vision): {rep.aiAnalysis.summary} ·
                          keyakinan {rep.aiAnalysis.confidence}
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

                    {rep.moderatorNote && (
                      <p className="mt-2.5 rounded-lg border border-[#E2E5DC] bg-white px-3 py-2 text-xs text-[#4A554E]">
                        <strong>Catatan moderator:</strong> {rep.moderatorNote}
                      </p>
                    )}

                    {canAddNote && (
                      <div className="mt-2.5">
                        <label
                          htmlFor={`mod-note-${rep.id}`}
                          className="sr-only"
                        >
                          Catatan moderator untuk {rep.nodeName}
                        </label>
                        <input
                          id={`mod-note-${rep.id}`}
                          type="text"
                          value={draftNote}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({
                              ...prev,
                              [rep.id]: e.target.value,
                            }))
                          }
                          placeholder="Tulis catatan verifikasi moderator (opsional)..."
                          className="w-full rounded-lg border border-[#D8DDD2] bg-white px-3 py-1.5 text-xs text-[#1C241E] focus:border-[#134E3A] focus:outline-none"
                        />
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {rep.status === "menunggu" ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              moderateReport(
                                rep.id,
                                "disetujui",
                                draftNote ||
                                  "Diverifikasi oleh moderator koridor."
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#134E3A] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0E3D2D]"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Setujui & perbarui rute
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              moderateReport(
                                rep.id,
                                "ditolak",
                                draftNote ||
                                  "Laporan tidak ditemukan di lapangan."
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DDD2] bg-white px-3 py-1.5 text-xs font-bold text-[#4A554E] hover:bg-[#F3F4F6]"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            Tolak
                          </button>
                        </>
                      ) : rep.status === "disetujui" &&
                        rep.severity !== "bisa-dilalui" ? (
                        <button
                          type="button"
                          onClick={() =>
                            moderateReport(
                              rep.id,
                              "selesai",
                              draftNote ||
                                "Kendala sudah ditangani; jalur normal kembali."
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#134E3A] bg-white px-3 py-1.5 text-xs font-bold text-[#134E3A] hover:bg-[#E7F4EC]"
                        >
                          <CheckCheck
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Tandai selesai (pulihkan jalur)
                        </button>
                      ) : rep.status === "disetujui" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#B8DEC7] bg-[#E7F4EC] px-2.5 py-1 text-xs font-bold text-[#134E3A]">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Terverifikasi · Kondisi normal
                        </span>
                      ) : rep.status === "selesai" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#B8DEC7] bg-[#E7F4EC] px-2.5 py-1 text-xs font-bold text-[#134E3A]">
                          <CheckCheck
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Selesai ditangani · Jalur kembali bisa dilalui
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-[#F3F4F6] px-2.5 py-1 text-xs font-semibold text-[#4B5563]">
                          Laporan ditolak moderator
                        </span>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* Direct Node Control */}
        <section className="rounded-2xl border border-[#E2E5DC] bg-white p-5 shadow-2xs lg:col-span-5">
          <h2 className="text-base font-bold text-[#1C241E]">
            Kontrol status titik koridor
          </h2>
          <p className="mt-0.5 text-xs text-[#5E6861]">
            Ubah status fasilitas secara langsung untuk simulasi kondisi.
          </p>

          <div className="mt-4 space-y-2.5">
            {nodes.map((node) => (
              <div
                key={node.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E5DC] bg-[#FBFBF9] p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#1C241E]">
                    {node.name}
                  </p>
                  <p className="truncate text-[11px] text-[#5E6861]">
                    {STATUS_META[node.status].label}
                  </p>
                </div>

                <select
                  aria-label={`Ubah status ${node.name}`}
                  value={node.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value as NodeStatus;
                    const defaultNote =
                      nextStatus === "bisa-dilalui"
                        ? "Beroperasi normal dan aman dilalui."
                        : nextStatus === "ada-hambatan"
                        ? "Terdapat hambatan sementara; harap berhati-hati."
                        : "Akses ditutup sementara oleh petugas koridor.";
                    updateNodeStatusDirect(node.id, nextStatus, defaultNote);
                  }}
                  className="rounded-lg border border-[#D8DDD2] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1C241E] focus:border-[#134E3A] focus:outline-none"
                >
                  <option value="bisa-dilalui">Bisa dilalui</option>
                  <option value="ada-hambatan">Ada hambatan</option>
                  <option value="tidak-dapat-dilalui">Tutup sementara</option>
                </select>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
