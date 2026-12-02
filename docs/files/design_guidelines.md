# Guía de diseño de EmblemForge

Sistema visual de los tres estudios: forja oscura, oro de acento y cinabrio para lo que está activo. La densidad es de herramienta, no de landing. Todo el CSS de presentación vive en `src/styles.css`. Los componentes solo estilizan su host y reutilizan clases.

## Tokens

Declarados en `:root`. Un componente no escribe un hex suelto.

| Token | Valor | Uso |
| --- | --- | --- |
| `--color-bg` | `#0b0c10` | Lienzo de la aplicación |
| `--color-surface` | `#14161e` | Barra, pie, sidebar |
| `--color-surface-raised` | `#1c1f2b` | Paneles |
| `--color-border` | `#2a2f42` | Filetes de 1px |
| `--color-text` | `#f3f4f6` | Texto principal |
| `--color-muted` | `#9ca3af` | Etiquetas |
| `--color-accent` | `#f59e0b` | Acción principal, foco, sección activa |
| `--color-accent-strong` | `#d97706` | Extremo del degradado de acción |
| `--color-danger` | `#ef4444` | Exportación GIF, error, fuego |
| `--color-on-accent` | `#1a1206` | Texto sobre el botón de oro |
| `--color-gold` | `#e8bc62` | Codex y campeón |
| `--color-crimson` | `#b93428` | Victoria, cinabrio |
| `--color-vellum` | `#f1e3c4` | Cartelas claras |
| `--color-ink` | `#241811` | Tinta del tratado |
| `--font-display` | Cinzel | Marca y títulos |
| `--font-ui` | Montserrat | Interfaz |
| `--font-mono` | ui-monospace | Tiempos y JSON |
| `--space-2xs` … `--space-2xl` | `0.25rem` `0.5rem` `0.75rem` `1rem` `1.5rem` `2rem` `3rem` | Escala única |
| `--sidebar-w` | `23rem` | Columna de controles en escritorio |
| `--header-h` | `3.625rem` | Barra |

La paleta pintada en el pergamino (`core/data/parchment.data.ts`) repite estos colores a propósito. El lienzo no consulta `getComputedStyle` en cada fotograma.

`html { font-size: 100% }` para que `rem` respete el tamaño que eligió la persona. La base de diseño es 16px.

## Tipografía de apoyo

Se cargan con `preconnect` y `display=swap`, solo los pesos que se dibujan:

- Cinzel 600/700/900, para marca, códice y overlay de tratado.
- Montserrat 600/700/800, para la interfaz.
- Bebas Neue, EB Garamond, IM Fell English y Russo One, para los textos que el lienzo mide con `ctx.font`. Si faltan, la pila cae a Georgia o Impact.

## Composición

Mobile first. La columna de controles va debajo del escenario; a partir de `64rem` pasan a una fila y el sidebar mide `--sidebar-w`.

1. **Sin `margin` para separar hermanos.** El único `margin` del proyecto es el reset global a cero, para anular el margen del user agent. La separación la pone el padre con `gap`. El hueco interior es `padding`.
2. **Flexbox o Grid.** Columna, fila, rejilla de dos o tres y la rejilla de estudios. No hay flotados ni posicionamiento para apilar controles.
3. **`rem` para tamaño, espacio, radio y la barra de reproducción.** `px` solo en el filete de `1px` y en los buffers de lienzo que son un contrato de exportación (1280×720, 960×540, 1920×1080).
4. **Clases, no CSS repetido.** `.stack`, `.row`, `.grid-2`, `.grid-3`, `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-fire`, `.btn-gold`, `.control`, `.panel`, `.choice`, `.dropzone`, `.tracks`, `.progress`, `.studio-card`. Un botón no trae su propia hoja.
5. **Host mínimo.** El CSS de cada componente cabe en el presupuesto de Angular (error a 8 kB) porque no duplica el sistema.

## Componentes compartidos

| Selector | Elemento | Papel |
| --- | --- | --- |
| `app-header` | `header.topbar` | Marca, salto al contenido y navegación entre estudios |
| `app-footer` | `footer.footer` | Autor y licencia |
| `app-sidebar` | `aside.sidebar` | Columna de controles proyectada |
| `app-panel-card` | `section.panel` | Bloque con título y hueco para el formulario |
| `app-studio-card` | `a.studio-card` | Acceso a un estudio desde la home |

`app-header`, `app-footer`, `app-sidebar` y `app-panel-card` usan `display: contents` en el host para que el elemento semántico sea el ítem de flex o de grid, sin una caja extra.

## Interacción

- Objetivo táctil mínimo de `2.75rem` en `.btn`.
- Foco visible: `outline: 2px solid var(--color-accent)` con `outline-offset`.
- El estado activo de navegación, plantilla, estilo y vencedor es un cambio de borde y fondo, no un desplazamiento.
- `prefers-reduced-motion: reduce` anula transiciones y animaciones CSS. La reproducción del lienzo sigue disponible porque es la herramienta, pero no arranca sola si el sistema pide menos movimiento: el operador pulsa reproducir.
- Contraste de texto principal y de etiquetas sobre `--color-bg` y `--color-surface` por encima de WCAG AA. El texto sobre el botón de oro usa `--color-on-accent`.
- HTML semántico: `header`, `nav`, `main`, `aside`, `section`, botones con `type="button"`, `aria-pressed` en las elecciones y `aria-live` en el estado de exportación.

## Rendimiento visual

- No hay sombras grandes en listas que hagan scroll. La sombra del escenario es una sola, en el marco del lienzo.
- No se anima `width`, `height`, `top` ni `left` de layout. La cabeza de lectura usa un porcentaje sobre un track ya posicionado.
- `content-visibility` no aporta con tres tarjetas; no se añade por inercia.
- Las fuentes externas son el único recurso de red del cromado. No hay imágenes de stock: el escudo de ejemplo se dibuja en un canvas.
- `color-scheme: dark` para que los controles nativos no parpadeen en claro.
- El overlay de previsualización no se vuelve a rasterizar más que cuando cambia el signal del marcador. El fondo de croma, damero o pergamino es CSS y no entra en el PNG.
