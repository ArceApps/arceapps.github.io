---
title: "2026 W51: Integrando Stitch Loop en ArceApps"
description: "Documentamos la integración real de Stitch Loop en ArceApps/web-portfolio: tres loops iniciales, skills del repo y validación CI."
pubDate: 2026-12-14
lastmod: 2026-12-14
author: "ArceApps"
keywords: ["Stitch Loop", "ArceApps", "devlog", "agentes de IA", "web-portfolio"]
canonical: "https://arceapps.com/es/devlog/2026-w51-stitch-loop-workflow/"
heroImage: "/images/devlog/2026-w51-stitch-loop-workflow.webp"
tags: ["devlog", "Stitch Loop", "ArceApps", "IA", "Automatización", "Astro", "CI/CD"]
draft: false
reference_id: "7e3b9d42-1a8c-4e5f-b204-9f6c3d8a7e15"
---

## Por qué conectar una capa continua a un repositorio que ya tenía agentes

`ArceApps/web-portfolio` no partía de cero en cuanto a automatización ni a trabajo con agentes de IA. A lo largo de este año hemos ido construyendo una base bastante disciplinada dentro del propio repositorio: un `AGENTS.md` que fija el tono y las reglas del sitio, definiciones de bots en `agents/bots/`, skills editoriales en `agents/skills/`, comandos en `.opencode/commands/` y un pipeline de validación en `.github/workflows/content-ci.yml`.

Sin embargo, había una pieza que seguía dependiendo casi por completo de que yo me acordara de iniciar una sesión manual: la **vigilancia continua de la calidad técnica del portafolio** (accesibilidad, rendimiento y seguridad) y la posibilidad de encargar trabajo asíncrono sin preparar cada contexto desde cero.

El **14 de diciembre de 2026** conectamos [Stitch Loop](https://stitch.google.com/loop) a `ArceApps/web-portfolio`. Esta entrada de devlog documenta únicamente los hechos verificables de esa integración inicial: qué se conectó, cómo se configuraron los tres primeros loops, cómo convive con las convenciones que ya existían en el repositorio y cuál ha sido el primer caso real ejecutado. Si buscas la explicación general de la herramienta y su comparativa con otras alternativas, la tienes en el artículo [Stitch Loop: guía de agentes continuos para proyectos indie](/es/blog/stitch-loop-guide/).

---

## Punto de partida: la infraestructura agéntica que ya vivía en el repositorio

Antes de añadir una herramienta externa, conviene tener claro qué contrato ya existe en el repositorio, porque cualquier agente que entre aquí debe respetarlo en lugar de duplicarlo o contradecirlo.

En `ArceApps/web-portfolio` (construido con Astro 5, TypeScript estricto, Tailwind CSS v4 y `pnpm`) ya estaban en marcha cuatro capas bien definidas:

1. **Fuente de verdad en `AGENTS.md`:** define la filosofía indie del sitio (sin jerga corporativa), la regla obligatoria de **Prior Art** (buscar y enlazar contenido previo antes de crear piezas nuevas), el requisito de portadas WebP `1200×630` en `public/images/`, el bilingüismo simétrico (`src/content/<colección>/es/` y `en/`) y el registro en `agents/bitácora/`.
2. **Roles de bots en `agents/bots/`:** definiciones especializadas (`bot_Sentinel.md`, `bot_Palette.md`, `bot_Bolt.md`, `bot_Scribe.md`, `bot_Curator.md` y `bot_Tester.md`) que separan responsabilidades de seguridad/QA, diseño/UX, rendimiento, redacción, curación y pruebas.
3. **Skills editoriales y comandos:** `agents/skills/write-blog/SKILL.md`, `agents/skills/write-devlog/SKILL.md` y `agents/skills/write-blog-seo/SKILL.md`, junto con sus comandos en `.opencode/commands/` (`write-blog.md`, `write-devlog.md` y `write-blog-seo.md`).
4. **Validación automática local y en CI:**
   - `pnpm test`, que ejecuta Vitest incluyendo `src/i18n-parity-check.test.ts` (respaldado por `scripts/i18n-parity-check.ts`) para bloquear builds si dos archivos bilingües comparten `reference_id` con nombres distintos.
   - `pnpm build`, que ejecuta `prebuild` (`scripts/generate-series-covers.ts` y `scripts/generate-og-images.ts`), valida todos los frontmatter contra los schemas Zod de `src/content/config.ts` y genera el sitio estático en `dist/`.
   - `.github/workflows/content-ci.yml`, disparado en cada `pull_request` hacia `main`, que corre `pnpm test`, tests unitarios de scripts (`scripts/tests/test_*_blog.py`), comprobación de sintaxis del smoke test, `pnpm build` y **Visual QA con Playwright** en ES/EN, móvil/escritorio y tema claro/oscuro.

Esta trayectoria ya venía de trabajos previos documentados en el devlog, como [la automatización con GitHub y skills en mydevbot](/es/devlog/2026-03-06-mydevbot-github-cron-skills/), [el pipeline de espejo del portafolio](/es/devlog/2026-w39-portfolio-mirror-pipeline/) o [la investigación sobre supervisión de agentes con Coucou](/es/devlog/2026-w44-coucou-agent-supervision/). La pregunta al incorporar Stitch Loop era concreta: ¿cómo sumarlo encima de esta arquitectura sin romper nada ni ceder el control de `main`?

---

## Qué conectamos en Stitch Loop el 2026-12-14

La configuración inicial del workspace de Stitch Loop se mantuvo deliberadamente acotada a dos fuentes de contexto reales:

- **Repositorio GitHub:** `ArceApps/web-portfolio`, apuntando a la rama base `main`.
- **Contexto público del sitio:** `https://arceapps.com`, para que el workspace conozca el destino real del portafolio además del código fuente.

![Esquema editorial de la integración de Stitch Loop con las skills y el CI de ArceApps/web-portfolio](/images/devlog/stitch-loop-arceapps-pipeline-es.svg)

*Esquema editorial de la integración configurada el 2026-12-14 en `ArceApps/web-portfolio`. Diagrama explicativo del flujo real; no es una captura de pantalla del producto.*

---

## Los tres loops iniciales y por qué están en modo `CREATE_SUGGESTIONS`

En lugar de activar automatización agresiva desde el minuto uno, configuramos **tres loops iniciales**, todos en modo **`CREATE_SUGGESTIONS`**. En este modo, cada loop investiga el repositorio, genera hallazgos priorizados y propone soluciones evaluadas, pero **espera aprobación humana explícita antes de modificar código o abrir un Pull Request**.

Los tres frentes configurados reflejan directamente las prioridades técnicas del portafolio:

1. **Ensure Web Accessibility:** auditoría continua de accesibilidad web siguiendo criterios WCAG 2.2 sobre el frontend y los componentes de UI (contraste en modo claro/oscuro, navegación por teclado, semántica y atributos ARIA).
2. **Optimize System Performance:** vigilancia sobre latencia, operaciones de I/O, tamaño de payloads y recómputos evitables en la generación estática y la carga del sitio.
3. **Harden Application Security:** revisión continua de dependencias, ausencia de secretos expuestos, validación de entradas, configuración del proyecto y permisos en los flujos de CI/CD.

Elegir `CREATE_SUGGESTIONS` no es desconfianza gratuita: es una decisión práctica de mantenimiento. Permite inspeccionar primero si los hallazgos que produce el sistema tienen evidencia real en el código de Astro y si sus soluciones respetan el estilo del repositorio, antes de plantear siquiera abrir PRs automáticos desde esos loops.

---

## El contrato que protege al repositorio: schemas, paridad y CI

Un detalle importante al integrar cualquier coding agent en un proyecto existente es verificar qué reglas están reforzadas por código y cuáles dependen solo de texto en Markdown.

En `ArceApps/web-portfolio`, `src/content/config.ts` actúa como barrera estricta durante `pnpm build`. Por ejemplo, conviene fijarse en una diferencia real entre las dos colecciones editoriales:

```ts
// Fragmento real de src/content/config.ts
const blogCollection = defineCollection({
  schema: z.object({
    title: z.string().max(100),
    description: z.string().min(80).max(300),
    pubDate: z.coerce.date(),
    lastmod: z.coerce.date(),
    author: z.string().default('ArceApps'),
    keywords: z.array(z.string()).min(3).max(8),
    // ...
  }),
});

const devlogCollection = defineCollection({
  schema: z.object({
    title: z.string().max(100),
    description: z.string().min(80).max(300),
    pubDate: z.coerce.date(),
    lastmod: z.coerce.date(),
    author: z.string().default('ArceApps'),
    keywords: z.array(z.string()).min(3).max(5),
    // ...
  }),
});
```

Fíjate en `keywords`: mientras `blogCollection` admite entre 3 y 8 elementos, `devlogCollection` limita el máximo a **5**. A la vez, `scripts/i18n-parity-check.ts` lee el campo `reference_id` directamente de cada archivo Markdown en `blog` y `devlog` para garantizar que ningún par bilingüe diverja en nombre de archivo.

Que estas reglas vivan en Zod y Vitest —y no solo en un documento— hace que Stitch Loop tenga feedback objetivo inmediato cuando ejecuta una Coding Task: si una fecha está en el futuro respecto a `Europe/Madrid` (`src/utils/publishing.ts`), la ruta ni siquiera aparece en `dist/`; si un devlog mete 6 keywords, Zod detiene el build; si los nombres ES/EN no coinciden para el mismo `reference_id`, `pnpm test` falla.

---

## Primer caso real de integración: estas dos publicaciones

La primera tarea real lanzada tras conectar el workspace no fue modificar código de producción a ciegas, sino un encargo directo desde el chat de Stitch Loop con alcance claro y verificable:

1. **Producir dos nuevas publicaciones bilingües (ES y EN):**
   - La guía técnica sobre Stitch Loop (`src/content/blog/es/stitch-loop-guide.md` y `en/stitch-loop-guide.md`).
   - Este propio devlog documentando la integración real (`src/content/devlog/es/2026-w51-stitch-loop-workflow.md` y `en/2026-w51-stitch-loop-workflow.md`).
2. **Cumplir estrictamente las skills vigentes sin modificarlas todavía:**
   - Respetar `AGENTS.md`, `agents/skills/write-blog/SKILL.md`, `agents/skills/write-devlog/SKILL.md` y `agents/skills/write-blog-seo/SKILL.md`.
   - Mantener intactos `agents/skills/` y `.opencode/commands/` porque el siguiente paso planificado es revisar primero las propuestas de mejora de las skills antes de tocar ninguna regla editorial.
3. **Generar activos y verificación completa:**
   - Portadas WebP `1200×630` en `public/images/` y diagramas SVG localizados en ES y EN.
   - Entrada correspondiente en `agents/bitácora/2026-12-14-stitch-loop-blog-devlog.md`.
   - Validación con `pnpm test`, `pnpm build`, comprobación de las 4 rutas generadas en `dist/` y auditoría SEO hasta `PASS`.

Este primer caso sirve como prueba de fuego muy limpia: verifica que Stitch Loop entiende las convenciones existentes del repositorio, respeta restricciones explícitas («no tocar skills todavía»), ejecuta la batería de validación local y entrega un Pull Request revisable por `content-ci.yml`.

---

## Decisiones deliberadas y límites que mantenemos claros

Para mantener el rigor editorial, conviene dejar por escrito tanto lo que sí forma parte de esta integración como lo que **todavía no** se ha hecho:

- **Sin cambios en `agents/skills/` ni `.opencode/commands/`:** las propuestas de mejora de las skills se auditan primero y se revisan aparte, no se mezclan en el mismo PR de contenido.
- **Sin autonomía de escritura automática en los tres loops:** Accesibilidad, Rendimiento y Seguridad arrancan en `CREATE_SUGGESTIONS`. Cualquier cambio de código que surja de esos loops requerirá revisión y aprobación previa.
- **Sin inventar métricas previas:** al ser el primer día de integración (`2026-12-14`), todavía no hay histórico semanal de hallazgos resueltos ni comparativas de ahorro de tiempo; esas mediciones solo tendrán sentido cuando los loops acumulen ciclos reales.

---

## Siguientes pasos

Con el repositorio conectado, los tres loops activos en modo sugerencia y este primer PR editorial validado por `pnpm test`, `pnpm build` y `content-ci.yml`, los siguientes pasos naturales son tres:

1. **Revisar los primeros hallazgos reales** que produzcan los loops de Accesibilidad (WCAG 2.2), Rendimiento y Seguridad sobre `ArceApps/web-portfolio`, evaluando la calidad de sus evidencias y soluciones antes de aprobar ningún cambio de código.
2. **Auditar y acordar mejoras en `agents/skills/`** (por ejemplo, alinear referencias cruzadas y validaciones automáticas entre `write-blog`, `write-devlog` y `write-blog-seo`) en un PR independiente tras revisar las propuestas.
3. **Decidir, con datos reales en mano**, si algún loop merece subir de `CREATE_SUGGESTIONS` a creación de PRs esperando revisión o si conviene mantener la separación estricta entre descubrimiento y código.

---

## Referencias

- **Stitch Loop:** [stitch.google.com/loop](https://stitch.google.com/loop) — workspace conectado a `ArceApps/web-portfolio`.
- **Repositorio y pipeline verificados:** `ArceApps/web-portfolio` (`AGENTS.md`, `src/content/config.ts`, `scripts/i18n-parity-check.ts`, `src/i18n-parity-check.test.ts`, `.github/workflows/content-ci.yml`).
- **Artículo compañero en el blog:** [Stitch Loop: guía de agentes continuos para proyectos indie](/es/blog/stitch-loop-guide/).
- **Devlogs relacionados en ArceApps:**
  - [Coucou: supervisar agentes sin abandonar el editor](/es/devlog/2026-w44-coucou-agent-supervision/)
  - [Enseñando a mydevbot a programar: GitHub, cron y skills](/es/devlog/2026-03-06-mydevbot-github-cron-skills/)
  - [Pipeline de espejo público del portafolio](/es/devlog/2026-w39-portfolio-mirror-pipeline/)
- **W3C WCAG 2.2:** [w3.org/TR/WCAG22/](https://www.w3.org/TR/WCAG22/) — estándar de referencia del loop de accesibilidad.
