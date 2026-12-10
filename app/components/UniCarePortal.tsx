"use client";

import { useCallback, useEffect, useState } from "react";
import { loadUniCareModules } from "@/lib/client/initUniCare";

export default function UniCarePortal() {
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [attempt, setAttempt] = useState(0);

  const startPortal = useCallback(async (isCancelled: () => boolean) => {
    setPhase("loading");
    setErrorMsg("");

    // Hard failsafe: never allow the full-screen loader to hang indefinitely
    const failsafe = window.setTimeout(() => {
      if (isCancelled()) return;
      const appEl = document.getElementById("app");
      if (appEl && appEl.children.length > 0) {
        setPhase("ready");
      } else if (window.UniApp) {
        window.UniApp.navigate("login", {
          startupWarning: "Initial session check timed out. You can sign in directly or retry.",
        });
        setPhase("ready");
      } else {
        setErrorMsg("UniCare took too long to initialize. Please click Retry.");
        setPhase("error");
      }
    }, 5500);

    try {
      await loadUniCareModules();
      if (isCancelled()) {
        window.clearTimeout(failsafe);
        return;
      }
      if (!window.UniApp || typeof window.UniApp.boot !== "function") {
        throw new Error("UniCare portal controller failed to initialize.");
      }
      await window.UniApp.boot({
        onReady: () => {
          window.clearTimeout(failsafe);
          if (!isCancelled()) setPhase("ready");
        },
      });
      window.clearTimeout(failsafe);
      if (!isCancelled()) setPhase("ready");
    } catch (err) {
      window.clearTimeout(failsafe);
      if (!isCancelled()) {
        setErrorMsg(err instanceof Error ? err.message : "Failed to initialize UniCare Portal.");
        setPhase("error");
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void startPortal(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [startPortal, attempt]);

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
