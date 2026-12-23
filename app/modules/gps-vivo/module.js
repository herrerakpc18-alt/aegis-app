/* ==========================================================
   Módulo: GPS en vivo (id: gps_vivo)
   Mapa Leaflet + OpenStreetMap. Carga inicial desde v_ultimas_posiciones y
   actualización por Realtime (INSERT en posiciones_gps). Si Realtime no conecta,
   cambia solo a sondeo cada 5 s para no quedarse ciego.
   ========================================================== */
(function () {
  let map, root, channel = null, pollTimer = null, ageTimer = null, fallbackTimer = null;
  let units, markers, trails, lastId, mode, selected;

  const emoji = u => (u.tipo === 'persona' ? '🧍' : '🚚');
  const isStale = u => !u.registrado_en || (Date.now() - new Date(u.registrado_en).getTime()) / 1000 > Suite.gpsCfg().staleSeg;

  function icon(u) {
    return L.divIcon({ className: '', iconSize: [34, 34], iconAnchor: [17, 17], popupAnchor: [0, -18],
      html: `<div class="gps-pin ${isStale(u) ? 'stale' : ''}" style="--c:${Suite.esc(u.color_hex || '#00d4ff')}">${emoji(u)}</div>` });
  }
  function popup(u) {
    return `<b>${Suite.esc(u.nombre)}</b>${u.placa_o_folio ? ' · ' + Suite.esc(u.placa_o_folio) : ''}<br>
      Velocidad: <b>${u.velocidad ?? '—'}</b> km/h${u.ignicion === true ? ' · Ignición ON' : u.ignicion === false ? ' · Ignición OFF' : ''}<br>
      ${Suite.esc(new Date(u.registrado_en).toLocaleString('es-MX', { timeZone: Suite.env.timezone }))} (${Suite.ago(u.registrado_en)})<br>
      Origen: ${u.fuente === 'celular' ? '📱 celular' : '📡 tracker'}${u.precision_m ? ' · ±' + Math.round(u.precision_m) + ' m' : ''}`;
  }

  function setMode(m) {
    mode = m;
    const el = root?.querySelector('#gv-mode'); if (!el) return;
    el.className = 'pill ' + (m === 'rt' ? 'ok' : m === 'poll' ? 'warn' : '');
    el.textContent = m === 'rt' ? '● Tiempo real activo' : m === 'poll' ? '◐ Modo respaldo (cada 5 s)' : 'Conectando…';
  }

  function drawList() {
    const q = root.querySelector('#gv-q').value.trim().toLowerCase();
    const arr = [...units.values()].filter(u => !q || `${u.nombre} ${u.placa_o_folio || ''} ${u.servicio || ''}`.toLowerCase().includes(q))
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
    const online = [...units.values()].filter(u => !isStale(u)).length;
    root.querySelector('#gv-count').textContent = `${online} en línea · ${units.size} con posición`;
    root.querySelector('#gv-list').innerHTML = arr.length ? arr.map(u => `
      <button class="gps-item ${isStale(u) ? 'stale' : ''} ${selected === u.unidad_id ? 'on' : ''}" data-u="${u.unidad_id}" style="--c:${Suite.esc(u.color_hex || '#00d4ff')}">
        <span class="sw"></span><span><b>${emoji(u)} ${Suite.esc(u.nombre)}</b><small>${Suite.esc(u.servicio || u.tipo)} · ${Suite.ago(u.registrado_en)}</small></span>
        <small>${u.velocidad != null ? Math.round(u.velocidad) + ' km/h' : ''}</small></button>`).join('')
      : '<div class="su-empty">Sin unidades con posición todavía.</div>';
    root.querySelectorAll('[data-u]').forEach(b => b.addEventListener('click', () => focusUnit(b.dataset.u)));
  }

  function focusUnit(id) {
    const m = markers.get(id), u = units.get(id); if (!m || !u) return;
    selected = id; map.setView([u.lat, u.lng], Math.max(map.getZoom(), 16)); m.setPopupContent(popup(u)); m.openPopup(); drawList();
  }

  function upsert(u, fromRealtime) {
    const prev = units.get(u.unidad_id);
    units.set(u.unidad_id, u);
    const ll = [u.lat, u.lng];
    let m = markers.get(u.unidad_id);
    if (!m) { m = L.marker(ll, { icon: icon(u) }).addTo(map).bindPopup(popup(u)); markers.set(u.unidad_id, m); }
    else { m.setLatLng(ll); m.setIcon(icon(u)); m.setPopupContent(popup(u)); }
    if (fromRealtime || prev) {
      let t = trails.get(u.unidad_id);
      if (!t) { t = L.polyline([], { color: u.color_hex || '#00d4ff', weight: 3, opacity: .75 }).addTo(map); trails.set(u.unidad_id, t); if (prev) t.addLatLng([prev.lat, prev.lng]); }
      t.addLatLng(ll); const pts = t.getLatLngs(); if (pts.length > 300) t.setLatLngs(pts.slice(-300));
    }
  }

  function onPos(row) {
    if (!row || row.id <= 0) return;
    lastId = Math.max(lastId, row.id);
    const base = units.get(row.unidad_id);
    if (!base) { loadView(false); return; }                       // unidad nueva: recarga la vista
    if (base.registrado_en && new Date(row.registrado_en) < new Date(base.registrado_en)) return;   // llegada fuera de orden
    upsert(Object.assign({}, base, {
      lat: row.lat, lng: row.lng, velocidad: row.velocidad, rumbo: row.rumbo, ignicion: row.ignicion, bateria: row.bateria,
      precision_m: row.precision_m, fuente: row.fuente, registrado_en: row.registrado_en, posicion_id: row.id
    }), true);
    drawList();
  }

  async function loadView(fit) {
    try {
      const rows = await Suite.get('v_ultimas_posiciones?select=*&limit=2000');
      rows.forEach(u => { lastId = Math.max(lastId, Number(u.posicion_id) || 0); upsert(u, false); });
      drawList();
      if (fit && rows.length) fitAll();
    } catch (e) { Suite.toast('No se pudieron cargar las posiciones: ' + e.message, 'error'); }
  }
  function fitAll() {
    const pts = [...units.values()].map(u => [u.lat, u.lng]);
    if (pts.length) map.fitBounds(pts, { padding: [50, 50], maxZoom: 16 });
  }

  async function poll() {
    try {
      const rows = await Suite.get(`posiciones_gps?id=gt.${lastId}&order=id.asc&limit=500`);
      rows.forEach(onPos);
    } catch (_e) { /* reintenta en el siguiente ciclo */ }
  }
  const startPoll = () => { if (!pollTimer) pollTimer = setInterval(poll, 5000); };
  const stopPoll = () => { clearInterval(pollTimer); pollTimer = null; };

  async function subscribe() {
    setMode('connecting');
    fallbackTimer = setTimeout(() => { if (mode !== 'rt') { setMode('poll'); startPoll(); } }, 6000);
    try {
      const sb = await Suite.supabase();
      channel = sb.channel('aegis-gps-vivo')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posiciones_gps' }, p => onPos(p.new))
        .subscribe(status => {
          if (status === 'SUBSCRIBED') { setMode('rt'); stopPoll(); }
          else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(status)) { setMode('poll'); startPoll(); }
        });
    } catch (_e) { setMode('poll'); startPoll(); }
  }

  Suite.register('gps_vivo', {
    async mount(container) {
      root = container; units = new Map(); markers = new Map(); trails = new Map(); lastId = 0; mode = ''; selected = null;
      container.innerHTML = `
        <div class="gps-layout">
          <aside class="gps-side">
            <div class="pl-row"><span class="pill" id="gv-mode">Conectando…</span><button class="btn btn-ghost" id="gv-fit" style="padding:.4em .9em;font-size:.78rem">Ver todas</button></div>
            <small id="gv-count" style="color:var(--steel-500)"></small>
            <div class="su-toolbar" style="margin:0"><input id="gv-q" placeholder="Buscar unidad, placa o servicio" style="width:100%" /></div>
            <div class="gps-list" id="gv-list"></div>
          </aside>
          <div class="gps-map" id="gv-map"></div>
        </div>`;
      await Suite.loadLeaflet();
      const cfg = Suite.gpsCfg();
      map = L.map(container.querySelector('#gv-map'), { zoomControl: true }).setView(cfg.mapCenter, cfg.mapZoom);
      L.tileLayer(cfg.tileUrl, { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
      setTimeout(() => map && map.invalidateSize(), 150);
      container.querySelector('#gv-q').addEventListener('input', drawList);
      container.querySelector('#gv-fit').addEventListener('click', fitAll);
      await loadView(true);
      ageTimer = setInterval(() => { units.forEach((u, id) => { const m = markers.get(id); if (m) m.setIcon(icon(u)); }); drawList(); }, 15000);
      subscribe();
    },
    async unmount() {
      clearTimeout(fallbackTimer); clearInterval(ageTimer); stopPoll();
      try { if (channel) { const sb = await Suite.supabase(); await sb.removeChannel(channel); } } catch (_e) {}
      channel = null; if (map) { map.remove(); map = null; } root = null;
    }
  });
})();
