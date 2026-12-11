"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  HelpCircle,
  Square,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  ACCESS_NEEDS,
  AccessNeedId,
  computeRouteStatus,
  CorridorNode,
  INITIAL_NODES,
  NodeStatus,
  RouteDefinition,
  ROUTES,
  STATUS_META,
} from "@/data/corridor";

function WalkingPersonIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="13" cy="4.5" r="2" />
      <path d="M10 21l2-7-2-2.5 2-3.5 3.5 2 2 1" />
      <path d="M8 12l2.5-3.5" />
      <path d="M14 14l2.5 7" />
    </svg>
  );
}

function CardStatusBadge({ status }: { status: NodeStatus }) {
  if (status === "bisa-dilalui") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6BAE8B] bg-[#EAF6EF] px-3 py-1 text-xs font-bold text-[#17593F]">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Bisa dilalui
      </span>
    );
  }
  if (status === "ada-hambatan") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B8924A] bg-[#FBF2DF] px-3 py-1 text-xs font-bold text-[#785313]">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        Ada hambatan
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D97777] bg-[#FDECEC] px-3 py-1 text-xs font-bold text-[#991B1B]">
      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
      Tutup sementara
    </span>
  );
}

function getDynamicShortNote(
  route: RouteDefinition,
  nodes: CorridorNode[]
): string {
  const routeNodes = route.nodeOrder
    .map((id) => nodes.find((n) => n.id === id))
    .filter((n): n is CorridorNode => Boolean(n));

  const closedNode = routeNodes.find((n) => n.status === "tidak-dapat-dilalui");
  if (closedNode) {
    return `${closedNode.shortName}: ${closedNode.conditionNote}`;
  }

  // Check if any node changed from its initial default status/note
  const changedBarrier = routeNodes.find((n) => {
    const initial = INITIAL_NODES.find((init) => init.id === n.id);
    return (
      n.status === "ada-hambatan" &&
      initial &&
      (initial.status !== n.status || initial.conditionNote !== n.conditionNote)
    );
  });
  if (changedBarrier) {
    return `${changedBarrier.shortName}: ${changedBarrier.conditionNote}`;
  }

  return route.shortNote;
}

function buildRouteSpeechText(
  route: RouteDefinition,
  status: NodeStatus,
  orderedNodes: CorridorNode[],
  shortNote: string,
  selectedNeeds: AccessNeedId[]
): string {
  const segmentCount = Math.max(1, orderedNodes.length - 1);
  const statusLabel = STATUS_META[status].label;
  const matchedLabels = selectedNeeds
    .filter((need) => route.features.includes(need))
    .map((need) => ACCESS_NEEDS.find((a) => a.id === need)?.label)
    .filter(Boolean);

  const needsSentence =
    selectedNeeds.length > 0
      ? matchedLabels.length > 0
        ? `Rute ini memenuhi kebutuhan ${matchedLabels.join(" dan ")}.`
        : "Perhatian, rute ini belum memenuhi seluruh filter kebutuhan akses yang dipilih."
      : "";

  const stepsSentence = orderedNodes
    .map(
      (n, idx) =>
        `Titik ${idx + 1}, ${n.name}, status ${STATUS_META[n.status].label}. ${n.conditionNote}`
    )
    .join(" ");

  return [
    `${route.name}, ${route.viaLabel}.`,
    `Status jalur saat ini: ${statusLabel}.`,
    `Perkiraan waktu tempuh ${route.durationMinutes} menit dengan jarak ${route.distanceMeters} meter melalui ${segmentCount} ruas perjalanan.`,
    shortNote,
    needsSentence,
    `Urutan perjalanan: ${stepsSentence}`,
  ]
    .filter(Boolean)
    .join(" ");
}

interface RouteOptionsSectionProps {
  nodes: CorridorNode[];
  selectedNeeds: AccessNeedId[];
  selectedRouteId: "rute-a" | "rute-b";
  onSelectRoute: (id: "rute-a" | "rute-b") => void;
  detailRouteId: "rute-a" | "rute-b" | null;
  onToggleDetailRoute: (id: "rute-a" | "rute-b" | null) => void;
  isReversed: boolean;
  compareBanner: string | null;
  onOpenStatusLegend: () => void;
}

export function RouteOptionsSection({
  nodes,
  selectedNeeds,
  selectedRouteId,
  onSelectRoute,
  detailRouteId,
  onToggleDetailRoute,
  isReversed,
  compareBanner,
  onOpenStatusLegend,
}: RouteOptionsSectionProps) {
  const [speakingRouteId, setSpeakingRouteId] = useState<
    "rute-a" | "rute-b" | null
  >(null);
  const [speechError, setSpeechError] = useState<string | null>(null);

  // Stop speech cleanly when component unmounts
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleSpeech = (
    e: React.MouseEvent,
    route: RouteDefinition,
    status: NodeStatus,
    orderedNodes: CorridorNode[],
    shortNote: string
  ) => {
    e.stopPropagation();
    setSpeechError(null);

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeechError(
        "Peramban Anda belum mendukung fitur pembaca suara otomatis."
      );
      return;
    }

    const synth = window.speechSynthesis;

    if (speakingRouteId === route.id) {
      synth.cancel();
      setSpeakingRouteId(null);
      return;
    }

    synth.cancel();

    const text = buildRouteSpeechText(
      route,
      status,
      orderedNodes,
      shortNote,
      selectedNeeds
    );
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "id-ID";
    utterance.rate = 0.98;

    const voices = synth.getVoices();
    const idVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith("id")
    );
    if (idVoice) {
      utterance.voice = idVoice;
    }

    utterance.onend = () => {
      setSpeakingRouteId((prev) => (prev === route.id ? null : prev));
    };
    utterance.onerror = () => {
      setSpeakingRouteId((prev) => (prev === route.id ? null : prev));
    };

    setSpeakingRouteId(route.id);
    synth.speak(utterance);
  };

  const detailRoute = detailRouteId
    ? ROUTES.find((r) => r.id === detailRouteId) ?? null
    : null;

  return (
    <section id="pilihan-rute" aria-label="Pilihan rute">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold text-[#18201A]">Pilihan rute</h2>
        <button
          type="button"
          onClick={onOpenStatusLegend}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4E5A52] hover:text-[#134E3A]"
        >
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Arti status
        </button>
      </div>

      {compareBanner && (
        <div
          role="status"
          className="mt-3 rounded-xl border border-[#B8DEC7] bg-[#E7F4EC] px-4 py-2.5 text-xs font-semibold text-[#134E3A]"
        >
          {compareBanner}
        </div>
      )}

      {speechError && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-[#FCD34D] bg-[#FEF3C7] px-4 py-2.5 text-xs font-semibold text-[#92400E]"
        >
          {speechError}
        </div>
      )}

      {/* Symmetrical 2-Column Route Cards */}
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {ROUTES.map((route) => {
          const status = computeRouteStatus(route, nodes);
          const isSelected = selectedRouteId === route.id;
          const isDetailOpen = detailRouteId === route.id;
          const isSpeaking = speakingRouteId === route.id;

          const orderedNodeIds = isReversed
            ? [...route.nodeOrder].reverse()
            : route.nodeOrder;
          const orderedNodes = orderedNodeIds
            .map((id) => nodes.find((n) => n.id === id))
            .filter((n): n is CorridorNode => Boolean(n));

          const segmentCount = Math.max(1, orderedNodes.length - 1);
          const shortNote = getDynamicShortNote(route, nodes);
          const accentTextColor =
            route.code === "A" ? "text-[#1D5E44]" : "text-[#6A56B8]";
          const badgeBgColor =
            route.code === "A" ? "#216B4E" : "#6A56B8";

          return (
            <article
              key={route.id}
              onClick={() => onSelectRoute(route.id)}
              className={`flex cursor-pointer flex-col justify-between rounded-2xl border bg-white p-5 transition ${
                isSelected
                  ? "border-[#216B4E] ring-2 ring-[#216B4E]/15 shadow-xs"
                  : "border-[#CFD6C9] hover:border-[#9EB0A4]"
              }`}
            >
              <div>
                {/* Top Row: Code Badge + Route Name + Status Pill */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-xs font-extrabold text-white"
                      style={{ backgroundColor: badgeBgColor }}
                    >
                      {route.code}
                    </span>
                    <span
                      className={`text-xs font-extrabold uppercase tracking-[0.14em] ${accentTextColor}`}
                    >
                      {route.name}
                    </span>
                  </div>
                  <CardStatusBadge status={status} />
                </div>

                {/* Via Title */}
                <h3 className="mt-3.5 text-xl font-extrabold tracking-tight text-[#142018]">
                  {route.viaLabel}
                </h3>

                {/* Duration & Distance */}
                <div className="mt-2 flex flex-wrap items-center gap-4 text-sm font-medium text-[#4A554E]">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[#5E6861]" aria-hidden="true" />
                    {route.durationMinutes} menit
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <WalkingPersonIcon className="h-4 w-4 text-[#5E6861]" />
                    {route.distanceMeters} m
                  </span>
                </div>

                {/* Short Condition Note */}
                <p className="mt-3 text-sm leading-relaxed text-[#3B463F]">
                  {shortNote}
                </p>

                {/* Voice Explanation Button */}
                <div className="mt-3.5">
                  <button
                    type="button"
                    onClick={(e) =>
                      handleToggleSpeech(
                        e,
                        route,
                        status,
                        orderedNodes,
                        shortNote
                      )
                    }
                    aria-pressed={isSpeaking}
                    aria-label={
                      isSpeaking
                        ? `Hentikan suara penjelasan ${route.name}`
                        : `Putar suara penjelasan ${route.name}`
                    }
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      isSpeaking
                        ? "border-[#134E3A] bg-[#134E3A] text-white"
                        : "border-[#D6DDD2] bg-[#F6F8F4] text-[#134E3A] hover:border-[#134E3A] hover:bg-[#EAF6EF]"
                    }`}
                  >
                    {isSpeaking ? (
                      <>
                        <Square
                          className="h-3.5 w-3.5 fill-current"
                          aria-hidden="true"
                        />
                        <span>Hentikan suara</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Suara penjelasan</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Bottom Divider Footer */}
              <div className="mt-4 flex items-center justify-between border-t border-[#EAECE5] pt-3.5">
                <span className="text-sm text-[#5E6861]">
                  {segmentCount} ruas perjalanan
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectRoute(route.id);
                    onToggleDetailRoute(isDetailOpen ? null : route.id);
                  }}
                  aria-expanded={isDetailOpen}
                  className="inline-flex items-center gap-1 text-sm font-bold text-[#134E3A] hover:underline"
                >
                  <span>{isDetailOpen ? "Tutup rincian" : "Lihat rincian"}</span>
                  {isDetailOpen ? (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Expandable Route Details Panel (keeps cards symmetrical above) */}
      {detailRoute && (() => {
        const detailStatus = computeRouteStatus(detailRoute, nodes);
        const orderedIds = isReversed
          ? [...detailRoute.nodeOrder].reverse()
          : detailRoute.nodeOrder;
        const orderedNodes = orderedIds
          .map((id) => nodes.find((n) => n.id === id))
          .filter((n): n is CorridorNode => Boolean(n));
        const matchedNeeds = selectedNeeds.filter((need) =>
          detailRoute.features.includes(need)
        ).length;
        const isSpeakingDetail = speakingRouteId === detailRoute.id;
        const shortNote = getDynamicShortNote(detailRoute, nodes);

        return (
          <div className="mt-4 rounded-2xl border border-[#C8D8CE] bg-white p-5 shadow-2xs">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EEF0EA] pb-3.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-md text-xs font-extrabold text-white"
                    style={{
                      backgroundColor:
                        detailRoute.code === "A" ? "#216B4E" : "#6A56B8",
                    }}
                  >
                    {detailRoute.code}
                  </span>
                  <h3 className="text-base font-extrabold text-[#142018]">
                    Rincian {detailRoute.name} · {detailRoute.viaLabel}
                  </h3>
                  <CardStatusBadge status={detailStatus} />
                </div>
                <p className="mt-1 text-xs text-[#57615A]">
                  {detailRoute.summary} Kemiringan jalur:{" "}
                  <strong>{detailRoute.slopeInfo}</strong>.
                  {selectedNeeds.length > 0 && (
                    <>
                      {" "}
                      Memenuhi <strong>{matchedNeeds}</strong> dari{" "}
                      <strong>{selectedNeeds.length}</strong> kebutuhan akses
                      dipilih.
                    </>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) =>
                    handleToggleSpeech(
                      e,
                      detailRoute,
                      detailStatus,
                      orderedNodes,
                      shortNote
                    )
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    isSpeakingDetail
                      ? "border-[#134E3A] bg-[#134E3A] text-white"
                      : "border-[#D6DDD2] bg-[#F6F8F4] text-[#134E3A] hover:border-[#134E3A]"
                  }`}
                >
                  {isSpeakingDetail ? (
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
                      Bacakan rincian ruas
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleDetailRoute(null)}
                  className="rounded-xl border border-[#E2E5DC] px-3 py-1.5 text-xs font-semibold text-[#4A554E] hover:bg-[#F5F6F2]"
                >
                  Tutup
                </button>
              </div>
            </div>

            <ol className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {orderedNodes.map((node, idx) => (
                <li
                  key={node.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#EAECE5] bg-[#F9FAF7] p-3 text-xs"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#134E3A] text-[11px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-[#1C241E]">{node.name}</p>
                      <p className="mt-0.5 leading-relaxed text-[#57615A]">
                        {node.conditionNote}
                      </p>
                    </div>
                  </div>
                  <span
                    className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: STATUS_META[node.status].dotColor,
                    }}
                    title={STATUS_META[node.status].label}
                  />
                </li>
              ))}
            </ol>
          </div>
        );
      })()}
    </section>
  );
}
