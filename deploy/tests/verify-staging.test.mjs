import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const verifier = fileURLToPath(new URL("../verify-staging.mjs", import.meta.url));
const html = '<!doctype html><html><script type="module" src="/assets/index-test.js"></script></html>';

async function check(mode) {
    const server = createServer((req, res) => {
        if (req.url?.startsWith("/api/") && mode !== "api-fallback") {
            res.writeHead(401, { "content-type": "application/json" });
            res.end("{}");
        } else if (req.url === "/assets/index-test.js" && mode !== "asset-fallback") {
            res.writeHead(200, { "content-type": "text/javascript" });
            res.end("console.log('test');");
        } else {
            res.writeHead(200, { "content-type": "text/html" });
            res.end(mode === "broken-deep-link" && req.url === "/commercial/reports" ? "<html>wrong</html>" : html);
        }
    });
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    const port = server.address().port;
    let output = "";
    try {
        const result = await new Promise((resolve, reject) => {
            const child = spawn(process.execPath, [verifier, `http://127.0.0.1:${port}`], { stdio: ["ignore", "pipe", "pipe"] });
            child.stdout.on("data", data => { output += data; });
            child.stderr.on("data", data => { output += data; });
            child.on("error", reject);
            child.on("close", resolve);
        });
        return { result, output };
    } finally {
        await new Promise(resolve => server.close(resolve));
    }
}
test("valid mock SPA and protected API pass", async () => {
    const { result, output } = await check("ok");
    assert.equal(result, 0, output);
    assert.match(output, /PASS:/);
});
test("SPA fallback on an API route is rejected", async () => {
    const { result, output } = await check("api-fallback");
    assert.notEqual(result, 0);
    assert.match(output, /unauthenticated access/);
});
test("SPA fallback on JS asset is rejected", async () => {
    const { result, output } = await check("asset-fallback");
    assert.notEqual(result, 0);
    assert.match(output, /JS URL served the SPA instead/);
});
test("broken React deep link is rejected", async () => {
    const { result, output } = await check("broken-deep-link");
    assert.notEqual(result, 0);
    assert.match(output, /Deep link did not serve/);
});
