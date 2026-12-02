# Piloto: colectivo real (diciembre 2026)

Una tienda colectiva amiga del dueño usa ventti con su negocio real para probarlo y darnos retroalimentación. Mientras dure el piloto, este archivo dice qué se le manda, qué se prepara con ella y qué no debe usar todavía.

## Antes de mandarle el enlace

- [ ] **Publicar los arreglos de la rama.** Hoy producción todavía tiene la forma de pago en efectivo ya marcada al vender.
- [ ] **Aplicar la migración 026** (con permiso del dueño). Hace tres cosas:
  - quita a las marcas la posibilidad de cambiar precios y stock;
  - deja funcionar «Liquidar»;
  - guarda cómo se calculó cada liquidación.
- [ ] **Saber cómo cobra ella a sus marcas:** cuota fija, comisión (%), las dos o ninguna, y si liquida por quincena o por mes.
- [ ] **Decidir cuánto tiempo es gratis para ella.** La prueba normal dura 14 días; desde el panel de administración se puede extender.

## Mensaje para enviarle (sin emojis)

> Hola. Te paso ventti para que lo pruebes en tu tienda. Entra aquí y crea tu negocio eligiendo «Tienda colectiva»: https://nexo-tienda.vercel.app/registro
>
> Al entrar vas a ver «Primeros pasos» en el Inicio. Ese es el orden:
> 1. Crea tus marcas, cada una con su cuota o comisión.
> 2. Carga tus productos. Te paso una plantilla de Excel, o la descargas en Importar.
> 3. Dale acceso a cada marca para que vea sus ventas.
> 4. Haz tu primera venta.
>
> Cualquier cosa que no se entienda o que falle, mándame captura por aquí. Eso es justo lo que necesitamos.

## Lo que ella necesita tener a mano

- **Lista de marcas:** nombre, contacto, teléfono, y la cuota o el % de comisión de cada una.
- **Inventario en Excel** con estas columnas:
  - **obligatorias:** `marca`, `codigo`, `nombre`, `precio`;
  - **opcionales:** `costo`, `stock`, `descripcion`.

  Se guarda desde Excel con «Archivo → Guardar como → CSV».

## Lo que todavía no debe usar

- **Liquidaciones**, hasta que se publiquen el arreglo y la migración 026. Antes de eso, el botón «Liquidar» falla y la comisión no se calcula. La primera quincena cierra el 15 de diciembre: tiene que estar publicado antes.

## Cómo recogemos lo que le pase

- Cada captura o queja se anota en `docs/auditoria/` con la fecha, la pantalla y lo que esperaba que pasara.
- Una vez por semana se revisa con ella: qué usó, qué le estorbó y qué le falta.
- Lo que bloquee su venta del día se arregla primero, antes que cualquier mejora de diseño.
