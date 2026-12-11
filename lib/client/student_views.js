// Bundled client module: student_views.js
if (typeof window !== "undefined") {
/* Student Portal Views — Dashboard, Smart Search, AI Assistant, Guided Solver, KB, Tickets & Live Tracking */
window.StudentViews = (() => {
  const esc = (s) => window.UniAPI.escapeHtml(s);

  const SUPPORT_CATEGORIES = [
    { key: "Academic Support", title: "Academic Support", desc: "Attendance, marks, results, timetable, syllabus and more", icon: "book", color: "purple" },
    { key: "IT & Technical Support", title: "IT & Technical Support", desc: "Login issues, password reset, portal errors and more", icon: "monitor", color: "blue" },
    { key: "Financial Aid", title: "Financial Aid", desc: "Fee payments, receipts, scholarships and more", icon: "wallet", color: "green" },
    { key: "Student Wellbeing", title: "Student Wellbeing", desc: "Counselling, stress support, wellbeing resources and more", icon: "heart", color: "pink" },
    { key: "Hostel & Campus Facilities", title: "Hostel & Campus Facilities", desc: "Hostel, accommodation, transport, campus facilities and more", icon: "home", color: "amber" },
    { key: "Administrative Services", title: "Administrative Services", desc: "Certificates, ID cards, bonafide, records and more", icon: "fileText", color: "indigo" },
  ];

  const TIMELINE_STAGES = [
    "Open",
    "Assigned",
    "Acknowledged",
    "In Progress",
    "Additional Info Requested",
    "Resolved",
    "Closed",
  ];

  /* ==================== 1. STUDENT HOME DASHBOARD (MIDNIGHT BLUE REFERENCE) ==================== */
  async function renderDashboard(container, app) {
    const u = app.state.user;
    const firstName = (u.full_name || "Student").split(" ")[0];
    container.innerHTML = `<div class="card"><p class="muted">Loading your dashboard...</p></div>`;
    const data = await window.UniAPI.get("/api/student/dashboard");
    const k = data.kpis;

    container.innerHTML = `
      <!-- GREETING BANNER WITH CAMPUS BUILDING BACKGROUND & FLOWING WAVES -->
      <section class="greeting-banner">
        <div class="greeting-banner-art">${window.UniArt.greetingBannerArt()}</div>
        <div class="greeting-banner-content">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <span class="badge badge-open">Student Support Portal</span>
            ${u.student_id ? `<span class="badge badge-neutral">${esc(u.student_id)} • ${esc(u.course)}${u.semester ? ` (${esc(u.semester)})` : ""}</span>` : ""}
          </div>
          <h1 class="page-title" style="margin:0;">Welcome back, ${esc(firstName)}!</h1>
          <p class="page-subtitle" style="margin-top:4px;">Your centralized university hub for instant AI answers, guided troubleshooting, and 12-department support.</p>
        </div>
        <div class="greeting-banner-actions">
          <button class="btn btn-outline" id="dash-search-btn">${window.UniArt.icon("search")} Smart Search</button>
          <button class="btn btn-primary" id="dash-submit-btn">${window.UniArt.icon("plus")} Submit Request</button>
        </div>
      </section>

      <!-- MAIN SPLIT ROW: LARGE NAVY AI HERO CARD (LEFT) + QUICK ACTIONS PANEL (RIGHT) -->
      <div class="dash-hero-row">
        <section class="ai-hero-card">
          <div class="ai-hero-wave">${window.UniArt.aiHeroWave()}</div>
          <div class="ai-hero-left">
            <div class="ai-hero-pill">${window.UniArt.icon("sparkles")} UniCare AI Assistant</div>
            <h2>Instant Campus Answers,<br/>Powered by AI</h2>
            <p>Ask anything about fees, hall tickets, portal login, hostel rooms, or certificates — grounded in verified university guidance.</p>
            <form class="hero-search-bar" id="hero-search-form">
              <span class="muted">${window.UniArt.icon("search")}</span>
              <input type="text" id="hero-search-input" placeholder='Ask e.g. "How to get my hall ticket?"' />
              <button type="submit" class="btn btn-primary btn-sm">Ask AI</button>
            </form>
            <div class="ai-hero-chips">
              <button type="button" class="ai-hero-chip" data-ai-chip="My fee payment was successful but the portal shows pending.">Fee payment pending</button>
              <button type="button" class="ai-hero-chip" data-ai-chip="How can I apply for a bonafide certificate?">Bonafide certificate</button>
              <button type="button" class="ai-hero-chip" data-ai-chip="I cannot log in to my student account.">Portal login help</button>
            </div>
          </div>
          <div class="ai-hero-robot">${window.UniArt.aiRobotIllustration()}</div>
        </section>

        <aside class="quick-panel">
          <div class="card-header" style="margin-bottom:12px;">
            <h3 class="card-title">Quick Actions</h3>
            <span class="badge badge-open">5 Tools</span>
          </div>
          <div class="quick-action-list">
            <button type="button" class="quick-action-item" data-go="ai-assistant">
              <span class="quick-action-icon">${window.UniArt.icon("bot")}</span>
              <span class="quick-action-text">
                <div class="quick-action-title">AI Support Assistant</div>
                <div class="quick-action-sub">Chat with UniCare AI for instant steps</div>
              </span>
              <span class="muted">${window.UniArt.icon("chevronRight")}</span>
            </button>
            <button type="button" class="quick-action-item" data-go="guided-solver">
              <span class="quick-action-icon">${window.UniArt.icon("solver")}</span>
              <span class="quick-action-text">
                <div class="quick-action-title">Guided Problem Solver</div>
                <div class="quick-action-sub">Step-by-step interactive troubleshooting</div>
              </span>
              <span class="muted">${window.UniArt.icon("chevronRight")}</span>
            </button>
            <button type="button" class="quick-action-item" data-go="knowledge-base">
              <span class="quick-action-icon">${window.UniArt.icon("book")}</span>
              <span class="quick-action-text">
                <div class="quick-action-title">Knowledge Base & FAQs</div>
                <div class="quick-action-sub">Browse verified university guides</div>
              </span>
              <span class="muted">${window.UniArt.icon("chevronRight")}</span>
            </button>
            <button type="button" class="quick-action-item" data-go="submit-request">
              <span class="quick-action-icon">${window.UniArt.icon("submit")}</span>
              <span class="quick-action-text">
                <div class="quick-action-title">Submit Support Request</div>
                <div class="quick-action-sub">Auto-routed to 12 campus departments</div>
              </span>
              <span class="muted">${window.UniArt.icon("chevronRight")}</span>
            </button>
            <button type="button" class="quick-action-item" data-go="my-requests">
              <span class="quick-action-icon">${window.UniArt.icon("tickets")}</span>
              <span class="quick-action-text">
                <div class="quick-action-title">Track My Requests</div>
                <div class="quick-action-sub">View live ticket status & replies</div>
              </span>
              <span class="muted">${window.UniArt.icon("chevronRight")}</span>
            </button>
          </div>
        </aside>
      </div>

      <!-- FOUR REQUEST STATISTIC CARDS -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="icon-box navy-solid">${window.UniArt.icon("tickets")}</div>
          <div><div class="kpi-value">${k.total}</div><div class="kpi-label">Total Requests</div></div>
        </div>
        <div class="kpi-card">
          <div class="icon-box steel">${window.UniArt.icon("clock")}</div>
          <div><div class="kpi-value">${k.open}</div><div class="kpi-label">Open / Assigned</div></div>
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

      <!-- RECENT REQUESTS PANEL (LEFT) + CAMPUS UPDATES PANEL (RIGHT) -->
      <div class="grid-split">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Recent Requests</h3>
            <button class="btn btn-ghost btn-sm" id="dash-view-reqs">View All →</button>
          </div>
          ${data.recent_tickets.length ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>Ticket ID</th><th>Subject</th><th>Department</th><th>Status</th></tr>
                </thead>
                <tbody>
                  ${data.recent_tickets.map((t) => `
                    <tr class="clickable" data-tid="${t.id}">
                      <td class="ticket-code-cell">${esc(t.ticket_code)}</td>
                      <td><strong>${esc(t.title)}</strong></td>
                      <td class="text-secondary">${esc(t.department_short_name)}</td>
                      <td>${window.UniAPI.statusBadge(t.status)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          ` : `<div class="empty-state"><h4>No requests yet</h4><p>Ask UniCare AI or submit your first support request.</p></div>`}
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Campus Updates</h3>
            <button class="btn btn-ghost btn-sm" id="dash-faq-all">All Guides →</button>
          </div>

          ${data.announcements.length ? data.announcements.map((an) => `
            <div style="padding:11px 13px;border-radius:12px;background:var(--cloud-white);border:1px solid var(--border-subtle);margin-bottom:10px;">
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;flex-wrap:wrap;">
                <span class="badge ${an.priority === "Urgent" ? "badge-urgent" : an.priority === "Important" ? "badge-open" : "badge-neutral"}">${esc(an.priority)}</span>
                <strong style="font-size:13.5px;color:var(--navy-800);">${esc(an.title)}</strong>
              </div>
              <div class="text-secondary" style="font-size:12.5px;">${esc(an.body)}</div>
            </div>
          `).join("") : ""}

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border-subtle);">
            <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:var(--steel-500);margin-bottom:8px;">Popular Verified FAQs</div>
            ${data.popular_faqs.slice(0, 3).map((a) => `
              <div style="padding:8px 0;border-bottom:1px solid #E9EFF5;cursor:pointer;" data-kb-slug="${esc(a.slug)}">
                <div style="font-weight:700;font-size:13.5px;color:var(--navy-800);">${esc(a.title)}</div>
                <div class="muted" style="font-size:12px;">${esc(a.department_name)} • Verified Guide</div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>

      <!-- SUPPORT BY CATEGORY -->
      <div class="section-title">
        <span>Browse Support By Category</span>
        <button class="btn btn-ghost btn-sm" id="view-all-kb-btn">Full Knowledge Base →</button>
      </div>
      <div class="category-grid">
        ${SUPPORT_CATEGORIES.map((c) => `
          <button type="button" class="category-card" data-cat-key="${esc(c.key)}">
            <div class="icon-box navy">${window.UniArt.icon(c.icon)}</div>
            <div class="category-card-body">
              <div class="category-card-title">${esc(c.title)}</div>
              <div class="category-card-desc">${esc(c.desc)}</div>
            </div>
            <div class="category-card-chevron">${window.UniArt.icon("chevronRight")}</div>
          </button>
        `).join("")}
      </div>
    `;

    container.querySelector("#dash-search-btn").addEventListener("click", () => app.navigate("smart-search"));
    container.querySelector("#dash-submit-btn").addEventListener("click", () => app.navigate("submit-request"));
    container.querySelector("#view-all-kb-btn").addEventListener("click", () => app.navigate("knowledge-base"));
    container.querySelector("#dash-view-reqs").addEventListener("click", () => app.navigate("my-requests"));
    container.querySelector("#dash-faq-all").addEventListener("click", () => app.navigate("knowledge-base", { faqOnly: true }));

    container.querySelector("#hero-search-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const q = container.querySelector("#hero-search-input").value.trim();
      if (q) app.navigate("ai-assistant", { initialPrompt: q });
      else app.navigate("ai-assistant");
    });

    container.querySelectorAll("[data-ai-chip]").forEach((btn) => {
      btn.addEventListener("click", () => app.navigate("ai-assistant", { initialPrompt: btn.dataset.aiChip }));
    });
    container.querySelectorAll("[data-cat-key]").forEach((btn) => {
      btn.addEventListener("click", () => app.navigate("knowledge-base", { category: btn.dataset.catKey }));
    });
    container.querySelectorAll("[data-go]").forEach((btn) => {
      btn.addEventListener("click", () => app.navigate(btn.dataset.go));
    });
    container.querySelectorAll("[data-tid]").forEach((tr) => {
      tr.addEventListener("click", () => app.navigate("ticket-detail", { ticketId: Number(tr.dataset.tid) }));
    });
    container.querySelectorAll("[data-kb-slug]").forEach((el) => {
      el.addEventListener("click", () => app.navigate("kb-article", { slug: el.dataset.kbSlug }));
    });
  }

  /* ==================== 2. UNIVERSAL SMART SEARCH ==================== */
  async function renderSmartSearch(container, app, params = {}) {
    const initialQ = params.query || "";
    const examples = [
      "My fee payment was successful but the portal shows pending.",
      "I cannot log in to my student account.",
      "How can I apply for a bonafide certificate?",
      "I have a hostel accommodation issue.",
      "How can I download my semester results?",
    ];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Universal Smart Search</h1>
          <p class="page-subtitle">Ask any campus question in natural language to get verified answers, related articles, and instant department routing.</p>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <form id="smart-search-form" style="display:flex;gap:10px;flex-wrap:wrap;">
          <input id="smart-search-input" class="input" style="flex:1;min-width:240px;" value="${esc(initialQ)}" placeholder="Describe your question in plain English..." />
          <button type="submit" class="btn btn-primary">${window.UniArt.icon("search")} Search UniCare</button>
        </form>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
          ${examples.map((ex) => `<button type="button" class="suggestion-pill" data-ex="${esc(ex)}">${esc(ex)}</button>`).join("")}
        </div>
      </div>

      <div id="smart-search-results"></div>
    `;

    const inputEl = container.querySelector("#smart-search-input");
    const resEl = container.querySelector("#smart-search-results");

    async function runSearch(q) {
      if (!q) {
        resEl.innerHTML = `<div class="card"><div class="empty-state"><h4>Ask anything about campus services</h4><p>Select one of the example queries above or type your own question.</p></div></div>`;
        return;
      }
      resEl.innerHTML = `<div class="card"><p class="muted">Searching verified university knowledge base & analyzing department routing...</p></div>`;
      const data = await window.UniAPI.get(`/api/search?q=${encodeURIComponent(q)}`);
      const va = data.verified_answer;
      const rt = data.routing;

      resEl.innerHTML = `
        <div class="grid-split">
          <div style="display:flex;flex-direction:column;gap:16px;">
            ${va ? `
              <div class="card" style="border-color:#B8DAFA;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
                  <span class="badge badge-resolved">✓ Verified University Answer</span>
                  <span class="badge badge-open">${esc(va.department_name)}</span>
                </div>
                <h3 style="margin:0 0 6px;">${esc(va.title)}</h3>
                <p class="text-secondary" style="margin:0 0 12px;font-size:14px;">${esc(va.summary)}</p>
                <div style="background:var(--cloud-white);border-radius:12px;padding:14px 16px;font-size:13.5px;">
                  ${window.UniAPI.renderRichText(va.steps.join("\n"))}
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-top:14px;">
                  <span class="muted" style="font-size:12px;">Source: ${esc(va.source_ref)}</span>
                  <div style="display:flex;gap:8px;">
                    <button class="btn btn-outline btn-sm" data-open-kb="${esc(va.slug)}">Open Full Guide</button>
                    <button class="btn btn-primary btn-sm" id="search-escalate-btn">Still Unresolved? Create Ticket</button>
                  </div>
                </div>
              </div>
            ` : `
              <div class="card">
                <h3 style="margin:0 0 8px;">No Exact Verified Article Matched</h3>
                <p class="text-secondary">We didn't find a direct verified guide for this specific query. You can ask UniCare AI or submit a support request directly to the recommended department.</p>
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                  <button class="btn btn-primary" id="search-escalate-btn">Create Prefilled Support Ticket</button>
                  <button class="btn btn-soft" id="search-ask-ai-btn">Ask UniCare AI</button>
                </div>
              </div>
            `}

            <div class="card">
              <h3 class="card-title" style="margin-bottom:12px;">Related Knowledge Base Articles (${data.articles.length})</h3>
              ${data.articles.length ? data.articles.map((a) => `
                <div style="padding:12px 0;border-bottom:1px solid #F1F3FA;display:flex;justify-content:space-between;align-items:center;gap:12px;">
                  <div>
                    <div style="font-weight:700;font-size:14px;cursor:pointer;color:var(--navy-800);" data-open-kb="${esc(a.slug)}">${esc(a.title)}</div>
                    <div class="text-secondary" style="font-size:13px;margin-top:2px;">${esc(a.summary)}</div>
                    <div class="muted" style="font-size:12px;margin-top:4px;">${esc(a.department_name)} • ${esc(a.source_ref)}</div>
                  </div>
                  <button class="btn btn-outline btn-sm" data-open-kb="${esc(a.slug)}">Read</button>
                </div>
              `).join("") : `<p class="muted">No related articles found.</p>`}
            </div>
          </div>

          <!-- RIGHT: INTELLIGENT ROUTING SUGGESTION -->
          <div style="display:flex;flex-direction:column;gap:16px;">
            <div class="card">
              <h3 class="card-title" style="margin-bottom:10px;">Intelligent Department Routing</h3>
              <div class="routing-box" style="margin-top:0;">
                <div style="font-size:12px;font-weight:700;color:var(--navy-800);text-transform:uppercase;">Recommended Department</div>
                <div style="font-size:18px;font-weight:800;margin:4px 0;">${esc(rt.department_name)}</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0;">
                  <span class="badge badge-open">Confidence: ${Math.round((rt.confidence || 0) * 100)}%</span>
                  ${window.UniAPI.priorityBadge(rt.recommended_priority)}
                  ${rt.used_fallback ? '<span class="badge badge-pending">Fallback Triage</span>' : ""}
                </div>
                <p class="text-secondary" style="font-size:12.5px;margin:8px 0 0;">${esc(rt.explanation)}</p>
              </div>
              <button class="btn btn-primary btn-block" id="sidebar-create-ticket-btn">Create Prefilled Ticket →</button>
            </div>

            <div class="card">
              <h3 class="card-title" style="margin-bottom:10px;">Suggested Categories</h3>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                ${(data.suggested_categories || []).map((cat) => `<button class="suggestion-pill" data-go-cat="${esc(cat)}">${esc(cat)}</button>`).join("")}
              </div>
            </div>
          </div>
        </div>
      `;

      resEl.querySelectorAll("[data-open-kb]").forEach((el) => {
        el.addEventListener("click", () => app.navigate("kb-article", { slug: el.dataset.openKb }));
      });
      resEl.querySelectorAll("[data-go-cat]").forEach((el) => {
        el.addEventListener("click", () => app.navigate("knowledge-base", { category: el.dataset.goCat }));
      });
      const goTicket = () => app.navigate("submit-request", { prefill: data.prefill_ticket });
      const b1 = resEl.querySelector("#search-escalate-btn");
      const b2 = resEl.querySelector("#sidebar-create-ticket-btn");
      if (b1) b1.addEventListener("click", goTicket);
      if (b2) b2.addEventListener("click", goTicket);
      const aiBtn = resEl.querySelector("#search-ask-ai-btn");
      if (aiBtn) aiBtn.addEventListener("click", () => app.navigate("ai-assistant", { initialPrompt: q }));
    }

    container.querySelector("#smart-search-form").addEventListener("submit", (e) => {
      e.preventDefault();
      runSearch(inputEl.value.trim());
    });
    container.querySelectorAll("[data-ex]").forEach((btn) => {
      btn.addEventListener("click", () => {
        inputEl.value = btn.dataset.ex;
        runSearch(btn.dataset.ex);
      });
    });

    await runSearch(initialQ);
  }

  /* ==================== 3. AI SUPPORT ASSISTANT (EXACT CONCEPT MATCH) ==================== */
  async function renderAIAssistant(container, app, params = {}) {
    let activeConvId = null;
    let conversations = [];
    let messages = [];
    let providerInfo = {};

    const starters = [
      "My fee payment was successful but the portal still shows pending. What should I do?",
      "How can I download my hall ticket?",
      "I cannot log in to my student account.",
      "How do I apply for a bonafide certificate?",
      "I need help with hostel room maintenance.",
    ];

    async function loadConv(convId = null) {
      const q = convId ? `?conversation_id=${convId}` : "";
      const data = await window.UniAPI.get(`/api/ai/conversations${q}`);
      conversations = data.conversations || [];
      activeConvId = data.active_conversation_id;
      messages = data.messages || [];
      providerInfo = data.provider || {};
      draw();
    }

    function draw(sending = false) {
      container.innerHTML = `
        <div class="ai-layout">
          <!-- CONVERSATION HISTORY SIDEBAR -->
          <aside class="ai-history-panel">
            <button class="btn btn-primary btn-block btn-sm" id="ai-new-chat-btn">${window.UniArt.icon("plus")} New Conversation</button>
            <div style="font-size:12px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-top:6px;">Chat History</div>
            <div style="display:flex;flex-direction:column;gap:4px;overflow-y:auto;max-height:420px;">
              ${conversations.length ? conversations.map((c) => `
                <button class="ai-conv-item ${c.id === activeConvId ? "active" : ""}" data-conv-id="${c.id}">
                  <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.title)}</span>
                </button>
              `).join("") : `<p class="muted" style="font-size:12.5px;">No saved chats yet.</p>`}
            </div>
            <div style="margin-top:auto;padding-top:10px;border-top:1px solid var(--border-subtle);font-size:11.5px;color:var(--text-muted);">
              <strong>Engine:</strong> ${esc(providerInfo.label || "Verified KB Grounded")}
            </div>
          </aside>

          <!-- MAIN CHAT PANEL -->
          <section class="ai-chat-card">
            <div class="ai-chat-header">
              <div style="display:flex;align-items:center;gap:14px;">
                ${window.UniArt.aiBotAvatar(46)}
                <div>
                  <h2 style="margin:0;font-size:20px;font-weight:800;">AI Support Assistant</h2>
                  <p class="text-secondary" style="margin:2px 0 0;font-size:13px;">Ask anything about academics, fees, hostel, exams or other campus services.</p>
                </div>
              </div>
              <div style="display:flex;gap:8px;">
                ${activeConvId && messages.length ? `<button class="btn btn-outline btn-sm" id="ai-retry-btn">${window.UniArt.icon("refresh")} Retry</button>` : ""}
                ${activeConvId ? `<button class="btn btn-ghost btn-sm" id="ai-clear-btn">Clear Chat</button>` : ""}
              </div>
            </div>

            <div class="ai-messages" id="ai-msg-scroll">
              ${messages.length === 0 ? `
                <div class="msg-row assistant">
                  ${window.UniArt.aiBotAvatar(34)}
                  <div class="msg-bubble">
                    <p><strong>Hello! I'm your UniCare AI Support Assistant.</strong></p>
                    <p>I answer using verified university policies and guides — and if your issue needs a department team, I can create and route a support request for you right from this chat.</p>
                  </div>
                </div>
              ` : messages.map((m) => renderMessageBubble(m)).join("")}
              ${sending ? `
                <div class="msg-row assistant">
                  ${window.UniArt.aiBotAvatar(34)}
                  <div class="msg-bubble"><span class="muted">UniCare AI is checking verified university guides...</span></div>
                </div>
              ` : ""}
            </div>

            <div class="ai-suggestions">
              ${starters.slice(0, 4).map((s) => `<button type="button" class="suggestion-pill" data-starter="${esc(s)}">${esc(s)}</button>`).join("")}
            </div>

            <form class="ai-input-bar" id="ai-chat-form">
              <div class="ai-input-pill">
                <span class="muted" title="Create a ticket to upload file attachments">${window.UniArt.icon("paperclip")}</span>
                <input id="ai-chat-input" type="text" placeholder="Ask a follow-up question..." autocomplete="off" ${sending ? "disabled" : ""} />
                <button type="submit" class="ai-send-btn" aria-label="Send message" ${sending ? "disabled" : ""}>
                  ${window.UniArt.icon("send")}
                </button>
              </div>
            </form>
          </section>
        </div>
      `;

      const scrollBox = container.querySelector("#ai-msg-scroll");
      scrollBox.scrollTop = scrollBox.scrollHeight;

      container.querySelector("#ai-new-chat-btn").addEventListener("click", async () => {
        const created = await window.UniAPI.post("/api/ai/conversations", { title: "New Support Conversation" });
        await loadConv(created.id);
      });

      const clearBtn = container.querySelector("#ai-clear-btn");
      if (clearBtn) {
        clearBtn.addEventListener("click", async () => {
          await window.UniAPI.del(`/api/ai/conversations/${activeConvId}`);
          app.toast("Conversation cleared.", "success");
          await loadConv();
        });
      }

      const retryBtn = container.querySelector("#ai-retry-btn");
      if (retryBtn) {
        retryBtn.addEventListener("click", async () => {
          draw(true);
          try {
            await window.UniAPI.post("/api/ai/retry", { conversation_id: activeConvId });
            await loadConv(activeConvId);
          } catch (err) {
            app.toast(err.message, "error");
            draw(false);
          }
        });
      }

      container.querySelectorAll("[data-conv-id]").forEach((btn) => {
        btn.addEventListener("click", () => loadConv(Number(btn.dataset.convId)));
      });

      container.querySelectorAll("[data-starter]").forEach((btn) => {
        btn.addEventListener("click", () => sendMessage(btn.dataset.starter));
      });

      container.querySelectorAll("[data-source-slug]").forEach((btn) => {
        btn.addEventListener("click", () => app.navigate("kb-article", { slug: btn.dataset.sourceSlug }));
      });

      container.querySelectorAll("[data-fb-msg]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const mid = Number(btn.dataset.fbMsg);
          const val = btn.dataset.fbVal;
          await window.UniAPI.post(`/api/ai/messages/${mid}/feedback`, { feedback: val });
          const target = messages.find((x) => x.id === mid);
          if (target) target.feedback = val;
          app.toast("Thanks for your feedback!", "success");
          draw();
        });
      });

      container.querySelectorAll("[data-escalate-msg]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const mid = Number(btn.dataset.escalateMsg);
          const idx = messages.findIndex((x) => x.id === mid);
          const aiMsg = messages[idx] || {};
          const prevUser = [...messages.slice(0, idx)].reverse().find((x) => x.sender === "user");
          app.navigate("submit-request", {
            prefill: {
              title: prevUser ? prevUser.content.slice(0, 100) : "Support Request from AI Assistant",
              description: `Escalated from UniCare AI Assistant:\n\nStudent query: ${prevUser ? prevUser.content : ""}\n\nAI verified steps reviewed, still require human department assistance.`,
              category: aiMsg.suggested_category || "Administrative Services",
              department_id: aiMsg.suggested_department_id || "",
            },
          });
        });
      });

      container.querySelectorAll("[data-dismiss-esc]").forEach((btn) => {
        btn.addEventListener("click", () => {
          btn.closest(".msg-actions").innerHTML = `<span class="muted" style="font-size:12px;">Okay — let me know if you have any follow-up questions!</span>`;
        });
      });

      container.querySelector("#ai-chat-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const val = container.querySelector("#ai-chat-input").value.trim();
        if (val) sendMessage(val);
      });
    }

    function renderMessageBubble(m) {
      if (m.sender === "user") {
        return `
          <div class="msg-row user">
            <div style="flex:1;">
              <div class="msg-bubble">${esc(m.content)}</div>
              <div class="msg-footer" style="justify-content:flex-end;"><span>${window.UniAPI.formatTime(m.created_at)}</span></div>
            </div>
          </div>`;
      }
      const srcs = Array.isArray(m.sources) ? m.sources : [];
      return `
        <div class="msg-row assistant">
          ${window.UniArt.aiBotAvatar(34)}
          <div style="flex:1;min-width:0;">
            <div class="msg-bubble">
              ${window.UniAPI.renderRichText(m.content)}
              ${m.can_escalate ? `
                <div class="msg-actions">
                  <button type="button" class="btn btn-outline-purple btn-sm" data-escalate-msg="${m.id}">Create Support Request</button>
                  <button type="button" class="btn btn-outline btn-sm" data-dismiss-esc="${m.id}">Not Now</button>
                </div>
              ` : ""}
              ${srcs.length ? `
                <div class="msg-sources">
                  <span>Sources:</span>
                  ${srcs.map((s) => `<button type="button" class="source-chip" data-source-slug="${esc(s.slug)}">${window.UniArt.icon("fileText")} ${esc(s.title)}</button>`).join("")}
                </div>
              ` : ""}
            </div>
            <div class="msg-footer">
              <div style="display:flex;gap:6px;">
                <button type="button" class="fb-btn ${m.feedback === "helpful" ? "selected" : ""}" data-fb-msg="${m.id}" data-fb-val="helpful">👍 Helpful</button>
                <button type="button" class="fb-btn ${m.feedback === "unhelpful" ? "selected" : ""}" data-fb-msg="${m.id}" data-fb-val="unhelpful">👎 Needs Work</button>
              </div>
              <span>${window.UniAPI.formatTime(m.created_at)}</span>
            </div>
          </div>
        </div>`;
    }

    let lastAiNotice = "";

    async function sendMessage(text) {
      messages.push({ id: -1, sender: "user", content: text, created_at: new Date().toISOString() });
      draw(true);
      try {
        const res = await window.UniAPI.post("/api/ai/chat", {
          conversation_id: activeConvId,
          message: text,
        });
        activeConvId = res.conversation_id;
        lastAiNotice = (res.assistant_message && res.assistant_message.ai_notice) || "";
        await loadConv(activeConvId);
        if (lastAiNotice) {
          app.toast(lastAiNotice, "info");
        }
      } catch (err) {
        app.toast(err.message, "error");
        messages.pop();
        draw(false);
      }
    }

    await loadConv();
    if (params.initialPrompt) {
      await sendMessage(params.initialPrompt);
    }
  }

  /* ==================== 4. GUIDED PROBLEM SOLVER ==================== */
  async function renderGuidedSolver(container, app) {
    const { catalog } = await window.UniAPI.get("/api/guided/catalog");
    let step = 1;
    let selectedCategory = "";
    let selectedFlowId = "";
    let description = "";
    let diagnosis = null;
    let completedSteps = {};
    let resolvedOutcome = null;

    function draw() {
      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Guided Problem Solver</h1>
            <p class="page-subtitle">Interactive step-by-step troubleshooting to resolve common campus issues fast.</p>
          </div>
          ${step > 1 ? `<button class="btn btn-outline btn-sm" id="solver-reset-btn">Start Over</button>` : ""}
        </div>

        <div class="card">
          <div class="solver-progress" aria-label="Troubleshooting progress">
            ${[1, 2, 3, 4].map((n) => `<div class="solver-seg ${step >= n ? "active" : ""}"></div>`).join("")}
          </div>
          <div style="font-size:12px;font-weight:700;color:var(--navy-800);margin-bottom:14px;">STEP ${step} OF 4</div>

          ${step === 1 ? `
            <h3 style="margin:0 0 8px;">Select Your Issue Category</h3>
            <p class="text-secondary" style="margin:0 0 18px;font-size:14px;">Choose the area that best describes the problem you're facing.</p>
            <div class="category-grid">
              ${SUPPORT_CATEGORIES.map((c) => `
                <button type="button" class="category-card" data-solver-cat="${esc(c.key)}" style="${selectedCategory === c.key ? "border-color:var(--navy-800);background:var(--light-blue-soft);" : ""}">
                  <div class="icon-box ${c.color}">${window.UniArt.icon(c.icon)}</div>
                  <div class="category-card-body">
                    <div class="category-card-title">${esc(c.title)}</div>
                    <div class="category-card-desc">${esc(c.desc)}</div>
                  </div>
                </button>
              `).join("")}
            </div>
          ` : ""}

          ${step === 2 ? `
            <h3 style="margin:0 0 8px;">Identify & Describe the Problem</h3>
            <p class="text-secondary" style="margin:0 0 16px;font-size:14px;">Category: <strong>${esc(selectedCategory)}</strong>. Select a common symptom or describe what happened.</p>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;">
              ${catalog.filter((f) => !selectedCategory || f.category === selectedCategory).map((f) => `
                <button type="button" class="suggestion-pill ${selectedFlowId === f.id ? "active" : ""}" data-flow-id="${esc(f.id)}">${esc(f.title)}</button>
              `).join("")}
            </div>
            <div class="form-group">
              <label class="form-label">Describe Your Issue</label>
              <textarea id="solver-desc" class="textarea" placeholder="Example: Paid tuition fee via UPI yesterday, bank debited Rs. 62,500, but portal still says pending...">${esc(description)}</textarea>
            </div>
            <div style="display:flex;gap:10px;">
              <button class="btn btn-outline" id="solver-back-1">← Back</button>
              <button class="btn btn-primary" id="solver-diagnose-btn">Find Guided Solution →</button>
            </div>
          ` : ""}

          ${step === 3 && diagnosis ? `
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
              <div>
                <h3 style="margin:0 0 4px;">${esc(diagnosis.flow.title)}</h3>
                <p class="text-secondary" style="margin:0;font-size:13.5px;">Complete each recommended step below and check them off as you go.</p>
              </div>
              <span class="badge badge-open">Department: ${esc(diagnosis.routing.department_name)}</span>
            </div>

            <div style="margin:16px 0;">
              ${diagnosis.flow.steps.map((st, idx) => `
                <label class="step-check-item ${completedSteps[idx] ? "checked" : ""}">
                  <input type="checkbox" data-step-idx="${idx}" ${completedSteps[idx] ? "checked" : ""} />
                  <div>
                    <div style="font-weight:700;font-size:14px;">Step ${idx + 1}: ${esc(st.title)}</div>
                    <div class="text-secondary" style="font-size:13.5px;margin-top:3px;">${esc(st.detail)}</div>
                  </div>
                </label>
              `).join("")}
            </div>

            ${diagnosis.flow.alternatives.length ? `
              <div style="background:var(--cloud-white);border:1px solid var(--border-subtle);border-radius:12px;padding:14px;margin-bottom:16px;">
                <strong style="font-size:13.5px;">Alternative Solutions</strong>
                <ul style="margin:6px 0 0 18px;padding:0;font-size:13px;color:var(--text-secondary);">
                  ${diagnosis.flow.alternatives.map((al) => `<li style="margin-bottom:4px;">${esc(al)}</li>`).join("")}
                </ul>
              </div>
            ` : ""}

            ${diagnosis.related_articles.length ? `
              <div style="margin-bottom:18px;">
                <strong style="font-size:13.5px;">Related Verified Guides:</strong>
                <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
                  ${diagnosis.related_articles.map((a) => `<button type="button" class="source-chip" data-open-kb="${esc(a.slug)}">${esc(a.title)}</button>`).join("")}
                </div>
              </div>
            ` : ""}

            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button class="btn btn-outline" id="solver-back-2">← Back</button>
              <button class="btn btn-primary" id="solver-next-4">Continue to Resolution Check →</button>
            </div>
          ` : ""}

          ${step === 4 && diagnosis ? `
            ${resolvedOutcome === "yes" ? `
              <div style="text-align:center;padding:24px 10px;">
                <div class="icon-box green" style="width:58px;height:58px;margin:0 auto 14px;">${window.UniArt.icon("checkCircle")}</div>
                <h3 style="margin:0 0 6px;">Glad Your Issue Is Resolved!</h3>
                <p class="text-secondary" style="max-width:460px;margin:0 auto 20px;">You resolved <strong>${esc(diagnosis.flow.title)}</strong> independently with UniCare Guided Support.</p>
                <button class="btn btn-primary" id="solver-done-home">Back to Student Dashboard</button>
              </div>
            ` : `
              <h3 style="margin:0 0 8px;">Did These Steps Resolve Your Problem?</h3>
              <p class="text-secondary" style="margin:0 0 18px;font-size:14px;">If your issue is still unresolved, we'll escalate it straight to <strong>${esc(diagnosis.routing.department_name)}</strong> with all details prefilled.</p>
              <div style="display:flex;gap:12px;flex-wrap:wrap;">
                <button class="btn btn-primary" id="solver-yes-btn">✓ Yes, Problem Solved</button>
                <button class="btn btn-outline-purple" id="solver-escalate-btn">No, Escalate & Create Prefilled Ticket →</button>
                <button class="btn btn-ghost" id="solver-back-3">← Review Steps</button>
              </div>
            `}
          ` : ""}
        </div>
      `;

      const resetBtn = container.querySelector("#solver-reset-btn");
      if (resetBtn) resetBtn.addEventListener("click", () => { step = 1; diagnosis = null; completedSteps = {}; resolvedOutcome = null; draw(); });

      container.querySelectorAll("[data-solver-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedCategory = btn.dataset.solverCat;
          selectedFlowId = "";
          step = 2;
          draw();
        });
      });

      container.querySelectorAll("[data-flow-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedFlowId = btn.dataset.flowId;
          const descBox = container.querySelector("#solver-desc");
          if (descBox && !descBox.value.trim()) descBox.value = btn.textContent;
          draw();
        });
      });

      const b1 = container.querySelector("#solver-back-1");
      if (b1) b1.addEventListener("click", () => { step = 1; draw(); });

      const diagBtn = container.querySelector("#solver-diagnose-btn");
      if (diagBtn) {
        diagBtn.addEventListener("click", async () => {
          description = (container.querySelector("#solver-desc").value || "").trim();
          diagnosis = await window.UniAPI.post("/api/guided/diagnose", {
            category: selectedCategory,
            description,
            flow_id: selectedFlowId,
          });
          completedSteps = {};
          step = 3;
          draw();
        });
      }

      container.querySelectorAll("[data-step-idx]").forEach((cb) => {
        cb.addEventListener("change", () => {
          completedSteps[cb.dataset.stepIdx] = cb.checked;
          draw();
        });
      });

      container.querySelectorAll("[data-open-kb]").forEach((el) => {
        el.addEventListener("click", () => app.navigate("kb-article", { slug: el.dataset.openKb }));
      });

      const b2 = container.querySelector("#solver-back-2");
      if (b2) b2.addEventListener("click", () => { step = 2; draw(); });
      const n4 = container.querySelector("#solver-next-4");
      if (n4) n4.addEventListener("click", () => { step = 4; draw(); });
      const b3 = container.querySelector("#solver-back-3");
      if (b3) b3.addEventListener("click", () => { step = 3; draw(); });
      const yesBtn = container.querySelector("#solver-yes-btn");
      if (yesBtn) yesBtn.addEventListener("click", () => { resolvedOutcome = "yes"; draw(); });
      const doneHome = container.querySelector("#solver-done-home");
      if (doneHome) doneHome.addEventListener("click", () => app.navigate("student-dashboard"));
      const escBtn = container.querySelector("#solver-escalate-btn");
      if (escBtn) escBtn.addEventListener("click", () => app.navigate("submit-request", { prefill: diagnosis.prefill_ticket }));
    }

    draw();
  }

  /* ==================== 5. KNOWLEDGE BASE & FAQS ==================== */
  async function renderKnowledgeBase(container, app, params = {}) {
    let q = params.query || "";
    let category = params.category || "";
    let faqOnly = Boolean(params.faqOnly);
    const deptId = params.departmentId || "";

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Knowledge Base & FAQs</h1>
          <p class="page-subtitle">Official, verified university guides and frequently asked questions across all 12 departments.</p>
        </div>
        <button class="btn btn-primary" id="kb-new-ticket-btn">${window.UniArt.icon("plus")} Submit Support Request</button>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="filter-bar" style="margin-bottom:0;">
          <input id="kb-search" class="input" placeholder="Search verified guides, FAQs, policies..." value="${esc(q)}" />
          <select id="kb-cat" class="select">
            <option value="">All Categories</option>
            ${SUPPORT_CATEGORIES.map((c) => `<option value="${esc(c.key)}" ${category === c.key ? "selected" : ""}>${esc(c.title)}</option>`).join("")}
          </select>
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:13.5px;font-weight:600;cursor:pointer;">
            <input type="checkbox" id="kb-faq-only" ${faqOnly ? "checked" : ""} /> FAQs Only
          </label>
          <button class="btn btn-primary btn-sm" id="kb-filter-btn">Filter</button>
        </div>
      </div>

      <div id="kb-body"></div>
    `;

    container.querySelector("#kb-new-ticket-btn").addEventListener("click", () => app.navigate("submit-request"));

    async function load() {
      const qs = new URLSearchParams();
      if (q) qs.set("q", q);
      if (category) qs.set("category", category);
      if (faqOnly) qs.set("faq_only", "1");
      if (deptId) qs.set("department_id", deptId);
      const data = await window.UniAPI.get(`/api/kb?${qs.toString()}`);
      const list = data.articles || [];
      const body = container.querySelector("#kb-body");

      body.innerHTML = `
        <div class="grid-split">
          <div style="display:flex;flex-direction:column;gap:14px;">
            ${list.length ? list.map((a) => `
              <div class="card" style="cursor:pointer;" data-slug="${esc(a.slug)}">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                  <span class="badge badge-open">${esc(a.category)}</span>
                  ${a.is_faq ? '<span class="badge badge-progress">FAQ</span>' : ""}
                  ${a.is_verified ? '<span class="badge badge-resolved">✓ Verified</span>' : ""}
                  <span class="muted" style="font-size:12px;margin-left:auto;">${esc(a.department_name)}</span>
                </div>
                <h3 style="margin:0 0 6px;font-size:16.5px;">${esc(a.title)}</h3>
                <p class="text-secondary" style="margin:0 0 10px;font-size:13.5px;">${esc(a.summary)}</p>
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--text-muted);">
                  <span>Source: ${esc(a.source_ref)}</span>
                  <span>${a.views_count} views • 👍 ${a.helpful_count}</span>
                </div>
              </div>
            `).join("") : `<div class="card"><div class="empty-state"><h4>No matching guides</h4><p>Try a broader keyword or ask UniCare AI.</p></div></div>`}
          </div>

          <div style="display:flex;flex-direction:column;gap:16px;">
            <div class="card">
              <h3 class="card-title" style="margin-bottom:10px;">Popular Guides</h3>
              ${(data.popular || []).map((p) => `
                <div style="padding:8px 0;border-bottom:1px solid #F2F4FA;cursor:pointer;" data-slug="${esc(p.slug)}">
                  <div style="font-weight:600;font-size:13.5px;">${esc(p.title)}</div>
                  <div class="muted" style="font-size:12px;">${p.views_count} views</div>
                </div>
              `).join("")}
            </div>
            <div class="card">
              <h3 class="card-title" style="margin-bottom:10px;">Recently Added</h3>
              ${(data.recent || []).map((r) => `
                <div style="padding:8px 0;border-bottom:1px solid #F2F4FA;cursor:pointer;" data-slug="${esc(r.slug)}">
                  <div style="font-weight:600;font-size:13.5px;">${esc(r.title)}</div>
                  <div class="muted" style="font-size:12px;">${window.UniAPI.formatDate(r.created_at)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      `;

      body.querySelectorAll("[data-slug]").forEach((el) => {
        el.addEventListener("click", () => app.navigate("kb-article", { slug: el.dataset.slug }));
      });
    }

    const doFilter = () => {
      q = container.querySelector("#kb-search").value.trim();
      category = container.querySelector("#kb-cat").value;
      faqOnly = container.querySelector("#kb-faq-only").checked;
      load();
    };
    container.querySelector("#kb-filter-btn").addEventListener("click", doFilter);
    container.querySelector("#kb-search").addEventListener("keydown", (e) => { if (e.key === "Enter") doFilter(); });
    container.querySelector("#kb-cat").addEventListener("change", doFilter);
    container.querySelector("#kb-faq-only").addEventListener("change", doFilter);

    await load();
  }

  async function renderKBArticle(container, app, params = {}) {
    const slug = params.slug;
    const data = await window.UniAPI.get(`/api/kb/${encodeURIComponent(slug)}`);
    const a = data.article;

    container.innerHTML = `
      <div style="margin-bottom:14px;">
        <button class="btn btn-ghost btn-sm" id="kb-back-btn">← Back to Knowledge Base</button>
      </div>
      <div class="grid-split">
        <div class="card">
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
            <span class="badge badge-open">${esc(a.category)}</span>
            <span class="badge badge-progress">${esc(a.department_name)}</span>
            ${a.is_verified ? '<span class="badge badge-resolved">✓ Official Verified Guidance</span>' : ""}
          </div>
          <h1 style="margin:0 0 8px;font-size:24px;">${esc(a.title)}</h1>
          <p class="text-secondary" style="margin:0 0 18px;">${esc(a.summary)}</p>
          <div style="background:var(--cloud-white);border:1px solid var(--border-subtle);border-radius:14px;padding:18px 20px;font-size:14.5px;">
            ${window.UniAPI.renderRichText(a.content)}
          </div>
          <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
            <div class="muted" style="font-size:12.5px;">
              <strong>Source:</strong> ${esc(a.source_ref)} &nbsp;•&nbsp; Updated ${window.UniAPI.formatDate(a.updated_at)}
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="font-size:13px;font-weight:600;">Was this helpful?</span>
              <button class="btn btn-outline btn-sm" id="kb-help-yes">👍 Yes (${a.helpful_count})</button>
              <button class="btn btn-outline btn-sm" id="kb-help-no">👎 No (${a.unhelpful_count})</button>
            </div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="card">
            <h3 class="card-title" style="margin-bottom:8px;">Still Need Help?</h3>
            <p class="text-secondary" style="font-size:13.5px;margin-top:0;">Create a support ticket routed directly to <strong>${esc(a.department_name)}</strong>.</p>
            <button class="btn btn-primary btn-block" id="kb-ticket-btn">Create Support Request</button>
          </div>
          <div class="card">
            <h3 class="card-title" style="margin-bottom:10px;">Related Articles</h3>
            ${(data.related || []).map((r) => `
              <div style="padding:9px 0;border-bottom:1px solid #F2F4FA;cursor:pointer;" data-rel-slug="${esc(r.slug)}">
                <div style="font-weight:600;font-size:13.5px;color:var(--navy-800);">${esc(r.title)}</div>
                <div class="muted" style="font-size:12px;">${esc(r.department_name)}</div>
              </div>
            `).join("") || `<p class="muted">No related articles.</p>`}
          </div>
        </div>
      </div>
    `;

    container.querySelector("#kb-back-btn").addEventListener("click", () => app.navigate("knowledge-base"));
    container.querySelector("#kb-ticket-btn").addEventListener("click", () => {
      app.navigate("submit-request", {
        prefill: {
          title: `Follow-up: ${a.title}`,
          description: `I read the verified guide "${a.title}" but still need department assistance.`,
          category: a.category,
          department_id: a.department_id,
        },
      });
    });
    container.querySelector("#kb-help-yes").addEventListener("click", async () => {
      const r = await window.UniAPI.post(`/api/kb/${a.id}/feedback`, { feedback: "helpful" });
      container.querySelector("#kb-help-yes").textContent = `👍 Yes (${r.helpful_count})`;
      app.toast("Thank you for your feedback!", "success");
    });
    container.querySelector("#kb-help-no").addEventListener("click", async () => {
      const r = await window.UniAPI.post(`/api/kb/${a.id}/feedback`, { feedback: "unhelpful" });
      container.querySelector("#kb-help-no").textContent = `👎 No (${r.unhelpful_count})`;
      app.toast("Feedback recorded. You can also submit a support request.", "success");
    });
    container.querySelectorAll("[data-rel-slug]").forEach((el) => {
      el.addEventListener("click", () => app.navigate("kb-article", { slug: el.dataset.relSlug }));
    });
  }

  /* ==================== 6. SUBMIT SUPPORT REQUEST (WITH LIVE ROUTING PREVIEW) ==================== */
  async function renderSubmitRequest(container, app, params = {}) {
    const prefill = params.prefill || {};
    const { departments } = await window.UniAPI.get("/api/departments");
    let debounceTimer = null;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Submit Support Request</h1>
          <p class="page-subtitle">UniCare's Intelligent Department Router automatically matches your issue to the right team across all 12 university departments.</p>
        </div>
      </div>

      <div class="grid-split">
        <form class="card" id="submit-ticket-form">
          <div class="form-group">
            <label class="form-label" for="t-title">Issue Title *</label>
            <input id="t-title" name="title" class="input" required minlength="4" value="${esc(prefill.title || "")}" placeholder="e.g., Semester fee payment debited but portal shows pending" />
          </div>

          <div class="form-group">
            <label class="form-label" for="t-desc">Detailed Description *</label>
            <textarea id="t-desc" name="description" class="textarea" required minlength="10" placeholder="Include relevant details such as transaction ID, subject code, hostel room number, or error message...">${esc(prefill.description || "")}</textarea>
          </div>

          <div class="grid-2">
            <div class="form-group">
              <label class="form-label" for="t-cat">Support Category</label>
              <select id="t-cat" name="category" class="select">
                <option value="">Auto-detect Category</option>
                ${SUPPORT_CATEGORIES.map((c) => `<option value="${esc(c.key)}" ${prefill.category === c.key ? "selected" : ""}>${esc(c.title)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="t-prio">Priority</label>
              <select id="t-prio" name="priority" class="select">
                <option value="">Auto-recommended</option>
                ${["Low", "Medium", "High", "Urgent"].map((p) => `<option value="${p}" ${prefill.priority === p ? "selected" : ""}>${p}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="t-dept">University Department (Leave on Auto-Route for Intelligent Assignment)</label>
            <select id="t-dept" name="department_id" class="select">
              <option value="">✨ Auto-Route via Intelligent Department Router</option>
              ${departments.map((d) => `<option value="${d.id}" ${String(prefill.department_id || "") === String(d.id) ? "selected" : ""}>${esc(d.name)} (${esc(d.code)})</option>`).join("")}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="t-file">Supporting Attachment (Optional — PDF, PNG, JPG, DOCX up to 5 MB)</label>
            <input id="t-file" type="file" class="input" accept=".pdf,.png,.jpg,.jpeg,.gif,.txt,.doc,.docx,.csv" />
          </div>

          <div style="display:flex;gap:10px;margin-top:8px;">
            <button type="submit" id="t-submit-btn" class="btn btn-primary btn-lg">Submit Support Ticket</button>
            <button type="button" class="btn btn-outline" id="t-cancel-btn">Cancel</button>
          </div>
        </form>

        <!-- LIVE INTELLIGENT ROUTING PREVIEW -->
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="card">
            <h3 class="card-title" style="margin-bottom:6px;">Intelligent Department Routing Preview</h3>
            <p class="text-secondary" style="font-size:13px;margin-top:0;">As you type, UniCare analyzes keywords and categories against live university routing rules.</p>
            <div id="live-routing-box" class="routing-box">
              <p class="muted" style="margin:0;font-size:13px;">Start typing your issue title or description to see the matched university department.</p>
            </div>
          </div>
          <div class="card">
            <h3 class="card-title" style="margin-bottom:10px;">All 12 Supported Departments</h3>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${departments.map((d) => `<span class="badge badge-neutral">${esc(d.name)}</span>`).join("")}
            </div>
          </div>
        </div>
      </div>
    `;

    const titleEl = container.querySelector("#t-title");
    const descEl = container.querySelector("#t-desc");
    const catEl = container.querySelector("#t-cat");
    const previewBox = container.querySelector("#live-routing-box");

    async function updatePreview() {
      const t = titleEl.value.trim();
      const d = descEl.value.trim();
      const c = catEl.value;
      if (!t && !d && !c) return;
      try {
        const { routing: r } = await window.UniAPI.post("/api/routing/preview", { title: t, description: d, category: c });
        previewBox.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span style="font-size:11.5px;font-weight:700;color:var(--navy-800);text-transform:uppercase;">Matched Department</span>
            <span class="badge ${r.used_fallback ? "badge-pending" : "badge-resolved"}">${Math.round((r.confidence || 0) * 100)}% Match</span>
          </div>
          <div style="font-size:18px;font-weight:800;margin:4px 0 8px;">${esc(r.department_name)}</div>
          <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:8px;">${esc(r.explanation)}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <span class="badge badge-open">Rule: ${esc(r.rule_name)}</span>
            ${window.UniAPI.priorityBadge(r.recommended_priority)}
            ${r.assigned_staff ? `<span class="badge badge-neutral">Staff: ${esc(r.assigned_staff.full_name)}</span>` : ""}
          </div>
        `;
      } catch (_) {}
    }

    const schedulePreview = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(updatePreview, 250);
    };
    titleEl.addEventListener("input", schedulePreview);
    descEl.addEventListener("input", schedulePreview);
    catEl.addEventListener("change", updatePreview);
    if (prefill.title || prefill.description || prefill.category) updatePreview();

    container.querySelector("#t-cancel-btn").addEventListener("click", () => app.navigate("student-dashboard"));

    container.querySelector("#submit-ticket-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = container.querySelector("#t-submit-btn");
      btn.disabled = true;
      btn.textContent = "Routing & Submitting...";
      try {
        const payload = {
          title: titleEl.value.trim(),
          description: descEl.value.trim(),
          category: catEl.value,
          priority: container.querySelector("#t-prio").value,
          department_id: container.querySelector("#t-dept").value || null,
        };
        const fileInput = container.querySelector("#t-file");
        if (fileInput.files && fileInput.files[0]) {
          payload.attachment = await window.UniAPI.readFileAsBase64(fileInput.files[0]);
        }
        const res = await window.UniAPI.post("/api/tickets", payload);
        app.toast(`Ticket ${res.ticket.ticket_code} created & routed to ${res.ticket.department_name}!`, "success");
        app.refreshMe();
        app.navigate("ticket-detail", { ticketId: res.ticket.id });
      } catch (err) {
        app.toast(err.message, "error");
        btn.disabled = false;
        btn.textContent = "Submit Support Ticket";
      }
    });
  }

  /* ==================== 7. MY REQUESTS ==================== */
  async function renderMyRequests(container, app) {
    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">My Support Requests</h1>
          <p class="page-subtitle">Track all your submitted university tickets, department assignments, and real-time updates.</p>
        </div>
        <button class="btn btn-primary" id="myreq-new-btn">${window.UniArt.icon("plus")} New Request</button>
      </div>

      <div class="card">
        <div class="filter-bar">
          <input id="mr-q" class="input" placeholder="Search by Ticket ID, subject, department..." />
          <select id="mr-status" class="select">
            <option value="All">All Statuses</option>
            ${["Open", "Assigned", "Acknowledged", "In Progress", "Additional Info Requested", "Resolved", "Closed"].map((s) => `<option value="${s}">${s}</option>`).join("")}
          </select>
          <select id="mr-prio" class="select">
            <option value="All">All Priorities</option>
            ${["Low", "Medium", "High", "Urgent"].map((p) => `<option value="${p}">${p}</option>`).join("")}
          </select>
          <button class="btn btn-outline btn-sm" id="mr-refresh">Refresh</button>
        </div>
        <div id="mr-table-wrap"></div>
      </div>
    `;

    container.querySelector("#myreq-new-btn").addEventListener("click", () => app.navigate("submit-request"));

    async function load() {
      const qs = new URLSearchParams();
      const q = container.querySelector("#mr-q").value.trim();
      const st = container.querySelector("#mr-status").value;
      const pr = container.querySelector("#mr-prio").value;
      if (q) qs.set("q", q);
      if (st !== "All") qs.set("status", st);
      if (pr !== "All") qs.set("priority", pr);
      const { tickets } = await window.UniAPI.get(`/api/tickets?${qs.toString()}`);
      const wrap = container.querySelector("#mr-table-wrap");
      if (!tickets.length) {
        wrap.innerHTML = `<div class="empty-state"><h4>No support requests found</h4><p>Submit a new support request or clear your search filters.</p></div>`;
        return;
      }
      wrap.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Ticket ID</th><th>Subject</th><th>Department</th><th>Priority</th><th>Status</th><th>Updated</th></tr>
            </thead>
            <tbody>
              ${tickets.map((t) => `
                <tr class="clickable" data-tid="${t.id}">
                  <td class="ticket-code-cell">${esc(t.ticket_code)}</td>
                  <td><strong>${esc(t.title)}</strong></td>
                  <td>${esc(t.department_name)}</td>
                  <td>${window.UniAPI.priorityBadge(t.priority)}</td>
                  <td>${window.UniAPI.statusBadge(t.status)}</td>
                  <td class="text-secondary">${window.UniAPI.formatDate(t.updated_at)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>`;
      wrap.querySelectorAll("[data-tid]").forEach((tr) => {
        tr.addEventListener("click", () => app.navigate("ticket-detail", { ticketId: Number(tr.dataset.tid) }));
      });
    }

    container.querySelector("#mr-q").addEventListener("input", load);
    container.querySelector("#mr-status").addEventListener("change", load);
    container.querySelector("#mr-prio").addEventListener("change", load);
    container.querySelector("#mr-refresh").addEventListener("click", load);
    await load();
  }

  /* ==================== 8. TICKET DETAILS & LIVE TRACKING (SHARED STUDENT / STAFF / ADMIN) ==================== */
  async function renderTicketDetail(container, app, params = {}) {
    const tid = params.ticketId;
    const u = app.state.user;
    let departments = [];
    if (u.role === "staff" || u.role === "admin") {
      departments = (await window.UniAPI.get("/api/departments")).departments || [];
    }

    async function load(silent = false) {
      if (!silent) container.innerHTML = `<div class="card"><p class="muted">Loading ticket details...</p></div>`;
      let ticket;
      try {
        const res = await window.UniAPI.get(`/api/tickets/${tid}`);
        ticket = res.ticket;
      } catch (err) {
        if (err.status === 403) {
          window.AuthViews.renderUnauthorized(container, app);
          return;
        }
        container.innerHTML = `<div class="card"><div class="alert-banner error">${esc(err.message)}</div></div>`;
        return;
      }

      const stageIdx = Math.max(0, TIMELINE_STAGES.indexOf(ticket.status));
      const backRoute = u.role === "student" ? "my-requests" : u.role === "staff" ? "staff-queue" : "admin-tickets";

      container.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <button class="btn btn-ghost btn-sm" id="td-back-btn">← Back to Tickets</button>
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="muted" style="font-size:12px;">Auto-syncs every 10s • Last updated ${window.UniAPI.formatDateTime(ticket.updated_at)}</span>
            <button class="btn btn-outline btn-sm" id="td-refresh-btn">${window.UniArt.icon("refresh")} Refresh</button>
          </div>
        </div>

        <!-- TICKET HEADER + REAL-TIME TIMELINE -->
        <div class="card" style="margin-bottom:18px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <span class="badge badge-open" style="font-size:13px;">${esc(ticket.ticket_code)}</span>
                ${window.UniAPI.priorityBadge(ticket.priority)}
                ${window.UniAPI.statusBadge(ticket.status)}
                ${ticket.escalated ? '<span class="badge badge-urgent">Escalated</span>' : ""}
              </div>
              <h1 style="margin:0;font-size:22px;">${esc(ticket.title)}</h1>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${u.role === "student" && ticket.status === "Resolved" ? `<button class="btn btn-primary btn-sm" id="td-close-btn">Confirm & Close Ticket</button>` : ""}
              ${ticket.status !== "Resolved" && ticket.status !== "Closed" && !ticket.escalated ? `<button class="btn btn-danger btn-sm" id="td-escalate-btn">Escalate</button>` : ""}
            </div>
          </div>

          <div class="timeline-bar" aria-label="Ticket status timeline">
            ${TIMELINE_STAGES.map((st, idx) => {
              const cls = idx < stageIdx ? "done" : idx === stageIdx ? "current" : "";
              const shortLbl = st === "Additional Info Requested" ? "Info Requested" : st;
              return `
                <div class="timeline-step ${cls}">
                  <div class="timeline-dot">${idx < stageIdx ? "✓" : idx + 1}</div>
                  <div class="timeline-label">${esc(shortLbl)}</div>
                </div>`;
            }).join("")}
          </div>
        </div>

        <div class="grid-split">
          <!-- LEFT: DESCRIPTION, CONVERSATION THREAD & FOLLOW-UP -->
          <div style="display:flex;flex-direction:column;gap:18px;">
            <div class="card">
              <h3 class="card-title" style="margin-bottom:10px;">Request Details</h3>
              <div style="font-size:14.5px;white-space:pre-wrap;line-height:1.6;">${esc(ticket.description)}</div>
              ${ticket.resolution_summary ? `
                <div class="alert-banner success" style="margin-top:16px;margin-bottom:0;">
                  <div><strong>Resolution Summary:</strong> ${esc(ticket.resolution_summary)}</div>
                </div>
              ` : ""}
              ${ticket.attachments.length ? `
                <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border-subtle);">
                  <strong style="font-size:13px;">Attachments:</strong>
                  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
                    ${ticket.attachments.map((att) => `
                      <a class="source-chip" href="/api/attachments/${att.id}" download>${window.UniArt.icon("download")} ${esc(att.original_name)} (${Math.max(1, Math.round(att.size_bytes / 1024))} KB)</a>
                    `).join("")}
                  </div>
                </div>
              ` : ""}
            </div>

            <div class="card">
              <h3 class="card-title" style="margin-bottom:14px;">Conversation & Updates (${ticket.responses.length})</h3>
              ${ticket.responses.length ? ticket.responses.map((r) => `
                <div class="thread-item ${r.is_internal ? "internal" : r.author_role !== "student" ? "staff" : ""}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <div class="avatar" style="width:28px;height:28px;font-size:11px;">${esc(r.author_initials)}</div>
                      <strong style="font-size:13.5px;">${esc(r.author_name)}</strong>
                      <span class="badge ${r.is_internal ? "badge-medium" : r.author_role === "student" ? "badge-neutral" : "badge-open"}">
                        ${r.is_internal ? "Internal Staff Note" : esc(r.author_role.toUpperCase())}
                      </span>
                    </div>
                    <span class="muted" style="font-size:12px;">${window.UniAPI.formatDateTime(r.created_at)}</span>
                  </div>
                  <div style="font-size:14px;white-space:pre-wrap;">${esc(r.message)}</div>
                </div>
              `).join("") : `<p class="muted">No replies posted yet.</p>`}

              <form id="td-reply-form" style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border-subtle);">
                <div class="form-group">
                  <label class="form-label">${u.role === "student" ? "Send a Follow-Up Reply" : "Reply to Student or Add Internal Note"}</label>
                  <textarea id="td-reply-text" class="textarea" required placeholder="Write your message..."></textarea>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                  ${u.role !== "student" ? `
                    <label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;">
                      <input type="checkbox" id="td-internal-cb" /> Internal Staff Note (hidden from student)
                    </label>
                  ` : "<span></span>"}
                  <button type="submit" class="btn btn-primary">${window.UniArt.icon("send")} Send Response</button>
                </div>
              </form>
            </div>
          </div>

          <!-- RIGHT: METADATA, STAFF CONTROLS, ROUTING & STATUS AUDIT -->
          <div style="display:flex;flex-direction:column;gap:16px;">
            ${u.role !== "student" ? `
              <div class="card">
                <h3 class="card-title" style="margin-bottom:12px;">Department Workflow Actions</h3>
                <form id="td-status-form">
                  <div class="form-group">
                    <label class="form-label">Update Status</label>
                    <select id="td-new-status" class="select">
                      ${TIMELINE_STAGES.map((st) => `<option value="${st}" ${ticket.status === st ? "selected" : ""}>${st}</option>`).join("")}
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Resolution Summary / Status Note</label>
                    <textarea id="td-status-note" class="textarea" style="min-height:70px;" placeholder="Explain action taken or resolution details...">${esc(ticket.resolution_summary || "")}</textarea>
                  </div>
                  <button type="submit" class="btn btn-primary btn-block">Update Ticket Status</button>
                </form>

                <hr style="border:none;border-top:1px solid var(--border-subtle);margin:16px 0;" />
                <form id="td-reassign-form">
                  <div class="form-group">
                    <label class="form-label">Reassign Department</label>
                    <select id="td-reassign-dept" class="select">
                      ${departments.map((d) => `<option value="${d.id}" ${d.id === ticket.department_id ? "selected" : ""}>${esc(d.name)}</option>`).join("")}
                    </select>
                  </div>
                  <div class="form-group">
                    <input id="td-reassign-reason" class="input" placeholder="Reason for reassignment..." />
                  </div>
                  <button type="submit" class="btn btn-outline btn-block btn-sm">Reassign Ticket</button>
                </form>
              </div>
            ` : ""}

            <div class="card">
              <h3 class="card-title" style="margin-bottom:10px;">Ticket Metadata</h3>
              <div style="display:grid;gap:8px;font-size:13.5px;">
                <div><span class="muted">Student:</span> <strong>${esc(ticket.student_name)}</strong> ${ticket.student_roll ? `(${esc(ticket.student_roll)})` : ""}</div>
                <div><span class="muted">Student Email:</span> ${esc(ticket.student_email)}</div>
                ${ticket.student_course ? `<div><span class="muted">Program:</span> ${esc(ticket.student_course)} • ${esc(ticket.student_semester)}</div>` : ""}
                <div><span class="muted">Department:</span> <strong>${esc(ticket.department_name)}</strong></div>
                <div><span class="muted">Assigned Staff:</span> ${esc(ticket.assigned_staff_name || "Pending assignment")}</div>
                <div><span class="muted">Category:</span> ${esc(ticket.category)}</div>
                <div><span class="muted">Created:</span> ${window.UniAPI.formatDateTime(ticket.created_at)}</div>
                <div><span class="muted">Routing Confidence:</span> ${Math.round((ticket.routing_confidence || 0) * 100)}%</div>
              </div>
            </div>

            <div class="card">
              <h3 class="card-title" style="margin-bottom:10px;">Routing & Status History</h3>
              ${ticket.routing_history.map((rh) => `
                <div style="font-size:12.5px;padding:7px 0;border-bottom:1px solid #F2F4FA;">
                  <strong>${rh.is_auto ? "Auto-Routed" : "Reassigned"} → ${esc(rh.to_department_name)}</strong>
                  <div class="text-secondary">${esc(rh.reason)}</div>
                  <div class="muted">${window.UniAPI.formatDateTime(rh.created_at)}</div>
                </div>
              `).join("")}
              ${ticket.status_history.map((sh) => `
                <div style="font-size:12.5px;padding:7px 0;border-bottom:1px solid #F2F4FA;">
                  <strong>${esc(sh.to_status)}</strong> <span class="muted">by ${esc(sh.changed_by_name || "System")}</span>
                  ${sh.note ? `<div class="text-secondary">${esc(sh.note)}</div>` : ""}
                  <div class="muted">${window.UniAPI.formatDateTime(sh.created_at)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      `;

      container.querySelector("#td-back-btn").addEventListener("click", () => app.navigate(backRoute));
      container.querySelector("#td-refresh-btn").addEventListener("click", () => load(false));

      const closeBtn = container.querySelector("#td-close-btn");
      if (closeBtn) {
        closeBtn.addEventListener("click", async () => {
          await window.UniAPI.put(`/api/tickets/${tid}/status`, { status: "Closed", note: "Student confirmed resolution and closed ticket." });
          app.toast("Ticket closed. Glad we could help!", "success");
          load(false);
        });
      }

      const escBtn = container.querySelector("#td-escalate-btn");
      if (escBtn) {
        escBtn.addEventListener("click", async () => {
          await window.UniAPI.post(`/api/tickets/${tid}/escalate`, { reason: "Escalated for urgent department review." });
          app.toast("Ticket escalated and department notified.", "success");
          load(false);
        });
      }

      container.querySelector("#td-reply-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const msg = container.querySelector("#td-reply-text").value.trim();
        const isInternal = container.querySelector("#td-internal-cb")?.checked || false;
        if (!msg) return;
        await window.UniAPI.post(`/api/tickets/${tid}/reply`, { message: msg, is_internal: isInternal });
        app.toast(isInternal ? "Internal staff note saved." : "Response sent!", "success");
        load(false);
      });

      const statusForm = container.querySelector("#td-status-form");
      if (statusForm) {
        statusForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          const newStatus = container.querySelector("#td-new-status").value;
          const note = container.querySelector("#td-status-note").value.trim();
          await window.UniAPI.put(`/api/tickets/${tid}/status`, {
            status: newStatus,
            note,
            resolution_summary: newStatus === "Resolved" || newStatus === "Closed" ? note : undefined,
          });
          app.toast(`Ticket status updated to ${newStatus}.`, "success");
          load(false);
        });
      }

      const reassignForm = container.querySelector("#td-reassign-form");
      if (reassignForm) {
        reassignForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          const deptId = Number(container.querySelector("#td-reassign-dept").value);
          const reason = container.querySelector("#td-reassign-reason").value.trim();
          await window.UniAPI.put(`/api/tickets/${tid}/reassign`, { department_id: deptId, reason });
          app.toast("Ticket reassigned successfully.", "success");
          if (u.role === "staff" && deptId !== u.department_id) {
            app.navigate("staff-queue");
          } else {
            load(false);
          }
        });
      }
    }

    await load(false);
    // Live polling every 10s (honest real-time updates)
    app.registerPoll(() => load(true), 10000);
  }

  return {
    renderDashboard,
    renderSmartSearch,
    renderAIAssistant,
    renderGuidedSolver,
    renderKnowledgeBase,
    renderKBArticle,
    renderSubmitRequest,
    renderMyRequests,
    renderTicketDetail,
    SUPPORT_CATEGORIES,
  };
})();

}
export {};
