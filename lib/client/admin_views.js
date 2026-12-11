// Bundled client module: admin_views.js
if (typeof window !== "undefined") {
/* Administrator Portal Views — Dashboard, Users, 12 Departments, All Tickets, Routing Rules, KB, Announcements, Analytics, Audit Logs, Settings */
window.AdminViews = (() => {
  const esc = (s) => window.UniAPI.escapeHtml(s);

  /* ==================== 1. ADMIN DASHBOARD (EXACT CONCEPT MATCH) ==================== */
  async function renderDashboard(container, app) {
    let days = "30";

    async function load() {
      const data = await window.UniAPI.get(`/api/admin/dashboard?days=${days}`);
      const k = data.kpis;

      const deptBars = (data.by_department || []).slice(0, 8).map((d, i) => ({
        label: d.short_name,
        fullLabel: d.name,
        value: d.total,
        color: i % 2 === 0 ? "#243B53" : "#486581",
      }));

      const donutSegs = [
        { label: "Resolved", value: k.resolved, color: "#243B53" },
        { label: "In Progress", value: k.in_progress, color: "#486581" },
        { label: "Pending", value: Math.max(0, k.pending - k.open), color: "#829AB1" },
        { label: "Open", value: k.open, color: "#9FB3C8" },
      ];

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Administration Dashboard</h1>
            <p class="page-subtitle">Platform overview, performance and management across all 12 university departments.</p>
          </div>
          <select id="admin-days" class="select" style="width:auto;min-width:155px;">
            <option value="30" ${days === "30" ? "selected" : ""}>Last 30 Days</option>
            <option value="7" ${days === "7" ? "selected" : ""}>Last 7 Days</option>
            <option value="all" ${days === "all" ? "selected" : ""}>All Time</option>
          </select>
        </div>

        <!-- 4 KPI CARDS (EXACT CONCEPT MATCH) -->
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="icon-box purple">${window.UniArt.icon("users")}</div>
            <div><div class="kpi-value">${k.total_users}</div><div class="kpi-label">Total Users (${k.total_students} Students, ${k.total_staff} Staff)</div></div>
          </div>
          <div class="kpi-card">
            <div class="icon-box indigo">${window.UniArt.icon("tickets")}</div>
            <div><div class="kpi-value">${k.total_tickets}</div><div class="kpi-label">Total Tickets</div></div>
          </div>
          <div class="kpi-card">
            <div class="icon-box amber">${window.UniArt.icon("clock")}</div>
            <div><div class="kpi-value">${k.pending}</div><div class="kpi-label">Pending / Active</div></div>
          </div>
          <div class="kpi-card">
            <div class="icon-box green">${window.UniArt.icon("checkCircle")}</div>
            <div><div class="kpi-value">${k.resolved}</div><div class="kpi-label">Resolved</div></div>
          </div>
        </div>

        <!-- SIDE-BY-SIDE CHARTS (EXACT CONCEPT MATCH) -->
        <div class="grid-2" style="margin-bottom:20px;">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Tickets by Department</h3>
              <button class="btn btn-ghost btn-sm" id="adm-go-depts">All 12 Depts →</button>
            </div>
            ${window.UniCharts.barChart(deptBars, { ariaLabel: "Tickets by Department" })}
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Ticket Status Distribution</h3>
              <button class="btn btn-ghost btn-sm" id="adm-go-analytics">Full Analytics →</button>
            </div>
            ${window.UniCharts.donutChart(donutSegs, k.total_tickets, "Total Tickets")}
          </div>
        </div>

        <!-- PRIORITY & RECENT SYSTEM ACTIVITY -->
        <div class="grid-2">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Priority Distribution</h3>
              <button class="btn btn-ghost btn-sm" id="adm-go-tickets">All Tickets →</button>
            </div>
            ${window.UniCharts.barChart(
              ["Urgent", "High", "Medium", "Low"].map((p) => {
                const found = (data.by_priority || []).find((x) => x.priority === p);
                const colors = { Urgent: "#243B53", High: "#334E68", Medium: "#486581", Low: "#829AB1" };
                return { label: p, fullLabel: `${p} Priority`, value: found ? found.count : 0, color: colors[p] };
              }),
              { height: 205, ariaLabel: "Priority Distribution" }
            )}
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Recent System Activity</h3>
              <button class="btn btn-ghost btn-sm" id="adm-go-logs">Audit Logs →</button>
            </div>
            ${(data.recent_activity || []).slice(0, 6).map((l) => `
              <div style="padding:8px 0;border-bottom:1px solid #F2F4FA;display:flex;justify-content:space-between;gap:10px;font-size:13px;">
                <div>
                  <strong>${esc(l.action)}</strong> <span class="muted">by ${esc(l.actor_name)}</span>
                  ${l.target_id ? `<span class="badge badge-neutral" style="margin-left:6px;">${esc(l.target_id)}</span>` : ""}
                </div>
                <span class="muted" style="font-size:11.5px;white-space:nowrap;">${window.UniAPI.formatDateTime(l.created_at)}</span>
              </div>
            `).join("")}
          </div>
        </div>
      `;

      container.querySelector("#admin-days").addEventListener("change", (e) => { days = e.target.value; load(); });
      container.querySelector("#adm-go-depts").addEventListener("click", () => app.navigate("admin-departments"));
      container.querySelector("#adm-go-analytics").addEventListener("click", () => app.navigate("admin-analytics"));
      container.querySelector("#adm-go-tickets").addEventListener("click", () => app.navigate("admin-tickets"));
      container.querySelector("#adm-go-logs").addEventListener("click", () => app.navigate("admin-activity"));
    }

    await load();
  }

  /* ==================== 2. STUDENT & STAFF USER MANAGEMENT ==================== */
  async function renderUsers(container, app, roleFilter = "student") {
    const isStaff = roleFilter === "staff";
    const { departments } = await window.UniAPI.get("/api/departments");

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${isStaff ? "Department Staff Management" : "Student Management"}</h1>
          <p class="page-subtitle">${isStaff ? "Manage staff accounts and department assignments across all 12 departments." : "View, add, and manage registered university student accounts."}</p>
        </div>
        <button class="btn btn-primary" id="add-user-btn">${window.UniArt.icon("plus")} Add ${isStaff ? "Staff Member" : "Student"}</button>
      </div>

      <div class="card">
        <div class="filter-bar">
          <input id="u-search" class="input" placeholder="Search by name, email${isStaff ? "" : ", student ID"}..." />
          ${isStaff ? `
            <select id="u-dept" class="select">
              <option value="">All 12 Departments</option>
              ${departments.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join("")}
            </select>
          ` : ""}
        </div>
        <div id="u-table"></div>
      </div>
    `;

    async function load() {
      const qs = new URLSearchParams({ role: roleFilter });
      const q = container.querySelector("#u-search").value.trim();
      if (q) qs.set("q", q);
      if (isStaff && container.querySelector("#u-dept").value) {
        qs.set("department_id", container.querySelector("#u-dept").value);
      }
      const { users } = await window.UniAPI.get(`/api/admin/users?${qs.toString()}`);
      const area = container.querySelector("#u-table");
      if (!users.length) {
        area.innerHTML = `<div class="empty-state"><h4>No accounts found</h4></div>`;
        return;
      }
      area.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>${isStaff ? "Department" : "Student ID & Course"}</th>
                <th>${isStaff ? "Assigned Tickets" : "Submitted Tickets"}</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${users.map((u) => `
                <tr>
                  <td><strong>${esc(u.full_name)}</strong><div class="muted" style="font-size:11.5px;">${esc(u.job_title)}</div></td>
                  <td>${esc(u.email)}</td>
                  <td>${isStaff ? esc(u.department_name || "Unassigned") : `${esc(u.student_id || "—")} • ${esc(u.course || "—")} ${u.semester ? `(${esc(u.semester)})` : ""}`}</td>
                  <td><strong>${isStaff ? u.staff_assigned_count : u.student_ticket_count}</strong></td>
                  <td>${u.is_active ? '<span class="badge badge-resolved">Active</span>' : '<span class="badge badge-high">Inactive</span>'}</td>
                  <td>
                    <button class="btn btn-outline btn-sm" data-toggle-uid="${u.id}" data-cur-active="${u.is_active ? 1 : 0}">
                      ${u.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>`;

      area.querySelectorAll("[data-toggle-uid]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const next = btn.dataset.curActive !== "1";
          await window.UniAPI.put(`/api/admin/users/${btn.dataset.toggleUid}`, { is_active: next });
          app.toast(`Account ${next ? "activated" : "deactivated"}.`, "success");
          load();
        });
      });
    }

    container.querySelector("#add-user-btn").addEventListener("click", () => {
      app.openModal(`Add New ${isStaff ? "Department Staff" : "Student"}`, `
        <form id="create-user-form">
          <div class="form-group"><label class="form-label">Full Name *</label><input name="full_name" class="input" required /></div>
          <div class="form-group"><label class="form-label">University Email *</label><input name="email" type="email" class="input" required placeholder="name@unicare.edu" /></div>
          <div class="form-group"><label class="form-label">Initial Password *</label><input name="password" type="text" class="input" value="Demo@123" required minlength="6" /></div>
          ${isStaff ? `
            <div class="form-group">
              <label class="form-label">Assigned Department *</label>
              <select name="department_id" class="select" required>
                ${departments.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group"><label class="form-label">Job Title</label><input name="job_title" class="input" value="Department Support Officer" /></div>
          ` : `
            <div class="grid-2">
              <div class="form-group"><label class="form-label">Student ID</label><input name="student_id" class="input" placeholder="UC2026CS101" /></div>
              <div class="form-group"><label class="form-label">Semester</label><input name="semester" class="input" placeholder="Semester 3" /></div>
            </div>
            <div class="form-group"><label class="form-label">Course</label><input name="course" class="input" placeholder="B.Tech Computer Science" /></div>
          `}
          <button type="submit" class="btn btn-primary btn-block">Create Account</button>
        </form>
      `, (modalEl) => {
        modalEl.querySelector("#create-user-form").addEventListener("submit", async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          try {
            await window.UniAPI.post("/api/admin/users", {
              role: roleFilter,
              full_name: fd.get("full_name"),
              email: fd.get("email"),
              password: fd.get("password"),
              department_id: fd.get("department_id") || null,
              job_title: fd.get("job_title") || "",
              student_id: fd.get("student_id") || "",
              course: fd.get("course") || "",
              semester: fd.get("semester") || "",
            });
            app.closeModal();
            app.toast("User account created in database.", "success");
            load();
          } catch (err) {
            app.toast(err.message, "error");
          }
        });
      });
    });

    container.querySelector("#u-search").addEventListener("input", load);
    if (isStaff) container.querySelector("#u-dept").addEventListener("change", load);
    await load();
  }

  /* ==================== 3. ALL 12 DEPARTMENTS MANAGEMENT ==================== */
  async function renderDepartments(container, app) {
    async function load() {
      const { departments } = await window.UniAPI.get("/api/departments");
      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">University Departments (${departments.length})</h1>
            <p class="page-subtitle">All 12 university support departments, assigned staff, ticket queues, SLAs, and routing rules.</p>
          </div>
        </div>

        <div class="grid-3">
          ${departments.map((d) => `
            <div class="card" style="display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                <div class="icon-box ${esc(d.color_key || "purple")}">${window.UniArt.icon("building")}</div>
                <span class="badge badge-neutral">${esc(d.code)}</span>
              </div>
              <div>
                <h3 style="margin:0;font-size:16px;">${esc(d.name)}</h3>
                <div class="muted" style="font-size:12px;margin-top:2px;">${esc(d.category_group)} • SLA ${d.sla_hours}h</div>
              </div>
              <p class="text-secondary" style="font-size:13px;margin:0;flex:1;">${esc(d.description)}</p>
              <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12px;">
                <span class="badge badge-open">${d.staff_count} Staff</span>
                <span class="badge badge-pending">${d.open_tickets} Open</span>
                <span class="badge badge-resolved">${d.resolved_tickets} Resolved</span>
                <span class="badge badge-neutral">${d.rules_count} Rules</span>
              </div>
              <button class="btn btn-soft btn-sm btn-block" data-dept-detail="${d.id}">Inspect Department & Queue →</button>
            </div>
          `).join("")}
        </div>
      `;

      container.querySelectorAll("[data-dept-detail]").forEach((btn) => {
        btn.addEventListener("click", () => openDepartmentDetail(Number(btn.dataset.deptDetail), load));
      });
    }

    async function openDepartmentDetail(did, onRefresh) {
      const data = await window.UniAPI.get(`/api/departments/${did}`);
      const d = data.department;
      app.openModal(`${d.name} (${d.code})`, `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
          <span class="badge badge-open">Total: ${data.stats.total}</span>
          <span class="badge badge-pending">Open: ${data.stats.open}</span>
          <span class="badge badge-resolved">Resolved: ${data.stats.resolved}</span>
          <span class="badge badge-neutral">SLA: ${d.sla_hours}h</span>
        </div>

        <form id="dept-edit-form" style="margin-bottom:18px;">
          <div class="form-group"><label class="form-label">Contact Email</label><input name="contact_email" class="input" value="${esc(d.contact_email)}" /></div>
          <div class="grid-2">
            <div class="form-group"><label class="form-label">Office Location</label><input name="location" class="input" value="${esc(d.location)}" /></div>
            <div class="form-group"><label class="form-label">Target SLA (Hours)</label><input name="sla_hours" type="number" min="4" max="240" class="input" value="${d.sla_hours}" /></div>
          </div>
          <div class="form-group"><label class="form-label">Description</label><textarea name="description" class="textarea" style="min-height:66px;">${esc(d.description)}</textarea></div>
          <button type="submit" class="btn btn-primary btn-sm">Save Department Info</button>
        </form>

        <h4 style="margin:0 0 8px;">Assigned Staff (${data.staff.length})</h4>
        <div style="margin-bottom:14px;">
          ${data.staff.map((s) => `<div style="font-size:13px;padding:5px 0;"><strong>${esc(s.full_name)}</strong> • ${esc(s.email)} (${esc(s.job_title)})</div>`).join("") || `<p class="muted">No staff assigned.</p>`}
        </div>

        <h4 style="margin:0 0 8px;">Routing Rules (${data.routing_rules.length})</h4>
        <div style="margin-bottom:14px;">
          ${data.routing_rules.map((r) => `<div style="font-size:12.5px;padding:5px 0;"><strong>${esc(r.name)}</strong> (Priority ${r.rule_priority}) — <span class="muted">${esc((r.keywords || []).join(", ") || "Fallback")}</span></div>`).join("")}
        </div>

        <h4 style="margin:0 0 8px;">Recent Department Tickets (${data.tickets.length})</h4>
        ${data.tickets.slice(0, 6).map((t) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid #F2F4FA;font-size:13px;cursor:pointer;" data-modal-tid="${t.id}">
            <span><strong>${esc(t.ticket_code)}</strong> — ${esc(t.title)}</span>
            ${window.UniAPI.statusBadge(t.status)}
          </div>
        `).join("") || `<p class="muted">No tickets yet.</p>`}
      `, (modalEl) => {
        modalEl.querySelector("#dept-edit-form").addEventListener("submit", async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          await window.UniAPI.put(`/api/admin/departments/${did}`, {
            contact_email: fd.get("contact_email"),
            location: fd.get("location"),
            sla_hours: Number(fd.get("sla_hours")),
            description: fd.get("description"),
          });
          app.toast("Department details updated.", "success");
          app.closeModal();
          onRefresh();
        });
        modalEl.querySelectorAll("[data-modal-tid]").forEach((row) => {
          row.addEventListener("click", () => {
            app.closeModal();
            app.navigate("ticket-detail", { ticketId: Number(row.dataset.modalTid) });
          });
        });
      });
    }

    await load();
  }

  /* ==================== 4. ALL TICKETS MANAGEMENT ==================== */
  async function renderAllTickets(container, app) {
    const { departments } = await window.UniAPI.get("/api/departments");
    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">All Support Tickets</h1>
          <p class="page-subtitle">System-wide ticket oversight, department reassignment, and status governance.</p>
        </div>
        <a class="btn btn-outline" href="/api/admin/reports/export" download>${window.UniArt.icon("download")} Export CSV</a>
      </div>

      <div class="card">
        <div class="filter-bar">
          <input id="at-q" class="input" placeholder="Search ticket ID, student, subject..." />
          <select id="at-dept" class="select">
            <option value="">All 12 Departments</option>
            ${departments.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join("")}
          </select>
          <select id="at-status" class="select">
            <option value="All">All Statuses</option>
            <option value="Pending">Pending / Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>
          <select id="at-prio" class="select">
            <option value="All">All Priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
        <div id="at-table"></div>
      </div>
    `;

    async function load() {
      const qs = new URLSearchParams();
      if (container.querySelector("#at-q").value.trim()) qs.set("q", container.querySelector("#at-q").value.trim());
      if (container.querySelector("#at-dept").value) qs.set("department_id", container.querySelector("#at-dept").value);
      if (container.querySelector("#at-status").value !== "All") qs.set("status", container.querySelector("#at-status").value);
      if (container.querySelector("#at-prio").value !== "All") qs.set("priority", container.querySelector("#at-prio").value);

      const { tickets } = await window.UniAPI.get(`/api/tickets?${qs.toString()}`);
      const area = container.querySelector("#at-table");
      if (!tickets.length) {
        area.innerHTML = `<div class="empty-state"><h4>No matching tickets</h4></div>`;
        return;
      }
      area.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Ticket ID</th><th>Subject</th><th>Student</th><th>Department</th><th>Priority</th><th>Status</th><th>Created</th></tr>
            </thead>
            <tbody>
              ${tickets.map((t) => `
                <tr class="clickable" data-tid="${t.id}">
                  <td class="ticket-code-cell">${esc(t.ticket_code)}</td>
                  <td><strong>${esc(t.title)}</strong></td>
                  <td>${esc(t.student_name)}</td>
                  <td>${esc(t.department_short_name)}</td>
                  <td>${window.UniAPI.priorityBadge(t.priority)}</td>
                  <td>${window.UniAPI.statusBadge(t.status)}</td>
                  <td class="text-secondary">${window.UniAPI.formatDate(t.created_at)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>`;
      area.querySelectorAll("[data-tid]").forEach((tr) => {
        tr.addEventListener("click", () => app.navigate("ticket-detail", { ticketId: Number(tr.dataset.tid) }));
      });
    }

    ["#at-q", "#at-dept", "#at-status", "#at-prio"].forEach((sel) => {
      container.querySelector(sel).addEventListener(sel === "#at-q" ? "input" : "change", load);
    });
    await load();
  }

  /* ==================== 5. ROUTING RULES MANAGEMENT + LIVE SIMULATOR ==================== */
  async function renderRoutingRules(container, app) {
    const { departments } = await window.UniAPI.get("/api/departments");

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Intelligent Department Routing Rules</h1>
          <p class="page-subtitle">Configure keyword rules, priority boosts, fallback routing, and test queries live.</p>
        </div>
        <button class="btn btn-primary" id="add-rule-btn">${window.UniArt.icon("plus")} Add Routing Rule</button>
      </div>

      <!-- LIVE ROUTING SIMULATOR -->
      <div class="card" style="margin-bottom:18px;">
        <h3 class="card-title" style="margin-bottom:8px;">Live Routing Simulator</h3>
        <form id="sim-form" style="display:flex;gap:10px;flex-wrap:wrap;">
          <input id="sim-input" class="input" style="flex:1;min-width:240px;" placeholder="Enter a test student request (e.g. 'My hostel room AC stopped working' or 'Need bonafide certificate')..." />
          <button type="submit" class="btn btn-primary btn-sm">Simulate Routing</button>
        </form>
        <div id="sim-result" style="margin-top:12px;"></div>
      </div>

      <div class="card" id="rules-table-card"></div>
    `;

    container.querySelector("#sim-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = container.querySelector("#sim-input").value.trim();
      if (!text) return;
      const { routing: r } = await window.UniAPI.post("/api/routing/preview", { title: text, description: text });
      container.querySelector("#sim-result").innerHTML = `
        <div class="routing-box" style="margin:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div><strong>Routed To: ${esc(r.department_name)}</strong> (${esc(r.department_code)}) • Rule: <em>${esc(r.rule_name)}</em></div>
            <div style="display:flex;gap:6px;">
              <span class="badge ${r.used_fallback ? "badge-pending" : "badge-resolved"}">${Math.round(r.confidence * 100)}% Confidence</span>
              ${window.UniAPI.priorityBadge(r.recommended_priority)}
            </div>
          </div>
          <div class="text-secondary" style="font-size:13px;margin-top:6px;">${esc(r.explanation)}</div>
        </div>`;
    });

    async function load() {
      const { rules } = await window.UniAPI.get("/api/admin/routing-rules");
      const card = container.querySelector("#rules-table-card");
      card.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Rule Name</th><th>Department</th><th>Keywords</th><th>Priority</th><th>State</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${rules.map((r) => `
                <tr>
                  <td><strong>${esc(r.name)}</strong> ${r.is_fallback ? '<span class="badge badge-pending">Fallback</span>' : ""}</td>
                  <td>${esc(r.department_name)}</td>
                  <td class="text-secondary" style="max-width:300px;font-size:12.5px;">${esc((r.keywords || []).join(", ") || "Catches low-confidence queries")}</td>
                  <td><strong>${r.rule_priority}</strong> ${r.priority_boost ? window.UniAPI.priorityBadge(r.priority_boost) : ""}</td>
                  <td>${r.is_active ? '<span class="badge badge-resolved">Active</span>' : '<span class="badge badge-neutral">Paused</span>'}</td>
                  <td style="white-space:nowrap;">
                    <button class="btn btn-outline btn-sm" data-toggle-rule="${r.id}" data-active="${r.is_active}">${r.is_active ? "Pause" : "Enable"}</button>
                    ${!r.is_fallback ? `<button class="btn btn-danger btn-sm" data-del-rule="${r.id}">Delete</button>` : ""}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>`;

      card.querySelectorAll("[data-toggle-rule]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          await window.UniAPI.put(`/api/admin/routing-rules/${btn.dataset.toggleRule}`, { is_active: btn.dataset.active !== "1" });
          app.toast("Routing rule updated.", "success");
          load();
        });
      });
      card.querySelectorAll("[data-del-rule]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          await window.UniAPI.del(`/api/admin/routing-rules/${btn.dataset.delRule}`);
          app.toast("Routing rule deleted.", "success");
          load();
        });
      });
    }

    container.querySelector("#add-rule-btn").addEventListener("click", () => {
      app.openModal("Create Routing Rule", `
        <form id="new-rule-form">
          <div class="form-group"><label class="form-label">Rule Name *</label><input name="name" class="input" required placeholder="e.g. Exam Revaluation Requests" /></div>
          <div class="form-group">
            <label class="form-label">Target Department *</label>
            <select name="department_id" class="select" required>
              ${departments.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Keywords (comma-separated) *</label><input name="keywords" class="input" required placeholder="revaluation, recount, answer script, grade appeal" /></div>
          <div class="grid-2">
            <div class="form-group"><label class="form-label">Rule Weight (1-100)</label><input name="rule_priority" type="number" class="input" value="85" /></div>
            <div class="form-group">
              <label class="form-label">Recommended Priority</label>
              <select name="priority_boost" class="select">
                <option value="Medium">Medium</option><option value="High">High</option><option value="Urgent">Urgent</option><option value="Low">Low</option>
              </select>
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-block">Save Routing Rule</button>
        </form>
      `, (modalEl) => {
        modalEl.querySelector("#new-rule-form").addEventListener("submit", async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          await window.UniAPI.post("/api/admin/routing-rules", {
            name: fd.get("name"),
            department_id: Number(fd.get("department_id")),
            keywords: fd.get("keywords"),
            rule_priority: Number(fd.get("rule_priority")),
            priority_boost: fd.get("priority_boost"),
          });
          app.closeModal();
          app.toast("Routing rule created.", "success");
          load();
        });
      });
    });

    await load();
  }

  /* ==================== 6. KNOWLEDGE BASE MANAGEMENT ==================== */
  async function renderKBManagement(container, app) {
    const { departments } = await window.UniAPI.get("/api/departments");
    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Knowledge Base Management</h1>
          <p class="page-subtitle">Author, verify, and publish official university help guides and FAQs.</p>
        </div>
        <button class="btn btn-primary" id="kb-add-btn">${window.UniArt.icon("plus")} New Verified Article</button>
      </div>
      <div class="card" id="admin-kb-card"></div>
    `;

    function openArticleModal(article = null) {
      app.openModal(article ? "Edit Knowledge Base Article" : "Publish Verified Knowledge Base Article", `
        <form id="kb-crud-form">
          <div class="form-group"><label class="form-label">Article Title *</label><input name="title" class="input" required value="${esc(article ? article.title : "")}" /></div>
          <div class="form-group"><label class="form-label">Short Summary *</label><input name="summary" class="input" required value="${esc(article ? article.summary : "")}" /></div>
          <div class="grid-2">
            <div class="form-group">
              <label class="form-label">Department *</label>
              <select name="department_id" class="select">
                ${departments.map((d) => `<option value="${d.id}" ${article && article.department_id === d.id ? "selected" : ""}>${esc(d.name)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Category</label>
              <select name="category" class="select">
                ${window.StudentViews.SUPPORT_CATEGORIES.map((c) => `<option value="${esc(c.key)}" ${article && article.category === c.key ? "selected" : ""}>${esc(c.title)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-group"><label class="form-label">Verified Guidance Steps / Content *</label><textarea name="content" class="textarea" style="min-height:130px;" required>${esc(article ? article.content : "")}</textarea></div>
          <div class="grid-2">
            <div class="form-group"><label class="form-label">Official Source Reference</label><input name="source_ref" class="input" value="${esc(article ? article.source_ref : "University Official Circular")}" /></div>
            <div class="form-group"><label class="form-label">Tags (comma-separated)</label><input name="tags" class="input" value="${esc(article ? (article.tags || []).join(", ") : "")}" /></div>
          </div>
          <div style="display:flex;gap:16px;margin-bottom:14px;font-size:13.5px;">
            <label><input type="checkbox" name="is_faq" ${article && article.is_faq ? "checked" : ""} /> Featured FAQ</label>
            <label><input type="checkbox" name="is_verified" ${!article || article.is_verified ? "checked" : ""} /> Official Verified</label>
            <label><input type="checkbox" name="is_published" ${!article || article.is_published ? "checked" : ""} /> Published</label>
          </div>
          <button type="submit" class="btn btn-primary btn-block">${article ? "Save Changes" : "Publish Article"}</button>
        </form>
      `, (modalEl) => {
        modalEl.querySelector("#kb-crud-form").addEventListener("submit", async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const payload = {
            title: fd.get("title"),
            summary: fd.get("summary"),
            department_id: Number(fd.get("department_id")),
            category: fd.get("category"),
            content: fd.get("content"),
            source_ref: fd.get("source_ref"),
            tags: fd.get("tags"),
            is_faq: fd.get("is_faq") === "on",
            is_verified: fd.get("is_verified") === "on",
            is_published: fd.get("is_published") === "on",
          };
          if (article) await window.UniAPI.put(`/api/kb/${article.id}`, payload);
          else await window.UniAPI.post("/api/kb", payload);
          app.closeModal();
          app.toast("Knowledge base article saved.", "success");
          load();
        });
      });
    }

    async function load() {
      const { articles } = await window.UniAPI.get("/api/kb?include_unpublished=1");
      const card = container.querySelector("#admin-kb-card");
      card.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Title</th><th>Department</th><th>Views / Helpful</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${articles.map((a) => `
                <tr>
                  <td><strong>${esc(a.title)}</strong><div class="muted" style="font-size:11.5px;">${esc(a.source_ref)}</div></td>
                  <td>${esc(a.department_short_name)}</td>
                  <td>${a.views_count} views • 👍 ${a.helpful_count}</td>
                  <td>
                    ${a.is_published ? '<span class="badge badge-resolved">Published</span>' : '<span class="badge badge-neutral">Draft</span>'}
                    ${a.is_faq ? '<span class="badge badge-open">FAQ</span>' : ""}
                  </td>
                  <td style="white-space:nowrap;">
                    <button class="btn btn-outline btn-sm" data-edit-kb="${a.id}">Edit</button>
                    <button class="btn btn-danger btn-sm" data-del-kb="${a.id}">Delete</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>`;

      card.querySelectorAll("[data-edit-kb]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const found = articles.find((x) => x.id === Number(btn.dataset.editKb));
          if (found) openArticleModal(found);
        });
      });
      card.querySelectorAll("[data-del-kb]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          await window.UniAPI.del(`/api/kb/${btn.dataset.delKb}`);
          app.toast("Article deleted.", "success");
          load();
        });
      });
    }

    container.querySelector("#kb-add-btn").addEventListener("click", () => openArticleModal(null));
    await load();
  }

  /* ==================== 7. ANNOUNCEMENTS MANAGEMENT ==================== */
  async function renderAnnouncements(container, app) {
    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">University Announcements</h1>
          <p class="page-subtitle">Publish important notices to students and department staff with automatic notification alerts.</p>
        </div>
        <button class="btn btn-primary" id="new-ann-btn">${window.UniArt.icon("plus")} Publish Announcement</button>
      </div>
      <div class="card" id="ann-list"></div>
    `;

    async function load() {
      const { announcements } = await window.UniAPI.get("/api/announcements");
      const list = container.querySelector("#ann-list");
      list.innerHTML = announcements.length ? announcements.map((a) => `
        <div class="thread-item" style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;">
          <div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
              <span class="badge ${a.priority === "Urgent" ? "badge-urgent" : a.priority === "Important" ? "badge-medium" : "badge-open"}">${esc(a.priority)}</span>
              <span class="badge badge-neutral">Target: ${esc(a.target_role)}</span>
              ${a.is_pinned ? '<span class="badge badge-progress">Pinned</span>' : ""}
              <strong>${esc(a.title)}</strong>
            </div>
            <div class="text-secondary" style="font-size:13.5px;">${esc(a.body)}</div>
            <div class="muted" style="font-size:12px;margin-top:4px;">Published ${window.UniAPI.formatDateTime(a.created_at)}</div>
          </div>
          <button class="btn btn-danger btn-sm" data-del-ann="${a.id}">Delete</button>
        </div>
      `).join("") : `<div class="empty-state"><h4>No announcements published</h4></div>`;

      list.querySelectorAll("[data-del-ann]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          await window.UniAPI.del(`/api/announcements/${btn.dataset.delAnn}`);
          app.toast("Announcement removed.", "success");
          load();
        });
      });
    }

    container.querySelector("#new-ann-btn").addEventListener("click", () => {
      app.openModal("Publish Campus Announcement", `
        <form id="ann-form">
          <div class="form-group"><label class="form-label">Title *</label><input name="title" class="input" required /></div>
          <div class="form-group"><label class="form-label">Message *</label><textarea name="body" class="textarea" required></textarea></div>
          <div class="grid-2">
            <div class="form-group"><label class="form-label">Audience</label><select name="target_role" class="select"><option value="all">All Users</option><option value="student">Students Only</option><option value="staff">Staff Only</option></select></div>
            <div class="form-group"><label class="form-label">Priority</label><select name="priority" class="select"><option value="Normal">Normal</option><option value="Important">Important</option><option value="Urgent">Urgent</option></select></div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;margin-bottom:14px;font-size:13.5px;"><input type="checkbox" name="is_pinned" checked /> Pin to top of dashboard</label>
          <button type="submit" class="btn btn-primary btn-block">Publish & Notify Users</button>
        </form>
      `, (modalEl) => {
        modalEl.querySelector("#ann-form").addEventListener("submit", async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          await window.UniAPI.post("/api/announcements", {
            title: fd.get("title"),
            body: fd.get("body"),
            target_role: fd.get("target_role"),
            priority: fd.get("priority"),
            is_pinned: fd.get("is_pinned") === "on",
          });
          app.closeModal();
          app.toast("Announcement published & users notified.", "success");
          load();
        });
      });
    });

    await load();
  }

  /* ==================== 8. ANALYTICS & REPORTS ==================== */
  async function renderAnalytics(container) {
    const data = await window.UniAPI.get("/api/admin/dashboard?days=all");
    const k = data.kpis;
    const resRate = k.total_tickets > 0 ? Math.round((k.resolved / k.total_tickets) * 100) : 0;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Analytics & Reports</h1>
          <p class="page-subtitle">Real-time database insights on department resolution performance, trends, and AI self-service.</p>
        </div>
        <a class="btn btn-primary" href="/api/admin/reports/export" download>${window.UniArt.icon("download")} Export Tickets CSV</a>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="icon-box purple">${window.UniArt.icon("chart")}</div><div><div class="kpi-value">${resRate}%</div><div class="kpi-label">Overall Resolution Rate</div></div></div>
        <div class="kpi-card"><div class="icon-box blue">${window.UniArt.icon("bot")}</div><div><div class="kpi-value">${data.ai_stats.total_ai_replies || 0}</div><div class="kpi-label">AI Assistant Replies</div></div></div>
        <div class="kpi-card"><div class="icon-box green">${window.UniArt.icon("thumbUp")}</div><div><div class="kpi-value">${data.ai_stats.helpful || 0}</div><div class="kpi-label">AI Helpful Ratings</div></div></div>
        <div class="kpi-card"><div class="icon-box red">${window.UniArt.icon("alert")}</div><div><div class="kpi-value">${k.escalated}</div><div class="kpi-label">Escalated Tickets</div></div></div>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <h3 class="card-title" style="margin-bottom:12px;">Ticket Volume & Resolution Trend</h3>
        ${window.UniCharts.trendChart(data.trends)}
      </div>

      <div class="card">
        <h3 class="card-title" style="margin-bottom:12px;">All 12 Departments Performance Comparison</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Department</th><th>Code</th><th>Total Tickets</th><th>Active</th><th>Resolved</th><th>High/Urgent</th><th>Resolution %</th></tr>
            </thead>
            <tbody>
              ${(data.by_department || []).map((d) => {
                const pct = d.total > 0 ? Math.round((d.resolved_count / d.total) * 100) : 0;
                return `
                  <tr>
                    <td><strong>${esc(d.name)}</strong></td>
                    <td><span class="badge badge-neutral">${esc(d.code)}</span></td>
                    <td><strong>${d.total}</strong></td>
                    <td>${d.active_count || 0}</td>
                    <td>${d.resolved_count || 0}</td>
                    <td>${d.high_priority_count || 0}</td>
                    <td><span class="badge ${pct >= 50 ? "badge-resolved" : "badge-pending"}">${pct}%</span></td>
                  </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  /* ==================== 9. SYSTEM ACTIVITY LOGS ==================== */
  async function renderAuditLogs(container) {
    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">System Activity & Audit Logs</h1>
          <p class="page-subtitle">Security trail of authentications, ticket routing, reassignments, KB updates, and access events.</p>
        </div>
      </div>
      <div class="card">
        <div class="filter-bar">
          <input id="log-q" class="input" placeholder="Search action, actor, ticket ID..." />
          <select id="log-role" class="select">
            <option value="all">All Roles</option>
            <option value="student">Student</option>
            <option value="staff">Staff</option>
            <option value="admin">Admin</option>
            <option value="anonymous">Anonymous</option>
          </select>
        </div>
        <div id="log-table"></div>
      </div>
    `;

    async function load() {
      const qs = new URLSearchParams();
      if (container.querySelector("#log-q").value.trim()) qs.set("q", container.querySelector("#log-q").value.trim());
      if (container.querySelector("#log-role").value !== "all") qs.set("role", container.querySelector("#log-role").value);
      const { logs } = await window.UniAPI.get(`/api/admin/audit-logs?${qs.toString()}`);
      container.querySelector("#log-table").innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Timestamp</th><th>Action</th><th>Actor</th><th>Role</th><th>Target</th><th>Details</th></tr></thead>
            <tbody>
              ${logs.map((l) => `
                <tr>
                  <td class="text-secondary" style="white-space:nowrap;">${window.UniAPI.formatDateTime(l.created_at)}</td>
                  <td><span class="badge ${l.action.includes("FAILED") || l.action.includes("UNAUTHORIZED") ? "badge-high" : "badge-open"}">${esc(l.action)}</span></td>
                  <td><strong>${esc(l.actor_name)}</strong></td>
                  <td>${esc(l.actor_role)}</td>
                  <td>${esc(l.target_type)} ${esc(l.target_id)}</td>
                  <td class="muted" style="font-size:12px;max-width:260px;overflow:hidden;text-overflow:ellipsis;">${esc(l.details_json)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>`;
    }

    container.querySelector("#log-q").addEventListener("input", load);
    container.querySelector("#log-role").addEventListener("change", load);
    await load();
  }

  /* ==================== 10. ADMIN SETTINGS ==================== */
  async function renderSettings(container, app) {
    const [{ settings, ai_provider }, { departments }] = await Promise.all([
      window.UniAPI.get("/api/admin/settings"),
      window.UniAPI.get("/api/departments"),
    ]);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">System Settings</h1>
          <p class="page-subtitle">Configure routing thresholds, fallback department, AI integration status, and administrator preferences.</p>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:20px;">
        <form class="card" id="sys-settings-form">
          <h3 class="card-title" style="margin-bottom:14px;">Portal & Routing Configuration</h3>
          <div class="form-group">
            <label class="form-label">Routing Confidence Threshold (0.10 – 0.90)</label>
            <input name="routing_confidence_threshold" type="number" step="0.05" min="0.1" max="0.9" class="input" value="${esc(settings.routing_confidence_threshold || "0.35")}" />
            <span class="form-hint">Queries scoring below this threshold route to the fallback department for triage.</span>
          </div>
          <div class="form-group">
            <label class="form-label">Fallback Triage Department</label>
            <select name="fallback_department_code" class="select">
              ${departments.map((d) => `<option value="${esc(d.code)}" ${settings.fallback_department_code === d.code ? "selected" : ""}>${esc(d.name)} (${esc(d.code)})</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Ticket Auto-Refresh Interval (Seconds)</label>
            <input name="ticket_auto_refresh_seconds" type="number" min="5" max="120" class="input" value="${esc(settings.ticket_auto_refresh_seconds || "10")}" />
          </div>
          <button type="submit" class="btn btn-primary">Save Platform Settings</button>
        </form>

        <div class="card">
          <h3 class="card-title" style="margin-bottom:14px;">AI Provider & Security Status</h3>
          <div class="alert-banner info">
            <div>
              <strong>Active AI Mode:</strong> ${esc(ai_provider.label)}<br/>
              <span style="font-size:12.5px;">${ai_provider.external_configured ? "Google Gemini API key detected in server environment; responses remain strictly grounded in verified university KB." : "Running in Verified Knowledge-Base Grounded mode. Add a valid GEMINI_API_KEY in .env.local (local) or Vercel Project Settings → Environment Variables to enable live Google Gemini synthesis."}</span>
            </div>
          </div>
          <div style="font-size:13.5px;display:grid;gap:8px;color:var(--text-secondary);">
            <div>✓ Password Security: <strong>PBKDF2-HMAC-SHA256 (120,000 iterations)</strong></div>
            <div>✓ Session Protection: <strong>HMAC-SHA256 Signed HttpOnly Cookies</strong></div>
            <div>✓ Persistence: <strong>SQLite3 Relational Database (WAL Mode)</strong></div>
            <div>✓ Active University Departments: <strong>${departments.length} / 12</strong></div>
          </div>
        </div>
      </div>

      <div id="admin-personal-profile"></div>
    `;

    container.querySelector("#sys-settings-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await window.UniAPI.put("/api/admin/settings", {
        routing_confidence_threshold: fd.get("routing_confidence_threshold"),
        fallback_department_code: fd.get("fallback_department_code"),
        ticket_auto_refresh_seconds: fd.get("ticket_auto_refresh_seconds"),
      });
      app.toast("System settings saved.", "success");
    });

    window.AuthViews.renderProfileSettings(container.querySelector("#admin-personal-profile"), app, false);
  }

  return {
    renderDashboard,
    renderUsers,
    renderDepartments,
    renderAllTickets,
    renderRoutingRules,
    renderKBManagement,
    renderAnnouncements,
    renderAnalytics,
    renderAuditLogs,
    renderSettings,
  };
})();

}
export {};
