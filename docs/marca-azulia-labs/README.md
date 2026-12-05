# Marca Azulia Labs: archivos

Versión 2 · 5 dic 2026. Manual completo: «Manual de marca Azulia Labs».

Esta carpeta es la única fuente del logo y los colores de Azulia Labs. Cada producto copia estos archivos tal cual; nadie redibuja la flor.

## Logo

| Archivo | Uso |
|---|---|
| `azulia-labs-logo.svg` | Principal: el azulejo invertido (azulejo azul, filo blanco, flor blanca y centro amarillo). Ícono, crédito, perfiles. |
| `azulia-labs-horizontal.svg` | Logo con el nombre, para fondos claros (documentos, sitio web). |
| `azulia-labs-horizontal-blanco.svg` | Logo con el nombre, para fondos oscuros. |
| `azulia-labs-flor-blanca.svg` | Solo la flor blanca, sobre un campo azul. |
| `azulia-labs-flor-azul.svg` | Flor azul sobre blanco, para sellos y documentos. |

El nombre ya está convertido en trazos (Instrument Sans 600): no depende de tener la letra instalada.

## PNG (`png/`)

- `-1024`: uso general.
- `-472`: impresión de 4 × 4 cm a 300 ppp.
- `azulia-labs-logo-180` y `-32`: ícono de app y de pestaña.
- `-1600`: logo con el nombre.

## Colores y letra

En `colores.css`:

| Nombre | Valor | Regla |
|---|---|---|
| Azul Azulia | `#1D4ED8` | Texto blanco 6,7:1 |
| Amarillo sacuanjoche | `#FACC15` | Solo el centro de la flor; nunca texto blanco |
| Tinta | `#0F172A` | Texto y fondos oscuros (propuesta) |
| Letra | Instrument Sans | 400 texto, 600 nombre y crédito, 700 títulos |

## Crédito en los productos

«Desarrollado por [logo de 16 px] **Azulia Labs**», al pie, en el color del texto que lo rodea. Ventti lo tiene en `components/brand-logo.tsx` (`CompanyCredit`); TrackingAlfa en `components/marca/credito-azulia.tsx`; Festón en `components/credito-azulia.tsx`.

## Cambio de nombre

El 5 dic 2026 la empresa pasó de «AG Systems» a «Azulia Labs», porque «AG Systems» ya lo usan otras empresas y sus dominios están tomados. El logo pasó del cuadro redondeado al azulejo invertido. La carpeta `marca-ag-systems/` queda solo como historial. El dominio de la empresa es **azulialabs.com** (comprado en Cloudflare el 5 dic 2026).
