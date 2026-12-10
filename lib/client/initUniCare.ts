"use client";

declare global {
  interface Window {
    __UNICARE_MANAGED_BOOT__?: boolean;
    UniApp?: {
      boot: (opts?: { onReady?: () => void }) => Promise<void>;
      navigate: (route: string, params?: Record<string, unknown>) => void;
    };
  }
}

let initialized = false;

export async function loadUniCareModules(): Promise<void> {
  if (typeof window === "undefined") return;
  if (initialized && window.UniApp) return;
  window.__UNICARE_MANAGED_BOOT__ = true;

  // Bundled by Next.js/Webpack into hashed chunks — zero external script waterfalls or stale cache skew
  await import("./api.js");
  await import("./illustrations.js");
  await import("./charts.js");
  await import("./auth_views.js");
  await import("./student_views.js");
  await import("./staff_views.js");
  await import("./admin_views.js");
  await import("./app.js");

  initialized = true;
}
