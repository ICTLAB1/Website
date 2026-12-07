// Rebuilds Adobe product tiles from the official lockups supplied by the business
// (Adobe-Product-Logos zip). Usage: node scripts/apply-adobe-lockups.mjs <lockup-dir-CC> <lockup-dir-Acrobat>
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
const [cc, acro] = process.argv.slice(2);
const MAP = {
  "logo-adobe-acrobat-pro": [acro, "Adobe_Acrobat_Pro_lockup_stacked.png"],
  "adobe-acrobat-standard": [acro, "Adobe_Acrobat_Standard_lockup_stacked.png"],
  "adobe-acrobat-studio": [acro, "Adobe_Acrobat_Studio_lockup_stacked.png"],
  "adobe-after-effects": [cc, "Adobe_After_Effects_lockup_stacked.png"],
  "adobe-animate": [cc, "Adobe_Animate_lockup_stacked.png"],
  "adobe-audition": [cc, "Adobe_Audition_lockup_stacked.png"],
  "logo-adobe-creative-cloud-teams": [cc, "Adobe_Creative_Cloud_lockup_stacked.png"],
  "adobe-dreamweaver": [cc, "Adobe_Dreamweaver_lockup_stacked.png"],
  "adobe-express": [cc, "Adobe_Express_lockup_stacked.png"],
  "adobe-firefly-premium": [cc, "Adobe_Firefly_lockup_stacked.png"],
  "adobe-firefly-pro": [cc, "Adobe_Firefly_lockup_stacked.png"],
  "adobe-firefly-pro-plus": [cc, "Adobe_Firefly_lockup_stacked.png"],
  "logo-adobe-illustrator": [cc, "Adobe_Illustrator_lockup_stacked.png"],
  "adobe-indesign": [cc, "Adobe_InDesign_lockup_stacked.png"],
  "adobe-lightroom": [cc, "Adobe_Lightroom_lockup_stacked.png"],
  "logo-adobe-photoshop": [cc, "Adobe_Photoshop_lockup_stacked.png"],
  "logo-adobe-premiere-pro": [cc, "Adobe_Premiere_lockup_stacked.png"],
  "adobe-stock-10-assets": [cc, "Adobe_Stock_lockup_stacked.png"],
  "adobe-substance-3d-collection": [cc, "Adobe_Substance_3D_lockup_stacked.png"],
};
const SIZE = 800, BOX = 700;
for (const [tile, [dir, file]] of Object.entries(MAP)) {
  const src = path.join(dir, file);
  if (!fs.existsSync(src)) { console.log("MISSING", file); continue; }
  const logo = await sharp(src).trim().resize(BOX, BOX, { fit: "inside" }).toBuffer();
  await sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: "#ffffff" } })
    .composite([{ input: logo, gravity: "centre" }])
    .webp({ quality: 92 }).toFile(`public/products/tiles/${tile}.webp`);
  console.log("ok", tile);
}
