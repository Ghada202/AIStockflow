// StockFlow V6.16: local, target-neutral frontend release gate.
// Run from stockflow-frontend: node scripts/prepare-release.mjs
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);

const required = [
    "package.json",
    "package-lock.json",
    "node_modules/vitest/vitest.mjs",
    "src/app/router.tsx",
    "src/context/Auth.tsx",
    "vitest.qa.config.ts",
    "playwright.qa.config.ts",
    "qa/unit/commercial-permissions.test.mjs",
    "qa/unit/commercial-dashboard.test.mjs",
    "qa/unit/commercial-reports.test.mjs",
    "qa/unit/polish.test.mjs",
];

for (const file of required) {
    if (!existsSync(file)) {
        console.error(`Missing ${file}. Install Steps 6.1–6.15 first, and retain package-lock.json.`);
        process.exit(1);
    }
}

const apiUrl = (process.env.VITE_API_URL || "/api").replace(/\/+$/, "");
let validUrl = apiUrl === "/api";
if (!validUrl) {
    try {
        const url = new URL(apiUrl);
        validUrl = url.protocol === "https:" &&
            url.pathname.endsWith("/api") && !url.username && !url.password &&
            !url.search && !url.hash;
    } catch { /* Invalid URL. */ }
}
if (!validUrl) {
    console.error("VITE_API_URL must be /api (same origin) or an HTTPS URL ending in /api.");
    process.exit(1);
}
process.env.VITE_API_URL = apiUrl;

function run(command, args) {
    console.log(`\n> ${command} ${args.join(" ")}`);
    // Only fixed commands below. Windows uses cmd.exe for npm.cmd.
    const windowsNpm = process.platform === "win32" && command === "npm";
    const result = windowsNpm
        ? spawnSync("cmd.exe", ["/d", "/s", "/c", "npm", ...args], { stdio: "inherit", env: process.env })
        : spawnSync(command, args, { stdio: "inherit", env: process.env });
    if (result.error || result.status !== 0) {
        console.error("Release gate failed; do not deploy this build.");
        process.exit(result.status ?? 1);
    }
}

run("npm", ["run", "build"]);
run(process.execPath, [
    "--experimental-strip-types", "--test",
    "qa/unit/commercial-permissions.test.mjs",
    "qa/unit/commercial-dashboard.test.mjs",
    "qa/unit/commercial-reports.test.mjs",
    "qa/unit/polish.test.mjs",
]);
// Run all previously installed React/API tests without network install.
run(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", "vitest.qa.config.ts"]);

const dist = path.join(root, "dist");
const index = path.join(dist, "index.html");
if (!existsSync(index) || statSync(index).size === 0) {
    console.error("No dist/index.html. This script expects the standard Vite output directory.");
    process.exit(1);
}
const html = readFileSync(index, "utf8");
const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)];
if (!scripts.length) {
    console.error("No bundled JavaScript found in dist/index.html.");
    process.exit(1);
}
for (const [, source] of scripts) {
    if (/^(https?:)?\/\//i.test(source)) continue;
    const outputFile = path.join(dist, source.replace(/^\/?\.\//, "").replace(/^\//, ""));
    if (!existsSync(outputFile) || statSync(outputFile).size === 0) {
        console.error(`Missing build asset: ${source}`);
        process.exit(1);
    }
}

const assetsDir = path.join(dist, "assets");
const assets = existsSync(assetsDir) ? readdirSync(assetsDir, { withFileTypes: true }).filter(file => file.isFile()) : [];
console.log(`\nFrontend release gate passed. Built asset files: ${assets.length}.`);
console.log("Next: deploy to staging and run the live Playwright suite against its URL.");
