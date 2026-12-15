import fs from 'node:fs';
import path from 'node:path';

const BITRATES = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
const SAMPLERATES = [22050, 24000, 16000, 0];

function verifyFile(filePath) {
  const buf = fs.readFileSync(filePath);
  let offset = 0;
  let frameCount = 0;
  let lameFrames = 0;
  const sampleRatesSeen = new Set();

  while (offset < buf.length) {
    if (offset + 4 > buf.length) {
      return { ok: false, reason: `Trailing garbage ${buf.length - offset} bytes at ${offset}` };
    }
    if (buf[offset] !== 0xff || (buf[offset + 1] & 0xe0) !== 0xe0) {
      return {
        ok: false,
        reason: `Lost sync at byte ${offset} (0x${buf.subarray(offset, offset + 4).toString('hex')})`,
      };
    }
    const ver = (buf[offset + 1] >> 3) & 0x03;
    const layer = (buf[offset + 1] >> 1) & 0x03;
    const br = BITRATES[(buf[offset + 2] >> 4) & 0x0f];
    const sr = SAMPLERATES[(buf[offset + 2] >> 2) & 0x03];
    const pad = (buf[offset + 2] >> 1) & 0x01;
    if (ver !== 2 || layer !== 1 || !br || !sr) {
      return { ok: false, reason: `Invalid MPEG-2 L3 header at byte ${offset}` };
    }
    sampleRatesSeen.add(sr);
    const frameLen = Math.floor((72 * br * 1000) / sr) + pad;
    if (offset + frameLen > buf.length) {
      return { ok: false, reason: `Truncated frame at byte ${offset}` };
    }
    const ascii = buf.subarray(offset, offset + frameLen).toString('latin1');
    if (ascii.includes('Xing') || ascii.includes('Info') || ascii.includes('LAME')) {
      lameFrames++;
    }
    offset += frameLen;
    frameCount++;
  }

  if (sampleRatesSeen.size !== 1 || !sampleRatesSeen.has(24000)) {
    return { ok: false, reason: `Mixed/wrong sample rates: ${[...sampleRatesSeen].join(',')}` };
  }
  if (lameFrames > 0) {
    return { ok: false, reason: `Found ${lameFrames} mid-stream LAME/Xing/Info header frames` };
  }
  return { ok: true, frames: frameCount, durationSec: Number(((frameCount * 24) / 1000).toFixed(1)) };
}

const targetArg = process.argv[2];
const audioDir = path.resolve('public/audio');
const files = targetArg
  ? [targetArg]
  : fs.readdirSync(audioDir).filter((f) => f.endsWith('.mp3'));

let passed = 0;
let failed = 0;
for (const f of files) {
  const res = verifyFile(path.join(audioDir, f));
  if (res.ok) {
    passed++;
    if (targetArg) console.log(`PASS ${f}: ${res.frames} frames (${res.durationSec}s), 100% pure 24kHz!`);
  } else {
    failed++;
    console.error(`FAIL ${f}: ${res.reason}`);
  }
}

console.log(`MP3 Integrity Check: ${passed} passed, ${failed} failed (total ${files.length})`);
if (failed > 0) process.exit(1);
