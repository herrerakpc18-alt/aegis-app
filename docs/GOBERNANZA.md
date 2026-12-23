# Gobernanza técnica y política de terceros · AEGIS Suite

## 1. Stack obligatorio y estado de cumplimiento
| Capa | Requisito | Estado en esta versión |
|---|---|---|
| BD/BaaS | Supabase, RLS por `tenant_id`, JWT, Edge Functions, branching | **Hecho (etapa 1, sin ejecutar en tu base):** `app/sql/03_multitenant_rls.sql`, login `loginMode:'auth'`, función `admin-usuarios`. Probar primero en una rama (branching). |
| Hosting | Cloudflare Pages + CDN + WAF | Archivos estáticos listos; `_headers` aplica en Cloudflare. El workflow de GitHub Pages es solo alternativa. |
| CI/CD | GitHub/GitLab → Cloudflare Pages | Pendiente etapa 2: workflow hacia Cloudflare Pages (hoy publica a GitHub Pages). |
| Archivos/respaldo | Google Drive de Aegis | Pendiente etapa 3 (Google Apps Script ya existe en tu arquitectura). |
| IA | API de Gemini | Pendiente etapa 4 (ver restricciones de privacidad abajo). |
| Frontend | HTML5/CSS3/JS ES6+ vanilla | Cumple. |

## 2. Cero costo fijo: límites del free tier (verificados en diciembre 2026)
Los límites cambian; confirma en las páginas oficiales antes de cotizar a un cliente.

**Supabase Free** (supabase.com/pricing): 500 MB de base de datos, 1 GB de archivos, 5 GB de egress, 50,000 usuarios activos/mes, 500,000 invocaciones de Edge Functions/mes, 200 conexiones Realtime y 2 millones de mensajes/mes. **Pausa el proyecto tras 1 semana sin actividad**, máximo 2 proyectos activos y **sin respaldos automáticos**.

**Cloudflare Pages Free** (developers.cloudflare.com/pages/platform/limits): ancho de banda y peticiones estáticas ilimitados, 500 builds/mes, 1 build a la vez, 20,000 archivos por sitio y 25 MiB por archivo.

**Gemini API gratuito** (ai.google.dev/gemini-api/docs/pricing): existe capa gratuita con límites bajos de peticiones, que cambian seguido; en la capa gratuita el contenido **se usa para mejorar productos de Google**.

### Riesgos concretos para esta suite
1. **Sin respaldos + pausa por inactividad (Supabase Free).** Para un producto de seguridad con asistencia/nómina es el mayor riesgo. Mitigación sin costo fijo: exportación periódica a Google Drive de Aegis (etapa 3) y un "ping" programado para evitar la pausa. Cada cliente real que pague debería justificar la capa Pro (25 USD/mes por proyecto, costo del cliente, no fijo de Aegis).
2. **Crecimiento de GPS.** A 3 s por unidad son ~29,000 filas/día/unidad. Estimación propia: ~150 bytes por fila con índices ≈ 4 MB/día/unidad, o sea 500 MB en ~4 meses con una sola unidad y semanas con varias. Obligatorio: purga a 90 días o menos (pg_cron, en el SQL) y usar 10 s en el celular cuando no se necesite más precisión.
3. **Realtime:** 200 conexiones simultáneas. Un tablero abierto = 1 conexión.
4. **Gateway Traccar (TK303F):** requiere un VPS con IP pública = **costo fijo**. Decisión tomada: opcional y declarado; la ruta por defecto es el celular.
5. **Gemini gratuito + datos sensibles:** nunca enviar biometría, coordenadas de geocercas ni asistencia nominal. Solo consultas anonimizadas/agregadas, o usar capa de pago.

## 3. Privacidad y aislamiento
- Todas las tablas llevan `tenant_id` (por defecto `current_tenant()` desde el JWT) y RLS por rol. Sin acceso anónimo en modo `auth`.
- `tenant_id` y `rol` viven en `app_metadata` (solo escribible con service role): ningún usuario puede cambiarlos desde el navegador.
- Funciones con service role (`gps-webhook`, `admin-usuarios`) validan token/JWT y copian el `tenant_id` del dispositivo/administrador, nunca del cuerpo de la petición.
- Biometría: los vectores faciales no se leen desde el navegador; solo vía RPC filtrada por tenant (pendiente ajustar `match_guard_pcg`, ver comentario en el SQL).
- Modularidad: los módulos solo hablan con Supabase vía `Suite.api` con el JWT del usuario.

## 4. Matriz de roles → menú
| Rol | Módulos visibles |
|---|---|
| Operativo | Pase de Lista, Rondines, Transmisor GPS (Incidencias en etapa 2) |
| Supervisor | + Bitácora, Cobertura, GPS en vivo e histórico, Puntos de rondín |
| Gerente | Bitácora, Cobertura, Tablero, GPS en vivo e histórico (solo lectura) |
| Administrador | Todo, incluidos Unidades/dispositivos, Módulos y licencias |
La interfaz oculta lo no autorizado, pero **la barrera real es la RLS**; el menú es solo comodidad.

## 5. Etapas del plan
1. **Hecha:** autenticación JWT, tenant_id, RLS por rol, gobernanza.
2. Navegación (sidebar retráctil + bottom nav móvil), Incidencias y Novedades, alertas en tiempo real, CI/CD a Cloudflare Pages.
3. Catálogos, Expediente de Personal (vigencias), Geocercas y Horarios, Reportes Excel/PDF, respaldo a Google Drive.
4. Chatbot Gemini (vía Edge Function con la llave como secreto, datos anonimizados), tablero ejecutivo.
