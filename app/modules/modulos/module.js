/* Módulo: Módulos y licencias (id: modulos) — solo usuarios con permiso de administración */
Suite.register('modulos', {
  async mount(container) {
    const C = Suite.client, M = Suite.manifest;
    const draw = () => {
      const on = [...Suite.licensed];
      container.innerHTML = `
      <div class="card" style="margin-bottom:1rem"><span class="pill">Cliente</span>
        <h3 style="margin:.6rem 0 .2rem">${Suite.esc(C.nombre)}</h3>
        <p style="margin:0">ID: <code>${Suite.esc(C.id)}</code> · Fuente de licencias: <b>${Suite.esc(Suite.env.licenseSource)}</b> · Geocerca: <b>${Suite.esc(C.politicas?.geofence || 'off')}</b></p></div>
      <div class="su-tablewrap"><table class="su-table"><thead><tr><th></th><th>Módulo</th><th>Estado</th><th>Permiso</th><th style="text-align:right">Activo</th></tr></thead><tbody>
      ${M.slice().sort((a, b) => a.order - b.order).map(m => {
        const avail = m.status === 'available', lic = Suite.licensed.has(m.id);
        return `<tr><td style="font-size:1.4rem">${m.icon}</td>
          <td><b style="color:#fff">${Suite.esc(m.name)}</b><br><small>${Suite.esc(m.description || '')}</small></td>
          <td>${!avail ? '<span class="pill warn">Roadmap</span>' : lic ? '<span class="pill ok">Contratado</span>' : '<span class="pill">Disponible</span>'}</td>
          <td><small>${Suite.esc(m.permission || 'cualquier usuario')}</small></td>
          <td style="text-align:right">${avail ? `<label class="su-switch"><input type="checkbox" data-m="${m.id}" ${lic ? 'checked' : ''} ${m.id === 'modulos' ? 'disabled' : ''}><span></span></label>` : '—'}</td></tr>`;
      }).join('')}</tbody></table></div>
      <div class="grid g2" style="margin-top:1rem">
        <div class="card"><h3>Licencia de este cliente (config/client.js)</h3><div class="su-code">modulos: ${Suite.esc(JSON.stringify(on))}</div>
          <p style="margin-top:.8rem;font-size:.85rem">Copia esta lista a <code>config/client.js</code> del despliegue del cliente para dejarla permanente.</p></div>
        <div class="card"><h3>Cambios locales</h3><p style="font-size:.85rem">Los interruptores guardan una vista previa <b>solo en este navegador</b> (útil para demos). Con <code>licenseSource: 'supabase'</code> la licencia real vive en la tabla <code>suite_licenses</code>.</p>
          <button class="btn btn-ghost" id="md-reset">Restablecer a la licencia original</button></div></div>`;
      container.querySelectorAll('[data-m]').forEach(i => i.addEventListener('change', async () => {
        if (!Suite.env.allowLocalOverrides) { Suite.toast('Los cambios locales están deshabilitados en este despliegue.', 'warn'); i.checked = !i.checked; return; }
        Suite.setOverride(i.dataset.m, i.checked); await Suite.loadLicense();
        Suite.toast('Vista previa actualizada. Recarga para ver el menú.', 'success'); draw();
      }));
      container.querySelector('#md-reset').addEventListener('click', async () => { Suite.clearOverrides(); await Suite.loadLicense(); Suite.toast('Licencia restablecida.', 'success'); draw(); });
    };
    draw();
  },
  async unmount() {}
});
