import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  const mapTilerKey = (
    process.env.map_tiler ||
    process.env.MAPTILER_API_KEY ||
    ""
  )
    .trim()
    .replace(/^["']|["']$/g, "");

  const defaultTileUrl = mapTilerKey
    ? `https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}.png?key=${encodeURIComponent(
        mapTilerKey
      )}`
    : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

  const defaultTileAttribution = mapTilerKey
    ? '&copy; <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noreferrer">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
    : '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

  return {
    // Isolate dev cache (.next-dev) from production build (.next) so running
    // `npm run build` never corrupts an active `npm run dev` Webpack session.
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    // Ensure ESM-only Leaflet / React-Leaflet modules bundle cleanly in Webpack HMR
    transpilePackages: ["leaflet", "react-leaflet", "@react-leaflet/core"],
    env: {
      NEXT_PUBLIC_MAP_TILE_URL:
        process.env.NEXT_PUBLIC_MAP_TILE_URL || defaultTileUrl,
      NEXT_PUBLIC_MAP_ATTRIBUTION:
        process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || defaultTileAttribution,
    },
  };
}
