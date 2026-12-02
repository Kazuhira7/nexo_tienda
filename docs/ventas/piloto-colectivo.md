# Piloto: colectivo real (diciembre 2026)

Una tienda colectiva amiga del dueño usa ventti con su negocio real para probarlo y darnos retroalimentación. Mientras dure el piloto, este archivo dice qué se le manda, qué se prepara con ella y qué no debe usar todavía.

## Antes de mandarle el enlace

- [x] Publicado: cobro sin forma de pago por omisión, importador nuevo, liquidaciones, mensualidad por marca y Ayuda (2 de diciembre).
- [x] Migraciones 026 y 027 aplicadas con permiso del dueño.
- [x] Cómo cobra ella: una **mensualidad por marca**, descontada de sus ventas, **una vez al mes**: a unas marcas el día 1 y a otras el día 15. El reporte de ventas es **quincenal**. Liquida el **16** (la quincena del 1 al 15) y el **1** (la del 16 al fin de mes).
- [ ] En **Configuración**, elegir el modelo «Mensualidad por marca» y la frecuencia «Quincenal».
- [ ] Al crear cada marca, poner su **mensualidad** y el **día en que se cobra (1 o 15)**.
- [ ] Decidir cuánto tiempo es gratis para ella (la prueba normal dura 14 días; se extiende desde el panel de administración).

## Mensaje para enviarle (sin emojis)

> Hola. Te paso ventti para que lo pruebes en tu tienda. Entra aquí y crea tu negocio eligiendo «Tienda colectiva»: https://nexo-tienda.vercel.app/registro
>
> Al entrar vas a ver «Primeros pasos» en el Inicio. Ese es el orden:
> 1. Crea tus marcas, cada una con su mensualidad y el día en que la cobras (1 o 15).
> 2. Carga tus productos. Te paso una plantilla de Excel, o la descargas en Importar.
> 3. Dale acceso a cada marca para que vea sus ventas.
> 4. Haz tu primera venta.
>
> En cada pantalla hay un botón «Ayuda» (en el celular es el signo ? de arriba): ahí ves cómo se usa esa pantalla y me puedes mandar una pregunta o una falla directo por WhatsApp. Si es una falla, adjunta una captura. Eso es justo lo que necesitamos.

## Lo que ella necesita tener a mano

- **Lista de marcas:** nombre, contacto, teléfono, mensualidad y día de cobro (1 o 15) de cada una.
- **Inventario en Excel** con estas columnas:
  - **obligatorias:** `marca`, `codigo`, `nombre`, `precio`;
  - **opcionales:** `costo`, `stock`, `descripcion`.

  Se guarda desde Excel con «Archivo → Guardar como → CSV».

## Cuidados

- **No cargar la mensualidad a mano** desde «Movimiento» si usa Liquidaciones: la liquidación ya la descuenta en la quincena que le toca a cada marca, y se duplicaría.
- **Liquidar al día siguiente del cierre** (el 16 y el 1), para que entren todas las ventas del último día.

## Cómo recogemos lo que le pase

- Lo que mande desde «Ayuda» llega por WhatsApp con el negocio, la pantalla y el equipo. Cada caso se anota en `docs/auditoria/` con la fecha y lo que esperaba que pasara.
- Una vez por semana se revisa con ella: qué usó, qué le estorbó y qué le falta.
- Lo que bloquee su venta del día se arregla primero, antes que cualquier mejora de diseño.
