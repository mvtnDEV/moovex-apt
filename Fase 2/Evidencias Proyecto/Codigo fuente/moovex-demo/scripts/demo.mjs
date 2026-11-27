// Levanta toda la demo con un comando:  npm run demo
//   - Si falta, exporta moovex-app a web dentro de public/app (ruta /app).
//   - Si falta, compila el panel (next build).
//   - Arranca el servidor y abre http://localhost:3000/demo
// `npm run demo:rebuild` vuelve a exportar la app y a compilar el panel.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { get } from "node:http";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const APP_DIR = resolve(ROOT, "..", "moovex-app");
const PUBLIC_APP = join(ROOT, "public", "app");
const PORT = process.env.PORT || "3000";
const URL = `http://localhost:${PORT}/demo`;
const rebuild = process.argv.includes("--rebuild");
const npx = process.platform === "win32" ? "npx.cmd" : "npx";

function run(cmd, args, cwd, env = {}) {
  const r = spawnSync(cmd, args, { cwd, stdio: "inherit", shell: process.platform === "win32", env: { ...process.env, ...env } });
  if (r.status !== 0) {
    console.error(`\nError: Falló: ${cmd} ${args.join(" ")}`);
    process.exit(r.status ?? 1);
  }
}

if (rebuild || !existsSync(join(PUBLIC_APP, "index.html"))) {
  if (!existsSync(join(APP_DIR, "package.json"))) {
    console.error(`Error: No encuentro moovex-app en ${APP_DIR}`);
    process.exit(1);
  }
  console.log("→ Exportando moovex-app a web (/app)…");
  rmSync(PUBLIC_APP, { recursive: true, force: true });
  run(npx, ["expo", "export", "--platform", "web", "--output-dir", PUBLIC_APP], APP_DIR, { MOOVEX_BASE_URL: "/app" });
}

if (rebuild || !existsSync(join(ROOT, ".next", "BUILD_ID"))) {
  console.log("→ Compilando el panel…");
  run(npx, ["next", "build"], ROOT);
}

console.log(`→ Arrancando en ${URL}`);
const server = spawn(npx, ["next", "start", "-p", PORT], { cwd: ROOT, stdio: "inherit", shell: process.platform === "win32" });
server.on("exit", (code) => process.exit(code ?? 0));
process.on("SIGINT", () => server.kill());

// Abre el navegador cuando el servidor ya responde
let tries = 0;
const timer = setInterval(() => {
  get(URL, (res) => {
    res.resume();
    if (res.statusCode && res.statusCode < 500) {
      clearInterval(timer);
      const open =
        process.platform === "win32" ? ["cmd", ["/c", "start", "", URL]] : process.platform === "darwin" ? ["open", [URL]] : ["xdg-open", [URL]];
      spawn(open[0], open[1], { stdio: "ignore", detached: true }).unref();
    }
  }).on("error", () => {});
  if (++tries > 60) clearInterval(timer);
}, 1000);
