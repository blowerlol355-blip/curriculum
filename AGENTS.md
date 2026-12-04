# AGENTS.md — Guía de Contexto y Reglas para Modelos de IA

Este archivo provee contexto técnico directo, invariantes y recetas exactas para asistentes y agentes de IA que trabajen en este repositorio. Para una explicación narrativa de cada subsistema, consulta también `docs/ARCHITECTURE.md`.

---

## 1. Identidad del Proyecto y Stack

- **Proyecto**: Portafolio personal interactivo 3D de **Blower Eduardo** (*Full Stack Developer — .NET & React*, Caracas, Venezuela).
- **Base / Licencia**: Derivado del portafolio 2025 de **David Heckhoff** (`https://david-hckh.com`). Consulta `license.md` antes de tocar créditos.
- **Stack exacto**:
  - **Vue 3.5** (`<script setup lang="ts">`, Composition API pura; **sin** Pinia y **sin** `vue-router`).
  - **TypeScript ~5.9** (`vue-tsc -b` en el paso de build).
  - **Vite 7** + `vite-plugin-glsl` (puerto de desarrollo fijo en `3000` con `strictPort: true`).
  - **Three.js 0.181** + shaders GLSL personalizados (`src/three/`).
  - **GSAP 3.13** (`ScrollTrigger`) + **Lenis 1.3** para scroll suave (`src/animations/`, `src/composables/useScroll.ts`).
  - **Howler.js 2.2** para música reactiva por sección y sprites de sonido (`src/features/sounds/`).
  - **SCSS (`sass`)** con `@use "/src/assets/styles/mixins.scss";` inyectado globalmente desde `vite.config.ts`.
  - **Hosting**: Vercel SPA (`vercel.json` redirige `/(.*)` -> `/index.html`).

---

## 2. Comandos de Entorno y Verificación

```bash
npm install          # Instalar dependencias (verificar primero si existe node_modules/)
npm run typecheck    # Verificación estricta de tipos (vue-tsc -b) — EJECUTAR SIEMPRE tras editar .ts/.vue
npm run build        # vue-tsc -b && vite build (salida en dist/)
npm run dev          # Servidor Vite en http://localhost:3000
```

> **Nota de estado del workspace**: Verifica siempre si `node_modules/` está instalado antes de correr `typecheck` o `build`. Tampoco asumas que existe `.git` inicializado sin comprobarlo.

---

## 3. Reglas Críticas e Invariantes (¡NO ROMPER!)

### Regla 1 — Licencia y atribución obligatoria (`license.md`)
- **NUNCA** elimines los créditos de autoría de **David Heckhoff** (`https://david-hckh.com`) en comentarios del código fuente, en `README.md`, en `license.md` ni el bloque de atribución en `src/components/Footer.vue` (controlado por `VITE_SHOW_ATTRIBUTION`, que debe mantenerse activo en despliegues públicos).

### Regla 2 — Trampa de Idiomas (`i18n`): `en` contiene ESPAÑOL
- Los locales definidos en `src/i18n/constants/index.ts` son `"en"` (por defecto) y `"de"`.
- **Estado real actual**: Todos los textos dentro de `en` (`src/i18n/messages/namespaces/common/en.json`, `src/content/projects/en/*.ts`, `src/content/projects/previews/en.ts`) están escritos en **ESPAÑOL**, mientras que `de` está en **ALEMÁN**.
- Además, la clave `"germany"` en `common/{en,de}.json` almacena la ubicación actual (`"Caracas, Venezuela"`), leída en `BoxDetails.vue` mediante `t('germany')`.
- Si el usuario pide cambiar textos en español sin pedir reestructurar el sistema i18n, edita los archivos bajo `en` (y mantén sincronizado `de` si corresponde). Si pide arreglar el selector de idiomas (ej. `es` + `en`), debes actualizar:
  1. `src/i18n/constants/index.ts` (`LOCALES` y `LOCALE_DEFAULT`)
  2. `src/i18n/composables/useTranslations.ts` (fallback de idioma)
  3. `src/components/LangSwitch.vue` y `src/components/Footer.vue` (enlaces `/legal` y `/privacy`)
  4. `src/content/projects/index.ts` (`projectModules`) y `src/content/projects/previews/index.ts` (`previews`)
  5. `src/features/home/components/BoxServices.vue` (`locale.value === ...`)
  6. Carpetas `src/i18n/messages/namespaces/common/`, `src/content/projects/` y `src/content/projects/previews/`.

### Regla 3 — Trampa de Variables CSS (`src/assets/styles/colors.scss`)
- Los nombres de los custom properties CSS provienen del diseño original, **pero sus valores hexadecimales son oscuros + verde neón**:
  - `--color-beige-400`: `#221d17` (marrón/negro muy oscuro de fondo, **no** beige claro).
  - `--color-orange-400`: `#00ff44` (verde neón de acento, **no** naranja).
  - `--color-cyan-400`: `#00ff00` (verde matriz puro en bordes holográficos, **no** cian).
  - `--color-text-cyan-400`: `#aaffaa` (texto verde claro en sección `About`).
  - `--color-dark-blue-600`: `#002200` (verde muy oscuro).
- En Three.js, los colores de limpieza del `WebGLRenderer` están en `src/three/common/colors.ts` (`beigeDark: #16120e`, `beigeLight: #221d17`).

### Regla 4 — Enrutamiento Custom (NO usar `vue-router`)
- El enrutamiento vive en `src/composables/useRouteObserver.ts` y `src/composables/useRouter.ts`.
- Solo existen dos patrones de ruta SPA:
  - `/` -> Home (`projectId === null`)
  - `/project/<slug>` -> Overlay de detalle (`projectId === "<slug>"`)
- Para navegar internamente usa el componente `<Link to="/project/..." />` (`src/components/Link.vue`) o `const router = useRouter(); router.push(...)`. Nunca uses `<router-link>`.

### Regla 5 — Mixins SCSS y Atributos Interactivos DOM
- **Mixins**: No re-importes `mixins.scss` manualmente en componentes Vue; Vite ya inyecta `@use "/src/assets/styles/mixins.scss";`. Úsalos directamente como `@include mixins.mq("md")`, `@include mixins.landscape`, `@include mixins.hover`.
- **Cursor y Audio**: En botones y enlaces interactivos respeta los atributos declarativos:
  - `data-cursor="circle-white" | "circle-black" | "arrow" | "arrow-external"` (leído por `Cursor.vue`).
  - `data-sound="click"` (leído por `useClickSounds.ts`).
  - `data-hoversound="hover"` (preparado para `useHoverSounds.ts`).
  - Clase `.children-unclickable` para evitar que SVGs/textos hijos intercepten el `e.target` del cursor o clic.

---

## 4. Mapa Rápido de Tareas Frecuentes (Playbooks)

### A. Agregar, editar o eliminar un Proyecto / Servicio
Todo cambio de catálogo debe mantener **sincronizados estos 5 puntos**:
1. **`src/content/projects/index.ts`**: Arreglo `projectIds` (define el tipo `ProjectId`).
2. **`src/content/projects/previews/en.ts`** y **`de.ts`**: Tarjetas de la grilla en Home y orden de `NextProject`.
   - `category: "service"` renderiza en el bloque **"Lo que hago"** (`what-i-do`).
   - `category: "project"` renderiza en el bloque **"Mis proyectos"** (`my-projects`).
3. **`src/content/projects/en/<slug>.ts`** y **`de/<slug>.ts`**: Objeto `ProjectContent` con `title`, `theme`, `tags`, `description`, `live?`, `source?`, y `components` (`media` | `imageText` | `list` | `text`).
4. **Etiquetas (`tags`)**: Cada string en `tags` debe existir en `TagVariant` y `tagLabels` (`src/components/tagVariants.ts`) **y** tener su regla `.tag-variant-<nombre>` en `src/components/Tag.vue`.
5. **Tema CSS del proyecto (`src/assets/styles/projects.scss`)**: `Project.vue`, `ProjectBackground.vue`, `Header.vue` y `Cursor.vue` aplican dinámicamente la clase `.project-<slug>`. Define `.project-<slug>` en `projects.scss` con `--color-background-300`, `--color-background-400`, `--color-text-400`, `--color-text-300`, `--color-grayscale-400`, `--color-grayscale-500`, `--color-accent-400` y `--color-accent-text-400`.

### B. Editar perfil personal, habilidades y contacto
- **Nombre principal en portada**: `src/features/home/components/Hero.vue` (`<h1>Blower<br />Eduardo</h1>`).
- **Rol, biografía, ubicación y etiquetas de UI**: `src/i18n/messages/namespaces/common/{en,de}.json`.
- **Lista de habilidades técnicas (caja holográfica derecha en About)**: Constantes `SERVICES_EN` y `SERVICES_DE` hardcodeadas en `src/features/home/components/BoxServices.vue`.
- **Redes sociales y email**: `src/content/social.ts` (`social[0]` debe seguir siendo `mailto:...` porque `PreviewCard.vue` usa `social[0].url` para la tarjeta *"Iniciar un nuevo proyecto"*).
- **SEO / OpenGraph / `<title>`**: `index.html`.
- **Feature flags**: `src/utils/features.ts` (`sounds`, `introWave`, `startProject`).

### C. Modificar escenas 3D, cámara o animaciones de scroll
- **Manifiesto de carga 3D**: `src/sources.ts` -> cargado por `src/utils/resources.ts` (`resources.items["nombre"]`).
- **Posiciones de cámara por sección/orientación**: `src/animations/waypoints-data.ts` (`landscape` y `portrait` para `hero`, `about-1`, `about-2`) y `src/three/core/camera.ts` (`contactPosition` / `contactFocus`).
- **Sincronización Scroll <-> Escena**:
  - `src/animations/scenes.ts` (`sceneWeights` y `sceneWeightsInOut`).
  - `src/animations/transitions/about.ts` (controla la aparición secuencial de `BoxDetails`, `BoxDescription`, `BoxServices`, `ProgressCount` y los pesos `about`, `about-1`, `about-2` a lo largo de `.about-spacer` de `250lvh`).
  - `src/animations/transitions/contact.ts` (controla `sceneWeightsInOut.contact`).
- **Anclaje 3D de cajas HTML en About**: `point = new Vector3(...)` dentro de `BoxDetails.vue`, `BoxDescription.vue` y `BoxServices.vue`, proyectado por `src/components/ProjectedElement.vue`.
- **Objetos 3D clickeables**: Registran un `ClickableBox3` en `raycast.boxesToCheck` (`src/three/utils/raycast.ts`).

---

## 5. Problemas Conocidos / Deuda Técnica Actual del Repositorio

Ten presentes estos detalles al diagnosticar errores visuales o proponer mejoras:

1. **`projects.scss` desactualizado**: `src/assets/styles/projects.scss` todavía define clases para los slugs heredados (`.project-cubewar`, `.project-quibbo`, etc.) y **no** define clases `.project-<slug>` para los 8 proyectos actuales (`automation`, `dashboard`, `webpage`, `webapp`, `rarebloat`, `chaguacars`, `findocs`, `stockpilot`). Como resultado, `--color-background-300` no está definido al abrir un proyecto (dejando transparente `.project-background` en `ProjectBackground.vue` o usando fallbacks parciales).
2. **Estilos faltantes en `Tag.vue`**: `tagVariants.ts` tiene 42 variantes, pero `Tag.vue` solo estiliza las 13 originales; las otras 29 (`typescript`, `tailwind`, `supabase`, `prisma`, `n8n`, `gsap`, `python`, `fastapi`, `rag`, `gemini`, `pgvector`, `chartjs`, `dashboard`, `vue`, `nuxt`, `pinia`, `firebase`, `ai-api`, `animations`, `seo`, `stripe`, `iot`, `arduino`, `node-red`, `mqtt`, `home-assistant`, `responsive`, `whatsapp`, `gray`) carecen de color/borde específico en `Tag.vue`.
3. **URL de LinkedIn genérica**: En `src/content/social.ts`, `linkedin` apunta a `https://www.linkedin.com/feed/` en vez del perfil público del autor.
4. **Páginas legales de plantilla**: `public/legal.html`, `public/privacy.html`, `public/de/legal.html` y `public/de/privacy.html` contienen aún la información del autor original de la plantilla.
5. **Activos huérfanos y peso de imágenes**: Existen ~14 MB de videos `.mp4` (`src/assets/videos/`) e imágenes WebP de proyectos antiguos de la plantilla que no se importan en ningún módulo activo, además de miniaturas `.png` de 470–658 KB en `src/assets/thumbnails/` convertibles a `.webp`.
