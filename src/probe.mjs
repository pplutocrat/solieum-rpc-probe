import { rpcCall, summarizeLatencies } from "./rpc.mjs";

const DEFAULT_METHODS = [
  ["getSlot", []],
  ["getBlockHeight", []],
  ["getLatestBlockhash", [{ commitment: "confirmed" }]]
];

export async function runProbe({
  url,
  requests = 40,
  concurrency = 8,
  timeoutMs = 8000,
  fetchImpl = fetch
}) {
  if (!url) throw new Error("RPC url is required");

  // 1. Baseline metadata calls
  const [health, version, slotStart, perf] = await Promise.all([
    rpcCall(url, "getHealth", [], { timeoutMs, fetchImpl }),
    rpcCall(url, "getVersion", [], { timeoutMs, fetchImpl }),
    rpcCall(url, "getSlot", [], { timeoutMs, fetchImpl }),
    rpcCall(url, "getRecentPerformanceSamples", [5], { timeoutMs, fetchImpl })
  ]);

  // 2. Concurrent stress burst
  const results = [];
  let cursor = 0;
  const burstStarted = performance.now();

  async function worker() {
    while (true) {
      const i = cursor++;
      if (i >= requests) break;
      const [method, params] = DEFAULT_METHODS[i % DEFAULT_METHODS.length];
      const out = await rpcCall(url, method, params, { timeoutMs, fetchImpl });
      results.push(out);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, requests) }, () => worker());
  await Promise.all(workers);
  const burstDurationMs = performance.now() - burstStarted;

  const slotEnd = await rpcCall(url, "getSlot", [], { timeoutMs, fetchImpl });

  // 3. Aggregate metrics
  const okResults = results.filter(r => r.ok);
  const errResults = results.filter(r => !r.ok);
  const byMethod = {};
  for (const r of results) {
    if (!byMethod[r.method]) byMethod[r.method] = { ok: 0, errors: 0, latencies: [] };
    if (r.ok) byMethod[r.method].ok++;
    else byMethod[r.method].errors++;
    byMethod[r.method].latencies.push(r.latencyMs);
  }
  const methodSummary = {};
  for (const [m, d] of Object.entries(byMethod)) {
    methodSummary[m] = {
      ok: d.ok,
      errors: d.errors,
      ...summarizeLatencies(d.latencies)
    };
  }

  let sampleTps = null;
  if (perf.ok && Array.isArray(perf.result) && perf.result.length > 0) {
    const totals = perf.result.reduce((acc, s) => {
      acc.txs += Number(s.numTransactions || 0);
      acc.secs += Number(s.samplePeriodSecs || 0);
      return acc;
    }, { txs: 0, secs: 0 });
    if (totals.secs > 0) sampleTps = Number((totals.txs / totals.secs).toFixed(1));
  }

  const slotsAdvanced =
    slotStart.ok && slotEnd.ok && typeof slotStart.result === "number" && typeof slotEnd.result === "number"
      ? slotEnd.result - slotStart.result
      : null;

  return {
    targetUrl: url,
    timestamp: new Date().toISOString(),
    config: { requests, concurrency, timeoutMs },
    node: {
      health: health.ok ? health.result : health.error,
      version: version.ok ? version.result : null,
      slotStart: slotStart.ok ? slotStart.result : null,
      slotEnd: slotEnd.ok ? slotEnd.result : null,
      slotsAdvanced,
      recentSampleTps: sampleTps
    },
    burst: {
      durationMs: Number(burstDurationMs.toFixed(2)),
      throughputRps: Number(((requests / (burstDurationMs / 1000)) || 0).toFixed(2)),
      successCount: okResults.length,
      errorCount: errResults.length,
      errorRatePct: Number(((errResults.length / Math.max(1, requests)) * 100).toFixed(2)),
      latency: summarizeLatencies(results.map(r => r.latencyMs))
    },
    byMethod,
    methodSummary
  };
}
