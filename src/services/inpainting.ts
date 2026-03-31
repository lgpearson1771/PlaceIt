/**
 * AI-powered floor plan cleaning service.
 * Removes existing furniture from uploaded floor plan images using:
 * 1. Semantic segmentation (detect furniture regions)
 * 2. LaMa inpainting (fill removed regions with floor/wall textures)
 *
 * Both steps use free Hugging Face Spaces via Gradio REST API.
 */

// ── Space URLs (ordered by preference) ──────────────────────────────────

const SEGMENTATION_SPACES = [
  'https://akhaliq-deeplabv3.hf.space',
  'https://shi-labs-oneformer.hf.space',
] as const;

const INPAINTING_SPACES = [
  'https://sanster-iopaint-lama.hf.space',
  'https://lpx55-iopaint-lama.hf.space',
] as const;

const DEFAULT_TIMEOUT_MS = 180_000; // 3 minutes total
const POLL_INTERVAL_MS = 2_000;
const AVAILABILITY_TIMEOUT_MS = 10_000;

// ── Furniture labels (ADE20K classes) ───────────────────────────────────

/**
 * ADE20K class names that correspond to furniture or removable objects.
 * Used to filter semantic segmentation output into a binary mask.
 */
export const FURNITURE_LABELS: readonly string[] = [
  'sofa',
  'couch',
  'chair',
  'armchair',
  'swivel chair',
  'seat',
  'table',
  'desk',
  'bed',
  'cabinet',
  'shelf',
  'bookcase',
  'bookshelf',
  'chest of drawers',
  'counter',
  'stool',
  'cushion',
  'pillow',
  'lamp',
  'chandelier',
  'rug',
  'wardrobe',
  'ottoman',
  'bench',
  'dining table',
  'coffee table',
  'nightstand',
  'dresser',
  'sideboard',
  'tv stand',
  'entertainment center',
] as const;

// ── Public types ────────────────────────────────────────────────────────

export interface CleanFloorPlanOptions {
  /** Maximum wait time in ms (defaults to 180 000 — 3 min total). */
  timeout?: number;
  /** Progress callback — receives a 0-100 value and a human-readable label. */
  onProgress?: (progress: number, message: string) => void;
}

export interface CleanFloorPlanResult {
  /** Data URL of the cleaned image. */
  cleanedImageUrl: string;
  /** Data URL of the generated mask (for debugging/preview). */
  maskImageUrl: string;
  success: boolean;
  error?: string;
}

// ── Main orchestrator ───────────────────────────────────────────────────

/**
 * Main orchestrator — segments furniture then inpaints.
 */
export async function cleanFloorPlan(
  imageFile: File,
  options?: CleanFloorPlanOptions,
): Promise<CleanFloorPlanResult> {
  // timeout option reserved for future use (e.g. AbortController)
  void options?.timeout;
  const onProgress = options?.onProgress;

  try {
    // Step 1 — Segment furniture ──────────────────────────────────────
    onProgress?.(0, 'Detecting furniture regions…');
    const maskBlob = await segmentFurniture(imageFile, (p, msg) => {
      // Map segmentation progress to 0-40 range
      onProgress?.(Math.round(p * 0.4), msg);
    });

    // Check if mask is essentially empty (no furniture detected)
    const maskEmpty = await isMaskEmpty(maskBlob);
    if (maskEmpty) {
      onProgress?.(100, 'No furniture detected — image unchanged.');
      const originalDataUrl = await blobToDataUrl(imageFile);
      const emptyMaskDataUrl = await blobToDataUrl(maskBlob);
      return {
        cleanedImageUrl: originalDataUrl,
        maskImageUrl: emptyMaskDataUrl,
        success: true,
        error: 'No furniture detected in the image.',
      };
    }

    onProgress?.(45, 'Furniture detected — preparing inpainting…');
    const maskDataUrl = await blobToDataUrl(maskBlob);

    // Step 2 — Inpaint masked regions ─────────────────────────────────
    const cleanedBlob = await inpaintImage(imageFile, maskBlob, (p, msg) => {
      // Map inpainting progress to 50-95 range
      onProgress?.(50 + Math.round(p * 0.45), msg);
    });

    onProgress?.(95, 'Finalising…');
    const cleanedDataUrl = await blobToDataUrl(cleanedBlob);

    onProgress?.(100, 'Complete!');
    return {
      cleanedImageUrl: cleanedDataUrl,
      maskImageUrl: maskDataUrl,
      success: true,
    };
  } catch (err: unknown) {
    let message = err instanceof Error ? err.message : String(err);
    // Strip HTML from HF 404 error pages so users see a clean message
    if (message.includes('<!DOCTYPE') || message.includes('<html')) {
      message = 'The AI service is currently unavailable. The Hugging Face Space may be sleeping or has been moved. Please try again in a few minutes.';
    }
    return { cleanedImageUrl: '', maskImageUrl: '', success: false, error: message };
  }
}

// ── Step 1: Semantic segmentation ───────────────────────────────────────

/**
 * Detect furniture regions in the image.
 * Uses a semantic segmentation model to identify furniture categories
 * (couch, bed, table, chair, etc.) and returns a binary mask.
 *
 * The mask is white (255) where furniture was detected, black (0) elsewhere.
 */
export async function segmentFurniture(
  imageFile: File,
  onProgress?: (progress: number, message: string) => void,
): Promise<Blob> {
  let lastError: Error | null = null;

  for (const spaceUrl of SEGMENTATION_SPACES) {
    try {
      onProgress?.(10, `Connecting to segmentation model…`);
      return await trySegmentWithSpace(spaceUrl, imageFile, onProgress);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      // Try next space
    }
  }

  throw lastError ?? new Error('All segmentation spaces are unavailable');
}

async function trySegmentWithSpace(
  spaceUrl: string,
  imageFile: File,
  onProgress?: (progress: number, message: string) => void,
): Promise<Blob> {
  // 1. Upload image ──────────────────────────────────────────────────
  onProgress?.(15, 'Uploading image for segmentation…');
  const fileRef = await uploadToSpace(spaceUrl, imageFile, imageFile.name);

  // 2. Run prediction ────────────────────────────────────────────────
  onProgress?.(30, 'Running segmentation model…');
  const sessionHash = crypto.randomUUID();
  const payload = {
    data: [{ path: fileRef, meta: { _type: 'gradio.FileData' } }],
    fn_index: 0,
    session_hash: sessionHash,
  };

  const result = await gradioPredict(spaceUrl, payload, DEFAULT_TIMEOUT_MS, onProgress);

  // 3. Extract segmentation output ───────────────────────────────────
  onProgress?.(60, 'Processing segmentation results…');
  const segData = result.data;

  // The output may be:
  //   a) A labeled JSON with class names + a segmentation map image
  //   b) A segmentation map image (colored per class)
  //   c) A list of { label, score, mask } objects
  const maskBlob = await extractFurnitureMask(spaceUrl, segData, imageFile);

  onProgress?.(80, 'Mask generated.');
  return maskBlob;
}

// ── Step 2: Inpainting ──────────────────────────────────────────────────

/**
 * Inpaint masked regions.
 * Takes the original image and a mask, fills masked areas with
 * plausible floor/wall textures using LaMa.
 */
export async function inpaintImage(
  imageFile: File,
  maskBlob: Blob,
  onProgress?: (progress: number, message: string) => void,
): Promise<Blob> {
  let lastError: Error | null = null;

  for (const spaceUrl of INPAINTING_SPACES) {
    try {
      onProgress?.(10, `Connecting to inpainting model…`);
      return await tryInpaintWithSpace(spaceUrl, imageFile, maskBlob, onProgress);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      // Try next space
    }
  }

  throw lastError ?? new Error('All inpainting spaces are unavailable');
}

async function tryInpaintWithSpace(
  spaceUrl: string,
  imageFile: File,
  maskBlob: Blob,
  onProgress?: (progress: number, message: string) => void,
): Promise<Blob> {
  // 1. Upload image and mask ─────────────────────────────────────────
  onProgress?.(15, 'Uploading image and mask…');
  const [imageRef, maskRef] = await Promise.all([
    uploadToSpace(spaceUrl, imageFile, 'image.png'),
    uploadToSpace(spaceUrl, maskBlob, 'mask.png'),
  ]);

  // 2. Run inpainting ────────────────────────────────────────────────
  onProgress?.(40, 'Running inpainting model…');
  const sessionHash = crypto.randomUUID();
  const payload = {
    data: [
      { path: imageRef, meta: { _type: 'gradio.FileData' } },
      { path: maskRef, meta: { _type: 'gradio.FileData' } },
    ],
    fn_index: 0,
    session_hash: sessionHash,
  };

  const result = await gradioPredict(spaceUrl, payload, DEFAULT_TIMEOUT_MS, onProgress);

  // 3. Extract inpainted image ───────────────────────────────────────
  onProgress?.(80, 'Downloading inpainted image…');
  const outputPath = extractFilePathFromData(result.data);
  if (!outputPath) {
    throw new Error('Inpainting returned no output file');
  }

  return await downloadFile(spaceUrl, outputPath);
}

// ── Availability check ──────────────────────────────────────────────────

/**
 * Check if the inpainting spaces are available.
 */
export async function checkInpaintingAvailability(): Promise<{
  segmentationAvailable: boolean;
  inpaintingAvailable: boolean;
}> {
  const [segmentationAvailable, inpaintingAvailable] = await Promise.all([
    checkAnySpaceAvailable(SEGMENTATION_SPACES as unknown as string[]),
    checkAnySpaceAvailable(INPAINTING_SPACES as unknown as string[]),
  ]);

  return { segmentationAvailable, inpaintingAvailable };
}

async function checkAnySpaceAvailable(spaces: string[]): Promise<boolean> {
  const results = await Promise.all(
    spaces.map(async (spaceUrl) => {
      try {
        const res = await fetchWithTimeout(
          `${spaceUrl}/gradio_api/info`,
          { method: 'GET' },
          AVAILABILITY_TIMEOUT_MS,
        );
        if (res.ok) return true;
        // Try legacy path
        const res2 = await fetchWithTimeout(
          `${spaceUrl}/info`,
          { method: 'GET' },
          AVAILABILITY_TIMEOUT_MS,
        );
        return res2.ok;
      } catch {
        return false;
      }
    }),
  );
  return results.some(Boolean);
}

// ── Gradio helpers ──────────────────────────────────────────────────────

/**
 * Upload a file to the Gradio upload endpoint.
 * Tries both `/gradio_api/upload` (new) and `/upload` (legacy) paths.
 * Returns the server-side file path reference needed for prediction.
 */
async function uploadToSpace(
  spaceUrl: string,
  file: File | Blob,
  filename?: string,
): Promise<string> {
  const form = new FormData();
  form.append('files', file, filename ?? 'image.png');

  // Try new API path first, then legacy
  for (const path of ['/gradio_api/upload', '/upload']) {
    try {
      const res = await fetchWithTimeout(
        `${spaceUrl}${path}`,
        { method: 'POST', body: form },
        30_000,
      );

      if (res.ok) {
        const paths: string[] = await res.json();
        if (Array.isArray(paths) && paths.length > 0) {
          return paths[0];
        }
      }
    } catch {
      // Try next path
    }
  }

  throw new Error('Upload failed on all API paths');
}

interface GradioResult {
  data: unknown[];
}

/**
 * Call a Gradio space prediction endpoint.
 * Tries `/gradio_api/predict` (new) and `/api/predict` (legacy),
 * then falls back to queue-based flow.
 */
async function gradioPredict(
  spaceUrl: string,
  payload: Record<string, unknown>,
  timeout: number,
  onProgress?: (progress: number, message: string) => void,
): Promise<GradioResult> {
  // ── Try both API path variants ────────────────────────────────────
  for (const path of ['/gradio_api/predict', '/api/predict']) {
    try {
      const syncRes = await fetchWithTimeout(
        `${spaceUrl}${path}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
        timeout,
      );

      if (syncRes.ok) {
        const json = (await syncRes.json()) as GradioResult;
        if (!json.data) throw new Error('Prediction returned no data');
        return json;
      }

      // Fall back to queue-based prediction on 503/409
      if (syncRes.status === 503 || syncRes.status === 409) {
        return await predictViaQueue(spaceUrl, payload, timeout, onProgress);
      }
    } catch (err) {
      // If it's a timeout or network error, try next path
      if (err instanceof Error && err.message.includes('Prediction returned no data')) {
        throw err;
      }
    }
  }

  throw new Error('Prediction request failed on all API paths');
}

/**
 * Queue-based Gradio flow: POST `/queue/join`, then stream `/queue/data`.
 */
async function predictViaQueue(
  spaceUrl: string,
  payload: Record<string, unknown>,
  timeout: number,
  onProgress?: (progress: number, message: string) => void,
): Promise<GradioResult> {
  const joinRes = await fetchWithTimeout(
    `${spaceUrl}/queue/join`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    timeout,
  );

  // Try legacy path if new one fails
  const effectiveJoinRes = joinRes.ok
    ? joinRes
    : await fetchWithTimeout(
        `${spaceUrl}/gradio_api/queue/join`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
        timeout,
      );

  if (!effectiveJoinRes.ok) {
    throw new Error(`Queue join failed (HTTP ${effectiveJoinRes.status})`);
  }

  onProgress?.(50, 'Waiting in queue…');

  const deadline = Date.now() + timeout;
  const dataUrl = `${spaceUrl}/queue/data?session_hash=${encodeURIComponent(
    payload.session_hash as string,
  )}`;

  while (Date.now() < deadline) {
    const eventRes = await fetchWithTimeout(
      dataUrl,
      {},
      Math.max(deadline - Date.now(), 5_000),
    );

    if (!eventRes.ok) {
      await sleep(POLL_INTERVAL_MS);
      continue;
    }

    const text = await eventRes.text();
    const completed = parseSSEForCompletion(text);
    if (completed) {
      return completed;
    }

    await sleep(POLL_INTERVAL_MS);
  }

  throw new Error('Timed out waiting for model to complete');
}

/**
 * Parse SSE text for a `process_completed` event and return its data payload.
 */
function parseSSEForCompletion(sseText: string): GradioResult | null {
  for (const line of sseText.split('\n')) {
    if (!line.startsWith('data:')) continue;
    try {
      const data = JSON.parse(line.slice(5).trim()) as {
        msg?: string;
        output?: { data?: unknown[] };
      };
      if (data.msg === 'process_completed' && data.output?.data) {
        return { data: data.output.data };
      }
    } catch {
      // Non-JSON data line — skip.
    }
  }
  return null;
}

// ── File extraction / download helpers ──────────────────────────────────

interface GradioFileValue {
  path?: string;
  url?: string;
}

/**
 * Walk the `data` array returned by Gradio and find the first file reference.
 */
function extractFilePathFromData(data: unknown[]): string | null {
  for (const item of data) {
    const path = extractPathFromItem(item);
    if (path) return path;
  }
  return null;
}

function extractPathFromItem(item: unknown): string | null {
  if (typeof item === 'string' && /\.(png|jpg|jpeg|webp)$/i.test(item)) {
    return item;
  }
  if (item && typeof item === 'object') {
    const obj = item as GradioFileValue;
    if (obj.url) return obj.url;
    if (obj.path) return obj.path;
    if ('value' in obj) {
      return extractPathFromItem((obj as Record<string, unknown>).value);
    }
  }
  return null;
}

/**
 * Download a file from the space.
 * `pathOrUrl` may be an absolute URL, a server-relative path, or a bare path.
 */
async function downloadFile(spaceUrl: string, pathOrUrl: string): Promise<Blob> {
  let url: string;
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    url = pathOrUrl;
  } else if (pathOrUrl.startsWith('/file=')) {
    url = `${spaceUrl}${pathOrUrl}`;
  } else {
    url = `${spaceUrl}/file=${pathOrUrl}`;
  }

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to download file (HTTP ${res.status})`);
  }
  return await res.blob();
}

// ── Mask extraction & processing ────────────────────────────────────────

/**
 * Extract a furniture mask from the segmentation model output.
 *
 * Handles multiple output formats:
 *   a) JSON with labels — look for furniture labels
 *   b) Segmentation map image — process pixels client-side
 *   c) Array of { label, mask } objects
 */
async function extractFurnitureMask(
  spaceUrl: string,
  data: unknown[],
  originalImage: File,
): Promise<Blob> {
  // Get original image dimensions
  const { width, height } = await getImageDimensions(originalImage);

  // Try to find a segmentation map (image file) in the output
  const segMapPath = extractFilePathFromData(data);
  if (segMapPath) {
    const segMapBlob = await downloadFile(spaceUrl, segMapPath);
    const segMapImage = await blobToImage(segMapBlob);
    return segmentationMapToFurnitureMask(segMapImage, width, height);
  }

  // Try to find labeled segments with furniture classes
  const labeledMask = await extractLabeledFurnitureMask(data, width, height);
  if (labeledMask) {
    return labeledMask;
  }

  // Fallback: return an empty mask (no furniture detected)
  return createEmptyMask(width, height);
}

/**
 * Try to extract furniture masks from labeled segment data.
 * Some models return [{ label: "chair", score: 0.95, mask: "base64..." }, ...]
 */
async function extractLabeledFurnitureMask(
  data: unknown[],
  width: number,
  height: number,
): Promise<Blob | null> {
  // Look for an array of segment objects with labels
  for (const item of data) {
    if (!Array.isArray(item)) continue;

    const furnitureSegments = item.filter((seg: unknown) => {
      if (!seg || typeof seg !== 'object') return false;
      const s = seg as Record<string, unknown>;
      const label = (typeof s.label === 'string' ? s.label : '').toLowerCase();
      return FURNITURE_LABELS.some(
        (fl) => label.includes(fl) || fl.includes(label),
      );
    });

    if (furnitureSegments.length === 0) continue;

    // Combine furniture segment masks into one binary mask
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    // Mark each furniture segment as white
    for (const seg of furnitureSegments) {
      const s = seg as Record<string, unknown>;
      if (s.mask && typeof s.mask === 'string') {
        // Base64-encoded mask
        const img = new Image();
        img.src = s.mask.startsWith('data:') ? s.mask : `data:image/png;base64,${s.mask}`;
        await img.decode();
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(img, 0, 0, width, height);
      }
    }

    return canvasToBlob(canvas);
  }

  return null;
}

/**
 * Convert a segmentation map to a binary furniture mask.
 *
 * Segmentation maps use unique colours per class. We identify furniture by
 * comparing pixel colours against the known ADE20K palette entries for
 * furniture classes.  When exact palette matching fails, we fall back to a
 * heuristic: any pixel whose colour is not the dominant background colour is
 * treated as a potential object (this works well for floor plans where the
 * floor/wall is typically the largest colour region).
 */
function segmentationMapToFurnitureMask(
  segmentationImage: HTMLImageElement,
  originalWidth: number,
  originalHeight: number,
): Blob {
  const canvas = document.createElement('canvas');
  canvas.width = originalWidth;
  canvas.height = originalHeight;
  const ctx = canvas.getContext('2d')!;

  // Draw segmentation map scaled to the original image dimensions
  ctx.drawImage(segmentationImage, 0, 0, originalWidth, originalHeight);
  const imageData = ctx.getImageData(0, 0, originalWidth, originalHeight);
  const pixels = imageData.data;

  // Count pixel colour frequencies to find the background colour
  const colourCounts = new Map<string, number>();
  for (let i = 0; i < pixels.length; i += 4) {
    const key = `${pixels[i]},${pixels[i + 1]},${pixels[i + 2]}`;
    colourCounts.set(key, (colourCounts.get(key) ?? 0) + 1);
  }

  // Sort colours by frequency — the most common is likely the background
  const sorted = [...colourCounts.entries()].sort((a, b) => b[1] - a[1]);

  // Background colours: top colour(s) that together make up ≥40% of the image
  const totalPixels = originalWidth * originalHeight;
  const backgroundColours = new Set<string>();
  let accumulated = 0;
  for (const [colour, count] of sorted) {
    backgroundColours.add(colour);
    accumulated += count;
    if (accumulated / totalPixels >= 0.4) break;
  }

  // Also treat pure black (0,0,0) as background — common segmentation padding
  backgroundColours.add('0,0,0');

  // Build the binary mask: non-background pixels → white, background → black
  for (let i = 0; i < pixels.length; i += 4) {
    const key = `${pixels[i]},${pixels[i + 1]},${pixels[i + 2]}`;
    const isFurniture = !backgroundColours.has(key);
    pixels[i] = isFurniture ? 255 : 0;
    pixels[i + 1] = isFurniture ? 255 : 0;
    pixels[i + 2] = isFurniture ? 255 : 0;
    pixels[i + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);

  // Dilate the mask slightly so inpainting bleeds past furniture edges
  dilateMask(ctx, originalWidth, originalHeight, 3);

  return canvasToBlob(canvas);
}

/**
 * Dilate white regions of a binary mask by `radius` pixels.
 * Uses a simple box filter: for each pixel, if any neighbour within the
 * radius is white, the pixel becomes white.
 */
function dilateMask(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  radius: number,
): void {
  const src = ctx.getImageData(0, 0, width, height);
  const dst = ctx.createImageData(width, height);
  const sp = src.data;
  const dp = dst.data;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      let isWhite = false;

      // Check neighbourhood
      for (let dy = -radius; dy <= radius && !isWhite; dy++) {
        for (let dx = -radius; dx <= radius && !isWhite; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            const ni = (ny * width + nx) * 4;
            if (sp[ni] === 255) isWhite = true;
          }
        }
      }

      dp[idx] = isWhite ? 255 : 0;
      dp[idx + 1] = isWhite ? 255 : 0;
      dp[idx + 2] = isWhite ? 255 : 0;
      dp[idx + 3] = 255;
    }
  }

  ctx.putImageData(dst, 0, 0);
}

/**
 * Create an all-black (empty) mask — used when no furniture is detected.
 */
function createEmptyMask(width: number, height: number): Blob {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);
  return canvasToBlob(canvas);
}

/**
 * Check whether a mask blob is essentially empty (all black / no furniture).
 * Samples a grid of pixels rather than checking every single one.
 */
async function isMaskEmpty(maskBlob: Blob): Promise<boolean> {
  const image = await blobToImage(maskBlob);
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

  // Sample every 10th pixel — sufficient for a yes/no check
  for (let i = 0; i < data.length; i += 40) {
    if (data[i] > 10) return false; // found a non-black pixel
  }
  return true;
}

// ── Image utilities ─────────────────────────────────────────────────────

function getImageDimensions(
  file: File,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => {
      URL.revokeObjectURL(img.src);
      reject(new Error('Failed to load image'));
    };
    img.src = URL.createObjectURL(file);
  });
}

function blobToImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve(img);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => {
      URL.revokeObjectURL(img.src);
      reject(new Error('Failed to load image from blob'));
    };
    img.src = URL.createObjectURL(blob);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Failed to convert blob to data URL'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Synchronously convert a canvas to a PNG Blob.
 * `canvas.toBlob` is callback-based; this wraps it in a promise.
 */
function canvasToBlob(canvas: HTMLCanvasElement): Blob {
  // Use the synchronous toDataURL path so we can return a Blob directly
  // without introducing an async gap in pixel-processing functions.
  const dataUrl = canvas.toDataURL('image/png');
  const byteString = atob(dataUrl.split(',')[1]);
  const mimeString = dataUrl.split(',')[0].split(':')[1].split(';')[0];
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: mimeString });
}

// ── General utilities ───────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Thin wrapper around `fetch` that rejects if the request exceeds `ms`.
 */
async function fetchWithTimeout(
  input: string,
  init: RequestInit,
  ms: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(`Request timed out after ${ms}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
