"use client";

import React from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Modals } from "@/components/Modals";
import { PerencanaView } from "@/components/PerencanaView";
import { LaporanView } from "@/components/LaporanView";
import { ModeratorView } from "@/components/ModeratorView";
import { InclusiveChatbot } from "@/components/InclusiveChatbot";
import { useAksesRuang } from "@/context/AksesRuangContext";

export default function HomePage() {
  const { activeTab } = useAksesRuang();

  return (
    <>
      <Header />
      <main id="utama" className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6">
        {activeTab === "perencana" && <PerencanaView />}
        {activeTab === "laporan" && <LaporanView />}
        {activeTab === "moderator" && <ModeratorView />}
      </main>
      <Footer />
      <Modals />
      <InclusiveChatbot />
    </>
  );
}

