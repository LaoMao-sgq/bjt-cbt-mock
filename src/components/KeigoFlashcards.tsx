import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
  Zap,
} from 'lucide-react';
import type { FlashcardCategory, KeigoFlashcard } from '../types/bjt';
import { resolveAssetUrl } from '../utils/bankLoader';

const MASTERED_KEY = 'bjt_flashcards_mastered_v1';

declare global {
  interface Window {
    __BJT_EMBEDDED_FLASHCARDS__?: KeigoFlashcard[];
  }
}

const CATEGORY_META: Record<FlashcardCategory, { label: string; desc: string }> = {
  keigo_subject: {
    label: '敬语主语瞬时反射',
    desc: '训练听到「申す/おっしゃる/拝見/ご高覧」0.5秒判断动作主体是己方还是对方',
  },
  business_vocab: {
    label: '高频商务书面词',
    desc: '稟議・与信・棚卸し・齟齬・見合わせる等日企职场核心词',
  },
  idiom_refusal: {
    label: '委婉拒绝与惯用语陷阱',
    desc: '気が置けない・骨を折る・貴意に添いかねる・お含みおき等易错表达',
  },
  chart_finance: {
    label: '图表趋势与财会数字词',
    desc: '横ばい・増収減益・粗利率・翌々月末払い・営業日等听读解必考词',
  },
};

function speakJapanese(text: string, rate = 1.0) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'ja-JP';
  utter.rate = rate;
  const jaVoice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang.toLowerCase().startsWith('ja'));
  if (jaVoice) utter.voice = jaVoice;
  window.speechSynthesis.speak(utter);
}

export const KeigoFlashcards: React.FC = () => {
  const [cards, setCards] = useState<KeigoFlashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<'all' | FlashcardCategory>('all');
  const [mode, setMode] = useState<'flashcard' | 'quiz'>('flashcard');
  const [blindAudio, setBlindAudio] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [mastered, setMastered] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(MASTERED_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Rapid Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPicked, setQuizPicked] = useState<string | null>(null);
  const [quizStreak, setQuizStreak] = useState(0);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizTotal, setQuizTotal] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        if (Array.isArray(window.__BJT_EMBEDDED_FLASHCARDS__)) {
          if (active) setCards(window.__BJT_EMBEDDED_FLASHCARDS__);
        } else {
          const res = await fetch(resolveAssetUrl('question-banks/keigo-flashcards.json'), {
            cache: 'no-store',
          });
          if (res.ok) {
            const data = (await res.json()) as KeigoFlashcard[];
            if (active) setCards(data);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const filteredCards = useMemo(
    () => (category === 'all' ? cards : cards.filter((c) => c.category === category)),
    [cards, category]
  );

  const currentCard = filteredCards[cardIdx] ?? null;

  useEffect(() => {
    setCardIdx(0);
    setFlipped(false);
    setQuizIdx(0);
    setQuizPicked(null);
  }, [category, mode]);

  const toggleMastered = (id: string) => {
    setMastered((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem(MASTERED_KEY, JSON.stringify(next));
      return next;
    });
  };

  // Build 4-choice options for Quiz Mode
  const quizCard = filteredCards[quizIdx % Math.max(1, filteredCards.length)] ?? null;
  const quizOptions = useMemo(() => {
    if (!quizCard || cards.length < 4) return [];
    const samePool = cards.filter(
      (c) => c.id !== quizCard.id && c.category === quizCard.category
    );
    const fallbackPool = cards.filter((c) => c.id !== quizCard.id);
    const pool = samePool.length >= 3 ? samePool : fallbackPool;
    // Deterministic pseudo-shuffle based on card id + quizIdx
    const distractors = [...pool]
      .sort((a, b) => ((a.id.charCodeAt(4) + quizIdx * 7) % 13) - ((b.id.charCodeAt(4) + quizIdx * 7) % 13))
      .slice(0, 3);
    const combined = [quizCard, ...distractors];
    return combined.sort((a, b) => a.id.localeCompare(b.id));
  }, [quizCard, cards, quizIdx]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        正在加载听觉敬语与高频商务词闪卡...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Headphones className="h-5 w-5 text-[#1B365D]" />
              <h1 className="text-lg font-extrabold text-slate-900">
                听觉敬语 & 高频商务词闪卡训练（专治“看懂文字、一听就懵”）
              </h1>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              共 {cards.length} 张 BJT 核心听觉词卡 · 已掌握 {mastered.length} / {cards.length} 张
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setMode('flashcard')}
                className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                  mode === 'flashcard' ? 'bg-[#1B365D] text-white' : 'text-slate-600'
                }`}
              >
                听觉盲测闪卡
              </button>
              <button
                type="button"
                onClick={() => setMode('quiz')}
                className={`flex items-center gap-1 rounded-lg px-3 py-1.5 transition cursor-pointer ${
                  mode === 'quiz' ? 'bg-[#C83E37] text-white' : 'text-slate-600'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                <span>极速听辨 4 选 1</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setBlindAudio((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                blindAudio
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              {blindAudio ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{blindAudio ? '盲听模式(隐日语词)' : '显示日语词'}</span>
            </button>
          </div>
        </div>

        {/* Deck Filter Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              category === 'all'
                ? 'bg-[#1B365D] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            全部词卡 ({cards.length})
          </button>
          {(Object.keys(CATEGORY_META) as FlashcardCategory[]).map((cat) => {
            const cnt = cards.filter((c) => c.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  category === cat
                    ? 'bg-[#1B365D] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {CATEGORY_META[cat].label} ({cnt})
              </button>
            );
          })}
        </div>
      </div>

      {/* MODE A: FLASHCARD */}
      {mode === 'flashcard' && currentCard && (
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-md space-y-5">
            <div className="flex items-center justify-between text-xs">
              <span className="rounded-full bg-indigo-50 px-3 py-1 font-bold text-[#1B365D]">
                {CATEGORY_META[currentCard.category].label}
              </span>
              <span className="font-mono font-bold text-slate-500">
                {cardIdx + 1} / {filteredCards.length}
              </span>
            </div>

            {/* Audio Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 py-4">
              <button
                type="button"
                onClick={() => speakJapanese(currentCard.term, 0.98)}
                className="flex items-center gap-2 rounded-xl bg-[#1B365D] px-5 py-3 text-sm font-bold text-white shadow hover:bg-[#132846] cursor-pointer"
              >
                <Volume2 className="h-4 w-4" />
                <span>听核心词发音</span>
              </button>
              <button
                type="button"
                onClick={() => speakJapanese(currentCard.exampleJa, 1.02)}
                className="flex items-center gap-2 rounded-xl border border-[#1B365D] bg-indigo-50/60 px-5 py-3 text-sm font-bold text-[#1B365D] hover:bg-indigo-100 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>听真实商务例句</span>
              </button>
            </div>

            {/* Front / Back Card Content */}
            {!flipped ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center space-y-3">
                {blindAudio ? (
                  <>
                    <div className="text-sm font-bold text-slate-700">
                      🎧 请先点击上方发音，在脑中 0.5 秒反应它的含义与敬语主语
                    </div>
                    <p className="text-xs text-slate-500">想好后点击下方按钮翻面核对</p>
                  </>
                ) : (
                  <>
                    <div className="text-3xl font-extrabold text-[#1B365D]">{currentCard.term}</div>
                    <div className="text-sm text-slate-500">{currentCard.reading}</div>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="mt-2 rounded-xl bg-[#C83E37] px-6 py-2.5 text-xs font-bold text-white shadow hover:bg-[#AD322C] cursor-pointer"
                >
                  翻面查看答案与考点陷阱
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-5 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="text-2xl font-extrabold text-[#1B365D]">{currentCard.term}</span>
                    <span className="ml-2 text-xs text-slate-500">（{currentCard.reading}）</span>
                  </div>
                  {currentCard.actorSide && currentCard.actorSide !== 'neutral' && (
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                        currentCard.actorSide === 'other'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-teal-100 text-teal-900'
                      }`}
                    >
                      {currentCard.actorSide === 'other'
                        ? '尊敬语 → 动作主体是【对方/客户】'
                        : '谦让语 → 动作主体是【我方/己方】'}
                    </span>
                  )}
                </div>

                <div className="text-base font-bold text-slate-900">{currentCard.meaningZh}</div>

                <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
                  <strong>BJT 听觉陷阱提示：</strong>
                  {currentCard.trapNoteZh}
                </div>

                <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs space-y-1">
                  <div className="font-semibold text-slate-800">{currentCard.exampleJa}</div>
                  <div className="text-slate-500">{currentCard.exampleZh}</div>
                </div>
              </div>
            )}

            {/* Navigation & Mastery */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                disabled={cardIdx === 0}
                onClick={() => {
                  setCardIdx((i) => Math.max(0, i - 1));
                  setFlipped(false);
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                上一张
              </button>

              <button
                type="button"
                onClick={() => toggleMastered(currentCard.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  mastered.includes(currentCard.id)
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{mastered.includes(currentCard.id) ? '已秒懂掌握' : '标记已掌握'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCardIdx((i) => (i + 1) % filteredCards.length);
                  setFlipped(false);
                }}
                className="rounded-lg bg-[#1B365D] px-5 py-2 text-xs font-bold text-white hover:bg-[#132846] cursor-pointer"
              >
                下一张 →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODE B: RAPID AUDITORY 4-CHOICE QUIZ */}
      {mode === 'quiz' && quizCard && (
        <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-md space-y-5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#C83E37]">
              🔥 连续答对：{quizStreak} ｜ 累计正确：{quizCorrect} / {quizTotal}
            </span>
            <button
              type="button"
              onClick={() => {
                setQuizStreak(0);
                setQuizCorrect(0);
                setQuizTotal(0);
                setQuizPicked(null);
              }}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> 重置连击
            </button>
          </div>

          <div className="rounded-xl bg-[#F4F7FB] border border-indigo-100 p-5 text-center space-y-3">
            <button
              type="button"
              onClick={() => speakJapanese(`${quizCard.term}。${quizCard.exampleJa}`, 1.02)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1B365D] px-6 py-3 text-sm font-bold text-white shadow hover:bg-[#132846] cursor-pointer"
            >
              <Volume2 className="h-4 w-4" />
              <span>播放题目日语语音（词 + 例句）</span>
            </button>
            {(!blindAudio || quizPicked !== null) && (
              <div className="pt-1">
                <div className="text-xl font-extrabold text-[#1B365D]">{quizCard.term}</div>
                <div className="text-xs text-slate-500 mt-0.5">{quizCard.exampleJa}</div>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            {quizOptions.map((opt, idx) => {
              const isCorrect = opt.id === quizCard.id;
              const isChosen = quizPicked === opt.id;
              let cls = 'border-slate-200 bg-white hover:border-[#1B365D] hover:bg-slate-50';
              if (quizPicked !== null) {
                if (isCorrect) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold';
                else if (isChosen) cls = 'border-red-400 bg-red-50 text-red-900';
                else cls = 'border-slate-200 bg-slate-50/50 text-slate-400';
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={quizPicked !== null}
                  onClick={() => {
                    setQuizPicked(opt.id);
                    setQuizTotal((t) => t + 1);
                    if (isCorrect) {
                      setQuizCorrect((c) => c + 1);
                      setQuizStreak((s) => s + 1);
                    } else {
                      setQuizStreak(0);
                    }
                  }}
                  className={`w-full rounded-xl border p-3.5 text-left text-xs flex items-center justify-between gap-2 transition cursor-pointer ${cls}`}
                >
                  <span>
                    <strong className="mr-2">{idx + 1}.</strong>
                    {opt.meaningZh}
                  </span>
                  {quizPicked !== null && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  )}
                  {quizPicked !== null && isChosen && !isCorrect && (
                    <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {quizPicked !== null && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 space-y-2 text-xs">
              <div className="font-bold text-amber-950">
                解析：{quizCard.term}（{quizCard.reading}）— {quizCard.trapNoteZh}
              </div>
              <div className="text-slate-700">{quizCard.exampleZh}</div>
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setQuizIdx((i) => i + 1);
                    setQuizPicked(null);
                  }}
                  className="rounded-lg bg-[#1B365D] px-5 py-2 text-xs font-bold text-white hover:bg-[#132846] cursor-pointer"
                >
                  下一题 →
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
