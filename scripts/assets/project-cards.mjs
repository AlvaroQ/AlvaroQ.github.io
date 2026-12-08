// Card-only alpha derivatives. Originals remain the modal screenshots.
// Run: node scripts/assets/project-cards.mjs (manual, not part of the build).
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const assets = new URL('../../src/assets/projects/', import.meta.url);
const clamp = (v) => Math.max(0, Math.min(1, v));

// Signed distance to the measured rounded phone bounds. A one-pixel transition
// retains antialiasing without retaining the brown backdrop/shadow. Never key UI black.
function roundedAlpha(x, y, left, top, right, bottom, radius) {
  const dx = Math.max(left + radius - x, 0, x - (right - radius));
  const dy = Math.max(top + radius - y, 0, y - (bottom - radius));
  return clamp(radius - Math.hypot(dx, dy) + 0.5);
}

async function generate(source, output, width, height, mask) {
  const { data, info } = await sharp(fileURLToPath(new URL(source, assets))).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== width || info.height !== height) throw new Error(`${source}: source dimensions changed; remeasure mask`);
  const alpha = mask(data, width, height);
  for (let i = 0; i < alpha.length; i++) data[i * 4 + 3] = alpha[i];
  await sharp(data, { raw: { width, height, channels: 4 } }).webp({ lossless: true }).toFile(fileURLToPath(new URL(output, assets)));
  console.log(`${output}: ${width}×${height}, lossless RGBA`);
}

await generate('lotto-scan-cover.webp', 'lotto-scan-card.webp', 1920, 1200, (_data, width, height) => {
  // Pixel scans: camera starts x391, ends x876; confirmation x1043..1528.
  // Top y62, bottom y1101; corner arcs are 44 px. Exterior/centre gap is discarded.
  const alpha = Buffer.alloc(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    alpha[y * width + x] = Math.round(255 * Math.max(
      roundedAlpha(x, y, 391, 62, 877, 1102, 44),
      roundedAlpha(x, y, 1043, 62, 1529, 1102, 44),
    ));
  }
  return alpha;
});

