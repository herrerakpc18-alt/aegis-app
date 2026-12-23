# AEGIS · GPS y Rondines (backend)

Contenido de esta carpeta (no se sube al sitio web):

| Ruta | Para qué sirve |
|---|---|
| `sql/01_schema_gps_y_rondines.sql` | Tablas, vista `v_ultimas_posiciones`, Realtime y políticas RLS |
| `supabase/functions/gps-webhook/` | Edge Function que recibe los envíos de Traccar |
| `gateway/` | Docker + Traccar para equipos físicos (TK303F y otros) |
| `GUIA_INSTALACION.md` | Paso a paso y lista de aceptación |

Los módulos de la interfaz viven en `app/modules/gps-*` y `app/modules/rondines*`.
**Importante:** las políticas RLS del SQL vienen abiertas solo para pruebas; endurécelas antes de producción (ver guía).
