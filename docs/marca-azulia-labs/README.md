# Marca Azulia Labs: archivos

Versión 3 · 9 dic 2026.

Esta carpeta es la única fuente del logo, los colores y las letras de Azulia Labs. Cada producto copia estos archivos tal cual; nadie redibuja la flor.

## Logo

La sacuanjoche azul, con sus cinco pétalos en remolino y el centro amarillo, junto al nombre en Fraunces: «Azulia» en seminegrita y tinta, «Labs» en normal y azul.

| Archivo | Uso |
|---|---|
| `azulia-labs-horizontal.svg` | Logo con el nombre, para fondos claros (documentos, sitio web, firmas). |
| `azulia-labs-horizontal-blanco.svg` | Logo con el nombre, para fondos oscuros (flor blanca, «Labs» en `#93B4FF`). |
| `azulia-labs-flor-azul.svg` | Solo la flor, sobre fondo claro. |
| `azulia-labs-flor-blanca.svg` | Solo la flor, sobre fondo oscuro o sobre el azul. |
| `azulia-labs-logo.svg` | La flor sobre una baldosa blanca redondeada: ícono de app, pestaña y perfiles. |
| `azulia-labs-nombre.svg` | Solo el nombre, para cuando la flor ya está cerca. |

El nombre ya está convertido en trazos: no depende de tener la letra instalada. La letra Fraunces es de licencia SIL Open Font License 1.1 (`OFL-Fraunces.txt`).

## PNG (`png/`)

- `azulia-labs-logo-32`, `-180`, `-512` y `-1024`: ícono de pestaña, de app y de perfiles.
- `flor-azul` y `flor-blanca`, a 512 y 1024.
- `-1600`: logo con el nombre; `nombre-1200`: solo el nombre.

## Colores y letras

En `colores.css`:

| Nombre | Valor | Regla |
|---|---|---|
| Azul Azulia | `#1D4ED8` | La flor y «Labs». Texto blanco 6,7:1 |
| Amarillo sacuanjoche | `#FACC15` | Solo el centro de la flor; nunca texto blanco |
| Tinta | `#0F172A` | «Azulia», textos y fondos oscuros |
| Letra del logo | Fraunces | Solo el nombre: Azulia 600, Labs 400 |
| Letra de textos | Instrument Sans | 400 texto, 600 títulos |

## Crédito en los productos

«Desarrollado por [flor] Azulia Labs», al pie, del tamaño del texto que lo rodea:

- La flor va azul en fondo claro y blanca en fondo oscuro (también en modo oscuro). Sin baldosa.
- El nombre va en trazos de Fraunces, en el mismo color que «Desarrollado por»: el crédito no le roba protagonismo al producto. A ese tamaño «Azulia» va en 650 y «Labs» en 500, para que no se pierda.
- El nombre se apoya en la misma línea que el texto y la flor se centra con él.

Ventti lo tiene en `components/brand-logo.tsx` (`CompanyCredit`); TrackingAlfa en `components/marca/credito-azulia.tsx`; Festón en `components/credito-azulia.tsx`. Las formas están en el archivo `azulia-marca.ts` junto a cada uno.

## Historial

- 9 dic 2026 (v3): la flor pasa a la sacuanjoche en remolino, sin azulejo, y el nombre a Fraunces. Lo eligió el dueño con propuestas hechas con Gemini.
- 5 dic 2026 (v2): la empresa pasó de «AG Systems» a «Azulia Labs», porque «AG Systems» ya lo usan otras empresas y sus dominios están tomados. El dominio de la empresa es **azulialabs.com** (comprado en Cloudflare el 5 dic 2026).
