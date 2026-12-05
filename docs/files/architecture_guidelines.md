# Arquitectura de EmblemForge

EmblemForge unifica tres herramientas que antes vivían como páginas sueltas:

| Estudio | Origen | Resultado en esta app |
| --- | --- | --- |
| Forja 3D | BlasonFX | Emblema PNG extruido, animado y exportable a WebM o GIF |
| Codex | scroll-tournament | Cuadro de torneo sobre pergamino, con línea de tiempo y exportación |
| Overlay | overlay-fight | Marcador de combate (arcade o manual antiguo) exportable a PNG transparente |

El autor del proyecto es [HugoFernandoColmenares](https://github.com/HugoFernandoColmenares).

## Caso de uso y resultado esperado

Un mismo operador prepara la identidad visual de un torneo de esgrima histórica o de un combate en directo:

1. En **Forja 3D** carga un escudo con fondo transparente, elige una plantilla (impacto, órbita, forja, portal o carga) y exporta un clip para redes o para la pausa del stream.
2. En **Codex** escribe a los participantes, designa vencedores (o los sortea), reproduce el pergamino y exporta vídeo, GIF o el JSON del cuadro.
3. En **Overlay** compone el marcador de dos combatientes, con vidas y puntos en estilo arcade o sin vidas en estilo de tratado, y descarga un PNG con alfa para OBS.

No hay cuentas, ni servidor de dominio, ni estado compartido entre pestañas. Cada estudio es autónomo. Lo que se comparte es la cáscara visual, la descarga de archivos y los codificadores de GIF y WebM.

La página de inicio se prerenderiza. Los tres estudios se renderizan solo en el cliente: el lienzo, WebGL y `MediaRecorder` no existen durante el prerender y no deben pagar hidratación.

## Prioridad

El rendimiento manda sobre la simetría estética del árbol de carpetas y sobre las abstracciones que no se usan.

- La detección de cambios es zoneless y `OnPush`. El estado de interfaz vive en signals. Un fotograma del lienzo no tiene que despertar a Angular: la reproducción escribe el signal de la línea de tiempo como mucho unas treinta veces por segundo, y el WebGL sigue a 60.
- Three.js entra solo en el chunk perezoso de `/forge`.
- Los motores de pergamino, overlay y forja son funciones puras o clases sin `providedIn: 'root'`, para que el paquete inicial no las arrastre.
- Las texturas de pergamino y el ruido del overlay se cachean. Reconstruir el emblema 3D al mover un slider se retrasa 120 ms.
- La cuantización del GIF usa una LUT. No se recorre la paleta por cada píxel en cada fotograma.
- No hay librería de alertas, de estado global ni de componentes de UI.

## Capas

El dominio del cuadro vive en `src/app/features/tournament/domain` y no importa Angular ni el DOM. El JSON en español es un adaptador (`features/tournament/infrastructure`). Los contratos que cruzan estudios siguen en `core`; los tipos de un solo estudio viven junto a su dominio. `core` ya no es el único lugar para interfaces.

```text
src/app/
  core/
    interfaces/     contratos y alias de tipo. Único lugar donde pueden declararse
    data/           literales: navegación, presets, paletas, participantes de ejemplo
    services/
      utils/        funciones puras (easing, slug, lectura de inputs)
      media/        GIF, WebM y descarga
      forge/        escena 3D y composición 2D
      tournament/   cuadro, pergamino, escenas y reproductor
      overlay/      pintado del marcador
  shared/
    components/     header, footer, sidebar, panel y tarjeta de estudio
  pages/
    home/
    forge/
    codex/
    overlay/
```

No hay carpeta `guards`. Ninguna ruta exige sesión. Cuando haga falta un guard, vivirá en `core` e importará sus contratos desde `core/interfaces`. No se crean archivos vacíos “por si acaso”.

### Core

Infraestructura. Aquí no hay plantillas ni CSS.

- `interfaces/`: cada `interface` y cada `type` del dominio. Un servicio no declara un contrato al lado de la implementación. Las filas JSON del códice (`titulo`, `rondas`, `izquierda`, `ganador`) se conservan porque son el formato de archivo que ya existía.
- `data/`: constantes. Los servicios no esconden listas de temas ni nombres de ejemplo.
- `services/`: motores y efectos de navegador. Lo que no toca el DOM es una función. `DownloadService` es el único `@Injectable` de raíz porque cualquier estudio puede guardar un `Blob`.

### Shared

Piezas de presentación sin estado de dominio. Reciben `input()` y proyectan contenido. El header conoce las rutas; no conoce emblemas, combates ni participantes.

### Pages

Cada ruta perezosa tiene un coordinador. El coordinador guarda los signals, llama al motor y reparte el estado a los hijos. Los hijos de `components/` no importan Three ni el codificador GIF.

| Ruta | Coordinador | Hijos |
| --- | --- | --- |
| `/` | `HomePage` | `app-studio-card` |
| `/forge` | `ForgePage` | controles y escenario |
| `/codex` | `CodexPage` | controles y escenario |
| `/overlay` | `OverlayPage` | controles y escenario |

## Alias

Definidos en `tsconfig.json`:

| Alias | Ruta |
| --- | --- |
| `@core/*` | `src/app/core/*` |
| `@shared/*` | `src/app/shared/*` |
| `@pages/*` | `src/app/pages/*` |

## Reglas de código

1. **Signals.** El estado local es `signal`, `computed`, `input` y `output`. No hay suscripciones RxJS para la interfaz. `Promise` solo cubre una exportación o la carga de una imagen.
2. **OnPush** en todos los componentes.
3. **Tipado estricto** (`strict` en TypeScript). Nada de `any` para el JSON: se estrecha con `unknown`.
4. **SOLID, en concreto.** Un componente de escenario no valida el torneo. Un motor no pinta botones. Los estudios dependen de los contratos de `core/interfaces`, no de objetos anónimos repetidos.
5. **KISS.** No hay store global para tres páginas que no comparten datos.
6. **DRY.** El easing, la descarga, el WebM y las dos estrategias de GIF están una sola vez. La paleta del lienzo vive en `core/data` para no leer el DOM en cada fotograma.
7. **Tamaño.** Un componente de interfaz debería quedar entre 200 y 400 líneas, imports incluidos. Si crece, se parte en otro hijo o se mueve lógica al motor. Un pintor de lienzo puede pasar de 400 líneas cuando partirlo rompería un solo pase de dibujo; aun así, la forja, el pergamino y el overlay están separados por etapa (malla, partículas, fotograma, cuadro, escenas).
8. **Archivos de componente.** HTML, CSS y TS separados. El CSS del componente solo describe el host. El resto son clases globales del sistema de diseño, para no duplicar reglas ni romper el presupuesto de estilos por componente.
9. **Plantillas.** Sin cálculos de negocio en el HTML. El formato de tiempo y los tramos de la línea de tiempo salen de `computed()`.

## Flujo de un fotograma

```text
signal de proyecto  →  motor (fuera del template)
                    →  canvas / WebGL
                    →  signal de reproducción, como mucho ~30 Hz
                    →  OnPush pinta playhead, tiempo y barra
```

Salir de la ruta cancela `requestAnimationFrame`, revoca objetos y, en la forja, llama a `forceContextLoss()` para soltar la GPU.

## Qué no entra en el paquete inicial

- `three`
- El encoder GIF de mediana y el de paleta fija
- Los pintores de pergamino y de overlay

La home, el header y el footer tienen que poder prerenderizarse sin WebGL.
