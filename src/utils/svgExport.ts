/**
 * SVG export utilities for generating a self-contained SVG of the floor plan layout.
 */

import type { PlacedFurniture } from '../types/furniture';
import { getFurnitureById } from '../data/furnitureCatalog';
import { cmToPixels } from './geometry';

export interface SvgExportOptions {
  floorPlanWidth: number;
  floorPlanHeight: number;
  floorPlanImage?: string | null;
  furniture: PlacedFurniture[];
  title?: string;
  showDimensions?: boolean;
  showScale?: boolean;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateSvg(options: SvgExportOptions): string {
  const {
    floorPlanWidth,
    floorPlanHeight,
    floorPlanImage,
    furniture,
    title,
    showDimensions = false,
    showScale = false,
  } = options;

  const titleBarHeight = title ? 40 : 0;
  const scaleBarHeight = showScale ? 50 : 0;
  const totalHeight = floorPlanHeight + titleBarHeight + scaleBarHeight;

  const parts: string[] = [];

  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${floorPlanWidth}" height="${totalHeight}" viewBox="0 0 ${floorPlanWidth} ${totalHeight}">`,
  );

  // Background
  parts.push(
    `  <rect width="${floorPlanWidth}" height="${totalHeight}" fill="#ffffff"/>`,
  );

  // Title
  if (title) {
    parts.push(
      `  <text x="${floorPlanWidth / 2}" y="${titleBarHeight / 2 + 6}" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="bold" fill="#1F2937">${escapeXml(title)}</text>`,
    );
  }

  // Floor plan image
  if (floorPlanImage) {
    parts.push(
      `  <image href="${escapeXml(floorPlanImage)}" x="0" y="${titleBarHeight}" width="${floorPlanWidth}" height="${floorPlanHeight}"/>`,
    );
  }

  // Furniture items
  for (const item of furniture) {
    const def = getFurnitureById(item.definitionId);
    if (!def) continue;

    const w = cmToPixels(def.dimensions.width) * item.scale;
    const d = cmToPixels(def.dimensions.depth) * item.scale;
    const color = def.color ?? '#9CA3AF';

    // Position is the center of the item on the canvas; offset by titleBarHeight for SVG coords
    const cx = item.x;
    const cy = item.y + titleBarHeight;

    parts.push(
      `  <g transform="translate(${cx}, ${cy}) rotate(${item.rotation})">`,
    );
    parts.push(
      `    <rect x="${-w / 2}" y="${-d / 2}" width="${w}" height="${d}" fill="${color}" fill-opacity="0.7" stroke="#374151" stroke-width="1"/>`,
    );

    // Furniture name
    const fontSize = Math.min(14, w / def.name.length * 1.6, d / 3);
    parts.push(
      `    <text x="0" y="${showDimensions ? -2 : 4}" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="${fontSize.toFixed(1)}" fill="#111827">${escapeXml(def.name)}</text>`,
    );

    // Dimensions label
    if (showDimensions) {
      const dimLabel = `${def.dimensions.width}×${def.dimensions.depth} cm`;
      const dimFontSize = Math.min(10, fontSize * 0.75);
      parts.push(
        `    <text x="0" y="${dimFontSize + 2}" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="${dimFontSize.toFixed(1)}" fill="#6B7280">${escapeXml(dimLabel)}</text>`,
      );
    }

    parts.push(`  </g>`);
  }

  // Scale reference bar
  if (showScale) {
    const scaleY = titleBarHeight + floorPlanHeight + 15;
    const barLengthPx = cmToPixels(100); // 100 cm = 200px at default scale
    const barX = 20;

    parts.push(`  <g>`);
    parts.push(
      `    <line x1="${barX}" y1="${scaleY}" x2="${barX + barLengthPx}" y2="${scaleY}" stroke="#1F2937" stroke-width="2"/>`,
    );
    // End caps
    parts.push(
      `    <line x1="${barX}" y1="${scaleY - 5}" x2="${barX}" y2="${scaleY + 5}" stroke="#1F2937" stroke-width="2"/>`,
    );
    parts.push(
      `    <line x1="${barX + barLengthPx}" y1="${scaleY - 5}" x2="${barX + barLengthPx}" y2="${scaleY + 5}" stroke="#1F2937" stroke-width="2"/>`,
    );
    parts.push(
      `    <text x="${barX + barLengthPx / 2}" y="${scaleY + 18}" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#1F2937">100 cm</text>`,
    );
    parts.push(`  </g>`);
  }

  parts.push(`</svg>`);
  return parts.join('\n');
}

export function exportSvg(options: SvgExportOptions): void {
  const svgString = generateSvg(options);
  const blob = new Blob([svgString], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `placeit-layout-${Date.now()}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
