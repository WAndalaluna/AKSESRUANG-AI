"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { RealtimeContextResponse } from "@/app/api/realtime-context/route";
import {
  AccessibilityReport,
  AccessNeedId,
  COMMUNICATION_CARDS,
  CorridorNode,
  INCLUSIVE_PROFILES,
  InclusiveProfileId,
  INITIAL_NODES,
  INITIAL_REPORTS,
  LOCATIONS,
  LocationId,
  NodeStatus,
} from "@/data/corridor";

export type ActiveTab = "perencana" | "laporan" | "moderator";
export type TextScale = "normal" | "besar" | "ekstra";

export interface AccessibilitySettings {
  textScale: TextScale;
  highContrast: boolean;
  reduceMotion: boolean;
  dyslexiaFriendly: boolean;
  colorBlindSafe: boolean;
  simpleMode: boolean;
}

const STORAGE_KEY = "aksesruang_blok_m_state_v2";

export const DEFAULT_A11Y: AccessibilitySettings = {
  textScale: "normal",
  highContrast: false,
  reduceMotion: false,
  dyslexiaFriendly: false,
  colorBlindSafe: false,
  simpleMode: false,
};

interface PersistedPayload {
  nodes?: CorridorNode[];
  reports?: AccessibilityReport[];
  a11y?: Partial<AccessibilitySettings>;
  activeProfile?: InclusiveProfileId;
  selectedNeeds?: AccessNeedId[];
}

interface AksesRuangContextValue {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;

  origin: LocationId;
  destination: LocationId;
  setOrigin: (id: LocationId) => void;
  setDestination: (id: LocationId) => void;
  swapLocations: () => void;

  activeProfile: InclusiveProfileId;
  selectInclusiveProfile: (id: InclusiveProfileId) => void;

  selectedNeeds: AccessNeedId[];
  toggleNeed: (id: AccessNeedId) => void;

  nodes: CorridorNode[];
  selectedNodeId: string | null;
  setSelectedNodeId: (id: string | null) => void;
  selectedRouteId: "rute-a" | "rute-b";
  setSelectedRouteId: (id: "rute-a" | "rute-b") => void;

  reports: AccessibilityReport[];
  submitReport: (input: {
    nodeId: string;
    category: AccessibilityReport["category"];
    categoryLabel: string;
    severity: NodeStatus;
    description: string;
    reporterName: string;
    photoDataUrl?: string;
    aiAnalysis?: AccessibilityReport["aiAnalysis"];
  }) => void;
  moderateReport: (
    reportId: string,
    decision: "disetujui" | "ditolak" | "selesai",
    moderatorNote?: string
  ) => void;
  updateNodeStatusDirect: (
    nodeId: string,
    status: NodeStatus,
    note: string
  ) => void;
  resetSimulationData: () => void;

  realtimeEnv: RealtimeContextResponse | null;
  isRefreshingEnv: boolean;
  refreshRealtimeEnv: () => Promise<void>;

  a11y: AccessibilitySettings;
  setA11y: React.Dispatch<React.SetStateAction<AccessibilitySettings>>;
  announce: (msg: string) => void;

  preferredCommCardId: string;
  openCommCard: (cardId?: string) => void;

  isDemoGuideOpen: boolean;
  setIsDemoGuideOpen: (v: boolean) => void;
  isA11yModalOpen: boolean;
  setIsA11yModalOpen: (v: boolean) => void;
  isStatusLegendOpen: boolean;
  setIsStatusLegendOpen: (v: boolean) => void;
  isCommCardOpen: boolean;
  setIsCommCardOpen: (v: boolean) => void;
}

const AksesRuangContext = createContext<AksesRuangContextValue | null>(null);

export function AksesRuangProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [activeTab, setActiveTabState] = useState<ActiveTab>("perencana");
  const [origin, setOriginState] = useState<LocationId>("terminal-blok-m");
  const [destination, setDestinationState] =
    useState<LocationId>("taman-literasi");
  const [activeProfile, setActiveProfile] =
    useState<InclusiveProfileId>("kursi-roda");
  const [selectedNeeds, setSelectedNeeds] = useState<AccessNeedId[]>([
    "bebas-tangga",
    "titik-bantuan",
    "jalur-teduh",
  ]);
  const [nodes, setNodes] = useState<CorridorNode[]>(INITIAL_NODES);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<"rute-a" | "rute-b">(
    "rute-a"
  );
  const [reports, setReports] =
    useState<AccessibilityReport[]>(INITIAL_REPORTS);
  const [a11y, setA11y] = useState<AccessibilitySettings>(DEFAULT_A11Y);
  const [isHydrated, setIsHydrated] = useState(false);
  const [liveMessage, setLiveMessage] = useState("");
  const [realtimeEnv, setRealtimeEnv] =
    useState<RealtimeContextResponse | null>(null);
  const [isRefreshingEnv, setIsRefreshingEnv] = useState(false);

  const [preferredCommCardId, setPreferredCommCardId] = useState<string>(
    COMMUNICATION_CARDS[0].id
  );
  const [isDemoGuideOpen, setIsDemoGuideOpen] = useState(false);
  const [isA11yModalOpen, setIsA11yModalOpen] = useState(false);
  const [isStatusLegendOpen, setIsStatusLegendOpen] = useState(false);
  const [isCommCardOpen, setIsCommCardOpen] = useState(false);

  const announce = (msg: string) => {
    setLiveMessage("");
    window.setTimeout(() => setLiveMessage(msg), 30);
  };

  const refreshRealtimeEnv = useCallback(async () => {
    setIsRefreshingEnv(true);
    try {
      const res = await fetch("/api/realtime-context", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as RealtimeContextResponse;
        setRealtimeEnv(data);
      }
    } catch {
      // Ignore transient network failures
    } finally {
      setIsRefreshingEnv(false);
    }
  }, []);

  useEffect(() => {
    void refreshRealtimeEnv();
    const interval = window.setInterval(() => {
      void refreshRealtimeEnv();
    }, 5 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [refreshRealtimeEnv]);

  // Hydrate persisted state + respect OS accessibility preferences if unset
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedPayload;
        if (
          Array.isArray(parsed.nodes) &&
          parsed.nodes.length === INITIAL_NODES.length
        ) {
          setNodes(parsed.nodes);
        }
        if (Array.isArray(parsed.reports) && parsed.reports.length > 0) {
          setReports(parsed.reports);
        }
        if (parsed.activeProfile) {
          setActiveProfile(parsed.activeProfile);
          const prof = INCLUSIVE_PROFILES.find(
            (p) => p.id === parsed.activeProfile
          );
          if (prof?.recommendedCommCardId) {
            setPreferredCommCardId(prof.recommendedCommCardId);
          }
        }
        if (Array.isArray(parsed.selectedNeeds)) {
          setSelectedNeeds(parsed.selectedNeeds);
        }
        if (parsed.a11y) {
          setA11y({
            textScale: parsed.a11y.textScale ?? "normal",
            highContrast: Boolean(parsed.a11y.highContrast),
            reduceMotion: Boolean(parsed.a11y.reduceMotion),
            dyslexiaFriendly: Boolean(parsed.a11y.dyslexiaFriendly),
            colorBlindSafe: Boolean(parsed.a11y.colorBlindSafe),
            simpleMode: Boolean(parsed.a11y.simpleMode),
          });
        }
      } else if (typeof window.matchMedia === "function") {
        // Respect OS-level reduced-motion & high-contrast preferences automatically
        const prefersReduced = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;
        const prefersContrast = window.matchMedia(
          "(prefers-contrast: more)"
        ).matches;
        if (prefersReduced || prefersContrast) {
          setA11y((prev) => ({
            ...prev,
            reduceMotion: prefersReduced || prev.reduceMotion,
            highContrast: prefersContrast || prev.highContrast,
          }));
        }
      }
    } catch {
      // Ignore malformed storage data
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // Persist changes to localStorage once hydrated
  useEffect(() => {
    if (!isHydrated) return;
    try {
      const payload: PersistedPayload = {
        nodes,
        reports,
        a11y,
        activeProfile,
        selectedNeeds,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [nodes, reports, a11y, activeProfile, selectedNeeds, isHydrated]);

  // Sync URL hash (#perencana, #laporan, #moderator)
  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace("#", "").toLowerCase();
      if (hash === "laporan" || hash === "moderator" || hash === "perencana") {
        setActiveTabState(hash);
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  const setActiveTab = (tab: ActiveTab) => {
    setActiveTabState(tab);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${tab}`);
      const tabNames: Record<ActiveTab, string> = {
        perencana: "Halaman Perencana perjalanan",
        laporan: "Halaman Laporan kondisi akses",
        moderator: "Halaman Panel moderator",
      };
      announce(`Membuka ${tabNames[tab]}.`);
    }
  };

  // Apply inclusive visual settings to root <html>
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.textScale = a11y.textScale;
    root.classList.toggle("high-contrast", a11y.highContrast);
    root.classList.toggle("reduce-motion", a11y.reduceMotion);
    root.classList.toggle("dyslexia-friendly", a11y.dyslexiaFriendly);
    root.classList.toggle("colorblind-safe", a11y.colorBlindSafe);
  }, [a11y]);

  const setOrigin = (id: LocationId) => {
    if (id === destination) {
      setDestinationState(origin);
    }
    setOriginState(id);
  };

  const setDestination = (id: LocationId) => {
    if (id === origin) {
      setOriginState(destination);
    }
    setDestinationState(id);
  };

  const swapLocations = () => {
    const nextOrigin = destination;
    const nextDest = origin;
    setOriginState(nextOrigin);
    setDestinationState(nextDest);
    const originLabel =
      LOCATIONS.find((l) => l.id === nextOrigin)?.label ?? nextOrigin;
    const destLabel =
      LOCATIONS.find((l) => l.id === nextDest)?.label ?? nextDest;
    announce(`Arah perjalanan ditukar: dari ${originLabel} menuju ${destLabel}.`);
  };

  const selectInclusiveProfile = (id: InclusiveProfileId) => {
    setActiveProfile(id);
    const profile = INCLUSIVE_PROFILES.find((p) => p.id === id);
    if (!profile) return;
    if (id !== "kustom") {
      setSelectedNeeds(profile.needs);
    }
    if (profile.recommendedCommCardId) {
      setPreferredCommCardId(profile.recommendedCommCardId);
    }
    announce(`Profil perjalanan ${profile.label} diaktifkan. ${profile.guidance}`);
  };

  const toggleNeed = (id: AccessNeedId) => {
    setActiveProfile("kustom");
    setSelectedNeeds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openCommCard = (cardId?: string) => {
    if (cardId) {
      setPreferredCommCardId(cardId);
    }
    setIsCommCardOpen(true);
  };

  const submitReport: AksesRuangContextValue["submitReport"] = ({
    nodeId,
    category,
    categoryLabel,
    severity,
    description,
    reporterName,
    photoDataUrl,
    aiAnalysis,
  }) => {
    const targetNode = nodes.find((n) => n.id === nodeId);
    const nowLabel = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const newReport: AccessibilityReport = {
      id: `lap-${Date.now().toString(36)}`,
      nodeId,
      nodeName: targetNode?.name ?? nodeId,
      category,
      categoryLabel,
      severity,
      description: description.trim(),
      reporterName: reporterName.trim() || "Warga Blok M",
      createdAt: `Hari ini, ${nowLabel}`,
      status: "menunggu",
      photoDataUrl,
      aiAnalysis,
    };
    setReports((prev) => [newReport, ...prev]);
    announce(
      `Laporan kondisi untuk ${newReport.nodeName} berhasil dikirim ke antrean moderator.`
    );
  };

  const moderateReport: AksesRuangContextValue["moderateReport"] = (
    reportId,
    decision,
    moderatorNote
  ) => {
    const target = reports.find((r) => r.id === reportId);
    if (!target) return;

    const trimmedNote = moderatorNote?.trim();

    const nextReports = reports.map((r) =>
      r.id === reportId
        ? {
            ...r,
            status: decision,
            moderatorNote: trimmedNote || r.moderatorNote,
          }
        : r
    );
    setReports(nextReports);

    if (decision === "disetujui") {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === target.nodeId
            ? {
                ...n,
                status: target.severity,
                conditionNote: target.description,
              }
            : n
        )
      );
      announce(`Laporan pada ${target.nodeName} disetujui dan status rute diperbarui.`);
    } else if (decision === "selesai") {
      const remainingActive = nextReports.filter(
        (r) =>
          r.nodeId === target.nodeId &&
          r.status === "disetujui" &&
          r.severity !== "bisa-dilalui"
      );
      const fallbackBarrier =
        remainingActive.find((r) => r.severity === "tidak-dapat-dilalui") ??
        remainingActive[0];

      setNodes((prev) =>
        prev.map((n) =>
          n.id === target.nodeId
            ? fallbackBarrier
              ? {
                  ...n,
                  status: fallbackBarrier.severity,
                  conditionNote: fallbackBarrier.description,
                }
              : {
                  ...n,
                  status: "bisa-dilalui",
                  conditionNote:
                    trimmedNote ||
                    "Hambatan telah ditangani; jalur kembali normal.",
                }
            : n
        )
      );
      announce(`Kendala pada ${target.nodeName} ditandai selesai; jalur kembali pulih.`);
    } else {
      announce(`Laporan pada ${target.nodeName} ditolak oleh moderator.`);
    }
  };

  const updateNodeStatusDirect = (
    nodeId: string,
    status: NodeStatus,
    note: string
  ) => {
    const targetNode = nodes.find((n) => n.id === nodeId);
    setNodes((prev) =>
      prev.map((n) =>
        n.id === nodeId
          ? { ...n, status, conditionNote: note || n.conditionNote }
          : n
      )
    );

    if (status === "bisa-dilalui") {
      setReports((prev) =>
        prev.map((r) =>
          r.nodeId === nodeId &&
          r.status === "disetujui" &&
          r.severity !== "bisa-dilalui"
            ? {
                ...r,
                status: "selesai",
                moderatorNote:
                  "Dipulihkan langsung melalui kontrol titik koridor.",
              }
            : r
        )
      );
    }
    if (targetNode) {
      announce(`Status ${targetNode.name} diubah menjadi ${status.replace(/-/g, " ")}.`);
    }
  };

  const resetSimulationData = () => {
    setNodes(INITIAL_NODES);
    setReports(INITIAL_REPORTS);
    setSelectedNodeId(null);
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          nodes: INITIAL_NODES,
          reports: INITIAL_REPORTS,
          a11y,
          activeProfile,
          selectedNeeds,
        })
      );
    } catch {
      // Ignore storage errors
    }
    announce("Data simulasi koridor dan laporan dikembalikan ke pengaturan awal.");
  };

  return (
    <AksesRuangContext.Provider
      value={{
        activeTab,
        setActiveTab,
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
        reports,
        submitReport,
        moderateReport,
        updateNodeStatusDirect,
        resetSimulationData,
        realtimeEnv,
        isRefreshingEnv,
        refreshRealtimeEnv,
        a11y,
        setA11y,
        announce,
        preferredCommCardId,
        openCommCard,
        isDemoGuideOpen,
        setIsDemoGuideOpen,
        isA11yModalOpen,
        setIsA11yModalOpen,
        isStatusLegendOpen,
        setIsStatusLegendOpen,
        isCommCardOpen,
        setIsCommCardOpen,
      }}
    >
      {/* Global polite live region for screen readers (NVDA, TalkBack, VoiceOver) */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {liveMessage}
      </div>
      {children}
    </AksesRuangContext.Provider>
  );
}

export function useAksesRuang() {
  const ctx = useContext(AksesRuangContext);
  if (!ctx) {
    throw new Error("useAksesRuang must be used inside AksesRuangProvider");
  }
  return ctx;
}
