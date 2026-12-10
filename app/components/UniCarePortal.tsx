"use client";

import { useEffect, useState } from "react";
import { ensureUniCareLoaded } from "@/lib/client/initUniCare";

export default function UniCarePortal() {
  const [errorMsg, setErrorMsg] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setErrorMsg("");
    if (!ensureUniCareLoaded() || !window.UniApp) {
      setErrorMsg("UniCare portal controller could not be initialized.");
      return;
    }
    void window.UniApp.boot().catch((err) => {
      setErrorMsg(err instanceof Error ? err.message : "Failed to initialize UniCare Portal.");
    });
  }, [attempt]);

  return (
    <>
      {errorMsg && (
        <div className="status-page">
          <div className="status-card">
            <h2 style={{ margin: "0 0 8px" }}>Unable to Start UniCare</h2>
            <p className="text-secondary" style={{ margin: "0 0 20px" }}>
              {errorMsg}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setAttempt((n) => n + 1)}
            >
              Retry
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
