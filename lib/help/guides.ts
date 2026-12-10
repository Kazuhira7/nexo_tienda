// In-app help ("cómo usar esta pantalla"): one guide per screen, per audience and vertical.
// Pure data + a matcher, safe on client and server. Texts follow DETALLES_QUE_EVITAR §2:
// Spanish of Nicaragua in "tú", short and concrete, buttons quoted «as labeled in the UI».
// Run the checks: node --experimental-strip-types --test lib/help/guides.test.ts

export type HelpRole = "owner" | "brand" | "staff";
export type HelpVertical = "restaurante" | "retail" | "colectivo";

export interface Guide {
  id:         string;
  /** Route patterns as in app/: "/marcas/[brandId]". Redirect-only aliases go here too. */
  routes:     string[];
  title:      string;
  /** One sentence. */
  summary:    string;
  /** 3–6 imperative steps, ≤ 20 words each. */
  steps:      string[];
  /** 0–3 things that avoid mistakes. */
  tips?:      string[];
  audience:   HelpRole[];
  /** Omitted = same guide for every vertical. */
  verticals?: HelpVertical[];
}

export interface HelpContext {
  role:     HelpRole;
  vertical: HelpVertical;
}

const OWNER: HelpRole[] = ["owner"];
const FLOOR: HelpRole[] = ["owner", "staff"];
const STORES: HelpVertical[] = ["retail", "colectivo"];

export const GUIDES: Guide[] = [
  // ── Inicio ──
  {
    id: "inicio-tienda", routes: ["/dashboard"], audience: OWNER, verticals: ["retail"],
    title: "Inicio",
    summary: "Cómo va tu tienda hoy y en la quincena, con los productos que se están acabando.",
    steps: [
      "Sigue «Primeros pasos» en orden: carga tus productos y haz tu primera venta.",
      "Toca «+ Nueva venta» para ir directo al punto de venta.",
      "Revisa «Ventas hoy» y «Productos activos».",
      "Atiende las «Alertas de stock bajo»: esos productos llegaron a su mínimo.",
      "Baja a «Top productos» y «Sin ventas este periodo» para ver qué se mueve en la quincena.",
    ],
    tips: ["«Primeros pasos» desaparece cuando terminas todos los pasos."],
  },
  {
    id: "inicio-colectivo", routes: ["/dashboard"], audience: OWNER, verticals: ["colectivo"],
    title: "Inicio",
    summary: "Cómo va el colectivo hoy, cuánto vendió cada marca en la quincena y qué se está acabando.",
    steps: [
      "Sigue «Primeros pasos» en orden: marcas, productos, acceso para cada marca y primera venta.",
      "Toca «+ Nueva venta» para ir directo al punto de venta.",
      "Revisa «Ventas hoy», «Marcas activas» y «Productos activos».",
      "En «Reporte quincenal» ves cuánto lleva vendido cada marca en la quincena.",
      "Atiende las «Alertas de stock bajo» y avísale a la marca que debe reponer.",
    ],
    tips: ["«Primeros pasos» desaparece cuando terminas todos los pasos."],
  },
  {
    id: "inicio-restaurante", routes: ["/dashboard"], audience: OWNER, verticals: ["restaurante"],
    title: "Inicio",
    summary: "Cómo va el restaurante hoy: ventas, mesas ocupadas y lo más vendido.",
    steps: [
      "Si ves «Para empezar a usar el salón», arma tu menú, crea tus mesas y los PIN.",
      "Revisa «Ventas hoy», «Mesas ocupadas», «En mesas ahora» y «Ticket promedio».",
      "Mira «Lo más vendido hoy» para saber qué platillos salen más.",
      "Usa «Accesos» para ir a Salón, Reportes, Menú, Mesas, Equipo o Caja.",
    ],
    tips: ["«En mesas ahora» es lo que está abierto y todavía no se ha cobrado."],
  },

  // ── Vender (tiendas) ──
  {
    id: "vender-tienda", routes: ["/ventas/nueva"], audience: OWNER, verticals: ["retail"],
    title: "Vender",
    summary: "Registra una venta: buscas el producto, eliges cómo paga el cliente y la confirmas.",
    steps: [
      "Escribe el código o el nombre del producto, o pásalo por el lector, y toca «Agregar».",
      "Ajusta la cantidad con − y +; la equis quita el producto de la venta.",
      "Si hay rebaja, escríbela en «Dto:» de cada producto o en «Descuento total».",
      "Si el cliente está registrado, elígelo en «Cliente (opcional)».",
      "Elige en «¿Cómo paga?» la forma de pago: sin eso no se puede confirmar.",
      "Toca «Confirmar venta» y luego «Ver recibo» o «Nueva venta».",
    ],
    tips: [
      "«Dto:» es por unidad: si vendes 3, el descuento se aplica 3 veces.",
      "No deja vender más de lo que hay en existencia; si no cuadra, ajusta el stock en Inventario.",
      "Para fiar, activa el fiado en Configuración → Cobros; luego elige el cliente y «Fiado».",
    ],
  },
  {
    id: "vender-colectivo", routes: ["/ventas/nueva"], audience: OWNER, verticals: ["colectivo"],
    title: "Vender",
    summary: "Registra una venta con productos de una o varias marcas y elige cómo paga el cliente.",
    steps: [
      "Escribe el código o el nombre del producto y toca «Agregar»; debajo ves de qué marca es.",
      "Ajusta la cantidad con − y +; la equis quita el producto de la venta.",
      "Si hay rebaja, escríbela en «Dto:» de cada producto o en «Descuento total».",
      "Si el cliente está registrado, elígelo en «Cliente (opcional)».",
      "Elige en «¿Cómo paga?» la forma de pago: sin eso no se puede confirmar.",
      "Toca «Confirmar venta» y luego «Ver recibo» o «Nueva venta».",
    ],
    tips: [
      "El «Descuento total» se reparte entre las marcas según lo que vendió cada una.",
      "«Dto:» es por unidad: si vendes 3, el descuento se aplica 3 veces.",
      "Cada venta cuenta para la liquidación de su marca; anula en Ventas si te equivocaste.",
    ],
  },

  // ── Ventas ──
  {
    id: "ventas-tienda", routes: ["/ventas"], audience: OWNER, verticals: ["retail"],
    title: "Ventas",
    summary: "Las ventas de los últimos 30 días con su total, forma de pago y recibo.",
    steps: [
      "Cambia «Desde» y «Hasta» para ver otro rango de fechas.",
      "Filtra por «Método de pago» para ver solo efectivo, tarjeta, transferencia o mixto.",
      "Toca «Recibo» (en el celular, «Ver recibo») para ver o imprimir el comprobante.",
      "Para anular, toca «Anular» y confirma con «Sí, anular»; el stock regresa al inventario.",
      "Toca «Limpiar filtros» para volver a los últimos 30 días.",
    ],
    tips: [
      "Anular no se puede deshacer. «Anular» solo aparece en pantalla ancha, no en el celular.",
      "Si hay más de 200 ventas, la lista muestra las 200 más recientes; el total sí suma todas.",
    ],
  },
  {
    id: "ventas-colectivo", routes: ["/ventas"], audience: OWNER, verticals: ["colectivo"],
    title: "Ventas",
    summary: "Las ventas de los últimos 30 días con sus marcas, total, forma de pago y recibo.",
    steps: [
      "Cambia «Desde» y «Hasta» para ver otro rango de fechas.",
      "Filtra por «Marca» para ver solo las ventas con productos de esa marca.",
      "Filtra por «Método de pago» si buscas efectivo, tarjeta, transferencia o mixto.",
      "Toca «Recibo» (en el celular, «Ver recibo») para ver o imprimir el comprobante.",
      "Para anular, toca «Anular» y confirma con «Sí, anular»; el stock regresa al inventario.",
    ],
    tips: [
      "Una venta anulada sale de la liquidación de su marca. No se puede deshacer.",
      "«Anular» solo aparece en pantalla ancha, no en el celular.",
      "Si hay más de 200 ventas, la lista muestra las 200 más recientes; el total sí suma todas.",
    ],
  },
  {
    id: "recibo-venta", routes: ["/ventas/[saleId]"], audience: OWNER, verticals: STORES,
    title: "Recibo de venta",
    summary: "El comprobante de una venta con sus productos, descuentos, total y forma de pago.",
    steps: [
      "Revisa los productos, el «Subtotal», el «Descuento» y el «TOTAL».",
      "Toca «Imprimir / Guardar PDF» para sacarlo en papel o guardarlo y mandarlo.",
      "Toca «Ventas» arriba para volver a la lista.",
    ],
    tips: ["Si dice «VENTA ANULADA», esa venta ya no cuenta en los totales."],
  },

  // ── Caja ──
  {
    id: "caja-tienda", routes: ["/caja"], audience: OWNER, verticals: STORES,
    title: "Caja",
    summary: "Abre la caja con el fondo inicial y ciérrala contando córdobas y dólares contra lo que debe haber.",
    steps: [
      "Al empezar el día, escribe el «Fondo inicial (C$)» y toca «Abrir caja».",
      "Revisa «Hoy según ventas»: efectivo, tarjeta y transferencia, con los abonos de fiado.",
      "Al cerrar, cuenta y escribe «Córdobas contados» y, si hay, «Dólares contados».",
      "Fíjate si dice «Caja cuadrada», «Sobra dinero» o «Falta dinero» en la caja.",
      "Si no cuadra, explica por qué en la nota y toca «Guardar cierre».",
      "Toca «Imprimir cierre» para sacarlo en la impresora de tickets y firmarlo.",
    ],
    tips: [
      "Debe haber: fondo más ventas y abonos en efectivo, menos gastos pagados de la caja.",
      "Los dólares se suman a la tasa de Configuración → General.",
      "Lo fiado no entra en la caja: se cobra en Créditos.",
    ],
  },
  {
    id: "cuadre", routes: ["/cuadre"], audience: OWNER, verticals: STORES,
    title: "Cuadre",
    summary: "Dónde debe estar el dinero del periodo: en caja, en la terminal y en cada cuenta.",
    steps: [
      "Elige la quincena con las flechas o la lista de arriba.",
      "Revisa «Dónde debe estar el dinero»: efectivo, tarjeta y cada cuenta de transferencia.",
      "Escribe lo que contaste o lo que te llegó al banco; verás si cuadra, faltan o sobran.",
      "Revisa la tabla: cuánto vendió cada marca por cada forma de pago y cuánto le entregas.",
      "Toca «Descargar Excel» para guardarlo o enviarlo; las sumas son fórmulas.",
    ],
    tips: [
      "Las cuentas de transferencia y la comisión del POS se ponen en Configuración → Cobros.",
      "«Le entregas» usa las mismas reglas que Liquidaciones.",
      "Lo que escribes al cuadrar se queda en este equipo; no se guarda.",
    ],
  },
  {
    id: "caja-restaurante", routes: ["/caja"], audience: OWNER, verticals: ["restaurante"],
    title: "Caja",
    summary: "Abre la caja con el fondo inicial y ciérrala comparando el efectivo esperado con el contado.",
    steps: [
      "Al empezar el día, escribe el «Fondo inicial (C$)» y toca «Abrir caja».",
      "Revisa «Hoy según ventas»: efectivo, tarjeta y transferencia.",
      "Al cerrar, cuenta y escribe «Córdobas contados» y, si hay, «Dólares contados».",
      "Fíjate si dice «Caja cuadrada», «Sobra dinero» o «Falta dinero» en la caja.",
      "Si no cuadra, explica por qué en la nota y toca «Guardar cierre».",
      "Toca «Imprimir cierre» para sacarlo en la impresora de tickets y firmarlo.",
    ],
    tips: [
      "Sin caja abierta no se puede cobrar. También se abre desde el Salón con PIN.",
      "Debe haber: fondo más cobros en efectivo, menos gastos pagados de la caja.",
      "Si te equivocaste, toca «Corregir» en el fondo o «Actualizar cierre».",
    ],
  },

  // ── Clientes ──
  {
    id: "clientes-tienda", routes: ["/clientes"], audience: OWNER, verticals: STORES,
    title: "Clientes",
    summary: "Tus clientes frecuentes con teléfono, correo y notas.",
    steps: [
      "Toca «+ Nuevo cliente» y escribe el nombre; lo demás es opcional.",
      "Agrega teléfono, correo y notas, y toca «Guardar».",
      "Toca «Editar» para corregir sus datos.",
      "Al vender, elígelo en «Cliente (opcional)» para que la venta quede a su nombre.",
      "Para cargar o actualizar muchos de una vez, usa «Importar desde Excel» o «Descargar Excel».",
    ],
  },
  {
    id: "clientes-restaurante", routes: ["/clientes"], audience: OWNER, verticals: ["restaurante"],
    title: "Clientes",
    summary: "Tu lista de clientes frecuentes con teléfono, correo y notas.",
    steps: [
      "Toca «+ Nuevo cliente» y escribe el nombre; lo demás es opcional.",
      "Agrega teléfono, correo y notas, por ejemplo alergias o su mesa preferida, y toca «Guardar».",
      "Toca «Editar» para corregir sus datos.",
      "Para cargar o actualizar muchos de una vez, usa «Importar desde Excel» o «Descargar Excel».",
    ],
    tips: ["Por ahora el cliente no se elige al cobrar una orden; esta lista es tu agenda."],
  },
  {
    id: "clientes-importar", routes: ["/clientes/importar"], audience: OWNER,
    title: "Importar clientes desde Excel",
    summary: "Carga o actualiza tu lista de clientes de una vez desde tu hoja de Excel.",
    steps: [
      "Arrastra tu archivo .xlsx o .csv al recuadro, o tócalo para elegirlo.",
      "En «Elige qué columna es cada dato» revisa los ejemplos y toca «Revisar clientes».",
      "En «Revisa antes de importar» mira cuántos son nuevos, cuántos se actualizan y qué filas fallan.",
      "Toca «Importar … clientes» y espera el resultado.",
      "Para actualizar los que ya tienes, toca «Descargar mis clientes», edítalos en Excel y súbelos.",
    ],
    tips: [
      "Un cliente con el mismo teléfono, o el mismo nombre sin teléfono, se actualiza en vez de repetirse.",
      "Las celdas vacías no borran nada. La dirección se guarda en las notas.",
    ],
  },

  // ── Inventario ──
  // ── Créditos (fiado) ──
  {
    id: "creditos", routes: ["/creditos"], audience: OWNER,
    title: "Créditos",
    summary: "Quién te debe por fiado, cuánto está vencido y a quién cobrarle primero.",
    steps: [
      "Arriba ves lo que te deben en total, lo vencido y lo que aún no vence.",
      "Toca «Vencidos» para ver solo a quienes ya se pasaron del plazo.",
      "Toca un cliente para ver sus compras fiadas y registrar su abono.",
    ],
    tips: [
      "Los primeros de la lista son los que llevan más días vencidos.",
      "El fiado se activa y se le pone plazo en Configuración → Cobros.",
    ],
  },
  {
    id: "credito-cliente", routes: ["/creditos/[customerId]"], audience: OWNER,
    title: "Cuenta del cliente",
    summary: "Las compras fiadas de un cliente, lo que falta de cada una y sus abonos.",
    steps: [
      "Revisa cuánto debe y qué compras están vencidas.",
      "Cuando pague, toca «Registrar abono», escribe cuánto y elige cómo pagó.",
      "Toca «Enviar estado de cuenta» para mandarle por WhatsApp lo que debe.",
      "Si registraste un abono por error, toca «Anular» en ese abono.",
    ],
    tips: [
      "Cada abono paga primero la compra más vieja.",
      "Los abonos en efectivo entran en la caja del día.",
      "No se puede abonar más de lo que debe.",
    ],
  },

  // ── Gastos ──
  {
    id: "gastos", routes: ["/gastos"], audience: OWNER,
    title: "Gastos",
    summary: "Anota lo que pagas para que el negocio funcione y mira cuánto te queda en el mes.",
    steps: [
      "Toca «Registrar gasto», elige de qué fue y escribe el monto.",
      "Si lo pagaste con dinero de la caja de hoy, marca esa casilla.",
      "Revisa «Utilidad del mes»: lo que entró menos lo que costó.",
      "Usa las flechas para ver meses anteriores.",
    ],
    tips: [
      "La mercadería para vender va como Entrada en Inventario, no como gasto.",
      "Si borras un gasto, deja de contar en la utilidad.",
    ],
  },

  {
    id: "inventario-tienda", routes: ["/inventario"], audience: OWNER, verticals: ["retail"],
    title: "Inventario",
    summary: "Tus productos con código, precio y existencias: aquí los creas, editas y ajustas.",
    steps: [
      "Toca «+ Nuevo producto» y llena código, nombre, precio y existencias.",
      "Para cargar muchos de una vez, usa «Importar desde Excel» en el menú.",
      "Cuando llegue mercadería, toca «Movimiento», elige «Entrada» y escribe la cantidad y, si quieres, el costo.",
      "Si el conteo no cuadra o algo se dañó, elige «Ajuste» y escribe el motivo.",
      "Toca «Kardex» para ver cada entrada y salida del producto con lo que quedó después.",
      "Toca «Editar» para cambiar precio, costo, foto o la «Alerta stock bajo».",
    ],
    tips: [
      "«Bajo» quiere decir que el stock llegó a su alerta o menos; también sale en Inicio.",
      "Las existencias nunca pueden quedar negativas, y cada cambio queda en el kardex con su motivo.",
      "«Descargar Excel» baja tu inventario; edítalo y súbelo en «Importar desde Excel» para actualizarlo.",
    ],
  },
  {
    id: "inventario-colectivo", routes: ["/inventario"], audience: OWNER, verticals: ["colectivo"],
    title: "Inventario",
    summary: "Los productos de todas las marcas con código, precio y existencias.",
    steps: [
      "Toca «+ Nuevo producto», elige la «Marca» y llena código, nombre, precio y stock.",
      "Toca «Descargar Excel» para bajar todas las marcas o una sola; súbelo editado en «Importar desde Excel».",
      "Cuando una marca traiga producto, toca «Movimiento», elige «Entrada» y escribe la cantidad.",
      "Cuando se lleve lo que no vendió, elige «Retiro»; si el conteo no cuadra, «Ajuste» con su motivo.",
      "Toca «Kardex» para ver cada entrada, venta y retiro del producto con lo que quedó después.",
      "Toca «Editar» para cambiar precio, foto o la «Alerta stock bajo».",
    ],
    tips: [
      "Primero crea la marca en Marcas: sin marca el producto no se guarda.",
      "Cada marca ve este inventario y su kardex en su portal, en «Mi inventario».",
      "Las existencias nunca pueden quedar negativas, y cada cambio queda en el kardex con su motivo.",
    ],
  },
  {
    id: "kardex-tienda", routes: ["/inventario/[productId]"], audience: OWNER, verticals: ["retail"],
    title: "Kardex del producto",
    summary: "Cada entrada, venta, ajuste y retiro de este producto, con las existencias que quedaron después.",
    steps: [
      "Toca «Entrada» cuando llegue mercadería; con el costo por unidad calculamos el costo promedio.",
      "Toca «Ajuste» y luego «Conté» para escribir lo que contaste: el sistema calcula la diferencia.",
      "Toca «Retiro» para una devolución al proveedor u otra salida.",
      "Toca «Venta #…» para ver el recibo de esa venta.",
      "Toca «Descargar kardex» para tenerlo completo en Excel.",
    ],
    tips: [
      "Las ventas y anulaciones se anotan solas; no tienes que registrarlas aquí.",
      "Un ajuste siempre pide motivo, para que sepas después por qué cambió.",
    ],
  },
  {
    id: "kardex-colectivo", routes: ["/inventario/[productId]"], audience: OWNER, verticals: ["colectivo"],
    title: "Kardex del producto",
    summary: "Lo que la marca trajo, lo que se vendió y lo que se llevó, con las existencias que quedaron después.",
    steps: [
      "Toca «Entrada de la marca» cuando la marca traiga producto.",
      "Toca «Retiro de la marca» cuando se lleve lo que no se vendió.",
      "Toca «Ajuste» y luego «Conté» para escribir lo que contaste: el sistema calcula la diferencia.",
      "Toca «Venta #…» para ver el recibo de esa venta.",
      "Toca «Descargar kardex» para mandárselo a la marca en Excel.",
    ],
    tips: [
      "Las ventas y anulaciones se anotan solas.",
      "La marca ve este mismo kardex en su portal.",
    ],
  },

  // ── Importar ──
  {
    id: "importar-tienda", routes: ["/importar"], audience: OWNER, verticals: ["retail"],
    title: "Importar desde Excel",
    summary: "Carga o actualiza muchos productos de una vez desde tu hoja de Excel, tal como la tienes.",
    steps: [
      "Arrastra tu archivo .xlsx o .csv al recuadro, o tócalo para elegirlo.",
      "En «Elige qué columna es cada dato» revisa los ejemplos y corrige la columna que no cuadre.",
      "Si tu archivo no tiene códigos, marca «Generar códigos automáticamente» y toca «Revisar productos».",
      "En «Revisa antes de importar» mira cuántos son nuevos, cuántos se actualizan y qué filas fallan.",
      "Toca «Importar … productos» y espera el resultado.",
      "Para actualizar lo que ya tienes, toca «Descargar mi inventario», edítalo en Excel y súbelo.",
    ],
    tips: [
      "Si el código ya existe, se actualiza ese producto; las celdas vacías no borran nada.",
      "Los productos nuevos necesitan precio. Las filas vacías y de totales se ignoran solas.",
      "Un archivo .xls antiguo no se lee: ábrelo en Excel y guárdalo como .xlsx.",
    ],
  },
  {
    id: "importar-colectivo", routes: ["/importar"], audience: OWNER, verticals: ["colectivo"],
    title: "Importar desde Excel",
    summary: "Carga o actualiza los productos de todas las marcas de una vez desde tu hoja de Excel.",
    steps: [
      "Arrastra tu archivo .xlsx o .csv al recuadro; necesita una columna con la marca de cada producto.",
      "En «Elige qué columna es cada dato» revisa los ejemplos, corrige lo que no cuadre y toca «Revisar productos».",
      "En «Revisa antes de importar» mira cuántos son nuevos, cuántos se actualizan y qué filas fallan.",
      "Si salen marcas nuevas, revisa los nombres y marca «Sí, crear esta marca».",
      "Toca «Importar … productos» y espera el resultado.",
      "Para actualizar lo que ya tienes, toca «Descargar mi inventario», edítalo en Excel y súbelo.",
    ],
    tips: [
      "Una letra distinta crea otra marca. Si aparece «¿Es …?», corrige el nombre en Excel.",
      "Las marcas nuevas se crean sin mensualidad ni comisión: configúralas después en Marcas.",
      "Si el código ya existe, se actualiza ese producto; las celdas vacías no borran nada. Sin códigos, márcalos para generarlos.",
    ],
  },

  // ── Marcas (colectivo) ──
  {
    id: "marcas", routes: ["/marcas"], audience: OWNER, verticals: ["colectivo"],
    title: "Marcas",
    summary: "Las marcas que venden en tu tienda, con su mensualidad, comisión y acceso a su portal.",
    steps: [
      "Toca «+ Nueva marca» y escribe nombre, contacto, teléfono y correo.",
      "Pon la «Mensualidad (C$)» y la «Comisión (%)» que le cobras, y elige «Día 1» o «Día 15».",
      "Toca «Guardar». Para cargar o actualizar muchas de una vez, usa «Importar desde Excel».",
      "Toca «Dar acceso a la marca», escribe nombre, correo y contraseña, y toca «Dar acceso».",
      "Toca «Copiar mensaje» y mándaselo a la marca por WhatsApp.",
      "Toca «Estado de cuenta» para ver lo que le debes y sus movimientos.",
    ],
    tips: [
      "La contraseña no se guarda: si cierras sin copiar el mensaje, tendrás que crear otra.",
      "Día 15: se descuenta de las ventas del 1 al 15. Día 1: de las ventas del 16 al fin de mes.",
      "Si apagas «Activa», el acceso de esa marca a su portal queda en pausa.",
    ],
  },
  {
    id: "marcas-importar", routes: ["/marcas/importar"], audience: OWNER, verticals: ["colectivo"],
    title: "Importar marcas desde Excel",
    summary: "Carga o actualiza las marcas del colectivo de una vez desde tu hoja de Excel.",
    steps: [
      "Arrastra tu archivo .xlsx o .csv al recuadro, o tócalo para elegirlo.",
      "En «Elige qué columna es cada dato» revisa los ejemplos y toca «Revisar marcas».",
      "En «Revisa antes de importar» mira cuántas son nuevas, cuántas se actualizan y qué filas fallan.",
      "Toca «Importar … marcas» y espera el resultado.",
      "Para actualizar las que ya tienes, toca «Descargar mis marcas», edítalas en Excel y súbelas.",
    ],
    tips: [
      "Una marca que ya existe se reconoce por el nombre, sin importar mayúsculas ni tildes.",
      "Las celdas vacías no borran nada y ninguna marca se desactiva.",
      "El día de cobro es 1 o 15; también entiende «primero» y «quincena».",
    ],
  },
  {
    id: "entregas", routes: ["/entregas", "/entregas/nueva", "/entregas/[id]"], audience: OWNER, verticals: ["colectivo"],
    title: "Entregas de las marcas",
    summary: "La mercadería que traen las marcas: la revisas al recibirla y solo entonces entra al inventario.",
    steps: [
      "Abre una entrega «Por revisar» cuando llegue la mercadería.",
      "Compara cada producto con lo que llegó y corrige código, precio o piezas.",
      "Quita lo que no llegó con la X y agrega lo que trajo de más.",
      "Toca «Confirmar y sumar al inventario».",
      "Si viene muy mal, toca «Devolver a la marca» y escribe qué debe corregir.",
    ],
    tips: [
      "Si una marca no usa su portal, toca «Anotar entrega de una marca» y hazla tú.",
      "La marca ve qué corregiste en cada producto.",
    ],
  },
  {
    id: "marca-estado-de-cuenta", routes: ["/marcas/[brandId]"], audience: OWNER, verticals: ["colectivo"],
    title: "Estado de cuenta de la marca",
    summary: "Lo que le debes a una marca, su mensualidad pendiente y cada movimiento de dinero con ella.",
    steps: [
      "Mira «Por pagar a la marca»: lo vendido, menos comisión, menos lo que ya le pagaste.",
      "Mira «Mensualidad pendiente»: lo cargado de mensualidad menos lo que la marca ya pagó.",
      "Para dinero fuera de una liquidación, toca «Movimiento» y elige el tipo.",
      "Escribe el monto, elige el método de pago y la fecha, y toca «Registrar».",
      "Revisa abajo «Liquidaciones»: cada periodo dice «Pagada» o «Falta pagar».",
    ],
    tips: [
      "El pago de una liquidación se registra en Liquidaciones con «Marcar pagada», no aquí.",
      "«Cargar mensualidad» es solo para cobros extra: la mensualidad ya se carga al liquidar.",
      "Los movimientos que vienen de una liquidación no se borran uno por uno.",
    ],
  },
  {
    id: "reporte-marca", routes: ["/reporte/[brandId]"], audience: OWNER, verticals: ["colectivo"],
    title: "Reporte de ventas de la marca",
    summary: "La hoja con las ventas de una marca en un periodo y lo que le toca, lista para imprimir.",
    steps: [
      "Ábrelo desde Liquidaciones con «Ver reporte» en la tarjeta de la marca.",
      "Revisa «Total vendido», «Artículos vendidos» y «Descuentos».",
      "Revisa el detalle venta por venta y, al final, el neto a entregar.",
      "Toca «Imprimir / Guardar PDF» y, en el diálogo, elige guardar como PDF para mandarlo.",
    ],
    tips: ["Si dice «Vista previa», los montos todavía pueden cambiar hasta que liquides."],
  },
  {
    id: "liquidaciones", routes: ["/liquidaciones"], audience: OWNER, verticals: ["colectivo"],
    title: "Liquidaciones",
    summary: "Cuánto le toca a cada marca por periodo: ventas, comisión, mensualidad y neto a entregar.",
    steps: [
      "Elige el periodo con las flechas o la lista de arriba.",
      "Revisa en cada marca «Ventas», «Comisión», «Mensualidad» y «Neto a entregar».",
      "Cuando el periodo ya cerró, toca «Liquidar», revisa los montos y toca «Confirmar liquidación».",
      "Al entregar el dinero, toca «Marcar pagada» y elige «Efectivo», «POS» o «Transferencia».",
      "Revisa la «Fecha del pago» y toca «Registrar pago».",
      "Si te pide volver a liquidar porque cambiaron las ventas, toca «Volver a liquidar».",
    ],
    tips: [
      "Un periodo abierto es solo vista previa: «Liquidar» aparece desde el día después del cierre.",
      "La mensualidad se descuenta una vez al mes, en la quincena de su día: 1 o 15.",
      "Si la mensualidad es mayor que lo vendido, la marca te queda debiendo; regístralo cuando pague.",
    ],
  },

  // ── Restaurante: administración ──
  {
    id: "menu", routes: ["/menu"], audience: OWNER, verticals: ["restaurante"],
    title: "Menú",
    summary: "Tus categorías y platillos con precio, foto, extras y si están disponibles.",
    steps: [
      "Toca «+ Categoría» y crea las tuyas, por ejemplo Platos fuertes o Postres.",
      "Toca «+ Platillo» y pon nombre, categoría, precio y si se prepara en cocina o barra.",
      "Crea grupos con «+ Extras», como Término de la carne, y asígnalos a cada platillo.",
      "Si se acaba un platillo, apaga su interruptor para marcarlo «Agotado».",
      "Toca «Editar» para cambiar precio, foto o descripción.",
    ],
    tips: [
      "Un platillo «Agotado» sigue a la vista, pero el mesero no lo puede pedir.",
      "Si apagas «Activo» en el platillo, desaparece del menú del salón.",
      "El costo solo lo ves tú; sirve para saber tu ganancia.",
    ],
  },
  {
    id: "mesas", routes: ["/mesas"], audience: OWNER, verticals: ["restaurante"],
    title: "Mesas",
    summary: "Las áreas y mesas de tu local, tal como aparecen en el Salón.",
    steps: [
      "Toca «+ Área» y crea, por ejemplo, Salón o Terraza.",
      "Toca «+ Mesas», elige el área y el rango: nombre base Mesa, desde 1 hasta 10.",
      "Pon los «Puestos» y toca «Guardar».",
      "Apaga el interruptor de una mesa que no estés usando.",
      "Toca «Editar» para cambiar nombre, puestos u orden de una mesa.",
    ],
    tips: [
      "Al eliminar un área, sus mesas no se borran: quedan sin área.",
      "Cada mesa activa tiene su propio QR en Configuración, «Carta digital y QR».",
    ],
  },
  {
    id: "equipo", routes: ["/equipo"], audience: OWNER, verticals: ["restaurante"],
    title: "Equipo",
    summary: "Las personas que trabajan en el salón, cada una con su PIN de 4 dígitos y sus permisos.",
    steps: [
      "Toca «Crear mi PIN» para agregarte; lo necesitas para cobrar o autorizar en el salón.",
      "Toca «+ Persona», escribe el nombre y elige el puesto: Mesero, Cajero, Cocina o Gerente / Admin.",
      "Revisa los «Permisos»: el puesto los llena solo, pero puedes cambiarlos uno por uno.",
      "Escribe un PIN de 4 dígitos distinto para cada persona y toca «Guardar».",
      "Cuando alguien deje de trabajar, desactívalo con su interruptor.",
    ],
    tips: [
      "«Sin PIN» quiere decir que esa persona todavía no puede entrar.",
      "Cambiar el PIN de alguien cierra sus sesiones abiertas.",
      "Si a alguien le falta un permiso, puede pedir el PIN de quien sí lo tenga.",
    ],
  },
  {
    id: "reportes", routes: ["/reportes"], audience: OWNER, verticals: ["restaurante"],
    title: "Reportes",
    summary: "Las ventas del restaurante por hora, día, platillo, categoría, mesero y método de pago.",
    steps: [
      "Elige «Hoy», «Ayer», «7 días» o «Este mes».",
      "Para otro rango, pon las dos fechas y toca «Ver».",
      "Revisa «Ventas», «Órdenes cobradas», «Ticket promedio» y «Personas atendidas».",
      "Revisa «Cancelaciones y anulaciones»: quién, cuándo y por qué.",
      "Toca una orden en «Órdenes cerradas» para ver su detalle y reimprimir el recibo.",
    ],
    tips: ["«Personas atendidas» solo cuenta las mesas, no las órdenes para llevar."],
  },
  {
    id: "reporte-orden", routes: ["/reportes/orden/[id]"], audience: OWNER, verticals: ["restaurante"],
    title: "Detalle de la orden",
    summary: "El ticket de una orden cerrada, quién la atendió y, si se canceló, el motivo.",
    steps: [
      "Revisa los platillos, el descuento y los pagos registrados.",
      "Si la orden fue cancelada, lee el «Motivo».",
      "Toca «Reimprimir recibo» si el cliente pide otra copia.",
      "Toca la flecha de arriba para volver a Reportes.",
    ],
  },

  // ── Cuenta y configuración ──
  {
    id: "perfil", routes: ["/perfil"], audience: OWNER,
    title: "Mi perfil",
    summary: "Tu nombre y tu contraseña de acceso.",
    steps: [
      "Cambia tu «Nombre completo» y toca «Guardar cambios».",
      "En «Seguridad», escribe la «Nueva contraseña», de al menos 8 caracteres.",
      "Repítela en «Confirmar contraseña» y toca «Cambiar contraseña».",
    ],
    tips: ["El correo no se cambia desde aquí; pídelo a soporte."],
  },
  {
    id: "configuracion-cobros", routes: ["/configuracion/cobros"], audience: OWNER, verticals: STORES,
    title: "Configuración: Cobros",
    summary: "A qué cuentas te transfieren, la comisión del POS para las marcas y si vendes fiado.",
    steps: [
      "Si te transfieren a cuentas de varias personas, toca «Agregar cuenta» y ponle un nombre.",
      "Al cobrar con transferencia se elige a cuál entró el dinero.",
      "En un colectivo, escribe la «Comisión (%)» del POS si se la pasas a las marcas.",
      "Para vender a crédito, activa «Fiado» y elige el plazo para pagar.",
      "Toca «Guardar cobros».",
    ],
    tips: [
      "Con una sola cuenta, deja la lista vacía.",
      "La comisión del POS se descuenta solo sobre lo vendido con tarjeta.",
      "Si apagas el fiado, lo que ya te deben sigue en Créditos.",
    ],
  },
  {
    id: "configuracion-general", routes: ["/configuracion"], audience: OWNER, verticals: ["retail", "restaurante"],
    title: "Configuración: General",
    summary: "El nombre de tu negocio, la moneda y la tasa de cambio.",
    steps: [
      "Revisa el «Nombre del negocio».",
      "Elige la moneda: «Córdoba (NIO)» o «Dólar (USD)».",
      "Pon la «Tasa de cambio (C$ por $1 USD)» que usas.",
      "Toca «Guardar configuración».",
    ],
    tips: [
      "Los precios se guardan en córdobas; en dólares solo se muestran convertidos con tu tasa.",
      "El «Identificador (slug)» no se puede cambiar.",
    ],
  },
  {
    id: "configuracion-general-colectivo", routes: ["/configuracion"], audience: OWNER, verticals: ["colectivo"],
    title: "Configuración: General",
    summary: "El nombre, la moneda, cómo les cobras a las marcas y cada cuánto liquidas.",
    steps: [
      "Revisa el «Nombre del negocio», la moneda y la «Tasa de cambio».",
      "En «Modelo de cobro a marcas» elige mensualidad, comisión, las dos o «Sin cobro».",
      "En «Periodo de liquidación» elige «Quincenal» o «Mensual».",
      "Toca «Guardar configuración».",
    ],
    tips: [
      "Las liquidaciones ya guardadas no cambian; las que faltan se calculan con lo nuevo.",
      "El monto de la mensualidad y la comisión de cada marca se ponen en Marcas.",
    ],
  },
  {
    id: "configuracion-marca", routes: ["/configuracion/marca", "/mi-negocio"], audience: OWNER, verticals: STORES,
    title: "Configuración: Marca",
    summary: "El logo, el eslogan y el color de tu negocio.",
    steps: [
      "Toca «Subir logo» y elige la imagen.",
      "Escribe tu «Eslogan», una frase corta.",
      "Elige el «Color de tu marca» o toca el círculo con + para otro color.",
      "Toca «Guardar cambios».",
    ],
  },
  {
    id: "configuracion-marca-restaurante", routes: ["/configuracion/marca", "/mi-negocio"], audience: OWNER, verticals: ["restaurante"],
    title: "Configuración: Marca y ticket",
    summary: "El logo, el color y lo que sale impreso en la pre-cuenta y el recibo.",
    steps: [
      "Toca «Subir logo», escribe tu «Eslogan» y elige el «Color de tu marca».",
      "En «Tu ticket» llena encabezado, teléfono, dirección, RUC, redes y mensaje al pie.",
      "Elige el «Ancho del papel» y la «Propina sugerida en la pre-cuenta».",
      "Revisa la «Vista previa del ticket» y toca «Guardar cambios».",
    ],
    tips: ["«Imprimir el QR de la carta» solo funciona si ya publicaste tu carta."],
  },
  {
    id: "carta-digital", routes: ["/configuracion/carta"], audience: OWNER, verticals: ["restaurante"],
    title: "Carta digital y QR",
    summary: "Publica tu menú para que tus clientes lo vean en su celular con un enlace o un QR.",
    steps: [
      "Activa «Publicar mi carta»; mientras está apagada, nadie la ve.",
      "Toca «Ver mi carta» para revisarla como la ve el cliente.",
      "Copia el enlace y compártelo por WhatsApp o en tus redes.",
      "Toca «Descargar QR» para ponerlo en la puerta, volantes o Instagram.",
      "Toca «Imprimir tarjetas QR» para sacar una tarjeta por mesa.",
    ],
    tips: ["Solo salen los platillos activos. Las fotos se agregan en Menú."],
  },
  {
    id: "tarjetas-qr", routes: ["/configuracion/carta/tarjetas", "/mi-negocio/qr"], audience: OWNER, verticals: ["restaurante"],
    title: "Tarjetas QR para tus mesas",
    summary: "Tarjetas para imprimir, una por mesa y una general, con el QR de tu carta.",
    steps: [
      "Revisa que tu carta esté publicada; si no, los códigos no abren nada.",
      "Toca «Imprimir tarjetas»; salen en hoja tamaño carta.",
      "Imprímelas en papel grueso o en acrílico.",
      "Pon cada tarjeta en su mesa: al escanearla, el cliente ve en qué mesa está.",
      "Usa la tarjeta «Nuestro menú» en la puerta, la caja o tus redes.",
    ],
  },
  {
    id: "suscripcion", routes: ["/configuracion/suscripcion"], audience: OWNER,
    title: "Suscripción",
    summary: "Tu plan, cuánto pagas al mes, hasta cuándo está pagado y el contrato.",
    steps: [
      "Revisa la «Mensualidad» y la fecha de «Pagado hasta» o «Tu prueba termina».",
      "Si el contrato está pendiente, toca «Leer y aceptar».",
      "Para pagar, toca «Pagar o pedir ayuda por WhatsApp».",
      "Paga por transferencia o en efectivo y espera la confirmación por WhatsApp.",
    ],
    tips: ["Se paga mes a mes, por adelantado."],
  },
  {
    id: "contrato", routes: ["/configuracion/suscripcion/contrato"], audience: OWNER,
    title: "Contrato de servicio",
    summary: "El contrato de Ventti con tu negocio, para leerlo, aceptarlo e imprimirlo.",
    steps: [
      "Lee el contrato completo.",
      "Marca la casilla «Leí y acepto…» y toca «Aceptar contrato».",
      "Toca «Imprimir» si quieres una copia en papel o en PDF.",
      "Toca «Suscripción» arriba para volver.",
    ],
    tips: ["Al aceptar se guardan la fecha, la hora, la versión del contrato y tu usuario."],
  },
  {
    id: "sistema", routes: ["/configuracion/sistema"], audience: OWNER, verticals: STORES,
    title: "Configuración: Sistema",
    summary: "El modo oscuro de este dispositivo, tu cuenta y el contacto con soporte.",
    steps: [
      "En «Este dispositivo», activa o apaga el «Modo oscuro».",
      "Toca «Mi cuenta y contraseña» para cambiar tu nombre o tu contraseña.",
      "Toca «Escribir a soporte» para hablar con nosotros por WhatsApp.",
    ],
  },
  {
    id: "sistema-restaurante", routes: ["/configuracion/sistema"], audience: OWNER, verticals: ["restaurante"],
    title: "Configuración: Sistema",
    summary: "El modo oscuro de este dispositivo, tu cuenta, el equipo, la impresora y soporte.",
    steps: [
      "En «Este dispositivo», activa o apaga el «Modo oscuro».",
      "Toca «Mi cuenta y contraseña» para cambiar tu nombre o tu contraseña.",
      "Toca «Equipo y PIN» para manejar meseros, cocina y caja.",
      "Toca «Estación de impresión» en el equipo que tiene la impresora de cocina.",
      "Toca «Escribir a soporte» para hablar con nosotros por WhatsApp.",
    ],
  },
  {
    id: "cuenta-en-pausa", routes: ["/suscripcion"], audience: OWNER,
    title: "Cuenta en pausa",
    summary: "Tu negocio no puede entrar porque terminó la prueba, venció la mensualidad o la cuenta está pausada.",
    steps: [
      "Lee el aviso: dice si terminó tu prueba, si venció la mensualidad o si está pausada.",
      "Toca «Activar por WhatsApp» (o «Escribirnos por WhatsApp» si está pausada).",
      "Cuando registremos tu pago, recarga la página y vuelves a entrar.",
    ],
    tips: ["Tus ventas, productos y configuración siguen guardados."],
  },
  {
    id: "cuenta-en-pausa-equipo", routes: ["/suscripcion"], audience: ["brand", "staff"],
    title: "Cuenta en pausa",
    summary: "El negocio no puede entrar porque su cuenta de Ventti no está activa.",
    steps: [
      "Lee el aviso en pantalla.",
      "Avísale a la persona encargada del negocio para que active la cuenta.",
      "Cuando la activen, vuelve a entrar; todo sigue como estaba.",
    ],
  },

  // ── Restaurante: piso (dueño o dispositivo con PIN) ──
  {
    id: "salon", routes: ["/salon"], audience: FLOOR, verticals: ["restaurante"],
    title: "Salón",
    summary: "Todas las mesas con su estado y las órdenes para llevar; desde aquí se abre cada orden.",
    steps: [
      "Toca una mesa «Libre» para abrir su orden, o una ocupada para verla.",
      "Toca «Para llevar», escribe el nombre del cliente si quieres y toca «Abrir orden».",
      "Cuando la mesa pida la cuenta, toca «Pedir cuenta» en su tarjeta.",
      "En una mesa con «Cuenta pedida», toca «Cobrar».",
      "Si ves «La caja no está abierta hoy», toca «Abrir caja» y escribe el fondo inicial.",
      "Al terminar tu turno, toca «Cambiar usuario» para bloquear con PIN.",
    ],
    tips: [
      "«por enviar» son platillos que todavía no salieron a cocina.",
      "La pantalla se bloquea sola después de 5 minutos sin uso.",
      "Abrir caja necesita permiso para cobrar o el PIN de alguien que lo tenga.",
    ],
  },
  {
    id: "orden", routes: ["/orden/[id]"], audience: FLOOR, verticals: ["restaurante"],
    title: "Orden",
    summary: "Agrega platillos a la orden, mándalos a cocina y pide la cuenta.",
    steps: [
      "Elige una categoría o «Todo» y toca un platillo para agregarlo.",
      "Si tiene opciones, elige las obligatorias, escribe «Notas» si hace falta y toca «Agregar».",
      "Ajusta las personas con − y + junto al nombre de la mesa.",
      "Toca «Enviar a cocina»; la comanda sale en la impresora de la estación.",
      "Cuando el cliente termine, toca «Pedir cuenta» o «Cobrar».",
    ],
    tips: [
      "Antes de enviar puedes quitar platillos; después, anularlos pide permiso y queda registrado.",
      "Para cancelar toda la orden usa el botón de más opciones; el motivo es obligatorio.",
      "Los platillos «Agotado» no se pueden pedir.",
    ],
  },
  {
    id: "cobrar", routes: ["/cobrar/[id]"], audience: FLOOR, verticals: ["restaurante"],
    title: "Cobrar",
    summary: "Cierra la cuenta: eliges cómo paga el cliente y cuánto, y se registra el pago.",
    steps: [
      "Elige el «Método de pago»: «Efectivo», «Tarjeta (POS)» o «Transferencia».",
      "Toca «Todo» para llenar el saldo, o escribe el monto en «Monto de este pago».",
      "Para dividir, toca «Entre 2», «Entre 3», «Entre 4» o «Por platillos».",
      "En efectivo, escribe lo «Recibido» o toca «Exacto» y revisa el «Vuelto».",
      "Toca «Cobrar … en …»: el botón dice el monto y el método que se registran.",
      "Si queda «Saldo pendiente», repite con el siguiente pago.",
    ],
    tips: [
      "Nada viene escogido: sin método y sin monto no se cobra.",
      "El «Descuento» se aplica antes del primer pago y necesita permiso.",
      "Sin caja abierta no se cobra, pero sí puedes imprimir la pre-cuenta.",
    ],
  },
  {
    id: "cocina", routes: ["/cocina"], audience: FLOOR, verticals: ["restaurante"],
    title: "Cocina",
    summary: "La pantalla de cocina todavía no muestra comandas; por ahora salen impresas.",
    steps: [
      "Abre «Impresión» en el equipo conectado a la impresora de cocina.",
      "Deja activa la «Impresión automática» durante el servicio.",
      "Si una comanda no salió, toca «Reimprimir» en «Comandas de hoy».",
    ],
  },
  {
    id: "impresion", routes: ["/impresion"], audience: FLOOR, verticals: ["restaurante"],
    title: "Estación de impresión",
    summary: "Imprime sola cada comanda que el salón manda a cocina.",
    steps: [
      "Abre esta pantalla en el equipo conectado a la impresora térmica.",
      "La primera vez, sigue «Cómo configurar la impresora (una sola vez)».",
      "Toca «Imprimir prueba» para revisar que la impresora responde.",
      "Deja activa la «Impresión automática» y esta pestaña abierta durante el servicio.",
      "Si una comanda no salió bien, toca «Reimprimir» en «Comandas de hoy».",
    ],
    tips: [
      "La «Impresión automática» se guarda en cada equipo: actívala en el que tiene la impresora.",
      "Aquí solo salen las comandas de hoy.",
    ],
  },

  // ── Portal de la marca ──
  {
    id: "marca-inicio", routes: ["/mi-tienda"], audience: ["brand"],
    title: "Inicio de tu marca",
    summary: "Cómo van las ventas de tu marca en la tienda y qué productos se están acabando.",
    steps: [
      "Elige el periodo con las flechas o la lista de arriba.",
      "Revisa «Ventas hoy», «Ventas del periodo», «Productos activos» y «Stock bajo».",
      "Mira «Productos por agotarse» para reponer a tiempo.",
      "Toca «Mi estado de cuenta» para ver cuánto te debe la tienda.",
      "Toca «Ver ventas del periodo» para ver cada venta.",
    ],
    tips: ["Las ventas las registra la tienda; aquí solo las consultas."],
  },
  {
    id: "marca-inventario", routes: ["/mi-inventario"], audience: ["brand"],
    title: "Mi inventario",
    summary: "Tus productos en la tienda con código, precio, existencias y estado.",
    steps: [
      "Revisa el «Stock» de cada producto.",
      "Fíjate en los que tienen stock bajo y llévale más producto a la tienda.",
      "Toca un producto para ver su kardex: lo que trajiste, lo que se vendió y lo que llevaste.",
      "Si un precio o una existencia no cuadra, avísale a la tienda para que lo corrija.",
    ],
    tips: ["Solo la tienda puede cambiar productos, precios y existencias."],
  },
  {
    id: "marca-kardex", routes: ["/mi-inventario/[productId]"], audience: ["brand"],
    title: "Kardex del producto",
    summary: "Cada entrada, venta, ajuste y retiro de tu producto en la tienda, con lo que quedó después.",
    steps: [
      "Lee de arriba hacia abajo: lo más reciente va primero.",
      "«Entra» suma a las existencias y «Sale» resta; «Saldo» es lo que quedó.",
      "Si algo no cuadra con lo que entregaste, avísale a la tienda.",
    ],
    tips: ["Los ajustes siempre llevan el motivo que escribió la tienda."],
  },
  {
    id: "marca-entregas", routes: ["/mis-entregas", "/mis-entregas/nueva", "/mis-entregas/[id]"], audience: ["brand"],
    title: "Mis entregas",
    summary: "Anota lo que llevas a la tienda; al recibirlo, la tienda lo revisa y lo suma a tu inventario.",
    steps: [
      "Toca «Anotar nueva entrega».",
      "Por cada producto escribe código, nombre, precio de venta y piezas.",
      "Si ya lo vendes en la tienda, elígelo en «O suma piezas de uno que ya está en la tienda».",
      "Toca «Enviar entrega a la tienda» y lleva la mercadería.",
      "Si dice «Por corregir», lee la nota de la tienda, corrige y toca «Enviar corrección».",
    ],
    tips: [
      "Revisa que el precio sea el de cada producto: así se cobra en la caja.",
      "Al recibirla, la tienda puede corregir algo; abajo de cada producto ves qué cambió.",
    ],
  },
  {
    id: "marca-ventas", routes: ["/mis-ventas"], audience: ["brand"],
    title: "Mis ventas",
    summary: "Cada venta de tus productos en el periodo, con cantidad, precio, descuento y total.",
    steps: [
      "Elige el periodo con las flechas o la lista de arriba.",
      "Revisa «Total vendido», «Artículos vendidos» y «Descuentos».",
      "Revisa la tabla: número de venta, producto, cantidad, precio y total.",
      "Usa una pantalla ancha para ver también «Dto.» y «Pago».",
    ],
  },
  {
    id: "marca-cuenta", routes: ["/mi-cuenta"], audience: ["brand"],
    title: "Mi estado de cuenta",
    summary: "Lo que la tienda te debe, tu mensualidad pendiente y cada pago entre ustedes.",
    steps: [
      "Mira «Por cobrar a la tienda»: lo vendido, menos comisión, menos lo que ya recibiste.",
      "Mira «Mensualidad pendiente de pagar»: mensualidad cargada menos lo que ya pagaste.",
      "Revisa los movimientos: pagos recibidos, mensualidades cargadas y mensualidades pagadas.",
      "Revisa las liquidaciones: cada periodo dice «Pagada» o «Por pagarte».",
    ],
    tips: [
      "La comisión del periodo en curso se descuenta cuando la tienda lo liquida.",
      "Si algo no cuadra, habla con la tienda y ten a mano el periodo y el monto.",
    ],
  },
  {
    id: "marca-perfil", routes: ["/mi-perfil"], audience: ["brand"],
    title: "Mi perfil",
    summary: "Tu correo de acceso y el cambio de contraseña.",
    steps: [
      "Revisa tu «Correo de acceso».",
      "Escribe la «Nueva contraseña», de al menos 8 caracteres.",
      "Repítela en «Confirmar contraseña» y toca «Cambiar contraseña».",
    ],
    tips: ["Cambia la contraseña que te mandó la tienda la primera vez que entres."],
  },
];

// ── Matching ──

function normalizePath(pathname: string): string {
  const path = pathname.split(/[?#]/)[0] || "/";
  return path.length > 1 ? path.replace(/\/+$/, "") || "/" : path;
}

const segments = (path: string) => path.split("/").filter(Boolean);
const isDynamic = (segment: string) => segment.startsWith("[") && segment.endsWith("]");

/** Static segments matched, or null when the pattern doesn't fit. "/ventas/nueva" beats "/ventas/[saleId]". */
function matchRoute(pattern: string, path: string): number | null {
  const want = segments(pattern);
  const got = segments(path);
  if (want.length !== got.length) return null;
  let statics = 0;
  for (let i = 0; i < want.length; i++) {
    if (isDynamic(want[i])) continue;
    if (want[i] !== got[i]) return null;
    statics++;
  }
  return statics;
}

/** The guide for this screen, this person and this business type; null when there is none. */
export function findGuide(pathname: string, ctx: HelpContext): Guide | null {
  const path = normalizePath(pathname);
  let best: { guide: Guide; rank: number } | null = null;
  for (const guide of GUIDES) {
    if (!guide.audience.includes(ctx.role)) continue;
    if (guide.verticals && !guide.verticals.includes(ctx.vertical)) continue;
    for (const route of guide.routes) {
      const statics = matchRoute(route, path);
      if (statics === null) continue;
      // A more literal route wins; on a tie, the variant written for this vertical wins
      const rank = statics * 2 + (guide.verticals ? 1 : 0);
      if (!best || rank > best.rank) best = { guide, rank };
    }
  }
  return best?.guide ?? null;
}

// ── First login ──

export type WelcomeAudience = HelpVertical | "brand";

export interface WelcomeSlide {
  title: string;
  text:  string;
}

const HELP_SLIDE: WelcomeSlide = {
  title: "Si te trabas",
  text:  "Toca «Ayuda»: en el celular es el signo ? de arriba; en la computadora, «Ayuda» en el menú. Ahí ves cómo usar cada pantalla y nos escribes una pregunta o una falla.",
};

export const WELCOME: Record<WelcomeAudience, { title: string; slides: WelcomeSlide[] }> = {
  restaurante: {
    title: "Te damos la bienvenida a ventti",
    slides: [
      {
        title: "Qué haces con Ventti",
        text:  "Tomas órdenes por mesa, las mandas a cocina, cobras y cuadras la caja del día.",
      },
      {
        title: "Primero, arma tu local",
        text:  "En «Menú» crea tus categorías y platillos con precio. En «Mesas» crea tus áreas y mesas.",
      },
      {
        title: "Después, tu equipo",
        text:  "En «Equipo» crea tu PIN y el de cada mesero, cajero y cocina. Cada día abre la caja antes de cobrar.",
      },
      HELP_SLIDE,
    ],
  },
  retail: {
    title: "Te damos la bienvenida a ventti",
    slides: [
      {
        title: "Qué haces con Ventti",
        text:  "Registras tus ventas, llevas tu inventario y cuadras la caja de cada día.",
      },
      {
        title: "Carga tus productos",
        text:  "En «Importar desde Excel» los subes todos de una vez, o uno por uno en «Inventario».",
      },
      {
        title: "Haz tu primera venta",
        text:  "En «Vender» busca el producto, elige cómo paga el cliente y toca «Confirmar venta». Al cerrar, cuadra en «Caja».",
      },
      HELP_SLIDE,
    ],
  },
  colectivo: {
    title: "Te damos la bienvenida a ventti",
    slides: [
      {
        title: "Qué haces con Ventti",
        text:  "Vendes los productos de todas las marcas, llevas el inventario de cada una y les liquidas lo que vendieron.",
      },
      {
        title: "Crea tus marcas",
        text:  "En «Marcas» pon a cada una su mensualidad, comisión y día de cobro. Con «Dar acceso a la marca» le mandas su entrada por WhatsApp.",
      },
      {
        title: "Carga, vende y liquida",
        text:  "Sube los productos desde Excel, vende en «Vender» y, al cerrar cada periodo, liquida en «Liquidaciones». «Primeros pasos» en Inicio te lleva en orden.",
      },
      HELP_SLIDE,
    ],
  },
  brand: {
    title: "Te damos la bienvenida a ventti",
    slides: [
      {
        title: "Qué ves aquí",
        text:  "Lo que la tienda vende de tu marca, tu inventario y lo que te deben, al día.",
      },
      {
        title: "Tus ventas",
        text:  "En «Inicio» y «Mis ventas» eliges el periodo y ves cada venta de tus productos.",
      },
      {
        title: "Tu cuenta",
        text:  "En «Mi cuenta» ves lo que te toca, tu mensualidad y los pagos de la tienda. Cambia tu contraseña en «Mi perfil».",
      },
      HELP_SLIDE,
    ],
  },
};
