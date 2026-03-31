import { extractImagesFromUrl, fetchImageAsDataUrl } from '../urlScraper';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Build a minimal HTML page with the given <body> content. */
function html(body: string, head = ''): string {
  return `<html><head>${head}</head><body>${body}</body></html>`;
}

function mockFetchHtml(htmlContent: string) {
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    text: async () => htmlContent,
  } as unknown as Response);
}

function mockFetchReject() {
  global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));
}

beforeEach(() => {
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// extractImagesFromUrl
// ---------------------------------------------------------------------------

describe('extractImagesFromUrl', () => {
  it('returns error for invalid URL', async () => {
    const result = await extractImagesFromUrl('not-a-url');
    expect(result.error).toMatch(/valid URL/);
    expect(result.images).toEqual([]);
  });

  it('extracts image URLs from img tags', async () => {
    mockFetchHtml(
      html('<img src="https://example.com/photo.jpg" width="800" height="600">'),
    );

    const result = await extractImagesFromUrl('https://example.com/listing');
    expect(result.images.length).toBeGreaterThanOrEqual(1);
    expect(result.images[0].url).toBe('https://example.com/photo.jpg');
  });

  it('filters out icon-related images', async () => {
    mockFetchHtml(
      html(
        '<img src="https://example.com/photo.jpg" width="800" height="600">' +
        '<img src="https://example.com/icon-home.png" width="200" height="200">' +
        '<img src="https://example.com/logo.png" width="300" height="100">' +
        '<img src="https://example.com/favicon.ico" width="32" height="32">',
      ),
    );

    const result = await extractImagesFromUrl('https://example.com/page');
    const urls = result.images.map((i) => i.url);
    expect(urls).toContain('https://example.com/photo.jpg');
    expect(urls).not.toContain('https://example.com/icon-home.png');
    expect(urls).not.toContain('https://example.com/logo.png');
    expect(urls).not.toContain('https://example.com/favicon.ico');
  });

  it('filters out small images (width < 100 or height < 100)', async () => {
    mockFetchHtml(
      html(
        '<img src="https://example.com/large.jpg" width="800" height="600">' +
        '<img src="https://example.com/tiny.jpg" width="50" height="50">',
      ),
    );

    const result = await extractImagesFromUrl('https://example.com/page');
    const urls = result.images.map((i) => i.url);
    expect(urls).toContain('https://example.com/large.jpg');
    expect(urls).not.toContain('https://example.com/tiny.jpg');
  });

  it('deduplicates identical image URLs', async () => {
    mockFetchHtml(
      html(
        '<img src="https://example.com/photo.jpg" width="800" height="600">' +
        '<img src="https://example.com/photo.jpg" width="800" height="600">',
      ),
    );

    const result = await extractImagesFromUrl('https://example.com/page');
    const matching = result.images.filter((i) => i.url === 'https://example.com/photo.jpg');
    expect(matching).toHaveLength(1);
  });

  it('ranks images with floor-plan keywords higher', async () => {
    mockFetchHtml(
      html(
        '<img src="https://example.com/photo.jpg" alt="bedroom" width="800" height="600">' +
        '<img src="https://example.com/floorplan.jpg" alt="floor plan" width="800" height="600">',
      ),
    );

    const result = await extractImagesFromUrl('https://example.com/page');
    expect(result.images.length).toBeGreaterThanOrEqual(2);
    expect(result.images[0].url).toBe('https://example.com/floorplan.jpg');
  });

  it('extracts og:image meta tags', async () => {
    mockFetchHtml(
      html(
        '',
        '<meta property="og:image" content="https://example.com/og-photo.jpg">',
      ),
    );

    const result = await extractImagesFromUrl('https://example.com/page');
    const urls = result.images.map((i) => i.url);
    expect(urls).toContain('https://example.com/og-photo.jpg');
  });

  it('returns error when all CORS proxies fail', async () => {
    mockFetchReject();

    const result = await extractImagesFromUrl('https://example.com/page');
    expect(result.error).toBeDefined();
    expect(result.images).toEqual([]);
  });
});
