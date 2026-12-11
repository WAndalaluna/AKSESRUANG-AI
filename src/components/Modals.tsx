"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  Accessibility,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Maximize2,
  MessageSquareHeart,
  Mic,
  MicOff,
  Minimize2,
  PlayCircle,
  Square,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import {
  DEFAULT_A11Y,
  TextScale,
  useAksesRuang,
} from "@/context/AksesRuangContext";
import { COMMUNICATION_CARDS, NodeStatus, STATUS_META } from "@/data/corridor";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";

function ModalShell({
  open,
  onClose,
  title,
  subtitle,
  icon,
  wide = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  wide?: boolean;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const timer = window.setTimeout(() => {
      const container = dialogRef.current;
      if (!container) return;
      const focusables = container.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      focusables[0]?.focus();
    }, 10);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-2xl border border-[#E2E5DC] bg-white p-5 shadow-xl sm:p-6 ${
          wide ? "max-w-2xl" : "max-w-lg"
        }`}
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
              <h2 id={titleId} className="text-lg font-bold text-[#1C241E]">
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
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#5E6861] transition hover:bg-[#F2F4EE] hover:text-[#1C241E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#134E3A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

function StatusLegendIcon({ status }: { status: NodeStatus }) {
  if (status === "bisa-dilalui") {
    return <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />;
  }
  if (status === "ada-hambatan") {
    return <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />;
  }
  return <XCircle className="h-3.5 w-3.5" aria-hidden="true" />;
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
    preferredCommCardId,
    setActiveTab,
  } = useAksesRuang();

  const [selectedCardId, setSelectedCardId] = useState(preferredCommCardId);
  const [customMessage, setCustomMessage] = useState("");
  const [officerReply, setOfficerReply] = useState("");
  const [isLargeCard, setIsLargeCard] = useState(false);
  const [isSpeakingCard, setIsSpeakingCard] = useState(false);

  // Sync preferred card from active inclusive profile whenever modal opens
  useEffect(() => {
    if (isCommCardOpen && preferredCommCardId) {
      setSelectedCardId(preferredCommCardId);
    }
  }, [isCommCardOpen, preferredCommCardId]);

  const {
    isListening: isDictatingCustom,
    error: dictateError,
    toggleListening: toggleDictateCustom,
  } = useSpeechRecognition((transcript) => {
    setCustomMessage((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  const activeCard =
    COMMUNICATION_CARDS.find((c) => c.id === selectedCardId) ??
    COMMUNICATION_CARDS[0];

  const displayedMessage = customMessage.trim() || activeCard.message;

  useEffect(() => {
    if (!isCommCardOpen && isSpeakingCard) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsSpeakingCard(false);
    }
  }, [isCommCardOpen, isSpeakingCard]);

  const handleToggleSpeakCard = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    const synth = window.speechSynthesis;
    if (isSpeakingCard) {
      synth.cancel();
      setIsSpeakingCard(false);
      return;
    }

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(displayedMessage);
    utterance.lang = "id-ID";
    utterance.rate = 0.95;
    const idVoice = synth
      .getVoices()
      .find((v) => v.lang.toLowerCase().startsWith("id"));
    if (idVoice) utterance.voice = idVoice;

    utterance.onend = () => setIsSpeakingCard(false);
    utterance.onerror = () => setIsSpeakingCard(false);

    setIsSpeakingCard(true);
    synth.speak(utterance);
  };

  return (
    <>
      {/* 1. Pengaturan Aksesibilitas & Inklusivitas */}
      <ModalShell
        open={isA11yModalOpen}
        onClose={() => setIsA11yModalOpen(false)}
        title="Pengaturan inklusivitas tampilan"
        subtitle="Sesuaikan ukuran huruf, warna, fokus baca, dan bahasa sesuai kenyamanan Anda."
        icon={<Accessibility className="h-5 w-5" />}
      >
        <div className="space-y-4">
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
                    aria-pressed={active}
                    onClick={() =>
                      setA11y((prev) => ({ ...prev, textScale: opt.id }))
                    }
                    className={`min-h-[44px] rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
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
                Mode bahasa sederhana & ringkas
              </p>
              <p className="text-xs text-[#5E6861]">
                Menampilkan panduan langkah singkat yang langsung ke inti
                (ramah lansia & fokus kognitif).
              </p>
            </div>
            <input
              type="checkbox"
              checked={a11y.simpleMode}
              onChange={(e) =>
                setA11y((prev) => ({ ...prev, simpleMode: e.target.checked }))
              }
              className="h-5 w-5 shrink-0 accent-[#134E3A]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E2E5DC] bg-[#F8F9F6] p-3.5">
            <div>
              <p className="text-sm font-semibold text-[#1C241E]">
                Spasi ramah disleksia
              </p>
              <p className="text-xs text-[#5E6861]">
                Melonggarkan jarak antarhuruf, antarkata, dan tinggi baris baca.
              </p>
            </div>
            <input
              type="checkbox"
              checked={a11y.dyslexiaFriendly}
              onChange={(e) =>
                setA11y((prev) => ({
                  ...prev,
                  dyslexiaFriendly: e.target.checked,
                }))
              }
              className="h-5 w-5 shrink-0 accent-[#134E3A]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E2E5DC] bg-[#F8F9F6] p-3.5">
            <div>
              <p className="text-sm font-semibold text-[#1C241E]">
                Palet ramah buta warna & simbol
              </p>
              <p className="text-xs text-[#5E6861]">
                Menggunakan palet biru–oranye–vermilion (Okabe-Ito) serta
                simbol bentuk tegas pada peta & status.
              </p>
            </div>
            <input
              type="checkbox"
              checked={a11y.colorBlindSafe}
              onChange={(e) =>
                setA11y((prev) => ({
                  ...prev,
                  colorBlindSafe: e.target.checked,
                }))
              }
              className="h-5 w-5 shrink-0 accent-[#134E3A]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E2E5DC] bg-[#F8F9F6] p-3.5">
            <div>
              <p className="text-sm font-semibold text-[#1C241E]">
                Mode kontras tinggi
              </p>
              <p className="text-xs text-[#5E6861]">
                Mempertegas batas kartu, tombol, dan garis fokus keyboard.
              </p>
            </div>
            <input
              type="checkbox"
              checked={a11y.highContrast}
              onChange={(e) =>
                setA11y((prev) => ({ ...prev, highContrast: e.target.checked }))
              }
              className="h-5 w-5 shrink-0 accent-[#134E3A]"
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
              className="h-5 w-5 shrink-0 accent-[#134E3A]"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setA11y(DEFAULT_A11Y)}
              className="min-h-[44px] rounded-xl border border-[#E2E5DC] px-4 py-2 text-sm font-semibold text-[#3B443E] hover:bg-[#F5F6F2]"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setIsA11yModalOpen(false)}
              className="min-h-[44px] rounded-xl bg-[#134E3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0E3D2D]"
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
        subtitle="Alur mencoba fitur perjalanan inklusif koridor Blok M."
        icon={<PlayCircle className="h-5 w-5" />}
      >
        <ol className="space-y-3 text-sm text-[#3B443E]">
          <li className="flex gap-3 rounded-xl border border-[#E2E5DC] bg-[#F8F9F6] p-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#134E3A] text-xs font-bold text-white">
              1
            </span>
            <div>
              <p className="font-semibold text-[#1C241E]">
                Pilih Profil Perjalanan Inklusif
              </p>
              <p className="mt-0.5 text-xs text-[#5E6861]">
                Pilih profil cepat (<em>Kursi Roda</em>, <em>Teman Netra</em>,{" "}
                <em>Teman Tuli</em>, atau <em>Lansia & Rentan</em>), lalu klik{" "}
                <strong>Bandingkan rute</strong> atau{" "}
                <strong>Suara penjelasan</strong>.
              </p>
            </div>
          </li>
          <li className="flex gap-3 rounded-xl border border-[#E2E5DC] bg-[#F8F9F6] p-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#134E3A] text-xs font-bold text-white">
              2
            </span>
            <div>
              <p className="font-semibold text-[#1C241E]">
                Gunakan Kartu Komunikasi Dua Arah
              </p>
              <p className="mt-0.5 text-xs text-[#5E6861]">
                Tunjukkan layar baca besar, putar suara pesan ke petugas, atau
                gunakan kolom balasan tertulis bagi Teman Tuli.
              </p>
            </div>
          </li>
          <li className="flex gap-3 rounded-xl border border-[#E2E5DC] bg-[#F8F9F6] p-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#134E3A] text-xs font-bold text-white">
              3
            </span>
            <div>
              <p className="font-semibold text-[#1C241E]">
                Lapor via Dikte Suara / GPS & Verifikasi Moderator
              </p>
              <p className="mt-0.5 text-xs text-[#5E6861]">
                Laporkan hambatan dengan suara (tanpa mengetik) di tab{" "}
                <strong>Laporan</strong>, lalu setujui di{" "}
                <strong>Moderator</strong> untuk memperbarui rute secara
                langsung.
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
            className="min-h-[44px] rounded-xl border border-[#E2E5DC] px-4 py-2 text-sm font-semibold text-[#134E3A] hover:bg-[#E7F4EC]"
          >
            Coba buat laporan
          </button>
          <button
            type="button"
            onClick={() => setIsDemoGuideOpen(false)}
            className="min-h-[44px] rounded-xl bg-[#134E3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0E3D2D]"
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
        subtitle="Setiap status dibedakan dengan warna, ikon, dan simbol agar mudah dikenali semua pengguna."
        icon={<HelpCircle className="h-5 w-5" />}
      >
        <div className="space-y-3">
          {(
            ["bisa-dilalui", "ada-hambatan", "tidak-dapat-dilalui"] as const
          ).map((key) => {
            const meta = STATUS_META[key];
            const bg = a11y.colorBlindSafe ? meta.cbBgClass : meta.bgClass;
            const txt = a11y.colorBlindSafe ? meta.cbTextClass : meta.textClass;
            const brd = a11y.colorBlindSafe
              ? meta.cbBorderClass
              : meta.borderClass;
            return (
              <div
                key={key}
                className="rounded-xl border border-[#E2E5DC] bg-[#F8F9F6] p-3.5"
              >
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${bg} ${txt} ${brd}`}
                >
                  <StatusLegendIcon status={key} />
                  <span>
                    {a11y.colorBlindSafe
                      ? `${meta.symbol} ${meta.label}`
                      : meta.label}
                  </span>
                </span>
                <p className="mt-2 text-sm text-[#3B443E]">
                  {meta.description}
                </p>
              </div>
            );
          })}
        </div>
      </ModalShell>

      {/* 4. Kartu Komunikasi Inklusif Dua Arah */}
      <ModalShell
        open={isCommCardOpen}
        onClose={() => setIsCommCardOpen(false)}
        wide={isLargeCard}
        title="Kartu komunikasi inklusif"
        subtitle="Bantuan interaksi lisan (suara) maupun tulisan dua arah dengan petugas/warga."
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
                className={`min-h-[38px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedCardId === card.id && !customMessage
                    ? "border-[#134E3A] bg-[#134E3A] text-white"
                    : "border-[#E2E5DC] bg-[#F8F9F6] text-[#3B443E] hover:border-[#134E3A]"
                }`}
              >
                {card.title}
              </button>
            ))}
          </div>

          <div
            className={`rounded-2xl border-2 border-[#134E3A] bg-[#F2F8F4] transition-all ${
              isLargeCard ? "p-6 sm:p-8" : "p-5"
            }`}
          >
            <p className="text-xs font-bold uppercase tracking-wider text-[#134E3A]">
              {customMessage.trim() ? "Pesan khusus" : activeCard.audience}
            </p>
            <p
              className={`mt-2.5 font-extrabold leading-relaxed text-[#142018] ${
                isLargeCard ? "text-2xl sm:text-3xl" : "text-lg"
              }`}
            >
              {displayedMessage}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#CDE2D5] pt-3.5">
              <button
                type="button"
                onClick={handleToggleSpeakCard}
                aria-pressed={isSpeakingCard}
                className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  isSpeakingCard
                    ? "border-[#134E3A] bg-[#134E3A] text-white"
                    : "border-[#134E3A] bg-white text-[#134E3A] hover:bg-[#E7F4EC]"
                }`}
              >
                {isSpeakingCard ? (
                  <>
                    <Square
                      className="h-3.5 w-3.5 fill-current"
                      aria-hidden="true"
                    />
                    Hentikan suara
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Bacakan pesan
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsLargeCard((v) => !v)}
                aria-pressed={isLargeCard}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#C6D5CC] bg-white px-3.5 py-2 text-xs font-bold text-[#2C3A31] hover:border-[#134E3A]"
              >
                {isLargeCard ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Ukuran normal
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Perbesar layar baca
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Custom Message with Voice Dictation */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="custom-comm-msg"
                className="block text-xs font-semibold text-[#5E6861]"
              >
                Tulis atau ucapkan pesan khusus Anda:
              </label>
              <button
                type="button"
                onClick={toggleDictateCustom}
                aria-pressed={isDictatingCustom}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  isDictatingCustom
                    ? "bg-[#991B1B] text-white"
                    : "text-[#134E3A] hover:bg-[#E7F4EC]"
                }`}
              >
                {isDictatingCustom ? (
                  <>
                    <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Berhenti dikte
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    Dikte suara
                  </>
                )}
              </button>
            </div>
            <input
              id="custom-comm-msg"
              type="text"
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="Contoh: Mohon bantu arahkan ke pintu barat Taman Literasi..."
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D8DDD2] bg-white px-3.5 py-2.5 text-sm text-[#1C241E] focus:border-[#134E3A] focus:outline-none"
            />
            {dictateError && (
              <p role="alert" className="mt-1 text-xs text-[#991B1B]">
                {dictateError}
              </p>
            )}
          </div>

          {/* Two-Way Officer Written Reply (Deaf / Hard-of-Hearing Inclusive Feature) */}
          <div className="rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="officer-reply"
                className="text-xs font-bold text-[#134E3A]"
              >
                Kolom balasan tertulis petugas / lawan bicara (ramah Teman Tuli)
              </label>
              {officerReply && (
                <button
                  type="button"
                  onClick={() => setOfficerReply("")}
                  className="text-xs font-semibold text-[#5E6861] hover:text-[#991B1B]"
                >
                  Bersihkan
                </button>
              )}
            </div>
            <textarea
              id="officer-reply"
              rows={2}
              value={officerReply}
              onChange={(e) => setOfficerReply(e.target.value)}
              placeholder="Petugas dapat mengetik jawaban di sini agar mudah dibaca..."
              className="mt-1.5 w-full rounded-xl border border-[#D8DDD2] bg-white px-3 py-2 text-base font-semibold text-[#1C241E] focus:border-[#134E3A] focus:outline-none"
            />
          </div>
        </div>
      </ModalShell>
    </>
  );
}
