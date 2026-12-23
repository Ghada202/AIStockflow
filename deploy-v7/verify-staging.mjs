// Read-only gateway and authenticated integration test (login POST only).
// node --experimental-strip-types verify-staging.mjs http://127.0.0.1:8089 [--full] [--require-model]
import { pathToFileURL } from "node:url";
import { loopbackOrigin, readAccounts, ROLES, optionalPositiveId } from "./qa-config.mjs";

const isId = value => Number.isSafeInteger(value) && value > 0;
function need(condition, message) { if (!condition) throw new Error(message); }

export function createTransport(origin, fetchImpl = fetch) {
    const base = loopbackOrigin(origin);
    return async (route, options = {}) => {
        const url = new URL(route, base);
        need(url.origin === base, "Refusing cross-origin request.");
        const headers = { Accept: "application/json", ...(options.token ? { Authorization: "Bearer " + options.token } : {}) };
        if (options.body !== undefined) headers["Content-Type"] = "application/json";
        return fetchImpl(url, {
            method: options.body === undefined ? "GET" : "POST",
            headers, body: options.body === undefined ? undefined : JSON.stringify(options.body),
            redirect: "manual", signal: AbortSignal.timeout(options.timeout || 15_000),
        });
    };
}

async function json(response, label, status = 200) {
    need(response.status === status, label + ": expected " + status + ", got " + response.status);
    need(/(?:application\/json|\+json)/i.test(response.headers.get("content-type") || ""), label + ": not JSON");
    try { return await response.json(); } catch { throw new Error(label + ": invalid JSON"); }
}

export async function smoke(get) {
    const root = await get("/");
    need(root.status === 200 && /text\/html/i.test(root.headers.get("content-type") || ""), "Frontend entry unavailable.");
    const html = await root.text();
    const asset = html.match(/<script\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
    need(asset && !/^(?:[a-z]+:|\/\/)/i.test(asset), "Missing local Vite bundle.");
    const bundle = await get(asset);
    need(bundle.status === 200 && !/text\/html/i.test(bundle.headers.get("content-type") || "") &&
        (await bundle.arrayBuffer()).byteLength > 0, "Vite asset unavailable.");
    for (const route of ["/stock-forecasts", "/stock-forecasts?warehouseId=1&horizonDays=7", "/commercial/reports", "/purchase-orders/1"]) {
        const response = await get(route);
        need(response.status === 200 && await response.text() === html, "SPA deep link failed: " + route);
    }
    for (const route of ["/healthz", "/api/health"]) {
        const response = await get(route);
        need(response.status === 200 && !/text\/html/i.test(response.headers.get("content-type") || ""),
            "Health endpoint failed: " + route);
        await response.arrayBuffer();
    }
    for (const route of ["/api/users/me", "/api/ai/stock-forecast?warehouseId=1&horizonDays=30"]) {
        const response = await get(route);
        need([401, 403].includes(response.status), "Guest request not denied: " + route);
        await response.arrayBuffer();
    }
    const internal = await get("/internal/v1/forecast");
    need(internal.status === 404, "Private FastAPI route is not blocked by the gateway.");
    await internal.arrayBuffer();
    console.log("PASS: SPA, assets, Spring/Nginx health, guest API denial, private route blocked.");
}

async function signIn(get, role, credentials) {
    const login = await json(await get("/api/auth/login", { body: credentials }), role + " login");
    const token = login?.accessToken;
    need(typeof token === "string" && token.length > 20, role + " login did not return an access token.");
    const user = await json(await get("/api/users/me", { token }), role + " identity");
    need(user?.role === "ROLE_" + role && user.active === true, role + " credentials have the wrong role or inactive account.");
    return token;
}

function forecastRoute(scope) {
    const params = new URLSearchParams({ warehouseId: String(scope.warehouseId), horizonDays: String(scope.horizonDays) });
    if (scope.productId !== undefined) params.set("productId", String(scope.productId));
    return "/api/ai/stock-forecast?" + params;
}

async function chooseFixture(get, token, wantedWarehouse, wantedProduct) {
    const warehouses = await json(await get("/api/warehouses/active/summary", { token }), "Warehouse lookup");
    need(Array.isArray(warehouses), "Expected warehouse summary array.");
    const active = warehouses.filter(w => w?.active === true && isId(w.id) &&
        (wantedWarehouse === undefined || wantedWarehouse === w.id))
        .sort((a,b) => Number(b.defaultWarehouse === true) - Number(a.defaultWarehouse === true));
    for (const w of active.slice(0, 20)) {
        const stocks = await json(await get(`/api/warehouse-stocks/warehouse/${w.id}/summary`, { token }), "Stock lookup");
        need(Array.isArray(stocks), "Expected stock summary array.");
        const products = stocks.filter(row => row?.warehouseId === w.id && isId(row.productId));
        const match = products.find(row => wantedProduct === undefined || row.productId === wantedProduct);
        if (match) return { warehouseId: w.id, productId: match.productId, stockCount: products.length };
    }
    throw new Error("No active warehouse with product stock found. Create staging stock via the normal UI, or set QA IDs.");
}

export async function full(get, accounts, decodeForecast, options = {}) {
    const admin = await signIn(get, "ADMIN", accounts.ADMIN);
    const fixture = await chooseFixture(get, admin, options.warehouseId, options.productId);
    let realModel = false;
    let productId = fixture.productId;
    for (const role of ROLES) {
        const token = role === "ADMIN" ? admin : await signIn(get, role, accounts[role]);
        const overviewScope = { warehouseId: fixture.warehouseId, horizonDays: 30 };
        const overview = await get(forecastRoute(overviewScope), { token, timeout: 65_000 });
        if (fixture.stockCount > 500 && overview.status === 422) {
            console.log("INFO: " + role + " warehouse cap enforced; checking individual product instead.");
            await overview.arrayBuffer();
        } else {
            const result = decodeForecast(await json(overview, role + " warehouse forecast"), overviewScope);
            need(result.products.length > 0, role + " forecast is empty despite selected stock.");
            if (role === "ADMIN" && options.productId === undefined) {
                productId = result.products.find(p => p.model !== null)?.productId ?? productId;
            }
            if (result.summary.forecastedProducts > 0) realModel = true;
        }
        for (const horizonDays of role === "ADMIN" ? [7, 30, 90] : [7]) {
            const scope = { warehouseId: fixture.warehouseId, horizonDays, productId };
            const detail = decodeForecast(await json(await get(forecastRoute(scope), { token, timeout: 65_000 }),
                role + " product forecast (" + horizonDays + " days)"), scope);
            need(detail.seriesIncluded && detail.products.length === 1 && typeof detail.modelVersion === "string",
                role + " did not return an AI product result.");
            if (detail.products[0].model !== null) realModel = true;
        }
        const invalid = await get(forecastRoute({ warehouseId: fixture.warehouseId, horizonDays: 14 }), { token });
        need(invalid.status === 400, role + " invalid horizon not rejected.");
        await invalid.arrayBuffer();

        if (role === "EMPLOYEE") {
            for (const route of ["/api/sales-orders/management", "/api/purchase-orders"]) {
                const refused = await get(route, { token });
                need(refused.status === 403, "Employee management API was not denied: " + route);
                await refused.arrayBuffer();
            }
        }
        console.log("PASS: " + role + " identity, forecast product, scope checks" + (role === "EMPLOYEE" ? ", finance blocked." : "."));
    }
    // A model-null product is proof of a real service call, but not of trained
    // demand forecasting using historical commercial sales.
    if (!realModel) {
        console.log("INFO: No eligible model in live data. ML accuracy is NOT validated against this database.");
        if (options.requireModel) throw new Error("At least one product with eligible confirmed-sales history is required.");
    } else console.log("PASS: At least one real database product produced a predictive model.");
    console.log("PASS: Authenticated V7 API integration with all three roles.");
    return { realModel };
}

async function main() {
    const args = process.argv.slice(2);
    const origin = loopbackOrigin(args.find(a => !a.startsWith("--")));
    need(args.filter(a => !a.startsWith("--")).length <= 1 &&
        args.filter(a => a.startsWith("--")).every(a => ["--full","--require-model"].includes(a)), "Invalid arguments.");
    const fullMode = args.includes("--full");
    need(fullMode || !args.includes("--require-model"), "--require-model requires --full.");
    const get = createTransport(origin);
    await smoke(get);
    if (!fullMode) {
        console.log("SMOKE ONLY: run with --full, then the internal AI and browser tests, for integration validation.");
        return;
    }
    const accounts = readAccounts();
    const { decodeForecast } = await import("../stockflow-frontend/src/features/stock-forecast/utils/forecastDomain.ts");
    await full(get, accounts, decodeForecast, {
        warehouseId: optionalPositiveId(process.env.STOCKFLOW_QA_WAREHOUSE_ID, "QA warehouse ID"),
        productId: optionalPositiveId(process.env.STOCKFLOW_QA_PRODUCT_ID, "QA product ID"),
        requireModel: args.includes("--require-model"),
    });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    // Never print error objects containing response headers, bodies or credentials.
    main().catch(error => { console.error("FAIL:", error instanceof Error ? error.message : "Verification failed."); process.exitCode = 1; });
}
