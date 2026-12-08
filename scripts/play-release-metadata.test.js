import { describe, expect, it } from 'vitest';
import { canRefreshReleaseMetadata } from './play-release-metadata.js';

describe('Google Play release metadata', () => {
  it.each([
    ['1.9.2', '1.9.1', false],
    ['1.9.2', '1.9.2', true],
    ['1.9.2', '1.10.0', true],
    ['1.9.2', '1.9.2.0', true],
    ['1.9.2', 'Varies with device', false],
    ['1.9.2', undefined, false],
    [undefined, '1.9.2', true],
    ['Varies with device', '1.9.2', true],
  ])('refreshes current %s from %s: %s', (current, incoming, expected) => {
    expect(canRefreshReleaseMetadata(current, incoming)).toBe(expected);
  });
});
