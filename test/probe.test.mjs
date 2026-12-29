import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { runProbe } from "../src/probe.mjs";
import { renderHtmlReport } from "../src/report.mjs";

test("runProbe stress-tests a local mock Solana L2 JSON-RPC server and renders HTML", async () => {
  let slot = 1000;
  const server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", chunk => { raw += chunk; });
    req.on("end", () => {
      const body = JSON.parse(raw);
      let result = null;
      if (body.method === "getHealth") result = "ok";
      else if (body.method === "getVersion") result = { "solana-core": "2.1.0-solieum" };
      else if (body.method === "getSlot") result = ++slot;
      else if (body.method === "getBlockHeight") result = 950;
      else if (body.method === "getLatestBlockhash") result = { value: { blockhash: "11111111111111111111111111111111", lastValidBlockHeight: 1200 } };
      else if (body.method === "getRecentPerformanceSamples") result = [{ numTransactions: 12000, samplePeriodSecs: 60 }];
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ jsonrpc: "2.0", id: body.id, result }));
    });
  });

  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  const url = `http://127.0.0.1:${addr.port}`;

  try {
    const report = await runProbe({ url, requests: 24, concurrency: 6 });
    assert.equal(report.node.health, "ok");
    assert.equal(report.burst.successCount, 24);
    assert.equal(report.burst.errorCount, 0);
    assert.ok(report.node.slotsAdvanced > 0);
    assert.equal(report.node.recentSampleTps, 200);

    const html = renderHtmlReport(report);
    assert.ok(html.includes("Solieum / Solana L2 RPC Probe Report"));
    assert.ok(html.includes("<svg"));
  } finally {
    server.close();
  }
});
