import React, { useEffect, useRef, useState } from 'react';
import { Repeat, Square, Volume2 } from 'lucide-react';
import type { DialogueTurn, SpeakerRole } from '../types/bjt';

interface ShadowingTranscriptProps {
  turns: DialogueTurn[];
  title?: string;
}

const TURN_PROSODY: Record<SpeakerRole, { pitch: number; rateMul: number; preferMale: boolean }> = {
  narrator: { pitch: 1.0, rateMul: 0.98, preferMale: false },
  female_1: { pitch: 1.08, rateMul: 1.02, preferMale: false },
  female_2: { pitch: 0.94, rateMul: 0.98, preferMale: false },
  male_1: { pitch: 0.88, rateMul: 1.02, preferMale: true },
  male_2: { pitch: 0.78, rateMul: 0.96, preferMale: true },
};

function pickVoice(role: SpeakerRole): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null;
  const jaVoices = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('ja'));
  if (jaVoices.length === 0) return null;
  const pref = TURN_PROSODY[role] ?? TURN_PROSODY.narrator;
  const maleHints = ['otoya', 'keita', 'ichiro', 'daichi', 'hattori', 'male', '男'];
  const femaleHints = ['kyoko', 'nanami', 'haruka', 'ayumi', 'sayaka', 'female', '女'];
  const hints = pref.preferMale ? maleHints : femaleHints;
  return (
    jaVoices.find((v) => hints.some((h) => v.name.toLowerCase().includes(h))) ??
    (pref.preferMale && jaVoices.length > 1 ? jaVoices[1] : jaVoices[0])
  );
}

export const ShadowingTranscript: React.FC<ShadowingTranscriptProps> = ({
  turns,
  title = '音声スクリプト（点击任意一句即可逐句点读精听 / Shadowing）',
}) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [rate, setRate] = useState<number>(1.0);
  const [loop, setLoop] = useState<boolean>(false);
  const tokenRef = useRef(0);
  const loopRef = useRef(loop);
  const rateRef = useRef(rate);

  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);

  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);

  const stopSpeaking = () => {
    tokenRef.current += 1;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setActiveIdx(null);
  };

  useEffect(() => {
    return () => {
      tokenRef.current += 1;
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [turns]);

  const speakTurn = (idx: number) => {
    if (!('speechSynthesis' in window)) return;
    if (activeIdx === idx) {
      stopSpeaking();
      return;
    }

    stopSpeaking();
    const myToken = tokenRef.current;
    setActiveIdx(idx);

    const playOnce = () => {
      if (tokenRef.current !== myToken) return;
      const turn = turns[idx];
      if (!turn) return;
      const prof = TURN_PROSODY[turn.speaker] ?? TURN_PROSODY.narrator;
      const utter = new SpeechSynthesisUtterance(turn.text);
      utter.lang = 'ja-JP';
      utter.pitch = prof.pitch;
      utter.rate = Math.min(1.5, Math.max(0.7, rateRef.current * prof.rateMul));
      const voice = pickVoice(turn.speaker);
      if (voice) utter.voice = voice;

      utter.onend = () => {
        if (tokenRef.current !== myToken) return;
        if (loopRef.current) {
          window.setTimeout(playOnce, 550);
        } else {
          setActiveIdx(null);
        }
      };
      utter.onerror = () => {
        if (tokenRef.current === myToken) setActiveIdx(null);
      };
      window.speechSynthesis.speak(utter);
    };

    playOnce();
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-[#1B365D] flex items-center gap-1.5">
          <Volume2 className="h-3.5 w-3.5" />
          <span>{title}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLoop((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
              loop
                ? 'border-[#1B365D] bg-[#1B365D] text-white'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100'
            }`}
            title="开启后点击单句将自动循环播放，方便跟读"
          >
            <Repeat className="h-3 w-3" />
            <span>{loop ? '单句循环：开' : '单句循环'}</span>
          </button>
          <div className="flex items-center rounded-md border border-slate-200 bg-white p-0.5 text-[10.5px] font-bold">
            {[0.85, 1.0, 1.15].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRate(r)}
                className={`rounded px-1.5 py-0.5 transition cursor-pointer ${
                  rate === r ? 'bg-[#1B365D] text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r}x
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        {turns.map((t, idx) => {
          const isPlaying = activeIdx === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => speakTurn(idx)}
              className={`w-full rounded-lg border px-2.5 py-2 text-left text-xs leading-relaxed transition flex items-start gap-2.5 cursor-pointer ${
                isPlaying
                  ? 'border-[#1B365D] bg-indigo-50/90 text-slate-900 shadow-xs'
                  : 'border-transparent bg-white/80 hover:border-slate-200 hover:bg-white text-slate-800'
              }`}
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                  isPlaying
                    ? 'bg-[#C83E37] text-white'
                    : 'bg-[#1B365D]/10 text-[#1B365D]'
                }`}
              >
                {isPlaying ? (
                  <Square className="h-2.5 w-2.5 fill-current" />
                ) : (
                  <Volume2 className="h-3 w-3" />
                )}
              </span>
              <span className="font-bold text-slate-500 shrink-0 min-w-[78px]">
                {t.speakerLabel}：
              </span>
              <span className="flex-1">{t.text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
