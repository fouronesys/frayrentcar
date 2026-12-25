import type { Request, Response } from "express";

const PRIVACY_HTML = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Política de Privacidad · Fray Rent Car</title>
    <style>
      :root { color-scheme: dark; }
      body {
        margin: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: #070709;
        color: #FAFAFC;
        line-height: 1.65;
      }
      main {
        max-width: 760px;
        margin: 0 auto;
        padding: 40px 20px 64px;
      }
      .eyebrow {
        color: #E8BE4B;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
      }
      h1 {
        margin: 8px 0 6px;
        font-size: 30px;
        letter-spacing: -0.02em;
      }
      .updated {
        color: #9B9BAA;
        font-size: 13px;
        margin-bottom: 28px;
      }
      section {
        background: #111116;
        border: 1px solid #24242F;
        border-radius: 16px;
        padding: 20px 22px;
        margin-bottom: 16px;
      }
      h2 {
        margin: 0 0 8px;
        font-size: 16px;
        color: #E8BE4B;
      }
      p {
        margin: 0;
        color: #E5E5EE;
        font-size: 14px;
      }
      a { color: #E8BE4B; }
    </style>
  </head>
  <body>
    <main>
      <div class="eyebrow">Fray Rent Car · República Dominicana</div>
      <h1>Política de Privacidad</h1>
      <div class="updated">Última actualización: Diciembre 2026</div>

      <section>
        <h2>1. Información que recopilamos</h2>
        <p>Al solicitar una reserva de vehículo en Fray Rent Car, recopilamos únicamente los datos que proporcionas voluntariamente: nombre completo, número de teléfono o WhatsApp, fechas de alquiler, punto de entrega y notas opcionales.</p>
      </section>

      <section>
        <h2>2. Documentos de identidad y pagos</h2>
        <p>La aplicación móvil y la web de Fray Rent Car no solicitan, almacenan ni procesan licencias de conducir, pasaportes, cédulas ni datos bancarios o de tarjetas. La verificación de requisitos y el pago se coordinan directamente con nuestro equipo a través de WhatsApp oficial.</p>
      </section>

      <section>
        <h2>3. Notificaciones push opcionales</h2>
        <p>Si otorgas permiso de notificaciones en tu dispositivo, almacenamos un identificador técnico de Expo Push para notificarte sobre el estado de tus reservas. Las promociones y otros avisos generales solo se envían si los activas en la app, en Contacto &gt; Promociones y ofertas (vienen desactivados), y puedes desactivarlos allí mismo. También puedes revocar el permiso de notificaciones desde la configuración de tu dispositivo.</p>
      </section>

      <section>
        <h2>4. Uso y protección de datos</h2>
        <p>No vendemos, alquilamos ni compartimos tu información con terceros con fines publicitarios ni realizamos rastreo entre aplicaciones. Tus datos se utilizan únicamente para validar disponibilidad y atender tu solicitud de alquiler.</p>
      </section>

      <section>
        <h2>5. Derechos y eliminación de datos</h2>
        <p>Puedes solicitar el acceso, actualización o eliminación de tus registros de reserva contactándonos directamente por WhatsApp al <a href="https://wa.me/18098848355">+1 (809) 884-8355</a> o en Instagram <a href="https://www.instagram.com/fray_rentcar">@fray_rentcar</a>.</p>
      </section>
    </main>
  </body>
</html>`;

export function servePrivacyPolicy(_req: Request, res: Response): void {
  res.status(200);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.send(PRIVACY_HTML);
}
