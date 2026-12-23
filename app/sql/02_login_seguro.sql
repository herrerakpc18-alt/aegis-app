-- AEGIS Suite · Login validado en el servidor (recomendado antes de vender)
-- Hoy la app descarga TODA la tabla pcg_user_permissions (con contraseñas) al navegador para comparar.
-- Con esta función el navegador solo recibe la fila del usuario autenticado, sin contraseña.
-- ⚠ No ejecutado contra tu base. Pruébalo primero en un proyecto de prueba.

create extension if not exists pgcrypto with schema extensions;

create or replace function public.suite_login(p_user text, p_pass text)
returns table (
  id text, scope_type text, target_key text, display_name text, group_name text, username text,
  can_rollcall boolean, can_dashboard boolean, can_admin_edit boolean, modulos text[]
)
language sql security definer set search_path = public, extensions as $$
  select r.id::text, r.scope_type, r.target_key, r.display_name, r.group_name, r.username,
         r.can_rollcall, r.can_dashboard, r.can_admin_edit,
         null::text[] as modulos   -- cambia a r.modulos después de ejecutar 01_licencias.sql
  from public.pcg_user_permissions r
  where coalesce(r.is_active, true)
    and (
      lower(coalesce(r.username,'')) = lower(trim(p_user))
      or ltrim(coalesce(r.target_key,''), '0') = ltrim(trim(p_user), '0')
      or lower(coalesce(r.target_key,'')) = lower(trim(p_user))
    )
    and ( r.password_hash = trim(p_pass)
          or r.password_hash = 'sha256:' || encode(digest(trim(p_pass), 'sha256'), 'hex') )
  order by (r.scope_type = 'EMPLOYEE') desc
  limit 1;
$$;

grant execute on function public.suite_login(text, text) to anon;

-- Paso 2 (SOLO cuando el tablero ya no lea esta tabla desde el navegador):
--   revoke select on public.pcg_user_permissions from anon;
-- Para guardar contraseñas con hash:  update pcg_user_permissions set password_hash = 'sha256:' || encode(digest(password_hash,'sha256'),'hex') where password_hash not like 'sha256:%';
-- Luego en config/env.js:  loginMode: 'rpc'
