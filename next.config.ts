import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  return {
    // Isolate dev cache (.next-dev) from production build (.next) so running
    // `npm run build` never corrupts an active `npm run dev` Webpack session.
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    // Ensure ESM-only Leaflet / React-Leaflet modules bundle cleanly in Webpack HMR
    transpilePackages: ["leaflet", "react-leaflet", "@react-leaflet/core"],
  };
}
