// Non-destructive logical backup of the V7 staging database only.
// Binary stdout is written directly to a file (safe for Windows PowerShell 5).
import { spawnSync } from "node:child_process";
import { openSync, closeSync, mkdirSync, readSync, renameSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";

const root = path.dirname(fileURLToPath(import.meta.url));
const prefix = ["compose", "-p", "stockflow-v7-staging", "-f", "compose.yaml", "--env-file", ".env"];
const dir = path.join(root, "backups");
mkdirSync(dir, { recursive: true, mode: 0o700 });
const stamp = new Date().toISOString().replace(/[:.]/g, "-") + "-" + randomBytes(4).toString("hex");
const temp = path.join(dir, "stockflow-v7-" + stamp + ".incomplete");
const target = path.join(dir, "stockflow-v7-" + stamp + ".dump");
let fd;
try {
    fd = openSync(temp, "wx", 0o600);
    const result = spawnSync("docker", [...prefix, "exec", "-T", "db", "sh", "-ec",
        'export PGPASSWORD="$(cat /run/secrets/db_password)"; exec pg_dump -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc'],
        { cwd: root, stdio: ["ignore", fd, "inherit"], timeout: 600_000 });
    closeSync(fd); fd = undefined;
    if (result.error || result.status !== 0 || statSync(temp).size < 5) throw new Error("pg_dump failed.");
    fd = openSync(temp, "r");
    const magic = Buffer.alloc(5);
    readSync(fd, magic, 0, 5, 0);
    if (magic.toString("ascii") !== "PGDMP") throw new Error("Invalid backup signature.");
    const list = spawnSync("docker", [...prefix, "exec", "-T", "db", "pg_restore", "--list"],
        { cwd: root, stdio: [fd, "ignore", "inherit"], timeout: 120_000 });
    if (list.error || list.status !== 0) throw new Error("pg_restore --list failed.");
    closeSync(fd); fd = undefined;
    renameSync(temp, target);
    console.log("Backup created and archive catalog verified:", path.relative(root, target));
    console.log("A restore test into a separate empty database is still required.");
} catch (error) {
    if (fd !== undefined) closeSync(fd);
    rmSync(temp, { force: true });
    console.error("Backup failed:", error.message);
    process.exitCode = 1;
}
