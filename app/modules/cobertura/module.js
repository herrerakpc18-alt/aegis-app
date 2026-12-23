/* Módulo: Cobertura diaria (id: cobertura) — plantilla (pcg_estado_fuerza) contra pases de hoy */
(function () {
  let timer = null, root = null;
  async function load() {
    try {
      const [roster, logs] = await Promise.all([Suite.data.roster(), Suite.data.today(5000)]);
      const present = new Set(logs.map(l => Suite.cleanNo(l.no_empl)));
      const by = new Map();
      roster.forEach(r => {
        const s = (r.servicio || 'SIN SERVICIO').trim().toUpperCase();
        const o = by.get(s) || { total: 0, ok: 0 }; o.total++; if (present.has(Suite.cleanNo(r.no_empl))) o.ok++; by.set(s, o);
      });
      const arr = [...by.entries()].map(([s, o]) => ({ s, ...o, pct: o.total ? Math.round(o.ok / o.total * 100) : 0 })).sort((a, b) => a.pct - b.pct);
      const T = arr.reduce((a, x) => a + x.total, 0), K = arr.reduce((a, x) => a + x.ok, 0);
      root.querySelector('#cv-kpis').innerHTML = [
        ['Plantilla', T, ''], ['Con asistencia', K, 'ok'], ['Sin asistencia', T - K, 'warn'], ['Cumplimiento', (T ? Math.round(K / T * 100) : 0) + '%', '']
      ].map(([l, v, c]) => `<div class="kpi"><small>${l}</small><b ${c === 'warn' ? 'style="color:var(--warn)"' : ''}>${v}</b></div>`).join('');
      root.querySelector('#cv-body').innerHTML = arr.map(x => `
        <tr><td><b style="color:#fff">${Suite.esc(x.s)}</b></td><td>${x.total}</td><td>${x.ok}</td>
        <td style="min-width:180px"><div class="bar-row" style="grid-template-columns:1fr 44px"><div class="track"><div class="fill" style="width:${x.pct}%;${x.pct < 60 ? 'background:var(--warn)' : ''}"></div></div><span>${x.pct}%</span></div></td></tr>`).join('')
        || '<tr><td colspan="4" class="su-empty">Sin plantilla cargada.</td></tr>';
      root.querySelector('#cv-upd').textContent = 'Actualizado ' + Suite.mxTimeHMS();
    } catch (e) { root.querySelector('#cv-upd').textContent = 'Sin conexión con la base de datos'; }
  }
  Suite.register('cobertura', {
    async mount(container) {
      root = container;
      container.innerHTML = `<div class="kpis" id="cv-kpis"></div>
        <div class="su-toolbar"><span class="pill" id="cv-upd">Cargando…</span><small>Servicios ordenados del menor al mayor cumplimiento.</small></div>
        <div class="su-tablewrap"><table class="su-table"><thead><tr><th>Servicio</th><th>Plantilla</th><th>Con asistencia</th><th>Cobertura</th></tr></thead><tbody id="cv-body"></tbody></table></div>`;
      await load(); timer = setInterval(load, 30000);
    },
    async unmount() { clearInterval(timer); timer = null; root = null; }
  });
})();
