import { describe, it, expect } from 'vitest';
import i18n from '../index';
import en from '../locales/en.json';

describe('i18n', () => {
  it('initializes without error', () => {
    expect(i18n.isInitialized).toBe(true);
  });

  it('returns correct translation for toolbar.export', () => {
    expect(i18n.t('toolbar.export')).toBe('Export');
  });

  it('returns correct translation for imageUpload.heading', () => {
    expect(i18n.t('imageUpload.heading')).toBe('Design your space');
  });

  it('supports interpolation', () => {
    expect(i18n.t('imageUpload.errorFileTooLarge', { size: '30.0' })).toBe(
      'File is too large (30.0 MB). Maximum size is 25 MB.',
    );
  });

  it('has all expected top-level keys in en.json', () => {
    const expectedKeys = [
      'toolbar',
      'sidebar',
      'customUpload',
      'imageUpload',
      'exportModal',
      'editor',
      'shortcuts',
      'preview',
    ];
    const actualKeys = Object.keys(en);
    for (const key of expectedKeys) {
      expect(actualKeys).toContain(key);
    }
  });

  it('has no empty string values in translation file', () => {
    function checkNoEmpty(obj: Record<string, unknown>, path = '') {
      for (const [key, value] of Object.entries(obj)) {
        const fullPath = path ? `${path}.${key}` : key;
        if (typeof value === 'string') {
          expect(value.length, `Empty value at "${fullPath}"`).toBeGreaterThan(0);
        } else if (typeof value === 'object' && value !== null) {
          checkNoEmpty(value as Record<string, unknown>, fullPath);
        }
      }
    }
    checkNoEmpty(en);
  });
});
