/* ==========================================================
   AEGIS PCG · Configuración editable
   Cambia aquí tus datos de contacto y precios. Se aplican a
   todo el sitio y a las presentaciones automáticamente.
   ========================================================== */
window.AEGIS = {
  empresa: 'AEGIS Consultoría y Seguridad',
  producto: 'AEGIS PCG',
  correo: 'ventas@tudominio.com',          // ← CAMBIAR
  telefono: '+52 00 0000 0000',            // ← CAMBIAR
  whatsapp: '520000000000',                // ← CAMBIAR (solo dígitos, con lada de país)
  web: 'www.tudominio.com',                // ← CAMBIAR
  urlApp: 'https://www.tudominio.com/inicio.html', // ← URL donde publicas la app
  // Precios: déjalos vacíos ('') para mostrar "Cotizar".
  precios: { esencial: '', profesional: '', corporativo: '' },
  moneda: 'MXN'
};

document.addEventListener('DOMContentLoaded', () => {
  const c = window.AEGIS;
  document.querySelectorAll('[data-cfg]').forEach(el => {
    const k = el.dataset.cfg; if (c[k]) el.textContent = c[k];
  });
  document.querySelectorAll('[data-cfg-href]').forEach(el => {
    const k = el.dataset.cfgHref;
    if (k === 'correo') el.href = 'mailto:' + c.correo;
    if (k === 'whatsapp') el.href = 'https://wa.me/' + c.whatsapp + '?text=' + encodeURIComponent('Hola, quiero información sobre AEGIS PCG.');
    if (k === 'telefono') el.href = 'tel:' + c.telefono.replace(/\s/g, '');
    if (k === 'urlApp') el.href = c.urlApp;
  });
  document.querySelectorAll('[data-precio]').forEach(el => {
    const p = c.precios[el.dataset.precio];
    el.innerHTML = p ? '$' + p + ' <small>' + c.moneda + ' / elemento / mes</small>' : 'Cotizar <small>a tu medida</small>';
  });
  // Animación de entrada
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  document.querySelectorAll('.rv').forEach(el => io.observe(el));
});
