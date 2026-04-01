import { describe, it, expect } from 'vitest';
import { pxPerCm, firstVisibleCm, tickInterval } from '../rulerUtils';

describe('rulerUtils', () => {
  describe('pxPerCm', () => {
    it('returns 2 at zoom=1 (base scale)', () => {
      expect(pxPerCm(1)).toBe(2);
    });

    it('scales linearly with zoom', () => {
      expect(pxPerCm(2)).toBe(4);
      expect(pxPerCm(0.5)).toBe(1);
    });
  });

  describe('firstVisibleCm', () => {
    it('returns 0 when pan=0 and zoom=1', () => {
      expect(firstVisibleCm(0, 1)).toBe(0);
    });

    it('returns 25 when zoom=2 and panX=-100', () => {
      // pxPerCm(2) = 4, -(-100) / 4 = 25, floor(25) = 25
      expect(firstVisibleCm(-100, 2)).toBe(25);
    });

    it('handles negative pan (scrolled right) with fractional result', () => {
      // pxPerCm(1) = 2, -(-50) / 2 = 25, floor(25) = 25
      expect(firstVisibleCm(-50, 1)).toBe(25);
    });

    it('handles positive pan (scrolled left past origin)', () => {
      // pxPerCm(1) = 2, -(100) / 2 = -50, floor(-50) = -50
      expect(firstVisibleCm(100, 1)).toBe(-50);
    });
  });

  describe('tickInterval', () => {
    it('selects smaller intervals at high zoom', () => {
      // At zoom=5, pxPerCm = 10. Need interval * 10 >= 60 → interval >= 6 → picks 10
      const { minor } = tickInterval(5);
      expect(minor).toBeLessThanOrEqual(10);
    });

    it('selects larger intervals at low zoom', () => {
      // At zoom=0.1, pxPerCm = 0.2. Need interval * 0.2 >= 60 → interval >= 300 → picks 500
      const { minor } = tickInterval(0.1);
      expect(minor).toBeGreaterThanOrEqual(100);
    });

    it('major is always 5× minor', () => {
      for (const z of [0.1, 0.5, 1, 2, 5]) {
        const { minor, major } = tickInterval(z);
        expect(major).toBe(minor * 5);
      }
    });

    it('ensures major ticks are ≥ 60px apart at chosen interval', () => {
      for (const z of [0.1, 0.5, 1, 2, 5]) {
        const { minor } = tickInterval(z);
        expect(minor * pxPerCm(z)).toBeGreaterThanOrEqual(60);
      }
    });
  });
});
