import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outDir = path.join(__dirname, '..', 'public', 'models');

fs.mkdirSync(outDir, { recursive: true });

// Furniture definitions: dimensions in cm, converted to meters for GLB
const furniture = [
  { file: 'sofa.glb', w: 220, d: 90, h: 85, color: '#6B7280' },
  { file: 'armchair.glb', w: 80, d: 85, h: 90, color: '#6B7280' },
  { file: 'dining-table.glb', w: 160, d: 90, h: 75, color: '#92400E' },
  { file: 'coffee-table.glb', w: 120, d: 60, h: 45, color: '#92400E' },
  { file: 'queen-bed.glb', w: 160, d: 200, h: 50, color: '#E5E7EB' },
  { file: 'desk.glb', w: 140, d: 70, h: 75, color: '#92400E' },
  { file: 'bookshelf.glb', w: 80, d: 30, h: 180, color: '#92400E' },
  { file: 'wardrobe.glb', w: 120, d: 60, h: 200, color: '#D1D5DB' },
  { file: 'nightstand.glb', w: 45, d: 40, h: 55, color: '#92400E' },
  { file: 'tv-stand.glb', w: 150, d: 45, h: 50, color: '#1F2937' },
  // Seating
  { file: 'dining-chair.glb', w: 45, d: 45, h: 90, color: '#6B7280' },
  { file: 'bar-stool.glb', w: 40, d: 40, h: 75, color: '#6B7280' },
  { file: 'office-chair.glb', w: 65, d: 65, h: 110, color: '#374151' },
  { file: 'recliner.glb', w: 85, d: 90, h: 100, color: '#6B7280' },
  // Tables
  { file: 'side-table.glb', w: 50, d: 50, h: 55, color: '#92400E' },
  // Beds
  { file: 'single-bed.glb', w: 90, d: 200, h: 50, color: '#E5E7EB' },
  // Storage
  { file: 'shoe-rack.glb', w: 80, d: 30, h: 100, color: '#92400E' },
  // Bathroom
  { file: 'toilet.glb', w: 40, d: 65, h: 40, color: '#F3F4F6' },
  { file: 'bathtub.glb', w: 170, d: 75, h: 60, color: '#F3F4F6' },
  { file: 'shower-stall.glb', w: 90, d: 90, h: 200, color: '#E5E7EB' },
  { file: 'bathroom-sink.glb', w: 60, d: 45, h: 85, color: '#F3F4F6' },
  { file: 'vanity.glb', w: 90, d: 50, h: 85, color: '#D1D5DB' },
  // Kitchen
  { file: 'refrigerator.glb', w: 70, d: 70, h: 180, color: '#D1D5DB' },
  { file: 'stove.glb', w: 60, d: 60, h: 85, color: '#1F2937' },
  { file: 'dishwasher.glb', w: 60, d: 60, h: 85, color: '#D1D5DB' },
  { file: 'kitchen-sink.glb', w: 80, d: 55, h: 85, color: '#D1D5DB' },
  { file: 'kitchen-island.glb', w: 180, d: 90, h: 90, color: '#92400E' },
  // Lighting
  { file: 'floor-lamp.glb', w: 30, d: 30, h: 160, color: '#F59E0B' },
  { file: 'table-lamp.glb', w: 25, d: 25, h: 45, color: '#F59E0B' },
  { file: 'ceiling-light.glb', w: 50, d: 50, h: 20, color: '#F59E0B' },
  // Other
  { file: 'area-rug.glb', w: 200, d: 140, h: 1, color: '#8B5CF6' },
  { file: 'potted-plant.glb', w: 40, d: 40, h: 80, color: '#22C55E' },
  { file: 'tv-monitor.glb', w: 120, d: 10, h: 70, color: '#1F2937' },
  { file: 'washer.glb', w: 60, d: 60, h: 85, color: '#D1D5DB' },
  { file: 'dryer.glb', w: 60, d: 60, h: 85, color: '#D1D5DB' },
];

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return [r, g, b];
}

function createBoxGeometry(w, h, d) {
  const hw = w / 2, hd = d / 2;
  const positions = new Float32Array([
    // Front (+Z)
    -hw, 0, hd, hw, 0, hd, hw, h, hd, -hw, h, hd,
    // Back (-Z)
    hw, 0, -hd, -hw, 0, -hd, -hw, h, -hd, hw, h, -hd,
    // Top (+Y)
    -hw, h, hd, hw, h, hd, hw, h, -hd, -hw, h, -hd,
    // Bottom (-Y)
    -hw, 0, -hd, hw, 0, -hd, hw, 0, hd, -hw, 0, hd,
    // Right (+X)
    hw, 0, hd, hw, 0, -hd, hw, h, -hd, hw, h, hd,
    // Left (-X)
    -hw, 0, -hd, -hw, 0, hd, -hw, h, hd, -hw, h, -hd,
  ]);

  const normals = new Float32Array([
    0,0,1, 0,0,1, 0,0,1, 0,0,1,
    0,0,-1, 0,0,-1, 0,0,-1, 0,0,-1,
    0,1,0, 0,1,0, 0,1,0, 0,1,0,
    0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0,
    1,0,0, 1,0,0, 1,0,0, 1,0,0,
    -1,0,0, -1,0,0, -1,0,0, -1,0,0,
  ]);

  const indices = new Uint16Array([
    0,1,2, 0,2,3, 4,5,6, 4,6,7,
    8,9,10, 8,10,11, 12,13,14, 12,14,15,
    16,17,18, 16,18,19, 20,21,22, 20,22,23,
  ]);

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    minX = Math.min(minX, positions[i]);
    maxX = Math.max(maxX, positions[i]);
    minY = Math.min(minY, positions[i + 1]);
    maxY = Math.max(maxY, positions[i + 1]);
    minZ = Math.min(minZ, positions[i + 2]);
    maxZ = Math.max(maxZ, positions[i + 2]);
  }

  return { positions, normals, indices, min: [minX, minY, minZ], max: [maxX, maxY, maxZ] };
}

function buildGLB(widthCm, heightCm, depthCm, colorHex) {
  const w = widthCm / 100;
  const h = heightCm / 100;
  const d = depthCm / 100;
  const [r, g, b] = hexToRgb(colorHex);

  const geo = createBoxGeometry(w, h, d);

  const posBuf = Buffer.from(geo.positions.buffer);
  const normBuf = Buffer.from(geo.normals.buffer);
  const idxBuf = Buffer.from(geo.indices.buffer);

  const binLength = posBuf.length + normBuf.length + idxBuf.length;
  const binPadded = Math.ceil(binLength / 4) * 4;
  const binBuffer = Buffer.alloc(binPadded);
  posBuf.copy(binBuffer, 0);
  normBuf.copy(binBuffer, posBuf.length);
  idxBuf.copy(binBuffer, posBuf.length + normBuf.length);

  const gltfJson = {
    asset: { version: '2.0', generator: 'PlaceIt Placeholder Generator' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: 'FurniturePlaceholder' }],
    meshes: [{
      primitives: [{
        attributes: { POSITION: 0, NORMAL: 1 },
        indices: 2,
        material: 0,
      }],
    }],
    materials: [{
      pbrMetallicRoughness: {
        baseColorFactor: [r, g, b, 1.0],
        metallicFactor: 0.1,
        roughnessFactor: 0.8,
      },
    }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 24, type: 'VEC3', min: geo.min, max: geo.max },
      { bufferView: 1, componentType: 5126, count: 24, type: 'VEC3' },
      { bufferView: 2, componentType: 5123, count: 36, type: 'SCALAR' },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBuf.length, target: 34962 },
      { buffer: 0, byteOffset: posBuf.length, byteLength: normBuf.length, target: 34962 },
      { buffer: 0, byteOffset: posBuf.length + normBuf.length, byteLength: idxBuf.length, target: 34963 },
    ],
    buffers: [{ byteLength: binPadded }],
  };

  let jsonStr = JSON.stringify(gltfJson);
  while (jsonStr.length % 4 !== 0) jsonStr += ' ';
  const jsonBuffer = Buffer.from(jsonStr, 'utf8');

  const totalLength = 12 + 8 + jsonBuffer.length + 8 + binPadded;
  const glb = Buffer.alloc(totalLength);
  let offset = 0;

  glb.writeUInt32LE(0x46546C67, offset); offset += 4;
  glb.writeUInt32LE(2, offset); offset += 4;
  glb.writeUInt32LE(totalLength, offset); offset += 4;

  glb.writeUInt32LE(jsonBuffer.length, offset); offset += 4;
  glb.writeUInt32LE(0x4E4F534A, offset); offset += 4;
  jsonBuffer.copy(glb, offset); offset += jsonBuffer.length;

  glb.writeUInt32LE(binPadded, offset); offset += 4;
  glb.writeUInt32LE(0x004E4942, offset); offset += 4;
  binBuffer.copy(glb, offset);

  return glb;
}

for (const item of furniture) {
  const glb = buildGLB(item.w, item.h, item.d, item.color);
  const filePath = path.join(outDir, item.file);
  fs.writeFileSync(filePath, glb);
  console.log(`Generated ${item.file} (${glb.length} bytes)`);
}

console.log(`\nAll ${furniture.length} placeholder models generated in ${outDir}`);
