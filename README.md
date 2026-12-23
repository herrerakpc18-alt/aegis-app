# AEGIS Suite · PCG

Plataforma modular de control operativo + material comercial y de marca.

| Carpeta / archivo | Contenido |
|---|---|
| `index.html`, `presentacion-ventas.html`, `presentacion-uso.html`, `branding.html` | Sitio comercial, presentaciones y manual de marca (kit AEGIS PCG) |
| `app/` | **La suite**: portal con login, módulos activables, pase de lista móvil |
| `app/config/` | `env.js` (Supabase), `client.js` (módulos contratados), `manifest.js` (catálogo) |
| `app/modules/` | Un módulo por carpeta |
| `gps-rondines/` | **Backend del paquete GPS y Rondines** (SQL, Edge Function, gateway Traccar) y su guía de instalación — *no se publica en la web* |
| `backend/` | Edge Functions con service role (`admin-usuarios`) — no se publica |
| `app/sql/` | Scripts opcionales: licencias y login seguro |
| `docs/` | Gobernanza y free tier, arquitectura, cómo crear módulos, plan de migración del tablero, despliegue, kit comercial |
| `css/`, `js/`, `assets/` | Sistema de diseño, motor de presentaciones, logotipos y mascota |
| `.github/workflows/` | Publicación automática a GitHub Pages (solo archivos web) |
| `_headers` | Cabeceras de seguridad para Cloudflare Pages |

## Empezar
1. `python3 -m http.server 8000` y abre `http://localhost:8000/` (sitio) y `/app/` (suite).
2. Contacto y precios del sitio: `js/config.js`. Entorno y licencia de la suite: `app/config/`.
3. Para vender: edita `app/config/client.js` → `modulos`. Para agregar funciones: `docs/CREAR-MODULO.md`.
4. Publicar: `docs/DESPLIEGUE.md`.
