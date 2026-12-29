# solieum-rpc-probe

Zero-dependency CLI and HTML report generator for stress-testing Solana Layer 2 (Solieum) testnet JSON-RPC endpoints.

## What it checks

- Node health, version, slot progression, and recent performance sample TPS
- Concurrent JSON-RPC burst across `getSlot`, `getBlockHeight`, and `getLatestBlockhash`
- Per-method p50, p95, p99, and max latency, throughput (req/s), and error rate
- Self-contained HTML report with an inline SVG latency sequence chart

## Usage

```bash
# Run tests against an in-process mock RPC server
npm test

# Stress-test any Solieum or Solana testnet RPC endpoint
node src/cli.mjs --url https://your-solieum-testnet-rpc --requests 60 --concurrency 10 --json out.json --html report.html
```

## License

MIT. Built by `type33dev` for the Solieum Solana L2 Testnet Builder Bounty on DoraHacks.
