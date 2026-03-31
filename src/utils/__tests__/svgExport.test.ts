import { generateSvg, type SvgExportOptions } from '../svgExport';
import type { PlacedFurniture } from '../../types/furniture';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function baseOptions(overrides: Partial<SvgExportOptions> = {}): SvgExportOptions {
  return {
    floorPlanWidth: 800,
    floorPlanHeight: 600,
    furniture: [],
    ...overrides,
  };
}

function makeFurniture(overrides: Partial<PlacedFurniture> = {}): PlacedFurniture {
  return {
    instanceId: 'inst-1',
    definitionId: 'sofa-3seat', // exists in catalog
    x: 400,
    y: 300,
    rotation: 0,
    scale: 1,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('generateSvg', () => {
  it('returns a valid SVG string', () => {
    const svg = generateSvg(baseOptions());
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
  });

  it('has correct viewBox matching floor plan dimensions', () => {
    const svg = generateSvg(baseOptions({ floorPlanWidth: 1024, floorPlanHeight: 768 }));
    expect(svg).toMatch(/viewBox="0 0 1024 768"/);
  });

  it('includes viewBox with extra height for title and scale bar', () => {
    const svg = generateSvg(
      baseOptions({ title: 'My Plan', showScale: true }),
    );
    // titleBarHeight=40, scaleBarHeight=50 → totalHeight=600+40+50=690
    expect(svg).toMatch(/viewBox="0 0 800 690"/);
  });

  it('includes furniture items as rect elements', () => {
    const svg = generateSvg(
      baseOptions({ furniture: [makeFurniture()] }),
    );
    // sofa-3seat: 220cm width → 440px, 90cm depth → 180px (at scale=2)
    expect(svg).toMatch(/<rect[^>]+width="440"/);
    expect(svg).toMatch(/<rect[^>]+height="180"/);
  });

  it('includes furniture names as text elements', () => {
    const svg = generateSvg(
      baseOptions({ furniture: [makeFurniture()] }),
    );
    expect(svg).toContain('3-Seat Sofa');
  });

  it('handles empty furniture array', () => {
    const svg = generateSvg(baseOptions({ furniture: [] }));
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
    // Should not contain any furniture group transforms (only background rect)
    expect(svg).not.toMatch(/<g transform="translate/);
  });

  it('includes floor plan image when provided', () => {
    const dataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';
    const svg = generateSvg(baseOptions({ floorPlanImage: dataUrl }));
    expect(svg).toMatch(/<image[^>]+href="/);
    expect(svg).toContain(dataUrl);
  });

  it('does not include image element when floorPlanImage is null', () => {
    const svg = generateSvg(baseOptions({ floorPlanImage: null }));
    expect(svg).not.toContain('<image');
  });

  it('includes scale reference when showScale is true', () => {
    const svg = generateSvg(baseOptions({ showScale: true }));
    expect(svg).toContain('100 cm');
    // Should include the scale bar line
    expect(svg).toMatch(/<line[^>]+stroke/);
  });

  it('does not include scale reference when showScale is false', () => {
    const svg = generateSvg(baseOptions({ showScale: false }));
    expect(svg).not.toContain('100 cm');
  });

  it('handles rotation via transform attribute', () => {
    const svg = generateSvg(
      baseOptions({ furniture: [makeFurniture({ rotation: 45 })] }),
    );
    expect(svg).toMatch(/rotate\(45\)/);
  });

  it('handles zero rotation in transform', () => {
    const svg = generateSvg(
      baseOptions({ furniture: [makeFurniture({ rotation: 0 })] }),
    );
    expect(svg).toMatch(/rotate\(0\)/);
  });

  it('includes title text when provided', () => {
    const svg = generateSvg(baseOptions({ title: 'Living Room' }));
    expect(svg).toContain('Living Room');
  });

  it('renders dimensions label when showDimensions is true', () => {
    const svg = generateSvg(
      baseOptions({
        furniture: [makeFurniture()],
        showDimensions: true,
      }),
    );
    // sofa-3seat dimensions: 220×90
    expect(svg).toContain('220×90 cm');
  });

  it('does not render dimensions label when showDimensions is false', () => {
    const svg = generateSvg(
      baseOptions({
        furniture: [makeFurniture()],
        showDimensions: false,
      }),
    );
    expect(svg).not.toContain('220×90 cm');
  });

  it('applies furniture scale to rect dimensions', () => {
    const svg = generateSvg(
      baseOptions({
        furniture: [makeFurniture({ definitionId: 'coffee-table', scale: 2 })],
      }),
    );
    // coffee-table: 120cm width → 240px * scale 2 = 480px
    expect(svg).toMatch(/<rect[^>]+width="480"/);
  });

  it('skips furniture with unknown definitionId', () => {
    const svg = generateSvg(
      baseOptions({
        furniture: [makeFurniture({ definitionId: 'nonexistent-item' })],
      }),
    );
    // Should still be valid SVG but have no furniture groups
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).not.toMatch(/<g transform="translate/);
  });

  it('uses fill-opacity 0.7 for furniture rects', () => {
    const svg = generateSvg(
      baseOptions({ furniture: [makeFurniture()] }),
    );
    expect(svg).toContain('fill-opacity="0.7"');
  });

  it('escapes XML special characters in title', () => {
    const svg = generateSvg(baseOptions({ title: 'Plan <A> & "B"' }));
    expect(svg).toContain('Plan &lt;A&gt; &amp; &quot;B&quot;');
  });
});
