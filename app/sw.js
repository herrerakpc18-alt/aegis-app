/* Service worker mínimo: habilita la instalación de la PWA. No cachea (la app siempre usa datos en vivo). */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
