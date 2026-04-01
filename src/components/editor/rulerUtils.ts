/**
 * Shared math utilities for ruler components.
 * Scale: 1 cm = 2 px at zoom 1.
 */

const PX_PER_CM_BASE = 2;

/** Pixels per centimeter at a given zoom level */
export function pxPerCm(zoom: number): number {
  return PX_PER_CM_BASE * zoom;
}

/** First visible centimeter value given pan offset and zoom */
export function firstVisibleCm(pan: number, zoom: number): number {
  return Math.floor(-pan / pxPerCm(zoom)) || 0;
}

/**
 * Choose an adaptive tick interval (in cm) so ticks are never too dense.
 * Target: major ticks roughly every 60–120 screen pixels apart.
 */
export function tickInterval(zoom: number): { minor: number; major: number } {
  const screenPxPerCm = pxPerCm(zoom);

  // Candidate cm intervals (each 5× or 10× the previous)
  const candidates = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];

  // Pick smallest interval where major ticks are ≥ 60 px apart
  for (const c of candidates) {
    if (c * screenPxPerCm >= 60) {
      return { minor: c, major: c * 5 };
    }
  }
  return { minor: 5000, major: 25000 };
}
