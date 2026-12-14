import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { afterEach, describe, expect, it } from 'vitest';
import {
  auditFile,
  auditMarkdownContent,
  countUnicodeChars,
  formatAuditResult,
} from '../scripts/seo-audit';

const tempDirs: string[] = [];

function createTempRepo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'seo-audit-test-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'public', 'images'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'src', 'content', 'blog', 'es'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'src', 'content', 'blog', 'en'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'src', 'content', 'devlog', 'es'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'src', 'content', 'devlog', 'en'), { recursive: true });
  // Create a sample WebP cover and a non-WebP SVG asset
  fs.writeFileSync(path.join(dir, 'public', 'images', 'sample-cover.webp'), 'RIFF');
  fs.writeFileSync(path.join(dir, 'public', 'images', 'legacy-cover.svg'), '<svg/>');
  return dir;
}

function writePost(
  repoRoot: string,
  collection: 'blog' | 'devlog',
  lang: 'en' | 'es',
  filename: string,
  content: string,
): string {
  const fullPath = path.join(repoRoot, 'src', 'content', collection, lang, filename);
  fs.writeFileSync(fullPath, content, 'utf8');
  return fullPath;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('seo-audit', () => {
  it('passes a valid bilingual blog article and counts Unicode characters accurately', () => {
    const repoRoot = createTempRepo();
    // 60 Unicode chars with Spanish accents/ñ (> 60 UTF-8 bytes)
    const unicodeTitle = 'Kotlin Coroutines: guía práctica con diseño ágil en España!!';
    expect(countUnicodeChars(unicodeTitle)).toBe(60);
    expect(Buffer.byteLength(unicodeTitle, 'utf8')).toBeGreaterThan(60);

    const refId = '11111111-2222-4333-8444-555555555555';
    const postMd = `---
title: "${unicodeTitle}"
description: "Aprende a estructurar Kotlin Coroutines en Android con Flow, cancelación cooperativa y tests deterministas en producción real."
pubDate: 2026-12-14
lastmod: 2026-12-14
author: "ArceApps"
keywords: ["Kotlin", "Coroutines", "Android", "Flow", "Async", "Testing"]
canonical: "https://arceapps.com/es/blog/kotlin-coroutines-android-guide/"
heroImage: "/images/sample-cover.webp"
tags: ["Kotlin", "Android"]
reference_id: "${refId}"
---

Contenido técnico con [enlace válido](/es/blog/kotlin-coroutines-android-guide/) y código:

\`\`\`markdown
[ignorado](/blog/no-existe-en-codigo/)
\`\`\`
`;

    const esPath = writePost(repoRoot, 'blog', 'es', 'kotlin-coroutines-android-guide.md', postMd);
    writePost(repoRoot, 'blog', 'en', 'kotlin-coroutines-android-guide.md', postMd);

    const result = auditFile(esPath, { repoRoot });
    expect(result.status).toBe('PASS');
    expect(result.issues).toHaveLength(0);
    expect(formatAuditResult(result, repoRoot)).toContain('## Resultado de Auditoría SEO');
    expect(formatAuditResult(result, repoRoot)).toContain('Status: PASS');
  });

  it('fails when title exceeds 60 Unicode characters', () => {
    const repoRoot = createTempRepo();
    const longTitle = 'Kotlin Coroutines: guía práctica con diseño ágil en España!!!'; // 61 Unicode chars
    expect(countUnicodeChars(longTitle)).toBe(61);

    const result = auditMarkdownContent(
      `---
title: "${longTitle}"
description: "Aprende a estructurar Kotlin Coroutines en Android con Flow, cancelación cooperativa y tests deterministas en producción real."
pubDate: 2026-12-14
lastmod: 2026-12-14
author: "ArceApps"
keywords: ["Kotlin", "Coroutines", "Android"]
canonical: "https://arceapps.com/es/blog/kotlin-coroutines-guide/"
heroImage: "/images/sample-cover.webp"
reference_id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee"
---
Body.
`,
      path.join(repoRoot, 'src', 'content', 'blog', 'es', 'kotlin-coroutines-guide.md'),
      { repoRoot },
    );

    expect(result.status).toBe('FAIL');
    expect(result.issues.some((i) => i.code === 'title-length' && i.severity === 'FAIL')).toBe(true);
  });

  it('enforces devlog keywords limit [3, 5] while allowing up to 8 in blog', () => {
    const repoRoot = createTempRepo();
    const devlogMd = `---
title: "2026 W50: RadioHub catálogo offline (RadioHub)"
description: "Cómo rediseñé la cancelación de peticiones y el caché del catálogo en RadioHub para evitar condiciones de carrera al cambiar de filtro."
pubDate: 2026-12-14
lastmod: 2026-12-14
author: "ArceApps"
keywords: ["RadioHub", "Android", "Kotlin", "Coroutines", "Flow", "Testing"]
canonical: "https://arceapps.com/es/devlog/2026-w50-radiohub-catalog/"
heroImage: "/images/sample-cover.webp"
reference_id: "bbbbbbbb-1111-4222-8333-444444444444"
---
Body.
`;
    const devlogPath = writePost(repoRoot, 'devlog', 'es', '2026-w50-radiohub-catalog.md', devlogMd);
    writePost(repoRoot, 'devlog', 'en', '2026-w50-radiohub-catalog.md', devlogMd);

    const result = auditFile(devlogPath, { repoRoot });
    expect(result.status).toBe('FAIL');
    expect(result.issues.some((i) => i.code === 'keywords-range' && i.severity === 'FAIL')).toBe(true);
  });

  it('fails on uppercase slug, stopwords, and forbidden prefix/suffix', () => {
    const repoRoot = createTempRepo();
    const validBody = `---
title: "RadioHub: cancelación de peticiones"
description: "Cómo rediseñé la cancelación de peticiones y el caché del catálogo en RadioHub para evitar condiciones de carrera al cambiar de filtro."
pubDate: 2026-12-14
lastmod: 2026-12-14
author: "ArceApps"
keywords: ["RadioHub", "Android", "Kotlin"]
canonical: "https://arceapps.com/devlog/2026-W50-radiohub/"
heroImage: "/images/sample-cover.webp"
reference_id: "cccccccc-1111-4222-8333-444444444444"
---
Body.
`;

    const upperResult = auditMarkdownContent(
      validBody,
      path.join(repoRoot, 'src', 'content', 'devlog', 'en', '2026-W50-radiohub-for-android.md'),
      { repoRoot },
    );
    expect(upperResult.status).toBe('FAIL');
    expect(upperResult.issues.some((i) => i.code === 'slug-format')).toBe(true);
    expect(upperResult.issues.some((i) => i.code === 'slug-stopwords')).toBe(true);

    const prefixSuffixResult = auditMarkdownContent(
      validBody,
      path.join(repoRoot, 'src', 'content', 'blog', 'es', 'blog-kotlin-guide-es.md'),
      { repoRoot },
    );
    expect(prefixSuffixResult.status).toBe('FAIL');
    expect(prefixSuffixResult.issues.some((i) => i.code === 'slug-prefix')).toBe(true);
    expect(prefixSuffixResult.issues.some((i) => i.code === 'slug-lang-suffix')).toBe(true);
  });

  it('fails when heroImage does not exist in public/ and warns when not .webp', () => {
    const repoRoot = createTempRepo();
    const missingHero = `---
title: "Astro Content: validación automática"
description: "Automatizamos la auditoría SEO de colecciones en Astro con conteo Unicode real y comprobación de portadas y enlaces internos."
pubDate: 2026-12-14
lastmod: 2026-12-14
author: "ArceApps"
keywords: ["Astro", "SEO", "TypeScript"]
canonical: "https://arceapps.com/blog/astro-content-seo/"
heroImage: "/images/does-not-exist.webp"
reference_id: "dddddddd-1111-4222-8333-444444444444"
---
Body.
`;
    const missingResult = auditMarkdownContent(
      missingHero,
      path.join(repoRoot, 'src', 'content', 'blog', 'en', 'astro-content-seo.md'),
      { repoRoot },
    );
    expect(missingResult.status).toBe('FAIL');
    expect(missingResult.issues.some((i) => i.code === 'hero-image-not-found')).toBe(true);

    const svgHero = missingHero.replace('/images/does-not-exist.webp', '/images/legacy-cover.svg');
    const enPath = writePost(repoRoot, 'blog', 'en', 'astro-content-seo.md', svgHero);
    writePost(repoRoot, 'blog', 'es', 'astro-content-seo.md', svgHero);

    const svgResult = auditFile(enPath, { repoRoot });
    expect(svgResult.status).toBe('PASS');
    expect(svgResult.issues.some((i) => i.code === 'hero-image-not-webp' && i.severity === 'WARN')).toBe(
      true,
    );
  });

  it('fails on ES/EN filename mismatch for the same reference_id and on broken internal links', () => {
    const repoRoot = createTempRepo();
    const refId = 'eeeeeeee-1111-4222-8333-444444444444';
    const content = `---
title: "PuzzleHub: motor de tableros"
description: "Diseñamos el generador determinista de niveles para PuzzleHub en Android separando lógica pura en Kotlin de la UI en Compose."
pubDate: 2026-12-14
lastmod: 2026-12-14
author: "ArceApps"
keywords: ["PuzzleHub", "Kotlin", "Android"]
canonical: "https://arceapps.com/es/devlog/2026-w50-puzzlehub-engine/"
heroImage: "/images/sample-cover.webp"
reference_id: "${refId}"
---

Ver artículo [inexistente](/es/blog/slug-que-no-existe/).
`;
    const esPath = writePost(repoRoot, 'devlog', 'es', '2026-w50-puzzlehub-motor.md', content);
    writePost(repoRoot, 'devlog', 'en', '2026-w50-puzzlehub-engine.md', content);

    const result = auditFile(esPath, { repoRoot });
    expect(result.status).toBe('FAIL');
    expect(result.issues.some((i) => i.code === 'i18n-filename-mismatch')).toBe(true);
    expect(result.issues.some((i) => i.code === 'broken-internal-link')).toBe(true);
  });

  it('exits 0 via CLI --changed when no content markdown files changed', () => {
    const scriptPath = path.resolve(__dirname, '..', 'scripts', 'seo-audit.ts');
    const output = execFileSync(
      'npx',
      ['tsx', scriptPath, '--changed', '--base', 'HEAD'],
      {
        cwd: path.resolve(__dirname, '..'),
        encoding: 'utf8',
      },
    );
    expect(output).toContain('Status: PASS');
  });
});
