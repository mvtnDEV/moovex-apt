// Genera las capturas de la app: sirve dist/ (expo export --platform web),
// abre cada pantalla en tamaño iPhone con ?escena=<preset> y guarda:
//   capturas/sueltas/NN-nombre.png  (1170×2532, @3x)
//   capturas/marco/NN-nombre.png    (la misma dentro de un marco de iPhone)
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright";

const ROOT = resolve("dist");
const OUT = resolve("capturas");
if (!existsSync(join(ROOT, "index.html"))) {
  console.error("Falta dist/. Corre primero: npm run export:web");
  process.exit(1);
}

const ESCENAS = [
  ["01-login", "/", "login", "9:41"],
  ["02-bodega-inicio", "/bodega", "inicio", "11:12"],
  ["03-escaner", "/bodega/escanear", "escaner", "11:16"],
  ["04-escaner-pack", "/bodega/escanear", "pack", "11:19"],
  ["05-escaner-alerta", "/bodega/escanear", "alerta", "11:21"],
  ["06-revisar-lote", "/bodega/lote", "lote", "11:33"],
  ["07-lote-recepcionado", "/bodega/listo", "listo", "11:34"],
  ["08-mi-ruta", "/conductor", "ruta", "14:46"],
  ["09-mapa-ruta", "/conductor/mapa", "mapa", "14:47"],
  ["10-detalle-parada", "/conductor/parada/siguiente", "parada", "14:52"],
  ["11-entrega", "/conductor/entregar/siguiente", "entregar", "14:53"],
  ["12-incidencia", "/conductor/incidencia/siguiente", "incidencia", "14:55"],
  ["13-cierre-dia", "/conductor/cierre", "cierre", "17:43"],
];

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".ttf": "font/ttf", ".ico": "image/x-icon", ".json": "application/json", ".css": "text/css" };

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = join(ROOT, path);
  if (!file.startsWith(ROOT) || !existsSync(file) || statSync(file).isDirectory()) file = join(ROOT, "index.html"); // SPA
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;

mkdirSync(join(OUT, "sueltas"), { recursive: true });
mkdirSync(join(OUT, "marco"), { recursive: true });

// Usa el Chromium de Playwright o, si no está, un navegador Chromium instalado
const LOCALES = [process.env.BROWSER_PATH, "C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"].filter(Boolean);
const executablePath = LOCALES.find((p) => existsSync(p));
const browser = await chromium.launch(executablePath ? { executablePath } : {});
const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: "es-CL", timezoneId: "America/Santiago" });

const solo = process.argv[2]; // opcional: capturar solo las que contengan este texto
for (const [name, path, escena, hora] of ESCENAS) {
  if (solo && !name.includes(solo)) continue;
  const page = await phone.newPage();
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.goto(`${base}${path}?escena=${escena}&hora=${hora}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  if (errores.length) console.warn(`  ! ${name}: ${errores.join(" | ")}`);
  await page.screenshot({ path: join(OUT, "sueltas", `${name}.png`) });
  await page.close();
  console.log(`ok ${name}`);
}

// Versión con marco de iPhone
const frame = await browser.newContext({ viewport: { width: 520, height: 1040 }, deviceScaleFactor: 2 });
for (const [name] of ESCENAS) {
  if (solo && !name.includes(solo)) continue;
  const img = readFileSync(join(OUT, "sueltas", `${name}.png`)).toString("base64");
  const page = await frame.newPage();
  await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent;display:grid;place-items:center;height:1040px">
    <div style="width:430px;height:884px;border-radius:68px;background:linear-gradient(145deg,#2c3340,#0c1018 45%,#1d232d);padding:20px;box-sizing:border-box;box-shadow:0 0 0 1.5px #3a4250 inset,0 40px 80px -20px rgba(0,0,0,.55),0 18px 30px -12px rgba(0,0,0,.4);position:relative">
      <div style="position:absolute;left:-3px;top:180px;width:3px;height:34px;background:#232a35;border-radius:2px"></div>
      <div style="position:absolute;left:-3px;top:236px;width:3px;height:64px;background:#232a35;border-radius:2px"></div>
      <div style="position:absolute;left:-3px;top:312px;width:3px;height:64px;background:#232a35;border-radius:2px"></div>
      <div style="position:absolute;right:-3px;top:262px;width:3px;height:100px;background:#232a35;border-radius:2px"></div>
      <div style="width:390px;height:844px;border-radius:50px;overflow:hidden;position:relative;background:#000">
        <img src="data:image/png;base64,${img}" style="width:390px;height:844px;display:block"/>
        <div style="position:absolute;top:11px;left:50%;transform:translateX(-50%);width:124px;height:36px;border-radius:20px;background:#000"></div>
        <div style="position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:136px;height:5px;border-radius:3px;background:rgba(255,255,255,.75)"></div>
      </div>
    </div></body></html>`);
  await page.screenshot({ path: join(OUT, "marco", `${name}.png`), omitBackground: true });
  await page.close();
}

await browser.close();
server.close();
console.log(`\nListo: ${OUT}`);
