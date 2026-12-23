/* Módulo: Unidades y dispositivos (id: gps_unidades) — alta de vehículos/personas y equipos GPS */
(function () {
  let root, units = [], devs = [];
  const MODELOS = { 'TK303F': 'gps103', 'GT06': 'gt06', 'Teltonika FMB920': 'teltonika', 'Celular': 'osmand' };
  const uName = id => units.find(u => u.id === id)?.nombre || '— sin unidad —';

  async function load() {
    [units, devs] = await Promise.all([
      Suite.get('unidades_rastreo?select=*&order=creado_en.desc&limit=2000'),
      Suite.get('dispositivos_gps?select=*&order=creado_en.desc&limit=2000')
    ]);
    draw();
  }

  function draw() {
    root.querySelector('#gu-unit-sel').innerHTML = '<option value="">— Selecciona —</option>' + units.map(u => `<option value="${u.id}">${Suite.esc(u.nombre)} (${u.origen_gps})</option>`).join('');
    root.querySelector('#gu-units').innerHTML = units.length ? units.map(u => `
      <tr><td><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${Suite.esc(u.color_hex)};margin-right:.5rem"></span><b style="color:#fff">${Suite.esc(u.nombre)}</b></td>
      <td>${u.tipo === 'persona' ? '🧍 Persona' : '🚚 Vehículo'}</td><td>${Suite.esc(u.placa_o_folio || '—')}</td><td>${Suite.esc(u.servicio || '—')}</td>
      <td><span class="pill">${u.origen_gps === 'celular' ? '📱 Celular' : '📡 Físico'}</span></td>
      <td><label class="su-switch"><input type="checkbox" data-uact="${u.id}" ${u.activo ? 'checked' : ''}><span></span></label></td></tr>`).join('')
      : '<tr><td colspan="6" class="su-empty">Aún no hay unidades.</td></tr>';
    root.querySelector('#gu-devs').innerHTML = devs.length ? devs.map(d => `
      <tr><td style="font-family:var(--mono);color:#fff">${Suite.esc(d.imei_o_device_id)}</td><td>${Suite.esc(uName(d.unidad_id))}</td>
      <td>${Suite.esc(d.modelo || '—')}</td><td>${Suite.esc(d.protocolo || '—')}</td><td>${d.intervalo_seg} s</td>
      <td><select data-dest="${d.id}">${['activo', 'inactivo', 'mantenimiento'].map(e => `<option ${e === d.estado ? 'selected' : ''}>${e}</option>`).join('')}</select></td>
      <td>${d.ultima_conexion ? Suite.ago(d.ultima_conexion) : '<small>nunca</small>'}</td>
      <td><button class="btn btn-ghost" data-ddel="${d.id}" style="padding:.3em .7em;font-size:.72rem">Eliminar</button></td></tr>`).join('')
      : '<tr><td colspan="8" class="su-empty">Aún no hay dispositivos vinculados.</td></tr>';
    root.querySelectorAll('[data-uact]').forEach(c => c.addEventListener('change', async () => {
      try { await Suite.patch(`unidades_rastreo?id=eq.${c.dataset.uact}`, { activo: c.checked }); Suite.toast(c.checked ? 'Unidad activada.' : 'Unidad desactivada (deja de verse en el mapa).', 'success'); }
      catch (e) { Suite.toast('No se pudo actualizar: ' + e.message, 'error'); c.checked = !c.checked; }
    }));
    root.querySelectorAll('[data-dest]').forEach(s => s.addEventListener('change', async () => {
      try { await Suite.patch(`dispositivos_gps?id=eq.${s.dataset.dest}`, { estado: s.value }); Suite.toast('Estado actualizado.', 'success'); }
      catch (e) { Suite.toast('No se pudo actualizar: ' + e.message, 'error'); load(); }
    }));
    root.querySelectorAll('[data-ddel]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm('¿Eliminar este dispositivo? Las posiciones ya guardadas se conservan.')) return;
      try { const r = await Suite.api(`dispositivos_gps?id=eq.${b.dataset.ddel}`, { method: 'DELETE' }); if (!r.ok) throw new Error('HTTP ' + r.status); Suite.toast('Dispositivo eliminado.', 'success'); load(); }
      catch (e) { Suite.toast('No se pudo eliminar: ' + e.message, 'error'); }
    }));
  }

  Suite.register('gps_unidades', {
    async mount(container) {
      root = container;
      container.innerHTML = `
        <div class="grid g2" style="margin-bottom:1rem;align-items:start">
          <form class="card" id="gu-f1"><h3>1. Nueva unidad</h3>
            <label class="f">Nombre<input name="nombre" required placeholder="Ej. Camioneta Supervisión 01"></label>
            <label class="f">Tipo<select name="tipo"><option value="vehiculo">Vehículo</option><option value="persona">Persona</option></select></label>
            <label class="f">Placa o folio<input name="placa" placeholder="ABC-123-D"></label>
            <label class="f">Servicio<input name="servicio" placeholder="Ej. Planta Sur"></label>
            <label class="f">Origen del GPS<select name="origen"><option value="fisico">Equipo físico (tracker)</option><option value="celular">Celular (navegador)</option></select></label>
            <label class="f">Color en el mapa<input name="color" type="color" value="#00d4ff" style="height:44px;padding:.2em"></label>
            <button class="btn btn-primary" style="width:100%">Crear unidad</button></form>
          <form class="card" id="gu-f2"><h3>2. Vincular dispositivo</h3>
            <label class="f">Unidad<select name="unidad" id="gu-unit-sel" required></select></label>
            <label class="f">IMEI o ID del dispositivo<input name="imei" required placeholder="IMEI de 15 dígitos o un ID para celular"></label>
            <label class="f">Modelo<select name="modelo" id="gu-modelo">${Object.keys(MODELOS).map(m => `<option>${m}</option>`).join('')}</select></label>
            <label class="f">Protocolo<select name="protocolo" id="gu-proto">${[...new Set(Object.values(MODELOS))].map(p => `<option>${p}</option>`).join('')}</select></label>
            <label class="f">Intervalo de envío (segundos)<input name="intervalo" type="number" min="1" max="3600" value="10"></label>
            <label class="f">Teléfono de la SIM (opcional)<input name="sim" placeholder="10 dígitos"></label>
            <button class="btn btn-primary" style="width:100%">Vincular dispositivo</button></form>
        </div>
        <h3>Unidades</h3><div class="su-tablewrap" style="margin-bottom:1.5rem"><table class="su-table"><thead><tr><th>Nombre</th><th>Tipo</th><th>Placa/folio</th><th>Servicio</th><th>Origen</th><th>Activa</th></tr></thead><tbody id="gu-units"></tbody></table></div>
        <h3>Dispositivos GPS</h3><div class="su-tablewrap"><table class="su-table"><thead><tr><th>IMEI / ID</th><th>Unidad</th><th>Modelo</th><th>Protocolo</th><th>Intervalo</th><th>Estado</th><th>Última conexión</th><th></th></tr></thead><tbody id="gu-devs"></tbody></table></div>`;
      container.querySelector('#gu-modelo').addEventListener('change', e => { container.querySelector('#gu-proto').value = MODELOS[e.target.value]; });
      container.querySelector('#gu-f1').addEventListener('submit', async e => {
        e.preventDefault(); const f = new FormData(e.target);
        try {
          await Suite.post('unidades_rastreo', { nombre: f.get('nombre').trim(), tipo: f.get('tipo'), placa_o_folio: f.get('placa').trim() || null, servicio: f.get('servicio').trim() || null, origen_gps: f.get('origen'), color_hex: f.get('color') });
          e.target.reset(); Suite.toast('Unidad creada.', 'success'); load();
        } catch (er) { Suite.toast('No se pudo crear: ' + er.message, 'error'); }
      });
      container.querySelector('#gu-f2').addEventListener('submit', async e => {
        e.preventDefault(); const f = new FormData(e.target);
        try {
          await Suite.post('dispositivos_gps', { unidad_id: f.get('unidad'), imei_o_device_id: f.get('imei').trim(), modelo: f.get('modelo'), protocolo: f.get('protocolo'), intervalo_seg: Number(f.get('intervalo')) || 10, telefono_sim: f.get('sim').trim() || null });
          e.target.reset(); Suite.toast('Dispositivo vinculado.', 'success'); load();
        } catch (er) { Suite.toast(/23505|duplicate/i.test(er.message) ? 'Ese IMEI/ID ya está registrado.' : 'No se pudo vincular: ' + er.message, 'error'); }
      });
      try { await load(); } catch (e) { Suite.toast('No se pudieron cargar los datos: ' + e.message, 'error'); }
    },
    async unmount() { root = null; }
  });
})();
