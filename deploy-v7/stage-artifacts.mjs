// Cross-platform staging (no PowerShell execution-policy changes).
// node stage-artifacts.mjs <built V7 jar> <V7 Vite dist> [--replace]
import { createHash, randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { cpSync, copyFileSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));
const [jarArg, distArg, ...flags] = process.argv.slice(2);
function fail(message) { throw new Error(message); }
function filesUnder(directory) {
    const result = [];
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const file = path.join(directory, entry.name);
        if (entry.isSymbolicLink()) fail("Unexpected symbolic link in distribution.");
        if (entry.isDirectory()) result.push(...filesUnder(file));
        else if (entry.isFile()) result.push(file);
        else fail("Unexpected special file in distribution.");
    }
    return result;
}
function sha256(file) { return createHash("sha256").update(readFileSync(file)).digest("hex"); }

function run() {
    if (!jarArg || !distArg || flags.some(f => f !== "--replace") || flags.length > 1) {
        fail("Usage: node stage-artifacts.mjs <backend.jar> <frontend-dist> [--replace]");
    }
    const jar = path.resolve(jarArg);
    const dist = path.resolve(distArg);
    if (!lstatSync(jar).isFile() || !jar.endsWith(".jar") || lstatSync(jar).size === 0) fail("Invalid JAR file.");
    if (!lstatSync(dist).isDirectory()) fail("Invalid dist directory.");
    const jarExecutable = process.env.JAVA_HOME
        ? path.join(process.env.JAVA_HOME, "bin", process.platform === "win32" ? "jar.exe" : "jar")
        : "jar";
    const entries = spawnSync(jarExecutable, ["tf", jar], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
    if (entries.error || entries.status !== 0) fail("Cannot inspect JAR. Use a JDK 21+ with jar available.");
    const names = new Set(entries.stdout.split(/\r?\n/));
    for (const required of [
        "org/springframework/boot/loader/launch/JarLauncher.class",
        "BOOT-INF/classes/com/stockflow/ai/controller/StockForecastController.class",
        "BOOT-INF/classes/com/stockflow/ai/service/AiForecastClient.class",
    ]) {
        if (!names.has(required)) fail("Not the expected executable StockFlow V7 JAR: missing " + required);
    }
    if (![...names].some(n => n.startsWith("BOOT-INF/classes/db/migration/V19__") && n.endsWith(".sql"))) {
        fail("Missing V19 commercial migration in the executable JAR.");
    }
    const all = filesUnder(dist);
    const index = path.join(dist, "index.html");
    if (!all.includes(index) || lstatSync(index).size === 0) fail("dist/index.html is missing.");
    const html = readFileSync(index, "utf8");
    const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)];
    if (!scripts.length) fail("No Vite scripts found in index.html.");
    for (const [, src] of scripts) {
        if (/^(?:[a-z]+:|\/\/)/i.test(src)) fail("Expected all bundled entry scripts to be local.");
        const file = path.resolve(dist, src.replace(/^\/+/,"").split(/[?#]/)[0]);
        if (!all.includes(file) || lstatSync(file).size === 0) fail("Missing bundled script: " + src);
    }
    const js = all.filter(file => /\.m?js$/.test(file)).map(file => readFileSync(file, "utf8"));
    if (!js.some(content => content.includes("/ai/stock-forecast")) ||
        !js.some(content => content.includes("/stock-forecasts"))) {
        fail("The V7 AI module is missing from the bundle. Build the Step 7.3/7.4 frontend first.");
    }
    // This marker check cannot prove the exact runtime Axios base URL:
    // prepare-release-v7.mjs forces /api and the live checks verify the gateway.
    const target = path.join(root, "artifacts");
    if (existsSync(target) && !flags.includes("--replace")) fail("artifacts/ exists. Use --replace to keep a backup.");
    if (dist === target || dist.startsWith(target + path.sep) || jar.startsWith(target + path.sep)) {
        fail("Use freshly built source artifacts outside the deployment artifacts/ folder.");
    }
    const stamp = new Date().toISOString().replace(/[:.]/g, "-") + "-" + randomBytes(4).toString("hex");
    const next = path.join(root, "artifacts.next-" + stamp);
    const previous = path.join(root, "artifacts.previous-" + stamp);
    mkdirSync(next);
    let movedPrevious = false;
    try {
        copyFileSync(jar, path.join(next, "app.jar"));
        cpSync(dist, path.join(next, "dist"), { recursive: true, errorOnExist: true });
        const manifest = {
            createdAt: new Date().toISOString(),
            backendSha256: sha256(path.join(next, "app.jar")),
            frontend: filesUnder(path.join(next, "dist")).map(file => ({
                path: path.relative(path.join(next, "dist"), file).split(path.sep).join("/"),
                sha256: sha256(file),
            })).sort((a, b) => a.path.localeCompare(b.path)),
        };
        writeFileSync(path.join(next, "release.json"), JSON.stringify(manifest, null, 2) + "\n");
        if (existsSync(target)) {
            if (!flags.includes("--replace")) fail("artifacts/ appeared concurrently.");
            renameSync(target, previous);
            movedPrevious = true;
        }
        renameSync(next, target);
        console.log("V7 artifacts staged. JAR SHA-256:", manifest.backendSha256);
        console.log("Frontend files:", manifest.frontend.length);
        if (movedPrevious) console.log("Previous artifacts kept:", path.basename(previous));
    } catch (error) {
        if (movedPrevious && !existsSync(target)) renameSync(previous, target);
        if (existsSync(next)) rmSync(next, { recursive: true, force: true });
        throw error;
    }
}
try { run(); } catch (error) { console.error(error.message); process.exitCode = 1; }
