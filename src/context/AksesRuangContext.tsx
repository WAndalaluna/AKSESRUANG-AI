"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  AccessibilityReport,
  AccessNeedId,
  CorridorNode,
  INITIAL_NODES,
  INITIAL_REPORTS,
  LocationId,
  NodeStatus,
} from "@/data/corridor";

export type ActiveTab = "perencana" | "laporan" | "moderator";
export type TextScale = "normal" | "besar" | "ekstra";

interface AccessibilitySettings {
  textScale: TextScale;
  highContrast: boolean;
  reduceMotion: boolean;
}

interface AksesRuangContextValue {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;

  origin: LocationId;
  destination: LocationId;
  setOrigin: (id: LocationId) => void;
  setDestination: (id: LocationId) => void;
  swapLocations: () => void;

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

  a11y: AccessibilitySettings;
  setA11y: React.Dispatch<React.SetStateAction<AccessibilitySettings>>;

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

export function AksesRuangProvider({ children }: { children: React.ReactNode }) {
  const [activeTab, setActiveTabState] = useState<ActiveTab>("perencana");
  const [origin, setOriginState] = useState<LocationId>("terminal-blok-m");
  const [destination, setDestinationState] =
    useState<LocationId>("taman-literasi");
  const [selectedNeeds, setSelectedNeeds] = useState<AccessNeedId[]>([
    "bebas-tangga",
  ]);
  const [nodes, setNodes] = useState<CorridorNode[]>(INITIAL_NODES);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<"rute-a" | "rute-b">(
    "rute-a"
  );
  const [reports, setReports] =
    useState<AccessibilityReport[]>(INITIAL_REPORTS);

  const [a11y, setA11y] = useState<AccessibilitySettings>({
    textScale: "normal",
    highContrast: false,
    reduceMotion: false,
  });

  const [isDemoGuideOpen, setIsDemoGuideOpen] = useState(false);
  const [isA11yModalOpen, setIsA11yModalOpen] = useState(false);
  const [isStatusLegendOpen, setIsStatusLegendOpen] = useState(false);
  const [isCommCardOpen, setIsCommCardOpen] = useState(false);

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
    }
  };

  // Apply accessibility settings to root <html>
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.textScale = a11y.textScale;
    root.classList.toggle("high-contrast", a11y.highContrast);
    root.classList.toggle("reduce-motion", a11y.reduceMotion);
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
    setOriginState(destination);
    setDestinationState(origin);
  };

  const toggleNeed = (id: AccessNeedId) => {
    setSelectedNeeds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const submitReport: AksesRuangContextValue["submitReport"] = ({
    nodeId,
    category,
    categoryLabel,
    severity,
    description,
    reporterName,
  }) => {
    const targetNode = nodes.find((n) => n.id === nodeId);
    const newReport: AccessibilityReport = {
      id: `lap-${String(reports.length + 1).padStart(3, "0")}`,
      nodeId,
      nodeName: targetNode?.name ?? nodeId,
      category,
      categoryLabel,
      severity,
      description: description.trim(),
      reporterName: reporterName.trim() || "Warga Blok M",
      createdAt: "Baru saja",
      status: "menunggu",
    };
    setReports((prev) => [newReport, ...prev]);
  };

  const moderateReport: AksesRuangContextValue["moderateReport"] = (
    reportId,
    decision,
    moderatorNote
  ) => {
    const target = reports.find((r) => r.id === reportId);
    if (!target) return;

    setReports((prev) =>
      prev.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: decision,
              moderatorNote: moderatorNote ?? r.moderatorNote,
            }
          : r
      )
    );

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
    } else if (decision === "selesai") {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === target.nodeId
            ? {
                ...n,
                status: "bisa-dilalui",
                conditionNote:
                  moderatorNote ||
                  "Hambatan telah ditangani; jalur kembali normal.",
              }
            : n
        )
      );
    }
  };

  const updateNodeStatusDirect = (
    nodeId: string,
    status: NodeStatus,
    note: string
  ) => {
    setNodes((prev) =>
      prev.map((n) =>
        n.id === nodeId
          ? { ...n, status, conditionNote: note || n.conditionNote }
          : n
      )
    );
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
        a11y,
        setA11y,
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

