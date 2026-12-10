// Smoke test for the API routes. Usage: BASE_URL=http://localhost:3000 npm run smoke
const BASE = process.env.BASE_URL || "http://localhost:3000";
const SAMPLE = "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg";
const checks = [
  ["portfolio", `/api/portfolio?address=${SAMPLE}&currency=MZN`, (j) => Array.isArray(j.holdings) && typeof j.total === "number"],
  ["quote", `/api/quote?mint=SOL&amount=1`, (j) => typeof j.values?.MZN === "number"],
  ["search", `/api/search?q=bonk`, (j) => Array.isArray(j.results) && j.results.length > 0],
];
let fail = 0;
for (const [name, path, ok] of checks) {
  const t0 = Date.now();
  try {
    const r = await fetch(BASE + path);
    const j = await r.json();
    const pass = r.ok && ok(j);
    if (!pass) fail++;
    console.log(`${pass ? "PASS" : "FAIL"} ${name} ${r.status} ${Date.now() - t0}ms`);
  } catch (e) {
    fail++;
    console.log(`FAIL ${name} ${e.message}`);
  }
  await new Promise((r) => setTimeout(r, 2500)); // public API rate limits
}
process.exit(fail ? 1 : 0);
