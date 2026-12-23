-- AEGIS Suite · Licencias por cliente (opcional: solo si usas env.licenseSource = 'supabase')
-- ⚠ No ejecutado por mí contra tu base. Pruébalo primero en un proyecto de prueba.

create table if not exists public.suite_licenses (
  client_id  text not null,
  modulo_id  text not null,
  activo     boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (client_id, modulo_id)
);

alter table public.suite_licenses enable row level security;

-- Lectura pública (la app solo lee qué módulos están activos). Escritura solo desde el panel de Supabase / service role.
drop policy if exists "suite_licenses_read" on public.suite_licenses;
create policy "suite_licenses_read" on public.suite_licenses for select to anon using (true);

-- Ejemplo: cliente con Pase de Lista + Bitácora
insert into public.suite_licenses (client_id, modulo_id) values
  ('demo', 'pase_lista'), ('demo', 'bitacora'), ('demo', 'modulos')
on conflict do nothing;

-- Opcional: restringir módulos por usuario (la app lo respeta si la columna existe y tiene valores)
alter table public.pcg_user_permissions add column if not exists modulos text[];
