// One-off script: synthesizes a short "ping" UI sound (two-tone bell with
// exponential decay) as a WAV file, rather than sourcing an external audio
// asset. Not part of the app's runtime code — run manually with
// `node scripts/gen-ping-sound.js` if the sound ever needs regenerating.
const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 44100;
const DURATION_SEC = 0.5;
const numSamples = Math.floor(SAMPLE_RATE * DURATION_SEC);

const samples = new Int16Array(numSamples);
for (let i = 0; i < numSamples; i++) {
  const t = i / SAMPLE_RATE;
  const envelope = Math.exp(-6 * t);
  // A perfect-fifth two-tone "ping" (A5 + E6) reads as a bright confirmation
  // chime rather than a single flat beep.
  const tone = Math.sin(2 * Math.PI * 880 * t) * 0.6 + Math.sin(2 * Math.PI * 1318.5 * t) * 0.4;
  samples[i] = Math.round(tone * envelope * 32767 * 0.5);
}

const dataSize = samples.length * 2;
const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + dataSize, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20); // PCM
header.writeUInt16LE(1, 22); // mono
header.writeUInt32LE(SAMPLE_RATE, 24);
header.writeUInt32LE(SAMPLE_RATE * 2, 28); // byte rate
header.writeUInt16LE(2, 32); // block align
header.writeUInt16LE(16, 34); // bits per sample
header.write('data', 36);
header.writeUInt32LE(dataSize, 40);

const out = path.join(__dirname, '..', 'assets', 'sounds', 'ping.wav');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.concat([header, Buffer.from(samples.buffer)]));
console.log('Wrote', out);
