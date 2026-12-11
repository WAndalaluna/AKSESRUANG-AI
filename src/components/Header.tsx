"use client";

import React from "react";
import { Accessibility, Flag, Map, ShieldCheck } from "lucide-react";
import { ActiveTab, useAksesRuang } from "@/context/AksesRuangContext";

export function Header() {
  const { activeTab, setActiveTab, reports, setIsA11yModalOpen } =
    useAksesRuang();
  const pendingCount = reports.filter((r) => r.status === "menunggu").length;

  const navItems: {
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: "perencana",
      label: "Perencana",
      icon: <Map className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "laporan",
      label: "Laporan",
      icon: <Flag className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "moderator",
      label: "Moderator",
      icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
  ];

  return (
    <header className="sticky top-0 z-[1100] border-b border-[#E2E5DC] bg-white/95 backdrop-blur">
      <a
        href="#utama"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-[#134E3A] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Langsung ke konten utama
      </a>

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand + Primary Nav */}
        <div className="flex items-center gap-6 sm:gap-8">
          <a
            href="#perencana"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab("perencana");
            }}
            className="flex items-center gap-2.5 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#134E3A] rounded-lg"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#134E3A] text-base font-extrabold tracking-tight text-white shadow-xs">
              A
            </span>
            <span className="text-lg font-extrabold tracking-tight">
              <span className="text-[#1C241E]">Akses</span>
              <span className="text-[#134E3A]">Ruang</span>
            </span>
          </a>

          <nav aria-label="Navigasi utama" className="flex items-center gap-1 sm:gap-2">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex items-center gap-2 px-3 py-4 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#134E3A] ${
                    isActive
                      ? "text-[#134E3A]"
                      : "text-[#57615A] hover:text-[#1C241E]"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FEF3C7] px-1.5 text-xs font-bold text-[#92400E]">
                      {item.badge}
                    </span>
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-[#134E3A]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <span className="hidden items-center gap-2 rounded-full border border-[#E7DEC3] bg-[#FBF7E8] px-3 py-1 text-xs font-semibold text-[#7A5D1B] sm:inline-flex">
            <span className="h-2 w-2 rounded-full bg-[#C08D28]" aria-hidden="true" />
            Data simulasi
          </span>

          <span className="hidden h-5 w-px bg-[#E2E5DC] sm:block" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setIsA11yModalOpen(true)}
            aria-label="Pengaturan aksesibilitas"
            title="Pengaturan aksesibilitas"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D8DDD2] bg-[#F8F9F6] text-[#1C241E] transition hover:border-[#134E3A] hover:bg-[#E7F4EC] hover:text-[#134E3A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#134E3A]"
          >
            <Accessibility className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}

