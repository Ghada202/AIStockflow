import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

type TestRole = "ADMIN" | "MANAGER" | "EMPLOYEE";

function credentials(role: TestRole) {
    const email = process.env[`STOCKFLOW_${role}_EMAIL`];
    const password = process.env[`STOCKFLOW_${role}_PASSWORD`];
    return email && password ? { email, password } : undefined;
}

async function signIn(page: Page, role: TestRole) {
    const account = credentials(role);
    if (!account) {
        test.skip(true, `Configure local ${role} test-account environment variables.`);
        return;
    }

    await page.goto("/login");
    const email = page.locator(
        process.env.STOCKFLOW_LOGIN_EMAIL_SELECTOR ?? 'input[type="email"], input[name="email"]',
    ).first();
    const password = page.locator(
        process.env.STOCKFLOW_LOGIN_PASSWORD_SELECTOR ?? 'input[type="password"]',
    ).first();
    const submit = page.locator(
        process.env.STOCKFLOW_LOGIN_SUBMIT_SELECTOR ?? 'button[type="submit"]',
    ).first();
    await email.fill(account.email);
    await password.fill(account.password);
    await submit.click();
    // Verify the authenticated role, not just that login navigated away.
    await expect(page).toHaveURL(new RegExp(`/${role.toLowerCase()}/dashboard/?(?:[?#].*)?$`));
}

test("Guest cannot access commercial reports directly", async ({ page }) => {
    await page.goto("/commercial/reports");
    await expect(page).toHaveURL(/\/login(?:[?#].*)?$/);
});

test("Employee dashboard has operational data but no management requests or financial panels", async ({ page }) => {
    await signIn(page, "EMPLOYEE");

    const paths: string[] = [];
    page.on("request", request => {
        if (request.method() === "GET") paths.push(new URL(request.url()).pathname);
    });
    await page.goto("/commercial/dashboard");
    await expect(page.getByRole("heading", { name: "Operations", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Financial overview", exact: true })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Supplier balances", exact: true })).toHaveCount(0);
    expect(paths.some(path => path.endsWith("/api/purchase-orders/summaries"))).toBeTruthy();
    expect(paths.some(path => path.endsWith("/api/purchase-orders"))).toBeFalsy();
    expect(paths.some(path => path.endsWith("/api/sales-orders/management"))).toBeFalsy();
    expect(paths.some(path => /\/api\/purchase-orders\/\d+\/payments$/.test(path))).toBeFalsy();
});

test("Employee cannot open management-only routes or choose financial reports", async ({ page }) => {
    await signIn(page, "EMPLOYEE");
    for (const path of ["/customers", "/settings/company", "/payments/purchases/1"]) {
        await page.goto(path);
        await expect(page).toHaveURL(/\/403(?:[?#].*)?$/);
    }
    await page.goto("/commercial/reports");
    await expect(page.getByRole("heading", { name: "Commercial reports", exact: true })).toBeVisible();
    const report = page.getByLabel("Report", { exact: true });
    await expect(report.locator("option", { hasText: "Purchase orders" })).toHaveCount(1);
    await expect(report.locator("option", { hasText: "Supplier payments" })).toHaveCount(0);
    await expect(report.locator("option", { hasText: "Financial overview" })).toHaveCount(0);
});

for (const role of ["ADMIN", "MANAGER"] as const) {
    test(`${role} can open commercial finance and report choices`, async ({ page }) => {
        await signIn(page, role);
        await page.goto("/commercial/dashboard");
        await expect(page.getByRole("heading", { name: "Financial overview", exact: true })).toBeVisible();
        await page.goto("/commercial/reports");
        const select = page.getByLabel("Report", { exact: true });
        await expect(select.locator("option", { hasText: "Supplier payments" })).toHaveCount(1);
        await expect(select.locator("option", { hasText: "Financial overview" })).toHaveCount(1);
    });
}

test("Backend itself rejects employee access to management API", async ({ page }) => {
    await signIn(page, "EMPLOYEE");
    const safeRequest = page.waitForRequest(request =>
        request.method() === "GET" && new URL(request.url()).pathname.endsWith("/api/purchase-orders/summaries"),
    );
    await page.goto("/commercial/dashboard");
    const request = await safeRequest;
    const authorization = await request.headerValue("authorization");
    if (!authorization) throw new Error("Expected the existing JWT client to send an Authorization header.");

    // Reuse only the student's own ephemeral test-session header. Never print,
    // persist or add the credential to traces or source files.
    const url = new URL(request.url());
    const paths = [
        url.pathname.replace(/\/summaries$/, ""),
        url.pathname.replace(/\/purchase-orders\/summaries$/, "/sales-orders/management"),
        url.pathname.replace(/\/purchase-orders\/summaries$/, "/purchase-orders/1/payments"),
    ];
    for (const path of paths) {
        const target = new URL(path, url.origin);
        const response = await page.request.get(target.href, {
            headers: { Authorization: authorization },
        });
        expect(response.status()).toBe(403);
        await response.dispose();
    }
});

test("Seeded Admin report downloads a genuine Excel workbook and CSV", async ({ page }) => {
    test.skip(process.env.STOCKFLOW_E2E_EXPORTS !== "1", "Enable only on a seeded local/test database with purchase records.");
    await signIn(page, "ADMIN");
    await page.goto("/commercial/reports");
    await page.getByLabel("Report", { exact: true }).selectOption("PURCHASES");
    const from = process.env.STOCKFLOW_E2E_FROM;
    const to = process.env.STOCKFLOW_E2E_TO;
    if (from && to) {
        // Fill end date first so an older test fixture period can be selected.
        await page.getByLabel("To (Tunisia date)", { exact: true }).fill(to);
        await page.getByLabel("From (Tunisia date)", { exact: true }).fill(from);
    }
    await page.getByRole("button", { name: "Generate report" }).click();
    await expect(page.getByRole("button", { name: "Export Excel" })).toBeEnabled();

    const xlsxEvent = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export Excel" }).click();
    const xlsx = await xlsxEvent;
    expect(xlsx.suggestedFilename()).toMatch(/\.xlsx$/);
    expect((await readFile(await xlsx.path())).subarray(0, 4).toString("hex")).toBe("504b0304");

    const csvEvent = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export CSV" }).click();
    const csv = await csvEvent;
    expect(csv.suggestedFilename()).toMatch(/\.csv$/);
    const csvBytes = await readFile(await csv.path());
    expect(csvBytes.subarray(0, 3).toString("hex")).toBe("efbbbf");
    expect(csvBytes.toString("utf8")).toContain("Reference");
});
