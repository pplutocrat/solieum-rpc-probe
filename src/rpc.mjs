export async function rpcCall(url, method, params = [], { timeoutMs = 8000, fetchImpl = fetch } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = performance.now();
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: controller.signal
    });
    const latencyMs = performance.now() - started;
    if (!res.ok) {
      return { ok: false, method, status: res.status, latencyMs, error: `HTTP ${res.status}` };
    }
    const body = await res.json();
    if (body.error) {
      return { ok: false, method, status: res.status, latencyMs, error: body.error.message || JSON.stringify(body.error) };
    }
    return { ok: true, method, status: res.status, latencyMs, result: body.result };
  } catch (err) {
    return {
      ok: false,
      method,
      status: 0,
      latencyMs: performance.now() - started,
      error: err instanceof Error ? err.message : String(err)
    };
  } finally {
    clearTimeout(timer);
  }
}

export function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

export function summarizeLatencies(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const avg = sorted.length ? sorted.reduce((s, x) => s + x, 0) / sorted.length : 0;
  return {
    count: sorted.length,
    minMs: sorted.length ? Number(sorted[0].toFixed(2)) : 0,
    avgMs: Number(avg.toFixed(2)),
    p50Ms: percentile(sorted, 50),
    p95Ms: percentile(sorted, 95),
    p99Ms: percentile(sorted, 99),
    maxMs: sorted.length ? Number(sorted[sorted.length - 1].toFixed(2)) : 0
  };
}
