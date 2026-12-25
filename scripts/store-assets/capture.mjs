// Capturas de frayrentcar.com con Chromium (CDP). No envía reservas.
// Uso: node scripts/store-assets/capture.mjs
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = "store-assets/raw";
mkdirSync(OUT, { recursive: true });
const BASE = "https://frayrentcar.com";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(process.env.CHROMIUM ?? "chromium", [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
  "--remote-debugging-port=9333", "--user-data-dir=/tmp/store-chrome", "--lang=es-DO", "about:blank",
], { stdio: "ignore" });

let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  target = await fetch("http://127.0.0.1:9333/json").then((r) => r.json()).then((l) => l.find((t) => t.type === "page")).catch(() => null);
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); pending.get(m.id)?.(m); pending.delete(m.id); };
const send = (method, params = {}) => new Promise((resolve, reject) => {
  pending.set(++id, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const run = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;

await send("Page.enable");
await send("Network.setBypassServiceWorker", { bypass: true });
await send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: false });

const settle = async () => {
  await sleep(1500);
  await run(`Promise.race([Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(()=>{}))]), new Promise(r=>setTimeout(r,12000))])`);
  await sleep(2500);
};
const go = async (path) => { await send("Page.navigate", { url: BASE + path }); await sleep(2500); await settle(); };
const shot = async (name) => {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, "base64"));
  console.log("ok", name);
};
// Desplaza el contenedor de la pantalla visible hasta que `js` (un elemento) quede a `top` px.
const scrollTo = async (js, top) => {
  const found = await run(`(()=>{const el=${js}; if(!el) return false; let p=el.parentElement;
    while(p && !(p.scrollHeight>p.clientHeight+5 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p=p.parentElement;
    if(!p) return false; p.scrollTop += el.getBoundingClientRect().top - ${top}; return true;})()`);
  if (!found) console.log("no se pudo desplazar:", js);
  await settle();
};
const byText = (t) => `[...document.querySelectorAll('div,span')].find(e=>e.children.length===0 && e.textContent.trim().startsWith(${JSON.stringify(t)}) && e.offsetParent!==null)`;
const byTest = (t) => `document.querySelector('[data-testid="${t}"]')`;
const click = async (js) => {
  const p = await run(`(()=>{const el=${js}; if(!el) return null; el.scrollIntoView({block:'center'}); const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
  if (!p) throw new Error("No encontrado: " + js);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", ...p, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...p, button: "left", clickCount: 1 });
  await sleep(700);
};

try {
  await go("/");
  await shot("01-inicio");
  await scrollTo(byText("FLOTA SELECCIONADA"), 70);
  await shot("02-flota");
  await go("/vehicle/10");
  await shot("03-vehiculo");
  await scrollTo(byText("1. Selecciona"), 70);
  // Fechas de ejemplo: del 8 al 18 del mes siguiente (no se envía nada).
  const next = new Date(); next.setDate(1); next.setMonth(next.getMonth() + 1);
  const ym = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
  const title = `${byText("Diciembre ")} || ${byText("Enero ")}`;
  const chevron = await run(`(()=>{const t=${title}; if(!t) return null; const row=t.parentElement; const b=row.lastElementChild; b.setAttribute('data-testid','next-month'); return true;})()`);
  if (chevron) await click(byTest("next-month"));
  await click(byTest(`calendar-day-${ym}-08`));
  await click(byTest(`calendar-day-${ym}-18`));
  await scrollTo(byText("1. Selecciona"), 70);
  await shot("04-fechas");
  await go("/contact");
  await shot("05-contacto");
} finally {
  ws.close();
  chrome.kill();
}
