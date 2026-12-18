import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

const registerServiceWorkerScript = `
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
  });
}
`;

export default function RootHtml({ children }: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <title>Fray Rent Car · Alquiler de Vehículos en RD</title>
        <meta
          name="description"
          content="Alquiler de vehículos en República Dominicana. Disponibilidad real, tarifas en USD y reserva directa por WhatsApp."
        />
        <meta name="theme-color" content="#070709" />
        <meta name="background-color" content="#070709" />
        <meta name="application-name" content="Fray Rent Car" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <meta name="apple-mobile-web-app-title" content="Fray Rent Car" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" type="image/png" href="/icons/favicon.png" />
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href="/icons/apple-touch-icon.png"
        />
        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html:
              'html, body, #root { background-color: #070709; color: #FAFAFC; margin: 0; padding: 0; }',
          }}
        />
      </head>
      <body>
        {children}
        <script
          dangerouslySetInnerHTML={{ __html: registerServiceWorkerScript }}
        />
      </body>
    </html>
  );
}
