"use client";

import React, { useState } from "react";
import {
  Accessibility,
  AlertTriangle,
  ArrowUpDown,
  BookOpen,
  CheckCircle2,
  CloudRain,
  Contrast,
  Eye,
  Footprints,
  HeartHandshake,
  Info,
  Layers,
  LifeBuoy,
  List,
  Map as MapIcon,
  MapPin,
  MessageSquareHeart,
  Moon,
  Navigation,
  PlayCircle,
  RefreshCw,
  Route,
  SlidersHorizontal,
  Sun,
  Type,
  Umbrella,
  Users,
  XCircle,
} from "lucide-react";
import { useAksesRuang } from "@/context/AksesRuangContext";
import { RouteOptionsSection } from "@/components/RouteOptionsSection";
import {
  ACCESS_NEEDS,
  AccessNeedId,
  computeRouteStatus,
  INCLUSIVE_FACILITIES,
  INCLUSIVE_PROFILES,
  LOCATIONS,
  LocationId,
  NodeStatus,
  ROUTES,
  STATUS_META,
} from "@/data/corridor";
import dynamic from "next/dynamic";

const CorridorMap = dynamic(() => import("@/components/CorridorMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[320px] w-full items-center justify-center text-xs font-semibold text-[#5E6861] sm:h-[380px]">
      Memuat peta OpenStreetMap…
    </div>
  ),
});

function StatusBadge({
  status,
  colorBlindSafe = false,
}: {
  status: NodeStatus;
  colorBlindSafe?: boolean;
}) {
  const meta = STATUS_META[status];
  const bg = colorBlindSafe ? meta.cbBgClass : meta.bgClass;
  const txt = colorBlindSafe ? meta.cbTextClass : meta.textClass;
  const brd = colorBlindSafe ? meta.cbBorderClass : meta.borderClass;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${bg} ${txt} ${brd}`}
    >
      {status === "bisa-dilalui" && (
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {status === "ada-hambatan" && (
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {status === "tidak-dapat-dilalui" && (
        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {colorBlindSafe ? `${meta.symbol} ${meta.label}` : meta.label}
    </span>
  );
}

function NeedIcon({ id }: { id: AccessNeedId }) {
  if (id === "bebas-tangga") {
    return (
      <Accessibility className="h-4 w-4 text-[#134E3A]" aria-hidden="true" />
    );
  }
  if (id === "jalur-pemandu") {
    return <Footprints className="h-4 w-4 text-[#134E3A]" aria-hidden="true" />;
  }
  if (id === "penanda-visual") {
    return <Eye className="h-4 w-4 text-[#134E3A]" aria-hidden="true" />;
  }
  if (id === "jalur-teduh") {
    return <Umbrella className="h-4 w-4 text-[#134E3A]" aria-hidden="true" />;
  }
  return <LifeBuoy className="h-4 w-4 text-[#134E3A]" aria-hidden="true" />;
}

export function PerencanaView() {
  const {
    origin,
    destination,
    setOrigin,
    setDestination,
    swapLocations,
    activeProfile,
    selectInclusiveProfile,
    selectedNeeds,
    toggleNeed,
    nodes,
    selectedNodeId,
    setSelectedNodeId,
    selectedRouteId,
    setSelectedRouteId,
    realtimeEnv,
    isRefreshingEnv,
    refreshRealtimeEnv,
    a11y,
    setA11y,
    announce,
    openCommCard,
    setIsDemoGuideOpen,
    setIsStatusLegendOpen,
    setIsA11yModalOpen,
    setActiveTab,
  } = useAksesRuang();

  const [mapMode, setMapMode] = useState<"peta" | "daftar">("peta");
  const [detailRouteId, setDetailRouteId] = useState<
    "rute-a" | "rute-b" | null
  >("rute-a");
  const [compareBanner, setCompareBanner] = useState<string | null>(null);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;
  const currentProfile =
    INCLUSIVE_PROFILES.find((p) => p.id === activeProfile) ??
    INCLUSIVE_PROFILES[0];

  const isReversed = origin === "taman-literasi";

  const handleCompareRoutes = () => {
    const routeAStatus = computeRouteStatus(ROUTES[0], nodes);
    const routeBStatus = computeRouteStatus(ROUTES[1], nodes);

    const scoreRoute = (route: (typeof ROUTES)[number], status: NodeStatus) => {
      const matched = selectedNeeds.filter((n) =>
        route.features.includes(n)
      ).length;
      const statusWeight =
        status === "bisa-dilalui" ? 12 : status === "ada-hambatan" ? 5 : 0;
      const weatherBonus =
        realtimeEnv?.preferShadedRoute && route.features.includes("jalur-teduh")
          ? 6
          : 0;
      return statusWeight + matched * 4 + weatherBonus;
    };

    const best =
      scoreRoute(ROUTES[0], routeAStatus) >= scoreRoute(ROUTES[1], routeBStatus)
        ? ROUTES[0]
        : ROUTES[1];

    const bestStatusLabel = STATUS_META[computeRouteStatus(best, nodes)].label;
    const weatherSuffix = realtimeEnv?.isRaining
      ? ` (diprioritaskan jalur beratap karena cuaca ${realtimeEnv.weatherLabel.toLowerCase()} di Blok M)`
      : realtimeEnv?.isHot
      ? ` (diprioritaskan jalur teduh karena suhu ${realtimeEnv.temperatureC}°C)`
      : "";
    const msg = `Rekomendasi paling inklusif untuk profil ${currentProfile.shortLabel}: ${best.name} (${best.viaLabel}) — ${bestStatusLabel}${weatherSuffix}.`;

    setSelectedRouteId(best.id);
    setDetailRouteId(best.id);
    setCompareBanner(msg);
    announce(msg);

    const el = document.getElementById("pilihan-rute");
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div className="space-y-6">
      {/* Page Title Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#526559]">
            <span
              className="inline-block h-[2px] w-5 bg-[#134E3A]"
              aria-hidden="true"
            />
            KORIDOR BLOK M · MOBILITAS INKLUSIF
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#18201A] sm:text-3xl">
            Perencana perjalanan
          </h1>
          <p className="mt-1 text-sm text-[#57615A]">
            Dirancang agar ramah bagi pengguna kursi roda, Teman Netra, Teman
            Tuli, lansia, dan seluruh pejalan kaki.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsDemoGuideOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 self-start rounded-xl border border-[#D8DDD2] bg-white px-4 py-2 text-sm font-semibold text-[#1C241E] shadow-2xs transition hover:border-[#134E3A] hover:text-[#134E3A] sm:self-auto"
        >
          <PlayCircle className="h-4 w-4 text-[#134E3A]" aria-hidden="true" />
          Panduan demo
        </button>
      </div>

      {/* Front-and-Center Quick Inclusivity Comfort Bar */}
      <section
        aria-label="Kenyamanan baca cepat"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE4D8] bg-white px-4 py-3 shadow-2xs"
      >
        <div className="flex items-center gap-2 text-xs font-bold text-[#1C241E]">
          <Accessibility
            className="h-4 w-4 shrink-0 text-[#134E3A]"
            aria-hidden="true"
          />
          <span>Akses cepat tampilan:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={a11y.textScale !== "normal"}
            onClick={() =>
              setA11y((prev) => ({
                ...prev,
                textScale: prev.textScale === "normal" ? "besar" : "normal",
              }))
            }
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              a11y.textScale !== "normal"
                ? "border-[#134E3A] bg-[#134E3A] text-white"
                : "border-[#D8DDD2] bg-[#F8F9F6] text-[#2C3630] hover:border-[#134E3A]"
            }`}
          >
            <Type className="h-3.5 w-3.5" aria-hidden="true" />
            Huruf Besar
          </button>

          <button
            type="button"
            aria-pressed={a11y.simpleMode}
            onClick={() =>
              setA11y((prev) => ({ ...prev, simpleMode: !prev.simpleMode }))
            }
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              a11y.simpleMode
                ? "border-[#134E3A] bg-[#134E3A] text-white"
                : "border-[#D8DDD2] bg-[#F8F9F6] text-[#2C3630] hover:border-[#134E3A]"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Bahasa Sederhana
          </button>

          <button
            type="button"
            aria-pressed={a11y.highContrast}
            onClick={() =>
              setA11y((prev) => ({
                ...prev,
                highContrast: !prev.highContrast,
              }))
            }
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              a11y.highContrast
                ? "border-[#134E3A] bg-[#134E3A] text-white"
                : "border-[#D8DDD2] bg-[#F8F9F6] text-[#2C3630] hover:border-[#134E3A]"
            }`}
          >
            <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
            Kontras Tinggi
          </button>

          <button
            type="button"
            onClick={() => setIsA11yModalOpen(true)}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#134E3A] hover:bg-[#EDF5F0]"
          >
            Lainnya (Disleksia / Buta Warna) →
          </button>
        </div>
      </section>

      {/* Real-Time Environmental & Transit Density Feed (Open-Meteo + WIB) */}
      {realtimeEnv && (
        <section
          aria-label="Pemantauan cuaca dan kepadatan real-time koridor Blok M"
          className={`rounded-2xl border p-4 shadow-2xs ${
            realtimeEnv.isRaining
              ? "border-[#93C5FD] bg-[#EFF6FF]"
              : realtimeEnv.isHot
              ? "border-[#FCD34D] bg-[#FFFBEB]"
              : "border-[#DCE4D8] bg-white"
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  realtimeEnv.isRaining
                    ? "bg-[#DBEAFE] text-[#1D4ED8]"
                    : !realtimeEnv.isDay
                    ? "bg-[#EEF2FF] text-[#3730A3]"
                    : "bg-[#EDF5F0] text-[#134E3A]"
                }`}
              >
                {realtimeEnv.isRaining ? (
                  <CloudRain className="h-5 w-5" aria-hidden="true" />
                ) : !realtimeEnv.isDay ? (
                  <Moon className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Sun className="h-5 w-5" aria-hidden="true" />
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#134E3A] px-2.5 py-0.5 text-[11px] font-bold text-white">
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#86EFAC]"
                      aria-hidden="true"
                    />
                    LIVE · {realtimeEnv.updatedAtWib}
                  </span>
                  <span className="text-xs font-bold text-[#1C241E]">
                    {realtimeEnv.weatherLabel} · {realtimeEnv.temperatureC}°C
                  </span>
                  <span className="rounded-full border border-[#D8DDD2] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#3B443E]">
                    Arus koridor: {realtimeEnv.crowdLabel}
                  </span>
                </div>

                <p className="mt-1.5 text-sm font-bold text-[#142018]">
                  {realtimeEnv.advisoryTitle}
                </p>
                {!a11y.simpleMode && (
                  <p className="mt-0.5 text-xs leading-relaxed text-[#425046]">
                    {realtimeEnv.advisoryDetail}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void refreshRealtimeEnv()}
              disabled={isRefreshingEnv}
              aria-label="Segarkan data cuaca dan kepadatan real-time"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#D4DDD6] bg-white px-3 py-1.5 text-xs font-bold text-[#134E3A] transition hover:border-[#134E3A] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  isRefreshingEnv ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              />
              <span>{isRefreshingEnv ? "Memuat…" : "Segarkan"}</span>
            </button>
          </div>
        </section>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Sidebar: Pengaturan rute inklusif */}
        <aside
          aria-label="Pengaturan rute"
          className="space-y-4 lg:col-span-4"
        >
          <section className="rounded-2xl border border-[#E2E5DC] bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDF5F0] text-[#134E3A]">
                <SlidersHorizontal className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <h2 className="text-base font-bold text-[#1C241E]">
                Atur perjalanan
              </h2>
            </div>

            {/* Inclusive Mobility Profile Presets */}
            <div className="mt-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C241E]">
                <Users className="h-3.5 w-3.5 text-[#134E3A]" aria-hidden="true" />
                <span>Profil perjalanan inklusif</span>
              </div>
              <div
                role="group"
                aria-label="Pilih profil perjalanan inklusif"
                className="mt-2 flex flex-wrap gap-1.5"
              >
                {INCLUSIVE_PROFILES.map((prof) => {
                  const isActive = activeProfile === prof.id;
                  return (
                    <button
                      key={prof.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => selectInclusiveProfile(prof.id)}
                      className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        isActive
                          ? "border-[#134E3A] bg-[#134E3A] text-white shadow-2xs"
                          : "border-[#DCE2D7] bg-[#F7F8F5] text-[#333D36] hover:border-[#134E3A]"
                      }`}
                    >
                      {prof.shortLabel}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 rounded-xl bg-[#F4F8F5] px-3 py-2 text-xs leading-relaxed text-[#2C4738]">
                {currentProfile.guidance}
              </p>
            </div>

            {/* Origin & Destination with 44px swap button */}
            <div className="relative mt-4 space-y-2.5">
              <div className="rounded-xl border border-[#E2E5DC] bg-[#FBFBF9] px-3.5 py-2.5 focus-within:border-[#134E3A]">
                <label
                  htmlFor="titik-awal"
                  className="flex items-center gap-2 text-xs font-medium text-[#5E6861]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border-2 border-[#134E3A]"
                    aria-hidden="true"
                  />
                  Titik awal
                </label>
                <select
                  id="titik-awal"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value as LocationId)}
                  className="mt-0.5 min-h-[34px] w-full bg-transparent text-sm font-bold text-[#1C241E] focus:outline-none"
                >
                  {LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={swapLocations}
                aria-label="Tukar asal dan tujuan"
                title="Tukar asal dan tujuan"
                className="absolute right-3.5 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#D8DDD2] bg-white text-[#4A554E] shadow-xs transition hover:border-[#134E3A] hover:text-[#134E3A]"
              >
                <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="rounded-xl border border-[#E2E5DC] bg-[#FBFBF9] px-3.5 py-2.5 focus-within:border-[#134E3A]">
                <label
                  htmlFor="tujuan"
                  className="flex items-center gap-2 text-xs font-medium text-[#5E6861]"
                >
                  <MapPin
                    className="h-3.5 w-3.5 text-[#B91C1C]"
                    aria-hidden="true"
                  />
                  Tujuan
                </label>
                <select
                  id="tujuan"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value as LocationId)}
                  className="mt-0.5 min-h-[34px] w-full bg-transparent text-sm font-bold text-[#1C241E] focus:outline-none"
                >
                  {LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <hr className="my-5 border-[#EEF0EA]" />

            {/* Kebutuhan akses */}
            <div>
              <h3 className="text-sm font-bold text-[#1C241E]">
                Kebutuhan aksesibilitas
              </h3>
              <p className="mt-0.5 text-xs text-[#5E6861]">
                Otomatis terisi dari profil atau sesuaikan sendiri.
              </p>

              <div className="mt-3 space-y-2">
                {ACCESS_NEEDS.map((need) => {
                  const checked = selectedNeeds.includes(need.id);
                  return (
                    <label
                      key={need.id}
                      className={`flex min-h-[46px] cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                        checked
                          ? "border-[#7AA990] bg-[#F1F8F4]"
                          : "border-[#E2E5DC] bg-white hover:border-[#C7CEC2]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-sm font-semibold text-[#1C241E]">
                        <NeedIcon id={need.id} />
                        <span>{need.label}</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleNeed(need.id)}
                        className="h-5 w-5 shrink-0 rounded accent-[#134E3A]"
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCompareRoutes}
              className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#134E3A] px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-[#0E3D2D]"
            >
              <Route className="h-4 w-4" aria-hidden="true" />
              Bandingkan rute paling inklusif
            </button>
          </section>

          {/* Kartu komunikasi dua arah */}
          <button
            type="button"
            onClick={() => openCommCard(currentProfile.recommendedCommCardId)}
            className="flex w-full items-center gap-3 rounded-2xl border border-[#E2E5DC] bg-white p-4 text-left shadow-2xs transition hover:border-[#134E3A] hover:bg-[#F8FBF9]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EDF5F0] text-[#134E3A]">
              <MessageSquareHeart className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#1C241E]">
                Kartu komunikasi inklusif
              </p>
              <p className="text-xs text-[#5E6861]">
                Suara ke petugas & balasan tulis ramah Teman Tuli.
              </p>
            </div>
          </button>

          {/* Pos Bantuan & Fasilitas Inklusif Koridor */}
          <section
            aria-label="Fasilitas inklusif koridor"
            className="rounded-2xl border border-[#E2E5DC] bg-white p-4 shadow-2xs"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[#1C241E]">
              <HeartHandshake
                className="h-4.5 w-4.5 text-[#134E3A]"
                aria-hidden="true"
              />
              <h2>Fasilitas ramah disabilitas</h2>
            </div>
            <ul className="mt-3 space-y-2.5">
              {INCLUSIVE_FACILITIES.map((fac) => (
                <li
                  key={fac.title}
                  className="rounded-xl border border-[#EEF0EA] bg-[#F9FAF7] p-2.5 text-xs"
                >
                  <p className="font-bold text-[#1C241E]">{fac.title}</p>
                  <p className="text-[11px] font-semibold text-[#134E3A]">
                    {fac.location}
                  </p>
                  {!a11y.simpleMode && (
                    <p className="mt-0.5 text-[11px] text-[#57615A]">
                      {fac.detail}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </aside>

        {/* Right Column: Peta koridor + Pilihan rute */}
        <div className="space-y-6 lg:col-span-8">
          {/* Peta Koridor Card */}
          <section className="rounded-2xl border border-[#E2E5DC] bg-white p-4 shadow-2xs sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDF5F0] text-[#134E3A]">
                  <MapIcon className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#1C241E]">
                    Peta koridor
                  </h2>
                  <p className="text-xs text-[#5E6861]">
                    Blok M, Jakarta Selatan (gunakan Daftar untuk pembaca layar)
                  </p>
                </div>
              </div>

              {/* Peta | Daftar toggle */}
              <div
                role="group"
                aria-label="Mode tampilan koridor"
                className="inline-flex rounded-xl border border-[#E2E5DC] bg-[#F5F6F2] p-1"
              >
                <button
                  type="button"
                  aria-pressed={mapMode === "peta"}
                  onClick={() => setMapMode("peta")}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                    mapMode === "peta"
                      ? "bg-white text-[#1C241E] shadow-2xs"
                      : "text-[#5E6861] hover:text-[#1C241E]"
                  }`}
                >
                  <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  Peta
                </button>
                <button
                  type="button"
                  aria-pressed={mapMode === "daftar"}
                  onClick={() => setMapMode("daftar")}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                    mapMode === "daftar"
                      ? "bg-white text-[#1C241E] shadow-2xs"
                      : "text-[#5E6861] hover:text-[#1C241E]"
                  }`}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                  Daftar (Ramah Pembaca Layar)
                </button>
              </div>
            </div>

            {/* Map or List View */}
            {mapMode === "peta" ? (
              <div className="mt-4">
                <div
                  className="relative isolate z-0 overflow-hidden rounded-xl border border-[#E2E5DC] bg-[#EAECE2]"
                  style={{ contain: "paint" }}
                >
                  {/* North Arrow */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-3 z-[800] flex flex-col items-center rounded-lg border border-[#DCE0D5] bg-white/95 px-2 py-1 text-[#3D4B41] shadow-xs"
                  >
                    <span className="text-[11px] font-extrabold leading-none">
                      U
                    </span>
                    <Navigation className="mt-0.5 h-3.5 w-3.5 fill-current" />
                  </div>

                  {/* OpenStreetMap Corridor Map (Leaflet) */}
                  <CorridorMap
                    nodes={nodes}
                    origin={origin}
                    destination={destination}
                    selectedNodeId={selectedNodeId}
                    selectedRouteId={selectedRouteId}
                    colorBlindSafe={a11y.colorBlindSafe}
                    onSelectNode={setSelectedNodeId}
                  />

                  {/* Legend Bottom Left */}
                  <div className="pointer-events-none absolute bottom-3 left-3 z-[800] flex items-center gap-3 rounded-xl border border-[#DCE0D5] bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#1C241E] shadow-xs">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="inline-block h-[3px] w-4 rounded-full"
                        style={{
                          backgroundColor: a11y.colorBlindSafe
                            ? "#0072B2"
                            : "#134E3A",
                        }}
                      />
                      Rute A
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span
                        className="inline-block h-[3px] w-4 border-b-2 border-dashed"
                        style={{
                          borderColor: a11y.colorBlindSafe
                            ? "#D55E00"
                            : "#5B46C6",
                        }}
                      />
                      Rute B
                    </span>
                  </div>
                </div>

                {/* Selected Node Condition Detail Card */}
                {selectedNode && (
                  <div className="mt-3 rounded-xl border border-[#C8D8CE] bg-[#F5FAF7] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#1C241E]">
                          {selectedNode.name}
                        </p>
                        {!a11y.simpleMode && (
                          <p className="mt-0.5 text-xs text-[#57615A]">
                            {selectedNode.description}
                          </p>
                        )}
                      </div>
                      <StatusBadge
                        status={selectedNode.status}
                        colorBlindSafe={a11y.colorBlindSafe}
                      />
                    </div>
                    <p className="mt-2.5 rounded-lg border border-[#E2E5DC] bg-white px-3 py-2 text-xs text-[#2E3831]">
                      <strong>Kondisi terkini:</strong>{" "}
                      {selectedNode.conditionNote}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {selectedNode.features.map((f) => (
                          <span
                            key={f}
                            className="rounded-md border border-[#DCE6DF] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#134E3A]"
                          >
                            {ACCESS_NEEDS.find((a) => a.id === f)?.label}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("laporan")}
                        className="min-h-[36px] text-xs font-bold text-[#134E3A] underline-offset-2 hover:underline"
                      >
                        Laporkan kondisi titik ini →
                      </button>
                    </div>
                  </div>
                )}

                {/* Map Caption Footer */}
                <div className="mt-2.5 flex items-center justify-between text-xs text-[#6B746D]">
                  <span className="flex items-center gap-1.5">
                    <Info className="h-3.5 w-3.5" aria-hidden="true" />
                    Data peta © OpenStreetMap · bukan panduan navigasi resmi.
                  </span>
                  <span className="flex items-center gap-1.5 font-medium">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />1 koridor
                  </span>
                </div>
              </div>
            ) : (
              /* Daftar (Screen-Reader Friendly List) View */
              <div className="mt-4 space-y-3">
                {nodes.map((node) => (
                  <div
                    key={node.id}
                    className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#E2E5DC] bg-[#FBFBF9] p-3.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#1C241E]">
                          {node.name}
                        </span>
                        <span className="text-[11px] font-semibold text-[#5E6861]">
                          (
                          {node.routeIds
                            .map((r) => r.toUpperCase().replace("-", " "))
                            .join(" & ")}
                          )
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#57615A]">
                        {node.conditionNote}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {node.features.map((f) => (
                          <span
                            key={f}
                            className="rounded-md border border-[#E2E5DC] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#134E3A]"
                          >
                            {ACCESS_NEEDS.find((a) => a.id === f)?.label}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="shrink-0">
                      <StatusBadge
                        status={node.status}
                        colorBlindSafe={a11y.colorBlindSafe}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Pilihan Rute Section */}
          <RouteOptionsSection
            nodes={nodes}
            selectedNeeds={selectedNeeds}
            selectedRouteId={selectedRouteId}
            onSelectRoute={setSelectedRouteId}
            detailRouteId={detailRouteId}
            onToggleDetailRoute={setDetailRouteId}
            isReversed={isReversed}
            compareBanner={compareBanner}
            simpleMode={a11y.simpleMode}
            colorBlindSafe={a11y.colorBlindSafe}
            openRampRiskNote={realtimeEnv?.openRampRiskNote ?? null}
            onOpenStatusLegend={() => setIsStatusLegendOpen(true)}
          />
        </div>
      </div>
    </div>
  );
}
