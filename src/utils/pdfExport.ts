/**
 * PDF export utility for generating a print-ready document with the floor plan layout.
 */

import { jsPDF } from 'jspdf';
import type { PlacedFurniture } from '../types/furniture';
import { getFurnitureById } from '../data/furnitureCatalog';

export interface PdfExportOptions {
  floorPlanImage?: string | null;
  floorPlanWidth: number;
  floorPlanHeight: number;
  furniture: PlacedFurniture[];
  title?: string;
}

export function exportPdf(options: PdfExportOptions): void {
  const doc = new jsPDF({
    orientation: options.floorPlanWidth > options.floorPlanHeight ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;

  // Title
  doc.setFontSize(18);
  doc.text(options.title || 'PlaceIt Floor Plan', margin, margin);

  // Date
  doc.setFontSize(10);
  doc.setTextColor(128);
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, margin, margin + 20);
  doc.setTextColor(0);

  // Floor plan image (if available)
  let imageBottom = margin + 40;
  if (options.floorPlanImage) {
    const maxImageWidth = pageWidth - margin * 2;
    const maxImageHeight = pageHeight * 0.5;
    const ratio = Math.min(
      maxImageWidth / options.floorPlanWidth,
      maxImageHeight / options.floorPlanHeight,
    );
    const imgW = options.floorPlanWidth * ratio;
    const imgH = options.floorPlanHeight * ratio;

    try {
      doc.addImage(options.floorPlanImage, 'PNG', margin, imageBottom, imgW, imgH);
      imageBottom += imgH + 20;
    } catch {
      // Skip image if it can't be embedded
      imageBottom += 10;
    }
  }

  // Furniture list table
  doc.setFontSize(14);
  doc.text('Furniture List', margin, imageBottom);
  imageBottom += 20;

  doc.setFontSize(9);

  // Table header
  const colX = [margin, margin + 30, margin + 180, margin + 310];
  doc.setFont(undefined!, 'bold');
  doc.text('#', colX[0], imageBottom);
  doc.text('Item', colX[1], imageBottom);
  doc.text('Dimensions (W×D×H cm)', colX[2], imageBottom);
  doc.text('Position', colX[3], imageBottom);
  imageBottom += 4;
  doc.line(margin, imageBottom, pageWidth - margin, imageBottom);
  imageBottom += 12;

  doc.setFont(undefined!, 'normal');

  // Table rows
  options.furniture.forEach((item, index) => {
    const def = getFurnitureById(item.definitionId);
    const name = def?.name ?? item.definitionId;
    const dims = def
      ? `${def.dimensions.width} × ${def.dimensions.depth} × ${def.dimensions.height}`
      : '—';
    const pos = `(${Math.round(item.x)}, ${Math.round(item.y)}) ${item.rotation}°`;

    // Check if we need a new page
    if (imageBottom > pageHeight - margin) {
      doc.addPage();
      imageBottom = margin;
    }

    doc.text(`${index + 1}`, colX[0], imageBottom);
    doc.text(name, colX[1], imageBottom);
    doc.text(dims, colX[2], imageBottom);
    doc.text(pos, colX[3], imageBottom);
    imageBottom += 16;
  });

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(160);
  doc.text('Created with PlaceIt — placeit.app', margin, pageHeight - 20);

  doc.save(`placeit-layout-${Date.now()}.pdf`);
}
