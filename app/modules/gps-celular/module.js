/* ==========================================================
   Módulo: Transmisor GPS celular (id: gps_celular)
   Convierte el navegador del celular en rastreador. Público (funciona en movil.html?m=gps_celular).
   - Envía cada 3, 5 o 10 s con getCurrentPosition (alta precisión).
   - Si falla el envío, guarda las posiciones en cola (máx. 500) y las manda juntas al recuperar señal.
   - Pide mantener la pantalla encendida (Wake Lock) cuando el navegador lo permite.
   ========================================================== */
(function () {
  let root, timer = null, running = false, queue = [], sent = 0, errs = 0, wake = null, ctxRef = null, cleanups = [];
  const LS = 'aegis_gps_celular_v1';

  const set = (id, v) => { const e = root?.querySelector('#' + id); if (e) e.textContent = v; };
  const pref = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (_e) { return {}; } };

  async function flush() {
    if (!queue.length) return true;
    const batch = queue.slice();
    try { await Suite.post('posiciones_gps', batch); queue = queue.slice(batch.length); sent += batch.length; return true; }
    catch (e) { errs++; set('gc-err', 'Sin conexión con el servidor: ' + queue.length + ' en cola'); return false; }
  }

  function tick(uid, sec) {
    if (!running) return;
    const next = () => { if (running) timer = setTimeout(() => tick(uid, sec), sec * 1000); };
    navigator.geolocation.getCurrentPosition(async pos => {
      const c = pos.coords;
      queue.push({
        unidad_id: uid, lat: c.latitude, lng: c.longitude,
        velocidad: c.speed != null && !isNaN(c.speed) ? Math.round(c.speed * 3.6 * 100) / 100 : null,
        rumbo: c.heading != null && !isNaN(c.heading) ? Math.round(c.heading * 100) / 100 : null,
        precision_m: Math.round((c.accuracy || 0) * 100) / 100, fuente: 'celular', registrado_en: new Date(pos.timestamp || Date.now()).toISOString()
      });
      if (queue.length > 500) queue.splice(0, queue.length - 500);
      set('gc-acc', '±' + Math.round(c.accuracy || 0) + ' m');
      const ok = await flush();
      if (ok) set('gc-err', '');
      set('gc-sent', sent); set('gc-queue', queue.length); set('gc-last', Suite.mxTimeHMS());
      next();
    }, err => {
      errs++; set('gc-err', err.code === 1 ? 'Permiso de ubicación denegado. Actívalo en el navegador.' : err.code === 2 ? 'GPS sin señal.' : 'Tiempo de espera del GPS agotado.');
      if (err.code === 1) { stop(); return; }
      next();
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: Math.max(sec * 1000, 10000) });
  }

  async function start() {
    const uid = root.querySelector('#gc-unit').value, sec = Number(root.querySelector('#gc-int').value);
    if (!uid) return Suite.toast('Selecciona la unidad que vas a transmitir.', 'warn');
    if (!navigator.geolocation) return Suite.toast('Este navegador no soporta geolocalización.', 'error');
    localStorage.setItem(LS, JSON.stringify({ uid, sec }));
    running = true; sent = 0; errs = 0;
    root.querySelector('#gc-start').classList.add('hidden'); root.querySelector('#gc-stop').classList.remove('hidden');
    root.querySelector('#gc-unit').disabled = true; root.querySelector('#gc-int').disabled = true;
    set('gc-state', '● Transmitiendo'); root.querySelector('#gc-state').className = 'pill ok';
    try { if (navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); set('gc-wake', 'Pantalla activa'); } else set('gc-wake', 'No disponible: mantén la pantalla encendida'); }
    catch (_e) { set('gc-wake', 'No disponible: mantén la pantalla encendida'); }
    tick(uid, sec);
  }
  async function stop() {
    running = false; clearTimeout(timer); timer = null;
    try { await wake?.release(); } catch (_e) {} wake = null;
    if (!root) return;
    await flush();
    root.querySelector('#gc-start').classList.remove('hidden'); root.querySelector('#gc-stop').classList.add('hidden');
    root.querySelector('#gc-unit').disabled = false; root.querySelector('#gc-int').disabled = false;
    set('gc-state', 'Detenido'); root.querySelector('#gc-state').className = 'pill'; set('gc-wake', '');
  }

  Suite.register('gps_celular', {
    async mount(container, ctx) {
      root = container; ctxRef = ctx; queue = []; sent = 0; errs = 0;
      const head = ctx.standalone ? `<div class="pl-head"><img src="../assets/img/logo-horizontal.png" alt="AEGIS"><div style="text-align:right"><small>Transmisor GPS</small></div></div>` : '';
      container.innerHTML = `<div class="gps-hero">${head}
        <div class="pl-card">
          <div class="pl-row"><h2>Transmisor GPS del celular</h2><span class="pill" id="gc-state">Detenido</span></div>
          <label class="f" style="margin:0">Unidad<select id="gc-unit"><option value="">Cargando…</option></select></label>
          <label class="f" style="margin:0">Intervalo de envío<select id="gc-int">${Suite.gpsCfg().intervalos.map(s => `<option value="${s}">${s} segundos</option>`).join('')}</select></label>
          <button class="btn btn-primary" id="gc-start">▶ Iniciar transmisión</button>
          <button class="btn danger hidden" id="gc-stop">■ Detener</button>
          <div class="gps-stats">
            <div class="kpi"><small>Envíos</small><b id="gc-sent" class="gps-big" style="font-size:1.6rem">0</b></div>
            <div class="kpi"><small>Precisión</small><b id="gc-acc" style="font-size:1.3rem">—</b></div>
            <div class="kpi"><small>Último envío</small><b id="gc-last" style="font-size:1.1rem;font-family:var(--mono)">—</b></div>
            <div class="kpi"><small>En cola</small><b id="gc-queue" style="font-size:1.3rem">0</b></div>
          </div>
          <p id="gc-err" style="color:var(--warn);font-size:.8rem;margin:0;min-height:1.2em"></p>
          <small id="gc-wake" style="color:var(--steel-500)"></small>
          <small style="color:var(--steel-500)">Deja esta pantalla abierta y en primer plano mientras transmites. Algunos teléfonos pausan el GPS con la pantalla apagada.</small>
        </div></div>`;
      container.querySelector('#gc-start').addEventListener('click', start);
      container.querySelector('#gc-stop').addEventListener('click', stop);
      try {
        const us = await Suite.get('unidades_rastreo?activo=eq.true&origen_gps=eq.celular&select=id,nombre,placa_o_folio&order=nombre.asc&limit=1000');
        const p = pref();
        container.querySelector('#gc-unit').innerHTML = '<option value="">— Selecciona —</option>' + us.map(u => `<option value="${u.id}" ${u.id === p.uid ? 'selected' : ''}>${Suite.esc(u.nombre)}</option>`).join('');
        if (p.sec) container.querySelector('#gc-int').value = String(p.sec);
        if (!us.length) set('gc-err', 'No hay unidades de tipo "celular" activas. Crea una en Unidades y dispositivos.');
      } catch (e) { set('gc-err', 'No se pudieron cargar las unidades: ' + e.message); }
      const onVis = async () => { if (running && document.visibilityState === 'visible' && !wake && navigator.wakeLock) { try { wake = await navigator.wakeLock.request('screen'); } catch (_e) {} } };
      document.addEventListener('visibilitychange', onVis); cleanups.push(() => document.removeEventListener('visibilitychange', onVis));
    },
    async unmount() { running = false; clearTimeout(timer); try { await wake?.release(); } catch (_e) {} wake = null; cleanups.splice(0).forEach(f => f()); root = null; }
  });
})();
