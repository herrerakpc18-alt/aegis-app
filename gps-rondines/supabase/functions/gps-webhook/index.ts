// AEGIS GPS & Rondines · Edge Function `gps-webhook`
// Recibe posiciones de Traccar (Forward JSON) o JSON plano y las guarda en `posiciones_gps`.
//
// Despliegue (Traccar no envía JWT de Supabase, por eso --no-verify-jwt; la autenticación es el token propio):
//   supabase secrets set GPS_WEBHOOK_TOKEN="<token-largo-aleatorio>"
//   supabase functions deploy gps-webhook --no-verify-jwt
//
// Variables (SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY ya las inyecta Supabase):
//   GPS_WEBHOOK_TOKEN

import { normalizarPayload } from "./payload.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-webhook-token",
};

export interface Entorno {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  GPS_WEBHOOK_TOKEN: string;
}

function json(status: number, data: unknown): Response {
  return new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });
}

/** Comparación en tiempo constante para no filtrar el token por tiempos de respuesta. */
function igualesSeguro(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a), eb = new TextEncoder().encode(b);
  if (ea.length !== eb.length) return false;
  let diff = 0;
  for (let i = 0; i < ea.length; i++) diff |= ea[i] ^ eb[i];
  return diff === 0;
}

export async function manejar(req: Request, env: Entorno, f: typeof fetch = fetch): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json(405, { error: "Método no permitido. Usa POST." });

  // --- Autenticación por token ---
  const url = new URL(req.url);
  const token = req.headers.get("x-webhook-token") ?? url.searchParams.get("token") ?? "";
  if (!env.GPS_WEBHOOK_TOKEN || !igualesSeguro(token, env.GPS_WEBHOOK_TOKEN)) {
    return json(401, { error: "Token inválido o ausente." });
  }

  // --- Payload ---
  let body: unknown;
  try { body = await req.json(); } catch { return json(400, { error: "JSON inválido." }); }
  const norm = normalizarPayload(body);
  if (!norm.ok) return json(400, { error: norm.error });
  const pos = norm.pos;

  const rest = (path: string, init: RequestInit = {}) =>
    f(`${env.SUPABASE_URL}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
    });

  // --- Buscar dispositivo ---
  const rd = await rest(`dispositivos_gps?imei_o_device_id=eq.${encodeURIComponent(pos.device_id)}&select=id,unidad_id,tenant_id,estado&limit=1`);
  if (!rd.ok) return json(502, { error: "No se pudo consultar dispositivos_gps.", detalle: await rd.text() });
  const dispositivos = await rd.json();
  const disp = Array.isArray(dispositivos) ? dispositivos[0] : null;
  if (!disp) return json(404, { error: `Dispositivo "${pos.device_id}" no registrado. Créalo en Unidades y dispositivos.` });
  if (!disp.unidad_id) return json(404, { error: `El dispositivo "${pos.device_id}" no está vinculado a ninguna unidad.` });

  // --- Insertar posición ---
  const ins = await rest("posiciones_gps", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      unidad_id: disp.unidad_id,
      dispositivo_id: disp.id,
      tenant_id: disp.tenant_id,   // multi-tenant (undefined antes de aplicar sql/03: se omite)
      lat: pos.lat, lng: pos.lng,
      velocidad: pos.velocidad, rumbo: pos.rumbo, ignicion: pos.ignicion,
      bateria: pos.bateria, precision_m: pos.precision_m,
      fuente: "tracker",
      registrado_en: pos.registrado_en,
    }),
  });
  if (!ins.ok) return json(502, { error: "No se pudo guardar la posición.", detalle: await ins.text() });

  // --- Última conexión ---
  const upd = await rest(`dispositivos_gps?id=eq.${disp.id}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ ultima_conexion: new Date().toISOString() }),
  });
  if (!upd.ok) console.error("No se pudo actualizar ultima_conexion:", await upd.text());

  return json(201, { ok: true, unidad_id: disp.unidad_id, registrado_en: pos.registrado_en });
}

// Arranque en Supabase/Deno (no se ejecuta al importar el módulo en pruebas)
// deno-lint-ignore no-explicit-any
const D = (globalThis as any).Deno;
if (D?.serve && D.env && (import.meta as any).main !== false) {
  D.serve((req: Request) =>
    manejar(req, {
      SUPABASE_URL: D.env.get("SUPABASE_URL") ?? "",
      SUPABASE_SERVICE_ROLE_KEY: D.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      GPS_WEBHOOK_TOKEN: D.env.get("GPS_WEBHOOK_TOKEN") ?? "",
    })
  );
}
