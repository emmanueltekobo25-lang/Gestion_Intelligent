import type { NextConfig } from "next";

/**
 * Deux modes de build :
 * - par défaut : application Next.js complète (serveur + API de sauvegarde PostgreSQL)
 * - MOBILE_EXPORT=1 : export statique 100% hors-ligne, empaqueté dans l'APK Android
 */
const isMobileExport = process.env.MOBILE_EXPORT === "1";

const nextConfig: NextConfig = isMobileExport
  ? {
      output: "export",
      distDir: ".next-mobile",
      images: { unoptimized: true },
      env: { NEXT_PUBLIC_MOBILE: "1" },
    }
  : {};

export default nextConfig;
