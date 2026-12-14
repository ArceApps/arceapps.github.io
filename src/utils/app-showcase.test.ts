import { describe, expect, it } from 'vitest';
import {
  extractAppHighlights,
  formatRepoLabel,
  getCatalogTags,
  resolveAppIcon,
} from './app-showcase';

describe('app-showcase helpers', () => {
  it('resolves local fallback icon for radiohub and prefers realIconUrl when present', () => {
    expect(resolveAppIcon('en/radiohub')).toBe('/images/apps/radiohub/logo.png');
    expect(resolveAppIcon('radiohub', 'https://example.com/icon.png')).toBe('https://example.com/icon.png');
    expect(resolveAppIcon('en/unknown-app')).toBeUndefined();
  });

  it('extracts structured feature highlights from EN and ES markdown sections', () => {
    const enMarkdown = `
## Behind the App
Some narrative text.

## Main Features

*   **Unlimited Global Access**: Search and stream over 30,000 live radio stations.
*   **Sleep Timer**: Schedule automatic stop.

## Tech Stack
*   **Kotlin**: Should not be included after feature section ends.
`;

    expect(extractAppHighlights(enMarkdown)).toEqual([
      {
        title: 'Unlimited Global Access',
        description: 'Search and stream over 30,000 live radio stations.',
      },
      {
        title: 'Sleep Timer',
        description: 'Schedule automatic stop.',
      },
    ]);

    const esMarkdown = `
## Características Principales
- **Acceso Global**: Más de 30,000 emisoras.
- **Privacidad Absoluta**: Sin rastreadores.
`;
    expect(extractAppHighlights(esMarkdown)).toEqual([
      { title: 'Acceso Global', description: 'Más de 30,000 emisoras.' },
      { title: 'Privacidad Absoluta', description: 'Sin rastreadores.' },
    ]);
  });

  it('respects maxItems and handles empty markdown safely', () => {
    expect(extractAppHighlights(undefined)).toEqual([]);
    const md = `## Features\n* **One**: A\n* **Two**: B\n* **Three**: C\n`;
    expect(extractAppHighlights(md, 2)).toHaveLength(2);
  });

  it('formats repository labels cleanly', () => {
    expect(formatRepoLabel('https://github.com/ArceApps/PodcastRadio.git')).toBe('ArceApps/PodcastRadio');
    expect(formatRepoLabel('https://github.com/ArceApps/Sudoku')).toBe('ArceApps/Sudoku');
    expect(formatRepoLabel('not-a-url')).toBeUndefined();
  });

  it('collects unique catalog tags ordered by frequency then alphabetically', () => {
    const tags = getCatalogTags([
      { data: { tags: ['Puzzle', 'Logic'] } },
      { data: { tags: ['Puzzle', 'Strategy'] } },
      { data: { tags: ['Music', 'Radio'] } },
    ]);
    expect(tags[0]).toBe('Puzzle');
    expect(tags).toEqual(['Puzzle', 'Logic', 'Music', 'Radio', 'Strategy']);
  });
});
