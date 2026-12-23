import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { loopbackOrigin, readAccounts, optionalPositiveId } from "../qa-config.mjs";
import { createTransport, smoke, full } from "../verify-staging.mjs";

const html = '<html><script type="module" src="/assets/index.js"></script></html>';
const reply = (body, status = 200, contentType = "application/json") =>
    new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers:{ "content-type":contentType } });

test("QA credentials are scoped to loopback origins", () => {
    assert.equal(loopbackOrigin("http://127.0.0.1:8089"), "http://127.0.0.1:8089");
    for (const value of ["https://example.org", "http://localhost:8089/path", "http://user@localhost:8089", "http://localhost:8089/?x=1"]) {
        assert.throws(() => loopbackOrigin(value));
    }
    assert.throws(() => optionalPositiveId("1.5", "ID"));
    assert.equal(optionalPositiveId("123", "ID"), 123);
});

test("transport refuses cross-origin and redirects, forwards JWT and timeouts", async () => {
    let request;
    const get = createTransport("http://127.0.0.1:8089", async (url, options) => {
        request = { url, options };
        return reply({});
    });
    await assert.rejects(get("https://example.org/test", { token: "fixture" }), /cross-origin/);
    await get("/api/ai/stock-forecast", { token: "fixture", timeout: 65_000 });
    assert.equal(request.url.pathname, "/api/ai/stock-forecast");
    assert.equal(request.options.redirect, "manual");
    assert.equal(request.options.headers.Authorization, "Bearer fixture");
    assert.ok(request.options.signal instanceof AbortSignal);
});

test("all three test accounts are required; bootstrap password is local only", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "stockflow-qa-"));
    try {
        mkdirSync(path.join(directory, "secrets"));
        writeFileSync(path.join(directory, "secrets", "admin_password"), "fixture-only-admin");
        assert.throws(() => readAccounts({ env:{}, directory }), /MANAGER/);
        writeFileSync(path.join(directory, "qa-accounts.local.json"), JSON.stringify({
            MANAGER:{email:"manager@test.local",password:"fixture"},
            EMPLOYEE:{email:"employee@test.local",password:"fixture"},
        }));
        assert.equal(readAccounts({env:{},directory}).ADMIN.password, "fixture-only-admin");
    } finally { rmSync(directory,{recursive:true,force:true}); }
});

function healthyMock(route) {
    if (route === "/" || route.startsWith("/stock-forecasts") || route === "/commercial/reports" || route === "/purchase-orders/1") {
        return reply(html, 200, "text/html");
    }
    if (route === "/assets/index.js") return reply("export {}", 200, "application/javascript");
    if (route === "/healthz" || route === "/api/health") return reply("ok", 200, "text/plain");
    if (route === "/internal/v1/forecast") return reply("not found",404,"text/plain");
    return reply({},401);
}
test("valid smoke paths pass", async () => smoke(async route => healthyMock(route)));
test("smoke fails if guest forecast is exposed", async () => {
    await assert.rejects(smoke(async route => route.startsWith("/api/ai/") ? reply({},200) : healthyMock(route)), /Guest request not denied/);
});
test("smoke fails if Spring is down even with healthy Nginx", async () => {
    await assert.rejects(smoke(async route => route === "/api/health" ? reply("",502) : healthyMock(route)), /Health endpoint failed/);
});
const accounts = Object.fromEntries(["ADMIN","MANAGER","EMPLOYEE"].map(role=>[role,{email:role,password:"fixture"}]));
function mockFull({ exposed = false, realModel = true, noStock = false } = {}) {
    return async (route, options = {}) => {
        const role = options.token?.split(":")[0];
        if (route === "/api/auth/login") return reply({accessToken:options.body.email + ":fixture-token-for-tests-only"});
        if (route === "/api/users/me") return reply({role:"ROLE_"+role,active:true});
        if (route === "/api/warehouses/active/summary") return reply([{id:1,active:true,defaultWarehouse:true}]);
        if (route === "/api/warehouse-stocks/warehouse/1/summary") return reply(noStock ? [] : [{warehouseId:1,productId:11}]);
        if (route.startsWith("/api/ai/")) {
            const p = new URL(route,"http://localhost").searchParams;
            if (p.get("horizonDays")==="14") return reply({},400);
            return reply({seriesIncluded:p.has("productId"),modelVersion:"7.1.0",summary:{forecastedProducts:realModel?1:0},
                products:[{productId:11,model:realModel?"MOVING_AVERAGE_28":null}]});
        }
        return reply({},exposed?200:403);
    };
}
const decodeFixture = (body, scope) => {
    assert.equal(body.seriesIncluded, scope.productId !== undefined);
    return body;
};
test("full mode validates all roles and horizons", async () => {
    const result = await full(mockFull(), accounts, decodeFixture, {requireModel:true});
    assert.equal(result.realModel,true);
});
test("full mode rejects employee financial access", async () => {
    await assert.rejects(full(mockFull({exposed:true}), accounts, decodeFixture), /Employee management API/);
});
test("no historical model must not pass require-model", async () => {
    await assert.rejects(full(mockFull({realModel:false}), accounts, decodeFixture, {requireModel:true}), /eligible/);
});
test("a blank database cannot pass the authenticated integration gate", async () => {
    await assert.rejects(full(mockFull({noStock:true}), accounts, decodeFixture), /No active warehouse/);
});
