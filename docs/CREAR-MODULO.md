# Crear un módulo nuevo (10 minutos)

1. **Copia** `app/modules/_plantilla` a `app/modules/mi-modulo`.
2. En `module.js` cambia `'mi_modulo'` por tu id (minúsculas y guion bajo) y escribe tu lógica en `mount`. Limpia timers/cámaras/listeners en `unmount`.
3. **Registra** el módulo en `app/config/manifest.js`:
   ```js
   { id: 'mi_modulo', status: 'available', name: 'Mi módulo', icon: '🧰', group: 'Operación', order: 55,
     permission: 'canDashboard', entry: 'modules/mi-modulo/module.js', description: 'Qué hace.' }
   ```
   - `permission`: `canRollcall` | `canDashboard` | `canAdminEdit` | `null` (cualquier usuario con sesión).
   - `public: true` solo si debe funcionar sin login. `immersive: true` si ocupa toda la pantalla.
4. **Actívalo** al cliente en `app/config/client.js` → `modulos: [..., 'mi_modulo']`.
5. Recarga: aparece en el menú y en el inicio.

## Reglas de oro
- Habla solo con `Suite` (`Suite.get`, `Suite.api`, `Suite.toast`, `Suite.session()`, `Suite.data.*`). **No importes otros módulos.**
- Usa las clases del sistema de diseño (`card`, `btn`, `pill`, `kpi`, `su-table`…) para que todo luzca igual.
- Escapa texto dinámico con `Suite.esc(...)` antes de ponerlo en `innerHTML`.
- Datos nuevos → tabla nueva con prefijo del módulo (p. ej. `inc_incidencias`) y su política RLS.
- Si necesita librerías externas, cárgalas con `Suite.loadScript(url)` dentro de `mount` (solo se descargan si el módulo se usa).

## Ideas de roadmap ya listadas (sin código)
Incidencias, Rondines, Control de visitantes, Capacitación. Aparecen como “Roadmap” en *Módulos y licencias* y como “Próximamente” en el sitio comercial. Edítalas o bórralas en `manifest.js` y `index.html`.
