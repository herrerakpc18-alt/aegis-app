/* ==========================================================
   AEGIS Suite · Núcleo
   Registro de módulos, licencias, sesión, permisos, API y utilidades.
   Los módulos solo hablan con `Suite`, nunca entre sí.
   ========================================================== */
(function () {
  'use strict';
  const ENV = window.SUITE_ENV, CLIENT = window.SUITE_CLIENT, MANIFEST = window.SUITE_MANIFEST || [];
  const OVERRIDES_KEY = 'aegis_suite_overrides_v1';

  const Suite = (window.Suite = {
    version: '1.0.0', env: ENV, client: CLIENT, manifest: MANIFEST,
    impl: new Map(),            // id -> { mount, unmount }
    licensed: new Set(),
    current: null
  });

  /* ---------- Registro ---------- */
  Suite.register = function (id, impl) { Suite.impl.set(id, impl); };
  Suite.meta = id => MANIFEST.find(m => m.id === id);

  /* ---------- Carga perezosa de scripts/estilos ---------- */
  const loaded = new Map();
  Suite.loadScript = function (url) {
    if (loaded.has(url)) return loaded.get(url);
    const p = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = url; s.async = true;
      s.onload = () => res(true); s.onerror = () => { loaded.delete(url); rej(new Error('No se pudo cargar ' + url)); };
      document.head.appendChild(s);
    });
    loaded.set(url, p); return p;
  };
  Suite.loadStyle = function (url) {
    if (loaded.has(url)) return loaded.get(url);
    const p = new Promise(res => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = url; l.onload = () => res(true); l.onerror = () => res(false); document.head.appendChild(l); });
    loaded.set(url, p); return p;
  };
  Suite.ensureModule = async function (id) {
    if (Suite.impl.has(id)) return true;
    const m = Suite.meta(id);
    if (!m || m.status !== 'available' || !m.entry) return false;
    await Suite.loadScript(m.entry);
    return Suite.impl.has(id);
  };

  /* ---------- Utilidades ---------- */
  Suite.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  Suite.mxDateISO = function (d = new Date()) {
    try {
      const p = new Intl.DateTimeFormat('en-CA', { timeZone: ENV.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
      const g = t => p.find(x => x.type === t)?.value; if (g('year')) return `${g('year')}-${g('month')}-${g('day')}`;
    } catch (_e) {}
    return new Date(d.getTime() - 6 * 3600e3).toISOString().slice(0, 10);
  };
  Suite.mxTimeHMS = function (d = new Date()) {
    try {
      const p = new Intl.DateTimeFormat('en-GB', { timeZone: ENV.timezone, hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d);
      let h = p.find(x => x.type === 'hour')?.value || '00'; if (h === '24') h = '00';
      return `${h}:${p.find(x => x.type === 'minute')?.value || '00'}:${p.find(x => x.type === 'second')?.value || '00'}`;
    } catch (_e) {}
    return new Date(d.getTime() - 6 * 3600e3).toISOString().slice(11, 19);
  };
  Suite.mxDateLong = function (d = new Date()) {
    try { return new Intl.DateTimeFormat('es-MX', { timeZone: ENV.timezone, weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(d); } catch (_e) { return Suite.mxDateISO(d); }
  };
  Suite.haversine = function (lat1, lon1, lat2, lon2) {
    const R = 6371000, t = x => x * Math.PI / 180, dLat = t(lat2 - lat1), dLon = t(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(t(lat1)) * Math.cos(t(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  };
  Suite.cleanNo = v => String(v || '').replace(/^0+/, '').trim();

  Suite.toast = function (msg, type = 'info') {
    let box = document.getElementById('su-toasts');
    if (!box) { box = document.createElement('div'); box.id = 'su-toasts'; document.body.appendChild(box); }
    const t = document.createElement('div'); t.className = 'su-toast su-toast--' + type; t.textContent = msg; box.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 3800);
  };

  /* ---------- API Supabase (REST) ---------- */
  Suite.api = async function (path, opts = {}) {
    const headers = Object.assign({ apikey: ENV.supabaseAnonKey, Authorization: 'Bearer ' + (Suite.token() || ENV.supabaseAnonKey) }, opts.headers || {});
    if (opts.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    return fetch(ENV.supabaseUrl + '/rest/v1/' + path, Object.assign({ cache: 'no-store' }, opts, { headers }));
  };
  Suite.get = async function (path) {
    const r = await Suite.api(path); if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  };

  /* Paginación para tablas grandes (PostgREST devuelve máx. ~1000 filas por petición) */
  Suite.getAll = async function (path, { pageSize = 1000, cap = 20000 } = {}) {
    const out = [];
    for (let from = 0; from < cap; from += pageSize) {
      const r = await Suite.api(path, { headers: { Range: `${from}-${from + pageSize - 1}`, 'Range-Unit': 'items' } });
      if (!r.ok && r.status !== 206) throw new Error('HTTP ' + r.status);
      const rows = await r.json(); out.push(...rows);
      if (rows.length < pageSize) break;
    }
    return out;
  };
  Suite.post = async function (table, body, prefer = 'return=minimal') {
    const r = await Suite.api(table, { method: 'POST', headers: { Prefer: prefer }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text().catch(() => '')));
    return prefer.includes('representation') ? r.json() : true;
  };
  Suite.patch = async function (pathWithFilter, body) {
    const r = await Suite.api(pathWithFilter, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text().catch(() => '')));
    return true;
  };

  /* ---------- Librerías compartidas (locales, sin CDN) ---------- */
  Suite.loadLeaflet = async function () {
    if (window.L) return window.L;
    await Suite.loadStyle('vendor/leaflet/leaflet.css');
    await Suite.loadScript('vendor/leaflet/leaflet.js');
    return window.L;
  };
  let sbClient = null;
  Suite.supabase = async function () {          // cliente oficial (Realtime / WebSockets)
    if (sbClient) { const t = Suite.token(); if (t) sbClient.realtime.setAuth(t); return sbClient; }
    await Suite.loadScript('vendor/supabase/supabase.js');
    sbClient = window.supabase.createClient(ENV.supabaseUrl, ENV.supabaseAnonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    if (Suite.token()) sbClient.realtime.setAuth(Suite.token());   // Realtime respeta la RLS del usuario
    return sbClient;
  };
  Suite.gpsCfg = () => Object.assign({ mapCenter: [20.6767, -101.3563], mapZoom: 12, intervalos: [3, 5, 10], tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', staleSeg: 120 }, ENV.gps || {});
  Suite.ago = function (iso) {
    const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
    if (s < 60) return `hace ${s} s`; if (s < 3600) return `hace ${Math.round(s / 60)} min`;
    if (s < 86400) return `hace ${Math.round(s / 3600)} h`; return `hace ${Math.round(s / 86400)} d`;
  };

  /* ---------- Sesión y permisos ---------- */
  Suite.session = function () {
    try { return JSON.parse(localStorage.getItem(ENV.sessionKey) || 'null'); } catch (_e) { return null; }
  };

  /* ---------- Supabase Auth (loginMode: 'auth') ----------
     JWT con app_metadata { tenant_id, rol }. La RLS de la base aplica el aislamiento por tenant y por rol. */
  const ROLES = {   // rol -> permisos de la interfaz (la seguridad real la hace la RLS)
    operativo:     { canRollcall: true,  canDashboard: false, canAdminEdit: false },
    supervisor:    { canRollcall: true,  canDashboard: true,  canAdminEdit: false },
    gerente:       { canRollcall: false, canDashboard: true,  canAdminEdit: false },
    administrador: { canRollcall: true,  canDashboard: true,  canAdminEdit: true }
  };
  Suite.ROLES = ROLES;
  Suite.token = function () {
    const s = Suite.session();
    return s && s.accessToken && s.expiresAt > Date.now() / 1000 + 5 ? s.accessToken : null;
  };
  function b64json(part) { return JSON.parse(decodeURIComponent(escape(atob(part.replace(/-/g, '+').replace(/_/g, '/'))))); }
  function sessionFromAuth(a) {
    const claims = b64json(a.access_token.split('.')[1]), md = claims.app_metadata || {}, rol = String(md.rol || '').toLowerCase();
    const perms = ROLES[rol] || { canRollcall: false, canDashboard: false, canAdminEdit: false };
    return Object.assign({
      id: claims.sub, scopeType: 'AUTH', displayName: (a.user && a.user.user_metadata && a.user.user_metadata.nombre) || claims.email,
      username: claims.email, rol, tenantId: md.tenant_id || null, modulos: Array.isArray(md.modulos) && md.modulos.length ? md.modulos : null,
      accessToken: a.access_token, refreshToken: a.refresh_token, expiresAt: claims.exp, loggedAt: new Date().toISOString()
    }, perms);
  }
  async function authCall(grant, body) {
    const r = await fetch(ENV.supabaseUrl + '/auth/v1/token?grant_type=' + grant, { method: 'POST', headers: { apikey: ENV.supabaseAnonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return r.ok ? r.json() : null;
  }
  Suite.loginAuth = async function (email, pass) {
    const a = await authCall('password', { email: email.trim(), password: pass });
    if (!a) return null;
    const s = sessionFromAuth(a);
    if (!s.rol || !s.tenantId) return null;          // cuenta sin rol/tenant asignado: no entra
    localStorage.setItem(ENV.sessionKey, JSON.stringify(s)); return s;
  };
  /* Renueva el JWT si está por vencer. Llamar antes de montar módulos y periódicamente. */
  Suite.refreshAuth = async function () {
    const s = Suite.session();
    if (!s || s.scopeType !== 'AUTH' || s.expiresAt > Date.now() / 1000 + 60) return s;
    const a = await authCall('refresh_token', { refresh_token: s.refreshToken });
    if (!a) { Suite.logout(); return null; }
    const n = sessionFromAuth(a); localStorage.setItem(ENV.sessionKey, JSON.stringify(n)); return n;
  };
  Suite.logout = function () {
    try { localStorage.removeItem(ENV.sessionKey); sessionStorage.removeItem(ENV.sessionKey); } catch (_e) {}
  };
  async function sha256(txt) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  async function passMatches(stored, typed) {
    stored = String(stored || '');
    if (stored.startsWith('sha256:')) return stored.slice(7).toLowerCase() === await sha256(typed);
    return stored === typed;   // compatibilidad con la tabla actual (texto plano). Migrar a sha256: o a RPC.
  }
  function buildSession(row) {
    return {
      id: row.id, scopeType: row.scope_type, targetKey: row.target_key, displayName: row.display_name,
      groupName: row.group_name, username: row.username || '',
      canRollcall: Boolean(row.can_rollcall), canDashboard: Boolean(row.can_dashboard), canAdminEdit: Boolean(row.can_admin_edit),
      modulos: Array.isArray(row.modulos) && row.modulos.length ? row.modulos : null,   // columna opcional
      loggedAt: new Date().toISOString()
    };
  }
  Suite.login = async function (rawUser, rawPass) {
    if (ENV.loginMode === 'auth') return Suite.loginAuth(rawUser, rawPass);
    const user = rawUser.trim(), pass = rawPass.trim(), norm = user.toLowerCase(), emp = user.replace(/^0+/, '').trim();
    let row = null;
    if (ENV.loginMode === 'rpc') {
      const r = await Suite.api('rpc/suite_login', { method: 'POST', body: JSON.stringify({ p_user: user, p_pass: pass }) });
      if (r.ok) { const rows = await r.json(); row = Array.isArray(rows) ? rows[0] : rows; }
    } else {
      const rules = await Suite.get('pcg_user_permissions?select=*&limit=500');
      const active = r => r.is_active !== false;
      const tryFind = async pred => { for (const r of rules) if (active(r) && pred(r) && await passMatches(r.password_hash, pass)) return r; return null; };
      row = await tryFind(r => r.scope_type === 'EMPLOYEE' && (String(r.username || '').toLowerCase() === norm || String(r.target_key || '').replace(/^0+/, '') === emp))
         || await tryFind(r => r.scope_type === 'GROUP' && (String(r.username || '').toLowerCase() === norm || String(r.target_key || '').toLowerCase() === norm));
    }
    if (!row) return null;
    const s = buildSession(row);
    localStorage.setItem(ENV.sessionKey, JSON.stringify(s));
    return s;
  };

  /* ---------- Licencias (módulos contratados) ---------- */
  Suite.loadLicense = async function () {
    const PKG = window.SUITE_PACKAGES || {};
    const expand = list => list.flatMap(x => PKG[x] ? PKG[x] : [x]);   // 'gps' -> sus módulos
    let ids = expand(CLIENT.modulos || []);
    if (ENV.licenseSource === 'supabase') {
      try {
        const rows = await Suite.get(`suite_licenses?client_id=eq.${encodeURIComponent(CLIENT.id)}&activo=eq.true&select=modulo_id`);
        if (Array.isArray(rows) && rows.length) ids = expand(rows.map(r => r.modulo_id));
      } catch (_e) { /* si falla, usa client.js */ }
    }
    if (ENV.allowLocalOverrides) {
      try {
        const o = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}');
        Object.entries(o).forEach(([id, on]) => { const i = ids.indexOf(id); if (on && i < 0) ids.push(id); if (!on && i >= 0) ids.splice(i, 1); });
      } catch (_e) {}
    }
    // Los módulos "planned" nunca se activan
    Suite.licensed = new Set(ids.filter(id => Suite.meta(id)?.status === 'available'));
    return Suite.licensed;
  };
  Suite.setOverride = function (id, on) {
    const o = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}'); o[id] = on; localStorage.setItem(OVERRIDES_KEY, JSON.stringify(o));
  };
  Suite.clearOverrides = () => localStorage.removeItem(OVERRIDES_KEY);

  /* ¿Puede la sesión usar el módulo? (licencia + permisos) */
  Suite.canUse = function (id, session = Suite.session()) {
    const m = Suite.meta(id);
    if (!m || m.status !== 'available' || !Suite.licensed.has(id)) return false;
    if (m.public && !session) return ENV.loginMode !== 'auth';   // en modo auth no hay accesos anónimos
    if (!session) return false;
    if (session.modulos && !session.modulos.includes(id)) return false;
    return m.permission ? Boolean(session[m.permission]) : true;
  };

  /* ---------- Datos compartidos por módulos ---------- */
  Suite.data = {
    async today(limit = 1000) {
      const f = Suite.mxDateISO();
      return Suite.get(`pcg_attendance_logs?fecha=eq.${f}&select=registro_id,fecha,hora,no_empl,nombre_completo,servicio,movimiento,coordenadas,observaciones,estatus_biometrico&order=hora.desc&limit=${limit}`);
    },
    async roster() { return Suite.get('pcg_estado_fuerza?select=no_empl,nombre,servicio&limit=5000'); },
    async geofences() {
      const rows = await Suite.get('pcg_service_geofences?select=*&limit=2000'); const map = new Map();
      rows.forEach(g => { const k = String(g.servicio || '').trim().toUpperCase(); if (k) map.set(k, { lat: Number(g.latitud ?? g.lat), lng: Number(g.longitud ?? g.lng), radius: Number(g.radio_metros ?? g.radius ?? 150) }); });
      return map;
    },
    async media(registroId) {
      const r = await Suite.get(`pcg_attendance_logs?registro_id=eq.${encodeURIComponent(registroId)}&select=foto_url,firma_url&limit=1`); return r[0] || {};
    }
  };

  /* ---------- Montaje de módulos ---------- */
  Suite.mount = async function (id, container, ctx = {}) {
    await Suite.unmount();
    const ok = await Suite.ensureModule(id);
    if (!ok) { container.innerHTML = `<div class="su-empty"><h3>Módulo no disponible</h3><p>“${Suite.esc(id)}” no está construido todavía.</p></div>`; return; }
    Suite.current = { id, impl: Suite.impl.get(id) };
    await Suite.current.impl.mount(container, Object.assign({ suite: Suite, session: Suite.session() }, ctx));
  };
  Suite.unmount = async function () {
    if (Suite.current) { try { await Suite.current.impl.unmount?.(); } catch (e) { console.warn(e); } Suite.current = null; }
  };

  /* Reloj compartido */
  Suite.startClock = function (cb) { cb(); const t = setInterval(cb, 1000); return () => clearInterval(t); };
})();
