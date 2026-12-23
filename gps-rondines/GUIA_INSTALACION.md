# Guía de instalación · GPS y Rondines

## 1. Base de datos (Supabase)
1. SQL Editor → pega y ejecuta `sql/01_schema_gps_y_rondines.sql`.
2. Verifica: existen las 6 tablas, la vista `v_ultimas_posiciones` y `posiciones_gps` aparece en *Database → Replication* (Realtime).
3. **Producción:** las políticas `prueba_*` permiten lectura/escritura anónima. Reemplázalas (bloque comentado al final del SQL) antes de operar con datos reales. Como la suite usa su propio login y no Supabase Auth, lo más seguro es: lectura/escritura de administración vía una Edge Function o migrar a Supabase Auth; deja anónimo solo el INSERT de `posiciones_gps` (celular) y `registros_rondin`, más SELECT de `unidades_rastreo` y `puntos_rondin` para los módulos públicos.
4. `posiciones_gps` crece rápido (3 s por unidad = ~29,000 filas/día/unidad). Activa la purga de 90 días (pg_cron, comentada en el SQL).

## 2. Edge Function
```bash
supabase login && supabase link --project-ref TU_PROJECT_REF
supabase secrets set GPS_WEBHOOK_TOKEN=un-token-largo-y-aleatorio
supabase functions deploy gps-webhook --no-verify-jwt
```
Prueba:
```bash
curl -X POST "https://TU_PROJECT_REF.supabase.co/functions/v1/gps-webhook?token=TU_TOKEN" \
  -H "content-type: application/json" \
  -d '{"device":{"uniqueId":"123456789012345"},"position":{"latitude":20.67,"longitude":-101.35,"speed":10}}'
```
201 = guardado · 401 = token · 404 = IMEI no registrado en *Unidades y dispositivos*.

## 3. Gateway Traccar (solo equipos físicos)
Necesita un servidor con **IP pública** (VPS pequeño) y puertos abiertos: 5001 TCP/UDP (gps103/TK303F), 5023, 5027 y 8082 (panel, restríngelo).
```bash
cd gateway && cp .env.ejemplo .env   # edita PROJECT_REF y TOKEN
./render-traccar-config.sh           # requiere gettext-base (envsubst)
docker compose up -d
```
No subas `.env` ni `traccar.xml` a GitHub (ya están en `.gitignore`).

## 4. Equipo TK303F (referencia)
Los comandos SMS varían según firmware y operador; confirma con el manual de tu equipo. Típicos: `begin<pass>` (inicializar), `apn<pass> <apn>`, `adminip<pass> <IP> 5001`, `gprs<pass>`, `fix030s***n<pass>` (intervalo). Registra el IMEI en el módulo *Unidades y dispositivos* (modelo TK303F, protocolo gps103).

## 5. Interfaz
- En `app/config/client.js` ya vienen licenciados `gps` y `rondines`. Quita los que no vendas.
- Celular como GPS: crea una unidad con origen **Celular** y abre `app/movil.html?m=gps_celular` en el teléfono.
- Rondines: crea puntos en *Puntos de rondín*, imprime los QR y pégalos. Política de ubicación en `client.js → politicas.rondin_gps`.

## 6. Lista de aceptación
- [ ] SQL ejecutado; vista y Realtime activos
- [ ] POST de prueba al webhook devuelve 201 y la unidad aparece en *GPS en vivo*
- [ ] Celular transmite cada 3–5 s y el marcador se mueve
- [ ] Histórico dibuja la ruta y muestra km/velocidad máx. sin errores en consola
- [ ] Rondín por QR registra y valida distancia; fuera de radio avisa o bloquea según política
- [ ] RLS endurecido antes de producción
