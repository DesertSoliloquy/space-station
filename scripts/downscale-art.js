// One-off script for Phase 9: halves the resolution of every landscape/
// portrait art asset actually used by the app (rings, equipment, suites,
// aliens, fidgewick — see app/*Art.ts for the exact require() list),
// preserving the exact aspect ratio every screen depends on
// (app/imageAspectRatio.ts). Source images ship at a fixed 2688x1792 /
// 1792x2688, which is far more resolution than any of the bounded card/
// thumbnail containers that display them ever need — decoding that many
// pixels repeatedly (many images on-screen at once, e.g. a 9-thumbnail
// "set" strip) is what exhausted Android's native image-decoder memory
// pool during a real play session. Halving cuts decoded memory per image
// to 25% while still being sharp at any realistic on-screen size. Not part
// of the app's runtime code — run manually with
// `node scripts/downscale-art.js` if source art is ever replaced.
const sharp = require('sharp');
const { execSync } = require('child_process');
const path = require('path');

const DIRS = ['assets/rings', 'assets/equipment', 'assets/suites', 'assets/aliens', 'assets/fidgewick'];

async function main() {
  const files = DIRS.flatMap((dir) =>
    execSync(`find ${dir} -iname "*_landscape.webp" -o -iname "*_portrait.webp"`)
      .toString()
      .trim()
      .split('\n')
      .filter(Boolean)
  );

  const fs = require('fs');
  let totalBefore = 0;
  let totalAfter = 0;
  for (const file of files) {
    // Read fully into a Buffer first (rather than passing the file path to
    // sharp) so the source file handle is closed before we write the
    // resized result back to the same path — sharp streaming a file open
    // for both read and write to the same path deadlocks/fails on Windows.
    const inputBuffer = fs.readFileSync(file);
    const before = inputBuffer.length;
    const meta = await sharp(inputBuffer).metadata();
    const buffer = await sharp(inputBuffer)
      .resize(Math.round(meta.width / 2), Math.round(meta.height / 2))
      .webp({ quality: 85 })
      .toBuffer();
    fs.writeFileSync(file, buffer);
    const after = buffer.length;
    totalBefore += before;
    totalAfter += after;
    console.log(`${file}: ${meta.width}x${meta.height} -> ${meta.width / 2}x${meta.height / 2} (${(before / 1024).toFixed(0)}KB -> ${(after / 1024).toFixed(0)}KB)`);
  }
  console.log(`\n${files.length} files. Total: ${(totalBefore / 1024 / 1024).toFixed(1)}MB -> ${(totalAfter / 1024 / 1024).toFixed(1)}MB`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
