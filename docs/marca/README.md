# Marca: Ventti

Elegida en noviembre de 2026 para reemplazar "nexo", que es genérico y ya existe.

- **Nombre:** ventti (en minúscula en el logo; "Ventti" al inicio de una frase).
- **Logo:** "Bolsa feliz", una bolsa de compras que sonríe: clientes contentos que vuelven.
- **Paleta:**

| Uso | Color |
|---|---|
| Naranja de marca (logo, superficies de marca) | `#EA580C` |
| Naranja de la interfaz (botones y enlaces; texto blanco con buen contraste) | `#C2410C` |
| Azul noche (botón principal de venta y sonrisa del logo) | `#1E3A8A` |
| Fondo oscuro de marca | `#7C2D12` |
| Extremo claro del degradado | `#FB923C` |

- **Fuente de verdad en el código:** `lib/brand.ts` (`BRAND`) y `app/globals.css` (`--color-brand*`).
- **Ícono:** `public/icons/icon.svg`.

Pendiente antes de lanzar: búsqueda y registro de la marca en el Registro de la Propiedad Intelectual (MIFIC) y
compra del dominio.

Las propuestas anteriores (Ventti con V, Tiangue) están en `propuestas.json` y en las hojas `*-identidad.png`, como
historial.

## Azulia Labs (la empresa)

Ventti es "by Azulia Labs" (la empresa antes se llamaba AG Systems). Desde el 9 dic 2026 (kit v3) su logo es la
**sacuanjoche en remolino**: azul `#1D4ED8` con centro amarillo `#FACC15`, y el nombre en Fraunces. En el crédito
"Desarrollado por Azulia Labs" la flor va azul, o blanca sobre fondos siempre oscuros (el teclado de PIN), y el nombre toma el color del texto
(formas en `lib/azulia-marca.ts`; componentes `CompanyMark` y `CompanyCredit` en `components/brand-logo.tsx`).
Los archivos oficiales, el manual y el estándar están en `docs/marca-azulia-labs/`; nadie redibuja la flor.
