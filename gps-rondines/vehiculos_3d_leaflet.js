/**
 * AEGIS GPS - Marcadores de Vehículos 3D para Leaflet
 * Reemplaza los puntos simples por autos, camiones y tráilers en vista 3D
 * con rotación automática según el rumbo (heading / curso en grados 0-360).
 */

(function (global) {
  const COLORES_ESTADO = {
    movimiento: { cuerpo: '#2563eb', techo: '#60a5fa', borde: '#1e3a8a', caja: '#f8fafc', luces: '#fef08a' },
    detenido:   { cuerpo: '#d97706', techo: '#fbbf24', borde: '#78350f', caja: '#e2e8f0', luces: '#fde047' },
    alerta:     { cuerpo: '#dc2626', techo: '#f87171', borde: '#7f1d1d', caja: '#fee2e2', luces: '#ffffff' },
    apagado:    { cuerpo: '#475569', techo: '#94a3b8', borde: '#1e293b', caja: '#cbd5e1', luces: '#64748b' }
  };

  function svgAuto(c) {
    return `
      <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="autoBody" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="${c.borde}"/>
            <stop offset="40%" stop-color="${c.cuerpo}"/>
            <stop offset="100%" stop-color="${c.techo}"/>
          </linearGradient>
        </defs>
        <!-- Sombra 3D lateral -->
        <rect x="20" y="10" width="26" height="46" rx="9" fill="rgba(0,0,0,0.28)" transform="translate(2,2)"/>
        <!-- Llantas -->
        <rect x="15" y="14" width="5" height="10" rx="2" fill="#0f172a"/>
        <rect x="44" y="14" width="5" height="10" rx="2" fill="#0f172a"/>
        <rect x="15" y="40" width="5" height="10" rx="2" fill="#0f172a"/>
        <rect x="44" y="40" width="5" height="10" rx="2" fill="#0f172a"/>
        <!-- Carrocería -->
        <rect x="18" y="8" width="28" height="48" rx="9" fill="url(#autoBody)" stroke="${c.borde}" stroke-width="1.5"/>
        <!-- Cofre y parabrisas -->
        <path d="M22 22 Q32 18 42 22 L40 31 Q32 29 24 31 Z" fill="#0f172a"/>
        <path d="M23 23 Q32 20 35 22 L34 29 Q28 28 24 29 Z" fill="#38bdf8" opacity="0.55"/>
        <!-- Techo 3D -->
        <rect x="22" y="30" width="20" height="13" rx="4" fill="${c.techo}" stroke="${c.borde}" stroke-width="1"/>
        <!-- Medallón trasero -->
        <path d="M24 43 Q32 45 40 43 L41 49 Q32 51 23 49 Z" fill="#0f172a"/>
        <!-- Faros delanteros -->
        <ellipse cx="23" cy="10" rx="3" ry="1.8" fill="${c.luces}"/>
        <ellipse cx="41" cy="10" rx="3" ry="1.8" fill="${c.luces}"/>
        <!-- Calaveras traseras -->
        <rect x="21" y="53" width="6" height="2.2" rx="1" fill="#ef4444"/>
        <rect x="37" y="53" width="6" height="2.2" rx="1" fill="#ef4444"/>
      </svg>`;
  }

  function svgCamion(c) {
    return `
      <svg viewBox="0 0 64 80" xmlns="http://www.w3.org/2000/svg">
        <!-- Sombra 3D -->
        <rect x="17" y="10" width="32" height="62" rx="4" fill="rgba(0,0,0,0.3)" transform="translate(2,2)"/>
        <!-- Llantas -->
        <rect x="13" y="14" width="4" height="11" rx="1.5" fill="#0f172a"/>
        <rect x="47" y="14" width="4" height="11" rx="1.5" fill="#0f172a"/>
        <rect x="13" y="52" width="4" height="13" rx="1.5" fill="#0f172a"/>
        <rect x="47" y="52" width="4" height="13" rx="1.5" fill="#0f172a"/>
        <!-- Caja trasera 3D -->
        <rect x="16" y="29" width="32" height="43" rx="2.5" fill="${c.caja}" stroke="#475569" stroke-width="1.5"/>
        <line x1="20" y1="29" x2="20" y2="72" stroke="#cbd5e1" stroke-width="1.5"/>
        <line x1="44" y1="29" x2="44" y2="72" stroke="#cbd5e1" stroke-width="1.5"/>
        <rect x="18" y="31" width="28" height="39" fill="none" stroke="#94a3b8" stroke-width="0.8"/>
        <!-- Cabina -->
        <path d="M18 12 Q32 6 46 12 L46 29 L18 29 Z" fill="${c.cuerpo}" stroke="${c.borde}" stroke-width="1.5"/>
        <!-- Parabrisas -->
        <path d="M21 15 Q32 11 43 15 L42 22 Q32 19 22 22 Z" fill="#0f172a"/>
        <path d="M22 15.5 Q30 13 33 14.5 L32 20 Q26 19 22.5 20.5 Z" fill="#38bdf8" opacity="0.55"/>
        <!-- Techo de cabina -->
        <rect x="22" y="22" width="20" height="5" rx="2" fill="${c.techo}"/>
        <!-- Faros -->
        <rect x="20" y="9" width="6" height="2.5" rx="1" fill="${c.luces}"/>
        <rect x="38" y="9" width="6" height="2.5" rx="1" fill="${c.luces}"/>
      </svg>`;
  }

  function svgTrailer(c) {
    return `
      <svg viewBox="0 0 64 110" xmlns="http://www.w3.org/2000/svg">
        <!-- Sombra 3D -->
        <rect x="17" y="8" width="32" height="96" rx="3" fill="rgba(0,0,0,0.32)" transform="translate(2,2)"/>
        <!-- Llantas del remolque -->
        <rect x="13" y="82" width="4" height="10" rx="1" fill="#0f172a"/>
        <rect x="47" y="82" width="4" height="10" rx="1" fill="#0f172a"/>
        <rect x="13" y="93" width="4" height="10" rx="1" fill="#0f172a"/>
        <rect x="47" y="93" width="4" height="10" rx="1" fill="#0f172a"/>
        <!-- Llantas del tractocamión -->
        <rect x="13" y="13" width="4" height="9" rx="1" fill="#0f172a"/>
        <rect x="47" y="13" width="4" height="9" rx="1" fill="#0f172a"/>
        <rect x="13" y="28" width="4" height="9" rx="1" fill="#0f172a"/>
        <rect x="47" y="28" width="4" height="9" rx="1" fill="#0f172a"/>
        <!-- Remolque (Caja seca 53 ft) -->
        <rect x="16" y="39" width="32" height="65" rx="2" fill="${c.caja}" stroke="#334155" stroke-width="1.5"/>
        <line x1="20" y1="39" x2="20" y2="104" stroke="#cbd5e1" stroke-width="1.5"/>
        <line x1="44" y1="39" x2="44" y2="104" stroke="#cbd5e1" stroke-width="1.5"/>
        <rect x="19" y="42" width="26" height="59" fill="none" stroke="#94a3b8" stroke-width="0.9"/>
        <!-- Quinta rueda / conexión -->
        <rect x="26" y="33" width="12" height="6" fill="#1e293b"/>
        <!-- Tractocamión -->
        <rect x="18" y="8" width="28" height="25" rx="4" fill="${c.cuerpo}" stroke="${c.borde}" stroke-width="1.5"/>
        <!-- Cofre aerodinámico -->
        <rect x="21" y="9" width="22" height="8" rx="2" fill="${c.borde}" opacity="0.35"/>
        <!-- Parabrisas -->
        <path d="M21 17 Q32 14 43 17 L42 23 Q32 21 22 23 Z" fill="#0f172a"/>
        <path d="M22 17.5 Q29 15.5 33 16.5 L32 21.5 Q26 20.5 22.5 21.5 Z" fill="#38bdf8" opacity="0.55"/>
        <!-- Deflector / techo -->
        <rect x="21" y="23" width="22" height="8" rx="2" fill="${c.techo}"/>
        <!-- Faros -->
        <rect x="20" y="7" width="6" height="2.5" rx="1" fill="${c.luces}"/>
        <rect x="38" y="7" width="6" height="2.5" rx="1" fill="${c.luces}"/>
        <!-- Calaveras remolque -->
        <rect x="18" y="102" width="6" height="2.2" rx="1" fill="#ef4444"/>
        <rect x="40" y="102" width="6" height="2.2" rx="1" fill="#ef4444"/>
      </svg>`;
  }

  /**
   * Crea un L.divIcon de Leaflet con el vehículo 3D rotado según rumbo.
   * @param {Object} opts
   * @param {'auto'|'camion'|'trailer'} opts.tipo
   * @param {'movimiento'|'detenido'|'alerta'|'apagado'} opts.estado
   * @param {number} opts.rumbo - Grados 0-360 (0 = Norte)
   * @param {number} opts.tamano - Escala base en px (default 44)
   */
  function crearIconoVehiculo3D(opts = {}) {
    const tipo = (opts.tipo || 'auto').toLowerCase();
    const estado = (opts.estado || 'movimiento').toLowerCase();
    const rumbo = Number(opts.rumbo || 0);
    const colores = COLORES_ESTADO[estado] || COLORES_ESTADO.movimiento;

    let svg = '';
    let w = 40;
    let h = 40;

    if (tipo === 'trailer' || tipo === 'tracto' || tipo === 'tractocamion') {
      svg = svgTrailer(colores);
      w = opts.tamano ? Math.round(opts.tamano * 0.85) : 44;
      h = opts.tamano ? Math.round(opts.tamano * 1.45) : 74;
    } else if (tipo === 'camion' || tipo === 'torton' || tipo === 'rabon' || tipo === 'caja') {
      svg = svgCamion(colores);
      w = opts.tamano ? Math.round(opts.tamano * 0.9) : 42;
      h = opts.tamano ? Math.round(opts.tamano * 1.15) : 54;
    } else {
      svg = svgAuto(colores);
      w = opts.tamano || 40;
      h = opts.tamano || 40;
    }

    return L.divIcon({
      className: 'aegis-vehiculo-wrapper',
      iconSize: [w, h],
      iconAnchor: [w / 2, h / 2],
      popupAnchor: [0, -h / 2],
      html: `
        <div class="aegis-vehiculo-contenedor aegis-estado-${estado}" style="transform: rotate(${rumbo}deg);">
          <div class="aegis-estado-pulso"></div>
          ${svg}
        </div>
      `
    });
  }

  /**
   * Crea o actualiza un marcador de vehículo existente en el mapa Leaflet.
   */
  function actualizarMarcadorVehiculo(mapa, marcadoresRef, id, datos) {
    const { lat, lng, tipo, estado, rumbo, etiqueta, popupHtml } = datos;
    const icono = crearIconoVehiculo3D({ tipo, estado, rumbo });

    if (marcadoresRef[id]) {
      marcadoresRef[id].setLatLng([lat, lng]);
      marcadoresRef[id].setIcon(icono);
      if (popupHtml) marcadoresRef[id].setPopupContent(popupHtml);
    } else {
      const m = L.marker([lat, lng], { icon: icono }).addTo(mapa);
      if (etiqueta) {
        m.bindTooltip(etiqueta, {
          permanent: true,
          direction: 'top',
          offset: [0, -24],
          className: 'aegis-vehiculo-label'
        });
      }
      if (popupHtml) m.bindPopup(popupHtml);
      marcadoresRef[id] = m;
    }
    return marcadoresRef[id];
  }

  global.AEGISVehiculos3D = {
    crearIconoVehiculo3D,
    actualizarMarcadorVehiculo
  };
})(window);
