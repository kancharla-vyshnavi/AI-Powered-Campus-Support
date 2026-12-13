// Bundled client module: api.js
if (typeof window !== "undefined") {
/* UniCare API Client & Utilities */
window.UniAPI = (() => {
  async function request(method, path, body = null, reqOpts = {}) {
    const timeoutMs = Number(reqOpts.timeoutMs || 15000);
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

    const opts = {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: {},
      ...(controller ? { signal: controller.signal } : {}),
    };
    if (body !== null) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    let res;
    try {
      res = await fetch(path, opts);
    } catch (err) {
      if (timer) clearTimeout(timer);
      const isAbort = err && err.name === "AbortError";
      const netErr = new Error(
        isAbort
          ? "The UniCare server took too long to respond. Please retry."
          : "Unable to reach the UniCare server. Please check your connection and try again."
      );
      netErr.status = 0;
      netErr.code = isAbort ? "TIMEOUT_ERROR" : "NETWORK_ERROR";
      throw netErr;
    } finally {
      if (timer) clearTimeout(timer);
    }

    const contentType = res.headers.get("Content-Type") || "";
    const data = contentType.includes("application/json")
      ? await res.json().catch(() => ({}))
      : await res.text();

    if (!res.ok) {
      const err = new Error((data && data.error) || `Request failed (${res.status})`);
      err.status = res.status;
      err.code = (data && data.code) || "API_ERROR";
      err.data = data;
      throw err;
    }
    return data;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(iso) {
    if (!iso) return "—";
    const normalized = String(iso).replace(" ", "T") + (String(iso).includes("T") ? "" : "Z");
    const d = new Date(normalized);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    const normalized = String(iso).replace(" ", "T") + (String(iso).includes("T") ? "" : "Z");
    const d = new Date(normalized);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  function formatTime(iso) {
    if (!iso) return "";
    const normalized = String(iso).replace(" ", "T") + (String(iso).includes("T") ? "" : "Z");
    const d = new Date(normalized);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }

  function renderRichText(text) {
    const safe = escapeHtml(text || "");
    const withBold = safe.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    const lines = withBold.split("\n");
    let html = "";
    let inOl = false;
    for (const rawLine of lines) {
      const line = rawLine.trim();
      const m = line.match(/^(\d+)\.\s+(.*)$/);
      if (m) {
        if (!inOl) {
          html += '<ol class="rich-ol">';
          inOl = true;
        }
        html += `<li>${m[2]}</li>`;
      } else {
        if (inOl) {
          html += "</ol>";
          inOl = false;
        }
        if (line === "") {
          html += '<div class="rich-spacer"></div>';
        } else {
          html += `<p>${line}</p>`;
        }
      }
    }
    if (inOl) html += "</ol>";
    return html;
  }

  function priorityBadge(priority) {
    const p = (priority || "Medium").toLowerCase();
    const cls = p === "urgent" ? "badge-urgent" : p === "high" ? "badge-high" : p === "low" ? "badge-low" : "badge-medium";
    return `<span class="badge ${cls}">${escapeHtml(priority || "Medium")}</span>`;
  }

  function statusBadge(status) {
    const s = (status || "Open").toLowerCase();
    let cls = "badge-open";
    if (s === "in progress") cls = "badge-progress";
    else if (s === "resolved" || s === "closed") cls = "badge-resolved";
    else if (s === "assigned" || s === "acknowledged" || s === "pending" || s === "additional info requested") cls = "badge-pending";
    const label = status === "Additional Info Requested" ? "Info Needed" : status;
    return `<span class="badge ${cls}" title="${escapeHtml(status)}">${escapeHtml(label)}</span>`;
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ filename: file.name, content_base64: reader.result });
      reader.onerror = () => reject(new Error("Failed to read file."));
      reader.readAsDataURL(file);
    });
  }

  return {
    get: (p, o) => request("GET", p, null, o),
    post: (p, b, o) => request("POST", p, b, o),
    put: (p, b, o) => request("PUT", p, b, o),
    del: (p, o) => request("DELETE", p, null, o),
    escapeHtml,
    formatDate,
    formatDateTime,
    formatTime,
    renderRichText,
    priorityBadge,
    statusBadge,
    readFileAsBase64,
  };
})();

}
export {};
