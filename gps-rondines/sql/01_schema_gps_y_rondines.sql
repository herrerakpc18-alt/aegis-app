-- ============================================================================
-- AEGIS GPS & Rondines · Esquema completo (Supabase / PostgreSQL)
-- Ejecutar en: Supabase → SQL Editor. Es idempotente (se puede volver a correr).
-- ⚠ No ejecutado por el autor contra tu proyecto: pruébalo primero en uno de prueba.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Tablas
-- ---------------------------------------------------------------------------
create table if not exists public.unidades_rastreo (
  id             uuid primary key default gen_random_uuid(),
  nombre         text not null,
  tipo           text not null check (tipo in ('vehiculo', 'persona')),
  placa_o_folio  text,
  servicio       text,
  origen_gps     text not null check (origen_gps in ('fisico', 'celular')),
  color_hex      text not null default '#00d4ff',
  activo         boolean not null default true,
  creado_en      timestamptz not null default now()
);

create table if not exists public.dispositivos_gps (
  id                uuid primary key default gen_random_uuid(),
  unidad_id         uuid references public.unidades_rastreo(id) on delete set null,
  imei_o_device_id  text not null unique,
  modelo            text,
  protocolo         text,
  intervalo_seg     integer not null default 10 check (intervalo_seg between 1 and 3600),
  telefono_sim      text,
  estado            text not null default 'activo' check (estado in ('activo', 'inactivo', 'mantenimiento')),
  ultima_conexion   timestamptz,
  creado_en         timestamptz not null default now()
);

create table if not exists public.posiciones_gps (
  id             bigserial primary key,
  unidad_id      uuid not null references public.unidades_rastreo(id) on delete cascade,
  dispositivo_id uuid references public.dispositivos_gps(id) on delete set null,
  lat            double precision not null check (lat between -90 and 90),
  lng            double precision not null check (lng between -180 and 180),
  velocidad      numeric(7,2),          -- km/h
  rumbo          numeric(6,2),          -- grados 0-360
  ignicion       boolean,
  bateria        numeric(6,2),
  precision_m    numeric(8,2),
  fuente         text not null default 'tracker' check (fuente in ('tracker', 'celular')),
  registrado_en  timestamptz not null default now()
);
create index if not exists idx_posiciones_unidad_fecha on public.posiciones_gps (unidad_id, registrado_en desc);
create index if not exists idx_posiciones_fecha        on public.posiciones_gps (registrado_en desc);

create table if not exists public.geocercas_gps (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null,
  servicio   text,
  lat        double precision not null,
  lng        double precision not null,
  radio_m    integer not null default 150 check (radio_m > 0),
  activo     boolean not null default true,
  creado_en  timestamptz not null default now()
);

create table if not exists public.puntos_rondin (
  id         uuid primary key default gen_random_uuid(),
  codigo     text not null unique,
  nombre     text not null,
  servicio   text,
  lat        double precision,
  lng        double precision,
  radio_m    integer not null default 30 check (radio_m > 0),
  activo     boolean not null default true,
  creado_en  timestamptz not null default now()
);

create table if not exists public.registros_rondin (
  id                 bigserial primary key,
  punto_id           uuid references public.puntos_rondin(id) on delete set null,
  codigo_leido       text not null,
  unidad_o_elemento  text,
  lat                double precision,
  lng                double precision,
  precision_m        numeric(8,2),
  observaciones      text,
  registrado_en      timestamptz not null default now()
);
create index if not exists idx_registros_rondin_fecha on public.registros_rondin (registrado_en desc);

-- ---------------------------------------------------------------------------
-- 2. Vista: última posición por unidad (con su dispositivo activo)
-- ---------------------------------------------------------------------------
create or replace view public.v_ultimas_posiciones
with (security_invoker = true) as
select distinct on (u.id)
  u.id as unidad_id, u.nombre, u.tipo, u.placa_o_folio, u.servicio, u.origen_gps, u.color_hex, u.activo,
  d.id as dispositivo_id, d.imei_o_device_id, d.modelo, d.protocolo, d.ultima_conexion,
  p.id as posicion_id, p.lat, p.lng, p.velocidad, p.rumbo, p.ignicion, p.bateria,
  p.precision_m, p.fuente, p.registrado_en
from public.unidades_rastreo u
join public.posiciones_gps p on p.unidad_id = u.id
left join public.dispositivos_gps d on d.unidad_id = u.id and d.estado = 'activo'
where u.activo
order by u.id, p.registrado_en desc, d.ultima_conexion desc nulls last;

-- ---------------------------------------------------------------------------
-- 3. Realtime sobre posiciones_gps
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'posiciones_gps') then
    alter publication supabase_realtime add table public.posiciones_gps;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 4. RLS
-- ---------------------------------------------------------------------------
alter table public.unidades_rastreo  enable row level security;
alter table public.dispositivos_gps  enable row level security;
alter table public.posiciones_gps    enable row level security;
alter table public.geocercas_gps     enable row level security;
alter table public.puntos_rondin     enable row level security;
alter table public.registros_rondin  enable row level security;

-- 4A. POLÍTICAS DE PRUEBA (abiertas a la llave anon).
--     ⚠ SOLO PARA PROBAR. Cualquiera con la llave anon (que es pública) puede leer y escribir.
--     La suite usa login propio (no Supabase Auth), por lo que la llave anon es la única identidad que ve la base.
do $$
declare t text;
begin
  foreach t in array array['unidades_rastreo','dispositivos_gps','posiciones_gps','geocercas_gps','puntos_rondin','registros_rondin']
  loop
    execute format('drop policy if exists "prueba_select" on public.%I', t);
    execute format('drop policy if exists "prueba_insert" on public.%I', t);
    execute format('drop policy if exists "prueba_update" on public.%I', t);
    execute format('drop policy if exists "prueba_delete" on public.%I', t);
    execute format('create policy "prueba_select" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "prueba_insert" on public.%I for insert to anon, authenticated with check (true)', t);
    execute format('create policy "prueba_update" on public.%I for update to anon, authenticated using (true) with check (true)', t);
    execute format('create policy "prueba_delete" on public.%I for delete to anon, authenticated using (true)', t);
  end loop;
end $$;

-- 4B. ENDURECIMIENTO PARA PRODUCCIÓN (comentado; ejecutar cuando uses Supabase Auth o una Edge Function intermedia)
--     Idea: el rol viaja en el JWT:  auth.jwt() -> 'app_metadata' ->> 'rol'  in ('admin','ventas')
--
-- do $$ declare t text; begin
--   foreach t in array array['unidades_rastreo','dispositivos_gps','posiciones_gps','geocercas_gps','puntos_rondin','registros_rondin']
--   loop
--     execute format('drop policy if exists "prueba_select" on public.%I', t);
--     execute format('drop policy if exists "prueba_insert" on public.%I', t);
--     execute format('drop policy if exists "prueba_update" on public.%I', t);
--     execute format('drop policy if exists "prueba_delete" on public.%I', t);
--     execute format('create policy "lectura_autenticados" on public.%I for select to authenticated using (true)', t);
--   end loop;
-- end $$;
--
-- -- Administración (solo admin o ventas):
-- create policy "admin_unidades"      on public.unidades_rastreo for all to authenticated
--   using ((auth.jwt() -> 'app_metadata' ->> 'rol') in ('admin','ventas'))
--   with check ((auth.jwt() -> 'app_metadata' ->> 'rol') in ('admin','ventas'));
-- (repite el mismo patrón para dispositivos_gps, geocercas_gps y puntos_rondin)
--
-- -- Transmisión desde celular y registro de rondines: solo usuarios autenticados
-- create policy "insertar_posiciones" on public.posiciones_gps  for insert to authenticated with check (fuente = 'celular');
-- create policy "insertar_rondines"   on public.registros_rondin for insert to authenticated with check (true);
--
-- -- El webhook usa la service_role key y NO necesita políticas.

-- ---------------------------------------------------------------------------
-- 5. Mantenimiento: las posiciones crecen rápido (1 por cada 3-10 s por unidad).
--    Ejemplo con pg_cron para conservar 90 días (habilita la extensión en Database → Extensions):
-- select cron.schedule('purga-posiciones-gps', '15 3 * * *',
--   $$ delete from public.posiciones_gps where registrado_en < now() - interval '90 days' $$);
-- ---------------------------------------------------------------------------
