import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import fs from 'node:fs';
import path from 'node:path';
import type { BankManifest, DialogueTurn, QuestionBankFile, SpeakerRole } from '../src/types/bjt.ts';

interface VoiceProfile {
  voice: string;
  rate: string;
  pitch: string;
}

const VOICE_MAP: Record<SpeakerRole, VoiceProfile> = {
  narrator: { voice: 'ja-JP-NanamiNeural', rate: '+0%', pitch: '-3Hz' },
  female_1: { voice: 'ja-JP-NanamiNeural', rate: '+3%', pitch: '+5Hz' },
  male_1: { voice: 'ja-JP-KeitaNeural', rate: '+2%', pitch: '+4Hz' },
  female_2: { voice: 'ja-JP-NanamiNeural', rate: '-2%', pitch: '-9Hz' },
  male_2: { voice: 'ja-JP-KeitaNeural', rate: '-4%', pitch: '-10Hz' },
};

const OUT_DIR = path.resolve('public/audio');

/**
 * Strip leading ID3v2 tag (if any) so concatenated MP3 frames stay clean.
 */
function stripId3(buf: Buffer): Buffer {
  if (buf.length > 10 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    const size =
      ((buf[6] & 0x7f) << 21) |
      ((buf[7] & 0x7f) << 14) |
      ((buf[8] & 0x7f) << 7) |
      (buf[9] & 0x7f);
    return buf.subarray(10 + size);
  }
  return buf;
}

/**
 * Valid MPEG-2 Layer 3 24kHz 48kbps Mono silent frame (144 bytes = 24ms).
 * Header: 0xFF 0xF3 0x64 0xC4 -> Sync(11) MPEG2(10) Layer3(01) NoCRC(1),
 * Bitrate index 6 (48kbps), SampleRate index 0 (24000Hz), Padding 0, Mono (11).
 */
function makeSilenceMp3(ms: number): Buffer {
  const frameCount = Math.max(1, Math.round(ms / 24));
  const frameSize = 144;
  const singleFrame = Buffer.alloc(frameSize, 0);
  singleFrame[0] = 0xff;
  singleFrame[1] = 0xf3;
  singleFrame[2] = 0x60;
  singleFrame[3] = 0xc4;
  const frames: Buffer[] = [];
  for (let i = 0; i < frameCount; i++) {
    frames.push(singleFrame);
  }
  return Buffer.concat(frames);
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
      if (raw.length < 200) {
        throw new Error(`Audio buffer too small (${raw.length} bytes)`);
      }
      return stripId3(raw);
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

async function generateTrack(id: string, turns: DialogueTurn[]): Promise<void> {
  const outPath = path.join(OUT_DIR, `${id}.mp3`);
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 2000) {
    return;
  }

  const buffers: Buffer[] = [];
  buffers.push(makeSilenceMp3(300));

  for (const turn of turns) {
    const profile = VOICE_MAP[turn.speaker] || VOICE_MAP.narrator;
    const audioBuf = await synthesizeTurn(profile, turn.text);
    buffers.push(audioBuf);
    const pauseMs = turn.pauseAfterMs ?? 450;
    if (pauseMs > 0) {
      buffers.push(makeSilenceMp3(pauseMs));
    }
  }

  const finalBuf = Buffer.concat(buffers);
  fs.writeFileSync(outPath, finalBuf);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Clean up test file if present
  const testFile = path.join(OUT_DIR, '_test.mp3');
  if (fs.existsSync(testFile)) fs.unlinkSync(testFile);

  const jobs: { id: string; turns: DialogueTurn[] }[] = [
    {
      id: 'cbt-audio-check',
      turns: [
        {
          speaker: 'narrator',
          speakerLabel: 'ナレーター',
          text: 'こちらは、BJTビジネス日本語能力テスト、CBT模擬試験の音声確認テストです。',
          pauseAfterMs: 500,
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
          pauseAfterMs: 400,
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

  console.log(`Total audio tracks to ensure: ${jobs.length}`);

  const concurrency = 3;
  let completed = 0;
  let failed = 0;
  let idx = 0;

  async function worker() {
    while (idx < jobs.length) {
      const current = jobs[idx++];
      try {
        await generateTrack(current.id, current.turns);
        completed++;
        if (completed % 10 === 0 || completed === jobs.length) {
          console.log(`[${completed}/${jobs.length}] Generated ${current.id}.mp3`);
        }
      } catch (err) {
        failed++;
        console.error(`FAILED ${current.id}:`, err);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  console.log(`Done! Completed: ${completed}/${jobs.length}, Failed: ${failed}`);
  if (failed > 0) process.exit(1);
}

main();
