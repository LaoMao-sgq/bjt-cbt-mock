import React, { useEffect, useRef, useState } from 'react';
import { Volume2, Play, Pause, RotateCcw, Lock, Clock, FastForward, Smartphone } from 'lucide-react';
import type { DialogueTurn, SpeakerRole } from '../types/bjt';
import { isPortableMode, resolveAssetUrl } from '../utils/bankLoader';
import { playCbtChime } from '../utils/soundCue';

interface CbtAudioPlayerProps {
  questionId: string;
  audioUrl?: string;
  audioScript?: DialogueTurn[];
  /** True during authentic CBT Exam Mode: plays strictly ONCE, no pause/seek/replay */
  strictExam: boolean;
  /** Optional pre-read countdown before auto-playing in strict exam mode */
  preReadSeconds?: number;
  /** Callback when audio finishes playing */
  onAudioFinished?: () => void;
  /** Controlled externally if needed */
  autoStart?: boolean;
}

const SPEAKER_PROSODY: Record<SpeakerRole, { pitch: number; rateMul: number; preferMale: boolean }> = {
  narrator: { pitch: 1.0, rateMul: 0.98, preferMale: false },
  female_1: { pitch: 1.12, rateMul: 1.03, preferMale: false },
  female_2: { pitch: 0.92, rateMul: 0.96, preferMale: false },
  male_1: { pitch: 0.86, rateMul: 1.02, preferMale: true },
  male_2: { pitch: 0.72, rateMul: 0.94, preferMale: true },
};

function pickJapaneseVoice(
  voices: SpeechSynthesisVoice[],
  role: SpeakerRole
): SpeechSynthesisVoice | null {
  const jaVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ja'));
  if (jaVoices.length === 0) return null;
  const pref = SPEAKER_PROSODY[role] ?? SPEAKER_PROSODY.narrator;
  const maleHints = ['otoya', 'keita', 'ichiro', 'daichi', 'hattori', 'male', '男'];
  const femaleHints = ['kyoko', 'nanami', 'o-ren', 'haruka', 'ayumi', 'sayaka', 'female', '女'];

  const hints = pref.preferMale ? maleHints : femaleHints;
  const matched = jaVoices.find((v) =>
    hints.some((h) => v.name.toLowerCase().includes(h))
  );
  if (matched) return matched;
  return pref.preferMale && jaVoices.length > 1 ? jaVoices[1] : jaVoices[0];
}

export const CbtAudioPlayer: React.FC<CbtAudioPlayerProps> = ({
  questionId,
  audioUrl,
  audioScript,
  strictExam,
  preReadSeconds = 0,
  onAudioFinished,
  autoStart = true,
}) => {
  const portable = isPortableMode();
  const useTtsPrimary = portable || !audioUrl;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [phase, setPhase] = useState<'preread' | 'ready' | 'playing' | 'paused' | 'finished' | 'error'>('ready');
  const [countdown, setCountdown] = useState<number>(strictExam && preReadSeconds > 0 ? preReadSeconds : 0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.92);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [usingTts, setUsingTts] = useState(useTtsPrimary);
  const [ttsTurnIdx, setTtsTurnIdx] = useState(0);

  const hasStartedOnceRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const ttsCancelTokenRef = useRef(0);
  const ttsPauseTimeoutRef = useRef<number | null>(null);

  const stopTts = () => {
    ttsCancelTokenRef.current += 1;
    if (ttsPauseTimeoutRef.current) {
      window.clearTimeout(ttsPauseTimeoutRef.current);
      ttsPauseTimeoutRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const runMultiSpeakerTts = (startFromTurn = 0) => {
    if (!audioScript || audioScript.length === 0 || !('speechSynthesis' in window)) {
      setPhase('error');
      return;
    }
    stopTts();
    const myToken = ttsCancelTokenRef.current;
    setUsingTts(true);
    setPhase('playing');

    const voices = window.speechSynthesis.getVoices();
    let idx = startFromTurn;

    const speakNext = () => {
      if (ttsCancelTokenRef.current !== myToken) return;
      if (idx >= audioScript.length) {
        setTtsTurnIdx(audioScript.length);
        setPhase('finished');
        if (strictExam) playCbtChime('end');
        onAudioFinished?.();
        return;
      }

      const turn = audioScript[idx];
      setTtsTurnIdx(idx + 1);
      const prof = SPEAKER_PROSODY[turn.speaker] ?? SPEAKER_PROSODY.narrator;
      const utter = new SpeechSynthesisUtterance(turn.text);
      utter.lang = 'ja-JP';
      utter.volume = volume;
      utter.pitch = prof.pitch;
      utter.rate = Math.min(1.6, Math.max(0.65, (strictExam ? 1.0 : playbackRate) * prof.rateMul));

      const voice = pickJapaneseVoice(voices, turn.speaker);
      if (voice) utter.voice = voice;

      utter.onend = () => {
        if (ttsCancelTokenRef.current !== myToken) return;
        idx += 1;
        const pauseMs = turn.pauseAfterMs ?? 380;
        ttsPauseTimeoutRef.current = window.setTimeout(speakNext, pauseMs);
      };
      utter.onerror = () => {
        if (ttsCancelTokenRef.current !== myToken) return;
        idx += 1;
        ttsPauseTimeoutRef.current = window.setTimeout(speakNext, 250);
      };
      window.speechSynthesis.speak(utter);
    };

    speakNext();
  };

  const startPlayback = async () => {
    if (strictExam && hasStartedOnceRef.current) return;
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setCountdown(0);
    hasStartedOnceRef.current = true;

    if (strictExam) {
      playCbtChime('start');
      await new Promise((r) => setTimeout(r, 420));
    }

    if (useTtsPrimary) {
      runMultiSpeakerTts(0);
      return;
    }

    const audio = audioRef.current;
    if (!audio) {
      runMultiSpeakerTts(0);
      return;
    }

    try {
      audio.volume = volume;
      audio.playbackRate = strictExam ? 1.0 : playbackRate;
      await audio.play();
      setUsingTts(false);
      setPhase('playing');
    } catch {
      // Browser autoplay restriction -> allow user tap to start
      hasStartedOnceRef.current = false;
      setPhase('ready');
    }
  };

  // Reset state whenever questionId changes
  useEffect(() => {
    stopTts();
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    hasStartedOnceRef.current = false;
    setUsingTts(useTtsPrimary);
    setTtsTurnIdx(0);
    setCurrentTime(0);
    setDuration(0);

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      if (!useTtsPrimary && audioUrl) {
        audioRef.current.load();
      }
    }

    if (strictExam && autoStart) {
      if (preReadSeconds > 0) {
        setPhase('preread');
        setCountdown(preReadSeconds);
        let remaining = preReadSeconds;
        timerRef.current = window.setInterval(() => {
          remaining -= 1;
          setCountdown(remaining);
          if (remaining <= 0) {
            if (timerRef.current) window.clearInterval(timerRef.current);
            timerRef.current = null;
            startPlayback();
          }
        }, 1000);
      } else {
        setPhase('ready');
        const t = window.setTimeout(() => {
          startPlayback();
        }, 450);
        return () => window.clearTimeout(t);
      }
    } else {
      setPhase('ready');
      setCountdown(0);
    }

    return () => {
      stopTts();
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionId, strictExam]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (audioRef.current && !strictExam) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, strictExam]);

  const togglePlayPractice = () => {
    if (strictExam) return;
    if (usingTts || useTtsPrimary) {
      if (phase === 'playing') {
        stopTts();
        setPhase('paused');
      } else {
        const resumeIdx = phase === 'paused' && ttsTurnIdx > 0 ? ttsTurnIdx - 1 : 0;
        runMultiSpeakerTts(resumeIdx);
      }
      return;
    }

    const audio = audioRef.current;
    if (!audio) {
      runMultiSpeakerTts(0);
      return;
    }
    if (phase === 'playing') {
      audio.pause();
      setPhase('paused');
    } else {
      if (phase === 'finished') audio.currentTime = 0;
      audio.playbackRate = playbackRate;
      audio.play().then(() => setPhase('playing')).catch(() => runMultiSpeakerTts(0));
    }
  };

  const replayPractice = () => {
    if (strictExam) return;
    if (usingTts || useTtsPrimary) {
      runMultiSpeakerTts(0);
      return;
    }
    const audio = audioRef.current;
    if (!audio) {
      runMultiSpeakerTts(0);
      return;
    }
    audio.currentTime = 0;
    audio.playbackRate = playbackRate;
    audio.play().then(() => setPhase('playing')).catch(() => runMultiSpeakerTts(0));
  };

  const formatSec = (s: number) => {
    if (!Number.isFinite(s) || s < 0) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const totalTurns = audioScript?.length ?? 1;
  const progress = usingTts
    ? phase === 'finished'
      ? 100
      : Math.min(100, Math.round((ttsTurnIdx / totalTurns) * 100))
    : duration > 0
    ? Math.min(100, (currentTime / duration) * 100)
    : 0;

  return (
    <div
      className={`rounded-xl border p-4 shadow-sm transition-colors ${
        strictExam
          ? 'border-[#1B365D]/25 bg-[#F4F7FB]'
          : 'border-slate-200 bg-white'
      }`}
    >
      {!useTtsPrimary && audioUrl && (
        <audio
          ref={audioRef}
          src={resolveAssetUrl(audioUrl)}
          preload="auto"
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => {
            setPhase('finished');
            if (strictExam) playCbtChime('end');
            onAudioFinished?.();
          }}
          onError={() => {
            if (phase === 'playing') {
              runMultiSpeakerTts(0);
            }
          }}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {strictExam ? (
            phase === 'ready' ? (
              <button
                type="button"
                onClick={startPlayback}
                className="flex h-10 items-center gap-2 rounded-lg bg-[#1B365D] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#142947] cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                音声を再生開始
              </button>
            ) : phase === 'preread' ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700 font-bold text-sm">
                  {countdown}s
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                    <Clock className="h-3.5 w-3.5" />
                    資料の先読み時間（预读资料倒计时）
                  </div>
                  <div className="text-[11px] text-amber-700/80">
                    あと {countdown} 秒で音声が自動再生されます
                  </div>
                </div>
                <button
                  type="button"
                  onClick={startPlayback}
                  className="ml-1 flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-50 cursor-pointer"
                >
                  <FastForward className="h-3 w-3" />
                  今すぐ再生
                </button>
              </div>
            ) : phase === 'playing' ? (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1B365D] text-white">
                  <div className="flex h-4 items-end gap-[2.5px]">
                    <span className="audio-bar w-[3px] h-full bg-white rounded-full" style={{ animationDelay: '0ms' }} />
                    <span className="audio-bar w-[3px] h-full bg-white rounded-full" style={{ animationDelay: '180ms' }} />
                    <span className="audio-bar w-[3px] h-full bg-white rounded-full" style={{ animationDelay: '340ms' }} />
                    <span className="audio-bar w-[3px] h-full bg-white rounded-full" style={{ animationDelay: '120ms' }} />
                  </div>
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#1B365D]">
                    <span>音声再生中</span>
                    <span className="inline-flex items-center gap-1 rounded bg-[#1B365D]/10 px-1.5 py-0.5 text-[10px] font-semibold">
                      <Lock className="h-2.5 w-2.5" /> 1回のみ・一時停止不可
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {usingTts
                      ? `本机日语多角色语音播报中 (${ttsTurnIdx}/${totalTurns})`
                      : `${formatSec(currentTime)} / ${formatSec(duration)}`}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-slate-600">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-700">音声の再生が終了しました</div>
                  <div className="text-[11px] text-slate-500">
                    本番ルールにより再再生はできません。解答を選んで次へ進んでください。
                  </div>
                </div>
              </div>
            )
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={togglePlayPractice}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1B365D] text-white shadow-sm hover:bg-[#142947] cursor-pointer"
                title={phase === 'playing' ? '一時停止' : '再生'}
              >
                {phase === 'playing' ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={replayPractice}
                className="flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                title="最初から再生"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                重听
              </button>
              <div className="ml-1 flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {[0.85, 1.0, 1.15, 1.25].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setPlaybackRate(rate)}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
                      playbackRate === rate
                        ? 'bg-[#1B365D] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {usingTts && (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-semibold text-[#1B365D]">
              <Smartphone className="h-3 w-3" /> 离线日语语音引擎
            </span>
          )}
          <div className="flex items-center gap-1.5">
            <Volume2 className="h-4 w-4 text-slate-500" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              aria-label="音量調整"
              className="h-1.5 w-20 sm:w-24 cursor-pointer accent-[#1B365D]"
            />
          </div>
        </div>
      </div>

      <div className="mt-3">
        {strictExam || usingTts ? (
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full transition-all duration-300 ${
                phase === 'finished' ? 'bg-emerald-600' : 'bg-[#1B365D]'
              }`}
              style={{ width: `${phase === 'finished' ? 100 : progress}%` }}
            />
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-mono text-slate-500 w-9">{formatSec(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.2}
              value={currentTime}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (audioRef.current) {
                  audioRef.current.currentTime = v;
                  setCurrentTime(v);
                }
              }}
              className="h-1.5 flex-1 cursor-pointer accent-[#1B365D]"
            />
            <span className="text-[11px] font-mono text-slate-500 w-9 text-right">{formatSec(duration)}</span>
          </div>
        )}
      </div>
    </div>
  );
};
