/**
 * Hugging Face Spaces integration for image-to-3D conversion.
 *
 * Supports multiple HF Space backends:
 * - TripoSR (Stability AI)
 * - InstantMesh
 * - Other Gradio-based spaces
 *
 * The implementation uses the Gradio REST API directly (no SDK needed).
 *
 * CORS note: HF Spaces expose Gradio endpoints with permissive CORS headers.
 * If a particular space restricts CORS, calls will fail in the browser — in
 * that case a server-side proxy is required.
 */

const DEFAULT_SPACE_URL = 'https://stabilityai-triposr.hf.space';
const DEFAULT_TIMEOUT_MS = 120_000; // 2 minutes
const POLL_INTERVAL_MS = 2_000;

// ── Public types ────────────────────────────────────────────────────────

export interface ImageTo3DOptions {
  /** Base URL of the Gradio space (defaults to TripoSR). */
  spaceUrl?: string;
  /** Maximum wait time in ms (defaults to 120 000). */
  timeout?: number;
  /** Progress callback — receives a 0-100 value and a human-readable label. */
  onProgress?: (progress: number, message: string) => void;
}

export interface ImageTo3DResult {
  /** Object URL for the generated GLB blob (revoke with `revokeModelUrl`). */
  modelUrl: string;
  success: boolean;
  error?: string;
}

export interface SpaceStatus {
  available: boolean;
  queuePosition?: number;
}

// ── Main entry point ────────────────────────────────────────────────────

/**
 * Convert a user-uploaded image to a GLB 3D model via a Gradio-based
 * Hugging Face Space (defaults to TripoSR).
 */
export async function convertImageTo3D(
  imageFile: File,
  options?: ImageTo3DOptions,
): Promise<ImageTo3DResult> {
  const spaceUrl = (options?.spaceUrl ?? DEFAULT_SPACE_URL).replace(/\/+$/, '');
  const timeout = options?.timeout ?? DEFAULT_TIMEOUT_MS;
  const onProgress = options?.onProgress;

  try {
    // 1. Upload ----------------------------------------------------------------
    onProgress?.(0, 'Uploading image…');
    const fileRef = await uploadToGradio(spaceUrl, imageFile);

    // 2. Predict ---------------------------------------------------------------
    onProgress?.(25, 'Processing image…');
    const glbBlob = await predict(spaceUrl, fileRef, timeout, onProgress);

    // 3. Create a blob URL so Three.js can load it directly --------------------
    onProgress?.(90, 'Preparing model…');
    const modelUrl = URL.createObjectURL(glbBlob);

    onProgress?.(100, 'Complete!');
    return { modelUrl, success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { modelUrl: '', success: false, error: message };
  }
}

// ── Helpers ─────────────────────────────────────────────────────────────

/**
 * Upload a file to the Gradio `/upload` endpoint.
 * Returns the server-side file path reference needed for prediction.
 */
async function uploadToGradio(spaceUrl: string, file: File): Promise<string> {
  const form = new FormData();
  form.append('files', file, file.name);

  const res = await fetch(`${spaceUrl}/upload`, {
    method: 'POST',
    body: form,
  });

  if (!res.ok) {
    throw new Error(`Upload failed (HTTP ${res.status}): ${await res.text()}`);
  }

  // Gradio returns an array of uploaded file paths, e.g. ["/tmp/xyz/image.png"]
  const paths: string[] = await res.json();
  if (!Array.isArray(paths) || paths.length === 0) {
    throw new Error('Upload returned no file references');
  }
  return paths[0];
}

/**
 * Call the Gradio `/api/predict` (or `/queue/join` + `/queue/data`) endpoint,
 * wait for the GLB file reference, download it, and return it as a Blob.
 *
 * Gradio spaces can respond in two ways:
 *   A) Synchronous — `/api/predict` returns the result directly.
 *   B) Queue-based — you POST to `/queue/join`, receive a `hash`, then poll
 *      `/queue/data` (SSE stream) until the result arrives.
 *
 * We attempt (A) first; if the space returns a 503 queue-required response we
 * fall back to (B).
 */
async function predict(
  spaceUrl: string,
  fileRef: string,
  timeout: number,
  onProgress?: (progress: number, message: string) => void,
): Promise<Blob> {
  // The TripoSR space expects:
  //   fn_index 0  → preprocess (image) → processed image
  //   fn_index 1  → generate  (image, mc_resolution, ...) → GLB file
  // We call fn_index 1 directly with sensible defaults.
  const payload = {
    data: [
      { path: fileRef, meta: { _type: 'gradio.FileData' } }, // image
      256,  // foreground ratio — keep object centred
      0.5,  // Marching-cubes resolution (lower = faster)
    ],
    fn_index: 1,
    session_hash: crypto.randomUUID(),
  };

  // ── Attempt synchronous predict first ──────────────────────────────
  const syncRes = await fetchWithTimeout(`${spaceUrl}/api/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }, timeout);

  if (syncRes.ok) {
    onProgress?.(50, 'Generating 3D model…');
    return await extractGlbFromResponse(spaceUrl, syncRes);
  }

  // ── Fall back to queue-based prediction ────────────────────────────
  if (syncRes.status === 503 || syncRes.status === 409) {
    return await predictViaQueue(spaceUrl, payload, timeout, onProgress);
  }

  throw new Error(
    `Prediction request failed (HTTP ${syncRes.status}): ${await syncRes.text()}`,
  );
}

/**
 * Queue-based Gradio flow: POST `/queue/join`, then stream `/queue/data`.
 */
async function predictViaQueue(
  spaceUrl: string,
  payload: Record<string, unknown>,
  timeout: number,
  onProgress?: (progress: number, message: string) => void,
): Promise<Blob> {
  // 1. Join the queue
  const joinRes = await fetchWithTimeout(`${spaceUrl}/queue/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }, timeout);

  if (!joinRes.ok) {
    throw new Error(`Queue join failed (HTTP ${joinRes.status})`);
  }

  const { hash } = (await joinRes.json()) as { hash: string };

  onProgress?.(50, 'Generating 3D model…');

  // 2. Poll /queue/data via SSE
  const deadline = Date.now() + timeout;
  const dataUrl = `${spaceUrl}/queue/data?session_hash=${encodeURIComponent(
    payload.session_hash as string,
  )}`;

  while (Date.now() < deadline) {
    const eventRes = await fetchWithTimeout(dataUrl, {}, Math.max(deadline - Date.now(), 5000));

    if (!eventRes.ok) {
      // Retry after a short delay
      await sleep(POLL_INTERVAL_MS);
      continue;
    }

    const text = await eventRes.text();
    const completed = parseSSEForCompletion(text, hash);
    if (completed) {
      onProgress?.(75, 'Downloading model…');
      return await downloadGlb(spaceUrl, completed);
    }

    await sleep(POLL_INTERVAL_MS);
  }

  throw new Error('Timed out waiting for model generation');
}

/**
 * Parse SSE text for a `process_completed` event and extract the GLB file path.
 */
function parseSSEForCompletion(
  sseText: string,
  _hash: string,
): string | null {
  // SSE events look like:  data: {"msg":"process_completed","output":{...}}
  for (const line of sseText.split('\n')) {
    if (!line.startsWith('data:')) continue;
    try {
      const data = JSON.parse(line.slice(5).trim()) as {
        msg?: string;
        output?: { data?: unknown[] };
      };
      if (data.msg === 'process_completed' && data.output?.data) {
        return extractFilePathFromData(data.output.data);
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
  name?: string;
}

interface GradioSyncResponse {
  data?: unknown[];
}

/**
 * Extract the GLB Blob from a synchronous `/api/predict` JSON response.
 */
async function extractGlbFromResponse(
  spaceUrl: string,
  response: Response,
): Promise<Blob> {
  const json = (await response.json()) as GradioSyncResponse;
  if (!json.data) throw new Error('Prediction returned no data');

  const filePath = extractFilePathFromData(json.data);
  if (!filePath) throw new Error('No GLB file reference in prediction output');
  return await downloadGlb(spaceUrl, filePath);
}

/**
 * Walk the `data` array returned by Gradio and find the first entry that looks
 * like a file reference (object with `path` or `url`, or a string ending in
 * `.glb` / `.obj`).
 */
function extractFilePathFromData(data: unknown[]): string | null {
  for (const item of data) {
    const path = extractPathFromItem(item);
    if (path) return path;
  }
  return null;
}

function extractPathFromItem(item: unknown): string | null {
  if (typeof item === 'string' && /\.(glb|obj|gltf)$/i.test(item)) {
    return item;
  }
  if (item && typeof item === 'object') {
    const obj = item as GradioFileValue;
    if (obj.url) return obj.url;
    if (obj.path) return obj.path;
    // Gradio may also nest under value.url / value.path
    if ('value' in obj) return extractPathFromItem((obj as Record<string, unknown>).value);
  }
  return null;
}

/**
 * Download a GLB file from the space, returning it as a Blob.
 * `pathOrUrl` may be:
 *   - An absolute URL (https://…)
 *   - A server-relative path (/file=/tmp/…)
 *   - A bare path (/tmp/…) — we prefix with /file=
 */
async function downloadGlb(spaceUrl: string, pathOrUrl: string): Promise<Blob> {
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
    throw new Error(`Failed to download model (HTTP ${res.status})`);
  }
  return await res.blob();
}

// ── Space availability check ────────────────────────────────────────────

/**
 * Check whether the target HF Space is online and how busy it is.
 */
export async function checkSpaceStatus(
  spaceUrl?: string,
): Promise<SpaceStatus> {
  const base = (spaceUrl ?? DEFAULT_SPACE_URL).replace(/\/+$/, '');
  try {
    const res = await fetchWithTimeout(`${base}/api/predict`, {
      method: 'HEAD',
    }, 10_000);

    // 200 or 405 means the server is up
    if (res.ok || res.status === 405) {
      return { available: true };
    }
    if (res.status === 503) {
      return { available: false, queuePosition: undefined };
    }
    return { available: false };
  } catch {
    return { available: false };
  }
}

// ── Blob URL cleanup ────────────────────────────────────────────────────

/**
 * Revoke a previously created object URL to free memory.
 */
export function revokeModelUrl(url: string): void {
  URL.revokeObjectURL(url);
}

// ── Utilities ───────────────────────────────────────────────────────────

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
