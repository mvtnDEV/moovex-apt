// Prueba de punta a punta del panel y la app:  npm run e2e
//   Requiere la demo compilada (npm run demo:rebuild), Google Chrome y las dependencias de ../moovex-app.
// Recorre: importar 100 pedidos, recepcionar, despachar, entregar desde la app con foto, firma y RUT,
// revisar la evidencia en el panel, exportar la facturación, comprobar el rol de tienda y abrir la app sin servidor.
// Deja capturas y un resumen en e2e-resultados/. Termina con código distinto de 0 si algo falla.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const APP = resolve(ROOT, "..", "moovex-app");
const OUT = join(ROOT, "e2e-resultados");
const PORT = process.env.E2E_PORT || "3100";
const BASE = `http://localhost:${PORT}`;
const { chromium } = createRequire(join(APP, "package.json"))("playwright");
const XLSX = createRequire(join(ROOT, "package.json"))("xlsx");

fs.mkdirSync(OUT, { recursive: true });
const resumen = [];
function paso(texto) {
  resumen.push(texto);
  console.log(texto);
}
const captura = (pagina, nombre) => pagina.screenshot({ path: join(OUT, `${nombre}.png`) });
const responde = () => fetch(`${BASE}/login`).then((r) => r.ok).catch(() => false);

const servidor = spawn(process.execPath, [join(ROOT, "node_modules", "next", "dist", "bin", "next"), "start", "-p", PORT], { cwd: ROOT, stdio: "ignore" });
let navegador;
try {
  for (let i = 0; i < 60 && !(await responde()); i++) await new Promise((r) => setTimeout(r, 500));
  assert.ok(await responde(), "el servidor no respondió: ¿está compilada la demo?");

  navegador = await chromium.launch({ channel: "chrome", headless: true });
  const contexto = await navegador.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const errores = [];
  const panel = await contexto.newPage();
  panel.on("pageerror", (e) => errores.push(`panel: ${e.message}`));

  await panel.goto(`${BASE}/login`);
  await panel.getByText("usar").first().click();
  await panel.getByRole("button", { name: "Entrar", exact: true }).click();
  await panel.getByRole("link", { name: "Recepciones" }).first().click();
  await panel.getByRole("button", { name: "Nuevo pedido" }).click();
  await panel.getByRole("tab", { name: "Importar CSV" }).click();
  await panel.locator("input[type=file]").setInputFiles(join(ROOT, "scripts", "pedidos-100-demo.csv"));
  const importacion = await panel.getByText(/aceptadas/).first().innerText();
  assert.match(importacion, /100 aceptadas · 0 rechazadas/);
  paso(`Importación: ${importacion}`);
  await panel.getByRole("button", { name: "Confirmar importación" }).click();
  await panel.getByRole("button", { name: "Cerrar", exact: true }).last().click();
  await panel.getByRole("link", { name: /^Pedidos/ }).first().click();
  await panel.getByRole("button", { name: /^Recepcionar/ }).click();
  await panel.getByRole("button", { name: "Confirmar", exact: true }).click();
  await panel.waitForTimeout(800);
  await panel.getByRole("button", { name: /^Poner en camino/ }).click();
  await panel.getByRole("button", { name: "Confirmar", exact: true }).click();
  await panel.waitForTimeout(1500);
  paso("Panel: 100 pedidos recepcionados y puestos en camino");

  const app = await contexto.newPage();
  await app.setViewportSize({ width: 390, height: 844 });
  app.on("pageerror", (e) => errores.push(`app: ${e.message}`));
  await app.goto(`${BASE}/app/`);
  await app.waitForTimeout(2500);
  const pwa = await app.evaluate(async () => {
    const registro = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 15000))]);
    return { alcance: registro?.scope ?? null, manifiesto: document.querySelector('link[rel="manifest"]')?.getAttribute("href") ?? null };
  });
  assert.ok(pwa.alcance?.endsWith("/app/"), "el service worker no quedó registrado en /app/");
  assert.equal(pwa.manifiesto, "/app/manifest.webmanifest");
  paso(`PWA: service worker activo en ${new URL(pwa.alcance).pathname} y manifiesto enlazado`);

  await app.getByText("Conductor", { exact: true }).first().click();
  await app.waitForTimeout(2000);
  await captura(app, "01-app-ruta-del-conductor");
  await app.getByText(/Ir a (la )?parada/).first().click();
  await app.waitForTimeout(1200);
  await app.getByText(/^Entregar/).last().click();
  await app.waitForTimeout(1200);
  const subtitulo = await app.getByText(/#\d{6} · parada/).first().innerText();
  const numero = subtitulo.match(/#(\d{6})/)[1];

  const [selector] = await Promise.all([app.waitForEvent("filechooser"), app.getByTestId("foto").click()]);
  await selector.setFiles(join(ROOT, "scripts", "e2e-foto.png"));
  await app.waitForTimeout(1200);
  await app.getByPlaceholder("Nombre y apellido").fill("Camila Soto Rojas");
  await app.getByPlaceholder("12.345.678-9").fill("123456785");
  const firma = app.getByTestId("firma");
  const confirmar = app.getByText("Confirmar entrega", { exact: true }).last();
  await firma.scrollIntoViewIfNeeded();
  await confirmar.click({ force: true });
  await app.waitForTimeout(500);
  assert.ok(await firma.isVisible(), "se confirmó la entrega sin firma");
  paso("App: sin firma no se puede confirmar la entrega");
  const caja = await firma.boundingBox();
  await app.mouse.move(caja.x + 25, caja.y + 90);
  await app.mouse.down();
  for (let i = 1; i <= 30; i++) await app.mouse.move(caja.x + 25 + i * 9.5, caja.y + 70 + Math.sin(i / 2.2) * 38, { steps: 2 });
  await app.mouse.up();
  await app.waitForTimeout(600);
  await captura(app, "02-app-entrega-con-foto-y-firma");
  await confirmar.click();
  await app.waitForTimeout(1800);
  const entregas = await app.evaluate(() => JSON.parse(localStorage.getItem("moovex-demo-actions-v2") || "[]").filter((a) => a.type === "deliver"));
  assert.equal(entregas.length, 1);
  assert.ok(entregas[0].foto?.startsWith("data:image/jpeg"), "la entrega no lleva foto");
  assert.ok(entregas[0].firma?.startsWith("M"), "la entrega no lleva firma");
  assert.equal(entregas[0].receptorRut, "12.345.678-5");
  paso(`App: pedido #${numero} entregado con foto (${Math.round(entregas[0].foto.length / 1024)} KB), firma, nombre y RUT`);

  await panel.bringToFront();
  await panel.getByRole("link", { name: /^Pedidos/ }).first().click();
  await panel.getByPlaceholder(/Cliente, dirección/).fill(numero);
  await panel.waitForTimeout(600);
  await panel.locator("main tr").filter({ hasText: numero }).first().click();
  await panel.getByRole("link", { name: "Ficha completa" }).click();
  await panel.waitForTimeout(1200);
  const foto = panel.getByRole("img", { name: "Foto de la entrega" });
  const dibujo = panel.getByRole("img", { name: "Firma de quien recibe" });
  assert.ok(await foto.isVisible(), "el panel no muestra la foto");
  assert.ok(await dibujo.isVisible(), "el panel no muestra la firma");
  await dibujo.scrollIntoViewIfNeeded();
  await captura(panel, "03-panel-evidencia-de-entrega");
  paso("Panel: la ficha del pedido muestra la foto, la firma, quién recibió y su RUT");

  await panel.getByRole("link", { name: "Facturación" }).first().click();
  await panel.waitForTimeout(1200);
  const [descarga] = await Promise.all([panel.waitForEvent("download"), panel.getByRole("button", { name: "Exportar detalle" }).click()]);
  const planilla = join(OUT, descarga.suggestedFilename());
  await descarga.saveAs(planilla);
  const libro = XLSX.read(fs.readFileSync(planilla));
  assert.deepEqual(libro.SheetNames, ["Resumen", "Detalle"]);
  const filas = Object.fromEntries(XLSX.utils.sheet_to_json(libro.Sheets.Resumen, { header: 1 }));
  assert.equal(filas.Total, filas.Neto + filas["IVA 19%"]);
  await captura(panel, "04-panel-facturacion");
  paso(`Facturación: ${descarga.suggestedFilename()} con neto ${filas.Neto}, IVA ${filas["IVA 19%"]} y total ${filas.Total}`);

  const tienda = await contexto.newPage();
  await tienda.goto(`${BASE}/login`);
  await tienda.evaluate(() => sessionStorage.clear());
  await tienda.goto(`${BASE}/login`);
  await tienda.getByText("usar").nth(1).click();
  await tienda.getByRole("button", { name: "Entrar", exact: true }).click();
  await tienda.waitForURL(/\/recepciones/);
  assert.equal(await tienda.getByRole("link", { name: "Facturación" }).count(), 0, "la tienda ve Facturación en el menú");
  await tienda.goto(`${BASE}/facturacion`);
  await tienda.waitForURL(/\/recepciones/, { timeout: 10000 });
  paso("Roles: una tienda no ve Facturación y al abrir su dirección vuelve a Recepciones");
  await tienda.close();

  await app.bringToFront();
  await app.goto(`${BASE}/app/`);
  await app.waitForTimeout(7000);
  servidor.kill();
  await new Promise((r) => setTimeout(r, 1500));
  assert.ok(!(await responde()), "el servidor sigue encendido");
  const sinRed = await contexto.newPage();
  await sinRed.setViewportSize({ width: 390, height: 844 });
  await sinRed.goto(`${BASE}/app/`);
  await sinRed.getByText("Conductor", { exact: true }).first().waitFor({ timeout: 15000 });
  await captura(sinRed, "05-app-sin-conexion");
  paso("PWA: con el servidor apagado, la app abre desde la copia guardada");

  assert.deepEqual(errores, []);
  paso("Sin errores de página. Resultado: todos los pasos aprobados.");
} finally {
  fs.writeFileSync(join(OUT, "resumen.txt"), resumen.join("\n") + "\n", "utf8");
  await navegador?.close();
  servidor.kill();
}
