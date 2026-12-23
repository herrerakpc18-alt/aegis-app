/* Módulo: Tablero completo (id: tablero_legacy)
   Envuelve el tablero actual SIN modificar su lógica. Comparte la sesión (aegis_pcg_auth_session_v1).
   Se irá reemplazando pestaña por pestaña por módulos nativos (ver docs/MIGRACION-TABLERO.md). */
Suite.register('tablero_legacy', {
  async mount(container) {
    container.innerHTML = '<iframe class="su-frame" src="modules/tablero-legacy/tablero.html" title="Tablero de control" allow="geolocation"></iframe>';
  },
  async unmount() {}
});
