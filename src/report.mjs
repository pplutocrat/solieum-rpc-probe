function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function buildLatencyBarsSvg(latencies) {
  if (!latencies.length) return "<p>No samples</p>";
  const w = 640;
  const h = 140;
  const maxVal = Math.max(...latencies, 1);
  const barW = Math.max(2, Math.floor((w - 20) / latencies.length) - 1);
  const bars = latencies.map((v, i) => {
    const bh = Math.max(2, Math.round((v / maxVal) * (h - 24)));
    const x = 10 + i * (barW + 1);
    const y = h - 14 - bh;
    return `<rect x="${x}" y="${y}" width="${barW}" height="${bh}" fill="#1d4ed8" />`;
  }).join("");
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="Request latencies">
    <line x1="10" y1="${h - 14}" x2="${w - 10}" y2="${h - 14}" stroke="#cbd5e1" />
    ${bars}
  </svg>`;
}

export function renderHtmlReport(report) {
  const allLatencies = Object.values(report.byMethod || {}).flatMap(d => d.latencies || []);
  const rows = Object.entries(report.methodSummary || {}).map(([method, m]) => `
    <tr>
      <td><code>${esc(method)}</code></td>
      <td>${m.ok}</td>
      <td>${m.errors}</td>
      <td>${m.p50Ms} ms</td>
      <td>${m.p95Ms} ms</td>
      <td>${m.p99Ms} ms</td>
      <td>${m.maxMs} ms</td>
    </tr>
  `).join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Solieum RPC Probe Report</title>
  <style>
    body { font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 32px; }
    main { max-width: 820px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; padding: 28px; }
    h1 { margin: 0 0 6px; font-size: 22px; }
    .meta { color: #475569; font-size: 13px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .stat { border: 1px solid #e2e8f0; border-radius: 4px; padding: 12px; background: #f8fafc; }
    .stat .label { font-size: 12px; color: #475569; }
    .stat .val { font-size: 20px; font-weight: 600; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; margin-top: 12px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
    th { background: #f1f5f9; font-weight: 600; }
  </style>
</head>
<body>
  <main>
    <h1>Solieum / Solana L2 RPC Probe Report</h1>
    <div class="meta">Target: <code>${esc(report.targetUrl)}</code> &middot; Captured: ${esc(report.timestamp)}</div>
    <div class="grid">
      <div class="stat"><div class="label">Throughput</div><div class="val">${report.burst.throughputRps} req/s</div></div>
      <div class="stat"><div class="label">p50 / p95 Latency</div><div class="val">${report.burst.latency.p50Ms} / ${report.burst.latency.p95Ms} ms</div></div>
      <div class="stat"><div class="label">Error Rate</div><div class="val">${report.burst.errorRatePct}%</div></div>
      <div class="stat"><div class="label">Slots Advanced</div><div class="val">${report.node.slotsAdvanced ?? "n/a"}</div></div>
    </div>
    <h2>Request Latency Sequence</h2>
    ${buildLatencyBarsSvg(allLatencies)}
    <h2>Per-Method Breakdown</h2>
    <table>
      <thead><tr><th>Method</th><th>OK</th><th>Errors</th><th>p50</th><th>p95</th><th>p99</th><th>Max</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </main>
</body>
</html>`;
}
