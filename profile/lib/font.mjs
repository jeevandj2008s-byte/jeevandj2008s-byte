import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
const fontPath = require.resolve('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2');
let cachedFontBuffer = null;

async function getFontBuffer() {
  if (!cachedFontBuffer) {
    cachedFontBuffer = await fs.readFile(fontPath);
  }
  return cachedFontBuffer;
}

/**
 * Subset JetBrains Mono to only the unique characters present in `text`
 * and return a base64-encoded WOFF2 @font-face CSS rule.
 */
export async function buildSubsetFontFace(text) {
  const uniqueChars = [...new Set((text || ' ').split(''))].sort().join('');
  const fontBuffer = await getFontBuffer();
  const subsetBuffer = await subsetFont(fontBuffer, uniqueChars, {
    targetFormat: 'woff2',
  });
  const base64 = Buffer.from(subsetBuffer).toString('base64');
  return `@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 100 900;
  src: url('data:font/woff2;base64,${base64}') format('woff2');
}`;
}
