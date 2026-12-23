# Despliegue (Cloudflare Pages + GitHub)

1. Crea un repositorio en GitHub y sube **todo el contenido** de esta carpeta (en la raíz del repo).
2. Cloudflare → *Workers & Pages* → *Create* → *Pages* → conecta el repositorio.
   - Build command: *(vacío)* · Output directory: `/`
3. Cada `git push` publica. El archivo `_headers` aplica cabeceras de seguridad y permisos de cámara/GPS.
4. Estructura final:
   - `tudominio.com/` → sitio comercial · `/presentacion-ventas.html` · `/presentacion-uso.html` · `/branding.html`
   - `tudominio.com/app/` → portal de la suite (login)
   - `tudominio.com/app/movil.html` → **URL que se instala en los celulares de servicio** (reemplaza `index.html?modo=movil`)
5. Edita `js/config.js` (contacto del sitio) y `app/config/*.js` (entorno y licencia).
6. Requisitos: HTTPS (obligatorio para cámara y GPS), Chrome actualizado en los celulares.

## Prueba local
```
cd <carpeta>
python3 -m http.server 8000      # abre http://localhost:8000/
```
(La cámara funciona en `localhost`; en otra IP necesitas HTTPS.)

## Antes de vender a un cliente
- [ ] Ejecutar `app/sql/02_login_seguro.sql` en pruebas y cambiar `loginMode: 'rpc'`.
- [ ] Revisar políticas RLS de todas las tablas (la llave anon es pública).
- [ ] Definir `client.js` (módulos, nombre, política de geocerca).
- [ ] Aviso de privacidad por datos biométricos (revisión legal).
