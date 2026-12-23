/* AEGIS Suite · Catálogo de módulos
   Cada módulo = una entrada aquí + una carpeta en modules/.
   status: 'available' (construido) | 'planned' (idea de roadmap, aún sin código)
   permission: bandera de permisos del usuario que lo habilita (null = cualquier usuario con sesión)
   public: true = funciona sin iniciar sesión (ej. pase de lista en el celular del servicio) */
window.SUITE_MANIFEST = [
  { id: 'pase_lista',     status: 'available', name: 'Pase de Lista',          icon: '📸', group: 'Operación',      order: 10, public: true,
    permission: 'canRollcall',  entry: 'modules/pase-lista/module.js',
    description: 'Reconocimiento facial 128D, prueba de vida, GPS/geocerca y firma.' },
  { id: 'bitacora',       status: 'available', name: 'Bitácora en vivo',       icon: '🧾', group: 'Supervisión',    order: 20,
    permission: 'canDashboard', entry: 'modules/bitacora/module.js',
    description: 'Pases del día en tiempo casi real, con filtros y evidencia.' },
  { id: 'cobertura',      status: 'available', name: 'Cobertura diaria',       icon: '📊', group: 'Supervisión',    order: 30,
    permission: 'canDashboard', entry: 'modules/cobertura/module.js',
    description: 'Plantilla contra asistencia por servicio.' },
  /* ---- GPS y rastreo (paquete 'gps') ---- */
  { id: 'gps_vivo',       status: 'available', name: 'GPS en vivo',            icon: '🛰️', group: 'Rastreo GPS',    order: 22,
    permission: 'canDashboard', entry: 'modules/gps-vivo/module.js',
    description: 'Mapa en tiempo real de vehículos y personas, con estela y estado de señal.' },
  { id: 'gps_historial',  status: 'available', name: 'Histórico de recorridos', icon: '🧵', group: 'Rastreo GPS',    order: 23,
    permission: 'canDashboard', entry: 'modules/gps-historial/module.js',
    description: 'Ruta de una unidad por rango de fechas, con distancia y velocidad máxima.' },
  { id: 'gps_unidades',   status: 'available', name: 'Unidades y dispositivos', icon: '🚚', group: 'Rastreo GPS',    order: 24,
    permission: 'canAdminEdit', entry: 'modules/gps-unidades/module.js',
    description: 'Alta de vehículos/personas y vinculación de equipos GPS (TK303F, GT06, Teltonika…).' },
  { id: 'gps_celular',    status: 'available', name: 'Transmisor GPS celular',  icon: '📡', group: 'Rastreo GPS',    order: 25, public: true,
    permission: 'canRollcall',  entry: 'modules/gps-celular/module.js',
    description: 'Convierte el celular en rastreador (envío cada 3, 5 o 10 s).' },

  /* ---- Rondines (paquete 'rondines') ---- */
  { id: 'rondines',       status: 'available', name: 'Rondines',                icon: '🧭', group: 'Operación',      order: 50, public: true,
    permission: 'canRollcall',  entry: 'modules/rondines/module.js',
    description: 'Registro de paso por puntos de control con código QR/NFC/manual y validación GPS.' },
  { id: 'rondines_puntos',status: 'available', name: 'Puntos de rondín',        icon: '📍', group: 'Operación',      order: 51,
    permission: 'canAdminEdit', entry: 'modules/rondines-puntos/module.js',
    description: 'Catálogo de puntos de control por servicio, con coordenadas y radio.' },

  { id: 'tablero_legacy', status: 'available', name: 'Tablero completo',       icon: '🖥️', group: 'Supervisión',    order: 40, immersive: true,
    permission: 'canDashboard', entry: 'modules/tablero-legacy/module.js',
    description: 'Tablero actual (fatiga, geocercas, catálogos, roles, Excel). Se irá partiendo en módulos.' },
  { id: 'modulos',        status: 'available', name: 'Módulos y licencias',    icon: '🧩', group: 'Administración', order: 90,
    permission: 'canAdminEdit', entry: 'modules/modulos/module.js',
    description: 'Qué módulos están contratados y cuáles existen.' },

  /* Ideas de roadmap (editables): no tienen código todavía */
  { id: 'incidencias',    status: 'planned', name: 'Incidencias y novedades', icon: '🚨', group: 'Operación',      order: 50, permission: 'canRollcall',
    description: 'Reporte de incidentes con foto, ubicación y seguimiento.' },
  { id: 'visitantes',     status: 'planned', name: 'Control de visitantes',   icon: '🪪', group: 'Operación',      order: 70, permission: 'canRollcall',
    description: 'Registro de entradas y salidas de visitas y proveedores.' },
  { id: 'capacitacion',   status: 'planned', name: 'Capacitación',            icon: '🎓', group: 'Personal',       order: 80, permission: 'canDashboard',
    description: 'Cursos, constancias y vigencias del personal.' }
];

/* Paquetes: nombre comercial -> módulos que activa. Úsalos en client.js o en suite_licenses. */
window.SUITE_PACKAGES = {
  gps:      ['gps_vivo', 'gps_historial', 'gps_unidades', 'gps_celular'],
  rondines: ['rondines', 'rondines_puntos']
};
