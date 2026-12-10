// Bundled client module: charts.js
if (typeof window !== "undefined") {
/* Crisp Concept-Matched Interactive SVG Charts (Zero CDN Dependencies) */
window.UniCharts = (() => {
  const esc = (s) => window.UniAPI.escapeHtml(s);

  /* Vertical rounded-top purple bar chart matching "Tickets by Department" */
  function barChart(items, opts = {}) {
    if (!items || !items.length) {
      return '<div class="empty-chart">No ticket data recorded yet.</div>';
    }
    const maxVal = Math.max(1, ...items.map((d) => Number(d.value || 0)));
    const step = maxVal <= 5 ? 1 : maxVal <= 20 ? 5 : Math.ceil(maxVal / 4 / 5) * 5;
    const yMax = Math.max(step * 4, maxVal);
    const width = opts.width || 560;
    const height = opts.height || 235;
    const padL = 36, padR = 14, padT = 18, padB = 46;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;
    const barGap = Math.max(8, Math.min(20, chartW / (items.length * 3.2)));
    const barW = Math.min(34, Math.max(14, (chartW - barGap * (items.length + 1)) / items.length));
    const totalBarsW = items.length * barW + (items.length - 1) * barGap;
    const startX = padL + Math.max(0, (chartW - totalBarsW) / 2);

    let gridSvg = "";
    for (let i = 0; i <= 4; i++) {
      const val = Math.round((yMax / 4) * i);
      const y = padT + chartH - (chartH * i) / 4;
      gridSvg += `
        <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="#ECEFF7" stroke-width="1"/>
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#8C93AB" font-size="11">${val}</text>`;
    }

    let barsSvg = "";
    items.forEach((item, idx) => {
      const v = Number(item.value || 0);
      const h = Math.max(v > 0 ? 6 : 2, (v / yMax) * chartH);
      const x = startX + idx * (barW + barGap);
      const y = padT + chartH - h;
      const fill = item.color || (idx % 2 === 0 ? "#A78BFA" : "#8B5CF6");
      const label = String(item.label || "").slice(0, 11);
      barsSvg += `
        <g class="chart-bar-group">
          <title>${esc(item.fullLabel || item.label)}: ${v}</title>
          <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="6" fill="${fill}" class="chart-bar"/>
          <text x="${x + barW / 2}" y="${y - 5}" text-anchor="middle" fill="#4B506B" font-size="10.5" font-weight="600">${v}</text>
          <text x="${x + barW / 2}" y="${height - 20}" text-anchor="middle" fill="#646A84" font-size="10.5">${esc(label)}</text>
        </g>`;
    });

    return `
      <svg class="uni-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(opts.ariaLabel || 'Bar Chart')}">
        ${gridSvg}
        ${barsSvg}
      </svg>`;
  }

  /* Donut chart matching "Ticket Status Distribution" with centered total & right legend */
  function donutChart(segments, centerTotal, centerLabel = "Total Tickets") {
    const total = segments.reduce((acc, s) => acc + Number(s.value || 0), 0);
    const size = 176;
    const cx = size / 2;
    const cy = size / 2;
    const r = 64;
    const strokeW = 24;
    const circ = 2 * Math.PI * r;

    let offset = 0;
    let arcs = "";
    if (total === 0) {
      arcs = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#ECEFF7" stroke-width="${strokeW}"/>`;
    } else {
      segments.forEach((seg) => {
        const val = Number(seg.value || 0);
        if (val <= 0) return;
        const frac = val / total;
        const len = frac * circ;
        arcs += `
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none"
            stroke="${seg.color}" stroke-width="${strokeW}"
            stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}"
            stroke-dashoffset="${(-offset).toFixed(2)}"
            transform="rotate(-90 ${cx} ${cy})">
            <title>${esc(seg.label)}: ${val} (${(frac * 100).toFixed(1)}%)</title>
          </circle>`;
        offset += len;
      });
    }

    const legend = segments
      .map((seg) => {
        const val = Number(seg.value || 0);
        const pct = total > 0 ? ((val / total) * 100).toFixed(1) : "0.0";
        return `
          <div class="donut-legend-row">
            <span class="donut-legend-left">
              <span class="donut-dot" style="background:${seg.color}"></span>
              <span>${esc(seg.label)}</span>
            </span>
            <span class="donut-legend-val">${pct}% <small class="muted">(${val})</small></span>
          </div>`;
      })
      .join("");

    return `
      <div class="donut-wrap">
        <div class="donut-svg-box">
          <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(centerLabel)}">
            ${arcs}
          </svg>
          <div class="donut-center">
            <div class="donut-total">${esc(String(centerTotal != null ? centerTotal : total))}</div>
            <div class="donut-sub">${esc(centerLabel)}</div>
          </div>
        </div>
        <div class="donut-legend">${legend}</div>
      </div>`;
  }

  /* Simple clean trend line chart for Analytics */
  function trendChart(points) {
    if (!points || !points.length) {
      return '<div class="empty-chart">No trend activity yet.</div>';
    }
    const width = 560, height = 210, padL = 34, padR = 18, padT = 18, padB = 34;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;
    const maxVal = Math.max(2, ...points.map((p) => Math.max(p.created_count || 0, p.resolved_count || 0)));

    const stepX = points.length > 1 ? chartW / (points.length - 1) : 0;
    const mapX = (i) => (points.length > 1 ? padL + i * stepX : padL + chartW / 2);
    const mapY = (v) => padT + chartH - (v / maxVal) * chartH;

    const createdPts = points.map((p, i) => `${mapX(i).toFixed(1)},${mapY(p.created_count || 0).toFixed(1)}`).join(" ");
    const resolvedPts = points.map((p, i) => `${mapX(i).toFixed(1)},${mapY(p.resolved_count || 0).toFixed(1)}`).join(" ");

    let grid = "";
    for (let i = 0; i <= 3; i++) {
      const y = padT + chartH - (chartH * i) / 3;
      const val = Math.round((maxVal * i) / 3);
      grid += `<line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="#ECEFF7" stroke-width="1"/>
               <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#8C93AB" font-size="10.5">${val}</text>`;
    }

    const dots = points.map((p, i) => {
      const x = mapX(i);
      const y1 = mapY(p.created_count || 0);
      const y2 = mapY(p.resolved_count || 0);
      const showLbl = points.length <= 8 || i === 0 || i === points.length - 1 || i % Math.ceil(points.length / 6) === 0;
      return `
        <circle cx="${x}" cy="${y1}" r="4" fill="#6C3CE9"><title>${esc(p.day)} Created: ${p.created_count}</title></circle>
        <circle cx="${x}" cy="${y2}" r="4" fill="#22C55E"><title>${esc(p.day)} Resolved: ${p.resolved_count}</title></circle>
        ${showLbl ? `<text x="${x}" y="${height - 10}" text-anchor="middle" fill="#646A84" font-size="10">${esc(String(p.day).slice(5))}</text>` : ""}`;
    }).join("");

    return `
      <div>
        <svg class="uni-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Ticket Trend Chart">
          ${grid}
          ${points.length > 1 ? `<polyline fill="none" stroke="#6C3CE9" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${createdPts}"/>` : ""}
          ${points.length > 1 ? `<polyline fill="none" stroke="#22C55E" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${resolvedPts}"/>` : ""}
          ${dots}
        </svg>
        <div class="trend-legend">
          <span><i class="donut-dot" style="background:#6C3CE9"></i> Created</span>
          <span><i class="donut-dot" style="background:#22C55E"></i> Resolved</span>
        </div>
      </div>`;
  }

  return { barChart, donutChart, trendChart };
})();

}
export {};
