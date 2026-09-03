// Regenerate PWA icons from public/favicon.svg:
//   node scripts/gen-pwa-icons.mjs
import sharp from 'sharp';
import { readFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'public', 'icons');
mkdirSync(dir, { recursive: true });
const svg = readFileSync(join(root, 'public', 'favicon.svg'));

for (const size of [192, 512]) {
  await sharp(svg, { density: 512 }).resize(size, size).png().toFile(join(dir, `icon-${size}.png`));
  console.log('wrote icon-' + size + '.png');
}

// Maskable: mark centered on solid bg with ~20% padding (safe zone)
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" fill="#0c615a"/><g transform="translate(102,102) scale(9.625)"><rect width="32" height="32" rx="8" fill="#0c615a"/><path d="M8 19V13.5L16 9l8 4.5V19h-5v-3.5h-6V19H8z" fill="#fff"/><rect x="12.5" y="15" width="2.2" height="4" fill="#0c615a"/><rect x="17.3" y="15" width="2.2" height="4" fill="#0c615a"/></g></svg>`;
await sharp(Buffer.from(maskable)).png().toFile(join(dir, 'maskable-512.png'));
console.log('wrote maskable-512.png');

// Apple touch icon (180px, flattened on brand bg)
await sharp(svg, { density: 512 })
  .resize(180, 180)
  .flatten({ background: '#0c615a' })
  .png()
  .toFile(join(root, 'public', 'apple-touch-icon.png'));
console.log('wrote apple-touch-icon.png');
