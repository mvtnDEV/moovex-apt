// Levanta solo el panel SaaS (sin la app móvil):  npm run panel
//   - Si falta, compila el panel (next build).
//   - Arranca el servidor y abre http://localhost:3000/login
// `npm run panel:rebuild` vuelve a compilar antes de arrancar.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { get } from "node:http";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = process.env.PORT || "3000";
const URL = `http://localhost:${PORT}/login`;
const rebuild = process.argv.includes("--rebuild");
const npx = process.platform === "win32" ? "npx.cmd" : "npx";

if (rebuild || !existsSync(join(ROOT, ".next", "BUILD_ID"))) {
  console.log("→ Compilando el panel…");
  const r = spawnSync(npx, ["next", "build"], { cwd: ROOT, stdio: "inherit", shell: process.platform === "win32" });
  if (r.status !== 0) {
    console.error("\nError: Falló la compilación");
    process.exit(r.status ?? 1);
  }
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
