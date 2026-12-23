/* Módulo: Puntos de rondín (id: rondines_puntos) — alta de puntos, coordenadas y etiquetas QR imprimibles */
(function () {
  let root, rows = [];
  const gen = () => 'RND-' + Array.from(crypto.getRandomValues(new Uint8Array(4))).map(b => b.toString(36).padStart(2, '0')).join('').slice(0, 6).toUpperCase();
  const urlFor = code => new URL('movil.html', location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '')).href + '?m=rondines&c=' + encodeURIComponent(code);

  async function load() {
    rows = await Suite.get('puntos_rondin?select=*&order=creado_en.desc&limit=2000');
    const tb = root.querySelector('#rp-body');
    tb.innerHTML = rows.length ? rows.map(p => `<tr>
      <td><input type="checkbox" data-sel="${p.id}"></td>
      <td style="font-family:var(--mono);color:#fff">${Suite.esc(p.codigo)}</td><td>${Suite.esc(p.nombre)}</td><td>${Suite.esc(p.servicio || '—')}</td>
      <td>${p.lat != null ? p.lat.toFixed(5) + ', ' + p.lng.toFixed(5) : '<small>sin coordenadas</small>'}</td><td>${p.radio_m} m</td>
      <td><label class="su-switch"><input type="checkbox" data-act="${p.id}" ${p.activo ? 'checked' : ''}><span></span></label></td>
      <td><button class="btn btn-ghost" data-del="${p.id}" style="padding:.3em .7em;font-size:.72rem">Eliminar</button></td></tr>`).join('')
      : '<tr><td colspan="8" class="su-empty">Aún no hay puntos.</td></tr>';
    tb.querySelectorAll('[data-act]').forEach(c => c.addEventListener('change', async () => {
      try { await Suite.patch(`puntos_rondin?id=eq.${c.dataset.act}`, { activo: c.checked }); } catch (e) { Suite.toast('Error: ' + e.message, 'error'); c.checked = !c.checked; }
    }));
    tb.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm('¿Eliminar este punto? Los registros históricos se conservan.')) return;
      try { const r = await Suite.api(`puntos_rondin?id=eq.${b.dataset.del}`, { method: 'DELETE' }); if (!r.ok) throw new Error('HTTP ' + r.status); load(); } catch (e) { Suite.toast('Error: ' + e.message, 'error'); }
    }));
  }

  async function imprimir() {
    const sel = [...root.querySelectorAll('[data-sel]:checked')].map(c => rows.find(r => r.id === c.dataset.sel)).filter(Boolean);
    const list = sel.length ? sel : rows.filter(r => r.activo);
    if (!list.length) return Suite.toast('No hay puntos para imprimir.', 'warn');
    await Suite.loadScript('vendor/qrcode/qrcode.js');
    const labels = list.map(p => {
      const qr = window.qrcode(0, 'M'); qr.addData(urlFor(p.codigo)); qr.make();
      return `<div class="l">${qr.createSvgTag(6, 0)}<b>${Suite.esc(p.nombre)}</b><span>${Suite.esc(p.codigo)}</span>${p.servicio ? '<i>' + Suite.esc(p.servicio) + '</i>' : ''}</div>`;
    }).join('');
    const w = window.open('', '_blank');
    if (!w) return Suite.toast('Permite las ventanas emergentes para imprimir.', 'warn');
    w.document.write(`<!doctype html><meta charset="utf-8"><title>Etiquetas de rondín</title><style>
      body{font-family:Arial,sans-serif;margin:12mm}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:8mm}
      .l{border:1.5px solid #0a254d;border-radius:8px;padding:6mm;text-align:center;break-inside:avoid}
      .l svg{width:42mm;height:42mm}.l b{display:block;margin-top:3mm;color:#0a254d}.l span{font-family:monospace;font-size:12px}.l i{display:block;font-size:11px;color:#555}
      @media print{body{margin:6mm}}</style><div class="g">${labels}</div><script>setTimeout(()=>print(),300)<\/script>`);
    w.document.close();
  }

  Suite.register('rondines_puntos', {
    async mount(container) {
      root = container;
      container.innerHTML = `
        <form class="card" id="rp-form" style="margin-bottom:1.2rem"><h3>Nuevo punto de rondín</h3>
          <div class="gps-form">
            <label class="f">Código<input name="codigo" required value="${gen()}"></label>
            <label class="f">Nombre del punto<input name="nombre" required placeholder="Ej. Puerta norte"></label>
            <label class="f">Servicio<input name="servicio" placeholder="Ej. Planta Sur"></label>
            <label class="f">Latitud<input name="lat" type="number" step="any"></label>
            <label class="f">Longitud<input name="lng" type="number" step="any"></label>
            <label class="f">Radio (m)<input name="radio" type="number" min="1" value="30"></label>
          </div>
          <div style="display:flex;gap:.6rem;flex-wrap:wrap"><button type="button" class="btn btn-ghost" id="rp-gps">📍 Usar mi ubicación</button><button class="btn btn-primary">Guardar punto</button></div>
        </form>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.6rem;gap:.6rem;flex-wrap:wrap"><h3 style="margin:0">Puntos</h3><button class="btn btn-ghost" id="rp-print">🖨️ Imprimir etiquetas QR</button></div>
        <small style="color:var(--steel-500)">Marca puntos para imprimir solo esos; sin marcar imprime todos los activos. El QR abre el rondín con el código prellenado.</small>
        <div class="su-tablewrap" style="margin-top:.6rem"><table class="su-table"><thead><tr><th></th><th>Código</th><th>Nombre</th><th>Servicio</th><th>Coordenadas</th><th>Radio</th><th>Activo</th><th></th></tr></thead><tbody id="rp-body"></tbody></table></div>`;
      const f = container.querySelector('#rp-form');
      container.querySelector('#rp-gps').addEventListener('click', () => {
        if (!navigator.geolocation) return Suite.toast('Sin geolocalización.', 'error');
        navigator.geolocation.getCurrentPosition(p => { f.lat.value = p.coords.latitude.toFixed(6); f.lng.value = p.coords.longitude.toFixed(6); Suite.toast('Ubicación capturada (±' + Math.round(p.coords.accuracy) + ' m).', 'success'); }, () => Suite.toast('No se pudo obtener la ubicación.', 'error'), { enableHighAccuracy: true, timeout: 20000 });
      });
      f.addEventListener('submit', async e => {
        e.preventDefault();
        const lat = f.lat.value === '' ? null : Number(f.lat.value), lng = f.lng.value === '' ? null : Number(f.lng.value);
        if ((lat == null) !== (lng == null)) return Suite.toast('Captura latitud y longitud juntas.', 'warn');
        try {
          await Suite.post('puntos_rondin', { codigo: f.codigo.value.trim(), nombre: f.nombre.value.trim(), servicio: f.servicio.value.trim() || null, lat, lng, radio_m: Number(f.radio.value) || 30 });
          f.reset(); f.codigo.value = gen(); Suite.toast('Punto guardado.', 'success'); load();
        } catch (er) { Suite.toast(/23505|duplicate/i.test(er.message) ? 'Ese código ya existe.' : 'No se pudo guardar: ' + er.message, 'error'); }
      });
      container.querySelector('#rp-print').addEventListener('click', imprimir);
      try { await load(); } catch (e) { Suite.toast('No se pudieron cargar los puntos: ' + e.message, 'error'); }
    },
    async unmount() { root = null; }
  });
})();
