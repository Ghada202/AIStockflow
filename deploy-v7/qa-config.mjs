import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
export const ROLES = ["ADMIN", "MANAGER", "EMPLOYEE"];

/** Never send local staging credentials to a non-loopback host. */
export function loopbackOrigin(value = "http://127.0.0.1:8089") {
    const url = new URL(value);
    if (url.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
        url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
        throw new Error("Use a local HTTP origin only (e.g. http://127.0.0.1:8089).");
    }
    return url.origin;
}

export function readAccounts({ env = process.env, directory = root } = {}) {
    const file = path.join(directory, "qa-accounts.local.json");
    let saved = {};
    if (existsSync(file)) {
        try { saved = JSON.parse(readFileSync(file, "utf8")); }
        catch { throw new Error("qa-accounts.local.json is invalid JSON."); }
    }
    const accounts = {};
    for (const role of ROLES) {
        const email = env[`STOCKFLOW_${role}_EMAIL`] || saved?.[role]?.email ||
            (role === "ADMIN" ? "admin@stockflow.local" : "");
        let password = env[`STOCKFLOW_${role}_PASSWORD`] || saved?.[role]?.password || "";
        if (!password && role === "ADMIN" && email === "admin@stockflow.local") {
            const secret = path.join(directory, "secrets", "admin_password");
            if (existsSync(secret)) password = readFileSync(secret, "utf8");
        }
        if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
            throw new Error("Missing local QA credentials for " + role + ". Configure all three accounts before full testing.");
        }
        accounts[role] = { email, password };
    }
    return accounts;
}

export function optionalPositiveId(value, label) {
    if (value == null || value === "") return undefined;
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
        throw new Error("Invalid " + label);
    }
    return Number(value);
}
