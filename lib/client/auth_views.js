// Bundled client module: auth_views.js
if (typeof window !== "undefined") {
/* Authentication, Error, Unauthorized, Shared Profile/Settings & Notifications Views */
window.AuthViews = (() => {
  const esc = (s) => window.UniAPI.escapeHtml(s);

  const DEMO_ACCOUNTS = {
    student: {
      roleLabel: "Student Demo Account",
      btnLabel: "Login as Student",
      email: "student@unicare.edu",
      password: "Demo@123",
      desc: "Ananya Sharma • B.Tech Computer Science",
      icon: "user",
    },
    staff: {
      roleLabel: "Department Staff Demo Account",
      btnLabel: "Login as Department Staff",
      email: "staff@unicare.edu",
      password: "Demo@123",
      desc: "Rakesh Kumar • Finance & Accounts Dept.",
      icon: "users",
    },
    admin: {
      roleLabel: "Administrator Demo Account",
      btnLabel: "Login as Admin",
      email: "admin@unicare.edu",
      password: "Demo@123",
      desc: "Dr. Meera Nair • System Administrator",
      icon: "shield",
    },
  };

  function renderLogin(container, app, opts = {}) {
    let selectedDemo = "student";
    let showPw = false;
    const startupWarning = opts.startupWarning || "";

    function draw(errorMsg = "") {
      const demo = DEMO_ACCOUNTS[selectedDemo];
      const bannerHtml = errorMsg
        ? `<div class="alert-banner error">${window.UniArt.icon("alert")}<span>${esc(errorMsg)}</span></div>`
        : startupWarning
        ? `<div class="alert-banner info" style="justify-content:space-between;align-items:center;"><span>${esc(startupWarning)}</span><button type="button" id="retry-session-btn" class="btn btn-outline btn-sm">Retry</button></div>`
        : "";
      container.innerHTML = `
        <div class="login-page">
          <div class="login-wave-bg">${window.UniArt.loginWaveBackdrop()}</div>

          <div class="login-shell">
            <!-- LEFT DARK NAVY HERO SECTION -->
            <section class="login-hero">
              <div>
                <div class="login-brand-row">
                  ${window.UniArt.logoSvg(42, "light")}
                  <div>
                    <div class="login-brand-name">UniCare</div>
                    <div class="login-brand-tag">AI-Powered Campus Support Portal</div>
                  </div>
                </div>

                <h1 class="login-headline">
                  One Portal. Every Student Need.
                  <span class="accent">Faster Support.</span>
                </h1>
                <p class="login-desc">
                  Get instant verified answers, troubleshoot issues step-by-step, track your support tickets in real time, and connect with all 12 university departments.
                </p>

                <div class="login-mid-grid">
                  <div class="login-feature-list">
                    <div class="login-feature-pill">
                      <div class="login-feature-pill-icon">${window.UniArt.icon("sparkles")}</div>
                      <div>
                        <div class="login-feature-pill-title">AI-Powered Instant Assistance</div>
                        <div class="login-feature-pill-sub">Verified answers grounded in university policy</div>
                      </div>
                    </div>
                    <div class="login-feature-pill">
                      <div class="login-feature-pill-icon">${window.UniArt.icon("routing")}</div>
                      <div>
                        <div class="login-feature-pill-title">Intelligent Department Routing</div>
                        <div class="login-feature-pill-sub">Auto-assigned across all 12 campus departments</div>
                      </div>
                    </div>
                    <div class="login-feature-pill">
                      <div class="login-feature-pill-icon">${window.UniArt.icon("layers")}</div>
                      <div>
                        <div class="login-feature-pill-title">Real-Time Ticket Tracking</div>
                        <div class="login-feature-pill-sub">Live status timelines & instant notifications</div>
                      </div>
                    </div>
                  </div>

                  <div class="login-robot-stage">
                    ${window.UniArt.aiRobotIllustration()}
                  </div>
                </div>
              </div>

              <div class="login-campus-bottom">
                ${window.UniArt.campusIllustration()}
              </div>
            </section>

            <!-- RIGHT CLOUD-WHITE LOGIN CARD -->
            <section class="login-card" aria-label="Sign in to UniCare">
              <div class="login-card-badge">${window.UniArt.icon("shield")} University Single Sign-On</div>
              <h2 class="login-card-title">Welcome to UniCare</h2>
              <p class="login-card-sub">Sign in with your official university email to access your portal</p>

              <div id="login-error-slot">
                ${bannerHtml}
              </div>

              <form id="login-form" novalidate>
                <div class="form-group">
                  <label class="form-label" for="login-email">University Email</label>
                  <div class="input-icon-wrap">
                    <span class="input-lead">${window.UniArt.icon("mail")}</span>
                    <input id="login-email" type="email" class="input" placeholder="name@unicare.edu" required autocomplete="username" />
                  </div>
                </div>

                <div class="form-group">
                  <div class="form-label-row">
                    <label class="form-label" for="login-password">Password</label>
                    <button type="button" id="forgot-pw-btn" class="forgot-link">Forgot Password?</button>
                  </div>
                  <div class="input-icon-wrap">
                    <span class="input-lead">${window.UniArt.icon("lock")}</span>
                    <input id="login-password" type="${showPw ? "text" : "password"}" class="input has-trail" placeholder="Enter your password" required autocomplete="current-password" />
                    <button type="button" id="toggle-pw-btn" class="input-trail-btn" aria-label="Toggle password visibility">
                      ${window.UniArt.icon(showPw ? "eyeOff" : "eye")}
                    </button>
                  </div>
                </div>

                <button type="submit" id="login-submit-btn" class="btn btn-primary btn-block btn-lg" style="margin-top:6px;">
                  Sign In
                </button>
              </form>

              <div class="login-divider">Select Role Demo Access</div>

              <div class="demo-role-tabs" role="tablist">
                ${["student", "staff", "admin"].map((rk) => {
                  const labels = { student: "Student", staff: "Department Staff", admin: "Admin" };
                  return `
                    <button type="button" class="demo-role-tab ${selectedDemo === rk ? "active" : ""}" data-demo-role="${rk}">
                      ${window.UniArt.icon(DEMO_ACCOUNTS[rk].icon)}
                      <span>${labels[rk]}</span>
                    </button>`;
                }).join("")}
              </div>

              <div class="demo-cred-box">
                <div class="demo-cred-head">
                  <div class="demo-cred-icon">${window.UniArt.icon(demo.icon)}</div>
                  <div>
                    <div class="demo-cred-title">${esc(demo.roleLabel)}</div>
                    <div class="demo-cred-meta">
                      Email: <span>${esc(demo.email)}</span> &nbsp;|&nbsp; Password: <span>${esc(demo.password)}</span>
                    </div>
                  </div>
                </div>
                <button type="button" id="demo-login-btn" class="btn btn-light-blue btn-block">
                  ${esc(demo.btnLabel)}
                </button>
              </div>

              <div class="login-support-footer">
                Having trouble signing in? <button type="button" id="contact-support-btn">Contact Support</button>
              </div>
            </section>
          </div>
        </div>
      `;

      const emailEl = container.querySelector("#login-email");
      const pwEl = container.querySelector("#login-password");
      const errSlot = container.querySelector("#login-error-slot");

      async function doLogin(email, password) {
        const submitBtn = container.querySelector("#login-submit-btn");
        const demoBtn = container.querySelector("#demo-login-btn");
        errSlot.innerHTML = "";
        submitBtn.disabled = true;
        demoBtn.disabled = true;
        submitBtn.textContent = "Signing in...";
        try {
          const res = await window.UniAPI.post("/api/auth/login", { email, password });
          app.onAuthenticated(res.user);
        } catch (err) {
          errSlot.innerHTML = `<div class="alert-banner error">${window.UniArt.icon("alert")}<span>${esc(err.message)}</span></div>`;
          submitBtn.disabled = false;
          demoBtn.disabled = false;
          submitBtn.textContent = "Sign In";
        }
      }

      container.querySelector("#login-form").addEventListener("submit", (e) => {
        e.preventDefault();
        doLogin(emailEl.value.trim(), pwEl.value);
      });

      container.querySelector("#toggle-pw-btn").addEventListener("click", () => {
        showPw = !showPw;
        pwEl.type = showPw ? "text" : "password";
        container.querySelector("#toggle-pw-btn").innerHTML = window.UniArt.icon(showPw ? "eyeOff" : "eye");
      });

      container.querySelectorAll("[data-demo-role]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedDemo = btn.dataset.demoRole;
          draw();
        });
      });

      const retrySessionBtn = container.querySelector("#retry-session-btn");
      if (retrySessionBtn) {
        retrySessionBtn.addEventListener("click", () => {
          retrySessionBtn.disabled = true;
          retrySessionBtn.textContent = "Checking...";
          app.boot();
        });
      }

      container.querySelector("#demo-login-btn").addEventListener("click", () => {
        emailEl.value = demo.email;
        pwEl.value = demo.password;
        doLogin(demo.email, demo.password);
      });

      const forgotBtn = container.querySelector("#forgot-pw-btn");
      if (forgotBtn) {
        forgotBtn.addEventListener("click", () => {
          app.openModal("Reset University Password", `
            <p class="text-secondary" style="margin-top:0;font-size:14px;">
              To reset your UniCare university password securely:
            </p>
            <ol style="padding-left:20px;font-size:13.5px;color:var(--text-primary);line-height:1.6;">
              <li>Visit the University Identity Portal with your registered campus mobile OTP.</li>
              <li>If your account is locked after multiple attempts, wait 15 minutes or contact IT & Technical Support at <strong>itsupport@unicare.edu</strong>.</li>
              <li>For demo testing, select Student, Department Staff, or Admin above and sign in with password <strong>Demo@123</strong>.</li>
            </ol>
            <button type="button" class="btn btn-primary btn-block" id="close-forgot-modal">Got It</button>
          `, (m) => {
            m.querySelector("#close-forgot-modal").addEventListener("click", () => app.closeModal());
          });
        });
      }

      const contactBtn = container.querySelector("#contact-support-btn");
      if (contactBtn) {
        contactBtn.addEventListener("click", () => {
          app.openModal("Contact UniCare Campus Support", `
            <p class="text-secondary" style="margin-top:0;font-size:14px;">
              Need direct login or campus helpdesk assistance? Reach our primary support desks:
            </p>
            <div style="display:grid;gap:10px;margin-bottom:16px;font-size:13.5px;">
              <div class="thread-item" style="margin:0;"><strong>IT & Technical Support</strong><div class="text-secondary">itsupport@unicare.edu • Tech Centre, Room 102</div></div>
              <div class="thread-item" style="margin:0;"><strong>Registrar & Administrative Services</strong><div class="text-secondary">registrar@unicare.edu • Main Admin Block, Window 2</div></div>
              <div class="thread-item" style="margin:0;"><strong>Student Wellbeing & Counselling</strong><div class="text-secondary">wellbeing@unicare.edu • Wellness Centre, North Lawn</div></div>
            </div>
            <button type="button" class="btn btn-primary btn-block" id="close-contact-modal">Close</button>
          `, (m) => {
            m.querySelector("#close-contact-modal").addEventListener("click", () => app.closeModal());
          });
        });
      }
    }

    draw();
  }

  function renderAuthError(container, app, message = "") {
    container.innerHTML = `
      <div class="status-page">
        <div class="status-card">
          <div class="icon-box red" style="width:58px;height:58px;margin:0 auto 16px;">${window.UniArt.icon("alert")}</div>
          <h2 style="margin:0 0 8px;">Authentication Error</h2>
          <p class="text-secondary" style="margin:0 0 22px;">
            ${esc(message || "Your session could not be verified or has expired. Please sign in again with your university account.")}
          </p>
          <button class="btn btn-primary" id="back-to-login-btn">Return to Login</button>
        </div>
      </div>`;
    container.querySelector("#back-to-login-btn").addEventListener("click", () => app.navigate("login"));
  }

  function renderUnauthorized(container, app) {
    container.innerHTML = `
      <div class="card" style="max-width:560px;margin:40px auto;text-align:center;padding:38px;">
        <div class="icon-box amber" style="width:58px;height:58px;margin:0 auto 16px;">${window.UniArt.icon("shield")}</div>
        <h2 style="margin:0 0 8px;">Unauthorized Access</h2>
        <p class="text-secondary" style="margin:0 0 22px;">
          Your current role (<strong>${esc(app.state.user ? app.state.user.role : "guest")}</strong>) does not have permission to access this resource. This attempt has been logged for campus security.
        </p>
        <button class="btn btn-primary" id="go-home-btn">Go to My Dashboard</button>
      </div>`;
    container.querySelector("#go-home-btn").addEventListener("click", () => app.navigateDefault());
  }

  async function renderNotifications(container, app) {
    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Notification Center</h1>
          <p class="page-subtitle">Stay updated on ticket assignments, staff replies, resolutions, and university announcements.</p>
        </div>
        <button class="btn btn-outline" id="mark-all-read-btn">Mark All as Read</button>
      </div>
      <div class="card" id="notif-list-card"><p class="muted">Loading notifications...</p></div>
    `;

    async function load() {
      const data = await window.UniAPI.get("/api/notifications");
      app.updateUnreadCount(data.unread_count);
      const list = data.notifications || [];
      const card = container.querySelector("#notif-list-card");
      if (!list.length) {
        card.innerHTML = `<div class="empty-state"><h4>All caught up!</h4><p>You have no notifications right now.</p></div>`;
        return;
      }
      card.innerHTML = list.map((n) => `
        <div class="thread-item ${n.is_read ? "" : "staff"}" style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;">
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap;">
              ${!n.is_read ? '<span class="badge badge-open">Unread</span>' : '<span class="badge badge-neutral">Read</span>'}
              <strong>${esc(n.title)}</strong>
              <span class="muted" style="font-size:12px;">${window.UniAPI.formatDateTime(n.created_at)}</span>
            </div>
            <div class="text-secondary" style="font-size:13.5px;">${esc(n.message)}</div>
          </div>
          <div style="display:flex;gap:8px;flex-shrink:0;">
            ${n.link_type === "ticket" && n.link_id ? `<button class="btn btn-soft btn-sm" data-open-ticket="${esc(n.link_id)}" data-notif-id="${n.id}">View Ticket</button>` : ""}
            ${!n.is_read ? `<button class="btn btn-outline btn-sm" data-read-id="${n.id}">Mark Read</button>` : ""}
          </div>
        </div>
      `).join("");

      card.querySelectorAll("[data-read-id]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          await window.UniAPI.put(`/api/notifications/${btn.dataset.readId}/read`, {});
          load();
        });
      });
      card.querySelectorAll("[data-open-ticket]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          await window.UniAPI.put(`/api/notifications/${btn.dataset.notifId}/read`, {});
          app.refreshMe();
          app.navigate("ticket-detail", { ticketId: Number(btn.dataset.openTicket) });
        });
      });
    }

    container.querySelector("#mark-all-read-btn").addEventListener("click", async () => {
      await window.UniAPI.put("/api/notifications/read-all", {});
      app.toast("All notifications marked as read.", "success");
      load();
    });

    await load();
  }

  function renderProfileSettings(container, app, focusSettings = false) {
    const u = app.state.user;
    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${focusSettings ? "Account Settings" : "My Profile & Settings"}</h1>
          <p class="page-subtitle">Manage your university profile information, notification preferences, and account security.</p>
        </div>
        <button class="btn btn-danger" id="profile-logout-btn">${window.UniArt.icon("logout")} Sign Out</button>
      </div>

      <div class="grid-2">
        <div class="card">
          <div style="display:flex;align-items:center;gap:14px;margin-bottom:20px;">
            <div class="avatar" style="width:58px;height:58px;font-size:20px;">${esc(u.initials)}</div>
            <div>
              <h3 style="margin:0;">${esc(u.full_name)}</h3>
              <div class="text-secondary" style="font-size:13.5px;">${esc(u.email)}</div>
              <div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;">
                <span class="badge badge-open">${esc(u.role.toUpperCase())}</span>
                ${u.department_name ? `<span class="badge badge-progress">${esc(u.department_name)}</span>` : ""}
                ${u.student_id ? `<span class="badge badge-neutral">ID: ${esc(u.student_id)}</span>` : ""}
              </div>
            </div>
          </div>

          <form id="profile-form">
            <div class="form-group">
              <label class="form-label">Full Name</label>
              <input class="input" name="full_name" value="${esc(u.full_name)}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Phone Number</label>
              <input class="input" name="phone" value="${esc(u.phone)}" placeholder="+91 98765 43210" />
            </div>
            ${u.role === "student" ? `
              <div class="grid-2">
                <div class="form-group">
                  <label class="form-label">Course / Program</label>
                  <input class="input" name="course" value="${esc(u.course)}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Semester</label>
                  <input class="input" name="semester" value="${esc(u.semester)}" />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Academic Department</label>
                <input class="input" value="${esc(u.academic_department || 'General')}" disabled />
              </div>
            ` : ""}
            <div class="form-group" style="margin-top:10px;">
              <label class="form-label">Notification Preferences</label>
              <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;margin-top:4px;">
                <input type="checkbox" name="notify_inapp" ${u.notify_inapp ? "checked" : ""} /> In-app real-time portal notifications
              </label>
              <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;margin-top:4px;">
                <input type="checkbox" name="notify_email" ${u.notify_email ? "checked" : ""} /> University email status updates
              </label>
            </div>
            <button type="submit" class="btn btn-primary">Save Profile Changes</button>
          </form>
        </div>

        <div class="card">
          <h3 class="card-title" style="margin-bottom:14px;">Security & Password</h3>
          <p class="text-secondary" style="font-size:13.5px;margin-top:0;">
            Passwords are encrypted with salted PBKDF2-HMAC-SHA256 hashing. Update your password below anytime.
          </p>
          <form id="pw-form">
            <div class="form-group">
              <label class="form-label">Current Password</label>
              <input type="password" class="input" name="current_password" required />
            </div>
            <div class="form-group">
              <label class="form-label">New Password</label>
              <input type="password" class="input" name="new_password" minlength="6" required />
            </div>
            <div class="form-group">
              <label class="form-label">Confirm New Password</label>
              <input type="password" class="input" name="confirm_password" minlength="6" required />
            </div>
            <button type="submit" class="btn btn-outline-purple">Update Password</button>
          </form>
        </div>
      </div>
    `;

    container.querySelector("#profile-logout-btn").addEventListener("click", () => app.logout());

    container.querySelector("#profile-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        const res = await window.UniAPI.put("/api/profile", {
          full_name: fd.get("full_name"),
          phone: fd.get("phone"),
          course: fd.get("course") || u.course,
          semester: fd.get("semester") || u.semester,
          notify_inapp: fd.get("notify_inapp") === "on",
          notify_email: fd.get("notify_email") === "on",
        });
        app.state.user = res.user;
        app.renderShell();
        app.toast("Profile updated successfully.", "success");
      } catch (err) {
        app.toast(err.message, "error");
      }
    });

    container.querySelector("#pw-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      if (fd.get("new_password") !== fd.get("confirm_password")) {
        app.toast("New passwords do not match.", "error");
        return;
      }
      try {
        await window.UniAPI.post("/api/profile/password", {
          current_password: fd.get("current_password"),
          new_password: fd.get("new_password"),
        });
        e.target.reset();
        app.toast("Password updated securely.", "success");
      } catch (err) {
        app.toast(err.message, "error");
      }
    });
  }

  return {
    renderLogin,
    renderAuthError,
    renderUnauthorized,
    renderNotifications,
    renderProfileSettings,
  };
})();

}
export {};
