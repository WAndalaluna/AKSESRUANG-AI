"use client";

import React from "react";
import { Check, CheckCheck, ShieldCheck, X } from "lucide-react";
import { useAksesRuang } from "@/context/AksesRuangContext";
import { NodeStatus, STATUS_META } from "@/data/corridor";

export function ModeratorView() {
  const {
    reports,
    moderateReport,
    nodes,
    updateNodeStatusDirect,
    setActiveTab,
  } = useAksesRuang();

  const pendingReports = reports.filter((r) => r.status === "menunggu");
  const approvedCount = reports.filter((r) => r.status === "disetujui").length;
  const barrierNodes = nodes.filter((n) => n.status !== "bisa-dilalui").length;
  const clearNodes = nodes.filter((n) => n.status === "bisa-dilalui").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#526559]">
            <span className="inline-block h-[2px] w-5 bg-[#134E3A]" aria-hidden="true" />
            KORIDOR BLOK M
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#18201A] sm:text-3xl">
            Panel moderator
          </h1>
          <p className="mt-1 text-sm text-[#57615A]">
            Verifikasi laporan warga untuk memperbarui status jalur di Perencana
            secara langsung.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab("perencana")}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-[#134E3A] bg-white px-4 py-2 text-sm font-bold text-[#134E3A] transition hover:bg-[#E7F4EC] sm:self-auto"
        >
          Lihat hasil di Perencana →
        </button>
      </div>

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
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDF5F0] text-[#134E3A]">
              <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1C241E]">
                Antrean verifikasi laporan
              </h2>
              <p className="text-xs text-[#5E6861]">
                Menyetujui laporan akan memperbarui status titik koridor terkait.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {reports.map((rep) => {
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
                      <p className="text-xs text-[#5E6861]">
                        {rep.categoryLabel} · {rep.reporterName} ·{" "}
                        {rep.createdAt}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${sevMeta.bgClass} ${sevMeta.textClass} ${sevMeta.borderClass}`}
                    >
                      {sevMeta.label}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-[#2E3831]">
                    {rep.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {rep.status === "menunggu" ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            moderateReport(
                              rep.id,
                              "disetujui",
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
                              "Laporan tidak ditemukan di lapangan."
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DDD2] bg-white px-3 py-1.5 text-xs font-bold text-[#4A554E] hover:bg-[#F3F4F6]"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Tolak
                        </button>
                      </>
                    ) : rep.status === "disetujui" ? (
                      <button
                        type="button"
                        onClick={() =>
                          moderateReport(
                            rep.id,
                            "selesai",
                            "Kendala sudah ditangani; jalur normal kembali."
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#134E3A] bg-white px-3 py-1.5 text-xs font-bold text-[#134E3A] hover:bg-[#E7F4EC]"
                      >
                        <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Tandai selesai (pulihkan jalur)
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-[#5E6861]">
                        Status: {rep.status}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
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

