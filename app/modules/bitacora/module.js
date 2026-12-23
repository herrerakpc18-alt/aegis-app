/* Módulo: Bitácora en vivo (id: bitacora) — nativo, lee pcg_attendance_logs */
(function () {
  let timer = null, bc = null, rows = [], root = null;

  function draw() {
    const q = root.querySelector('#bt-q').value.trim().toLowerCase();
    const sv = root.querySelector('#bt-svc').value, mv = root.querySelector('#bt-mov').value;
    const list = rows.filter(r =>
      (!sv || r.servicio === sv) && (!mv || r.movimiento === mv) &&
      (!q || `${r.nombre_completo} ${r.no_empl} ${r.servicio}`.toLowerCase().includes(q)));
    const uniq = new Set(rows.map(r => r.no_empl)).size;
    const by = m => rows.filter(r => r.movimiento === m).length;
    root.querySelector('#bt-kpis').innerHTML = [
      ['Pases hoy', rows.length], ['Elementos únicos', uniq], ['Entradas', by('Entrada')], ['Salidas', by('Salida')]
    ].map(([l, v]) => `<div class="kpi"><small>${l}</small><b>${v}</b></div>`).join('');
    root.querySelector('#bt-body').innerHTML = list.length ? list.map(r => `
      <tr><td style="font-family:var(--mono);color:#fff">${Suite.esc(String(r.hora || '').slice(0, 8))}</td>
      <td><b style="color:#fff">${Suite.esc(r.nombre_completo)}</b><br><small>${Suite.esc(r.no_empl)}</small></td>
      <td>${Suite.esc(r.servicio)}</td><td><span class="pill">${Suite.esc(r.movimiento)}</span></td>
      <td>${/GEO:FUERA/.test(r.observaciones || '') ? '<span class="pill warn">Fuera de área</span>' : /GEO:DENTRO/.test(r.observaciones || '') ? '<span class="pill ok">En área</span>' : '<small>—</small>'}</td>
      <td><button class="btn btn-ghost" style="padding:.35em .8em;font-size:.75rem" data-id="${Suite.esc(r.registro_id)}">Evidencia</button></td></tr>`).join('')
      : '<tr><td colspan="6" class="su-empty">Sin registros con estos filtros.</td></tr>';
    root.querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', () => evidence(b.dataset.id)));
  }

  async function evidence(id) {
    const r = rows.find(x => x.registro_id === id); const m = document.createElement('div'); m.className = 'su-modal';
    m.innerHTML = `<div class="box"><h3 style="margin:0 0 .3rem">${Suite.esc(r?.nombre_completo)}</h3>
      <p style="font-size:.82rem">${Suite.esc(r?.movimiento)} · ${Suite.esc(r?.servicio)} · ${Suite.esc(r?.hora)}<br>Coordenadas: ${Suite.esc(r?.coordenadas || '—')}<br>${Suite.esc(r?.estatus_biometrico || '')}<br>${Suite.esc(r?.observaciones || '')}</p>
      <div id="ev">Cargando evidencia…</div><button class="btn btn-ghost" style="margin-top:1rem;width:100%">Cerrar</button></div>`;
    m.addEventListener('click', e => { if (e.target === m || e.target.tagName === 'BUTTON') m.remove(); });
    document.body.appendChild(m);
    try {
      const md = await Suite.data.media(id);
      m.querySelector('#ev').innerHTML = (md.foto_url ? `<img src="${Suite.esc(md.foto_url)}" alt="Foto">` : '<p>Sin fotografía adjunta</p>') +
        (md.firma_url ? `<img src="${Suite.esc(md.firma_url)}" alt="Firma">` : '');
    } catch (_e) { m.querySelector('#ev').textContent = 'No se pudo cargar la evidencia.'; }
  }

  async function load() {
    try {
      rows = await Suite.data.today();
      const sel = root.querySelector('#bt-svc'), cur = sel.value;
      const svcs = [...new Set(rows.map(r => r.servicio).filter(Boolean))].sort();
      sel.innerHTML = '<option value="">Todos los servicios</option>' + svcs.map(s => `<option ${s === cur ? 'selected' : ''}>${Suite.esc(s)}</option>`).join('');
      root.querySelector('#bt-upd').textContent = 'Actualizado ' + Suite.mxTimeHMS();
      draw();
    } catch (e) { root.querySelector('#bt-upd').textContent = 'Sin conexión con la base de datos'; }
  }

  Suite.register('bitacora', {
    async mount(container) {
      root = container;
      container.innerHTML = `
        <div class="kpis" id="bt-kpis"></div>
        <div class="su-toolbar">
          <input id="bt-q" placeholder="Buscar nombre, número o servicio" style="flex:1;min-width:200px" />
          <select id="bt-svc"></select>
          <select id="bt-mov"><option value="">Todos los movimientos</option><option>Entrada</option><option>Permanencia 1</option><option>Permanencia 2</option><option>Salida</option></select>
          <span class="pill" id="bt-upd">Cargando…</span>
        </div>
        <div class="su-tablewrap"><table class="su-table"><thead><tr><th>Hora</th><th>Elemento</th><th>Servicio</th><th>Movimiento</th><th>Ubicación</th><th></th></tr></thead><tbody id="bt-body"></tbody></table></div>`;
      ['#bt-q', '#bt-svc', '#bt-mov'].forEach(s => container.querySelector(s).addEventListener('input', draw));
      await load();
      timer = setInterval(load, 15000);
      try { bc = new BroadcastChannel('aegis_attendance_live'); bc.onmessage = load; } catch (_e) {}
    },
    async unmount() { clearInterval(timer); timer = null; if (bc) { bc.close(); bc = null; } rows = []; root = null; }
  });
})();
