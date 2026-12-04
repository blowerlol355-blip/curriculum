# CLAUDE.md

Lee siempre primero **[AGENTS.md](./AGENTS.md)** antes de realizar cambios en este repositorio. Contiene todas las reglas críticas, convenciones, trampas conocidas y comandos de verificación del proyecto.

Para detalles profundos sobre el motor Three.js, shaders GLSL, transiciones GSAP/Lenis, router propio o sistema de audio, consulta **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)**.

## Resumen ultrarrápido
- **Stack**: Vue 3 (`<script setup lang="ts">`) + TypeScript + Vite 7 + Three.js + GSAP/Lenis + Howler.js + SCSS.
- **Sin `vue-router` ni Pinia**: Enrutamiento propio en `src/composables/useRouteObserver.ts` (`/` y `/project/<slug>`).
- **Verificación**: Ejecutar `npm run typecheck` (`vue-tsc -b`) y `npm run build` tras editar código.
- **Cuidado con**:
  1. Preservar siempre la atribución de licencia de David Heckhoff (`license.md`, `README.md`, `Footer.vue`).
  2. El locale `"en"` contiene actualmente los textos en **español** y `"de"` en **alemán**.
  3. En `src/assets/styles/colors.scss`, variables con nombres heredados como `--color-orange-400` y `--color-cyan-400` son en realidad tonos **verde neón** (`#00ff44` / `#00ff00`).
