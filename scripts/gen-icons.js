// One-off script for Phase 9: derive all required icon sizes/variants from
// the single source icon the user provided (space-station.png, 2048x2048,
// opaque navy background + teal reticle mark). Not part of the app's
// runtime code — run manually with `node scripts/gen-icons.js` whenever the
// source icon changes.
const sharp = require('sharp');
const path = require('path');

const SRC = path.join(__dirname, '..', 'space-station.png');
const ASSETS = path.join(__dirname, '..', 'assets');

async function main() {
  const { data, info } = await sharp(SRC)
    .extract({ left: 0, top: 0, width: 1, height: 1 })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const [r, g, b] = data;
  const bgHex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  console.log('Sampled background color:', bgHex);

  // Main app icon (iOS + fallback): flat square, no transparency needed.
  await sharp(SRC).resize(1024, 1024).png().toFile(path.join(ASSETS, 'icon.png'));

  // Android adaptive icon: scale the whole square (background baked in) down
  // to the ~66% safe zone and center it on a transparent 1024x1024 canvas,
  // so mask shapes (circle/squircle/rounded-square) that crop outside the
  // safe zone only ever cut into the flat background color, never the ring.
  const fgArt = await sharp(SRC).resize(680, 680).png().toBuffer();
  await sharp({
    create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: fgArt, left: (1024 - 680) / 2, top: (1024 - 680) / 2 }])
    .png()
    .toFile(path.join(ASSETS, 'android-icon-foreground.png'));

  await sharp({
    create: { width: 1024, height: 1024, channels: 4, background: bgHex },
  })
    .png()
    .toFile(path.join(ASSETS, 'android-icon-background.png'));

  // Monochrome layer (Android 13+ themed icons): the ring shape as solid
  // white with alpha = thresholded luminance, same safe-zone placement as
  // the foreground. Built from raw pixels since sharp has no direct
  // grayscale-as-alpha composite op.
  const size = 680;
  const { data: lumaRaw } = await sharp(SRC)
    .resize(size, size)
    .greyscale()
    .normalize()
    .threshold(80)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    rgba[i * 4] = 255;
    rgba[i * 4 + 1] = 255;
    rgba[i * 4 + 2] = 255;
    rgba[i * 4 + 3] = lumaRaw[i];
  }
  const monoWhite = await sharp(rgba, { raw: { width: size, height: size, channels: 4 } })
    .png()
    .toBuffer();
  await sharp({
    create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: monoWhite, left: (1024 - size) / 2, top: (1024 - size) / 2 }])
    .png()
    .toFile(path.join(ASSETS, 'android-icon-monochrome.png'));

  // Favicon (web).
  await sharp(SRC).resize(48, 48).png().toFile(path.join(ASSETS, 'favicon.png'));

  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
