import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
    testDir: "./qa/e2e",
    testMatch: "**/*.spec.ts",
    fullyParallel: false,
    workers: 1,
    retries: 0,
    timeout: 60_000,
    expect: { timeout: 20_000 },
    reporter: [["list"]],
    outputDir: "qa-results/e2e",
    use: {
        baseURL: process.env.STOCKFLOW_BASE_URL ?? "http://localhost:5173",
        ...devices["Desktop Chrome"],
        acceptDownloads: true,
        trace: "off",
        screenshot: "off",
        video: "off",
    },
});
