import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Headphones,
  HelpCircle,
  Layers,
  Lock,
  Play,
  ShieldAlert,
  Timer,
  Volume2,
} from 'lucide-react';
import { BJT_PARTS, SUBSECTION_MAP, calculateIrtScore } from '../data/bjtMeta';
import type { BjtPart, BjtQuestion, ExamAttemptRecord } from '../types/bjt';
import { isPortableMode, resolveAssetUrl } from '../utils/bankLoader';
import { playCbtChime } from '../utils/soundCue';
import { CbtAudioPlayer } from './CbtAudioPlayer';
import { DigitalScratchpad } from './DigitalScratchpad';
import { MaterialViewer } from './MaterialViewer';
import { ShadowingTranscript } from './ShadowingTranscript';

interface CbtExamRunnerProps {
  mode: 'full_cbt' | 'quick_cbt' | 'drill';
  title: string;
  questions: BjtQuestion[];
  bookmarkedIds: string[];
  onToggleBookmark: (id: string) => void;
  onComplete: (record: ExamAttemptRecord) => void;
  onExit: () => void;
}

export const CbtExamRunner: React.FC<CbtExamRunnerProps> = ({
  mode,
  title,
  questions,
  bookmarkedIds,
  onToggleBookmark,
  onComplete,
  onExit,
}) => {
  const isStrictExam = mode !== 'drill';

  // Stage: onboarding (audio check) -> part_intro -> testing -> part3_review
  const [stage, setStage] = useState<'onboarding' | 'part_intro' | 'testing' | 'part3_review'>(
    isStrictExam ? 'onboarding' : 'testing'
  );
  const [audioCheckPlayed, setAudioCheckPlayed] = useState(false);

  // Post-audio auto-advance pacing setting in strict CBT mode (real BJT advances ~1-2s after audio ends)
  const [pacingMode, setPacingMode] = useState<'real_2s' | 'buffer_5s' | 'relaxed_15s'>('real_2s');
  const [postAudioCountdown, setPostAudioCountdown] = useState<number | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'unanswered' | 'flagged'>('all');

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [partRemainingSec, setPartRemainingSec] = useState<number>(0);
  const [totalElapsedSec, setTotalElapsedSec] = useState<number>(0);

  // Drill-mode specific states
  const [blindModeInDrill, setBlindModeInDrill] = useState(true);
  const [showTranscriptInDrill, setShowTranscriptInDrill] = useState(false);
  const [drillSubmittedMap, setDrillSubmittedMap] = useState<Record<string, boolean>>({});
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const currentQuestion = questions[currentIdx];
  const currentPart: BjtPart = currentQuestion.part;
  const partMeta = BJT_PARTS[currentPart];
  const subsectionMeta = SUBSECTION_MAP[currentQuestion.subsection];

  // Indices belonging to the current part (for part progress & Part 3 navigator)
  const partQuestionIndices = useMemo(() => {
    const arr: number[] = [];
    questions.forEach((q, idx) => {
      if (q.part === currentPart) arr.push(idx);
    });
    return arr;
  }, [questions, currentPart]);

  const posInPart = partQuestionIndices.indexOf(currentIdx) + 1;
  const isLastInPart = posInPart === partQuestionIndices.length;
  const isLastOverall = currentIdx === questions.length - 1;

  // Compute authentic time budget for a part based on question count
  const getPartSeconds = (part: BjtPart) => {
    const count = questions.filter((q) => q.part === part).length;
    if (mode === 'full_cbt') {
      return BJT_PARTS[part].officialMinutes * 60;
    }
    // Proportional time for quick_cbt (e.g. ~1.5 min per P1, ~1.2 min per P2, 1 min per P3)
    const perQ = part === 'listening' ? 95 : part === 'listening_reading' ? 75 : 60;
    return Math.max(180, count * perQ);
  };

  // Initialize part timer when entering testing stage for a new part
  useEffect(() => {
    if (stage === 'testing' && isStrictExam) {
      setPartRemainingSec(getPartSeconds(currentPart));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPart, stage === 'testing']);

  // Countdown tick
  useEffect(() => {
    if (stage !== 'testing') return;
    const interval = window.setInterval(() => {
      setTotalElapsedSec((s) => s + 1);
      if (isStrictExam) {
        setPartRemainingSec((prev) => {
          if (prev <= 1) {
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [stage, isStrictExam]);

  // Handle time up in strict exam
  useEffect(() => {
    if (isStrictExam && stage === 'testing' && partRemainingSec === 0 && totalElapsedSec > 2) {
      // Auto advance to next part or finish exam
      const nextPartIdx = questions.findIndex((q, idx) => idx > currentIdx && q.part !== currentPart);
      if (nextPartIdx !== -1) {
        setCurrentIdx(nextPartIdx);
        setStage('part_intro');
      } else {
        finishExam();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partRemainingSec]);

  // Reset drill transcript visibility & post-audio countdown on question switch
  useEffect(() => {
    setShowTranscriptInDrill(false);
    setPostAudioCountdown(null);
  }, [currentIdx]);

  // Post-audio auto-advance countdown in strict CBT Part 1 & Part 2 (2s real exam / 5s buffer / 15s warn)
  useEffect(() => {
    if (stage !== 'testing' || postAudioCountdown === null) return;
    if (postAudioCountdown <= 0) {
      if (isStrictExam && (pacingMode === 'real_2s' || pacingMode === 'buffer_5s')) {
        handleNext();
      }
      return;
    }
    const t = window.setTimeout(() => {
      setPostAudioCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postAudioCountdown, stage, pacingMode]);

  const finishExam = () => {
    const result = calculateIrtScore(questions, answers);
    const record: ExamAttemptRecord = {
      id: `attempt-${Date.now()}`,
      timestamp: Date.now(),
      mode,
      label: title,
      totalQuestions: questions.length,
      correctCount: result.correctCount,
      irtScore: result.irtScore,
      level: result.level,
      durationSeconds: totalElapsedSec,
      partScores: result.partScores,
      subsectionScores: result.subsectionScores,
      partRanks: result.partRanks,
      irtDiagnostics: result.irtDiagnostics,
      answers,
      questionIds: questions.map((q) => q.id),
    };
    onComplete(record);
  };

  const handleSelectChoice = (choiceIdx: number) => {
    if (!isStrictExam && drillSubmittedMap[currentQuestion.id]) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: choiceIdx }));
  };

  const handleNext = () => {
    if (isLastOverall) {
      // Authentic Pearson VUE Part 3 Review Screen before final submission!
      if (isStrictExam && currentPart === 'reading') {
        setStage('part3_review');
        return;
      }
      finishExam();
      return;
    }
    const nextIdx = currentIdx + 1;
    const nextPart = questions[nextIdx].part;
    if (isStrictExam && nextPart !== currentPart) {
      setCurrentIdx(nextIdx);
      setStage('part_intro');
    } else {
      setCurrentIdx(nextIdx);
    }
  };

  const handlePrev = () => {
    if (currentIdx === 0) return;
    if (isStrictExam && !partMeta.canGoBack) return;
    const prevIdx = currentIdx - 1;
    if (isStrictExam && questions[prevIdx].part !== currentPart) return;
    setCurrentIdx(prevIdx);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const isAudioOnlyHidden =
    currentQuestion.audioOnlyChoices &&
    (isStrictExam || (blindModeInDrill && !drillSubmittedMap[currentQuestion.id]));

  const isDrillRevealed = !isStrictExam && Boolean(drillSubmittedMap[currentQuestion.id]);
  const chosenIndex = answers[currentQuestion.id];

  // =========================================================================
  // STAGE 1: Authentic Pearson VUE Audio Check & CBT Rules Screen
  // =========================================================================
  if (stage === 'onboarding') {
    return (
      <div className="min-h-screen bg-[#EEF2F7] py-8 px-4">
        <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden">
          <div className="bg-[#1B365D] px-6 py-5 text-white flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold tracking-wider text-sky-200 uppercase">
                Pearson VUE CBT Simulation
              </div>
              <h1 className="mt-1 text-xl font-bold">{title} — 考前设备与规则确认</h1>
            </div>
            <button
              type="button"
              onClick={onExit}
              className="rounded-lg border border-white/25 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
            >
              返回首页
            </button>
          </div>

          <div className="p-6 space-y-6">
            {/* Headphone Audio Check */}
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-5">
              <div className="flex items-center gap-2.5 text-sm font-bold text-[#1B365D]">
                <Headphones className="h-5 w-5" />
                <span>STEP 1：ヘッドホン音声チェック（考前试音）</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                请佩戴耳机点击下方播放按钮，确认日语男女语音清晰且音量舒适。正式开考后，第1部与第2部音频将<strong>仅播放一次且无法暂停或回放</strong>。
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {isPortableMode() ? (
                  <button
                    type="button"
                    onClick={() => {
                      playCbtChime('start');
                      if ('speechSynthesis' in window) {
                        window.speechSynthesis.cancel();
                        const u = new SpeechSynthesisUtterance(
                          'こちらはBJTビジネス日本語能力テストの音声確認テストです。音量が適切かご確認ください。'
                        );
                        u.lang = 'ja-JP';
                        window.speechSynthesis.speak(u);
                      }
                      setAudioCheckPlayed(true);
                    }}
                    className="flex items-center gap-2 rounded-lg bg-[#1B365D] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#142947] cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>点击测试手机/本机日语语音（音声チェック）</span>
                  </button>
                ) : (
                  <audio
                    controls
                    src={resolveAssetUrl('audio/cbt-audio-check.mp3')}
                    onPlay={() => setAudioCheckPlayed(true)}
                    className="h-10 w-full max-w-md"
                  />
                )}
                {audioCheckPlayed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" /> 试音已确认
                  </span>
                )}
              </div>
            </div>

            {/* Real CBT Rules Summary */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#C83E37]" />
                <span>STEP 2：本番 CBT 厳格ルール確認（100% 还原真实机考）</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(['listening', 'listening_reading', 'reading'] as BjtPart[]).map((p) => {
                  const cnt = questions.filter((q) => q.part === p).length;
                  if (cnt === 0) return null;
                  const info = BJT_PARTS[p];
                  const mins = Math.round(getPartSeconds(p) / 60);
                  return (
                    <div key={p} className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                      <div className="text-xs font-bold text-[#1B365D]">{info.nameJa}</div>
                      <div className="mt-1 text-[11px] font-semibold text-slate-500">
                        {cnt} 問 ／ 制限時間 {mins} 分
                      </div>
                      <ul className="mt-2.5 space-y-1.5 text-[11.5px] text-slate-700">
                        {p === 'listening' && (
                          <>
                            <li>• <strong>选项文字完全隐藏</strong>，纯音频朗读 1〜4</li>
                            <li>• 音频仅播放 1 次，<strong>播完 1〜2 秒自动跳题</strong></li>
                            <li>• <strong>不可返回上一题</strong>，请边听边点选并用草稿板速记</li>
                          </>
                        )}
                        {p === 'listening_reading' && (
                          <>
                            <li>• 邮件、通知信、日程表、进度表与图表实战</li>
                            <li>• 音频仅 1 次，<strong>播完 1〜2 秒自动跳题</strong></li>
                            <li>• <strong>不可返回上一题</strong>，留意音频对文档条件的修正</li>
                          </>
                        )}
                        {p === 'reading' && (
                          <>
                            <li>• 3 大节各 10 题：商务语法 / 敬语自谦语 / 邮件信函阅读</li>
                            <li>• 限时内可<strong>自由跳转、标记复查</strong></li>
                            <li>• 交卷后即刻生成 3PL IRT 0〜800 分与 1–7 部门等级</li>
                          </>
                        )}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Real CBT Post-Audio Auto-Advance Pacing Selector */}
            <div className="rounded-xl border border-red-200/80 bg-red-50/40 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#C83E37]">
                <Timer className="h-4 w-4" />
                <span>STEP 3：聴解・聴読解 播完后自动跳转节奏（对齐实考 1〜2 秒切题）</span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-600">
                真实 Pearson VUE 机考中，Part 1 与 Part 2 音频一结束仅停顿约 1〜2 秒就会自动跳到下一题。请养成<strong>边听选项边点击、播完瞬间锁定答案</strong>的习惯。
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                {(
                  [
                    {
                      id: 'real_2s',
                      label: '实考还原（默认）：播完 2 秒自动切题',
                      desc: '高度还原真考播完即跳的紧迫感，杜绝考场来不及选',
                    },
                    {
                      id: 'buffer_5s',
                      label: '过渡适应：播完 5 秒自动切题',
                      desc: '适合初期适应盲听节奏，5 秒后自动进入下一题',
                    },
                    {
                      id: 'relaxed_15s',
                      label: '宽松练习：15 秒倒计时提示',
                      desc: '播完后仅警示不强制跳题，由你手动点击「次へ」',
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPacingMode(opt.id)}
                    className={`rounded-lg border p-2.5 text-left transition cursor-pointer ${
                      pacingMode === opt.id
                        ? 'border-[#C83E37] bg-white text-[#C83E37] ring-1 ring-[#C83E37]/40'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold">{opt.label}</div>
                    <div className="mt-0.5 text-[10.5px] opacity-80">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-5">
              <div className="text-xs text-slate-500">
                提示：80 题实际作答约 105 分钟（45+30+30，全程无休）；真实 Pearson VUE 考场含说明与问卷总计约 2 小时。
              </div>
              <button
                type="button"
                onClick={() => setStage('part_intro')}
                className="flex items-center gap-2 rounded-xl bg-[#C83E37] px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-[#AD322C] transition cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>同意ルール并开始考试</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STAGE 2: Part Transition Screen
  // =========================================================================
  if (stage === 'part_intro') {
    const mins = Math.round(getPartSeconds(currentPart) / 60);
    return (
      <div className="min-h-screen bg-[#EEF2F7] flex items-center justify-center p-4">
        <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
          <div className="bg-[#1B365D] px-6 py-5 text-white">
            <div className="text-xs font-semibold text-sky-200">SECTION BRIEFING</div>
            <h2 className="mt-1 text-2xl font-bold">{partMeta.nameJa}</h2>
            <p className="mt-1 text-sm text-slate-200">{partMeta.nameZh}</p>
          </div>
          <div className="p-6 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <div className="text-xs text-slate-500">本部分题数</div>
                <div className="mt-1 text-2xl font-bold text-[#1B365D]">
                  {partQuestionIndices.length} 問
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <div className="text-xs text-slate-500">限制时间</div>
                <div className="mt-1 text-2xl font-bold text-[#C83E37]">{mins} 分</div>
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-amber-700" />
                本部分考试规则提醒
              </div>
              <p>{partMeta.summaryZh}</p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStage('testing')}
                className="flex items-center gap-2 rounded-xl bg-[#1B365D] px-6 py-3 text-sm font-bold text-white shadow hover:bg-[#132846] cursor-pointer"
              >
                <span>{partMeta.nameJa} を開始する</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STAGE 2.5: Authentic Pearson VUE Part 3 Review Screen (第3部 見直し画面)
  // =========================================================================
  if (stage === 'part3_review') {
    const readingIndices = questions
      .map((q, idx) => (q.part === 'reading' ? idx : -1))
      .filter((i) => i !== -1);
    const unansweredList = readingIndices.filter((i) => answers[questions[i].id] === undefined);
    const flaggedList = readingIndices.filter((i) => flagged[questions[i].id]);
    const displayList =
      reviewFilter === 'unanswered'
        ? unansweredList
        : reviewFilter === 'flagged'
        ? flaggedList
        : readingIndices;

    return (
      <div className="min-h-screen bg-[#EEF2F7] py-6 px-4">
        <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
          <div className="bg-[#1B365D] px-6 py-4 text-white flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ClipboardCheck className="h-5 w-5 text-sky-200" />
              <div>
                <div className="text-xs font-semibold text-sky-200 uppercase">
                  Pearson VUE CBT — Item Review Screen
                </div>
                <h2 className="text-lg font-bold">第3部 読解テスト — 解答状況確認・見直し画面</h2>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-black/25 px-3 py-1.5 font-mono text-sm font-bold text-sky-100">
              <Clock className="h-4 w-4" />
              <span>残り {formatTimer(partRemainingSec)}</span>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">解答済み</div>
                <div className="mt-0.5 text-xl font-extrabold text-emerald-700">
                  {readingIndices.length - unansweredList.length} / {readingIndices.length}
                </div>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50/70 p-3">
                <div className="text-[11px] text-red-700">未解答</div>
                <div className="mt-0.5 text-xl font-extrabold text-[#C83E37]">
                  {unansweredList.length} 問
                </div>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                <div className="text-[11px] text-amber-800">見直しフラグ</div>
                <div className="mt-0.5 text-xl font-extrabold text-amber-700">
                  {flaggedList.length} 問
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-bold">
                {(
                  [
                    { id: 'all', label: `すべて (${readingIndices.length})` },
                    { id: 'unanswered', label: `未解答のみ (${unansweredList.length})` },
                    { id: 'flagged', label: `フラグ付き (${flaggedList.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setReviewFilter(tab.id)}
                    className={`rounded-md px-3 py-1.5 transition cursor-pointer ${
                      reviewFilter === tab.id
                        ? 'bg-[#1B365D] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-500">
                任意の番号をクリックするとその問題へ直接ジャンプできます
              </span>
            </div>

            {displayList.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-xs text-slate-500">
                該当する問題はありません。
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 max-h-80 overflow-y-auto pr-1">
                {displayList.map((qIdx) => {
                  const q = questions[qIdx];
                  const numInPart = readingIndices.indexOf(qIdx) + 1;
                  const ans = answers[q.id];
                  const isFlagged = Boolean(flagged[q.id]);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentIdx(qIdx);
                        setStage('testing');
                      }}
                      className={`rounded-xl border p-3 text-left transition hover:shadow-xs cursor-pointer ${
                        ans === undefined
                          ? 'border-red-300 bg-red-50/50 hover:bg-red-50'
                          : 'border-slate-200 bg-white hover:border-[#1B365D]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#1B365D]">第 {numInPart} 問</span>
                        {isFlagged && <Flag className="h-3.5 w-3.5 fill-amber-500 text-amber-600" />}
                      </div>
                      <div className="mt-1 text-[11px] font-semibold">
                        {ans !== undefined ? (
                          <span className="text-emerald-700">解答済（選択肢 {ans + 1}）</span>
                        ) : (
                          <span className="text-[#C83E37]">未解答</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setStage('testing')}
                className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>問題画面へ戻る</span>
              </button>
              <button
                type="button"
                onClick={finishExam}
                className="flex items-center gap-2 rounded-xl bg-[#C83E37] px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-[#AD322C] cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>試験を終了して最終提出する（交卷出分）</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STAGE 3: Active CBT Testing / Drill Workspace
  // =========================================================================
  const isTimeLow = isStrictExam && partRemainingSec <= 180;
  const isBookmarked = bookmarkedIds.includes(currentQuestion.id);

  return (
    <div className="min-h-screen bg-[#EEF2F7] flex flex-col">
      {/* Top Pearson VUE Style CBT Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-300 bg-[#1B365D] text-white shadow-sm">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <span className="rounded bg-white/15 px-2.5 py-1 text-xs font-bold tracking-wide shrink-0">
              {isStrictExam ? 'CBT 本番模擬' : '专项强化训练'}
            </span>
            <div className="truncate">
              <div className="text-xs font-bold text-white truncate">
                {partMeta.nameJa} — {subsectionMeta.nameJa}（{subsectionMeta.nameZh}）
              </div>
              <div className="text-[11px] text-sky-200">
                第 {posInPart} / {partQuestionIndices.length} 問
                {questions.length > partQuestionIndices.length &&
                  `（全体 ${currentIdx + 1} / ${questions.length}）`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Drill Mode Blind-Listening Toggle */}
            {!isStrictExam && currentQuestion.audioOnlyChoices && (
              <button
                type="button"
                onClick={() => setBlindModeInDrill((v) => !v)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  blindModeInDrill
                    ? 'border-amber-300/60 bg-amber-400/20 text-amber-100'
                    : 'border-white/25 bg-white/10 text-white'
                }`}
              >
                {blindModeInDrill ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{blindModeInDrill ? '盲听模式(隐选项)' : '显示选项文字'}</span>
              </button>
            )}

            {/* Bookmark */}
            <button
              type="button"
              onClick={() => onToggleBookmark(currentQuestion.id)}
              title="收藏本题"
              className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                isBookmarked
                  ? 'border-amber-300 bg-amber-400/25 text-amber-100'
                  : 'border-white/20 hover:bg-white/10 text-slate-100'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">{isBookmarked ? '已收藏' : '收藏'}</span>
            </button>

            {/* Timer */}
            <div
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-sm font-bold ${
                isTimeLow
                  ? 'bg-[#C83E37] text-white animate-pulse'
                  : 'bg-black/25 text-sky-100'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{isStrictExam ? formatTimer(partRemainingSec) : formatTimer(totalElapsedSec)}</span>
            </div>

            <button
              type="button"
              onClick={() => setShowExitConfirm(true)}
              className="rounded-lg border border-white/25 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
            >
              退出
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT / MAIN QUESTION AREA */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-4">
            {/* Section Meta Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md bg-[#1B365D] px-2 py-0.5 font-bold text-white">
                  Q{currentIdx + 1}
                </span>
                <span className="font-semibold text-slate-800">
                  {isStrictExam && !partMeta.canGoBack
                    ? `${subsectionMeta.nameJa}（第 ${posInPart} 問）`
                    : currentQuestion.topic}
                </span>
                {!isStrictExam && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    IRT 難度 {'★'.repeat(currentQuestion.difficulty)}
                    {'☆'.repeat(5 - currentQuestion.difficulty)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                {isStrictExam && !partMeta.canGoBack && (
                  <span className="inline-flex items-center gap-1 rounded bg-red-50 px-2 py-0.5 font-semibold text-[#C83E37]">
                    <Lock className="h-3 w-3" /> 戻る不可
                  </span>
                )}
                {partMeta.canGoBack && (
                  <button
                    type="button"
                    onClick={() =>
                      setFlagged((prev) => ({
                        ...prev,
                        [currentQuestion.id]: !prev[currentQuestion.id],
                      }))
                    }
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                      flagged[currentQuestion.id]
                        ? 'border-amber-400 bg-amber-50 text-amber-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Flag
                      className={`h-3.5 w-3.5 ${
                        flagged[currentQuestion.id] ? 'fill-amber-500 text-amber-600' : ''
                      }`}
                    />
                    <span>{flagged[currentQuestion.id] ? '見直しフラグ済' : '見直しフラグ'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* 2-Question Audio Group Banner (連問) */}
            {currentQuestion.audioGroupLabel && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 flex items-center gap-2 text-xs font-bold text-amber-950">
                <Layers className="h-4 w-4 text-amber-700 shrink-0" />
                <span>{currentQuestion.audioGroupLabel}</span>
              </div>
            )}

            {/* Spoiler-free Speaker/Listener Role Relationship Card for p1_spoken (mirrors official BJT Part 1 visual context) */}
            {currentQuestion.subsection === 'p1_spoken' &&
              !currentQuestion.material &&
              currentQuestion.speakerRoleCard && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#1B365D]">
                      <Briefcase className="h-4 w-4" />
                      <span>発言聴解・人物関係（场景角色关系）</span>
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      場面：{currentQuestion.speakerRoleCard.setting}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-2 text-center text-xs">
                    <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2.5">
                      <div className="text-[10px] font-bold uppercase tracking-wide text-indigo-600">
                        発言者（说话方）
                      </div>
                      <div className="mt-0.5 font-bold text-[#1B365D]">
                        {currentQuestion.speakerRoleCard.speaker}
                      </div>
                    </div>
                    <div className="flex items-center justify-center text-slate-400 font-bold text-xs">
                      <ArrowRight className="h-4 w-4 text-[#1B365D] hidden sm:block" />
                      <span className="sm:hidden">↓ 対話方向 ↓</span>
                    </div>
                    <div className="rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-2.5">
                      <div className="text-[10px] font-bold uppercase tracking-wide text-teal-700">
                        聞き手（听话方）
                      </div>
                      <div className="mt-0.5 font-bold text-teal-900">
                        {currentQuestion.speakerRoleCard.listener}
                      </div>
                    </div>
                  </div>
                  {!isStrictExam && currentQuestion.spokenSceneCue && (
                    <div className="text-[11px] text-slate-500 pt-0.5">
                      练习提示：{currentQuestion.spokenSceneCue}
                    </div>
                  )}
                </div>
              )}

            {/* Audio Player (Part 1 & Part 2) */}
            {(currentQuestion.audioUrl || currentQuestion.audioScript) && (
              <CbtAudioPlayer
                questionId={currentQuestion.id}
                audioUrl={currentQuestion.audioUrl}
                audioScript={currentQuestion.audioScript}
                strictExam={isStrictExam}
                preReadSeconds={currentQuestion.preReadSeconds}
                onAudioFinished={() => {
                  if (isStrictExam && !partMeta.canGoBack) {
                    const sec = pacingMode === 'real_2s' ? 2 : pacingMode === 'buffer_5s' ? 5 : 15;
                    setPostAudioCountdown(sec);
                  }
                }}
              />
            )}

            {/* Visual Material (Charts / Tables / Emails / Floorplans / Scenes) */}
            {currentQuestion.material && <MaterialViewer material={currentQuestion.material} />}

            {/* Reading Passage (Part 3) */}
            {currentQuestion.readingPassage && (
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                {currentQuestion.readingPassage.format === 'email' &&
                currentQuestion.readingPassage.meta ? (
                  <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs space-y-1">
                    {currentQuestion.readingPassage.meta.from && (
                      <div>
                        <span className="font-bold text-slate-500">差出人：</span>
                        <span className="text-slate-800">
                          {currentQuestion.readingPassage.meta.from}
                        </span>
                      </div>
                    )}
                    {currentQuestion.readingPassage.meta.to && (
                      <div>
                        <span className="font-bold text-slate-500">宛先：</span>
                        <span className="text-slate-800">
                          {currentQuestion.readingPassage.meta.to}
                        </span>
                      </div>
                    )}
                    {currentQuestion.readingPassage.meta.subject && (
                      <div className="pt-1 border-t border-slate-200">
                        <span className="font-bold text-slate-500">件名：</span>
                        <span className="font-bold text-[#1B365D]">
                          {currentQuestion.readingPassage.meta.subject}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  currentQuestion.readingPassage.title && (
                    <div className="border-b border-slate-200 bg-slate-50 px-5 py-3">
                      <h3 className="text-sm font-bold text-[#1B365D]">
                        {currentQuestion.readingPassage.title}
                      </h3>
                    </div>
                  )
                )}
                <div className="whitespace-pre-line px-6 py-5 text-[14.5px] leading-8 text-slate-800">
                  {currentQuestion.readingPassage.content}
                </div>
              </div>
            )}

            {/* Question Stem & Choices Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              {isAudioOnlyHidden ? (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 px-4 py-3 flex items-start gap-3">
                  <Volume2 className="h-5 w-5 text-[#1B365D] shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed text-[#1B365D]">
                    <div className="font-bold">
                      【本番CBT聴解ルール】問題文・選択肢は音声のみで読み上げられます
                    </div>
                    <p className="mt-0.5 text-slate-600">
                      画面には選択肢の文章は表示されません。耳で聴いた 1〜4 の中から最も適切な番号を選び、右側のメモ帳（草稿板）にキーワードをメモして解答してください。
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-[15px] font-bold leading-relaxed text-slate-900">
                  {currentQuestion.questionText}
                </div>
              )}

              {/* Real CBT Post-Audio Auto-Advance Banner (Part 1 & Part 2) */}
              {isStrictExam && !partMeta.canGoBack && (
                postAudioCountdown !== null && postAudioCountdown > 0 ? (
                  <div className="rounded-lg border-2 border-[#C83E37] bg-red-50 px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-bold text-[#C83E37] animate-pulse">
                    <span className="flex items-center gap-2">
                      <Timer className="h-4 w-4 shrink-0" />
                      {pacingMode === 'relaxed_15s'
                        ? `音声終了：目安残り ${postAudioCountdown} 秒（手动点击「次へ」）`
                        : `音声終了！あと ${postAudioCountdown} 秒で自動的に次の問題へ切り替わります — 今すぐ選択してください！`}
                    </span>
                    <span className="rounded bg-[#C83E37] px-2 py-0.5 font-mono text-white">
                      {postAudioCountdown}s
                    </span>
                  </div>
                ) : (
                  <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2 text-[11.5px] font-medium text-amber-950 flex items-center gap-2">
                    <Timer className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                    <span>
                      {pacingMode === 'relaxed_15s'
                        ? '宽松提示模式：音频播完后显示 15 秒参考倒计时，不强制跳题。'
                        : `实考自动切题已开启：音频播完仅留 ${pacingMode === 'real_2s' ? '2 秒' : '5 秒'} 即自动跳转下一题，请边听边点选（跳转前随时可改选）。`}
                    </span>
                  </div>
                )
              )}

              {/* 4 Choices */}
              <div className={isAudioOnlyHidden ? 'grid grid-cols-2 sm:grid-cols-4 gap-3' : 'space-y-2.5'}>
                {currentQuestion.choices.map((choiceText, idx) => {
                  const isSelected = chosenIndex === idx;
                  const isCorrect = idx === currentQuestion.correctIndex;

                  let styleClass =
                    'border-slate-200 bg-white hover:border-[#1B365D]/50 hover:bg-slate-50 text-slate-800';
                  if (isDrillRevealed) {
                    if (isCorrect) {
                      styleClass =
                        'border-emerald-500 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500';
                    } else if (isSelected && !isCorrect) {
                      styleClass =
                        'border-red-400 bg-red-50 text-red-900 ring-1 ring-red-400';
                    } else {
                      styleClass = 'border-slate-200 bg-slate-50/50 text-slate-500';
                    }
                  } else if (isSelected) {
                    styleClass =
                      'border-[#1B365D] bg-[#1B365D]/5 text-[#1B365D] ring-2 ring-[#1B365D]/30';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectChoice(idx)}
                      className={`w-full rounded-xl border p-3.5 text-left transition cursor-pointer flex items-center gap-3 ${styleClass} ${
                        isAudioOnlyHidden ? 'justify-center flex-col py-6' : ''
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold border ${
                          isDrillRevealed && isCorrect
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : isDrillRevealed && isSelected && !isCorrect
                            ? 'border-red-500 bg-red-500 text-white'
                            : isSelected
                            ? 'border-[#1B365D] bg-[#1B365D] text-white'
                            : 'border-slate-300 bg-slate-50 text-slate-700'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      {isAudioOnlyHidden ? (
                        <span className="text-xs font-semibold text-slate-600">
                          選択肢 {idx + 1}
                        </span>
                      ) : (
                        <span className="text-[14px] leading-relaxed font-medium">{choiceText}</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Drill Mode Immediate Check & Transcript/Explanation Panel */}
              {!isStrictExam && (
                <div className="pt-3 border-t border-slate-100 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {!isDrillRevealed && (
                        <button
                          type="button"
                          disabled={chosenIndex === undefined}
                          onClick={() =>
                            setDrillSubmittedMap((prev) => ({
                              ...prev,
                              [currentQuestion.id]: true,
                            }))
                          }
                          className="rounded-lg bg-[#1B365D] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#142947] disabled:opacity-40 cursor-pointer"
                        >
                          核对答案与解析
                        </button>
                      )}
                      {currentQuestion.audioScript && (
                        <button
                          type="button"
                          onClick={() => setShowTranscriptInDrill((v) => !v)}
                          className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                          <span>{showTranscriptInDrill ? '隐藏听力原文' : '查看听力原文 (スクリプト)'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Audio Script in Drill Mode with Click-to-Play Shadowing */}
                  {(showTranscriptInDrill || isDrillRevealed) && currentQuestion.audioScript && (
                    <ShadowingTranscript turns={currentQuestion.audioScript} />
                  )}

                  {/* Detailed Explanation in Drill Mode */}
                  {isDrillRevealed && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-900">
                          正解：選択肢 {currentQuestion.correctIndex + 1}
                          {chosenIndex === currentQuestion.correctIndex
                            ? '（回答正确！）'
                            : `（你选了 ${chosenIndex + 1}）`}
                        </span>
                      </div>
                      <div className="rounded-lg bg-white/90 border border-emerald-200/80 px-3 py-2 text-xs font-semibold text-slate-800">
                        ポイント：{currentQuestion.keyPointJa}
                      </div>
                      <p className="text-xs leading-6 text-slate-700">
                        {currentQuestion.explanationZh}
                      </p>
                      {currentQuestion.vocabNotes && currentQuestion.vocabNotes.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {currentQuestion.vocabNotes.map((v, vIdx) => (
                            <span
                              key={vIdx}
                              className="rounded-md bg-white border border-slate-200 px-2.5 py-1 text-[11px] text-slate-700"
                            >
                              <strong className="text-[#1B365D]">{v.term}</strong>（{v.reading}）：
                              {v.meaning}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom CBT Navigation Bar */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
              <div>
                {(!isStrictExam || partMeta.canGoBack) &&
                currentIdx > 0 &&
                (!isStrictExam || questions[currentIdx - 1].part === currentPart) ? (
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>前の問題へ</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                    <Lock className="h-3.5 w-3.5" />
                    <span>{isStrictExam ? 'このパートは前の問題に戻れません' : '第1問'}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                {postAudioCountdown !== null && isStrictExam && !partMeta.canGoBack && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold ${
                      postAudioCountdown <= 5
                        ? 'bg-red-100 text-[#C83E37] animate-pulse'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    <Timer className="h-3.5 w-3.5" />
                    {postAudioCountdown > 0
                      ? pacingMode === 'relaxed_15s'
                        ? `解答目安 ${postAudioCountdown}s`
                        : `${postAudioCountdown}s 后自动切题`
                      : '目安時間超過'}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleNext}
                  className={`flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-white shadow-sm transition cursor-pointer ${
                    isLastOverall
                      ? 'bg-[#C83E37] hover:bg-[#AD322C]'
                      : 'bg-[#1B365D] hover:bg-[#132846]'
                  }`}
                >
                  <span>
                    {isLastOverall
                      ? isStrictExam && currentPart === 'reading'
                        ? '確認・見直し画面へ（Review Screen）'
                        : isStrictExam
                        ? '試験を終了して採点する（交卷出分）'
                        : '終了して結果を見る'
                      : isStrictExam && isLastInPart
                      ? '次のパートへ進む'
                      : '次の問題へ（Next）'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT SIDEBAR: Digital Scratchpad + Part 3 Navigator */}
          <aside className="lg:col-span-4 xl:col-span-3 space-y-4 lg:sticky lg:top-16">
            <DigitalScratchpad
              questionId={currentQuestion.id}
              isListeningOnly={currentQuestion.audioOnlyChoices}
            />

            {/* Part 3 / Drill Mode Question Grid Navigator */}
            {(!isStrictExam || partMeta.canGoBack) && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-xs font-bold text-slate-800">
                    {isStrictExam ? '第3部 問題ナビゲーター' : '题目导航'}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    已答 {partQuestionIndices.filter((i) => answers[questions[i].id] !== undefined).length} /{' '}
                    {partQuestionIndices.length}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {(isStrictExam ? partQuestionIndices : questions.map((_, i) => i)).map(
                    (qIdx, displayIdx) => {
                      const q = questions[qIdx];
                      const isCurrent = qIdx === currentIdx;
                      const isAnswered = answers[q.id] !== undefined;
                      const isFlag = flagged[q.id];
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setCurrentIdx(qIdx)}
                          className={`relative h-8 rounded-md text-xs font-bold transition cursor-pointer ${
                            isCurrent
                              ? 'bg-[#1B365D] text-white ring-2 ring-[#1B365D]/40'
                              : isAnswered
                              ? 'bg-indigo-50 text-[#1B365D] border border-indigo-200 hover:bg-indigo-100'
                              : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {displayIdx + 1}
                          {isFlag && (
                            <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-500 border border-white" />
                          )}
                        </button>
                      );
                    }
                  )}
                </div>
                <div className="mt-3 flex items-center gap-3 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded bg-[#1B365D]" /> 当前
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded bg-indigo-100 border border-indigo-300" /> 已答
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> 标记复查
                  </span>
                </div>
              </div>
            )}

            {/* Strict Part 1 / Part 2 linear progress indicator */}
            {isStrictExam && !partMeta.canGoBack && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>{partMeta.nameJa} 進行状況</span>
                  <span className="text-[#1B365D]">
                    {posInPart} / {partQuestionIndices.length}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-[#1B365D] transition-all"
                    style={{ width: `${(posInPart / partQuestionIndices.length) * 100}%` }}
                  />
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  真实 BJT 听解/听读解为单向线性推进，无法回看前题。请保持节奏，漏听时果断作答进入下一题。
                </p>
              </div>
            )}
          </aside>
        </div>
      </main>

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">确认退出当前测试？</h3>
            <p className="text-xs leading-relaxed text-slate-600">
              当前已答 {Object.keys(answers).length} / {questions.length} 题。你可以选择直接提前交卷查看当前已答题目的诊断报告，或放弃本次记录返回首页。
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                继续答题
              </button>
              <button
                type="button"
                onClick={finishExam}
                className="rounded-lg bg-[#1B365D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#132846]"
              >
                提前交卷看解析
              </button>
              <button
                type="button"
                onClick={onExit}
                className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                放弃并返回
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
