#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { runProbe } from "./probe.mjs";
import { renderHtmlReport } from "./report.mjs";

function parseArgs(argv) {
  const out = { url: process.env.SOLIEUM_RPC_URL || "https://api.devnet.solana.com", requests: 40, concurrency: 8, html: "", json: "" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--url" && argv[i + 1]) out.url = argv[++i];
    else if (a === "--requests" && argv[i + 1]) out.requests = Number(argv[++i]);
    else if (a === "--concurrency" && argv[i + 1]) out.concurrency = Number(argv[++i]);
    else if (a === "--html" && argv[i + 1]) out.html = argv[++i];
    else if (a === "--json" && argv[i + 1]) out.json = argv[++i];
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const report = await runProbe({ url: args.url, requests: args.requests, concurrency: args.concurrency });
  const clean = { ...report };
  delete clean.byMethod;

  if (args.json) writeFileSync(args.json, JSON.stringify(clean, null, 2));
  if (args.html) writeFileSync(args.html, renderHtmlReport(report));

  console.log(JSON.stringify(clean, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
