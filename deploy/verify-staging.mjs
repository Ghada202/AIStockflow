// Read-only HTTP checks. No credentials required or printed.
// Usage: node verify-staging.mjs http://127.0.0.1:8088
import assert from "node:assert/strict";

const base = new URL(process.argv[2] || "http://127.0.0.1:8088");
if (base.username || base.password || base.search || base.hash || base.pathname !== "/") {
    throw new Error("Use an origin-only staging URL without credentials.");
}
if (base.protocol !== "https:" &&
    !(base.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname))) {
    throw new Error("Use HTTPS except for local loopback staging.");
}

async function get(route) {
    return fetch(new URL(route, base), { redirect: "manual", signal: AbortSignal.timeout(15_000) });
}

const root = await get("/");
assert.equal(root.status, 200, "Frontend index is not reachable");
const html = await root.text();
assert.match(root.headers.get("content-type") || "", /text\/html/i);
const asset = html.match(/<script\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
assert.ok(asset, "Missing bundled JavaScript");
const assetUrl = new URL(asset, base);
assert.equal(assetUrl.origin, base.origin, "Expected a same-origin frontend asset");
const assetResponse = await get(assetUrl.pathname + assetUrl.search);
assert.equal(assetResponse.status, 200, "Built script not found");
assert.doesNotMatch(assetResponse.headers.get("content-type") || "", /text\/html/i, "JS URL served the SPA instead");
assert.ok((await assetResponse.arrayBuffer()).byteLength > 0, "Empty JS asset");

for (const route of ["/commercial/reports", "/purchase-orders/1", "/payments/invoices/1"]) {
    const response = await get(route);
    assert.equal(response.status, 200, `SPA fallback failed for ${route}`);
    assert.equal(await response.text(), html, `Deep link did not serve the frontend entry for ${route}`);
}

for (const route of ["/api/users/me", "/api/purchase-orders/summaries"]) {
    const response = await get(route);
    assert.ok([401, 403].includes(response.status), `Expected unauthenticated access to be denied for ${route}, got ${response.status}`);
    await response.arrayBuffer();
}
console.log("PASS: entry point, bundled asset, three SPA deep links, and two unauthenticated API checks.");
console.log("This is routing/transport smoke testing, not proof of role authorization or database readiness.");
