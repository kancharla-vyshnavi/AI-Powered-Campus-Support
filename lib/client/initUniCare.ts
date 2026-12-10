"use client";

// Strictly ordered static imports — all bundled into one chunk with zero network waterfalls
import "./managedBoot.js";
import "./api.js";
import "./illustrations.js";
import "./charts.js";
import "./auth_views.js";
import "./student_views.js";
import "./staff_views.js";
import "./admin_views.js";
import "./app.js";

declare global {
  interface Window {
    __UNICARE_MANAGED_BOOT__?: boolean;
    UniApp?: {
      boot: (opts?: { onReady?: () => void }) => Promise<void>;
      navigate: (route: string, params?: Record<string, unknown>) => void;
    };
  }
}

export function ensureUniCareLoaded(): boolean {
  return typeof window !== "undefined" && Boolean(window.UniApp);
}
