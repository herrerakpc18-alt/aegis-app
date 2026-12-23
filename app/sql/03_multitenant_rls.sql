-- AEGIS Suite · Etapa 1 · Multi-tenant con JWT + RLS por rol
-- ⚠ NO EJECUTADO contra ninguna base. Pruébalo primero en una rama/proyecto de prueba (Supabase branching).
-- Requiere: loginMode:'auth' en app/config/env.js, usuarios en Supabase Auth con app_metadata {tenant_id, rol}.
-- Roles: operativo | supervisor | gerente | administrador.
-- Seguridad: app_metadata solo lo puede escribir el servidor (service role / Edge Function admin-usuarios); el usuario NO puede editarlo.

-- 1. Tenants ---------------------------------------------------------------
create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);
alter table public.tenants enable row level security;

insert into public.tenants (id, nombre) values ('00000000-0000-0000-0000-000000000001', 'AEGIS Consultoría y Seguridad')
on conflict do nothing;                                   -- tenant inicial: aquí caen tus datos existentes

-- 2. Funciones de ayuda (leen el JWT) ---------------------------------------
create or replace function public.current_tenant() returns uuid language sql stable as
$$ select nullif(auth.jwt() -> 'app_metadata' ->> 'tenant_id', '')::uuid $$;
create or replace function public.current_rol() returns text language sql stable as
$$ select lower(coalesce(auth.jwt() -> 'app_metadata' ->> 'rol', '')) $$;

create policy tenants_ver on public.tenants for select to authenticated using (id = public.current_tenant());

-- 3. tenant_id en cada tabla + RLS ------------------------------------------
-- Matriz de acceso:  R = leer, W = insertar/editar/borrar
--   tabla                    operativo   supervisor   gerente   administrador
--   pcg_attendance_logs      R+insert    R+insert     R         R+W
--   pcg_estado_fuerza        R           R            R         R+W
--   pcg_face_embeddings      (solo RPC)  (solo RPC)   -         R+W
--   pcg_service_geofences    R           R+W          R         R+W
--   pcg_user_permissions     -           -            -         R+W   (obsoleta con Auth; se conserva por compatibilidad)
--   suite_licenses           -           -            -         R+W
--   unidades_rastreo/dispositivos_gps/geocercas_gps   R(sup,ger,adm)  W(adm)
--   posiciones_gps           insert (celular)  R+insert  R   R+W
--   puntos_rondin            R           R+W          R         R+W
--   registros_rondin         R+insert    R+insert     R         R+W
do $$
declare
  t text;
  tablas text[] := array['pcg_attendance_logs','pcg_estado_fuerza','pcg_face_embeddings','pcg_service_geofences',
    'pcg_user_permissions','suite_licenses','unidades_rastreo','dispositivos_gps','posiciones_gps',
    'geocercas_gps','puntos_rondin','registros_rondin'];
begin
  foreach t in array tablas loop
    if to_regclass('public.' || t) is null then raise notice 'Tabla % no existe, se omite', t; continue; end if;
    execute format('alter table public.%I add column if not exists tenant_id uuid references public.tenants(id)', t);
    execute format('update public.%I set tenant_id = %L where tenant_id is null', t, '00000000-0000-0000-0000-000000000001');
    execute format('alter table public.%I alter column tenant_id set default public.current_tenant()', t);
    execute format('alter table public.%I alter column tenant_id set not null', t);
    execute format('create index if not exists %I on public.%I (tenant_id)', 'idx_' || t || '_tenant', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Elimina TODAS las políticas anteriores (incluidas las "prueba_*" abiertas) para no dejar huecos
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies where schemaname='public'
           and tablename in ('pcg_attendance_logs','pcg_estado_fuerza','pcg_face_embeddings','pcg_service_geofences',
             'pcg_user_permissions','suite_licenses','unidades_rastreo','dispositivos_gps','posiciones_gps',
             'geocercas_gps','puntos_rondin','registros_rondin')
  loop execute format('drop policy %I on public.%I', r.policyname, r.tablename); end loop;
end $$;

-- Generador de políticas: p_tabla, roles que leen, roles que insertan, roles que modifican/borran
create or replace function pg_temp.politicas(p_tabla text, leen text[], insertan text[], escriben text[]) returns void language plpgsql as $$
begin
  if to_regclass('public.' || p_tabla) is null then return; end if;
  if array_length(leen,1) > 0 then
    execute format($f$create policy %I on public.%I for select to authenticated
      using (tenant_id = public.current_tenant() and public.current_rol() = any(%L))$f$, p_tabla||'_sel', p_tabla, leen);
  end if;
  if array_length(insertan,1) > 0 then
    execute format($f$create policy %I on public.%I for insert to authenticated
      with check (tenant_id = public.current_tenant() and public.current_rol() = any(%L))$f$, p_tabla||'_ins', p_tabla, insertan);
  end if;
  if array_length(escriben,1) > 0 then
    execute format($f$create policy %I on public.%I for update to authenticated
      using (tenant_id = public.current_tenant() and public.current_rol() = any(%L))
      with check (tenant_id = public.current_tenant())$f$, p_tabla||'_upd', p_tabla, escriben);
    execute format($f$create policy %I on public.%I for delete to authenticated
      using (tenant_id = public.current_tenant() and public.current_rol() = any(%L))$f$, p_tabla||'_del', p_tabla, escriben);
  end if;
end $$;

select pg_temp.politicas('pcg_attendance_logs',  '{operativo,supervisor,gerente,administrador}', '{operativo,supervisor,administrador}', '{administrador}');
select pg_temp.politicas('pcg_estado_fuerza',    '{operativo,supervisor,gerente,administrador}', '{administrador}', '{administrador}');
select pg_temp.politicas('pcg_face_embeddings',  '{administrador}', '{administrador}', '{administrador}');
select pg_temp.politicas('pcg_service_geofences','{operativo,supervisor,gerente,administrador}', '{supervisor,administrador}', '{supervisor,administrador}');
select pg_temp.politicas('pcg_user_permissions', '{administrador}', '{administrador}', '{administrador}');
select pg_temp.politicas('suite_licenses',       '{administrador}', '{administrador}', '{administrador}');
select pg_temp.politicas('unidades_rastreo',     '{operativo,supervisor,gerente,administrador}', '{administrador}', '{administrador}');
select pg_temp.politicas('dispositivos_gps',     '{supervisor,gerente,administrador}', '{administrador}', '{administrador}');
select pg_temp.politicas('geocercas_gps',        '{supervisor,gerente,administrador}', '{supervisor,administrador}', '{supervisor,administrador}');
select pg_temp.politicas('posiciones_gps',       '{operativo,supervisor,gerente,administrador}', '{operativo,supervisor,administrador}', '{administrador}');
select pg_temp.politicas('puntos_rondin',        '{operativo,supervisor,gerente,administrador}', '{supervisor,administrador}', '{supervisor,administrador}');
select pg_temp.politicas('registros_rondin',     '{operativo,supervisor,gerente,administrador}', '{operativo,supervisor,administrador}', '{administrador}');

-- 4. Sin acceso anónimo --------------------------------------------------------
revoke all on all tables in schema public from anon;
-- Revoca también la RPC facial a anon (ajusta la firma a la de tu función):
--   revoke execute on function public.match_guard_pcg(<tipo_del_parametro>) from anon;
-- La RPC de reconocimiento facial debe filtrar por tenant. Dentro de match_guard_pcg agrega:
--   where e.tenant_id = public.current_tenant()
-- y declárala SECURITY INVOKER (así respeta RLS). Revisa su definición actual antes de aplicar.

-- 5. Realtime respeta RLS: posiciones_gps solo se entrega a usuarios con política SELECT.
-- 6. Edge Function gps-webhook usa service role: debe copiar tenant_id desde dispositivos_gps (ya implementado en payload/index.ts).
