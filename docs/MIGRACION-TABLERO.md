# Plan para partir el tablero en módulos

Hoy `admin_controlador.html` (≈10 mil líneas) corre intacto como módulo **Tablero completo**. Para venderlo por piezas, conviene extraer una pestaña a la vez. Orden sugerido (de menor a mayor riesgo):

| # | Pestaña actual | Módulo nuevo | Tablas | Estado |
|---|---|---|---|---|
| 1 | Bitácora en tiempo real | `bitacora` | pcg_attendance_logs | ✅ hecho (nativo) |
| 2 | Cobertura diaria | `cobertura` | pcg_estado_fuerza + logs | ✅ hecho (nativo, versión base) |
| 3 | Fatiga operativa | `fatiga` | logs + horarios de geocercas | pendiente |
| 4 | Listados (personal / servicios) | `catalogos` | pcg_estado_fuerza | pendiente |
| 5 | Geocercas y horarios | `geocercas` | pcg_service_geofences | pendiente (con mapa Leaflet) |
| 6 | Roles y permisos | `roles` | pcg_user_permissions | pendiente (requiere decidir cómo manejar contraseñas) |
| 7 | Dashboard ejecutivo + exportación Excel | `dashboard`, `reportes` | varias | al final |

**Método por pestaña:** (1) leer el bloque HTML y las funciones que usa, (2) escribir `modules/<x>/module.js` con la misma lógica y el diseño del kit, (3) comparar resultados con el tablero actual con los mismos datos, (4) agregarlo al manifiesto, (5) cuando todo esté migrado, quitar `tablero_legacy` de la licencia.

Los módulos nuevos pueden reutilizar `Suite.data.*` (hoy: `today`, `roster`, `geofences`, `media`). Agrega aquí los consultas compartidas que se repitan.

> Nota de seguridad: si no hay sesión, el tablero actual se abre con permisos de edición (`canAdminEdit = true`). Dentro de la suite siempre hay sesión, pero **no publiques `tablero.html` suelto** sin protegerlo.
