"use client";

import React, { useEffect, useState } from "react";
import {
  Accessibility,
  CheckCircle2,
  HelpCircle,
  MessageSquareHeart,
  PlayCircle,
  X,
} from "lucide-react";
import { TextScale, useAksesRuang } from "@/context/AksesRuangContext";
import { COMMUNICATION_CARDS, STATUS_META } from "@/data/corridor";

function ModalShell({
  open,
  onClose,
  title,
  subtitle,
  icon,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E2E5DC] bg-white p-5 shadow-xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#EEF0EA] pb-4">
          <div className="flex items-start gap-3">
            {icon && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E7F4EC] text-[#134E3A]">
                {icon}
              </div>
            )}
            <div>
              <h2
                id="modal-title"
                className="text-lg font-bold text-[#1C241E]"
              >
                {title}
              </h2>
              {subtitle && (
                <p className="mt-0.5 text-sm text-[#5E6861]">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="rounded-lg p-1.5 text-[#5E6861] transition hover:bg-[#F2F4EE] hover:text-[#1C241E]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function Modals() {
  const {
    isA11yModalOpen,
    setIsA11yModalOpen,
    a11y,
    setA11y,
    isDemoGuideOpen,
    setIsDemoGuideOpen,
    isStatusLegendOpen,
    setIsStatusLegendOpen,
    isCommCardOpen,
    setIsCommCardOpen,
    setActiveTab,
  } = useAksesRuang();

  const [selectedCardId, setSelectedCardId] = useState(
    COMMUNICATION_CARDS[0].id
  );
  const [customMessage, setCustomMessage] = useState("");

  const activeCard =
    COMMUNICATION_CARDS.find((c) => c.id === selectedCardId) ??
    COMMUNICATION_CARDS[0];

  return (
    <>
      {/* 1. Pengaturan Aksesibilitas */}
      <ModalShell
        open={isA11yModalOpen}
        onClose={() => setIsA11yModalOpen(false)}
        title="Pengaturan aksesibilitas"
        subtitle="Sesuaikan tampilan antarmuka agar lebih nyaman dibaca."
        icon={<Accessibility className="h-5 w-5" />}
      >
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-[#1C241E]">Ukuran teks</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: "normal", label: "Normal" },
                  { id: "besar", label: "Besar" },
                  { id: "ekstra", label: "Ekstra Besar" },
                ] as { id: TextScale; label: string }[]
              ).map((opt) => {
                const active = a11y.textScale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setA11y((prev) => ({ ...prev, textScale: opt.id }))
                    }
                    className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                      active
                        ? "border-[#134E3A] bg-[#E7F4EC] text-[#134E3A]"
                        : "border-[#E2E5DC] bg-[#F8F9F6] text-[#3B443E] hover:border-[#C2C9BC]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E2E5DC] bg-[#F8F9F6] p-3.5">
            <div>
              <p className="text-sm font-semibold text-[#1C241E]">
                Mode kontras tinggi
              </p>
              <p className="text-xs text-[#5E6861]">
                Mempertegas batas kartu, tombol, dan teks penting.
              </p>
            </div>
            <input
              type="checkbox"
              checked={a11y.highContrast}
              onChange={(e) =>
                setA11y((prev) => ({ ...prev, highContrast: e.target.checked }))
              }
              className="h-5 w-5 accent-[#134E3A]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E2E5DC] bg-[#F8F9F6] p-3.5">
            <div>
              <p className="text-sm font-semibold text-[#1C241E]">
                Kurangi animasi
              </p>
              <p className="text-xs text-[#5E6861]">
                Meminimalkan transisi gerak pada peta dan dialog.
              </p>
            </div>
            <input
              type="checkbox"
              checked={a11y.reduceMotion}
              onChange={(e) =>
                setA11y((prev) => ({ ...prev, reduceMotion: e.target.checked }))
              }
              className="h-5 w-5 accent-[#134E3A]"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() =>
                setA11y({
                  textScale: "normal",
                  highContrast: false,
                  reduceMotion: false,
                })
              }
              className="rounded-xl border border-[#E2E5DC] px-4 py-2 text-sm font-semibold text-[#3B443E] hover:bg-[#F5F6F2]"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setIsA11yModalOpen(false)}
              className="rounded-xl bg-[#134E3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0E3D2D]"
            >
              Selesai
            </button>
          </div>
        </div>
      </ModalShell>

      {/* 2. Panduan Demo */}
      <ModalShell
        open={isDemoGuideOpen}
        onClose={() => setIsDemoGuideOpen(false)}
        title="Panduan demo AksesRuang"
        subtitle="Alur cepat mencoba simulasi koridor Blok M."
        icon={<PlayCircle className="h-5 w-5" />}
      >
        <ol className="space-y-3 text-sm text-[#3B443E]">
          <li className="flex gap-3 rounded-xl border border-[#E2E5DC] bg-[#F8F9F6] p-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#134E3A] text-xs font-bold text-white">
              1
            </span>
            <div>
              <p className="font-semibold text-[#1C241E]">
                Atur perjalanan & kebutuhan akses
              </p>
              <p className="mt-0.5 text-xs text-[#5E6861]">
                Pilih titik awal, tujuan, dan kebutuhan seperti{" "}
                <em>Bebas tangga</em> atau <em>Jalur pemandu</em>, lalu klik{" "}
                <strong>Bandingkan rute</strong>.
              </p>
            </div>
          </li>
          <li className="flex gap-3 rounded-xl border border-[#E2E5DC] bg-[#F8F9F6] p-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#134E3A] text-xs font-bold text-white">
              2
            </span>
            <div>
              <p className="font-semibold text-[#1C241E]">
                Periksa peta koridor atau mode Daftar
              </p>
              <p className="mt-0.5 text-xs text-[#5E6861]">
                Klik simpul fasilitas (seperti <em>Lift Plaza Barat</em> atau{" "}
                <em>Ramp Pelataran Timur</em>) untuk melihat kondisi terkini.
              </p>
            </div>
          </li>
          <li className="flex gap-3 rounded-xl border border-[#E2E5DC] bg-[#F8F9F6] p-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#134E3A] text-xs font-bold text-white">
              3
            </span>
            <div>
              <p className="font-semibold text-[#1C241E]">
                Kirim laporan & verifikasi di Moderator
              </p>
              <p className="mt-0.5 text-xs text-[#5E6861]">
                Buat laporan baru di tab <strong>Laporan</strong>, lalu setujui
                di tab <strong>Moderator</strong> untuk melihat status rute
                otomatis berubah di Perencana.
              </p>
            </div>
          </li>
        </ol>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setIsDemoGuideOpen(false);
              setActiveTab("laporan");
            }}
            className="rounded-xl border border-[#E2E5DC] px-4 py-2 text-sm font-semibold text-[#134E3A] hover:bg-[#E7F4EC]"
          >
            Coba buat laporan
          </button>
          <button
            type="button"
            onClick={() => setIsDemoGuideOpen(false)}
            className="rounded-xl bg-[#134E3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0E3D2D]"
          >
            Mengerti
          </button>
        </div>
      </ModalShell>

      {/* 3. Arti Status */}
      <ModalShell
        open={isStatusLegendOpen}
        onClose={() => setIsStatusLegendOpen(false)}
        title="Arti status jalur & fasilitas"
        subtitle="Penjelasan tingkat kelayakan akses pada koridor Blok M."
        icon={<HelpCircle className="h-5 w-5" />}
      >
        <div className="space-y-3">
          {(
            ["bisa-dilalui", "ada-hambatan", "tidak-dapat-dilalui"] as const
          ).map((key) => {
            const meta = STATUS_META[key];
            return (
              <div
                key={key}
                className="rounded-xl border border-[#E2E5DC] bg-[#F8F9F6] p-3.5"
              >
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {meta.label}
                </span>
                <p className="mt-2 text-sm text-[#3B443E]">
                  {meta.description}
                </p>
              </div>
            );
          })}
        </div>
      </ModalShell>

      {/* 4. Kartu Komunikasi */}
      <ModalShell
        open={isCommCardOpen}
        onClose={() => setIsCommCardOpen(false)}
        title="Kartu komunikasi"
        subtitle="Tunjukkan layar ini kepada petugas atau warga sekitar."
        icon={<MessageSquareHeart className="h-5 w-5" />}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {COMMUNICATION_CARDS.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  setSelectedCardId(card.id);
                  setCustomMessage("");
                }}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCardId === card.id && !customMessage
                    ? "border-[#134E3A] bg-[#134E3A] text-white"
                    : "border-[#E2E5DC] bg-[#F8F9F6] text-[#3B443E] hover:border-[#134E3A]"
                }`}
              >
                {card.title}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border-2 border-[#134E3A] bg-[#F2F8F4] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#134E3A]">
              {customMessage ? "Pesan khusus" : activeCard.audience}
            </p>
            <p className="mt-2 text-lg font-bold leading-relaxed text-[#1C241E]">
              {customMessage || activeCard.message}
            </p>
          </div>

          <div>
            <label
              htmlFor="custom-comm-msg"
              className="block text-xs font-semibold text-[#5E6861]"
            >
              Atau tulis pesan singkat sendiri:
            </label>
            <input
              id="custom-comm-msg"
              type="text"
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="Contoh: Mohon bantu arahkan ke pintu barat Taman Literasi..."
              className="mt-1.5 w-full rounded-xl border border-[#D8DDD2] bg-white px-3.5 py-2.5 text-sm text-[#1C241E] focus:border-[#134E3A] focus:outline-none"
            />
          </div>
        </div>
      </ModalShell>
    </>
  );
}

