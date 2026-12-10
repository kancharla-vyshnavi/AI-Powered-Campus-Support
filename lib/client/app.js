// Bundled client module: app.js
if (typeof window !== "undefined") {
/* Main UniCare SPA Controller — Navigation, RBAC Route Guards, Sidebar Shell, Modals & Polling */
(() => {
  const esc = (s) => window.UniAPI.escapeHtml(s);

  const NAV_BY_ROLE = {
    student: [
      { route: "student-dashboard", label: "Dashboard", icon: "dashboard" },
      { route: "ai-assistant", label: "AI Assistant", icon: "bot" },
      { route: "guided-solver", label: "Guided Solver", icon: "solver" },
      { route: "knowledge-base", label: "Knowledge Base", icon: "book" },
      { route: "my-requests", label: "My Requests", icon: "tickets" },
      { route: "submit-request", label: "Submit Request", icon: "submit" },
      { route: "notifications", label: "Notifications", icon: "bell", showBadge: true },
      { route: "profile", label: "My Profile", icon: "user" },
    ],
    staff: [
      { route: "staff-dashboard", label: "Dashboard", icon: "dashboard" },
      { route: "staff-queue", label: "Ticket Queue", icon: "tickets" },
      { route: "staff-assigned", label: "Assigned Requests", icon: "submit" },
      { route: "staff-resolved", label: "Resolved Requests", icon: "checkCircle" },
      { route: "staff-escalations", label: "Escalations", icon: "alert" },
      { route: "staff-kb", label: "Knowledge Base", icon: "book" },
      { route: "notifications", label: "Notifications", icon: "bell", showBadge: true },
    ],
    admin: [
      { route: "admin-dashboard", label: "Dashboard", icon: "dashboard" },
      { route: "admin-students", label: "Students", icon: "user" },
      { route: "admin-staff", label: "Staff", icon: "users" },
      { route: "admin-departments", label: "Departments", icon: "building" },
      { route: "admin-tickets", label: "All Tickets", icon: "tickets" },
      { route: "admin-routing", label: "Routing Rules", icon: "routing" },
      { route: "admin-kb", label: "Knowledge Base", icon: "book" },
      { route: "admin-announcements", label: "Announcements", icon: "megaphone" },
      { route: "admin-analytics", label: "Analytics", icon: "chart" },
      { route: "admin-activity", label: "System Activity", icon: "activity" },
      { route: "admin-settings", label: "Settings", icon: "settings" },
    ],
  };

  const ROUTE_PERMISSIONS = {
    "student-dashboard": ["student"],
    "ai-assistant": ["student", "staff", "admin"],
    "smart-search": ["student", "staff", "admin"],
    "guided-solver": ["student", "staff", "admin"],
    "knowledge-base": ["student", "staff", "admin"],
    "kb-article": ["student", "staff", "admin"],
    "submit-request": ["student", "admin"],
    "my-requests": ["student"],
    "ticket-detail": ["student", "staff", "admin"],
    "notifications": ["student", "staff", "admin"],
    "profile": ["student", "staff", "admin"],
    "settings": ["student", "staff", "admin"],
    "staff-dashboard": ["staff"],
    "staff-queue": ["staff"],
    "staff-assigned": ["staff"],
    "staff-resolved": ["staff"],
    "staff-escalations": ["staff"],
    "staff-kb": ["staff"],
    "admin-dashboard": ["admin"],
    "admin-students": ["admin"],
    "admin-staff": ["admin"],
    "admin-departments": ["admin"],
    "admin-tickets": ["admin"],
    "admin-routing": ["admin"],
    "admin-kb": ["admin"],
    "admin-announcements": ["admin"],
    "admin-analytics": ["admin"],
    "admin-activity": ["admin"],
    "admin-settings": ["admin"],
  };

  const state = {
    user: null,
    unreadCount: 0,
    route: "login",
    params: {},
    pollHandle: null,
    mobileMenuOpen: false,
  };

  const getAppRoot = () => document.getElementById("app");
  const getToastRoot = () => document.getElementById("toast-root");
  const getModalRoot = () => document.getElementById("modal-root");
  let hashListenerBound = false;
  let bootPromise = null;

  function clearPoll() {
    if (state.pollHandle) {
      clearInterval(state.pollHandle);
      state.pollHandle = null;
    }
  }

  function registerPoll(fn, ms) {
    clearPoll();
    state.pollHandle = setInterval(() => {
      if (state.user) fn();
    }, ms);
  }

  function toast(message, type = "info") {
    const root = getToastRoot();
    if (!root) return;
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }

  function openModal(title, bodyHtml, onBind) {
    const modalRoot = getModalRoot();
    if (!modalRoot) return;
    modalRoot.innerHTML = `
      <div class="modal-backdrop" id="uni-modal-bg">
        <div class="modal-box" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h3>${esc(title)}</h3>
            <button type="button" class="btn btn-ghost btn-sm" id="uni-modal-close">✕</button>
          </div>
          <div>${bodyHtml}</div>
        </div>
      </div>`;
    modalRoot.querySelector("#uni-modal-close").addEventListener("click", closeModal);
    modalRoot.querySelector("#uni-modal-bg").addEventListener("click", (e) => {
      if (e.target.id === "uni-modal-bg") closeModal();
    });
    if (onBind) onBind(modalRoot.querySelector(".modal-box"));
  }

  function closeModal() {
    const modalRoot = getModalRoot();
    if (modalRoot) modalRoot.innerHTML = "";
  }

  function defaultRouteFor(role) {
    if (role === "staff") return "staff-dashboard";
    if (role === "admin") return "admin-dashboard";
    return "student-dashboard";
  }

  function updateUnreadCount(count) {
    state.unreadCount = Number(count || 0);
    const badge = document.getElementById("sidebar-notif-badge");
    if (badge) {
      badge.textContent = String(state.unreadCount);
      badge.style.display = state.unreadCount > 0 ? "inline-flex" : "none";
    }
    const dot = document.getElementById("topbar-notif-dot");
    if (dot) dot.style.display = state.unreadCount > 0 ? "block" : "none";
  }

  async function refreshMe(timeoutMs = 8000) {
    try {
      const res = await window.UniAPI.get("/api/auth/me", { timeoutMs });
      if (res && res.authenticated && res.user) {
        state.user = res.user;
        updateUnreadCount(res.unread_notifications);
        return { authenticated: true, error: null };
      }
      state.user = null;
      return { authenticated: false, error: null };
    } catch (err) {
      state.user = null;
      return { authenticated: false, error: err && err.message ? err.message : "Could not verify session." };
    }
  }

  function renderShell() {
    const appRoot = getAppRoot();
    const u = state.user;
    if (!u || !appRoot) return;
    const navItems = NAV_BY_ROLE[u.role] || [];
    const roleSub =
      u.role === "staff"
        ? `Dept. Staff (${u.department_short_name || u.department_name})`
        : u.role === "admin"
        ? "Administrator"
        : "Student";

    appRoot.innerHTML = `
      <div class="app-shell">
        <div class="sidebar-overlay ${state.mobileMenuOpen ? "open" : ""}" id="sidebar-overlay"></div>
        <aside class="sidebar ${state.mobileMenuOpen ? "open" : ""}" id="app-sidebar">
          <div class="sidebar-brand" id="sidebar-brand-home">
            ${window.UniArt.logoSvg(30)}
            <span class="sidebar-brand-text">UniCare</span>
          </div>

          <nav class="sidebar-nav" aria-label="Portal Navigation">
            ${navItems.map((item) => `
              <button type="button" class="nav-item ${state.route === item.route ? "active" : ""}" data-nav="${item.route}">
                <span class="nav-item-left">
                  ${window.UniArt.icon(item.icon)}
                  <span class="nav-item-label">${esc(item.label)}</span>
                </span>
                ${item.showBadge ? `<span id="sidebar-notif-badge" class="nav-badge" style="display:${state.unreadCount > 0 ? "inline-flex" : "none"};">${state.unreadCount}</span>` : ""}
              </button>
            `).join("")}
          </nav>

          <div class="sidebar-footer">
            <div class="sidebar-profile" id="sidebar-profile-btn" title="View Profile & Settings">
              <div class="avatar">${esc(u.initials)}</div>
              <div class="profile-meta">
                <div class="profile-name">${esc(u.role === "admin" ? "Admin" : u.full_name)}</div>
                <div class="profile-role">${esc(roleSub)}</div>
              </div>
            </div>
            <button type="button" class="nav-item" id="sidebar-logout-btn">
              <span class="nav-item-left">${window.UniArt.icon("logout")}<span>Sign Out</span></span>
            </button>
          </div>
        </aside>

        <div class="main-wrap">
          <header class="topbar">
            <div class="topbar-left">
              <button type="button" class="menu-toggle-btn" id="menu-toggle-btn" aria-label="Toggle Menu">${window.UniArt.icon("menu")}</button>
              <form class="global-search-form" id="topbar-search-form">
                ${window.UniArt.icon("search")}
                <input id="topbar-search-input" class="global-search-input" type="search" placeholder="Search for support, FAQs, departments..." />
              </form>
            </div>
            <div class="topbar-right">
              <button type="button" class="notif-btn" id="topbar-notif-btn" aria-label="Notifications">
                ${window.UniArt.icon("bell")}
                <span id="topbar-notif-dot" class="notif-dot" style="display:${state.unreadCount > 0 ? "block" : "none"};"></span>
              </button>
              <button type="button" class="avatar" id="topbar-avatar-btn" style="border:none;cursor:pointer;" title="${esc(u.full_name)}">${esc(u.initials)}</button>
            </div>
          </header>

          <main class="main-content" id="page-slot"></main>
        </div>
      </div>
    `;

    const closeDrawer = () => {
      state.mobileMenuOpen = false;
      document.getElementById("app-sidebar")?.classList.remove("open");
      document.getElementById("sidebar-overlay")?.classList.remove("open");
    };

    document.getElementById("menu-toggle-btn").addEventListener("click", () => {
      state.mobileMenuOpen = !state.mobileMenuOpen;
      document.getElementById("app-sidebar").classList.toggle("open", state.mobileMenuOpen);
      document.getElementById("sidebar-overlay").classList.toggle("open", state.mobileMenuOpen);
    });
    document.getElementById("sidebar-overlay").addEventListener("click", closeDrawer);

    document.getElementById("sidebar-brand-home").addEventListener("click", () => { closeDrawer(); navigateDefault(); });
    document.getElementById("sidebar-profile-btn").addEventListener("click", () => { closeDrawer(); navigate("profile"); });
    document.getElementById("topbar-avatar-btn").addEventListener("click", () => navigate("profile"));
    document.getElementById("topbar-notif-btn").addEventListener("click", () => navigate("notifications"));
    document.getElementById("sidebar-logout-btn").addEventListener("click", logout);

    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeDrawer();
        navigate(btn.dataset.nav);
      });
    });

    document.getElementById("topbar-search-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const q = document.getElementById("topbar-search-input").value.trim();
      navigate("smart-search", { query: q });
    });
  }

  async function renderCurrentView() {
    clearPoll();
    const appRoot = getAppRoot();
    if (!appRoot) return;

    if (state.route === "login") {
      window.AuthViews.renderLogin(appRoot, appAPI, {
        startupWarning: state.params && state.params.startupWarning ? state.params.startupWarning : "",
      });
      return;
    }
    if (state.route === "auth-error") {
      window.AuthViews.renderAuthError(appRoot, appAPI, state.params.message);
      return;
    }

    if (!state.user) {
      state.route = "login";
      window.AuthViews.renderLogin(appRoot, appAPI);
      return;
    }

    if (!document.getElementById("page-slot")) {
      renderShell();
    } else {
      // Update active nav highlight
      document.querySelectorAll("[data-nav]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.nav === state.route);
      });
    }

    const slot = document.getElementById("page-slot");
    const allowed = ROUTE_PERMISSIONS[state.route];
    if (state.route === "unauthorized" || (allowed && !allowed.includes(state.user.role))) {
      window.AuthViews.renderUnauthorized(slot, appAPI);
      return;
    }

    try {
      switch (state.route) {
        case "student-dashboard": await window.StudentViews.renderDashboard(slot, appAPI); break;
        case "smart-search": await window.StudentViews.renderSmartSearch(slot, appAPI, state.params); break;
        case "ai-assistant": await window.StudentViews.renderAIAssistant(slot, appAPI, state.params); break;
        case "guided-solver": await window.StudentViews.renderGuidedSolver(slot, appAPI); break;
        case "knowledge-base": await window.StudentViews.renderKnowledgeBase(slot, appAPI, state.params); break;
        case "kb-article": await window.StudentViews.renderKBArticle(slot, appAPI, state.params); break;
        case "submit-request": await window.StudentViews.renderSubmitRequest(slot, appAPI, state.params); break;
        case "my-requests": await window.StudentViews.renderMyRequests(slot, appAPI); break;
        case "ticket-detail": await window.StudentViews.renderTicketDetail(slot, appAPI, state.params); break;
        case "notifications": await window.AuthViews.renderNotifications(slot, appAPI); break;
        case "profile": window.AuthViews.renderProfileSettings(slot, appAPI, false); break;
        case "settings": window.AuthViews.renderProfileSettings(slot, appAPI, true); break;

        case "staff-dashboard": await window.StaffViews.renderDashboard(slot, appAPI); break;
        case "staff-queue": await window.StaffViews.renderTicketList(slot, appAPI, "queue"); break;
        case "staff-assigned": await window.StaffViews.renderTicketList(slot, appAPI, "assigned"); break;
        case "staff-resolved": await window.StaffViews.renderTicketList(slot, appAPI, "resolved"); break;
        case "staff-escalations": await window.StaffViews.renderTicketList(slot, appAPI, "escalated"); break;
        case "staff-kb": await window.StaffViews.renderDeptKB(slot, appAPI); break;

        case "admin-dashboard": await window.AdminViews.renderDashboard(slot, appAPI); break;
        case "admin-students": await window.AdminViews.renderUsers(slot, appAPI, "student"); break;
        case "admin-staff": await window.AdminViews.renderUsers(slot, appAPI, "staff"); break;
        case "admin-departments": await window.AdminViews.renderDepartments(slot, appAPI); break;
        case "admin-tickets": await window.AdminViews.renderAllTickets(slot, appAPI); break;
        case "admin-routing": await window.AdminViews.renderRoutingRules(slot, appAPI); break;
        case "admin-kb": await window.AdminViews.renderKBManagement(slot, appAPI); break;
        case "admin-announcements": await window.AdminViews.renderAnnouncements(slot, appAPI); break;
        case "admin-analytics": await window.AdminViews.renderAnalytics(slot, appAPI); break;
        case "admin-activity": await window.AdminViews.renderAuditLogs(slot, appAPI); break;
        case "admin-settings": await window.AdminViews.renderSettings(slot, appAPI); break;
        default:
          navigateDefault();
      }
    } catch (err) {
      if (err.status === 401) {
        state.user = null;
        navigate("auth-error", { message: err.message });
      } else if (err.status === 403) {
        window.AuthViews.renderUnauthorized(slot, appAPI);
      } else {
        slot.innerHTML = `<div class="card"><div class="alert-banner error"><span>${esc(err.message || "Unexpected error loading view.")}</span></div><button type="button" id="uni-view-retry" class="btn btn-primary btn-sm">Retry</button></div>`;
        const retryBtn = slot.querySelector("#uni-view-retry");
        if (retryBtn) retryBtn.addEventListener("click", () => renderCurrentView());
      }
    }
  }

  function navigate(route, params = {}) {
    state.route = route;
    state.params = params || {};
    if (route !== "login" && route !== "auth-error") {
      window.location.hash = `#/${route}`;
    } else {
      window.location.hash = "";
    }
    try {
      window.scrollTo(0, 0);
    } catch (_) {}
    renderCurrentView();
  }

  function navigateDefault() {
    if (!state.user) return navigate("login");
    navigate(defaultRouteFor(state.user.role));
  }

  async function onAuthenticated(user) {
    state.user = user;
    await refreshMe();
    renderShell();
    toast(`Welcome back, ${user.full_name}!`, "success");
    navigateDefault();
  }

  async function logout() {
    clearPoll();
    try {
      await window.UniAPI.post("/api/auth/logout", {});
    } catch (_) {}
    state.user = null;
    state.unreadCount = 0;
    toast("You have been signed out safely.", "success");
    navigate("login");
  }

  const appAPI = {
    state,
    boot,
    navigate,
    navigateDefault,
    onAuthenticated,
    logout,
    refreshMe,
    renderShell,
    updateUnreadCount,
    toast,
    openModal,
    closeModal,
    registerPoll,
  };

  window.UniApp = appAPI;

  function resolveInitialRoute() {
    const hashRoute = (window.location.hash || "").replace(/^#\/?/, "").split("?")[0];
    if (hashRoute && ROUTE_PERMISSIONS[hashRoute]) return hashRoute;
    const pathRoute = (window.location.pathname || "").replace(/^\/+|\/+$/g, "").split("/")[0];
    if (pathRoute && ROUTE_PERMISSIONS[pathRoute]) return pathRoute;
    return defaultRouteFor(state.user.role);
  }

  async function boot(opts = {}) {
    const notifyReady = () => {
      if (opts && typeof opts.onReady === "function") {
        try { opts.onReady(); } catch (_) {}
      }
    };
    if (bootPromise) {
      return bootPromise.finally(notifyReady);
    }
    bootPromise = (async () => {
      const appRoot = getAppRoot();
      try {
        if (!appRoot) {
          notifyReady();
          return;
        }
        const result = await refreshMe(4000);
        if (!result.authenticated) {
          state.route = "login";
          state.params = result.error ? { startupWarning: `Session check skipped: ${result.error}` } : {};
          await renderCurrentView();
          notifyReady();
          return;
        }
        renderShell();
        state.route = resolveInitialRoute();
        // Release full-screen boot loader immediately once the shell/sidebar is painted
        notifyReady();
        await renderCurrentView();
      } catch (err) {
        if (appRoot) {
          appRoot.innerHTML = `
            <div class="status-page">
              <div class="status-card">
                <h2 style="margin:0 0 8px;">Unable to Load UniCare</h2>
                <p class="text-secondary" style="margin:0 0 20px;">${esc((err && err.message) || "An unexpected startup error occurred.")}</p>
                <button type="button" id="uni-boot-retry" class="btn btn-primary">Retry</button>
              </div>
            </div>`;
          const retryBtn = appRoot.querySelector("#uni-boot-retry");
          if (retryBtn) retryBtn.addEventListener("click", () => { bootPromise = null; boot(opts); });
        }
        notifyReady();
      } finally {
        bootPromise = null;
      }
    })();
    return bootPromise;
  }

  if (!hashListenerBound) {
    hashListenerBound = true;
    window.addEventListener("hashchange", () => {
      if (!state.user) return;
      const h = (window.location.hash || "").replace(/^#\/?/, "").split("?")[0];
      if (h && h !== state.route && (ROUTE_PERMISSIONS[h] || h === "unauthorized")) {
        state.route = h;
        state.params = {};
        renderCurrentView();
      }
    });
  }

  if (!window.__UNICARE_MANAGED_BOOT__) {
    boot();
  }
})();

}
export {};
