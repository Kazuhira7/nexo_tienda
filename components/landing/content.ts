// Landing copy (tuteo, Nicaraguan Spanish). Kept apart from the layout so the page stays readable
// and the texts can be reviewed on their own. Price and trial days come from lib/site.ts.
import { BRAND } from "@/lib/brand";
import { SALES } from "@/lib/site";

export type Feature = { title: string; text: string };

export const PAINS: Feature[] = [
  { title: "Todo va al cuaderno",
    text: "Cada venta anotada a mano y, al final del día, a sumar todo otra vez." },
  { title: "La caja no cuadra",
    text: "Y no sabes si fue un vuelto, un fiado o una venta que no se anotó." },
  { title: "Las cuentas te quitan horas",
    text: "Liquidar a cada marca o saber qué se vendió más es trabajo de una noche entera." },
];

export const COLLECTIVE: Feature[] = [
  { title: "Vende en segundos",
    text: "Busca el producto, cobra en efectivo, POS o transferencia y entrega el recibo." },
  { title: "Inventario por marca",
    text: "Cada producto con su marca, precio y existencias. Te avisa cuando algo se está agotando." },
  { title: "Liquidaciones sin sacar cuentas",
    text: "Cada quincena ves cuánto vendió cada marca y su mensualidad, listo para pagarle." },
  { title: "Un acceso para cada marca",
    text: "Cada marca entra con su usuario y ve sus ventas, su inventario y su estado de cuenta. Solo lo suyo." },
  { title: "Estado de cuenta por marca",
    text: "Mensualidades, pagos y saldos de cada marca en un solo lugar, sin hojas sueltas." },
  { title: "Tu inventario desde Excel",
    text: "Si ya tienes tus productos en una hoja de cálculo, se cargan todos de una vez." },
];

export const RESTAURANT: Feature[] = [
  { title: "El salón de un vistazo",
    text: "Qué mesas están libres, ocupadas o pidiendo la cuenta, en todos tus dispositivos." },
  { title: "Órdenes en pocos toques",
    text: "El mesero toma la orden en el celular, con una mano, junto a la mesa." },
  { title: "Comandas a cocina",
    text: "En pantalla o impresas: la cocina recibe cada orden al momento, sin papelitos." },
  { title: "Cuentas divididas",
    text: "Divide la cuenta entre varias personas y cobra en efectivo, POS o transferencia." },
  { title: "Cada quien con su PIN",
    text: "Tu equipo entra con un PIN de 4 dígitos y solo hace lo que su puesto permite." },
  { title: "Reportes que sí usas",
    text: "Ventas del día, platillos más vendidos, ventas por mesero y por forma de pago." },
];

export const STORE: Feature[] = [
  { title: "Cobra con el lector",
    text: "Escanea el código de barras o búscalo por nombre, cobra en efectivo, POS o transferencia y entrega el recibo." },
  { title: "Existencias al día",
    text: "Cada venta descuenta del inventario. Te avisa qué se está agotando para que pidas a tiempo." },
  { title: "Tu catálogo desde Excel",
    text: "Sube cientos de productos de una vez con su código, precio, costo y existencias." },
  { title: "Qué se vende más",
    text: "Ventas por día y por forma de pago, y los productos que más salen." },
];

export const CORE: Feature[] = [
  { title: "Apertura y cierre de caja",
    text: "Abre con tu fondo inicial y cuadra el efectivo al final del día." },
  { title: "Córdobas o dólares",
    text: "Eliges en qué moneda ver tus montos, con tu propia tasa de cambio." },
  { title: "Celular, tablet o computadora",
    text: "Sin instalar nada. También lo puedes poner en tu pantalla de inicio como una app." },
  { title: "Tu información, protegida",
    text: "Cada negocio ve solo lo suyo; cada marca y cada empleado, solo lo que le toca." },
  { title: "Tus clientes",
    text: "Guarda a tus clientes frecuentes y sus datos de contacto." },
  { title: "Recibos",
    text: "Cada venta con su recibo, listo para imprimir." },
];

export const STEPS = [
  { title: "Crea tu negocio",
    text: `Te registras en un minuto, eliges si es restaurante, tienda o colectivo, y ${BRAND.name} se arma para tu tipo de negocio.` },
  { title: "Carga lo que vendes",
    text: "Tus productos desde Excel o tu menú plato por plato. Si te trabas, te ayudamos por WhatsApp." },
  { title: "Empieza a vender",
    text: `Desde el primer día tienes tus ventas, tu caja y tus reportes al día. Pagas solo si sigues después de los ${SALES.trialDays} días.` },
];

export const INCLUDED = [
  "Todas las funciones de tu tipo de negocio",
  "Usuarios sin límite: tú, tus marcas y tu equipo",
  "Configuración inicial y carga de tus productos o menú",
  "Soporte por WhatsApp",
  "Mejoras y actualizaciones incluidas",
  "Contrato claro, mes a mes, sin letra pequeña",
];

export const FAQS = [
  { q: "¿Necesito comprar equipo o instalar algo?",
    a: `No. ${BRAND.name} funciona en el navegador del celular, la tablet o la computadora que ya tienes. Si quieres imprimir recibos o comandas, te ayudamos a configurar tu impresora.` },
  { q: "¿Puedo probarlo antes de pagar?",
    a: `Sí. Los primeros ${SALES.trialDays} días son gratis y lo usas con tus datos reales. Si ${BRAND.name} no te sirve, no pagas nada.` },
  { q: "¿Funciona sin internet?",
    a: "Necesita conexión a internet. Funciona bien con wifi o con los datos del celular." },
  { q: "¿Mi información está segura?",
    a: "Cada negocio tiene su información separada de los demás. Dentro de tu negocio, cada marca solo ve lo suyo y cada empleado solo lo que su puesto permite." },
  { q: "¿Puedo ver mis montos en dólares?",
    a: `Sí. Eliges si ${BRAND.name} te muestra los montos en córdobas o en dólares, con tu propia tasa de cambio.` },
  { q: "Tengo otro tipo de negocio, ¿me sirve?",
    a: `Escríbenos. Si tienes una tienda, una cafetería u otro negocio, vemos juntos si ${BRAND.name} ya cubre lo que necesitas.` },
];
