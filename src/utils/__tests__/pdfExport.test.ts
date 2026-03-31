import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { PdfExportOptions } from '../pdfExport';

const mockSave = vi.fn();
const mockText = vi.fn();
const mockAddImage = vi.fn();
const mockAddPage = vi.fn();
const mockLine = vi.fn();
const mockSetFontSize = vi.fn();
const mockSetTextColor = vi.fn();
const mockSetFont = vi.fn();

vi.mock('jspdf', () => {
  return {
    jsPDF: class {
      internal = { pageSize: { getWidth: () => 595, getHeight: () => 842 } };
      setFontSize = mockSetFontSize;
      setTextColor = mockSetTextColor;
      setFont = mockSetFont;
      text = mockText;
      line = mockLine;
      addImage = mockAddImage;
      addPage = mockAddPage;
      save = mockSave;
    },
  };
});

// Import after mock so the module picks up the mocked jspdf
const { exportPdf } = await import('../pdfExport');

describe('exportPdf', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const baseOptions: PdfExportOptions = {
    floorPlanWidth: 800,
    floorPlanHeight: 600,
    furniture: [],
  };

  it('does not throw with valid options', () => {
    expect(() => exportPdf(baseOptions)).not.toThrow();
  });

  it('calls save with a filename matching placeit-layout-*.pdf', () => {
    exportPdf(baseOptions);
    expect(mockSave).toHaveBeenCalledOnce();
    expect(mockSave.mock.calls[0][0]).toMatch(/^placeit-layout-\d+\.pdf$/);
  });

  it('handles empty furniture array', () => {
    exportPdf(baseOptions);
    expect(mockSave).toHaveBeenCalledOnce();
  });

  it('does not call addImage when floorPlanImage is null', () => {
    exportPdf({ ...baseOptions, floorPlanImage: null });
    expect(mockAddImage).not.toHaveBeenCalled();
  });

  it('does not call addImage when floorPlanImage is undefined', () => {
    exportPdf({ ...baseOptions });
    expect(mockAddImage).not.toHaveBeenCalled();
  });

  it('calls addImage when floorPlanImage is provided', () => {
    exportPdf({ ...baseOptions, floorPlanImage: 'data:image/png;base64,abc123' });
    expect(mockAddImage).toHaveBeenCalledOnce();
  });

  it('renders furniture item names via text()', () => {
    exportPdf({
      ...baseOptions,
      furniture: [
        {
          instanceId: 'i1',
          definitionId: 'sofa-3seat',
          x: 100,
          y: 200,
          rotation: 0,
          scale: 1,
        },
        {
          instanceId: 'i2',
          definitionId: 'desk',
          x: 300,
          y: 400,
          rotation: 90,
          scale: 1,
        },
      ],
    });

    const textCalls = mockText.mock.calls.map((c: unknown[]) => c[0]);
    expect(textCalls).toContain('3-Seat Sofa');
    expect(textCalls).toContain('Office Desk');
  });

  it('uses custom title when provided', () => {
    exportPdf({ ...baseOptions, title: 'My Layout' });
    const textCalls = mockText.mock.calls.map((c: unknown[]) => c[0]);
    expect(textCalls).toContain('My Layout');
  });

  it('uses default title when none provided', () => {
    exportPdf(baseOptions);
    const textCalls = mockText.mock.calls.map((c: unknown[]) => c[0]);
    expect(textCalls).toContain('PlaceIt Floor Plan');
  });

  it('falls back to definitionId for unknown furniture', () => {
    exportPdf({
      ...baseOptions,
      furniture: [
        {
          instanceId: 'i1',
          definitionId: 'unknown-item',
          x: 10,
          y: 20,
          rotation: 0,
          scale: 1,
        },
      ],
    });
    const textCalls = mockText.mock.calls.map((c: unknown[]) => c[0]);
    expect(textCalls).toContain('unknown-item');
  });
});
