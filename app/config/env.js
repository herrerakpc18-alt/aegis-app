/* AEGIS Suite · Entorno (una sola vez para toda la suite)
   La llave "anon" de Supabase es pública por diseño: la seguridad real
   depende de las políticas RLS (ver sql/01_seguridad.sql). */
window.SUITE_ENV = {
  supabaseUrl: 'https://yirrlfklbdhepgduseni.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlpcnJsZmtsYmRoZXBnZHVzZW5pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5NDUwOTksImV4cCI6MjExMjUyMTA5OX0.tm_GI634tzkyh4KD5XqDQEpwGJhstNFu-A5R-YO0HOY',
  timezone: 'America/Mexico_City',
  sessionKey: 'aegis_pcg_auth_session_v1',   // misma llave que usa el tablero actual
  loginMode: 'legacy',          // 'legacy' = compara en el navegador (como hoy) | 'rpc' = valida en servidor | 'auth' = Supabase Auth + JWT + RLS por tenant (OBLIGATORIO para vender; ver sql/03)
  licenseSource: 'local',       // 'local' = config/client.js | 'supabase' = tabla suite_licenses
  allowLocalOverrides: true,    // permite activar/quitar módulos desde el panel (solo prueba/demos)
  gps: {                       // módulos de GPS y rondines
    mapCenter: [20.6767, -101.3563],
    mapZoom: 12,
    intervalos: [3, 5, 10],    // segundos permitidos para el transmisor celular
    staleSeg: 120,             // sin posición en este tiempo = 'sin señal'
    tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
  },
  faceModels: [
    'https://justadudewhohacks.github.io/face-api.js/models',
    'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model',
    'https://unpkg.com/@vladmandic/face-api/model'
  ],
  faceApiLib: 'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js'
};
