// Inspect only container status, published ports and network membership, never environment variables.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.dirname(fileURLToPath(import.meta.url));
const prefix = ["compose", "-p", "stockflow-v7-staging", "-f", "compose.yaml", "--env-file", ".env"];
const need = (ok, msg) => { if (!ok) throw new Error(msg); };
function run(args) {
    const result = spawnSync("docker", args, { cwd: root, encoding: "utf8", timeout: 30_000 });
    need(!result.error && result.status === 0, "Docker inspection failed.");
    return result.stdout.trim();
}
try {
    const containers = {};
    for (const service of ["db", "ai", "backend", "web"]) {
        const id = run([...prefix, "ps", "--status", "running", "-q", service]);
        need(/^[a-f0-9]{12,64}$/.test(id), "Expected one running " + service + " container.");
        const portMap = JSON.parse(run(["inspect", "--format", "{{json .NetworkSettings.Ports}}", id]));
        const networks = JSON.parse(run(["inspect", "--format", "{{json .NetworkSettings.Networks}}", id]));
        const health = run(["inspect", "--format", "{{.State.Health.Status}}", id]);
        need(health === "healthy", service + " is not healthy (" + health + ").");
        const bindings = Object.entries(portMap || {}).flatMap(([port, list]) => (list || []).map(binding => ({ port, ...binding })));
        if (service === "web") {
            need(bindings.length === 1 && bindings[0].port === "80/tcp" && bindings[0].HostIp === "127.0.0.1",
                "Web port must be published on IPv4 loopback only.");
            console.log("Web listening on 127.0.0.1:" + bindings[0].HostPort);
        } else need(bindings.length === 0, service + " has a published host port.");
        containers[service] = new Set(Object.keys(networks));
    }
    for (const service of ["db", "ai", "backend", "web"]) {
        const expected = service === "backend" ? ["app","data"] : service === "web" ? ["app"] : ["data"];
        need(containers[service].size === expected.length &&
            expected.every(name => containers[service].has("stockflow-v7-staging_" + name)),
            "Unexpected network membership for " + service);
    }
    need(run(["network","inspect","--format","{{.Internal}}","stockflow-v7-staging_data"]) === "true",
        "The DB/AI network must be internal.");
    console.log("PASS: four healthy services, isolated AI/database, loopback-only web.");
} catch (error) {
    console.error("FAIL:", error.message);
    process.exitCode = 1;
}
