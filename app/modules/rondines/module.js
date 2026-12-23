/* ==========================================================
   Módulo: Rondines (id: rondines) — registro de puntos de ronda con validación GPS
   Público: movil.html?m=rondines&c=CODIGO (el QR/NFC del punto abre esto con el código prellenado).
   Política (config/client.js → politicas.rondin_gps): off | warn | block
   ========================================================== */
(function () {
  let root, puntos = [], watchId = null, pos = null, cleanups = [];
  const LS = 'aegis_rondin_elemento_v1';
  const q = id => root.querySelector('#' + id);

  function parseCode(raw) {
    raw = String(raw || '').trim();
    try { const u = new URL(raw); const c = u.searchParams.get('c'); if (c) return c.trim(); } catch (_e) {}
    return raw;
  }
  const findPunto = c => puntos.find(p => p.codigo.toLowerCase() === String(c).toLowerCase());
  const policy = () => (Suite.client.politicas && Suite.client.politicas.rondin_gps) || 'off';

  function evalGps(p) {
    if (!p || p.lat == null || p.lng == null) return { tag: 'GPS:SIN_COORD_PUNTO', ok: true, msg: 'Este punto no tiene coordenadas; no se valida ubicación.' };
    if (!pos) return { tag: 'GPS:SIN_GPS', ok: false, msg: 'Sin señal GPS todavía.' };
    const d = Math.round(Suite.haversine(pos.lat, pos.lng, p.lat, p.lng));
    return d <= p.radio_m ? { tag: `GPS:DENTRO ${d}m`, ok: true, msg: `Estás en el punto (${d} m, radio ${p.radio_m} m).` }
      : { tag: `GPS:FUERA ${d}m`, ok: false, msg: `Estás a ${d} m del punto (permitido ${p.radio_m} m).` };
  }

  function refresh() {
    const code = parseCode(q('rd-code').value), p = code ? findPunto(code) : null, box = q('rd-match'), btn = q('rd-send');
    const pol = policy();
    if (!code) { box.innerHTML = 'Escanea el QR del punto o escribe su código.'; btn.disabled = true; return; }
    if (!p) {
      box.innerHTML = '⚠️ Código no registrado.' + (pol === 'block' ? ' No se puede registrar.' : ' Se guardará como punto no registrado.');
      btn.disabled = pol === 'block'; return;
    }
    const g = evalGps(p);
    const bad = !g.ok && pol !== 'off';
    box.innerHTML = `<b style="color:#fff">${Suite.esc(p.nombre)}</b>${p.servicio ? ' · ' + Suite.esc(p.servicio) : ''}<br>${pol === 'off' ? 'Validación GPS desactivada.' : (g.ok ? '✅ ' : (pol === 'block' ? '🚫 ' : '⚠️ ')) + Suite.esc(g.msg)}`;
    btn.disabled = pol === 'block' && !g.ok;
    box.style.borderColor = bad ? (pol === 'block' ? '#e11d48' : 'var(--warn)') : 'var(--line)';
  }

  async function enviar() {
    const code = parseCode(q('rd-code').value), el = q('rd-who').value.trim();
    if (!code) return;
    if (!el) return Suite.toast('Escribe tu nombre o número de empleado.', 'warn');
    const p = findPunto(code), pol = policy();
    const g = p ? evalGps(p) : { tag: 'PUNTO:NO_REGISTRADO', ok: false };
    if (pol === 'block' && (!p || !g.ok)) return Suite.toast('Registro bloqueado por política de ubicación.', 'error');
    const btn = q('rd-send'); btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      await Suite.post('registros_rondin', {
        punto_id: p ? p.id : null, codigo_leido: code, unidad_o_elemento: el,
        lat: pos ? pos.lat : null, lng: pos ? pos.lng : null, precision_m: pos ? pos.acc : null,
        observaciones: [g.tag, q('rd-obs').value.trim()].filter(Boolean).join(' | ')
      });
      localStorage.setItem(LS, el);
      Suite.toast('Punto registrado ✔', 'success');
      q('rd-code').value = ''; q('rd-obs').value = '';
      loadRecent();
    } catch (e) { Suite.toast('No se pudo guardar: ' + e.message, 'error'); }
    finally { btn.textContent = 'Registrar punto'; refresh(); }
  }

  async function loadRecent() {
    try {
      const rows = await Suite.get('registros_rondin?select=id,codigo_leido,unidad_o_elemento,observaciones,registrado_en,punto_id&order=registrado_en.desc&limit=25');
      const el = q('rd-list'); if (!el) return;
      el.innerHTML = rows.length ? rows.map(r => {
        const p = puntos.find(x => x.id === r.punto_id), obs = r.observaciones || '';
        const flag = /GPS:FUERA|NO_REGISTRADO|SIN_GPS/.test(obs) ? '<span class="pill warn">revisar</span>' : '<span class="pill ok">ok</span>';
        return `<tr><td>${new Date(r.registrado_en).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${Suite.esc(p ? p.nombre : r.codigo_leido)}</td><td>${Suite.esc(r.unidad_o_elemento || '')}</td><td>${flag} <small>${Suite.esc(obs)}</small></td></tr>`;
      }).join('') : '<tr><td colspan="4" class="su-empty">Sin registros todavía.</td></tr>';
    } catch (_e) { /* tabla visible solo si la política RLS lo permite */ }
  }

  Suite.register('rondines', {
    async mount(container, ctx) {
      root = container; puntos = []; pos = null;
      const head = ctx.standalone ? `<div class="pl-head"><img src="../assets/img/logo-horizontal.png" alt="AEGIS"><div style="text-align:right"><small>Rondines</small></div></div>` : '';
      const sess = ctx.session, preWho = localStorage.getItem(LS) || (sess && (sess.displayName || sess.nombre)) || '';
      const preCode = new URLSearchParams(location.search).get('c') || '';
      container.innerHTML = `<div class="gps-hero">${head}
        <div class="pl-card">
          <div class="pl-row"><h2>Registrar punto de ronda</h2><span class="pill" id="rd-gps">GPS: buscando…</span></div>
          <label class="f" style="margin:0">Código del punto<input id="rd-code" placeholder="Escanea el QR o escribe RND-XXXXXX" value="${Suite.esc(preCode)}" autocomplete="off" autocapitalize="characters"></label>
          <div class="rd-match" id="rd-match"></div>
          <label class="f" style="margin:0">Elemento<input id="rd-who" placeholder="Nombre o No. de empleado" value="${Suite.esc(preWho)}"></label>
          <label class="f" style="margin:0">Observaciones (opcional)<input id="rd-obs" maxlength="200"></label>
          <button class="btn btn-primary" id="rd-send" disabled>Registrar punto</button>
        </div>
        <div class="su-tablewrap"><table class="su-table"><thead><tr><th>Fecha</th><th>Punto</th><th>Elemento</th><th>Validación</th></tr></thead><tbody id="rd-list"><tr><td colspan="4" class="su-empty">Cargando…</td></tr></tbody></table></div></div>`;
      q('rd-code').addEventListener('input', refresh);
      q('rd-send').addEventListener('click', enviar);
      try { puntos = await Suite.get('puntos_rondin?activo=eq.true&select=*&order=nombre.asc&limit=2000'); }
      catch (e) { q('rd-match').textContent = 'No se pudieron cargar los puntos: ' + e.message; }
      if (navigator.geolocation) {
        watchId = navigator.geolocation.watchPosition(p => {
          pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round((p.coords.accuracy || 0) * 100) / 100 };
          const e = q('rd-gps'); if (e) { e.textContent = 'GPS ±' + Math.round(pos.acc) + ' m'; e.className = 'pill ok'; }
          refresh();
        }, () => { const e = q('rd-gps'); if (e) { e.textContent = 'GPS no disponible'; e.className = 'pill warn'; } refresh(); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
      }
      refresh(); loadRecent();
    },
    async unmount() { if (watchId != null) navigator.geolocation.clearWatch(watchId); watchId = null; cleanups.splice(0).forEach(f => f()); root = null; }
  });
})();
