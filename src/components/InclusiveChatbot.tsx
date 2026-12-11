"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useAksesRuang } from "@/context/AksesRuangContext";
import {
  ACCESS_NEEDS,
  computeRouteStatus,
  INCLUSIVE_PROFILES,
  LOCATIONS,
  ROUTES,
  STATUS_META,
} from "@/data/corridor";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Halo! Saya **Asisten AksesRuang**. Saya terhubung langsung dengan status terkini Koridor Blok M dan profil perjalanan Anda.\n\nSilakan ketik atau tekan ikon mikrofon untuk bertanya seputar rute aman, kondisi lift/ramp, maupun fasilitas ramah disabilitas.",
};

const QUICK_PROMPTS = [
  "Rute mana paling aman untuk profil saya sekarang?",
  "Apakah ada hambatan aktif di koridor Blok M?",
  "Di mana lokasi toilet aksesibel & pos bantuan?",
  "Buatkan pesan singkat untuk meminta bantuan petugas",
];

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/^#+\s+/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/^[\*\-•]\s+/gm, "")
    .trim();
}

function renderInlineBold(str: string): React.ReactNode {
  const parts = str.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-bold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

function FormattedText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, lineIdx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={lineIdx} className="h-1" />;
        }

        // Heading line (e.g. ### Rekomendasi)
        const headingMatch = trimmed.match(/^#{1,4}\s+(.*)$/);
        if (headingMatch) {
          return (
            <p key={lineIdx} className="pt-1 font-extrabold leading-snug">
              {renderInlineBold(headingMatch[1])}
            </p>
          );
        }

        // Bullet item (e.g. * Poin or - Poin)
        const bulletMatch = trimmed.match(/^[\*\-•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={lineIdx} className="flex items-start gap-2 leading-relaxed">
              <span aria-hidden="true" className="mt-0.5 font-bold">
                •
              </span>
              <span>{renderInlineBold(bulletMatch[1])}</span>
            </div>
          );
        }

        return (
          <p key={lineIdx} className="leading-relaxed">
            {renderInlineBold(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

export function InclusiveChatbot() {
  const {
    origin,
    destination,
    activeProfile,
    selectedNeeds,
    nodes,
    reports,
    realtimeEnv,
    a11y,
    announce,
  } = useAksesRuang();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const currentProfile =
    INCLUSIVE_PROFILES.find((p) => p.id === activeProfile) ??
    INCLUSIVE_PROFILES[0];

  const {
    isListening,
    error: dictateError,
    toggleListening,
  } = useSpeechRecognition((transcript) => {
    setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  // Build real-time corridor snapshot for the AI assistant
  const corridorContext = useMemo(() => {
    const originLabel =
      LOCATIONS.find((l) => l.id === origin)?.label ?? origin;
    const destinationLabel =
      LOCATIONS.find((l) => l.id === destination)?.label ?? destination;

    const selectedNeedLabels = selectedNeeds
      .map((id) => ACCESS_NEEDS.find((a) => a.id === id)?.label)
      .filter((v): v is string => Boolean(v));

    const routesSummary = ROUTES.map((r) => {
      const st = STATUS_META[computeRouteStatus(r, nodes)].label;
      const feats = r.features
        .map((fid) => ACCESS_NEEDS.find((a) => a.id === fid)?.label)
        .filter(Boolean)
        .join(", ");
      return `- ${r.name} (${r.viaLabel}): Status ${st}, jarak ${r.distanceMeters} m, waktu ~${r.durationMinutes} menit, kemiringan ${r.slopeInfo}. Fasilitas tercakup: ${feats}.`;
    }).join("\n");

    const nodesSummary = nodes
      .map(
        (n) =>
          `- ${n.name} (${n.routeIds.join("/")}): Status ${STATUS_META[n.status].label} — ${n.conditionNote}`
      )
      .join("\n");

    const activeReports = reports
      .filter((r) => r.status === "disetujui" || r.status === "menunggu")
      .slice(0, 6)
      .map(
        (r) =>
          `- [${r.status.toUpperCase()}] ${r.nodeName} (${STATUS_META[r.severity].label}): ${r.description}`
      )
      .join("\n");

    const realtimeWeatherSummary = realtimeEnv
      ? `- Waktu pemantauan: ${realtimeEnv.updatedAtWib}\n- Cuaca Blok M: ${realtimeEnv.weatherLabel}, suhu ${realtimeEnv.temperatureC}°C, curah hujan ${realtimeEnv.precipitationMm} mm (${realtimeEnv.isDay ? "Siang" : "Malam"} hari).\n- Kepadatan koridor: ${realtimeEnv.crowdLabel}.\n- Rekomendasi lingkungan: ${realtimeEnv.advisoryTitle} — ${realtimeEnv.advisoryDetail}`
      : "Data cuaca live belum dimuat.";

    return {
      originLabel,
      destinationLabel,
      profileLabel: currentProfile.label,
      selectedNeeds: selectedNeedLabels,
      simpleMode: a11y.simpleMode,
      routesSummary,
      nodesSummary,
      activeReportsSummary: activeReports || "Tidak ada laporan hambatan baru.",
      realtimeWeatherSummary,
    };
  }, [
    origin,
    destination,
    currentProfile.label,
    selectedNeeds,
    nodes,
    reports,
    realtimeEnv,
    a11y.simpleMode,
  ]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, isLoading]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakMessage = (msgId: string, text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    const synth = window.speechSynthesis;
    if (speakingMsgId === msgId) {
      synth.cancel();
      setSpeakingMsgId(null);
      return;
    }

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(stripMarkdownForSpeech(text));
    utterance.lang = "id-ID";
    utterance.rate = a11y.simpleMode ? 0.92 : 0.98;
    const idVoice = synth
      .getVoices()
      .find((v) => v.lang.toLowerCase().startsWith("id"));
    if (idVoice) utterance.voice = idVoice;

    utterance.onend = () =>
      setSpeakingMsgId((prev) => (prev === msgId ? null : prev));
    utterance.onerror = () =>
      setSpeakingMsgId((prev) => (prev === msgId ? null : prev));

    setSpeakingMsgId(msgId);
    synth.speak(utterance);
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory
            .filter((m) => m.id !== "welcome")
            .map((m) => ({ role: m.role, content: m.content })),
          corridorContext,
        }),
      });

      const data = await res.json();
      const replyContent =
        res.ok && data?.reply
          ? String(data.reply)
          : String(
              data?.error ||
                "Maaf, terjadi kendala saat menghubungi asisten AI. Silakan coba lagi."
            );

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: replyContent,
      };

      setMessages((prev) => [...prev, botMsg]);
      announce("Asisten AksesRuang telah membalas pesan Anda.");

      if (autoSpeak && res.ok && data?.reply) {
        speakMessage(botMsg.id, replyContent);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            "Koneksi ke server terputus. Pastikan perangkat Anda terhubung ke internet lalu coba kembali.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleClearChat = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMsgId(null);
    setMessages([INITIAL_MESSAGE]);
    announce("Riwayat percakapan asisten AI dibersihkan.");
  };

  return (
    <>
      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-controls="aksesruang-chatbot-panel"
        aria-label={
          isOpen
            ? "Tutup Asisten AI AksesRuang"
            : "Buka Asisten AI AksesRuang"
        }
        className="fixed bottom-5 right-4 z-[1150] inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-[#134E3A] px-4 py-3 text-sm font-extrabold text-white shadow-lg ring-2 ring-white transition hover:bg-[#0E3D2D] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#134E3A]/40 sm:right-6 sm:px-5"
      >
        {isOpen ? (
          <>
            <X className="h-5 w-5" aria-hidden="true" />
            <span>Tutup AI</span>
          </>
        ) : (
          <>
            <Bot className="h-5 w-5" aria-hidden="true" />
            <span>Tanya AI AksesRuang</span>
          </>
        )}
      </button>

      {/* Chat Drawer Panel */}
      {isOpen && (
        <section
          id="aksesruang-chatbot-panel"
          aria-label="Asisten AI AksesRuang"
          className="fixed bottom-20 left-3 right-3 z-[1150] flex max-h-[78vh] flex-col overflow-hidden rounded-2xl border border-[#C8D5CC] bg-white shadow-2xl sm:left-auto sm:right-6 sm:w-[410px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 bg-[#134E3A] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-extrabold">
                  Asisten AksesRuang
                </h2>
                <p className="truncate text-[11px] text-white/85">
                  Konteks aktif: {currentProfile.shortLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const next = !autoSpeak;
                  setAutoSpeak(next);
                  if (
                    !next &&
                    typeof window !== "undefined" &&
                    "speechSynthesis" in window
                  ) {
                    window.speechSynthesis.cancel();
                    setSpeakingMsgId(null);
                  }
                }}
                aria-pressed={autoSpeak}
                title={
                  autoSpeak
                    ? "Matikan baca suara otomatis"
                    : "Aktifkan baca suara otomatis"
                }
                aria-label={
                  autoSpeak
                    ? "Matikan baca suara otomatis"
                    : "Aktifkan baca suara otomatis"
                }
                className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
                  autoSpeak
                    ? "bg-white text-[#134E3A]"
                    : "text-white/85 hover:bg-white/15 hover:text-white"
                }`}
              >
                {autoSpeak ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={handleClearChat}
                title="Bersihkan percakapan"
                aria-label="Bersihkan percakapan"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-white/85 transition hover:bg-white/15 hover:text-white"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Tutup panel chat"
                aria-label="Tutup panel chat"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-white/85 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div
            role="log"
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto bg-[#F6F8F5] p-4"
          >
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const isSpeakingThis = speakingMsgId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm ${
                      isUser
                        ? "rounded-br-sm bg-[#134E3A] text-white"
                        : "rounded-bl-sm border border-[#E2E5DC] bg-white text-[#1C241E] shadow-2xs"
                    }`}
                  >
                    <FormattedText text={msg.content} />
                  </div>

                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => speakMessage(msg.id, msg.content)}
                      aria-pressed={isSpeakingThis}
                      className="mt-1 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold text-[#134E3A] hover:bg-[#E7F4EC]"
                    >
                      {isSpeakingThis ? (
                        <>
                          <Square
                            className="h-3 w-3 fill-current"
                            aria-hidden="true"
                          />
                          Hentikan suara
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3 w-3" aria-hidden="true" />
                          Dengarkan
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-[#E2E5DC] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#57615A] w-fit">
                <Loader2
                  className="h-3.5 w-3.5 animate-spin text-[#134E3A]"
                  aria-hidden="true"
                />
                <span>Asisten sedang menyusun jawaban…</span>
              </div>
            )}

            {/* Quick Suggestion Chips */}
            {messages.length <= 2 && !isLoading && (
              <div className="pt-1">
                <p className="mb-1.5 text-[11px] font-bold text-[#57615A]">
                  Pertanyaan cepat:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="rounded-xl border border-[#D4DFD8] bg-white px-2.5 py-1.5 text-left text-xs font-semibold text-[#134E3A] transition hover:border-[#134E3A] hover:bg-[#EAF6EF]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Voice Dictation Error Banner */}
          {dictateError && (
            <p
              role="alert"
              className="border-t border-[#FCD34D] bg-[#FEF3C7] px-3.5 py-1.5 text-[11px] font-semibold text-[#92400E]"
            >
              {dictateError}
            </p>
          )}

          {/* Input Form */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#E2E5DC] bg-white p-3"
          >
            <button
              type="button"
              onClick={toggleListening}
              aria-pressed={isListening}
              title={
                isListening
                  ? "Berhenti mendikte suara"
                  : "Tanya dengan suara (dikte)"
              }
              aria-label={
                isListening
                  ? "Berhenti mendikte suara"
                  : "Tanya dengan suara (dikte)"
              }
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                isListening
                  ? "border-[#991B1B] bg-[#991B1B] text-white"
                  : "border-[#D8DDD2] bg-[#F8F9F6] text-[#134E3A] hover:border-[#134E3A] hover:bg-[#E7F4EC]"
              }`}
            >
              {isListening ? (
                <MicOff className="h-4.5 w-4.5" aria-hidden="true" />
              ) : (
                <Mic className="h-4.5 w-4.5" aria-hidden="true" />
              )}
            </button>

            <label htmlFor="chatbot-input" className="sr-only">
              Tulis pertanyaan untuk Asisten AksesRuang
            </label>
            <input
              ref={inputRef}
              id="chatbot-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isListening
                  ? "Mendengarkan suara Anda…"
                  : "Tanya kondisi jalur atau fasilitas..."
              }
              disabled={isLoading}
              className="min-h-[44px] flex-1 rounded-xl border border-[#D8DDD2] bg-[#FBFBF9] px-3.5 py-2 text-sm text-[#1C241E] focus:border-[#134E3A] focus:outline-none disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Kirim pesan"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#134E3A] text-white transition hover:bg-[#0E3D2D] disabled:opacity-45"
            >
              <Send className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
