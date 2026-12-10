// Bundled client module: staff_views.js
if (typeof window !== "undefined") {
/* Department Staff Portal Views — Dashboard, Assigned Tickets, Department Queue, Resolved, Escalations, Dept KB */
window.StaffViews = (() => {
  const esc = (s) => window.UniAPI.escapeHtml(s);

  async function renderDashboard(container, app) {
    let days = "all";

    async function load() {
      const data = await window.UniAPI.get(`/api/staff/dashboard?days=${days}`);
      const dept = data.department || { name: app.state.user.department_name || "Department" };
      const k = data.kpis;
      const tickets = data.recent_tickets || [];

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">${esc(dept.name)} Dashboard</h1>
            <p class="page-subtitle">Manage and resolve student support requests efficiently • ${esc(dept.location || "")}</p>
          </div>
          <select id="staff-days-filter" class="select" style="width:auto;min-width:155px;">
            <option value="all" ${days === "all" ? "selected" : ""}>All Time</option>
            <option value="7" ${days === "7" ? "selected" : ""}>Last 7 Days</option>
            <option value="30" ${days === "30" ? "selected" : ""}>Last 30 Days</option>
          </select>
        </div>

        <!-- 4 KPI CARDS (EXACT CONCEPT MATCH) -->
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="icon-box purple">${window.UniArt.icon("tickets")}</div>
            <div><div class="kpi-value">${k.total}</div><div class="kpi-label">Total Requests</div></div>
          </div>
          <div class="kpi-card">
            <div class="icon-box amber">${window.UniArt.icon("clock")}</div>
            <div><div class="kpi-value">${k.pending}</div><div class="kpi-label">Pending</div></div>
          </div>
          <div class="kpi-card">
            <div class="icon-box blue">${window.UniArt.icon("refresh")}</div>
            <div><div class="kpi-value">${k.in_progress}</div><div class="kpi-label">In Progress</div></div>
          </div>
          <div class="kpi-card">
            <div class="icon-box green">${window.UniArt.icon("checkCircle")}</div>
            <div><div class="kpi-value">${k.resolved}</div><div class="kpi-label">Resolved</div></div>
          </div>
        </div>

        <div class="quick-actions">
          <button class="btn btn-soft btn-sm" data-staff-go="staff-assigned">Assigned to Me (${k.assigned_to_me})</button>
          <button class="btn btn-outline btn-sm" data-staff-go="staff-escalations">High Priority / Escalated (${k.high_priority})</button>
          <button class="btn btn-outline btn-sm" data-staff-go="staff-queue">Full Department Queue</button>
          <button class="btn btn-outline btn-sm" data-staff-go="staff-kb">Department Knowledge Base</button>
        </div>

        <!-- RECENT REQUESTS TABLE (EXACT CONCEPT MATCH) -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Recent Requests</h3>
            <button class="btn btn-ghost btn-sm" id="staff-view-all-btn">View All →</button>
          </div>
          ${tickets.length ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Ticket ID</th>
                    <th>Subject</th>
                    <th>Student</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Raised On</th>
                  </tr>
                </thead>
                <tbody>
                  ${tickets.map((t) => `
                    <tr class="clickable" data-tid="${t.id}">
                      <td class="ticket-code-cell">${esc(t.ticket_code)}</td>
                      <td>
                        <strong>${esc(t.title)}</strong>
                        ${t.escalated ? ' <span class="badge badge-urgent" style="margin-left:6px;">Escalated</span>' : ""}
                      </td>
                      <td class="text-secondary">${esc(t.student_name)}</td>
                      <td>${window.UniAPI.priorityBadge(t.priority)}</td>
                      <td>${window.UniAPI.statusBadge(t.status)}</td>
                      <td class="text-secondary">${window.UniAPI.formatDate(t.created_at)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          ` : `<div class="empty-state"><h4>No tickets in this timeframe</h4><p>All clear in ${esc(dept.name)}.</p></div>`}
        </div>
      `;

      container.querySelector("#staff-days-filter").addEventListener("change", (e) => {
        days = e.target.value;
        load();
      });
      container.querySelector("#staff-view-all-btn").addEventListener("click", () => app.navigate("staff-queue"));
      container.querySelectorAll("[data-staff-go]").forEach((btn) => {
        btn.addEventListener("click", () => app.navigate(btn.dataset.staffGo));
      });
      container.querySelectorAll("[data-tid]").forEach((tr) => {
        tr.addEventListener("click", () => app.navigate("ticket-detail", { ticketId: Number(tr.dataset.tid) }));
      });
    }

    await load();
  }

  async function renderTicketList(container, app, scope = "queue") {
    const titles = {
      queue: ["Department Ticket Queue", `All support requests routed to ${app.state.user.department_name || "your department"}.`],
      assigned: ["Assigned Requests", "Tickets directly assigned to you for action and resolution."],
      resolved: ["Resolved Requests", "Completed and closed tickets in your department."],
      escalated: ["Priority & Escalated Tickets", "High-priority and escalated student issues requiring prompt attention."],
    };
    const [heading, sub] = titles[scope] || titles.queue;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${esc(heading)}</h1>
          <p class="page-subtitle">${esc(sub)}</p>
        </div>
        <span class="badge badge-open" style="font-size:13px;padding:7px 14px;">${esc(app.state.user.department_name)}</span>
      </div>

      <div class="card">
        <div class="filter-bar">
          <input id="sq-q" class="input" placeholder="Search by ticket ID, student, subject..." />
          <select id="sq-status" class="select">
            <option value="All">All Statuses</option>
            <option value="Pending">Pending / Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Additional Info Requested">Info Needed</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>
          <select id="sq-prio" class="select">
            <option value="All">All Priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <button class="btn btn-outline btn-sm" id="sq-refresh">Refresh</button>
        </div>
        <div id="sq-table-area"></div>
      </div>
    `;

    async function load() {
      const qs = new URLSearchParams();
      if (scope && scope !== "queue") qs.set("scope", scope);
      const q = container.querySelector("#sq-q").value.trim();
      const st = container.querySelector("#sq-status").value;
      const pr = container.querySelector("#sq-prio").value;
      if (q) qs.set("q", q);
      if (st !== "All") qs.set("status", st);
      if (pr !== "All") qs.set("priority", pr);

      const { tickets } = await window.UniAPI.get(`/api/tickets?${qs.toString()}`);
      const area = container.querySelector("#sq-table-area");
      if (!tickets.length) {
        area.innerHTML = `<div class="empty-state"><h4>No matching requests</h4><p>No tickets match your current department filters.</p></div>`;
        return;
      }
      area.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Ticket ID</th><th>Subject</th><th>Student</th><th>Assigned To</th><th>Priority</th><th>Status</th><th>Raised On</th></tr>
            </thead>
            <tbody>
              ${tickets.map((t) => `
                <tr class="clickable" data-tid="${t.id}">
                  <td class="ticket-code-cell">${esc(t.ticket_code)}</td>
                  <td><strong>${esc(t.title)}</strong></td>
                  <td>${esc(t.student_name)}<div class="muted" style="font-size:11.5px;">${esc(t.student_roll || t.student_email)}</div></td>
                  <td class="text-secondary">${esc(t.assigned_staff_name || "Unassigned")}</td>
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

    container.querySelector("#sq-q").addEventListener("input", load);
    container.querySelector("#sq-status").addEventListener("change", load);
    container.querySelector("#sq-prio").addEventListener("change", load);
    container.querySelector("#sq-refresh").addEventListener("click", load);
    await load();
  }

  async function renderDeptKB(container, app) {
    return window.StudentViews.renderKnowledgeBase(container, app, {
      departmentId: app.state.user.department_id,
    });
  }

  return {
    renderDashboard,
    renderTicketList,
    renderDeptKB,
  };
})();

}
export {};
