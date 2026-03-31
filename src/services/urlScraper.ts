/**
 * Extracts floor plan images from apartment listing URLs.
 * Uses a CORS proxy for cross-origin requests.
 */

import type { UrlExtractionResult, ExtractedImage } from '../types/floorplan';

const CORS_PROXIES = [
  (url: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  (url: string) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
];

const FLOOR_PLAN_KEYWORDS = ['floor', 'plan', 'layout', 'floorplan', 'grundriss', 'planta'];
const ICON_PATTERNS = ['icon', 'logo', 'avatar', 'favicon', 'sprite', 'badge', 'emoji'];
const FETCH_TIMEOUT_MS = 15_000;

function isValidUrl(input: string): boolean {
  try {
    const u = new URL(input);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function resolveUrl(src: string, baseUrl: string): string | null {
  try {
    return new URL(src, baseUrl).href;
  } catch {
    return null;
  }
}

function looksLikeFloorPlan(url: string, alt: string): boolean {
  const haystack = `${url} ${alt}`.toLowerCase();
  return FLOOR_PLAN_KEYWORDS.some((kw) => haystack.includes(kw));
}

function looksLikeIcon(url: string, alt: string): boolean {
  const haystack = `${url} ${alt}`.toLowerCase();
  return ICON_PATTERNS.some((kw) => haystack.includes(kw));
}

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchHtml(url: string): Promise<string> {
  let lastError: unknown;
  for (const proxy of CORS_PROXIES) {
    try {
      const res = await fetchWithTimeout(proxy(url), FETCH_TIMEOUT_MS);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('All CORS proxies failed');
}

function extractImgTags(doc: Document, baseUrl: string): ExtractedImage[] {
  const images: ExtractedImage[] = [];
  doc.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') || img.getAttribute('data-src') || img.getAttribute('data-lazy-src');
    if (!src) return;
    const resolved = resolveUrl(src, baseUrl);
    if (!resolved) return;

    const alt = img.getAttribute('alt') ?? '';
    const w = parseInt(img.getAttribute('width') ?? '', 10);
    const h = parseInt(img.getAttribute('height') ?? '', 10);

    if (looksLikeIcon(resolved, alt)) return;
    if (w && w < 100) return;
    if (h && h < 100) return;

    images.push({
      url: resolved,
      alt: alt || undefined,
      width: w || undefined,
      height: h || undefined,
    });
  });
  return images;
}

function extractOgImages(doc: Document, baseUrl: string): ExtractedImage[] {
  const images: ExtractedImage[] = [];
  doc.querySelectorAll('meta[property="og:image"], meta[name="og:image"]').forEach((meta) => {
    const content = meta.getAttribute('content');
    if (!content) return;
    const resolved = resolveUrl(content, baseUrl);
    if (resolved) images.push({ url: resolved, alt: 'og:image' });
  });
  return images;
}

function extractBackgroundImages(doc: Document, baseUrl: string): ExtractedImage[] {
  const images: ExtractedImage[] = [];
  const bgRegex = /url\(["']?([^"')]+)["']?\)/g;

  doc.querySelectorAll('[style]').forEach((el) => {
    const style = el.getAttribute('style') ?? '';
    let match: RegExpExecArray | null;
    while ((match = bgRegex.exec(style)) !== null) {
      const resolved = resolveUrl(match[1], baseUrl);
      if (resolved && !looksLikeIcon(resolved, '')) {
        images.push({ url: resolved, alt: 'background-image' });
      }
    }
  });
  return images;
}

function deduplicateImages(images: ExtractedImage[]): ExtractedImage[] {
  const seen = new Set<string>();
  return images.filter((img) => {
    if (seen.has(img.url)) return false;
    seen.add(img.url);
    return true;
  });
}

function rankImages(images: ExtractedImage[]): ExtractedImage[] {
  return [...images].sort((a, b) => {
    const aScore = looksLikeFloorPlan(a.url, a.alt ?? '') ? 1 : 0;
    const bScore = looksLikeFloorPlan(b.url, b.alt ?? '') ? 1 : 0;
    if (bScore !== aScore) return bScore - aScore;

    // Prefer larger images
    const aSize = (a.width ?? 0) * (a.height ?? 0);
    const bSize = (b.width ?? 0) * (b.height ?? 0);
    return bSize - aSize;
  });
}

export async function extractImagesFromUrl(url: string): Promise<UrlExtractionResult> {
  if (!isValidUrl(url)) {
    return { images: [], error: 'Please enter a valid URL starting with http:// or https://' };
  }

  let html: string;
  try {
    html = await fetchHtml(url);
  } catch (err) {
    const message = err instanceof DOMException && err.name === 'AbortError'
      ? 'Request timed out after 15 seconds'
      : `Failed to fetch the page: ${err instanceof Error ? err.message : String(err)}`;
    return { images: [], error: message };
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const title = doc.querySelector('title')?.textContent?.trim() || undefined;

  const allImages = [
    ...extractOgImages(doc, url),
    ...extractImgTags(doc, url),
    ...extractBackgroundImages(doc, url),
  ];

  const unique = deduplicateImages(allImages);
  const ranked = rankImages(unique);

  if (ranked.length === 0) {
    return { images: [], title, error: 'No images found on the page.' };
  }

  return { images: ranked, title };
}

/**
 * Fetches an external image through a CORS proxy and converts it to a data URL.
 */
export async function fetchImageAsDataUrl(imageUrl: string): Promise<string> {
  let lastError: unknown;
  for (const proxy of CORS_PROXIES) {
    try {
      const res = await fetchWithTimeout(proxy(imageUrl), FETCH_TIMEOUT_MS);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Failed to fetch image');
}
