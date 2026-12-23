/* ==========================================================
   PLANTILLA PARA UN MÓDULO NUEVO  (copia esta carpeta)
   1) Copia modules/_plantilla -> modules/mi-modulo
   2) Cambia 'mi_modulo' por el id del módulo
   3) Agrega la entrada en config/manifest.js (status 'available', entry, permission…)
   4) Actívalo en config/client.js -> modulos: [..., 'mi_modulo']
   ========================================================== */
Suite.register('mi_modulo', {
  // container: <div> donde dibujas | ctx.session: usuario | ctx.standalone: true si corre sin shell
  async mount(container, ctx) {
    container.innerHTML = `
      <div class="card"><h3>Hola, ${Suite.esc(ctx.session?.displayName || 'visitante')}</h3>
      <p>Este es tu módulo. Usa Suite.get('tabla?select=*') para leer datos, Suite.toast('Listo','success') para avisos.</p></div>`;
  },
  // Limpia timers, cámaras, listeners y canales aquí.
  async unmount() {}
});
