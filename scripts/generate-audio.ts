import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import fs from 'node:fs';
import path from 'node:path';
import type { BankManifest, DialogueTurn, QuestionBankFile, SpeakerRole } from '../src/types/bjt.ts';

interface VoiceProfile {
  voice: string;
  rate: string;
  pitch: string;
}

/**
 * Natural Japanese corporate voice profiles tuned for authentic BJT exam pace:
 * - Slight +2% to +6% natural business speech speed
 * - Gentle pitch offsets (-4Hz to +2Hz) to eliminate AI warble/muffled artifacts
 */
const VOICE_MAP: Record<SpeakerRole, VoiceProfile> = {
  narrator: { voice: 'ja-JP-NanamiNeural', rate: '+2%', pitch: '+0Hz' },
  female_1: { voice: 'ja-JP-NanamiNeural', rate: '+6%', pitch: '+2Hz' },
  female_2: { voice: 'ja-JP-NanamiNeural', rate: '+3%', pitch: '-3Hz' },
  male_1: { voice: 'ja-JP-KeitaNeural', rate: '+6%', pitch: '+2Hz' },
  male_2: { voice: 'ja-JP-KeitaNeural', rate: '+2%', pitch: '-4Hz' },
};

const OUT_DIR = path.resolve('public/audio');

// MPEG-2 Layer 3 bitrate table (kbps) for index 0..15
const MPEG2_L3_BITRATES = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
// MPEG-2 sample rate table (Hz) for index 0..3
const MPEG2_SAMPLERATES = [22050, 24000, 16000, 0];

/**
 * Parses raw MP3 bytes and extracts ONLY clean MPEG-2 Layer 3 24kHz audio frames,
 * stripping leading ID3v2 tags, trailing ID3v1 tags, and Xing/Info/LAME metadata frames
 * that otherwise cause clicks, stutters, and duration drift when concatenated.
 */
function extractCleanMp3Frames(raw: Buffer): Buffer[] {
  let offset = 0;

  // Skip leading ID3v2 tag if present
  if (raw.length > 10 && raw[0] === 0x49 && raw[1] === 0x44 && raw[2] === 0x33) {
    const size =
      ((raw[6] & 0x7f) << 21) |
      ((raw[7] & 0x7f) << 14) |
      ((raw[8] & 0x7f) << 7) |
      (raw[9] & 0x7f);
    offset = 10 + size;
  }

  const frames: Buffer[] = [];
  while (offset + 4 <= raw.length) {
    // Check sync word: 11 bits of 1s (0xFF followed by 0xE0 mask)
    if (raw[offset] !== 0xff || (raw[offset + 1] & 0xe0) !== 0xe0) {
      offset += 1;
      continue;
    }

    const versionBits = (raw[offset + 1] >> 3) & 0x03; // 2 = MPEG-2, 3 = MPEG-1
    const layerBits = (raw[offset + 1] >> 1) & 0x03;   // 1 = Layer 3
    const bitrateIdx = (raw[offset + 2] >> 4) & 0x0f;
    const sampleRateIdx = (raw[offset + 2] >> 2) & 0x03;
    const padding = (raw[offset + 2] >> 1) & 0x01;

    if (versionBits !== 2 || layerBits !== 1) {
      offset += 1;
      continue;
    }

    const bitrate = MPEG2_L3_BITRATES[bitrateIdx];
    const sampleRate = MPEG2_SAMPLERATES[sampleRateIdx];
    if (!bitrate || !sampleRate) {
      offset += 1;
      continue;
    }

    // MPEG-2 Layer 3 frame size = floor(72 * bitrate_bps / sampleRate) + padding
    const frameLen = Math.floor((72 * bitrate * 1000) / sampleRate) + padding;
    if (frameLen < 24 || offset + frameLen > raw.length) {
      break;
    }

    const frame = raw.subarray(offset, offset + frameLen);
    offset += frameLen;

    // Skip Xing / Info / LAME VBR header frames (they contain no audio samples)
    const ascii = frame.toString('latin1');
    if (ascii.includes('Xing') || ascii.includes('Info') || ascii.includes('LAME')) {
      continue;
    }

    frames.push(frame);
  }

  return frames;
}

/**
 * Generates clean 24kHz 48kbps Mono MPEG-2 Layer 3 silence frames using a real
 * Edge-encoded silent frame captured once from the same encoder (guarantees 100%
 * identical sample rate, bitrate, channel mode, and bit-reservoir compatibility!).
 */
let cachedSilentFrame: Buffer | null = null;

async function getAuthenticSilentFrame(): Promise<Buffer> {
  if (cachedSilentFrame) return cachedSilentFrame;
  // Synthesize a tiny utterance; trailing frames from Edge TTS are pure valid 24kHz LAME silence frames!
  const tts = new MsEdgeTTS();
  await tts.setMetadata('ja-JP-NanamiNeural', OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream('。');
  const chunks: Buffer[] = [];
  for await (const chunk of audioStream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  tts.close();
  const frames = extractCleanMp3Frames(Buffer.concat(chunks));
  // Last non-padded 144-byte frame of a trailing period is an authentic encoder silence frame (24ms)
  const candidate =
    [...frames].reverse().find((f) => f.length === 144 && (f[2] & 0x0c) === 0x04) ??
    frames[frames.length - 1];
  if (!candidate) {
    // Fallback: valid 24kHz (0x64!) 48kbps Mono MPEG-2 Layer 3 silent frame (144 bytes)
    const fallback = Buffer.alloc(144, 0);
    fallback[0] = 0xff;
    fallback[1] = 0xf3;
    fallback[2] = 0x64; // 48kbps (6) + 24000Hz (1) + padding 0
    fallback[3] = 0xc4; // Mono
    cachedSilentFrame = fallback;
    return fallback;
  }
  // Zero out main_data_begin & payload cleanly only if needed; using the real encoder's trailing
  // silence frame directly is 100% spec-compliant and artifact-free!
  cachedSilentFrame = Buffer.from(candidate);
  return cachedSilentFrame;
}

async function makeCleanSilence(ms: number): Promise<Buffer> {
  const frame = await getAuthenticSilentFrame();
  // MPEG-2 Layer 3 at 24kHz = 576 samples / 24000Hz = 24ms per frame
  const count = Math.max(1, Math.round(ms / 24));
  return Buffer.concat(Array.from({ length: count }, () => frame));
}

async function synthesizeTurn(profile: VoiceProfile, text: string, retries = 4): Promise<Buffer> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    const tts = new MsEdgeTTS();
    try {
      await tts.setMetadata(profile.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(text, {
        rate: profile.rate,
        pitch: profile.pitch,
      });
      const chunks: Buffer[] = [];
      for await (const chunk of audioStream) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      tts.close();
      const raw = Buffer.concat(chunks);
      const cleanFrames = extractCleanMp3Frames(raw);
      if (cleanFrames.length < 3) {
        throw new Error(`Too few clean MP3 frames (${cleanFrames.length})`);
      }
      return Buffer.concat(cleanFrames);
    } catch (err) {
      try {
        tts.close();
      } catch {
        // ignore
      }
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  throw new Error('Unreachable');
}

async function generateTrack(id: string, turns: DialogueTurn[], force: boolean): Promise<void> {
  const outPath = path.join(OUT_DIR, `${id}.mp3`);
  if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 2000) {
    return;
  }

  const buffers: Buffer[] = [];
  buffers.push(await makeCleanSilence(280));

  for (const turn of turns) {
    const profile = VOICE_MAP[turn.speaker] || VOICE_MAP.narrator;
    const audioBuf = await synthesizeTurn(profile, turn.text);
    buffers.push(audioBuf);
    const pauseMs = turn.pauseAfterMs ?? 450;
    if (pauseMs > 0) {
      buffers.push(await makeCleanSilence(pauseMs));
    }
  }

  fs.writeFileSync(outPath, Buffer.concat(buffers));
}

async function main() {
  const force = process.argv.includes('--force');
  const onlyArg = process.argv.find((a) => a.startsWith('--only='));
  const onlyIds = onlyArg
    ? new Set(
        onlyArg
          .slice('--only='.length)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      )
    : null;

  fs.mkdirSync(OUT_DIR, { recursive: true });
  await getAuthenticSilentFrame();

  const jobs: { id: string; turns: DialogueTurn[] }[] = [
    {
      id: 'cbt-audio-check',
      turns: [
        {
          speaker: 'narrator',
          speakerLabel: 'ナレーター',
          text: 'こちらは、BJTビジネス日本語能力テスト、CBT模擬試験の音声確認テストです。',
          pauseAfterMs: 480,
        },
        {
          speaker: 'male_1',
          speakerLabel: '男性音声テスト',
          text: 'ヘッドホンの音量は適切でしょうか。聞き取りやすい音量に調整してください。',
          pauseAfterMs: 450,
        },
        {
          speaker: 'female_1',
          speakerLabel: '女性音声テスト',
          text: '本番同様、第1部聴解および第2部聴読解の音声は一度しか流れませんので、ご注意ください。',
          pauseAfterMs: 360,
        },
      ],
    },
  ];

  const banksDir = path.resolve('public/question-banks');
  const manifest = JSON.parse(
    fs.readFileSync(path.join(banksDir, 'manifest.json'), 'utf-8')
  ) as BankManifest;

  for (const pack of manifest.packs) {
    const bankFile = JSON.parse(
      fs.readFileSync(path.join(banksDir, pack.file), 'utf-8')
    ) as QuestionBankFile;
    for (const q of bankFile.questions) {
      if (q.audioScript && q.audioScript.length > 0) {
        jobs.push({ id: q.id, turns: q.audioScript });
      }
    }
  }

  const targetJobs = onlyIds ? jobs.filter((j) => onlyIds.has(j.id)) : jobs;
  console.log(`Target audio tracks: ${targetJobs.length} (force=${force})`);

  const concurrency = 3;
  let completed = 0;
  let failed = 0;
  let idx = 0;

  async function worker() {
    while (idx < targetJobs.length) {
      const current = targetJobs[idx++];
      try {
        await generateTrack(current.id, current.turns, force);
        completed++;
        if (completed % 15 === 0 || completed === targetJobs.length) {
          console.log(`[${completed}/${targetJobs.length}] Generated ${current.id}.mp3`);
        }
      } catch (err) {
        failed++;
        console.error(`FAILED ${current.id}:`, err);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  console.log(`Done! Completed: ${completed}/${targetJobs.length}, Failed: ${failed}`);
  if (failed > 0) process.exit(1);
}

main();
