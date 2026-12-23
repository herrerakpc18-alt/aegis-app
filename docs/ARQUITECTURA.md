# Arquitectura de la suite AEGIS

## Idea central
**Un núcleo pequeño + módulos independientes.** Cada función (pase de lista, bitácora, cobertura…) es un módulo que se enciende o apaga por cliente. Los módulos no se conocen entre sí: solo hablan con el núcleo (`Suite`).

```
 Navegador (HTML/JS/CSS, sin frameworks)
 ┌────────────────────────────────────────────────────────────┐
 │ app/index.html  (portal: login + menú + router)             │
 │ app/movil.html  (PWA del servicio: solo Pase de Lista)      │
 │        │                                                   │
 │   core/core.js  ── registro de módulos · licencias ·        │
 │        │            sesión/permisos · API Supabase · toasts │
 │        ▼                                                   │
 │ modules/  pase-lista · bitacora · cobertura ·               │
 │           tablero-legacy · modulos · _plantilla             │
 └───────────────┬────────────────────────────────────────────┘
                 │ REST (anon key + RLS)
          Supabase (PostgreSQL)  ── pcg_attendance_logs, pcg_estado_fuerza,
                                    pcg_face_embeddings, pcg_service_geofences,
                                    pcg_user_permissions, suite_licenses (nuevo)
 Cloudflare (DNS, CDN, WAF) → Pages ← GitHub (CI/CD)      Google Apps Script/Drive: reportes y respaldos (opcional)
```

Tu stack actual (Cloudflare + GitHub + Supabase + Drive/GAS + HTML/JS/CSS) **no cambia**: esto sigue siendo estático, sin build, desplegable tal cual en Cloudflare Pages o GitHub Pages.

## Piezas
| Pieza | Archivo | Qué hace |
|---|---|---|
| Entorno | `app/config/env.js` | URL/llave de Supabase, zona horaria, modo de login y de licencias (un solo lugar) |
| Licencia del cliente | `app/config/client.js` | Qué módulos tiene contratados y sus políticas (p. ej. geocerca) |
| Catálogo | `app/config/manifest.js` | Lista de módulos: nombre, ícono, grupo, permiso, archivo de entrada, estado (`available`/`planned`) |
| Núcleo | `app/core/core.js` | `Suite.register`, `Suite.canUse`, `Suite.api/get`, `Suite.login`, `Suite.toast`, `Suite.data.*` |
| Shell | `app/index.html` | Login, menú dinámico (solo módulos contratados **y** permitidos), router por `#/modulo` |
| Estilos | `css/aegis.css` + `app/css/suite.css` | Mismo sistema de diseño que el sitio comercial y las presentaciones |

## Cómo se decide si alguien ve un módulo
`Suite.canUse(id)` exige **todo** esto:
1. El módulo existe y está `available` en el manifiesto.
2. Está en la **licencia del cliente** (`client.js`, tabla `suite_licenses` o vista previa local).
3. La sesión tiene el **permiso** del módulo (`canRollcall`, `canDashboard`, `canAdminEdit`) — mismos permisos que ya tienes en `pcg_user_permissions`.
4. Si la fila del usuario trae la columna opcional `modulos`, además debe incluir ese módulo.
Los módulos `public: true` (Pase de Lista) funcionan sin login en `movil.html`, como hoy.

## Vender por módulos
- **Un despliegue por cliente**: copia el proyecto, edita `client.js` (módulos y nombre). Simple y aislado.
- **Un despliegue para todos** (multi-cliente): `licenseSource: 'supabase'` + tabla `suite_licenses` (ver `app/sql/01_licencias.sql`). Para datos separados por cliente hará falta además una columna `client_id` en las tablas y políticas RLS por cliente (siguiente etapa).

## Lo que cambió respecto a tu versión actual
- Pase de lista: **misma lógica** (cámara, 128D, prueba de vida, firma, anti-duplicado, 4 movimientos). Nuevo: política de geocerca, montaje/desmontaje limpio.
- Login: misma tabla y misma sesión (`aegis_pcg_auth_session_v1`). Nuevo: soporta contraseñas `sha256:…` y modo `rpc`. **Se eliminaron del código las contraseñas de respaldo** (`FALLBACK_PERMISSIONS`) y el caché local de todas las contraseñas.
- Tablero: sin cambios de lógica, corre dentro de la suite (iframe) y se migrará pestaña por pestaña.

## Paquete GPS y Rondines
- Módulos: `gps_vivo`, `gps_historial`, `gps_unidades`, `gps_celular` (paquete `gps`) y `rondines`, `rondines_puntos` (paquete `rondines`). En `client.js` basta licenciar el paquete (`'gps'`, `'rondines'`) o cada módulo.
- Flujo tracker: TK303F → Traccar (Docker, VPS) → Edge Function `gps-webhook` → `posiciones_gps` → Realtime → mapa. Flujo celular: `movil.html?m=gps_celular` → REST directo a `posiciones_gps`.
- `movil.html?m=<id>` abre cualquier módulo `public: true`; `&c=<código>` prellena el código de rondín (así funcionan los QR/NFC).
- Políticas en `client.js`: `rondin_gps: off | warn | block`.
- Instalación del backend: `gps-rondines/GUIA_INSTALACION.md`.
