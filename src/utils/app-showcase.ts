export interface AppHighlight {
  title: string;
  description: string;
}

const LOCAL_APP_ICONS: Record<string, string> = {
  radiohub: '/images/apps/radiohub/logo.png',
};

const FEATURE_HEADING_PATTERN =
  /^##\s+(?:main features|key features|game features|features|características principales|características del juego|características)\s*$/i;

/**
 * Resolves the best available icon URL for an app, falling back to verified
 * local studio assets when a Google Play realIconUrl is not defined.
 */
export function resolveAppIcon(slug: string, realIconUrl?: string): string | undefined {
  if (realIconUrl) return realIconUrl;
  const normalized = slug.split('/').pop()?.toLowerCase() ?? '';
  return LOCAL_APP_ICONS[normalized];
}

/**
 * Extracts structured feature highlights (`* **Title**: Description`) from an
 * app's Markdown body without inventing or duplicating copy.
 */
export function extractAppHighlights(body: string | undefined, maxItems = 6): AppHighlight[] {
  if (!body) return [];

  const lines = body.split(/\r?\n/);
  const highlights: AppHighlight[] = [];
  let inFeatureSection = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (/^##\s+/.test(line)) {
      if (inFeatureSection && highlights.length > 0) break;
      inFeatureSection = FEATURE_HEADING_PATTERN.test(line);
      continue;
    }

    if (!inFeatureSection) continue;

    // Match top-level markdown bullets: * **Title**: Description or - **Title**: Description
    const match = rawLine.match(/^\s{0,2}[*-]\s+\*\*([^*]+?)\*\*\s*:?\s*(.+)$/);
    if (!match) continue;

    const title = match[1].trim().replace(/:$/, '');
    const description = match[2].trim();

    if (title && description) {
      highlights.push({ title, description });
      if (highlights.length >= maxItems) break;
    }
  }

  return highlights;
}

/**
 * Extracts a concise `owner/repo` label from a GitHub repository URL.
 */
export function formatRepoLabel(repoUrl: string | undefined): string | undefined {
  if (!repoUrl) return undefined;
  try {
    const parsed = new URL(repoUrl);
    const cleaned = parsed.pathname.replace(/^\/+/, '').replace(/\.git$/i, '');
    return cleaned || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Returns unique, sorted tags across an app catalog for clean filter pills.
 */
export function getCatalogTags(apps: Array<{ data: { tags?: string[] } }>): string[] {
  const counts = new Map<string, number>();

  for (const app of apps) {
    for (const rawTag of app.data.tags ?? []) {
      const tag = rawTag.trim();
      if (!tag) continue;
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag]) => tag);
}
