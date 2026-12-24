# Fray Rent Car — Publicación en App Store y Google Play

Revisado: diciembre 2026.

## 0. Resolver ANTES de enviar a revisión

| # | Pendiente | Por qué importa |
|---|---|---|
| 1 | **Android: configurar Firebase (FCM)**. La app no tiene `google-services.json`. | Sin él las notificaciones push no funcionan en Android. |
| 2 | **Subir al repositorio el `projectId` de EAS** que está solo en tu Mac (`git diff artifacts/mobile/app.json`). | Evita los choques al hacer `git pull`. No es una clave secreta. |
| 3 | **Promociones push**: el panel permite enviar campañas, pero la app no pide consentimiento específico para publicidad ni ofrece darse de baja, y la política de privacidad solo menciona avisos operativos. | Apple (norma 4.5.4) lo exige. Hasta corregirlo, no envíes promociones. |
| 4 | **Consulta de reservas sin verificación**: quien conozca el teléfono de un cliente puede ver sus reservas. | Riesgo de privacidad real; conviene exigir teléfono + código. |
| 5 | **`eas.json` tiene datos de ejemplo** en `submit.production.ios`. | `eas submit` de iOS falla hasta poner los reales o quitar esas tres líneas. |
| 6 | **Confirmar "Seguro incluido"**: tener claras las condiciones de cobertura. | La ficha y la app lo anuncian. |

## 1. Cuentas

| Cuenta | Costo | Notas |
|---|---|---|
| Expo (expo.dev) | Gratis (con límite de builds) | |
| Apple Developer Program | US$99 al año | Como empresa pide número D-U-N-S; como persona, sale tu nombre como vendedor. |
| Google Play Console | US$25 una sola vez | Como empresa pide D-U-N-S. |

**Importante (Google):** una cuenta **personal** creada después del 13/11/2023 debe hacer una prueba cerrada con **mínimo 12 testers durante 14 días seguidos** antes de poder publicar en producción. Las cuentas de organización no tienen este requisito.

Si vas a distribuir en la Unión Europea (por ejemplo España), Apple pide declarar tu estado de **comerciante (DSA)** en App Store Connect > Business.

## 2. Datos técnicos (ya configurados)

| Campo | Valor |
|---|---|
| Nombre | Fray Rent Car |
| Bundle ID (iOS) / Package (Android) | `com.frayrentcar.app` |
| SKU (iOS) | `frayrentcar-ios` |
| Versión | `1.1.0` |
| Build iOS / versionCode Android | `2` / `2` |
| Orientación | Vertical |
| iPad | No soportado |
| Permisos | Notificaciones |
| Cifrado (iOS) | `ITSAppUsesNonExemptEncryption: false` |
| Servidor | `https://frayrentcar.com` |
| Expo SDK | 58 |

Requisitos vigentes: Apple pide compilar con Xcode 26 / SDK iOS 26 o superior; Google pide apuntar a Android 16 (API 36). En el registro del build en EAS confirma ambas cosas.

`autoIncrement` está apagado: **en cada subida nueva hay que aumentar** `buildNumber` y `versionCode` en `app.json`.

## 3. Textos para las fichas

**Nombre (máx. 30):** `Fray Rent Car`

**Subtítulo iOS (máx. 30):** `Alquiler de vehículos en RD`

**Descripción corta Android (máx. 80):** `Alquila autos en República Dominicana. Precios en USD y reserva por WhatsApp.`

**Texto promocional iOS (máx. 170):** `Alquila tu vehículo en República Dominicana con seguro incluido, entrega en aeropuertos y atención 24/7.`

**Palabras clave iOS (máx. 100):** `alquiler,carros,autos,rent car,vehiculos,dominicana,aeropuerto,punta cana,santo domingo,suv`

**Descripción completa:**

```
Fray Rent Car: alquiler de vehículos en República Dominicana.

• Flota con fotos reales, especificaciones y tarifa diaria en USD.
• Seguro incluido.
• Descuentos por alquileres de varios días, según el vehículo.
• Elige tus fechas y envía tu solicitud por WhatsApp. Nuestro equipo confirma la disponibilidad o te ofrece una opción similar.
• Entrega en oficina, a domicilio y en aeropuertos (SDQ, PUJ, STI).
• Consulta tus solicitudes y recibe avisos sobre tu reserva.
• Atención 24/7.

La reserva mínima es de varios días y se indica en la app. Los requisitos y el pago se coordinan directamente con nuestro equipo.
```

| Campo | Valor |
|---|---|
| Categoría | Viajes (Apple: Travel · Google: Viajes y guías locales) |
| Idioma principal | Español (Latinoamérica) |
| Precio | Gratis |
| Privacidad | `https://frayrentcar.com/privacy` |
| Soporte | `https://frayrentcar.com/contact` |
| Marketing | `https://frayrentcar.com` |
| Teléfono | +1 (809) 884-8355 |
| Correo de contacto | **Falta: pon uno real** (Google lo publica) |
| Copyright | `2026 Fray Rent Car` |

## 4. Imágenes

| Recurso | Tamaño | Estado |
|---|---|---|
| Ícono iOS | 1024×1024, sin transparencia | Listo (`artifacts/mobile/assets/images/icon.png`) |
| Ícono Google Play | 512×512 PNG | Falta |
| Gráfico destacado Google | 1024×500, sin transparencia | Falta |
| Capturas iPhone | 1206×2622 (pantalla 6.3"), 1 a 10, sin transparencia | Falta |
| Capturas Android | 1080×1920, mínimo 2 (recomendado 4 o más) | Falta |

Capturas sugeridas: flota, detalle del vehículo, calendario con precio, mis reservas, contacto. No uses datos de clientes reales.

## 5. Formularios de privacidad

### Apple — App Privacy
Rastreo (tracking): **No**.

| Dato | Uso | Vinculado al usuario |
|---|---|---|
| Nombre | Funcionalidad de la app | Sí |
| Número de teléfono | Funcionalidad de la app | Sí |
| ID del dispositivo (token push) | Funcionalidad de la app | Sí |
| Otro contenido del usuario (notas de la reserva) | Funcionalidad de la app | Sí |

### Google — Seguridad de los datos
- Recopila datos: **Sí**. Comparte con terceros: **No** (Expo/Apple/Google solo entregan las notificaciones como proveedores).
- Cifrado en tránsito: **Sí**. Puede pedir eliminación: **Sí** (WhatsApp).
- Información personal: **Nombre** y **Teléfono** (obligatorios para reservar).
- IDs de dispositivo: **token push** (opcional).
- Otro contenido generado por el usuario: **notas** (opcional).
- Finalidad: funcionalidad de la app. Si activas promociones, añade comunicaciones del desarrollador y marketing.

### Otras declaraciones de Google (Contenido de la app)
- Anuncios: No.
- Acceso a la app: todo disponible sin iniciar sesión.
- Público objetivo: 18 años o más.
- Clasificación de contenido: cuestionario IARC, sin contenido sensible.
- Funciones financieras, de salud, gubernamentales o de noticias: Ninguna.

### Apple — Clasificación por edad
Responde "No/Ninguno" a violencia, contenido sexual, juegos de azar, etc.

### Nota para el revisor de Apple (campo "Review Notes", en inglés)

```
Fray Rent Car is a car rental company in the Dominican Republic. No account or login is required.
To test: open a vehicle, select at least 4 days on the calendar, enter a name and phone number, and submit. The app records a rental request and opens WhatsApp so our staff can confirm it.
Payments are for a physical service (vehicle rental) and are arranged outside the app. The app sells no digital content.
```

Marca "Sign-in required: No". Si el mínimo de días cambia en Ajustes, actualiza la nota.

## 6. Notificaciones

**iOS:** en el primer `eas build`, acepta que EAS cree la **Apple Push Notifications key**.

**Android:**
1. En console.firebase.google.com crea un proyecto y añade una app Android `com.frayrentcar.app`.
2. Descarga `google-services.json` y ponlo en `artifacts/mobile/`.
3. En `app.json`, dentro de `android`: `"googleServicesFile": "./google-services.json"`.
4. En Firebase > Configuración > Cuentas de servicio, genera una clave privada.
5. `eas credentials` > Android > production > Google Service Account > subir la clave para **FCM V1**. Esa clave es secreta: **no la subas al repositorio**.

## 7. Compilar y subir

```bash
cd ~/frayrentcar && git stash && git pull && git stash pop
cd artifacts/mobile
npm install -g eas-cli
eas login
eas build --platform all --profile production
```

Acepta que EAS genere el Keystore (Android) y el certificado y perfil (iOS). Guarda un respaldo del Keystore con `eas credentials`.

### Apple
1. App Store Connect > Apps > "+" > Nueva app (nombre, idioma, Bundle ID, SKU).
2. `eas submit --platform ios --latest`
3. Prueba en TestFlight en un iPhone real.
4. Completa ficha, capturas, privacidad, edad y notas; elige el build y envía a revisión.

### Google
1. Play Console > Crear app (nombre, idioma, App, Gratis).
2. Completa "Contenido de la app" y la ficha.
3. **La primera vez** sube el `.aab` a mano en Pruebas internas. Para automatizar después hace falta una cuenta de servicio con acceso a Play (`eas submit --platform android --latest`, que envía a la pista interna como borrador).
4. Cuenta personal nueva: prueba cerrada (12 testers, 14 días) y luego "Solicitar acceso a producción".
5. Publica en Producción y elige países.

## 8. Prueba final en teléfono real
- [ ] Se ven las fotos de la flota.
- [ ] Reserva completa abre WhatsApp con los datos correctos.
- [ ] La reserva aparece en el panel admin.
- [ ] Al confirmarla llega la notificación (iOS y Android).
- [ ] La política de privacidad abre desde Contacto.
