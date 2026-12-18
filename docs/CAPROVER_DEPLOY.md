# Guía de Despliegue en CapRover — Fray Rent Car

Esta guía explica cómo desplegar **Fray Rent Car** como una sola aplicación unificada en **CapRover** bajo `https://frayrentcar.com`:

- **PWA (Clientes):** `https://frayrentcar.com/`
- **Panel de Administración:** `https://frayrentcar.com/admin`
- **API Backend:** `https://frayrentcar.com/api`
- **Fotos de la flota:** Volumen persistente de CapRover montado en `/data/uploads`

---

## 1. Crear PostgreSQL en CapRover

1. En el panel de CapRover, ve a **One-Click Apps/Databases** y busca **PostgreSQL**.
2. Nombra la app, por ejemplo `fray-db`, y define una contraseña segura.
3. Una vez creada, arma tu cadena de conexión interna de Docker en CapRover:
   ```text
   postgresql://postgres:TU_CONTRASENA@srv-captain--fray-db:5432/postgres
   ```

---

## 2. Crear la App Principal en CapRover

1. Ve a **Apps** → crea una nueva app llamada `fray-rentcar` (**Has Persistent Data: ACTIVADO**).
2. En **HTTP Settings**:
   - **Container HTTP Port:** `80`
   - Agrega el dominio personalizado `frayrentcar.com` (apunta un registro A en tu DNS hacia la IP de tu servidor CapRover).
   - Activa **Enable HTTPS** y **Force HTTPS** (obligatorio para que la PWA y el Service Worker funcionen).

---

## 3. Mapear el Volumen Persistente para Fotos

1. Entra a la app `fray-rentcar` → pestaña **App Configs**.
2. En **Persistent Directories**, agrega:
   - **Path in App:** `/data/uploads`
   - **Label:** `fray-uploads`
3. Guarda los cambios. Todas las fotos subidas desde el panel de administración se guardarán en este volumen y sobrevivirán a reinicios y nuevos despliegues.

---

## 4. Configurar Variables de Entorno (App Configs)

En **App Configs → Environmental Variables**, configura:

| Variable | Valor / Ejemplo | Notas |
| --- | --- | --- |
| `NODE_ENV` | `production` | Requerido |
| `PORT` | `80` | Coincide con Container HTTP Port |
| `SERVE_STATIC` | `true` | Activa PWA en `/` y Admin en `/admin` |
| `UPLOADS_DIR` | `/data/uploads` | Activa el volumen persistente local |
| `DATABASE_URL` | `postgresql://postgres:...@srv-captain--fray-db:5432/postgres` | Tu PostgreSQL en CapRover |
| `CLERK_PUBLISHABLE_KEY` | `pk_live_...` | Clave pública de Clerk (producción) |
| `CLERK_SECRET_KEY` | `sk_live_...` | Clave secreta de Clerk (producción) |
| `VITE_CLERK_PUBLISHABLE_KEY` | `pk_live_...` | Misma clave pública (CapRover la pasa también como build arg) |
| `EXPO_PUBLIC_DOMAIN` | `frayrentcar.com` | Dominio base sin protocolo |

> **Importante sobre Clerk:** En tu panel de Clerk (producción), agrega `https://frayrentcar.com` como origen autorizado y configura los dominios de redirección para `/admin/sign-in` y `/admin/dashboard`.

---

## 5. Desplegar en CapRover

### Opción A — Desde GitHub (recomendado)
1. Sube este repositorio a GitHub.
2. En CapRover → `fray-rentcar` → **Deployment** → **Method 3: Deploy from Github/Bitbucket/Gitlab**.
3. Configura el repositorio, rama (`main`) y haz clic en **Save & Update** → **Force Build**.
4. CapRover detectará automáticamente `captain-definition` y construirá `./Dockerfile`.

### Opción B — Desde tu computadora con CLI de CapRover
```bash
npm install -g caprover
caprover login
caprover deploy -a fray-rentcar
```

---

## 6. Crear las Tablas en PostgreSQL (solo la primera vez)

Una vez que el contenedor `fray-rentcar` esté corriendo, ejecuta la sincronización del esquema Drizzle dentro del contenedor desde tu servidor VPS:

```bash
docker exec -it $(docker ps -qf "name=srv-captain--fray-rentcar") \
  pnpm --filter @workspace/db run push
```

---

## 7. Verificación Post-Despliegue

1. **Salud del API:** Abre `https://frayrentcar.com/api/healthz` → debe responder `{"status":"ok"}`.
2. **PWA instalable:** Abre `https://frayrentcar.com/` en Chrome, Brave o Safari móvil y verifica:
   - Aparece la flota y se carga `/manifest.json` y `/sw.js`.
   - El navegador ofrece **Instalar aplicación** / **Agregar a pantalla de inicio**.
3. **Panel Admin:** Abre `https://frayrentcar.com/admin`, inicia sesión con Clerk, sube una foto de prueba en Flota y confirma que se carga desde `/api/storage/objects/uploads/...` y permanece tras reiniciar el contenedor.
