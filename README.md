# Portafolio de Blower Eduardo

Sitio web de portafolio personal e interactivo en 3D para **Blower Eduardo** (*Full Stack Developer — .NET & React*). Combina escenas 3D en tiempo real, animaciones guiadas por el scroll, efectos de sonido interactivos y páginas detalladas para servicios y proyectos.

---

## Documentación del proyecto

Este repositorio está documentado tanto para **personas** como para **modelos/agentes de IA**:

- **[README.md](./README.md)** *(este archivo)*: Guía rápida de instalación, uso diario y edición de contenido sin perderse en el código.
- **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)**: Explicación completa de cómo funciona cada parte del sistema (3D, animaciones, rutas, audio, idiomas y estilos).
- **[AGENTS.md](./AGENTS.md)** y **[CLAUDE.md](./CLAUDE.md)**: Contexto técnico estructurado, reglas e invariantes para que cualquier asistente de IA (Antigravity, Claude Code, Cursor, Codex, Copilot, etc.) entienda el proyecto al instante.

---

## Tecnologías principales

| Área | Tecnología | Uso en el proyecto |
| :--- | :--- | :--- |
| **Framework UI** | Vue 3 (`<script setup>`) + TypeScript | Componentes, estado reactivo y vistas |
| **Empaquetador** | Vite 7 + `vite-plugin-glsl` | Servidor local en puerto `3000` y compilación de shaders |
| **Gráficos 3D** | Three.js + Shaders GLSL | Escenas interactivas (habitación, avatar holográfico, contacto) |
| **Animaciones** | GSAP (`ScrollTrigger`) + Lenis | Scroll suave y transiciones sincronizadas con el desplazamiento |
| **Audio** | Howler.js | Música ambiental y efectos de sonido por sección/interacción |
| **Estilos** | SCSS + Variables CSS | Diseño responsivo, grilla de 12 columnas y paleta oscura/verde neón |
| **Despliegue** | Vercel | Configuración SPA lista en `vercel.json` |

---

## Cómo iniciar el proyecto en tu PC

### 1. Requisitos previos
- **Node.js** (versión 18 o superior recomendada) y **npm**.

### 2. Instalar dependencias
Abre una terminal en la carpeta del proyecto y ejecuta:

```bash
npm install
```

### 3. Comandos disponibles

| Comando | Qué hace |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo en `http://localhost:3000` |
| `npm run build` | Verifica tipos con TypeScript (`vue-tsc`) y genera la versión de producción en `dist/` |
| `npm run preview` | Sirve localmente la carpeta `dist/` para probar cómo se verá en producción |
| `npm run typecheck` | Revisa errores de TypeScript sin generar archivos de compilación |

---

## Guía práctica: cómo editar tu información

No necesitas tocar el código 3D para actualizar tu currículum o portafolio. Aquí están los archivos exactos para cada cambio común:

### 1. Cambiar textos principales (título, sobre mí, ubicación, botones)
Edita los archivos JSON de traducciones:
- `src/i18n/messages/namespaces/common/en.json` *(actualmente contiene los textos en **español**)*
- `src/i18n/messages/namespaces/common/de.json` *(contiene los textos en **alemán**)*

> **Nota:** El título principal (`Blower Eduardo`) está en `src/features/home/components/Hero.vue`, y la descripción para Google/redes sociales está en `index.html`.

### 2. Cambiar tus habilidades técnicas (caja holográfica "Habilidades")
Abre `src/features/home/components/BoxServices.vue` y edita las listas `SERVICES_EN` y `SERVICES_DE`.

### 3. Cambiar enlaces de redes sociales y correo
Abre `src/content/social.ts` y actualiza las URLs de:
- `mail` (el primer elemento también se usa en la tarjeta *"Iniciar un nuevo proyecto"*)
- `github`, `linkedin`, `instagram` (o `x`)

### 4. Agregar o editar un proyecto o servicio
La sección de proyectos se divide automáticamente en dos grupos según el campo `category`:
- `"service"` -> aparece bajo **"Lo que hago"**
- `"project"` -> aparece bajo **"Mis proyectos"**

Para **añadir un proyecto nuevo** (por ejemplo, `mi-proyecto`), sigue estos 4 pasos:
1. **Imágenes**: Guarda la miniatura en `src/assets/thumbnails/` y las capturas en `src/assets/images/projects/mi-proyecto/`.
2. **Registrar el ID**: Agrega `"mi-proyecto"` al arreglo `projectIds` en `src/content/projects/index.ts`.
3. **Crear la tarjeta de vista previa**: Añade el objeto en `src/content/projects/previews/en.ts` y `src/content/projects/previews/de.ts`.
4. **Crear la página de detalle**: Crea `src/content/projects/en/mi-proyecto.ts` y `src/content/projects/de/mi-proyecto.ts` (puedes copiar `stockpilot.ts` como plantilla).
   - Si usas una etiqueta tecnológica nueva en `tags`, agrégala en `src/components/tagVariants.ts` y dale color en `src/components/Tag.vue`.

### 5. Activar o desactivar funciones rápidas
En `src/utils/features.ts` puedes cambiar a `true` o `false`:
- `sounds`: muestra u oculta el botón de sonido y activa el audio.
- `introWave`: animación de saludo inicial del avatar 3D.
- `startProject`: muestra u oculta la tarjeta final *"Iniciar un nuevo proyecto"*.

---

## Estructura resumida de carpetas

```text
curriculum-main/
├── index.html               # SEO, metadatos OpenGraph, fuentes precargadas y preloader SVG
├── public/                  # Archivos estáticos (fuentes, favicons, avisos legales)
├── sounds/                  # Archivos fuente .mp3 para regenerar sprites de audio
├── docs/
│   └── ARCHITECTURE.md      # Documentación profunda de arquitectura y subsistemas
├── AGENTS.md                # Guía técnica e invariantes para modelos de IA
├── CLAUDE.md                # Punto de entrada rápido para Claude Code
└── src/
    ├── App.vue              # Componente raíz (coordina Home y el overlay de Proyecto)
    ├── main.ts              # Punto de entrada Vue + registro de GSAP ScrollTrigger
    ├── sources.ts           # Manifiesto de modelos 3D (.glb) y texturas a precargar
    ├── animations/          # Control de escenas, waypoints de cámara y transiciones GSAP
    ├── assets/              # Imágenes, modelos 3D, música, sonidos, estilos SCSS y texturas
    ├── components/          # Componentes UI reutilizables (Header, Footer, Cursor, Tag, etc.)
    ├── composables/         # Lógica reactiva global (router propio, scroll Lenis, preloader)
    ├── content/             # Datos del portafolio (proyectos, previews y redes sociales)
    ├── features/            # Módulos principales: home/, projects/ y sounds/
    ├── i18n/                # Sistema propio de idiomas y traducciones
    ├── three/               # Motor Three.js: cámara, renderer, objetos 3D, raycast y shaders
    └── utils/               # Cargador de recursos, tamaños de pantalla, EventEmitter y flags
```

---

## Credits & Attribution

This project was created and designed by **David Heckhoff** and adapted as a personal portfolio by **Blower Eduardo**.

If you use this project or substantial parts of its source code as a base for your own portfolio or work, attribution must be preserved in accordance with [license.md](./license.md).

Please keep:
- existing credit comments in the source code
- this attribution section in the README
- a visible reference to the original project/repository in derivative works

Original portfolio:
-> https://david-hckh.com

Commercial reuse or redistribution of substantial portions of this project without permission is prohibited.
