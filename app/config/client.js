/* AEGIS Suite · Licencia del cliente
   Aquí decides qué módulos tiene contratados este despliegue.
   Para vender: copia el proyecto (o usa suite_licenses), cambia esta lista y listo. */
window.SUITE_CLIENT = {
  id: 'demo',
  nombre: 'AEGIS Consultoría y Seguridad',
  producto: 'AEGIS PCG',
  // IDs de módulos activos (ver config/manifest.js)
  // Puedes usar paquetes: 'gps' (4 módulos) y 'rondines' (2 módulos), definidos en manifest.js
  modulos: ['pase_lista', 'bitacora', 'cobertura', 'tablero_legacy', 'gps', 'rondines', 'modulos'],
  politicas: {
    geofence: 'warn',    // Pase de lista: 'off' | 'warn' (avisa y lo anota) | 'block' (no deja registrar fuera de área)
    rondin_gps: 'warn'   // Rondines: 'off' | 'warn' | 'block' (también bloquea códigos no registrados)
  }
};
