# Arquitectura del Proyecto

Este documento explica en detalle cómo está construido el portafolio por dentro. Está pensado tanto para **desarrolladores humanos** que quieran modificar el código con seguridad como para **modelos de IA** que necesiten contexto profundo de algún subsistema.

---

## 1. Visión general de alto nivel

La aplicación es una **Single Page Application (SPA)** construida con **Vue 3 + TypeScript + Vite**, sin dependencias pesadas de estado ni de enrutamiento externo (no usa Pinia ni `vue-router`).

La interfaz se compone de **dos capas superpuestas** gestionadas en `src/App.vue`:

1. **Capa principal (`Home.vue`)**: Contiene toda la página de inicio (`Hero`, `About`, `Projects`, `Contact`, `Footer`) sobre un único `<canvas>` de WebGL (`Three.js`) que se mantiene fijo (`position: sticky`) durante las primeras secciones y se reposiciona al final para la escena de contacto.
2. **Capa de detalle (`Project.vue` + `ProjectBackground.vue`)**: Un overlay animado que se desliza sobre la página principal cuando la URL coincide con `/project/<slug>`. Mientras un proyecto está abierto, el renderizador WebGL se pausa (`renderer.setIsActive(false)`) para ahorrar GPU.

```text
index.html (Preloader SVG + #app)
  └── src/main.ts (Registra GSAP ScrollTrigger y monta App.vue)
        └── src/App.vue
              ├── Header.vue (Barra superior fija: volver, logo, contacto, sonido)
              ├── Home.vue (Página principal)
              │     ├── <canvas> Three.js (Escenas: Habitación -> Holograma -> Contacto)
              │     ├── Hero.vue ("Blower Eduardo" + banner de rol)
              │     ├── About.vue (3 cajas holográficas proyectadas desde coordenadas 3D)
              │     ├── Projects.vue (Tarjetas divididas en "Lo que hago" y "Mis proyectos")
              │     ├── Contact.vue ("¡Trabajemos juntos!" + botones sociales)
              │     └── Footer.vue + HeaderHome.vue (Píldora flotante de navegación inferior)
              ├── ProjectBackground.vue + Project.vue (Overlay para /project/:slug)
              └── Cursor.vue (Cursor personalizado en dispositivos con puntero fino)
```

---

## 2. Flujo de carga e inicialización (Boot Lifecycle)

1. **`index.html`**: Arranca con `<body class="is-loading">` y muestra un `.preloader` SVG inline con el logotipo enmascarado (`#preloader-mask`). Mientras `is-loading` está activo, el scroll está bloqueado por CSS.
2. **Carga de activos 3D (`src/utils/resources.ts` + `src/sources.ts`)**:
   - Al importarse `resources`, se instancia la clase `Resources` y ejecuta `resources.startLoading()` inmediatamente.
   - Descarga los **4 modelos `.glb`** (`avatar`, `lab`, `room`, `contact`) y las **15 texturas** declaradas en `src/sources.ts` usando `GLTFLoader` y `TextureLoader`.
   - Emite eventos `progress` (`0` a `1`) y `ready` mediante `EventEmitter`.
3. **Preloader (`src/composables/usePreloader.ts`)**:
   - Escucha `resources.on("progress")` y escala la máscara del SVG (`progress = 0.25 + resourcesProgress * 0.75`).
   - Al llegar a `1`, espera `0.2s`, quita `.is-loading` del `<body>`, oculta `.preloader` y cambia `preloaderVisible` a `false`.
4. **Inicialización de escenas y animaciones (`src/features/home/components/Home.vue`)**:
   - `three.init(canvas)` espera a `resources.once("ready")` para inicializar tamaños, cámara, `renderTarget`, `renderer`, todos los objetos 3D, compilar los shaders (`renderer.compile()`) y activar el `raycast`.
   - Cuando `projectsLoaded`, `threeInitialized` y `!preloaderVisible` se cumplen, se ejecuta `animations.init()` (activa `scenes`, `waypoints` y la animación de `intro`).

---

## 3. Enrutamiento propio e historial (`composables/`)

El proyecto implementa un router minimalista basado en la History API nativa del navegador:

- **`src/composables/useRouteObserver.ts`**:
  - Envuelve `history.pushState` y `history.replaceState` para emitir un evento `window` personalizado llamado `"route-change"` (dentro de `queueMicrotask` para evitar colisiones de reactividad en Vue).
  - Expone refs/computeds globales:
    - `path`: ruta actual (`window.location.pathname`).
    - `projectId`: extrae el `<slug>` si la ruta coincide con `/^\/project\/([^/]+)$/`, o `null` si está en inicio.
    - `recentProjectId`: recuerda el último `projectId` visitado para que el contenido del proyecto no desaparezca a mitad de la animación de cierre.
    - `projectVisible`: `true` cuando `projectId !== null && !isTransitioning`.
- **`src/composables/useRouter.ts`**: Provee `push(path)`, `replace(path)` y `back()`.
- **`src/composables/useProjectTransition.ts`**: Cuando `projectId` pasa de `null -> slug` o `slug -> null`, activa `isTransitioning = true` durante `500ms` (`ROUTE_TRANSITION_DURATION`), sincronizado con `--transition-route-duration: 0.5s` en CSS.
- **`src/composables/useFirstRoute.ts`**: Detecta si el usuario entró directamente por URL a `/project/<slug>` para que el botón "Atrás" del `Header` haga `router.push("/")` en vez de salir del sitio con `router.back()`.
- **`vercel.json`**: Redirige cualquier ruta `/(.*)` a `/index.html` para soportar recargas directas en producción.

---

## 4. Scroll suave y sistema de animaciones (`src/animations/`)

### Scroll con Lenis (`src/composables/useScroll.ts`)
- Crea una instancia global `lenis` (`lerp: 0.08`) conectada al loop `gsap.ticker` y sincronizada con `ScrollTrigger.update()`.
- Durante las transiciones de ruta (`isTransitioning`), detiene Lenis temporalmente (`lenis.stop()`) y limpia la memoria de scroll.

### Pesos de escena (`src/animations/scenes.ts`)
El estado visual del mundo 3D no depende de "páginas" rígidas, sino de pesos continuos entre `0` y `1`:
- `sceneWeightsInOut` almacena `{ in, out }` para `hero`, `about`, `about-1`, `about-2` y `contact` (animados por `ScrollTrigger` en `transitions/about.ts` y `transitions/contact.ts`).
- En cada frame (`gsap.ticker`), `sceneWeights[key]` se calcula como:
  `clamp(0, 1, in * (1 - out))`
  - `in = 0, out = 0` -> aún no se ha llegado a la sección (`weight = 0`).
  - `in = 1, out = 0` -> sección completamente activa (`weight = 1`).
  - `out = 1` -> ya se pasó hacia abajo (`weight = 0`).

### Cámara y Waypoints (`src/animations/waypoints.ts` y `waypoints-data.ts`)
- Define posiciones (`position`) y puntos de enfoque (`focus`) separados para orientación `landscape` y `portrait`.
- Interpola la posición de la cámara según `sceneWeights` entre el escritorio (`hero`) y la cápsula holográfica (`about-1` / `about-2`), añadiendo parallax suave con el ratón en escritorio.
- En la sección `contact`, la cámara salta a coordenadas inferiores (`y ≈ -8.5`) mirando a la escena de contacto nocturna.

---

## 5. Motor 3D y Shaders (`src/three/`)

### Estructura de `src/three/`
- **`core/`**:
  - `scene.ts`: Escena principal de Three.js.
  - `camera.ts`: `PerspectiveCamera` (FOV 38) dentro de un `Group` para aplicar parallax independiente de la posición base. Incluye `camera.project(Vector3)` para convertir coordenadas 3D a píxeles 2D de pantalla.
  - `renderTarget/index.ts`: Crea una escena secundaria y un `WebGLRenderTarget` donde se renderiza el avatar para proyectarlo con efecto holograma durante la sección `About`.
  - `renderer.ts`: `WebGLRenderer` sin antialias nativo, cambia dinámicamente el color de fondo (`#221d17` general vs `#16120e` en contacto), precompila shaders al iniciar y solo renderiza `renderTarget` cuando `sceneWeights.about > 0.001`.
- **`objects/`**:
  - `room/`: Habitación isométrica del inicio (`desktops`, `mouse`, `penguin`, `notes`, `music`, `message-popup`, `shadow`).
  - `avatar/`: Modelo del personaje con animaciones esqueléticas (`animations.ts`), expresiones faciales por spritesheet (`face.ts`), materiales matcap personalizados y versión holográfica (`hologram.ts`).
  - `lab/`: Tubo/base sci-fi de la sección `About` con electricidad, brillo y partículas ascendentes (`base`, `electric`, `particles`, `plane`, `shine`).
  - `grid-floor/` y `dark-plane/`: Suelo cuadriculado y plano oscuro de transición cuando entra el modo laboratorio/holograma.
  - `contact/`: Escena final con el personaje durmiendo y sprites de "Zzz" (`sleeping-sprite.ts`).
- **`utils/raycast.ts`**:
  - En lugar de hacer raycasting costoso contra mallas complejas de miles de triángulos, usa cajas delimitadoras `ClickableBox3` (`Box3` con callbacks `onClick` y `hoverSound`).
  - Controla las interacciones al hacer clic en objetos 3D (como el pingüino, notas musicales, etc.) y cambia el cursor a puntero/círculo.
- **`shaders/`**:
  - 17 carpetas de shaders GLSL (`vertex.glsl` + `fragment.glsl`) más `includes/` compartidos, importados directamente gracias a `vite-plugin-glsl`.

### Conexión 3D <-> HTML (`ProjectedElement.vue`)
En `About.vue`, las tres tarjetas estilo terminal (`BoxDetails`, `BoxDescription`, `BoxServices`) están envueltas en `<ProjectedElement :point="Vector3">`. En orientación horizontal (`landscape`), `ProjectedElement` proyecta ese punto 3D en cada frame con `camera.project(point)` para anclar las cajas HTML exactamente al lado de la cápsula 3D. En vertical (`portrait`), se posicionan de forma estática en pantalla.

---

## 6. Contenido de Proyectos y Bloques Modulares

### Archivos de datos (`src/content/`)
- **`src/content/projects/index.ts`**:
  - Exporta `projectIds` (lista maestra de slugs activos) y carga de forma ansiosa (`import.meta.glob(..., { eager: true })`) todos los módulos de `en/*.ts` y `de/*.ts`.
- **`src/content/projects/previews/{en,de}.ts`**:
  - Arreglo de tarjetas `ProjectPreview` (`title`, `slug`, `thumbnail`, `description`, `category?: "service" | "project"`).
  - También determina el orden del botón **"Siguiente Proyecto"** (`NextProject.vue`) al final de cada caso de estudio.
- **`src/content/projects/{en,de}/<slug>.ts`**:
  - Exporta un objeto `ProjectContent`:
    - `title`: Nombre del proyecto.
    - `theme`: `"light" | "dark"`.
    - `tags`: Arreglo de `TagVariant` (definidos en `src/components/tagVariants.ts`).
    - `description`: Resumen principal en el hero del proyecto.
    - `live` *(opcional)*: URL del botón "Ver en vivo".
    - `source` *(opcional)*: URL del botón "Código Fuente".
    - `components`: Lista de bloques de contenido renderizados dinámicamente por `ProjectComponent.vue`.

### Tipos de bloques disponibles en `components` (`src/features/projects/types.ts`)
1. **`media`** (`Media.vue`): Imagen o video `16:9` con animación de zoom suave al hacer scroll y pie de foto opcional con muescas decorativas (`Notch`).
   - Props: `{ type: "image" | "video", src: string, alt?: string, caption?: string }`
2. **`imageText`** (`ImageText.vue`): Diseño a dos columnas (imagen a un lado + otro bloque anidado como `text` o `list` al otro).
   - Props: `{ imagePosition: "left" | "right", src: string, alt?: string, border?: boolean, component?: ProjectComponentProps }`
3. **`list`** (`List.vue`): Lista con viñetas (soporta HTML inline en cada ítem mediante `v-html`).
   - Props: `{ title?: string, items: string[], size?: "sm" | "md" | "lg" }`
4. **`text`** (`Text.vue`): Bloque de título y párrafo descriptivo.
   - Props: `{ title?: string, text?: string }`

---

## 7. Internacionalización (`src/i18n/`)

- Configuración de locales en `src/i18n/constants/index.ts` (`en` y `de`, por defecto `en`).
- `useTranslations()` (llamado en `App.vue`) lee `localStorage.getItem("portfolio-locale")`; si no existe, revisa `navigator.language` y cae por defecto en `"en"`.
- Carga asíncrona con caché en memoria y deduplicación de promesas en vuelo (`src/i18n/utils/load.ts`).
- Función helper `t(key, { variable })` en `src/i18n/utils/translate.ts` que soporta interpolación con llaves simples como `{project}`.

> **Detalle importante del estado actual:** Aunque la clave de idioma se llama `"en"` y el selector muestra `EN` / `DE`, todos los archivos bajo `en` (`common/en.json`, `projects/en/*.ts`, `previews/en.ts`) fueron traducidos directamente al **español**, mientras que `de` mantiene traducciones al **alemán**.

---

## 8. Sistema de Audio (`src/features/sounds/`)

Gestionado con **Howler.js**, desactivado inicialmente hasta que el usuario interactúa con el control de volumen (`SoundsToggle.vue`) o según el estado global:
- **Música de fondo (`definitions/music.ts` + `composables/useMusic.ts`)**:
  - `luci.ogg`: Pista principal en la habitación/inicio.
  - `ambient-pads.ogg`: Pista ambiental cuando el usuario entra en la sección holográfica `About`.
- **Efectos y Sprites (`definitions/sprites.ts`, `definitions/sounds.ts`)**:
  - Usa audio sprites combinados (`room.mp3` y `contact.ogg`) para sonidos ambientales 3D (`bird`, `keyboard`, `mouse-wheel-*`, `notification`, `snore`, `gasp`) además de `click.mp3` para UI.
  - La carpeta raíz `sounds/` contiene los `.mp3` individuales y las instrucciones para regenerar los sprites con `npx audiosprite`.
- **Atributos declarativos en HTML**:
  - Cualquier elemento con `data-sound="click"` reproduce el sonido de clic automáticamente gracias al listener global de `useClickSounds.ts`.
  - `useHoverSounds.ts` soporta `data-hoversound="hover"`, aunque actualmente está comentado en `App.vue`.

---

## 9. Estilos, Variables CSS e Interacciones UI (`src/assets/styles/`)

- **Mixins globales**: `vite.config.ts` inyecta automáticamente `@use "/src/assets/styles/mixins.scss";` en todos los bloques `<style lang="scss">`.
  - Breakpoints (`mixins.mq("sm" | "md" | "lg" | "xl" | "xxl" | "xxxl")`): `480px`, `840px`, `1024px`, `1280px`, `1600px`, `1920px`.
  - Orientación y puntero: `mixins.landscape`, `mixins.landscape-large`, `mixins.hover`.
- **Paleta de colores (`colors.scss`) — ¡Atención con los nombres!**:
  - Los nombres de las variables CSS se conservaron de la plantilla original, pero sus valores fueron personalizados a un tema **oscuro marrón/negro con acentos verde neón/matrix**:
    - `--color-beige-400` -> `#221d17` (fondo oscuro principal)
    - `--color-orange-400` -> `#00ff44` (acento verde brillante)
    - `--color-cyan-400` -> `#00ff00` (bordes y líneas del holograma en verde puro)
    - `--color-hologram-top` / `--color-hologram-bottom` -> tonos verde oscuro translúcido
- **Cursor personalizado (`Cursor.vue`)**:
  - Lee `data-cursor="circle-white" | "circle-black" | "arrow" | "arrow-external"` subiendo por el árbol DOM desde el elemento bajo el ratón.
  - La clase utilitaria `.children-unclickable` (`pointer-events: none` en hijos) se usa en botones y enlaces para asegurar que los eventos de clic y cursor apunten al contenedor.

---

## 10. Notas de mantenimiento y puntos pendientes detectados

1. **Idiomas (`en` vs `es`)**: La clave `"en"` sirve español y la clave de traducción `"germany"` contiene `"Caracas, Venezuela"`. Si se desea bilingüismo Español/Inglés real (en lugar de Español/Alemán), conviene migrar o reemplazar el locale `de`/`en`.
2. **Temas por proyecto en `src/assets/styles/projects.scss`**: Actualmente `projects.scss` define paletas personalizadas para los slugs antiguos de la plantilla (`.project-cubewar`, `.project-quibbo`, etc.), pero no para los 8 slugs actuales (`automation`, `dashboard`, `webpage`, `webapp`, `rarebloat`, `chaguacars`, `findocs`, `stockpilot`). Agregar clases `.project-<slug>` en `projects.scss` (con `--color-background-300`, `--color-background-400`, `--color-accent-400`, etc.) permitirá dar identidad cromática propia al fondo de cada proyecto abierto.
3. **Colores de etiquetas en `src/components/Tag.vue`**: `tagVariants.ts` define 42 variantes, pero `Tag.vue` solo incluye reglas `.tag-variant-*` para las 13 etiquetas originales; las 29 nuevas se muestran sin color de fondo ni borde propio hasta que se añadan sus estilos en `Tag.vue`.
4. **Enlace de LinkedIn (`src/content/social.ts`)**: Actualmente apunta a `https://www.linkedin.com/feed/` en lugar de la URL pública del perfil personal.
5. **Páginas legales estáticas (`public/legal.html`, `public/privacy.html`, `public/de/*`)**: Aún conservan datos legales de la plantilla original y deben actualizarse antes de publicar en producción comercial/personal definitiva.
6. **Activos heredados sin uso**: En `src/assets/videos/` (~14 MB en `.mp4`), `src/assets/images/projects/` y `src/assets/thumbnails/` permanecen activos de los proyectos antiguos (`cubewar`, `quibbo`, `sharkie`, `particles`, `pokedex`, `streakon`) que ya no están en `projectIds`. Además, varias miniaturas PNG nuevas pesan 470–650 KB y pueden optimizarse a `.webp`.
