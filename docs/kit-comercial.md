# AEGIS PCG · Kit comercial

> Reemplaza los textos entre [CORCHETES] con tus datos reales antes de enviar.

## 1. Pitch de 30 segundos
AEGIS PCG convierte el pase de lista en un registro verificable. Cada elemento se toma una foto en vivo desde el celular del servicio; el sistema valida su rostro, comprueba que está vivo y que se encuentra dentro de la geocerca. Tú ves la cobertura en tiempo real y tu cliente recibe evidencia, no promesas.

## 2. Pitch de una línea
«Sabe quién está, dónde y cuándo, con evidencia en cada turno.»

## 3. Preguntas de descubrimiento
1. ¿Cuántos elementos y cuántos servicios manejas hoy?
2. ¿Cómo registras la asistencia actualmente (papel, chat, otro sistema)?
3. ¿Cuánto tiempo toma consolidar la asistencia del día?
4. ¿Has tenido aclaraciones o penalizaciones por falta de evidencia?
5. ¿Qué tan seguido hay suplantación o dudas sobre un pase de lista?
6. ¿Quién necesita ver la cobertura (gerencia, cliente, nómina)?

## 4. Manejo de objeciones
| Objeción | Respuesta sugerida |
|---|---|
| «Mi gente no es de tecnología» | El proceso es abrir la app, poner el rostro en el óvalo y tocar el botón. Incluimos guía de uso y capacitación. |
| «¿Y si no hay señal?» | La app avisa que no se pudo enviar y sugiere moverse. Reportamos los servicios con baja señal para buscar solución. |
| «¿Y la privacidad de los datos biométricos?» | Se usa para verificar identidad en el pase de lista. Te apoyamos con el aviso de privacidad y los permisos por rol. [Confirmar con tu área legal] |
| «Ya tengo un sistema» | Podemos correr en paralelo durante un piloto en un servicio y comparar resultados. |
| «Es caro» | Calcula con la calculadora del sitio las horas administrativas recuperables y compáralo con el costo de aclaraciones por falta de evidencia. |

## 5. Mensaje de WhatsApp (primer contacto)
Hola [Nombre], soy [Tu nombre] de AEGIS Consultoría y Seguridad. Desarrollamos AEGIS PCG, un sistema que verifica la asistencia de los elementos con reconocimiento facial y geocerca, y muestra la cobertura en tiempo real. ¿Te puedo mostrar una demo de 30 minutos esta semana?

## 6. Correo de prospección
**Asunto:** Evidencia verificable de asistencia en tus servicios

Hola [Nombre]:

En empresas con varios servicios, la asistencia suele depender de listas o mensajes que no se pueden comprobar. En AEGIS creamos AEGIS PCG para resolverlo: el elemento se toma una foto en vivo, el sistema valida su rostro y su ubicación, y tú ves la cobertura al momento.

Me gustaría mostrarte una demo de 30 minutos con un servicio de prueba. ¿Te funciona [día] a las [hora]?

Saludos,
[Nombre] · [Cargo] · AEGIS Consultoría y Seguridad · [teléfono]

## 7. Correo de seguimiento (3 días después)
**Asunto:** Re: Evidencia verificable de asistencia en tus servicios

Hola [Nombre], te comparto la presentación y una guía de uso para que veas cómo es el proceso en campo: [enlace]. ¿Armamos un piloto en un servicio para que compruebes los resultados con tus propios datos?

## 8. Proceso de venta sugerido
1. Prospección → 2. Demo de 30 min → 3. Piloto en un servicio (2–4 semanas) → 4. Cotización por elementos/servicios → 5. Implementación en 3 acciones → 6. Capacitación y arranque.

## 9. Checklist de piloto
- [ ] Servicio piloto elegido y plantilla cargada
- [ ] Geocerca aprobada
- [ ] App instalada en el celular del servicio
- [ ] Elementos capacitados con la guía de uso
- [ ] Criterios de éxito acordados (cobertura, tiempo de captura, aclaraciones)
- [ ] Revisión de resultados con el cliente

## 10. Antes de publicar (pendientes tuyos)
- Actualizar contacto y URL en `js/config.js`.
- Definir precios (o dejar «Cotizar»).
- Validar con tu área legal el aviso de privacidad y el manejo de datos biométricos.
- Reemplazar datos de ejemplo del tablero por capturas reales cuando tengas autorización.
- (Resuelto) La app usa 4 movimientos por turno: Entrada, Permanencia 1, Permanencia 2 y Salida.
- Decidir la política de geocerca por cliente (`off`, `warn`, `block`) y comunicarla.

## 11. Paquetes por módulos (propuesta, ajusta a tu estrategia)
| Paquete | Módulos | Para quién |
|---|---|---|
| Base | Pase de Lista | Operaciones que solo necesitan registrar asistencia |
| Supervisión | Base + Bitácora + Cobertura | Gerentes que quieren ver el día en vivo |
| Completo | Supervisión + Tablero completo | Operaciones con fatiga, geocercas, catálogos y reportes |
| A la medida | + módulos nuevos (Incidencias, Visitantes…) | Clientes corporativos |
Precio sugerido: cotizar por elementos activos y por módulo (cuota mensual) + implementación inicial. Define tus cifras en `js/config.js`.


## Paquetes nuevos: GPS y Rondines

| Paquete | Incluye | Ideal para |
|---|---|---|
| GPS y Rastreo | GPS en vivo, Histórico, Unidades y dispositivos, Transmisor GPS celular | Supervisión de patrullas, vehículos y personal |
| Rondines | Rondines (celular) + Puntos de rondín (QR imprimible) | Control de recorridos en instalaciones |

Nota de costos: los trackers físicos (p. ej. TK303F) requieren SIM con datos y un servidor con IP pública para el gateway Traccar (VPS pequeño). El modo celular no necesita hardware ni servidor adicional.
