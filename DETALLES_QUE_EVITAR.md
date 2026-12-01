# CLAUDE.md — Lo que NUNCA se hace

Este archivo define lo que está prohibido en cualquier sistema, página web o app de este proyecto.
El objetivo: que nada se vea ni se sienta como "hecho por IA" o como plantilla genérica.
Si una decisión cae en alguna de estas listas, detente y propone una alternativa.

---

## 1. Estética genérica de IA (prohibido)

### Tipografía
- NO usar Inter, Roboto, Arial, Helvetica, Open Sans, Poppins ni Montserrat como fuente principal
- NO usar fuentes del sistema por defecto sin una decisión consciente
- NO mezclar más de 2 familias tipográficas (+1 monoespaciada para datos, si aplica)
- NO usar todos los títulos con el mismo peso y tamaño; debe haber jerarquía clara
- NO usar texto gris claro sobre fondo blanco con bajo contraste "porque se ve elegante"

### Color
- NO usar degradados morados, azul-morado, rosa-morado ni "aurora" de fondo
- NO usar más de UN color de acento
- NO usar colores saturados al 100% para éxito/error/alerta; deben ser sobrios
- NO usar fondos con manchas difuminadas (blobs) ni "glow" detrás de elementos
- NO elegir colores sin definirlos como tokens (variables CSS / tema)

### Layout
- NO hacer el hero estándar: título centrado + subtítulo + 2 botones + captura flotando
- NO hacer la sección de "3 tarjetas de features con ícono arriba"
- NO usar grids simétricos en todo; la asimetría intencional da carácter
- NO centrar todo el texto; el texto largo se alinea a la izquierda
- NO llenar espacios vacíos con decoración; el espacio en blanco es intencional
- NO hacer secciones de marketing con la secuencia predecible: hero → logos → features → testimonios → precios → FAQ → CTA, sin pensarla

### Componentes
- NO usar shadcn/ui (u otra librería) con estilos por defecto sin personalizar
- NO usar emojis como íconos (🚀 ✨ 💡 ⚡ 🎯)
- NO mezclar librerías de íconos; elegir una (Lucide o Phosphor) y usarla en todo
- NO usar glassmorphism, neumorphism ni efectos de moda pasajera
- NO poner sombras grandes y difusas en todas las tarjetas; preferir bordes de 1px
- NO usar radios de borde inconsistentes (un componente con 4px, otro con 16px)
- NO usar badges, pills y chips de colores en exceso
- NO usar ilustraciones genéricas de personas en 3D o estilo "corporate Memphis"

### Animación
- NO animar todo al hacer scroll (fade-in en cada sección)
- NO usar animaciones de más de 300ms en interacciones de UI
- NO usar rebotes, giros ni efectos que distraen
- NO bloquear al usuario esperando que termine una animación

---

## 2. Textos y copy (prohibido)

- NO usar frases de marketing vacías:
  - "Potencia tu negocio", "Lleva tu negocio al siguiente nivel"
  - "Revoluciona", "Transforma", "Desbloquea", "Impulsa", "Optimiza tu flujo"
  - "La solución todo-en-uno", "Diseñado para ti", "Sin complicaciones"
  - "Impulsado por IA" como argumento principal
- NO usar lorem ipsum ni datos falsos obvios ("Juan Pérez", "Empresa XYZ", "$1,234")
  → usar datos realistas del contexto: nombres nicaragüenses, montos en C$ y US$, ciudades reales
- NO usar botones genéricos: "Enviar", "Aceptar", "Click aquí", "Más información"
  → el botón dice exactamente lo que hace: "Registrar paquete", "Guardar cliente", "Ver factura"
- NO usar mensajes de error técnicos: "Error 500", "Something went wrong", "null"
  → decir qué pasó y qué hacer: "No pudimos guardar el pedido. Revisá tu conexión e intentá de nuevo."
- NO mezclar idiomas en la interfaz (botones en inglés y texto en español)
- NO usar tono de traducción automática; escribir en español natural de Nicaragua
- NO escribir párrafos largos en la interfaz; frases cortas y directas
- NO usar signos de exclamación en exceso ni tono infantil ("¡Genial! 🎉")

---

## 3. Experiencia de usuario (prohibido)

### Estados faltantes
- NO entregar ninguna pantalla sin estos 4 estados:
  1. Vacío (sin datos): explica qué va aquí y da la acción para empezar
  2. Cargando: skeleton con la forma del contenido, no un spinner solo
  3. Error: mensaje claro + acción para recuperarse
  4. Con datos: incluyendo el caso de MUCHOS datos (paginación, scroll, búsqueda)
- NO olvidar los estados de los componentes: hover, focus, active, disabled, loading

### Flujo
- NO pedir información que el sistema ya tiene o puede deducir
- NO hacer formularios largos en una sola pantalla sin agrupar
- NO poner validación solo al enviar; validar mientras se escribe cuando aplique
- NO borrar lo que el usuario escribió cuando hay un error
- NO usar modales para flujos largos ni modales encima de modales
- NO pedir confirmación para acciones reversibles; sí para las destructivas
- NO esconder la acción principal; debe ser obvia en cada pantalla
- NO hacer al usuario adivinar si algo se guardó; siempre dar feedback

### Navegación
- NO tener más de 7 elementos en el menú principal
- NO usar íconos sin etiqueta en la navegación principal
- NO perder el contexto: filtros, búsqueda y scroll se mantienen al volver atrás

### Sistemas internos
- NO hacer al usuario dar más de 3 clics para la tarea más frecuente
- NO ignorar el teclado: los sistemas de uso diario necesitan atajos y Cmd/Ctrl+K
- NO mostrar tablas sin búsqueda, filtros y orden
- NO mostrar números sin formato (usar separadores de miles, moneda y tabular-nums)

---

## 4. Móvil y contexto local (prohibido)

- NO diseñar solo para desktop; revisar SIEMPRE en 390px de ancho
- NO usar áreas táctiles menores a 44x44px
- NO asumir internet rápido y estable:
  - NO cargar imágenes pesadas sin optimizar
  - NO perder datos si se cae la conexión a mitad de un formulario
  - NO depender de 15 librerías externas para una pantalla
- NO ignorar WhatsApp: es el canal principal de comunicación del cliente
- NO asumir una sola moneda; contemplar córdobas (C$) y dólares (US$)
- NO usar formatos de fecha en inglés (MM/DD); usar DD/MM/AAAA

---

## 5. Código y funcionalidad (prohibido)

### Calidad
- NO dejar código muerto, comentado o console.log en producción
- NO escribir valores mágicos de diseño sueltos (colores, tamaños) fuera de los tokens
- NO duplicar componentes; si se repite 2 veces, se vuelve componente
- NO crear archivos de más de ~300 líneas sin dividir
- NO instalar una librería para algo que se resuelve con 20 líneas
- NO ignorar errores con try/catch vacíos

### Datos y seguridad
- NO poner claves API, contraseñas o secretos en el código ni en el frontend
- NO confiar en validación solo del lado del cliente; validar también en el servidor
- NO exponer tablas sin políticas de seguridad (RLS en Supabase activado SIEMPRE)
- NO borrar registros de forma permanente si pueden ser necesarios; usar borrado lógico
- NO guardar montos de dinero como float; usar enteros (centavos) o decimal

### Rendimiento
- NO cargar listas completas sin paginación
- NO hacer consultas dentro de loops (N+1)
- NO bloquear la interfaz mientras se guarda; usar actualizaciones optimistas cuando aplique

---

## 6. Accesibilidad (prohibido)

- NO usar contraste menor a 4.5:1 en texto normal
- NO comunicar información solo con color (agregar ícono o texto)
- NO quitar el outline de focus sin reemplazarlo con uno visible
- NO usar imágenes sin texto alternativo
- NO usar inputs sin label

---

## 7. Proceso de trabajo (prohibido)

- NO empezar a escribir código de UI sin antes proponer la dirección visual
- NO aceptar el primer diseño; para pantallas importantes, proponer 3 direcciones distintas
- NO dar una pantalla por terminada sin revisarla visualmente (captura en desktop y móvil)
- NO agregar features que no se pidieron
- NO construir 30 funciones a medias; mejor 5 perfectas

---

## Revisión antes de entregar

Antes de dar cualquier pantalla por terminada, verifica:

- [ ] ¿Alguien podría decir "esto lo hizo una IA" al verlo? Si sí, rehacer.
- [ ] ¿Usa solo los tokens definidos (color, tipografía, espaciado, radio)?
- [ ] ¿Tiene estados vacío, carga, error y con muchos datos?
- [ ] ¿Se ve bien en 390px?
- [ ] ¿Los textos suenan a una persona real de Nicaragua?
- [ ] ¿La acción principal es obvia?
- [ ] ¿Algún elemento cae en las listas de este archivo?

Si cualquier respuesta falla, corregir antes de entregar.
