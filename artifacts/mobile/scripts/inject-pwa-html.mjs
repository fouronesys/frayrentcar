import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexPath = path.resolve(__dirname, '..', 'dist', 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error(`Expected exported HTML at ${indexPath}`);
  process.exit(1);
}

let html = fs.readFileSync(indexPath, 'utf-8');

const pwaHeadTags = `
  <meta name="description" content="Alquiler de vehículos en República Dominicana. Disponibilidad real, tarifas en USD y reserva directa por WhatsApp." />
  <meta name="background-color" content="#070709" />
  <meta name="application-name" content="Fray Rent Car" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="Fray Rent Car" />
  <link rel="manifest" href="/manifest.json" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2" />
  <link rel="icon" type="image/png" sizes="48x48" href="/icons/favicon.png?v=2" />
  <link rel="shortcut icon" href="/icons/favicon.png?v=2" />
  <link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png?v=2" />
  <style id="fray-pwa-theme">html, body, #root { background-color: #070709; color: #FAFAFC; }</style>
`;

const swRegisterScript = `
  <script>
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
      });
    }
  </script>
`;

html = html.replace(/<link rel="icon" href="\/favicon\.ico"\s*\/?>/g, '');

if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `${pwaHeadTags}</head>`);
}

if (!html.includes("navigator.serviceWorker.register('/sw.js'")) {
  html = html.replace('</body>', `${swRegisterScript}</body>`);
}

html = html.replace(
  'content="width=device-width, initial-scale=1, shrink-to-fit=no"',
  'content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"',
);

fs.writeFileSync(indexPath, html, 'utf-8');
console.log('Injected PWA metadata and Service Worker registration into dist/index.html');
