// Normalización de payloads GPS (pura, sin dependencias de Deno): Traccar Forward y JSON plano.

export interface PosicionNormalizada {
  device_id: string;          // IMEI / uniqueId
  lat: number;
  lng: number;
  velocidad: number | null;   // km/h
  rumbo: number | null;       // grados
  ignicion: boolean | null;
  bateria: number | null;
  precision_m: number | null;
  registrado_en: string;      // ISO 8601
}

const KNOT_TO_KMH = 1.852;

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function bool(v: unknown): boolean | null {
  if (typeof v === "boolean") return v;
  if (v === 1 || v === "1" || v === "true") return true;
  if (v === 0 || v === "0" || v === "false") return false;
  return null;
}

function isoDate(v: unknown): string {
  if (v) {
    const d = new Date(v as string | number);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return new Date().toISOString();
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Devuelve la posición normalizada o un mensaje de error en español. */
export function normalizarPayload(body: any): { ok: true; pos: PosicionNormalizada } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "El cuerpo debe ser un objeto JSON." };

  let deviceId: string | undefined;
  let lat: number | null, lng: number | null;
  let velocidad: number | null, rumbo: number | null, ignicion: boolean | null, bateria: number | null, precision: number | null;
  let fecha: unknown;

  if (body.position && typeof body.position === "object") {
    // ---- Traccar Forward ----
    const p = body.position;
    const attrs = p.attributes && typeof p.attributes === "object" ? p.attributes : {};
    deviceId = body.device?.uniqueId ?? p.deviceUniqueId ?? undefined;
    lat = num(p.latitude);
    lng = num(p.longitude);
    const nudos = num(p.speed);
    velocidad = nudos === null ? null : round2(nudos * KNOT_TO_KMH);
    rumbo = num(p.course);
    ignicion = bool(attrs.ignition);
    bateria = num(attrs.batteryLevel ?? attrs.battery);
    precision = num(p.accuracy);
    fecha = p.fixTime ?? p.deviceTime ?? p.serverTime;
  } else {
    // ---- JSON plano ----
    deviceId = body.imei ?? body.device_id ?? body.id ?? undefined;
    lat = num(body.lat ?? body.latitude);
    lng = num(body.lng ?? body.lon ?? body.longitude);
    velocidad = num(body.velocidad ?? body.speed);   // ya en km/h
    rumbo = num(body.rumbo ?? body.course ?? body.heading);
    ignicion = bool(body.ignicion ?? body.ignition);
    bateria = num(body.bateria ?? body.battery);
    precision = num(body.precision_m ?? body.accuracy);
    fecha = body.registrado_en ?? body.timestamp ?? body.fixTime;
  }

  if (!deviceId || !String(deviceId).trim()) return { ok: false, error: "Falta el identificador del dispositivo (imei / device.uniqueId)." };
  if (lat === null || lng === null) return { ok: false, error: "Faltan coordenadas (lat/lng o latitude/longitude)." };
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return { ok: false, error: "Coordenadas fuera de rango." };

  return {
    ok: true,
    pos: {
      device_id: String(deviceId).trim(),
      lat, lng, velocidad, rumbo, ignicion, bateria, precision_m: precision,
      registrado_en: isoDate(fecha),
    },
  };
}
