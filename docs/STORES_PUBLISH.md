# Guía de Publicación en Google Play Store y Apple App Store — Fray Rent Car

Esta guía detalla paso a paso cómo compilar y publicar la aplicación nativa de **Fray Rent Car** (`com.frayrentcar.app`) usando **Expo Application Services (EAS)** apuntando al backend en `https://frayrentcar.com`.

---

## 1. Requisitos previos (cuentas del propietario)

Antes de subir la app a las tiendas necesitarás:
1. **Cuenta de Expo (gratuita):** Regístrate en [expo.dev](https://expo.dev).
2. **Google Play Console (Android):** Cuenta de desarrollador ($25 USD pago único) en [play.google.com/console](https://play.google.com/console).
3. **Apple Developer Program (iOS):** Membresía ($99 USD/año) en [developer.apple.com](https://developer.apple.com).
4. **Backend en producción activo:** `https://frayrentcar.com/api/healthz` y `https://frayrentcar.com/privacy` respondiendo correctamente (ver `docs/CAPROVER_DEPLOY.md`).

---

## 2. Configurar EAS CLI en tu computadora

Clona el repositorio en tu máquina (o abre una terminal dentro de `artifacts/mobile`) y ejecuta:

```bash
npm install -g eas-cli
eas login
cd artifacts/mobile
eas init
```

> `eas init` vinculará el proyecto con tu cuenta de Expo y agregará automáticamente `extra.eas.projectId` dentro de `artifacts/mobile/app.json`.

---

## 3. Compilar versión de prueba interna (opcional pero recomendada)

Para probar la app en tu propio Android antes de subirla a Google Play (genera un `.apk` instalable directamente):

```bash
cd artifacts/mobile
eas build --platform android --profile preview
```

Al terminar, EAS te entregará un enlace directo con código QR para instalar el `.apk` en tu teléfono y verificar que carga la flota desde `https://frayrentcar.com`.

---

## 4. Compilar para Producción (Google Play y App Store)

### Android (`.aab` — Android App Bundle)
```bash
cd artifacts/mobile
eas build --platform android --profile production
```
- EAS genera y gestiona automáticamente tu Keystore de firma (elige **Yes** cuando pregunte si deseas crear un nuevo Android Keystore).
- Al finalizar, obtendrás un archivo `.aab` listo para Google Play Console.

### iOS (`.ipa` — App Store)
```bash
cd artifacts/mobile
eas build --platform ios --profile production
```
- EAS te pedirá iniciar sesión con tu Apple ID de desarrollador y generará automáticamente el certificado de distribución y el Provisioning Profile para `com.frayrentcar.app`.
- Nota: No necesitas una Mac para compilar con EAS Build; todo se compila en los servidores de Expo en la nube.

---

## 5. Subir a Google Play Store y Apple App Store

### Google Play Store (Android)
1. En **Google Play Console**, crea una nueva app:
   - **Nombre:** `Fray Rent Car`
   - **Idioma predeterminado:** Español (Latinoamérica)
   - **Tipo:** App · **Gratuita**
2. En **Política de privacidad**, coloca: `https://frayrentcar.com/privacy`.
3. Sube tu `.aab` en **Pruebas internas** (o **Producción**) manualmente desde el navegador **o** automáticamente con:
   ```bash
   eas submit --platform android --profile production
   ```
4. Completa la ficha de Play Store, capturas de pantalla (mínimo 2 capturas de teléfono en vertical) y el cuestionario de **Seguridad de datos** (ver sección 6).
5. Envía a revisión. (Si es una cuenta personal nueva de Google Play, recuerda que Google exige una prueba cerrada con testers antes de pasar a producción).

### Apple App Store (iOS)
1. En **App Store Connect**, crea una nueva app con Bundle ID `com.frayrentcar.app`, nombre `Fray Rent Car` y SKU `frayrentcar-ios`.
2. Actualiza `appleId`, `ascAppId` y `appleTeamId` en `artifacts/mobile/eas.json` (sección `submit.production.ios`).
3. Envía la compilación directamente a TestFlight / App Store Connect:
   ```bash
   eas submit --platform ios --profile production
   ```
4. En App Store Connect, selecciona la compilación subida, pega los textos de la ficha y la URL de privacidad (`https://frayrentcar.com/privacy`), sube las capturas de iPhone (6.7" / 6.5") y envía a revisión.

---

## 6. Textos listos para las fichas de Play Store y App Store

- **Nombre de la app:** `Fray Rent Car`
- **Subtítulo (iOS, máx. 30 caracteres):** `Alquiler de vehículos en RD`
- **Descripción corta (Android, máx. 80 caracteres):** `Alquila vehículos en República Dominicana. Precios en USD y reserva por WhatsApp.`
- **Descripción completa:**
  > Explora la flota oficial de Fray Rent Car (@fray_rentcar) en República Dominicana con disponibilidad real en calendario, tarifas claras en USD y reserva inmediata por WhatsApp.
  >
  > • Catálogo actualizado con fotos reales, especificaciones y tarifa diaria en USD.
  > • Calendario interactivo por vehículo para consultar días disponibles en tiempo real.
  > • Solicitud rápida sin contraseñas ni formularios largos: elige tus fechas, punto de entrega (oficina o aeropuertos SDQ, PUJ, STI, POP, LRM) y coordina directo por WhatsApp.
  > • Seguimiento de tus solicitudes y notificaciones push sobre el estado de tu reserva.
  > • Atención 24/7 en República Dominicana.
- **Categoría:** Viajes y guías locales (`Travel & Local` / `Travel`)
- **URL de Política de Privacidad:** `https://frayrentcar.com/privacy`
- **URL de Soporte / Marketing:** `https://frayrentcar.com`

---

## 7. Respuestas para Seguridad de Datos (Google Play) y Privacidad (Apple)

- **¿Recopila datos del usuario?** Sí:
  - **Nombre** y **Número de teléfono** → Propósito: *Funcionalidad de la app* (coordinar la reserva). No vinculados a publicidad ni compartidos con terceros.
  - **ID del dispositivo (token push opcional)** → Propósito: *Funcionalidad de la app* (enviar avisos de estado de reserva).
- **¿Recopila documentos de identidad o datos financieros en la app?** **No.** (Se coordinan fuera de la app por WhatsApp).
- **¿Usa rastreo publicitario (IDFA / ATT)?** **No.**
- **¿Los datos se transmiten cifrados?** **Sí** (HTTPS/TLS).
- **¿El usuario puede solicitar eliminación de datos?** **Sí** (vía WhatsApp `+1 (809) 884-8355`, documentado en `https://frayrentcar.com/privacy`).
- **Encriptación de exportación (iOS):** Ya configurado como `ITSAppUsesNonExemptEncryption: false` en `app.json`.
