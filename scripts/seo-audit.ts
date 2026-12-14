import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import matter from 'gray-matter';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_REPO_ROOT = path.resolve(__dirname, '..');

export type CollectionType = 'blog' | 'devlog';
export type LangType = 'en' | 'es';
export type Severity = 'FAIL' | 'WARN';

export interface AuditIssue {
  severity: Severity;
  code: string;
  message: string;
}

export interface AuditResult {
  filePath: string;
  collection: CollectionType;
  lang?: LangType;
  slug: string;
  status: 'PASS' | 'FAIL';
  issues: AuditIssue[];
  suggestions: string[];
}

export interface AuditOptions {
  repoRoot?: string;
  collection?: CollectionType;
  lang?: LangType;
}

export const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const SLUG_STOPWORDS = new Set([
  'the',
  'a',
  'an',
  'and',
  'or',
  'for',
  'to',
  'of',
  'in',
  'con',
  'para',
  'el',
  'la',
]);

export const KEYWORDS_LIMITS: Record<CollectionType, { min: number; max: number }> = {
  blog: { min: 3, max: 8 },
  devlog: { min: 3, max: 5 },
};

/**
 * Counts real Unicode code points (instead of UTF-8 bytes like `wc -c`).
 */
export function countUnicodeChars(value: string): number {
  return [...value].length;
}

function parseDateValue(value: unknown): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = new Date(value.trim());
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function toUtcDateOnlyMs(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function inferCollectionAndLang(filePath: string): {
  collection?: CollectionType;
  lang?: LangType;
} {
  const normalized = filePath.replace(/\\/g, '/');
  const match = normalized.match(/(?:^|\/)src\/content\/(blog|devlog)\/(en|es)\/[^/]+$/);
  if (match) {
    return {
      collection: match[1] as CollectionType,
      lang: match[2] as LangType,
    };
  }
  const colMatch = normalized.match(/(?:^|\/)(blog|devlog)\/(en|es)\/[^/]+$/);
  if (colMatch) {
    return {
      collection: colMatch[1] as CollectionType,
      lang: colMatch[2] as LangType,
    };
  }
  return {};
}

function stripCodeFromMarkdown(body: string): string {
  // Remove fenced code blocks (``` or ~~~)
  const withoutFenced = body.replace(/(^|\n)(```|~~~)[^\n]*\n[\s\S]*?\n\2[ \t]*(?=\n|$)/g, '\n');
  // Remove inline code spans
  return withoutFenced.replace(/`[^`\n]+`/g, '');
}

export function extractInternalCollectionLinks(body: string): string[] {
  const cleaned = stripCodeFromMarkdown(body);
  const linkRegex = /(?<!!)\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  const links: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = linkRegex.exec(cleaned)) !== null) {
    const href = match[1];
    if (/^\/(?:es\/)?(?:blog|devlog)(?:\/|$)/.test(href)) {
      links.push(href);
    }
  }
  return links;
}

function checkInternalLinkExists(href: string, repoRoot: string): boolean {
  const cleanHref = href.split('#')[0].split('?')[0].replace(/\/+$/, '');
  const match = cleanHref.match(/^\/(es\/)?(blog|devlog)(?:\/(.*))?$/);
  if (!match) return true;

  const lang: LangType = match[1] ? 'es' : 'en';
  const collection = match[2] as CollectionType;
  const rest = match[3] ?? '';

  // Collection index pages (/blog, /es/blog, /devlog, /es/devlog)
  if (!rest) return true;

  // Blog pagination (/blog/2) and taxonomy routes (/blog/tag/..., /blog/topic/...)
  if (collection === 'blog') {
    if (/^\d+$/.test(rest)) return true;
    if (rest.startsWith('tag/') || rest === 'tag' || rest.startsWith('topic/') || rest === 'topic') {
      return true;
    }
  }

  const contentDir = path.join(repoRoot, 'src', 'content', collection, lang);
  const mdPath = path.join(contentDir, `${rest}.md`);
  const mdxPath = path.join(contentDir, `${rest}.mdx`);
  return fs.existsSync(mdPath) || fs.existsSync(mdxPath);
}

function readOppositeLangReferenceIds(
  repoRoot: string,
  collection: CollectionType,
  otherLang: LangType,
): Map<string, string | undefined> {
  const dir = path.join(repoRoot, 'src', 'content', collection, otherLang);
  const map = new Map<string, string | undefined>();
  if (!fs.existsSync(dir)) return map;

  for (const filename of fs.readdirSync(dir)) {
    if (!filename.endsWith('.md') && !filename.endsWith('.mdx')) continue;
    const raw = fs.readFileSync(path.join(dir, filename), 'utf8');
    try {
      const parsed = matter(raw);
      const refId =
        typeof parsed.data.reference_id === 'string' && parsed.data.reference_id.trim().length > 0
          ? parsed.data.reference_id.trim()
          : undefined;
      map.set(filename, refId);
    } catch {
      map.set(filename, undefined);
    }
  }
  return map;
}

export function auditMarkdownContent(
  rawContent: string,
  filePath: string,
  options: AuditOptions = {},
): AuditResult {
  const repoRoot = options.repoRoot ?? DEFAULT_REPO_ROOT;
  const inferred = inferCollectionAndLang(filePath);
  const collection: CollectionType = options.collection ?? inferred.collection ?? 'blog';
  const lang: LangType | undefined = options.lang ?? inferred.lang;
  const filename = path.basename(filePath);
  const slug = filename.replace(/\.(md|mdx)$/i, '');

  const issues: AuditIssue[] = [];
  const suggestions: string[] = [];

  let data: Record<string, unknown> = {};
  let body = '';

  try {
    const parsed = matter(rawContent);
    data = (parsed.data ?? {}) as Record<string, unknown>;
    body = parsed.content ?? '';
  } catch (err) {
    issues.push({
      severity: 'FAIL',
      code: 'frontmatter-parse',
      message: `No se pudo parsear el frontmatter YAML: ${(err as Error).message}`,
    });
    suggestions.push('Corregir la sintaxis YAML del bloque frontmatter.');
    return {
      filePath,
      collection,
      lang,
      slug,
      status: 'FAIL',
      issues,
      suggestions,
    };
  }

  // 1. Title presence & Unicode length <= 60
  const title = typeof data.title === 'string' ? data.title.trim() : '';
  if (!title) {
    issues.push({
      severity: 'FAIL',
      code: 'title-missing',
      message: 'title ausente o vacío en el frontmatter.',
    });
    suggestions.push('Añadir un title descriptivo de máximo 60 caracteres Unicode.');
  } else {
    const titleLen = countUnicodeChars(title);
    if (titleLen > 60) {
      issues.push({
        severity: 'FAIL',
        code: 'title-length',
        message: `title tiene ${titleLen} caracteres Unicode (máximo permitido: 60).`,
      });
      suggestions.push('Acortar title a ≤ 60 caracteres Unicode manteniendo la herramienta/sujeto al inicio.');
    }
  }

  // 2. Slug format, stopwords, forbidden prefixes/suffixes
  if (!SLUG_REGEX.test(slug)) {
    issues.push({
      severity: 'FAIL',
      code: 'slug-format',
      message: `El slug "${slug}" no cumple kebab-case estricto (^[a-z0-9]+(-[a-z0-9]+)*$).`,
    });
    suggestions.push(
      `Renombrar el archivo a minúsculas kebab-case (por ejemplo "${slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '')}.md").`,
    );
  }

  const slugTokens = slug.toLowerCase().split('-').filter(Boolean);
  const foundStopwords = slugTokens.filter((token) => SLUG_STOPWORDS.has(token));
  if (foundStopwords.length > 0) {
    const uniqueStopwords = [...new Set(foundStopwords)];
    issues.push({
      severity: 'FAIL',
      code: 'slug-stopwords',
      message: `El slug "${slug}" contiene stopwords prohibidas: ${uniqueStopwords.join(', ')}.`,
    });
    suggestions.push('Eliminar stopwords del slug manteniendo solo palabras clave en inglés.');
  }

  if (slug.toLowerCase().startsWith('blog-')) {
    issues.push({
      severity: 'FAIL',
      code: 'slug-prefix',
      message: `El slug "${slug}" usa el prefijo prohibido "blog-".`,
    });
    suggestions.push('Eliminar el prefijo "blog-" del nombre de archivo.');
  }

  if (/-en$/i.test(slug) || /-es$/i.test(slug)) {
    issues.push({
      severity: 'FAIL',
      code: 'slug-lang-suffix',
      message: `El slug "${slug}" incluye un sufijo de idioma prohibido ("-en" o "-es").`,
    });
    suggestions.push('Eliminar el sufijo de idioma del slug; el idioma lo determina la carpeta en/ o es/.');
  }

  // 3. Keywords (blog: 3-8, devlog: 3-5)
  const limits = KEYWORDS_LIMITS[collection];
  const keywords = data.keywords;
  if (!Array.isArray(keywords) || keywords.some((k) => typeof k !== 'string' || k.trim().length === 0)) {
    issues.push({
      severity: 'FAIL',
      code: 'keywords-invalid',
      message: `keywords ausente o inválido (se espera array de ${limits.min}-${limits.max} strings no vacíos para ${collection}).`,
    });
    suggestions.push(`Definir entre ${limits.min} y ${limits.max} keywords relevantes en el frontmatter.`);
  } else if (keywords.length < limits.min || keywords.length > limits.max) {
    issues.push({
      severity: 'FAIL',
      code: 'keywords-range',
      message: `keywords tiene ${keywords.length} elementos; para ${collection} debe estar en [${limits.min}, ${limits.max}].`,
    });
    suggestions.push(`Ajustar el array keywords a entre ${limits.min} y ${limits.max} términos para ${collection}.`);
  }

  // 4. Author
  if (typeof data.author !== 'string' || data.author.trim().length === 0) {
    issues.push({
      severity: 'WARN',
      code: 'author-missing',
      message: 'author ausente (se usará el valor por defecto "ArceApps").',
    });
    suggestions.push('Añadir author: "ArceApps" explícitamente en el frontmatter.');
  }

  // 5. Description (Zod: 80-300 FAIL, SEO: 120-160 WARN)
  const description = typeof data.description === 'string' ? data.description.trim() : '';
  if (!description) {
    issues.push({
      severity: 'FAIL',
      code: 'description-missing',
      message: 'description ausente o vacía en el frontmatter.',
    });
    suggestions.push('Añadir description de 120-160 caracteres Unicode resumiendo el valor del artículo.');
  } else {
    const descLen = countUnicodeChars(description);
    if (descLen < 80 || descLen > 300) {
      issues.push({
        severity: 'FAIL',
        code: 'description-zod-range',
        message: `description tiene ${descLen} caracteres Unicode (el schema Zod exige entre 80 y 300).`,
      });
      suggestions.push('Ajustar description al rango óptimo SEO de 120-160 caracteres Unicode.');
    } else if (descLen < 120 || descLen > 160) {
      issues.push({
        severity: 'WARN',
        code: 'description-seo-range',
        message: `description tiene ${descLen} caracteres Unicode (rango SEO recomendado: 120-160).`,
      });
      suggestions.push('Refinar description para situarla entre 120 y 160 caracteres Unicode.');
    }
  }

  // 6. Canonical
  if (data.canonical === undefined || data.canonical === null || data.canonical === '') {
    issues.push({
      severity: 'WARN',
      code: 'canonical-missing',
      message: 'canonical ausente (auto-derivable en Layout.astro).',
    });
  } else if (typeof data.canonical !== 'string') {
    issues.push({
      severity: 'FAIL',
      code: 'canonical-invalid',
      message: 'canonical debe ser una URL absoluta en formato string.',
    });
    suggestions.push('Corregir canonical a una URL absoluta válida (https://arceapps.com/...).');
  } else {
    try {
      const parsedUrl = new URL(data.canonical);
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        throw new Error('protocol');
      }
    } catch {
      issues.push({
        severity: 'FAIL',
        code: 'canonical-invalid',
        message: `canonical no es una URL absoluta válida: "${data.canonical}".`,
      });
      suggestions.push('Corregir canonical a una URL absoluta válida con https://.');
    }
  }

  // 7. pubDate & lastmod
  const pubDate = parseDateValue(data.pubDate);
  const lastmod = parseDateValue(data.lastmod);
  if (!pubDate) {
    issues.push({
      severity: 'FAIL',
      code: 'pubdate-invalid',
      message: 'pubDate ausente o con formato de fecha inválido (usar YYYY-MM-DD).',
    });
    suggestions.push('Definir pubDate en formato ISO YYYY-MM-DD.');
  }
  if (!lastmod) {
    issues.push({
      severity: 'FAIL',
      code: 'lastmod-invalid',
      message: 'lastmod ausente o con formato de fecha inválido (usar YYYY-MM-DD).',
    });
    suggestions.push('Definir lastmod en formato ISO YYYY-MM-DD (igual o posterior a pubDate).');
  }
  if (pubDate && lastmod && toUtcDateOnlyMs(lastmod) < toUtcDateOnlyMs(pubDate)) {
    issues.push({
      severity: 'WARN',
      code: 'lastmod-before-pubdate',
      message: 'lastmod es anterior a pubDate.',
    });
    suggestions.push('Actualizar lastmod para que sea igual o posterior a pubDate.');
  }

  // 8. reference_id & ES/EN filename parity
  const referenceId =
    typeof data.reference_id === 'string' && data.reference_id.trim().length > 0
      ? data.reference_id.trim()
      : undefined;

  if (!referenceId) {
    issues.push({
      severity: 'FAIL',
      code: 'reference-id-missing',
      message: 'reference_id ausente; es obligatorio para mantener la paridad bilingüe ES/EN.',
    });
    suggestions.push('Añadir un reference_id (UUID v4) compartido entre las versiones ES y EN.');
  } else if (lang) {
    const otherLang: LangType = lang === 'en' ? 'es' : 'en';
    const otherMap = readOppositeLangReferenceIds(repoRoot, collection, otherLang);
    let matchedFilename: string | undefined;
    for (const [otherFile, otherRef] of otherMap.entries()) {
      if (otherRef === referenceId) {
        matchedFilename = otherFile;
        break;
      }
    }

    if (matchedFilename && matchedFilename !== filename) {
      issues.push({
        severity: 'FAIL',
        code: 'i18n-filename-mismatch',
        message: `Paridad ES/EN rota: mismo reference_id "${referenceId}" con distinto nombre de archivo (${lang}=${filename}, ${otherLang}=${matchedFilename}).`,
      });
      suggestions.push(
        `Canonizar ambos archivos al mismo slug en inglés (regla: kebab-case inglés idéntico en en/ y es/).`,
      );
    } else if (!matchedFilename) {
      const sameNameOtherRef = otherMap.get(filename);
      if (sameNameOtherRef && sameNameOtherRef !== referenceId) {
        issues.push({
          severity: 'FAIL',
          code: 'i18n-reference-id-mismatch',
          message: `El archivo homónimo en ${otherLang}/${filename} tiene un reference_id distinto ("${sameNameOtherRef}" vs "${referenceId}").`,
        });
        suggestions.push('Sincronizar el mismo reference_id en las versiones ES y EN del artículo.');
      } else {
        issues.push({
          severity: 'WARN',
          code: 'i18n-orphan',
          message: `No se encontró par en ${otherLang}/ con reference_id "${referenceId}" (artículo en un solo idioma).`,
        });
      }
    }
  }

  // 9. heroImage physical existence in public/ & WebP check
  const heroImage = typeof data.heroImage === 'string' ? data.heroImage.trim() : '';
  if (!heroImage) {
    issues.push({
      severity: 'WARN',
      code: 'hero-image-missing',
      message: 'heroImage ausente en el frontmatter.',
    });
    suggestions.push('Añadir una portada WebP 1200×630 en public/images/ y referenciarla en heroImage.');
  } else {
    const isExternal = /^https?:\/\//i.test(heroImage);
    if (!isExternal) {
      const relativeAsset = heroImage.replace(/^\/+/, '');
      const fullAssetPath = path.join(repoRoot, 'public', relativeAsset);
      if (!fs.existsSync(fullAssetPath)) {
        issues.push({
          severity: 'FAIL',
          code: 'hero-image-not-found',
          message: `heroImage apunta a un archivo inexistente en public/: "${heroImage}".`,
        });
        suggestions.push(`Crear o corregir la ruta de la portada en public/${relativeAsset}.`);
      }
    }
    const cleanHeroPath = heroImage.split('#')[0].split('?')[0];
    if (!/\.webp$/i.test(cleanHeroPath)) {
      issues.push({
        severity: 'WARN',
        code: 'hero-image-not-webp',
        message: `heroImage no está en formato .webp ("${heroImage}"); se recomienda WebP 1200×630.`,
      });
      suggestions.push('Exportar la portada a formato WebP optimizado (1200×630) cuando sea posible.');
    }
  }

  // 10. Internal links to existing blog/devlog collections
  const internalLinks = extractInternalCollectionLinks(body);
  const brokenLinks = new Set<string>();
  for (const href of internalLinks) {
    if (!checkInternalLinkExists(href, repoRoot)) {
      brokenLinks.add(href);
    }
  }
  for (const broken of brokenLinks) {
    issues.push({
      severity: 'FAIL',
      code: 'broken-internal-link',
      message: `Enlace interno roto: "${broken}" no corresponde a ningún archivo en src/content/.`,
    });
  }
  if (brokenLinks.size > 0) {
    suggestions.push('Corregir las rutas de los enlaces internos para que apunten a slugs existentes.');
  }

  // 11. Basic consistency of tags / category
  if (data.tags !== undefined) {
    if (!Array.isArray(data.tags) || data.tags.some((t) => typeof t !== 'string' || t.trim().length === 0)) {
      issues.push({
        severity: 'WARN',
        code: 'tags-invalid',
        message: 'tags debe ser un array de strings no vacíos.',
      });
      suggestions.push('Limpiar el campo tags eliminando entradas vacías o no textuales.');
    } else {
      const seen = new Set<string>();
      const duplicates: string[] = [];
      for (const tag of data.tags as string[]) {
        const normalizedTag = tag.trim().toLowerCase();
        if (seen.has(normalizedTag)) {
          duplicates.push(tag);
        }
        seen.add(normalizedTag);
      }
      if (duplicates.length > 0) {
        issues.push({
          severity: 'WARN',
          code: 'tags-duplicate',
          message: `tags contiene duplicados (insensible a mayúsculas): ${duplicates.join(', ')}.`,
        });
        suggestions.push('Eliminar tags duplicados del frontmatter.');
      }
    }
  }

  if (data.category !== undefined) {
    if (typeof data.category !== 'string' || data.category.trim().length === 0) {
      issues.push({
        severity: 'WARN',
        code: 'category-invalid',
        message: 'category está definido pero vacío o no es un string válido.',
      });
      suggestions.push('Definir una categoría válida o eliminar el campo category si no aplica.');
    }
  }

  const hasFail = issues.some((issue) => issue.severity === 'FAIL');
  return {
    filePath,
    collection,
    lang,
    slug,
    status: hasFail ? 'FAIL' : 'PASS',
    issues,
    suggestions: [...new Set(suggestions)],
  };
}

export function auditFile(filePath: string, options: AuditOptions = {}): AuditResult {
  const repoRoot = options.repoRoot ?? DEFAULT_REPO_ROOT;
  const resolved = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(resolved)) {
    return {
      filePath,
      collection: options.collection ?? 'blog',
      lang: options.lang,
      slug: path.basename(filePath).replace(/\.(md|mdx)$/i, ''),
      status: 'FAIL',
      issues: [
        {
          severity: 'FAIL',
          code: 'file-not-found',
          message: `Archivo no encontrado: ${filePath}`,
        },
      ],
      suggestions: ['Verificar la ruta del archivo Markdown a auditar.'],
    };
  }
  const raw = fs.readFileSync(resolved, 'utf8');
  return auditMarkdownContent(raw, resolved, { ...options, repoRoot });
}

export function formatAuditResult(result: AuditResult, repoRoot = DEFAULT_REPO_ROOT): string {
  const displayPath = path.isAbsolute(result.filePath)
    ? path.relative(repoRoot, result.filePath).replace(/\\/g, '/')
    : result.filePath;

  const lines: string[] = [
    '## Resultado de Auditoría SEO',
    `Archivo: ${displayPath}`,
    `Colección: ${result.collection}`,
    `Status: ${result.status}`,
    'Issues:',
  ];

  if (result.issues.length === 0) {
    lines.push('- Ninguno');
  } else {
    for (const issue of result.issues) {
      lines.push(`- [${issue.severity}] ${issue.message}`);
    }
  }

  if (result.suggestions.length > 0) {
    lines.push('Suggestions:');
    for (const suggestion of result.suggestions) {
      lines.push(`- ${suggestion}`);
    }
  }

  return lines.join('\n');
}

export function getChangedContentFiles(baseRef: string, repoRoot = DEFAULT_REPO_ROOT): string[] {
  const runDiff = (rangeArgs: string[]): string =>
    execFileSync(
      'git',
      [
        'diff',
        '--name-only',
        '--diff-filter=AM',
        ...rangeArgs,
        '--',
        'src/content/blog/**/*.md',
        'src/content/devlog/**/*.md',
      ],
      { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );

  let output = '';
  try {
    // Prefer three-dot merge-base diff when history is available
    output = runDiff([`${baseRef}...HEAD`]);
  } catch {
    // Fallback to two-dot diff (works on shallow CI clones)
    output = runDiff([baseRef, 'HEAD']);
  }

  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && line.endsWith('.md'))
    .map((relPath) => path.join(repoRoot, relPath))
    .filter((absPath) => fs.existsSync(absPath));
}

function resolveDefaultBaseRef(repoRoot: string): string {
  for (const candidate of ['origin/main', 'main']) {
    try {
      execFileSync('git', ['rev-parse', '--verify', candidate], {
        cwd: repoRoot,
        stdio: 'ignore',
      });
      return candidate;
    } catch {
      // try next candidate
    }
  }
  return 'HEAD~1';
}

export function runCli(argv: string[], repoRoot = DEFAULT_REPO_ROOT): number {
  let changedMode = false;
  let baseRef: string | undefined;
  const targetFiles: string[] = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--changed') {
      changedMode = true;
    } else if (arg === '--base') {
      const next = argv[i + 1];
      if (!next) {
        console.error('Error: --base requiere una referencia git (ej. --base origin/main).');
        return 1;
      }
      baseRef = next;
      i++;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        [
          'Uso:',
          '  pnpm seo:check <archivo.md> [archivo2.md ...]',
          '  pnpm seo:check --changed [--base <git-ref>]',
        ].join('\n'),
      );
      return 0;
    } else if (!arg.startsWith('-')) {
      targetFiles.push(arg);
    } else {
      console.error(`Error: argumento desconocido "${arg}".`);
      return 1;
    }
  }

  let filesToAudit = targetFiles;
  if (changedMode) {
    const resolvedBase = baseRef ?? resolveDefaultBaseRef(repoRoot);
    try {
      filesToAudit = getChangedContentFiles(resolvedBase, repoRoot);
    } catch (err) {
      console.error(`Error al obtener archivos modificados contra "${resolvedBase}": ${(err as Error).message}`);
      return 1;
    }
    if (filesToAudit.length === 0) {
      console.log('## Resultado de Auditoría SEO');
      console.log('Status: PASS');
      console.log('Issues:');
      console.log('- Ninguno (no hay archivos Markdown modificados en src/content/blog/ o src/content/devlog/)');
      return 0;
    }
  }

  if (filesToAudit.length === 0) {
    console.error('Error: indica al menos un archivo Markdown o usa --changed.');
    return 1;
  }

  let failed = false;
  const outputs: string[] = [];
  for (const file of filesToAudit) {
    const result = auditFile(file, { repoRoot });
    if (result.status === 'FAIL') {
      failed = true;
    }
    outputs.push(formatAuditResult(result, repoRoot));
  }

  console.log(outputs.join('\n\n'));
  return failed ? 1 : 0;
}

const isDirectExecution =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  process.exit(runCli(process.argv.slice(2)));
}
