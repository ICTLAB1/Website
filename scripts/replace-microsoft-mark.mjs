#!/usr/bin/env node
/**
 * Replaces the four-square Microsoft mark that was drawn on the Microsoft product tiles with the official
 * artwork the business supplied (`public/products/microsoft.png`), leaving everything else on each tile -
 * the "Microsoft" label and the product name - exactly as it was.
 *
 *   node scripts/replace-microsoft-mark.mjs [--dry]
 *
 * A tile qualifies only if it has the drawn mark: a 354 x 354 px block of the four Microsoft colours. The
 * wide wordmark logos the business supplied for Microsoft 365 Business plans, the Windows 11 and Windows
 * Server artwork, and the "M" placeholders are not that block and are never touched. Safe to run twice: a
 * tile already carrying the official mark has no 354 px drawn block to find.
 */
import { readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const DIR = new URL("../public/products/tiles/", import.meta.url).pathname;
const LOGO = new URL("../public/products/microsoft.png", import.meta.url).pathname;
const DRY = process.argv.includes("--dry");
const SIZE = 354;
const COLOURS = [[242, 80, 34], [127, 186, 0], [0, 164, 239], [255, 185, 0]];
const near = (r, g, b, c) => Math.abs(r - c[0]) < 70 && Math.abs(g - c[1]) < 70 && Math.abs(b - c[2]) < 70;

const logo = await sharp(LOGO).resize(SIZE, SIZE, { kernel: "lanczos3" }).png().toBuffer();
let changed = 0;
for (const file of readdirSync(DIR).filter((name) => /\.webp$/i.test(name))) {
  const { data, info } = await sharp(DIR + file).flatten({ background: "#fff" }).raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H, channels: c } = info;
  let x0 = W, y0 = H, x1 = -1, y1 = -1, hits = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * c;
      if (COLOURS.some((col) => near(data[i], data[i + 1], data[i + 2], col))) {
        hits += 1;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  if (hits === 0 || bw !== SIZE || bh !== SIZE || hits / (bw * bh) < 0.9) continue;
  console.log(`${DRY ? "would replace" : "replace"} ${file} (${W}x${H}) at ${x0},${y0}`);
  changed += 1;
  if (DRY) continue;
  const white = await sharp({ create: { width: SIZE + 4, height: SIZE + 4, channels: 3, background: "#ffffff" } }).png().toBuffer();
  const out = await sharp(DIR + file)
    .flatten({ background: "#fff" })
    .composite([{ input: white, left: Math.max(0, x0 - 2), top: Math.max(0, y0 - 2) }, { input: logo, left: x0, top: y0 }])
    .webp({ quality: 92 })
    .toBuffer();
  writeFileSync(DIR + file, out);
}
console.log(`${changed} tile(s) ${DRY ? "would change" : "changed"}`);
