// Monta las imágenes de las tiendas a partir de store-assets/raw.
// Uso: node scripts/store-assets/compose.mjs
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, globSync } from "node:fs";
import { resolve } from "node:path";

const OUT = "store-assets/entrega";
const url = (p) => "file://" + resolve(p);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const font = (w, name) => {
  const f = globSync(`node_modules/.pnpm/@expo-google-fonts+inter*/node_modules/@expo-google-fonts/inter/**/Inter_${w}${name}.ttf`)[0];
  if (!f) throw new Error("No se encontró la fuente Inter " + w);
  return `@font-face{font-family:I;font-weight:${w};src:url("${url(f)}")}`;
};
const css = `${font(500, "Medium")}${font(700, "Bold")}
*{margin:0;padding:0;box-sizing:border-box}body{font-family:I;background:#070709;color:#FAFAFC;overflow:hidden}
.gold{color:#E8BE4B}`;

const slides = [
  { raw: "01-inicio", tag: "FRAY RENT CAR · RD", title: "Renta tu carro en <span class=gold>República Dominicana</span>", sub: "Entrega en aeropuertos y atención 24/7" },
  { raw: "02-flota", tag: "NUESTRA FLOTA", title: "Fotos reales, <span class=gold>precios claros</span>", sub: "Tarifa por día en USD", bar: 58 },
  { raw: "03-vehiculo", tag: "VIAJA TRANQUILO", title: "Con <span class=gold>seguro incluido</span>", sub: "Conoce cada vehículo antes de reservar" },
  { raw: "04-fechas", tag: "ELIGE TUS FECHAS", title: "Más días, <span class=gold>mejor precio</span>", sub: "Descuentos y total al instante", bar: 48 },
  { raw: "05-contacto", tag: "SIN COMPLICACIONES", title: "Coordina por <span class=gold>WhatsApp</span>", sub: "Te confirmamos disponibilidad o una opción similar" },
];

// Lienzo base de 1000 de ancho; `h` cambia según la proporción de cada tienda.
const slide = (s, w, h, android) => {
  const H = Math.round((h / w) * 1000);
  const phoneH = H - 500 - 50; // debajo del titular
  const screenH = phoneH - 28, screenW = Math.round((screenH * 402) / 874), k = screenW / 402;
  return `<style>${css}
  .c{width:1000px;height:${H}px;zoom:${w / 1000};position:relative;background:radial-gradient(900px 700px at 50% 62%,rgba(232,190,75,.20),transparent 70%),#070709;text-align:center}
  header{height:500px;padding:70px 60px 0;display:flex;flex-direction:column;align-items:center;gap:26px}
  .tag{font-weight:700;font-size:24px;letter-spacing:6px;color:#E8BE4B}
  h1{font-size:76px;line-height:1.08;letter-spacing:-2px;text-wrap:balance}
  p{font-weight:500;font-size:32px;color:#B9B9C6;text-wrap:balance}
  .phone{margin:0 auto;width:${screenW + 28}px;height:${phoneH}px;padding:14px;border-radius:${android ? 58 : 78}px;background:#1b1b21;border:2px solid #4a4230;box-shadow:0 40px 90px #000}
  .screen{position:relative;width:${screenW}px;height:${screenH}px;border-radius:${android ? 44 : 64}px;overflow:hidden;background:#070709}
  .screen img{width:100%;display:block}
  .bar{position:absolute;left:0;right:0;top:0;height:${s.bar * k}px;background:#070709}
  .cam{position:absolute;left:50%;transform:translateX(-50%);top:${11 * k}px;background:#000;border-radius:99px;width:${(android ? 22 : 112) * k}px;height:${(android ? 22 : 32) * k}px}
  </style><div class=c><header><div class=tag>${s.tag}</div><h1>${s.title}</h1><p>${s.sub}</p></header>
  <div class=phone><div class=screen><img src="${url(`store-assets/raw/${s.raw}.png`)}">${s.bar ? "<div class=bar></div>" : ""}<div class=cam></div></div></div></div>`;
};

const feature = `<style>${css}
.c{width:1024px;height:500px;position:relative;overflow:hidden}
img.bg{position:absolute;right:0;top:0;width:620px;height:500px;object-fit:cover;object-position:center 62%}
.fade{position:absolute;inset:0;background:linear-gradient(90deg,#070709 40%,rgba(7,7,9,.75) 52%,transparent 75%)}
.t{position:absolute;left:64px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:18px;width:480px}
h1{font-size:64px;line-height:1.02;letter-spacing:-2px}p{font-size:25px;line-height:1.35;font-weight:500;color:#D5D5DF}
.l{width:90px;height:5px;background:#E8BE4B;border-radius:3px}
</style><div class=c><img class=bg src="${url("store-assets/raw/car.jpg")}"><div class=fade></div>
<div class=t><h1>Fray <span class=gold>Rent Car</span></h1><div class=l></div><p>Alquiler de vehículos en<br>República Dominicana</p></div></div>`;

// Foto del Audi Q3 publicada en la web, para el gráfico destacado.
const fleet = await fetch("https://frayrentcar.com/api/vehicles").then((r) => r.json());
const car = fleet.find((v) => v.id === 10) ?? fleet.find((v) => v.photos.length);
mkdirSync("store-assets/raw", { recursive: true });
writeFileSync("store-assets/raw/car.jpg", Buffer.from(await (await fetch("https://frayrentcar.com" + car.photos[0])).arrayBuffer()));

const chrome = spawn(process.env.CHROMIUM ?? "chromium", ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
  "--allow-file-access-from-files", "--remote-debugging-port=9334", "--user-data-dir=/tmp/store-compose", "about:blank"], { stdio: "ignore" });
let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  target = await fetch("http://127.0.0.1:9334/json").then((r) => r.json()).then((l) => l.find((t) => t.type === "page")).catch(() => null);
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); pending.get(m.id)?.(m); pending.delete(m.id); };
const send = (method, params = {}) => new Promise((ok, no) => {
  pending.set(++id, (m) => (m.error ? no(new Error(m.error.message)) : ok(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});

const render = async (html, w, h, file) => {
  writeFileSync("store-assets/raw/page.html", "<!doctype html><meta charset=utf-8>" + html);
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: url("store-assets/raw/page.html") });
  await sleep(600);
  await send("Runtime.evaluate", { awaitPromise: true, expression: "Promise.all([document.fonts.ready,...[...document.images].map(i=>i.decode())])" });
  await sleep(300);
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(file, Buffer.from(data, "base64"));
};

try {
  const sets = [["apple-iphone-6.3", 1206, 2622, false], ["apple-iphone-6.9", 1290, 2796, false], ["google-telefono", 1080, 1920, true]];
  for (const [dir, w, h, android] of sets) {
    mkdirSync(`${OUT}/${dir}`, { recursive: true });
    for (const s of slides) await render(slide(s, w, h, android), w, h, `${OUT}/${dir}/${s.raw}.png`);
  }
  await render(feature, 1024, 500, `${OUT}/google-grafico-destacado-1024x500.png`);
} finally {
  ws.close();
  chrome.kill();
}
