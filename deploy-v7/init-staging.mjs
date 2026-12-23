// Creates local file-backed secrets once; never overwrites an existing database password.
import { randomBytes } from "node:crypto";
import { chmodSync, copyFileSync, existsSync, mkdirSync, renameSync, rmSync, writeFileSync, constants } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));
const target = path.join(root, "secrets");
const dotenv = path.join(root, ".env");

if (existsSync(target)) {
    console.error("secrets/ already exists. Keep these keys; do not regenerate against an initialized volume.");
    process.exit(1);
}

const temp = path.join(root, "secrets.next-" + randomBytes(8).toString("hex"));
mkdirSync(temp, { mode: 0o700 });
try {
    // 64-byte Base64 secret for JWT libraries that decode the signing key.
    // Other keys contain only ASCII and are safe for configtree / shell loading.
    const secrets = {
        db_password: randomBytes(32).toString("hex"),
        jwt_secret: randomBytes(64).toString("base64"),
        admin_password: "Sf7!" + randomBytes(24).toString("base64url") + "a9",
        ai_token: randomBytes(32).toString("hex"),
    };
    for (const [name, value] of Object.entries(secrets)) {
        // Container users must read mounted files. On Unix the surrounding
        // private directory (0700) protects access via the host filesystem.
        const file = path.join(temp, name);
        writeFileSync(file, value, { flag: "wx", mode: 0o644 });
        if (process.platform !== "win32") chmodSync(file, 0o644);
    }
    if (existsSync(target)) throw new Error("Secret directory appeared concurrently; refusing overwrite.");
    renameSync(temp, target);
    if (!existsSync(dotenv)) copyFileSync(path.join(root, ".env.example"), dotenv, constants.COPYFILE_EXCL);
} catch (err) {
    if (existsSync(temp)) rmSync(temp, { recursive: true, force: true });
    console.error("Secret initialization failed. If secrets/ now exists, preserve it and inspect .env locally.");
    process.exit(1);
}
console.log("Local V7 secrets created. Values were not printed.");
console.log("Admin email: admin@stockflow.local");
console.log("Read secrets/admin_password privately on your own computer only.");
