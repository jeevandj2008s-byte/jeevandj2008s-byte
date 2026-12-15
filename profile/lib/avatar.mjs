import sharp from 'sharp';

/**
 * Reads avatar.jpg, crops to the face/head region, resizes to 40x40,
 * and returns a 40x40 matrix of shade indices (0 = background, 1..6 = face shades).
 */
export async function buildAvatarGrid(imagePath, gridSize = 40) {
  const image = sharp(imagePath);
  const meta = await image.metadata();
  const minDim = Math.min(meta.width || 400, meta.height || 400);

  // Crop square biased slightly toward the top so the head/face is centered
  const cropSize = Math.floor(minDim * 0.92);
  const left = Math.max(0, Math.floor(((meta.width || minDim) - cropSize) / 2));
  const top = Math.max(0, Math.floor(((meta.height || minDim) - cropSize) * 0.15));

  const { data } = await image
    .extract({ left, top, width: cropSize, height: cropSize })
    .resize(gridSize, gridSize, { kernel: sharp.kernel.nearest })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Sample top-left corner as background color
  const bgR = data[0];
  const bgG = data[1];
  const bgB = data[2];

  const grid = [];
  for (let y = 0; y < gridSize; y++) {
    const row = [];
    for (let x = 0; x < gridSize; x++) {
      const idx = (y * gridSize + x) * 3;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
      if (dist < 28) {
        row.push(0); // empty background square
        continue;
      }

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      // Map luminance 0..255 to shade 6..1 (darkest = 6, lightest = 1)
      const norm = 1 - Math.min(1, Math.max(0, lum / 255));
      const shade = Math.min(6, Math.max(1, Math.round(norm * 5) + 1));
      row.push(shade);
    }
    grid.push(row);
  }

  return grid;
}
