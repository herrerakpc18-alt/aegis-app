// Edge Function: admin-usuarios — alta/consulta de usuarios del tenant con rol (solo rol "administrador").
// Es la ÚNICA vía para asignar tenant_id y rol (app_metadata), porque requiere service role.
// Deploy: supabase functions deploy admin-usuarios        (con verificación JWT activada; NO usar --no-verify-jwt)
// Acciones (POST JSON): {accion:"listar"} | {accion:"crear", email, password, nombre, rol} | {accion:"rol", id, rol} | {accion:"desactivar", id, activo:false}
const ROLES = ["operativo", "supervisor", "gerente", "administrador"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

export async function manejar(req: Request, env: { URL: string; SERVICE: string }, f: typeof fetch = fetch): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: CORS });
  if (req.method !== "POST") return json(405, { error: "Usa POST." });
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer /i, "");
  // 1) Quién llama: se valida el JWT contra Auth (no se confía en el cliente)
  const me = await f(`${env.URL}/auth/v1/user`, { headers: { apikey: env.SERVICE, Authorization: `Bearer ${jwt}` } });
  if (!me.ok) return json(401, { error: "Sesión inválida." });
  const u = await me.json(), md = u.app_metadata || {};
  if (String(md.rol).toLowerCase() !== "administrador" || !md.tenant_id) return json(403, { error: "Solo el administrador puede gestionar usuarios." });
  const tenant = md.tenant_id as string;
  let b: any; try { b = await req.json(); } catch { return json(400, { error: "JSON inválido." }); }
  const admin = (path: string, init: RequestInit = {}) => f(`${env.URL}/auth/v1/admin/${path}`, { ...init, headers: { apikey: env.SERVICE, Authorization: `Bearer ${env.SERVICE}`, "Content-Type": "application/json" } });
  const mismoTenant = async (id: string) => { const r = await admin(`users/${id}`); if (!r.ok) return null; const x = await r.json(); return (x.app_metadata || {}).tenant_id === tenant ? x : null; };

  if (b.accion === "listar") {
    const r = await admin("users?per_page=1000"); if (!r.ok) return json(502, { error: "No se pudo listar." });
    const all = (await r.json()).users || [];
    return json(200, { usuarios: all.filter((x: any) => (x.app_metadata || {}).tenant_id === tenant).map((x: any) => ({ id: x.id, email: x.email, nombre: x.user_metadata?.nombre || "", rol: x.app_metadata?.rol, activo: !x.banned_until })) });
  }
  if (b.accion === "crear") {
    if (!ROLES.includes(b.rol)) return json(400, { error: "Rol inválido." });
    if (!b.email || String(b.password || "").length < 10) return json(400, { error: "Correo requerido y contraseña de al menos 10 caracteres." });
    const r = await admin("users", { method: "POST", body: JSON.stringify({ email: b.email, password: b.password, email_confirm: true, user_metadata: { nombre: b.nombre || "" }, app_metadata: { tenant_id: tenant, rol: b.rol } }) });
    return r.ok ? json(201, { ok: true }) : json(400, { error: "No se pudo crear el usuario.", detalle: await r.text() });
  }
  if (b.accion === "rol" || b.accion === "desactivar") {
    if (!(await mismoTenant(b.id))) return json(404, { error: "Usuario no encontrado." });
    if (b.id === u.id) return json(400, { error: "No puedes cambiarte a ti mismo." });
    let body: any;
    if (b.accion === "rol") { if (!ROLES.includes(b.rol)) return json(400, { error: "Rol inválido." }); body = { app_metadata: { tenant_id: tenant, rol: b.rol } }; }
    else body = { ban_duration: b.activo === false ? "876000h" : "none" };
    const r = await admin(`users/${b.id}`, { method: "PUT", body: JSON.stringify(body) });
    return r.ok ? json(200, { ok: true }) : json(502, { error: "No se pudo actualizar." });
  }
  return json(400, { error: "Acción desconocida." });
}
// @ts-ignore Deno
if (typeof Deno !== "undefined") Deno.serve((req: Request) => manejar(req, { URL: Deno.env.get("SUPABASE_URL") ?? "", SERVICE: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "" }));
