/* Módulo: Histórico de recorridos (id: gps_historial) — ruta de una unidad por rango de fechas */
(function () {
  let map, root, layer;
  const pad = n => String(n).padStart(2, '0');
  const toLocalInput = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

  function clear() {
    if (layer) { layer.clearLayers(); }
    root.querySelector('#gh-stats').innerHTML = '';
    root.querySelector('#gh-msg').textContent = 'Elige una unidad y un rango, y pulsa Consultar.';
  }

  async function consultar() {
    const uid = root.querySelector('#gh-unit').value;
    const d = new Date(root.querySelector('#gh-from').value), h = new Date(root.querySelector('#gh-to').value);
    if (!uid) return Suite.toast('Selecciona una unidad.', 'warn');
    if (isNaN(d) || isNaN(h) || d >= h) return Suite.toast('Revisa el rango: "Desde" debe ser anterior a "Hasta".', 'warn');
    const btn = root.querySelector('#gh-go'); btn.disabled = true; btn.textContent = 'Consultando…';
    try {
      const cap = 20000;
      const rows = await Suite.getAll(`posiciones_gps?unidad_id=eq.${uid}&registrado_en=gte.${encodeURIComponent(d.toISOString())}&registrado_en=lte.${encodeURIComponent(h.toISOString())}&select=lat,lng,velocidad,registrado_en&order=registrado_en.asc`, { cap });
      layer.clearLayers();
      if (!rows.length) { root.querySelector('#gh-stats').innerHTML = ''; root.querySelector('#gh-msg').textContent = 'Sin posiciones en ese rango.'; return; }
      const pts = rows.map(r => [r.lat, r.lng]);
      L.polyline(pts, { color: '#f5c542', weight: 4, opacity: .95 }).addTo(layer);
      L.circleMarker(pts[0], { radius: 8, color: '#fff', weight: 2, fillColor: '#34d399', fillOpacity: 1 }).bindPopup('<b>Inicio</b><br>' + new Date(rows[0].registrado_en).toLocaleString('es-MX')).addTo(layer);
      L.circleMarker(pts[pts.length - 1], { radius: 8, color: '#fff', weight: 2, fillColor: '#fb7185', fillOpacity: 1 }).bindPopup('<b>Fin</b><br>' + new Date(rows[rows.length - 1].registrado_en).toLocaleString('es-MX')).addTo(layer);
      map.fitBounds(pts, { padding: [40, 40] });
      let dist = 0; for (let i = 1; i < pts.length; i++) dist += Suite.haversine(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
      const vmax = rows.reduce((m, r) => Math.max(m, Number(r.velocidad) || 0), 0);
      const dur = (new Date(rows[rows.length - 1].registrado_en) - new Date(rows[0].registrado_en)) / 60000;
      const kpi = (l, v) => `<div class="kpi"><small>${l}</small><b style="font-size:1.4rem">${v}</b></div>`;
      root.querySelector('#gh-stats').innerHTML = kpi('Puntos', rows.length.toLocaleString('es-MX')) + kpi('Distancia', (dist / 1000).toFixed(2) + ' km') + kpi('Vel. máx.', Math.round(vmax) + ' km/h') + kpi('Duración', dur >= 60 ? (dur / 60).toFixed(1) + ' h' : Math.round(dur) + ' min');
      root.querySelector('#gh-msg').textContent = rows.length >= cap ? `Se muestran los primeros ${cap.toLocaleString('es-MX')} puntos; acota el rango para ver todo.` : '';
    } catch (e) { Suite.toast('No se pudo consultar el histórico: ' + e.message, 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Consultar'; }
  }

  Suite.register('gps_historial', {
    async mount(container) {
      root = container;
      const now = new Date(), start = new Date(now); start.setHours(0, 0, 0, 0);
      container.innerHTML = `
        <div class="card" style="margin-bottom:1rem">
          <div class="gps-form">
            <label class="f">Unidad<select id="gh-unit"><option value="">Cargando…</option></select></label>
            <label class="f">Desde<input type="datetime-local" id="gh-from" value="${toLocalInput(start)}"></label>
            <label class="f">Hasta<input type="datetime-local" id="gh-to" value="${toLocalInput(now)}"></label>
            <div style="display:flex;gap:.5rem;margin-bottom:1rem"><button class="btn btn-primary" id="gh-go">Consultar</button><button class="btn btn-ghost" id="gh-clear">Limpiar</button></div>
          </div>
          <div class="gps-stats" id="gh-stats"></div>
          <small id="gh-msg" style="color:var(--steel-500)"></small>
        </div>
        <div class="gps-map" id="gh-map" style="height:calc(100vh - 340px);min-height:380px"></div>`;
      await Suite.loadLeaflet();
      const cfg = Suite.gpsCfg();
      map = L.map(container.querySelector('#gh-map')).setView(cfg.mapCenter, cfg.mapZoom);
      L.tileLayer(cfg.tileUrl, { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
      layer = L.layerGroup().addTo(map);
      setTimeout(() => map && map.invalidateSize(), 150);
      container.querySelector('#gh-go').addEventListener('click', consultar);
      container.querySelector('#gh-clear').addEventListener('click', clear);
      try {
        const us = await Suite.get('unidades_rastreo?select=id,nombre,placa_o_folio&order=nombre.asc&limit=1000');
        container.querySelector('#gh-unit').innerHTML = '<option value="">— Selecciona —</option>' + us.map(u => `<option value="${u.id}">${Suite.esc(u.nombre)}${u.placa_o_folio ? ' · ' + Suite.esc(u.placa_o_folio) : ''}</option>`).join('');
      } catch (e) { Suite.toast('No se pudieron cargar las unidades.', 'error'); }
      clear();
    },
    async unmount() { if (map) { map.remove(); map = null; } layer = null; root = null; }
  });
})();
