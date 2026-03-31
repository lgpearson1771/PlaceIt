import { describe, it, expect } from 'vitest';
import {
  degreesToRadians,
  radiansToDegrees,
  generateInstanceId,
  clamp,
  cmToPixels,
  pixelsToCm,
  snapToGrid,
} from '../geometry';

describe('degreesToRadians', () => {
  it('converts 0° to 0', () => {
    expect(degreesToRadians(0)).toBe(0);
  });

  it('converts 90° to π/2', () => {
    expect(degreesToRadians(90)).toBeCloseTo(Math.PI / 2);
  });

  it('converts 180° to π', () => {
    expect(degreesToRadians(180)).toBeCloseTo(Math.PI);
  });

  it('converts 360° to 2π', () => {
    expect(degreesToRadians(360)).toBeCloseTo(2 * Math.PI);
  });

  it('converts 45° correctly', () => {
    expect(degreesToRadians(45)).toBeCloseTo(Math.PI / 4);
  });

  it('handles negative values', () => {
    expect(degreesToRadians(-90)).toBeCloseTo(-Math.PI / 2);
  });
});

describe('radiansToDegrees', () => {
  it('converts 0 to 0°', () => {
    expect(radiansToDegrees(0)).toBe(0);
  });

  it('converts π/2 to 90°', () => {
    expect(radiansToDegrees(Math.PI / 2)).toBeCloseTo(90);
  });

  it('converts π to 180°', () => {
    expect(radiansToDegrees(Math.PI)).toBeCloseTo(180);
  });

  it('converts 2π to 360°', () => {
    expect(radiansToDegrees(2 * Math.PI)).toBeCloseTo(360);
  });

  it('handles negative values', () => {
    expect(radiansToDegrees(-Math.PI)).toBeCloseTo(-180);
  });
});

describe('generateInstanceId', () => {
  it('returns a string starting with "item-"', () => {
    const id = generateInstanceId();
    expect(id).toMatch(/^item-/);
  });

  it('generates unique IDs across multiple calls', () => {
    const ids = new Set(Array.from({ length: 50 }, () => generateInstanceId()));
    expect(ids.size).toBe(50);
  });

  it('contains a timestamp part', () => {
    const before = Date.now();
    const id = generateInstanceId();
    const after = Date.now();
    const timestampStr = id.split('-')[1];
    const timestamp = Number(timestampStr);
    expect(timestamp).toBeGreaterThanOrEqual(before);
    expect(timestamp).toBeLessThanOrEqual(after);
  });
});

describe('clamp', () => {
  it('returns value when within range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('returns min when value is below min', () => {
    expect(clamp(-5, 0, 10)).toBe(0);
  });

  it('returns max when value is above max', () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it('returns min when value equals min', () => {
    expect(clamp(0, 0, 10)).toBe(0);
  });

  it('returns max when value equals max', () => {
    expect(clamp(10, 0, 10)).toBe(10);
  });
});

describe('cmToPixels', () => {
  it('converts with default scale (100cm → 200px)', () => {
    expect(cmToPixels(100)).toBe(200);
  });

  it('converts with custom scale', () => {
    expect(cmToPixels(100, 3)).toBe(300);
  });

  it('returns 0 for 0cm', () => {
    expect(cmToPixels(0)).toBe(0);
  });

  it('handles negative values', () => {
    expect(cmToPixels(-50)).toBe(-100);
  });
});

describe('snapToGrid', () => {
  it('snaps 25 to 20 with gridSize 20', () => {
    expect(snapToGrid(25, 20)).toBe(20);
  });

  it('snaps 30 to 40 with gridSize 20', () => {
    expect(snapToGrid(30, 20)).toBe(40);
  });

  it('snaps 10 to 20 with gridSize 20', () => {
    expect(snapToGrid(10, 20)).toBe(20);
  });

  it('snaps 0 to 0', () => {
    expect(snapToGrid(0, 20)).toBe(0);
  });

  it('snaps negative values (-15 → -20)', () => {
    expect(snapToGrid(-15, 20)).toBe(-20);
  });

  it('snaps 100 to 100 with gridSize 50', () => {
    expect(snapToGrid(100, 50)).toBe(100);
  });

  it('snaps 124 to 100 with gridSize 50', () => {
    expect(snapToGrid(124, 50)).toBe(100);
  });

  it('snaps 126 to 150 with gridSize 50', () => {
    expect(snapToGrid(126, 50)).toBe(150);
  });
});

describe('pixelsToCm', () => {
  it('converts with default scale (200px → 100cm)', () => {
    expect(pixelsToCm(200)).toBe(100);
  });

  it('converts with custom scale', () => {
    expect(pixelsToCm(300, 3)).toBe(100);
  });

  it('is the inverse of cmToPixels', () => {
    const cm = 75;
    expect(pixelsToCm(cmToPixels(cm))).toBe(cm);
  });
});
