"use client";

import { useEffect, useRef } from "react";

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

function loadScriptSequentially(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-unicare-src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const s = document.createElement("script");
    s.src = src;
    s.async = false;
    s.dataset.unicareSrc = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.body.appendChild(s);
  });
}

export default function UniCareHomePage() {
  const bootedRef = useRef(false);

  useEffect(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;

    (async () => {
      for (const src of UNICARE_SCRIPTS) {
        await loadScriptSequentially(src);
      }
    })().catch((err) => {
      const root = document.getElementById("app");
      if (root) {
        root.innerHTML = `<div class="status-page"><div class="status-card"><h2>Failed to initialize UniCare</h2><p class="text-secondary">${String(
          err?.message || err
        )}</p></div></div>`;
      }
    });
  }, []);

  return (
    <>
      <div id="app">
        <div className="boot-loader">
          <div className="spinner" />
          <p>Loading UniCare Portal...</p>
        </div>
      </div>
      <div id="toast-root" className="toast-root" aria-live="polite" />
      <div id="modal-root" />
    </>
  );
}
