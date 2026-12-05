# Estándar Azulia Labs

**Versión 1.1 · 5 dic 2026 · Borrador para aprobación del dueño. La empresa antes se llamaba AG Systems.**

Este estándar dice cómo se construyen, publican y atienden los sistemas de Azulia Labs. Junta en un solo documento el Protocolo Gold Standard (salió de Glammy) y el Protocolo Sello de Oro (salió de TrackingAlfa), más las lecciones de Ventti. Si una regla de este documento choca con uno de esos protocolos, vale este documento.

Lo marcado **(propuesta)** no salió de una regla que ya exista: es una sugerencia para que el dueño la apruebe o la quite.

---

## 0. A qué aplica y cómo se usa

**Aplica a:**
- Ventti (`nexo_tienda`)
- Glammy Eventos (`glammy-eventos-crm`)
- TrackingAlfa (`trackingalfa`)
- Festón (`feston`), cuando el dueño lo pida

**Cómo se usa:**
1. Cada repositorio guarda una copia en `docs/ESTANDAR_AZULIA_LABS.md`.
2. Lo propio de cada sistema (colores, letra, excepciones de marca, comandos) va en un archivo del proyecto, no aquí.
3. Toda excepción a una regla se anota en ese archivo, con la fecha, quién la decidió y por qué. Así no se vuelve a proponer.
4. Cada sesión de trabajo lee este documento antes de empezar.

---

## 1. Los principios

1. **Hecho para quien lo usa en Nicaragua:** celular primero, C$ y US$, WhatsApp y fechas DD/MM/AAAA.
2. **Nada se pierde:** ni datos, ni dinero, ni historial.
3. **Se mide, no se supone:** cada cambio se prueba en el navegador antes de decir que funciona.
4. **El dueño decide:** las decisiones de negocio, marca, dinero y producción las toma el dueño. La IA pregunta, propone opciones y anota lo decidido.
5. **El cliente nota que el sistema está vivo:** respuesta el mismo día y aviso de cada mejora.

---

## 2. Producto y clientes

- **Primero el piloto, después la venta.** Un piloto gratis de 2 semanas, en turnos reales y con seguimiento acordado. Lo que falla en el piloto vale más que cualquier auditoría.
- **Se empieza por lo que el cliente ya usa:** el cuaderno, la hoja de Excel y WhatsApp. La necesidad real suele estar ahí (por ejemplo, el cuadre de quincena de Ventti o el cierre de caja de TrackingAlfa).
- **Se escucha al que usa el sistema, no solo al dueño del negocio.** Las mejores funciones salen de audios, transcripciones y hojas de Excel de los empleados.
- **Genérico antes que a la medida.** Si dos tipos de negocio se parecen (almacén, bodega y ferretería), se resuelven con módulos y opciones, no con sistemas separados.
- **Para un equipo que aprende despacio, lo conocido gana a lo ingenioso.** Una lista simple le gana a una vista inventada.
- **Se cobra por el valor.** El precio sale de lo que el sistema le ahorra al cliente. Los costos de infraestructura son el piso, no el precio.
  - La infraestructura se calcula por sistema, como si estuviera solo.
  - El ancla de precio es la cotización de un tercero.

---

## 3. Diseño y experiencia

### En el celular
- **Se diseña y se prueba primero a 390 px.** Cada flujo se recorre completo en celular: el celular rompe cosas que la computadora no (imágenes fuera de pantalla, barras que tapan botones).
- **La tarea más frecuente se hace en 3 toques o menos.**
- **Pocos pasos y poca información por pantalla.**
- **Todo campo de texto lleva letra de 16 px o más,** también los escondidos y los de un solo uso. Con menos, el iPhone amplía la pantalla y se queda así.
- **Se revisa con letra grande:** nada se sale de su casilla.

### Hecho para Nicaragua
- Montos en C$ y US$, con la tasa visible cuando se convierten.
- Fechas DD/MM/AAAA.
- Hora de Nicaragua (UTC−6) para todo lo que dependa del día.
- WhatsApp como canal principal.

### Identidad visual
- **Diferenciarse es obligatorio.** «Todas las apps hechas con IA se ven iguales»: nada que parezca copiado de otra app ni que se vea «de juguete». Se compara con Shopify Admin, Stripe y Linear.
- **Los colores de marca se eligen ya pasando contraste.** Si el color de una marca no se lee sobre un fondo, el sistema lo oscurece.
- **Antes de rediseñar se pregunta qué molesta:** color, composición, letra o tono. Después se muestran 2 o 3 opciones con capturas en celular. No se adivina.
- **Panel sobrio; sitio público más vistoso.**

### Comportamiento
- **Siempre hay pantalla de error y de «página no encontrada».** Nunca una página en blanco en plena venta.
- **Un aviso de éxito solo se muestra si de verdad se logró.** Por ejemplo, nunca decir «Copiado» sin comprobar que se copió.
- **Lo que se escribe no se pierde si se cae la conexión** **(propuesta)**: los formularios largos guardan un borrador.
- **Las listas largas van paginadas** **(propuesta).**

### Pistola de escáner (si el sistema la usa)
- La pistola funciona como un teclado: si no hay una casilla con el cursor, lo que lee se pierde. Por eso se escucha en toda la pantalla.
- Los códigos se comparan solo por letras y números: con el teclado en otro idioma, «GE-6483» llega como «GE'6483».
- El Enter de la pistola no debe activar el botón que tenga el foco.

---

## 4. Redacción

- **En tú,** con tono de empresa cercana.
- **Sin términos técnicos** para el usuario.
- **Plurales correctos:** «1 paquete», «3 paquetes». Nunca «paquete(s)» ni «1 subagencias encontradas».
- **Mayúscula solo en la primera palabra:** «Resumen de pagos», no «Resumen de Pagos».
- **Sin muletillas de IA.**
- **Sin emojis en los mensajes de WhatsApp:** WhatsApp de computadora los rompe cuando van por wa.me.

---

## 5. Dinero y datos

- **Un pago nunca se registra solo.** El monto y la forma de pago siempre se eligen a mano; nunca llegan llenos.
- **El dinero se guarda en decimal** (`numeric`), nunca en números con coma flotante.
- **El recibo siempre suma el total:** se redondea por línea.
- **El día de caja va en hora de Nicaragua.** Sin eso, un cobro a las 11 p. m. cae en otro día.
- **Los números de recibo salen de un contador del negocio,** no de contar filas.
- **Nada se borra:**
  - lo que se quita va a una papelera y se puede restaurar;
  - lo que tiene historial (productos, platillos, clientes) se archiva;
  - los recibos se anulan con motivo, nunca se borran.
- **Cada tabla de trabajo lleva su registro de actividad:** quién hizo qué y cuándo.
- **Los permisos van en la base, no solo en la pantalla.** Seguridad por fila (RLS) activada en todas las tablas, y el dinero y los clientes protegidos en la base (por ejemplo, `es_admin()`).
- **Un negocio nunca ve datos de otro.** Hay pruebas automáticas de aislamiento y del dinero, con números reales de un cliente.

---

## 6. Base de datos y migraciones

- **Las migraciones van numeradas y guardadas en el repositorio.**
- **Se prueban antes en una base local, con casos reales.** Producción nunca es la primera base donde corre una migración.
- **Se aplican en pasos** cuando Postgres lo exige.
- **Orden: primero la migración, después el código.** Se aplica la migración, se verifica, y después se fusiona el código que la usa. Al revés, las pantallas se rompen.
- **Al terminar se revisa el asesor de seguridad de Supabase.**
- **Lo preferido es que producción reciba las migraciones solo por el build** (como en TrackingAlfa), nunca a mano.
- **Si una migración tiene que tocar producción a mano,** se pide permiso al dueño para esa migración. **El permiso vale una sola vez.** Si el sistema bloquea la acción, se explica el bloqueo y se espera el sí del dueño.
- **Al traer una migración de otro proyecto** (por ejemplo, de Glammy a Festón), se renumera.

---

## 7. Cómo se publica

1. **Se trabaja en una rama,** nunca directo en `main`.
2. **Se abre un PR.**
3. **Se revisa la vista previa de Vercel** en el navegador, en celular y en computadora, con una cuenta de prueba.
4. **Las pruebas automáticas pasan todas.**
5. **Se fusiona a `main` solo con permiso del dueño.**
6. **Después de publicar, se verifica:**
   - que el despliegue esté listo (a veces Vercel no lo dispara solo: si pasa, se lanza a mano desde el commit);
   - que la migración esté aplicada y con RLS;
   - que no haya errores nuevos en Vercel.

El permiso del dueño en una conversación vale para esa publicación, no para las siguientes.

---

## 8. Pruebas y verificación

- **Que pasen las pruebas no basta.** Toda función nueva se prueba en el navegador con datos reales del caso más largo (el texto más largo, el pedido más grande, el menú más caro).
- **La prueba en el navegador es obligatoria antes de publicar:** en celular y en computadora, con una cuenta de prueba y con capturas.
- **Medir antes de arreglar.** Si algo «carga lento» o «se ve raro», primero se mide (por ejemplo, con una tira de capturas cada pocos milisegundos) y después se arregla.
- **Verificar antes de afirmar.** El estado de un despliegue, una migración o un pago se consulta, no se supone. Nunca se le dice al dueño que algo pasó sin haberlo comprobado.

---

## 9. Seguridad e infraestructura

### Secretos
- **Los secretos los pone el dueño** en Vercel o Supabase. La IA nunca los escribe y nunca los pide por el chat.
- **Una contraseña escrita en el chat se cambia ese mismo día.**
- **El panel de superadministrador lleva doble factor.**

### Antes de cobrarle a un cliente
- Plan comercial del hosting: Vercel Hobby no permite uso comercial.
- Copias de seguridad diarias de la base: Supabase Free no las hace.
- Prueba de que un negocio nunca ve datos de otro.

### Monitoreo de errores **(propuesta)**
Hoy ningún sistema tiene alertas de errores; solo hay registros de Vercel. La propuesta es que todo sistema con clientes que pagan tenga monitoreo con aviso al dueño (por ejemplo, Sentry).

---

## 10. Atención al cliente

Este es el estándar de atención de Azulia Labs. Sale de cómo se atiende hoy en TrackingAlfa.

1. **Un solo canal, cercano:** WhatsApp para ventas y soporte, en tú, con tono de empresa y sin emojis.
2. **Soporte dentro del sistema:** un botón de ayuda para reportar un problema, mandar una sugerencia o hablar con un técnico. Todo llega a una bandeja de soporte del superadministrador.
3. **Se escucha al que usa el sistema,** no solo al dueño del negocio.
4. **Respuesta el mismo día.** Lo que pide un cliente se arregla y se publica en horas cuando se puede.
5. **Se avisa lo que se mejora.** Al entrar después de una actualización, cada persona ve una ventana corta de novedades.
6. **Cero sorpresas en el cobro:**
   - el cliente siempre ve su plan, cuándo vence y qué incluye;
   - antes de vencer recibe avisos en el panel y por correo;
   - al pagar recibe una bienvenida y su comprobante.
7. **Arranque acompañado:** bienvenida, video corto, datos de ejemplo para practicar, recorridos guiados sobre la pantalla real y ayuda para subir sus datos (por ejemplo, la lista de clientes por WhatsApp).
8. **Seguimiento proactivo:** el superadministrador ve qué cliente usa qué función en los últimos 30 días, para escribirle al que se queda atrás.

---

## 11. Marca y material de venta

- **Azulia Labs es la marca paraguas.** Cada producto (Ventti, TrackingAlfa, Festón) conserva su identidad propia.
- **El sitio de la empresa es azulialabs.com** y los correos de la empresa usan ese dominio. El logo y los colores salen solo de `docs/marca-azulia-labs/`.
- **Glammy Eventos es la marca de un cliente,** no de Azulia Labs. Su código base se puede reutilizar; sus datos y su marca, nunca.
- **Los datos reales quedan fuera de la publicidad.** Las capturas, los videos y las presentaciones salen solo de una cuenta demo con datos ficticios.
- **Los clientes no se nombran** en el material de venta ni en los documentos de marca, salvo permiso escrito del cliente.
- **La marca blanca se hace bien:** si el sistema lleva el logo y el color de un cliente, cuida que se lea (contraste automático).

---

## 12. Negocio y documentos legales

- **Prueba gratis de 14 días sin tarjeta,** con aviso antes de vencer y bloqueo al vencer. Vale para los productos de suscripción; no para sistemas hechos para un solo cliente, como Glammy.
- **Términos, privacidad y contrato con versión** y aceptación registrada (quién aceptó, cuándo y qué versión).
- **Antes de crecer en clientes:** revisión de un abogado y consulta con un contador sobre IVA (15 %) y facturación según la DGI.
- **La licencia queda escrita:** si incluye o no el código fuente, y qué recibe el cliente si el servicio termina.
- **Cuando Azulia Labs también tiene otro papel con el cliente** (como en Glammy), se declara por escrito en la propuesta.

---

## 13. Trabajo con IA

- **Antes de crear algo, se busca si ya existe** (funciones, componentes), para no duplicar.
- **Se lee la documentación de la versión instalada** antes de escribir código. Next.js 16 cambió costumbres de versiones anteriores.
- **Las decisiones del dueño se anotan en archivos del proyecto, con el porqué.** Las sesiones largas pierden detalle, y así no se vuelven a preguntar.
- **Si una herramienta falla** (un conector que no carga, un permiso que bloquea), se reporta y se espera. Nunca se busca un atajo para saltarse un permiso.
- **Si un comando no aparece** (por ejemplo, Node fuera de la ruta del terminal), se busca el ejecutable completo antes de dar la verificación por fallada.
- **No se adivina lo que el dueño quiere.** Ante la duda se pregunta, con 2 o 3 opciones concretas.

---

## 14. Calidad del código

- **Archivos de 300 líneas o menos** **(propuesta)**. Los que ya pasan se dividen cuando se tocan, no todos de una vez.
- **TypeScript y validación de datos** en lo que entra al sistema (por ejemplo, Zod).
- **Las pruebas automáticas cubren al menos el dinero, los permisos y el aislamiento entre negocios.**

---

## 15. Lista de lo prohibido

- Publicar directo a `main` sin PR, vista previa y permiso del dueño.
- Aplicar una migración a mano en producción sin permiso para esa migración.
- Borrar definitivamente datos con historial, o borrar un recibo.
- Llenar solos el monto o la forma de pago de un cobro.
- Guardar dinero en números con coma flotante.
- Proteger el dinero o los clientes solo en la pantalla y no en la base.
- Escribir, pedir o repetir secretos en el chat.
- Usar datos o nombres de clientes reales en publicidad, capturas o documentos de marca.
- Mostrar un aviso de éxito sin comprobar que se logró.
- Decirle al dueño que algo pasó sin haberlo verificado.
- Campos de texto con letra de menos de 16 px.
- Textos con «(s)», plurales rotos o términos técnicos.
- Emojis en mensajes de WhatsApp.
- Cobrarle a un cliente sobre el plan gratuito de Vercel o de Supabase.
- Saltarse un permiso o un bloqueo con un atajo.

---

## 16. Revisión antes de entregar

Antes de pedirle al dueño que fusione:

- [ ] Las pruebas automáticas pasan todas.
- [ ] Probé el flujo completo en la vista previa, a 390 px y en computadora, con una cuenta de prueba.
- [ ] Probé con el caso más largo y con datos reales.
- [ ] Revisé con letra grande que nada se salga de su casilla.
- [ ] Los campos de texto tienen 16 px o más.
- [ ] Hay pantalla de error y de «página no encontrada» en lo nuevo.
- [ ] Los textos están en tú, con plurales correctos y sin términos técnicos.
- [ ] Si toqué dinero: decimal, redondeo por línea, hora de Nicaragua y nada que se llene solo.
- [ ] Si toqué datos: nada se borra definitivamente y queda registro de actividad.
- [ ] Si hay migración: la probé en local, va numerada, va antes que el código y revisé el asesor de seguridad.
- [ ] Anoté en el proyecto las decisiones y excepciones nuevas.
- [ ] Después de fusionar: verifiqué el despliegue, la migración y los errores en Vercel.

---

## 17. Dónde está cada sistema hoy

Medido en el código el 4 dic 2026 (último commit de cada repositorio). El detalle va en el plan de adopción de cada sistema.

| Regla | Ventti | Glammy Eventos | TrackingAlfa | Festón |
|---|---|---|---|---|
| PR, vista previa y fusión con permiso | Cumple | No: push directo a `main` | No: avance rápido de `main` desde su rama | Por definir |
| Migraciones solo por el build | No consta (están en `docs/db/`, fuera del build) | No: se aplican a mano | Cumple | Por definir |
| Pantalla de error y de «página no encontrada» | Cumple | Cumple | Cumple | Cumple |
| Monitoreo de errores con alertas | No | No | No | No |
| Formularios que guardan borrador | No | No | No | No |
| Listas paginadas | En parte (10 archivos) | En parte (7 archivos) | En parte (37 archivos) | En parte (7 archivos) |
| Archivos de 300 líneas o menos | 7 de código pasan (más 2 de datos) | 28 pasan | 39 pasan | 28 pasan (heredados de Glammy) |
| Archivos de pruebas automáticas | 14 | 39 | 55 | 44 |
| Revisión automática en GitHub antes de fusionar | No | No | No | No |

Lo que el código no muestra (copias de seguridad, plan del hosting, avisos de novedades en Ventti y Glammy) lo confirma la sesión de cada sistema.
