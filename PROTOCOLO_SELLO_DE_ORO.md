# Protocolo Sello de Oro · Azulia Labs

> **Para el asistente que trabaja en este proyecto.** Este archivo es tu
> estándar de calidad. Léelo antes de cada tarea y no des nada por terminado
> sin cumplir la sección 10 ("Definición de terminado"). Si una regla choca
> con una instrucción directa del dueño del proyecto, manda el dueño; avísale
> qué regla se rompe y por qué.
>
> Cópialo en la raíz del proyecto como `CLAUDE.md` (o agrégalo al que ya
> existe) y llena la sección 0.

---

## 0. Datos del proyecto (llenar)

| Campo | Valor |
|---|---|
| Producto | Ventti: punto de venta para restaurantes, tiendas (almacenes, ferreterías) y tiendas colectivas |
| Usuario principal | Dueños, cajeros y meseros de negocios pequeños y medianos en Nicaragua |
| Dispositivo principal | Celular (meseros, dueña) y tablet/computadora (caja, cocina) |
| Monedas | C$ (base) y US$ con tasa de cambio propia de cada negocio |
| Canal de contacto | WhatsApp de ventas: `SALES.whatsapp` en `lib/site.ts` |
| Colores y tipografías de marca | `lib/brand.ts` (`BRAND`) y tokens `--color-brand*` en `app/globals.css`; letra oficial Schibsted Grotesk (logo, títulos y texto) y IBM Plex Mono para tickets; archivos en `app/fonts` |
| Cómo se activa el tamaño de letra | Pendiente: aún no existe (ver `docs/auditoria/`) |
| Comando de pruebas | Pendiente: aún no hay suite (`npx tsc --noEmit`, `npx eslint`, `next build --webpack` mientras tanto) |
| Cómo se publica | PR a `main` → Vercel despliega producción; migraciones en `docs/db/NNN_*.sql` |

**Vara de medir.** Cada pantalla se compara con lo mejor de su categoría:
Shopify Admin en el celular, el tablero de Stripe en claridad de datos y
Linear en velocidad. Si no aguanta la comparación, no está terminada.

---

## 1. Principios (no negociables)

1. **Primero el celular.** Diseña a 390 px de ancho y después agranda.
2. **Hecho para el país.** Dos monedas, WhatsApp como canal principal,
   español con "tú", formatos locales.
3. **Cero sorpresas.** El cliente siempre sabe qué plan tiene, cuándo vence y
   qué incluye. Nada se cobra ni se bloquea sin aviso previo.
4. **Los datos son del negocio.** Cada empresa ve solo lo suyo. Nada se cruza
   ni se pierde al cambiar de plan.
5. **Menos pasos que el papel.** Si algo es más lento en el sistema que en una
   libreta, rediséñalo.

---

## 2. Interfaz

### 2.1 Consistencia
- Usa **solo tokens** de color y tipografía. Prohibido el color suelto
  (`#hex` o `gray-400` en una pantalla).
- Una tipografía para títulos y otra para texto. Una sola familia de íconos.
- Un componente de **encabezado único** en todas las pantallas: título, una
  línea de contexto y la acción principal. En el celular la acción baja debajo
  del título (nunca al lado, empujando la pantalla).

### 2.2 Nada se sale de su lugar
- **Ninguna pantalla se desliza de lado.** Ni con letra grande.
- **Tablas → tarjetas en el celular:** lista en `md:hidden`, tabla en
  `hidden md:block`. La tarjeta muestra todos los datos importantes.
- **No cortes información con "…"**: nombres, códigos, montos, direcciones y
  fechas van completos (`break-words`; `break-all` para códigos). Solo se
  recorta lo decorativo.
- En contenedores flexibles usa `min-w-0`; en filas de botones, `flex-wrap`;
  en grillas, `grid-cols-1` explícito para el celular.
- Verifica con la auditoría de encaje (sección 9.2).

### 2.3 Contraste y accesibilidad
- Todo texto cumple **AA (4.5:1)**. Cero fallas de axe en claro y oscuro.
- Si el cliente elige su color de marca, ajústalo solo cuando no dé contraste
  (oscurecer el acento; texto blanco o negro según el fondo).
- Zonas táctiles de **44 px o más**. Etiqueta en cada campo, `aria-label` en
  botones de solo ícono, `role="alert"` en errores, `role="status"` en avisos.
- Toda animación respeta `prefers-reduced-motion`.

### 2.4 Personalización
- **Preferencias por usuario guardadas en el servidor**: pantalla de inicio,
  tamaño de letra (normal, grande, muy grande), tema (claro, oscuro,
  automático) y qué avisos recibir.
- **Modo oscuro diseñado** color por color, no invertido. Al imprimir, todo
  sale claro.

### 2.5 Los cuatro estados de cada pantalla
| Estado | Cómo debe verse |
|---|---|
| Cargando | Esqueleto con la forma del contenido. Nunca blanco ni spinner suelto. |
| Vacío | Explica qué hacer y trae el botón para hacerlo. |
| Error | Qué pasó, qué hacer y "Reintentar". Nunca texto técnico. |
| Éxito | Confirmación breve; en lo importante, un check animado. |

### 2.6 Textos
- Frases cortas, concretas, en "tú". Sin muletillas de IA ("¡Genial!",
  "potencia", "sumérgete", "sin esfuerzo").
- Botones con verbo y objeto: "Registrar pago", no "Aceptar".
- Mensajes de WhatsApp **sin emojis**, con voz de empresa y los datos
  completos (nombre, monto, qué sigue).
- Montos con `Intl.NumberFormat` y su moneda; fechas en formato local.
- Nunca muestres datos bancarios ni el nombre completo del dueño de la
  plataforma dentro de la app.

---

## 3. Eficiencia

- **Tareas principales en 4 pasos o menos**, con indicador de pasos.
- **Lo que el sistema ya sabe no se vuelve a escribir**: llega prellenado
  desde el contexto (enlace con parámetros, búsqueda automática, selección del
  cliente).
- Escáner con la cámara del celular y soporte de lector USB/Bluetooth.
- **Buscador global** (Ctrl+K) para encontrar cualquier registro.
- **Acciones masivas** con casillas y barra fija.
- **Sin doble envío**: botón deshabilitado mientras guarda; la acción repetida
  no duplica (idempotencia).
- Importación desde Excel con reconocimiento de columnas y sin duplicados.
- Búsquedas con espera corta (debounce) y consultas en paralelo.

---

## 4. Comprobantes

- Recibo con logo y datos del negocio, número correlativo, total en ambas
  monedas.
- Impresión en **ticket (58/80 mm)** y **carta**; al imprimir solo sale el
  documento.
- PDF descargable y **"Enviar por WhatsApp"** con el mensaje ya escrito.
- Estado de cuenta por cliente (debe, créditos, pagos recientes).
- Imagen de comprobante generada en el servidor para compartir.

---

## 5. Servicio y modelo SaaS

- Planes y módulos en **un solo archivo** que leen la web, el panel, los
  permisos y la pantalla de mejora.
- **Prueba gratis sin tarjeta**, con todo incluido, contador visible de días
  y chips en lo que no incluye el plan.
- **Pantalla de mejora** al tocar algo bloqueado: qué hace, cuánto cuesta y
  que los datos no se pierden.
- **Resumen de uso** antes de que termine la prueba.
- Días de gracia y avisos antes de vencer. Si quitas algo de un plan, quien ya
  pagó lo conserva hasta su renovación.
- **Al pagar**: bienvenida al plan con fecha de renovación y comprobante (una
  vez), aviso al celular y mensaje e imagen de "pago recibido" listos para el
  administrador.
- **Inducción**: video corto, recorridos guiados sobre la pantalla real (botón
  "?"), datos de ejemplo para practicar.
- **Soporte dentro de la app**: reportar problema, sugerencia, hablar con una
  persona.
- **App instalable** (PWA) con su ícono y notificaciones que cada usuario
  elige.
- **Marca blanca** donde el cliente final ve el sistema.
- **Panel del dueño de la plataforma**: empresas con filtros, actividad en
  cifras (sin ver datos privados), pagos de suscripción, soporte.
- Ofertas con cupos y fechas **reales**. Nunca inventes testimonios ni cifras.

---

## 6. Seguridad y privacidad

- **Aislamiento por empresa en cada consulta** mediante una capa que agrega el
  filtro automáticamente, con pruebas que lo verifican.
- RLS activo en la base de datos.
- Roles con permisos claros (ej.: dueño, supervisor, cajero).
- Límite de intentos en inicio de sesión y acciones públicas.
- **Registro de cambios**: quién, qué y cuándo.
- Los logs del servidor **no guardan datos personales**.
- Secretos solo en variables de entorno. Nunca en el código, en commits ni en
  el chat.
- Archivos privados con enlaces firmados que vencen.
- Términos y privacidad aceptados, con versión.

---

## 7. Rendimiento

- Páginas públicas estáticas con revalidación; panel con esqueleto inmediato.
- Lo pesado (escáner, Excel, gráficos) se carga solo cuando se usa.
- Imágenes optimizadas al tamaño en que se muestran.
- Índices en lo que se busca; consultas en paralelo.
- Lighthouse móvil: **≥ 95** en la web pública, **≥ 90** en el resto.

---

## 8. Forma de trabajar

- Antes de cambiar, lee el código existente y reutiliza sus componentes.
- Cambios a la base de datos **solo como migraciones** que aplica el
  despliegue; nunca a mano en producción.
- Commits descriptivos en español; nunca reescribas la historia publicada.
- Después de publicar: confirma que el despliegue quedó listo, que la salud
  del sistema responde y que no hay errores nuevos en los logs.
- Entrega cada cambio con **capturas de antes y después** (celular y
  computadora).
- Antes de una tarea grande o de un gasto, confirma con el dueño.

---

## 9. Verificación obligatoria

### 9.1 Pruebas
- Pruebas unitarias de la lógica de negocio y del **aislamiento entre
  empresas**.
- Prueba en navegador real (Playwright) del flujo completo en tamaño celular,
  sin errores de consola.

### 9.2 Auditoría de encaje (nada se sale, nada se corta)
Corre este script contra el servidor local. Revisa cada ruta a 360, 390 y
430 px, con los tres tamaños de letra y en modo oscuro. Debe terminar con
`pantallas con problemas: 0`.

```js
// auditar-encaje.js · uso: BASE=http://localhost:3000 USUARIO=... CLAVE=... node auditar-encaje.js
const { chromium } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:3000'
const RUTAS = ['/dashboard' /* agrega aquí TODAS las pantallas, también las de detalle */]
const CONFIGS = [[360, 'muy-grande'], [390, 'muy-grande'], [390, 'grande'], [390, 'normal'], [430, 'muy-grande']]
// Ajusta cómo se activa el tamaño de letra en tu proyecto (sección 0)
const ponerTexto = (t) => { const h = document.documentElement; if (t === 'normal') delete h.dataset.texto; else h.dataset.texto = t; h.classList.add('dark') }

;(async () => {
  const b = await chromium.launch()
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage()
  await p.goto(`${BASE}/auth/login`)
  await p.fill('input[type=email]', process.env.USUARIO); await p.fill('input[type=password]', process.env.CLAVE)
  await p.click('button[type=submit]'); await p.waitForURL((u) => !u.pathname.startsWith('/auth'))
  let malas = 0
  for (const r of RUTAS) {
    const problemas = []
    for (const [w, texto] of CONFIGS) {
      await p.setViewportSize({ width: w, height: 844 })
      await p.goto(BASE + r, { waitUntil: 'networkidle' }); await p.keyboard.press('Escape')
      const res = await p.evaluate(([texto, W, poner]) => new Promise((ok) => {
        new Function('t', poner)(texto)
        setTimeout(() => {
          const visible = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.visibility !== 'hidden' && cs.display !== 'none' && r.width > 0 && !el.closest('[aria-hidden=true],[role=dialog]') }
          const fuera = []; const cortados = []
          for (const el of document.querySelectorAll('body *')) {
            const r = el.getBoundingClientRect()
            if (r.right > W + 1 && r.left < W && visible(el) && ![...el.children].some((c) => c.getBoundingClientRect().right > W + 1)) fuera.push(`${el.tagName.toLowerCase()} «${(el.innerText || '').trim().slice(0, 40)}»`)
            if (getComputedStyle(el).textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1 && visible(el)) cortados.push((el.innerText || '').trim().slice(0, 40))
          }
          ok({ ancho: document.documentElement.scrollWidth, fuera: fuera.slice(0, 5), cortados: cortados.slice(0, 5) })
        }, 350)
      }), [texto, w, ponerTexto.toString().replace(/^\(t\) => /, '')])
      if (res.ancho > w + 1 || res.fuera.length || res.cortados.length) problemas.push(`${w}px ${texto}: ancho=${res.ancho} se sale: ${res.fuera.join(' | ')} cortado: ${res.cortados.join(' | ')}`)
    }
    console.log(`${problemas.length ? '✗' : '✓'} ${r}`); problemas.forEach((x) => console.log('   ', x)); if (problemas.length) malas++
  }
  console.log('pantallas con problemas:', malas, 'de', RUTAS.length)
  await b.close()
})()
```

> Importante: mide contra el **ancho de la pantalla configurado** (`w`), no
> contra `window.innerWidth`. En un celular, si algo se sale, el navegador
> agranda el `innerWidth` (alejando la vista) y el problema queda escondido.

### 9.3 Contraste
Corre axe (`axe-core`) en cada pantalla, en claro y oscuro, a 390 y 1280 px.
Resultado esperado: **0 fallas de contraste**.

### 9.4 Producción
Despliegue listo, salud del sistema respondiendo, migraciones aplicadas y
logs sin errores nuevos.

---

## 10. Definición de terminado

Una función está terminada **solo si**:

- [ ] Funciona en celular y computadora, en claro y oscuro, con letra grande.
- [ ] Pasa la auditoría de encaje (0 problemas) y la de contraste (0 fallas).
- [ ] Tiene sus 4 estados: cargando, vacío, error y éxito.
- [ ] Sus textos cumplen la sección 2.6.
- [ ] Tiene pruebas y pasó la prueba en navegador real sin errores de consola.
- [ ] No expone datos de otra empresa ni guarda datos personales en logs.
- [ ] Está publicada y revisada en producción.
- [ ] Se entregó con capturas de antes y después.

---

## 11. Anexo: punto de venta (POS)

Aplica todo lo anterior y además:

**Caja**
- Venta en 3 toques: buscar o escanear → cobrar → recibo.
- Teclado numérico grande, productos frecuentes a un toque, búsqueda por
  nombre, código y código de barras.
- **Funciona sin internet**: guarda las ventas en el dispositivo y sincroniza
  al volver la conexión, sin duplicar.
- Apertura y cierre de caja con **arqueo** y diferencia registrada.
- Pago mixto (efectivo, tarjeta, transferencia) y cálculo del cambio.
- Ventas en espera; devoluciones y anulaciones con **PIN de supervisor** y
  motivo en el registro de cambios.

**Equipos**
- Impresora térmica de 58/80 mm (ESC/POS), cajón de dinero, lector de
  códigos. Reimpresión de cualquier ticket.

**Inventario**
- Existencias por sucursal, alerta de producto bajo, entradas por compra,
  ajustes con motivo, variantes (talla, color) y venta por peso.

**Impuestos y facturas**
- IVA configurable (15 % general en Nicaragua, con productos exentos).
- Numeración y formato de factura según la DGI; confirmarlo con un contador
  antes de lanzar.

**Reportes**
- Ventas por hora, producto, cajero y método de pago; utilidad con el costo
  de cada producto; cierre del día listo para enviar por WhatsApp.

**Para distintos negocios**
- Plantillas de arranque por giro (pulpería, ropa, ferretería, restaurante,
  farmacia) y multi-sucursal con el total para el dueño.
