"use client";

import { useCallback, useEffect, useState } from "react";

const UNICARE_SCRIPTS = [
  "/js/api.js",
  "/js/illustrations.js",
  "/js/charts.js",
  "/js/auth_views.js",
  "/js/student_views.js",
  "/js/staff_views.js",
  "/js/admin_views.js",
  "/js/app.js",
];

declare global {
  interface Window {
    UniApp?: {
      boot: () => Promise<void>;
    };
  }
}

function loadScriptWithTimeout(src: string, timeoutMs = 8000): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-unicare-src="${src}"]`);
    if (existing && existing.dataset.unicareLoaded === "1") {
      resolve();
      return;
    }
    if (existing) {
      existing.remove();
    }

    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.dataset.unicareSrc = src;

    const timer = window.setTimeout(() => {
      script.remove();
      reject(new Error(`Timed out loading ${src}. Please check your network connection.`));
    }, timeoutMs);

    script.onload = () => {
      window.clearTimeout(timer);
      script.dataset.unicareLoaded = "1";
      resolve();
    };
    script.onerror = () => {
      window.clearTimeout(timer);
      script.remove();
      reject(new Error(`Failed to load required portal script (${src}).`));
    };
    document.body.appendChild(script);
  });
}

export default function UniCarePortal() {
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [attempt, setAttempt] = useState(0);

  const initializePortal = useCallback(async () => {
    setPhase("loading");
    setErrorMsg("");
    try {
      for (const src of UNICARE_SCRIPTS) {
        await loadScriptWithTimeout(src, 8000);
      }
      if (window.UniApp && typeof window.UniApp.boot === "function") {
        await window.UniApp.boot();
        setPhase("ready");
      } else {
        throw new Error("UniCare client controller did not initialize properly.");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to initialize UniCare Portal.");
      setPhase("error");
    }
  }, []);

  useEffect(() => {
    void initializePortal();
  }, [initializePortal, attempt]);

  return (
    <>
      {phase === "loading" && (
        <div className="boot-loader" role="status" aria-live="polite">
          <div className="spinner" />
          <p>Loading UniCare Portal...</p>
        </div>
      )}

      {phase === "error" && (
        <div className="status-page">
          <div className="status-card">
            <h2 style={{ margin: "0 0 8px" }}>Unable to Start UniCare</h2>
            <p className="text-secondary" style={{ margin: "0 0 20px" }}>
              {errorMsg || "A startup error prevented UniCare from loading."}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setAttempt((n) => n + 1)}
            >
              Retry Loading
            </button>
          </div>
        </div>
      )}

      <div id="app" suppressHydrationWarning />
      <div id="toast-root" className="toast-root" aria-live="polite" suppressHydrationWarning />
      <div id="modal-root" suppressHydrationWarning />
    </>
  );
}
