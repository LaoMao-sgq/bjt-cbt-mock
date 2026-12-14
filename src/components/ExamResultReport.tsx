import React, { useState } from 'react';
import {
  Award,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Home,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { BJT_LEVELS, BJT_PARTS, SUBSECTION_MAP, getBjtLevel } from '../data/bjtMeta';
import type { BjtPart, BjtQuestion, BjtSubsection, ExamAttemptRecord } from '../types/bjt';
import { CbtAudioPlayer } from './CbtAudioPlayer';
import { MaterialViewer } from './MaterialViewer';

interface ExamResultReportProps {
  record: ExamAttemptRecord;
  questionMap: Record<string, BjtQuestion>;
  bookmarkedIds: string[];
  onToggleBookmark: (id: string) => void;
  onRetryWrong: (wrongIds: string[]) => void;
  onGoHome: () => void;
}

export const ExamResultReport: React.FC<ExamResultReportProps> = ({
  record,
  questionMap,
  bookmarkedIds,
  onToggleBookmark,
  onRetryWrong,
  onGoHome,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'wrong' | 'correct'>('wrong');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const levelInfo = getBjtLevel(record.irtScore);
  const questions = record.questionIds.map((id) => questionMap[id]).filter(Boolean);
  const wrongIds = questions
    .filter((q) => record.answers[q.id] !== q.correctIndex)
    .map((q) => q.id);

  const filteredQuestions = questions.filter((q) => {
    const isRight = record.answers[q.id] === q.correctIndex;
    if (filterMode === 'wrong') return !isRight;
    if (filterMode === 'correct') return isRight;
    return true;
  });

  const accuracyPct =
    record.totalQuestions > 0
      ? Math.round((record.correctCount / record.totalQuestions) * 100)
      : 0;

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}分${s}秒`;
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] pb-16">
      {/* Top Banner */}
      <div className="bg-[#1B365D] text-white">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-200">
                BJT CBT Instant Score Report (IRT 模擬算出)
              </div>
              <h1 className="mt-1 text-2xl font-bold">{record.label} — 成绩诊断报告</h1>
              <div className="mt-1 text-xs text-slate-300">
                完成用时：{formatDuration(record.durationSeconds)} · 总正确率：{record.correctCount} /{' '}
                {record.totalQuestions}（{accuracyPct}%）
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              {wrongIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => onRetryWrong(wrongIds)}
                  className="flex items-center gap-1.5 rounded-xl bg-[#C83E37] px-4 py-2.5 text-xs font-bold text-white shadow hover:bg-[#AD322C] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>重做这 {wrongIds.length} 道错题</span>
                </button>
              )}
              <button
                type="button"
                onClick={onGoHome}
                className="flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
              >
                <Home className="h-4 w-4" />
                <span>返回备考中心</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 -mt-4 space-y-6">
        {/* IRT Score & Level Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                推定 IRT スコア（0–800）
              </span>
              <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${levelInfo.badgeClass}`}>
                レベル {levelInfo.level}
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-5xl font-extrabold tracking-tight text-[#1B365D]">
                {record.irtScore}
              </span>
              <span className="text-sm font-semibold text-slate-400">/ 800 点</span>
            </div>

            {/* 0-800 Scale Bar with 400 / 480 Visa Milestones */}
            <div className="mt-5">
              <div className="relative h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 via-teal-600 to-[#1B365D]"
                  style={{ width: `${(record.irtScore / 800) * 100}%` }}
                />
                {/* 400pt marker */}
                <div className="absolute top-0 bottom-0 left-[50%] w-0.5 bg-amber-700/70" title="400点基準" />
                {/* 480pt marker */}
                <div className="absolute top-0 bottom-0 left-[60%] w-0.5 bg-[#C83E37]" title="480点高度人材基準" />
              </div>
              <div className="mt-1.5 flex justify-between text-[10px] font-semibold text-slate-500">
                <span>0 (J5)</span>
                <span>320 (J3)</span>
                <span className="text-amber-700">400 (签证/10分)</span>
                <span className="text-[#C83E37]">480 (高度人才15分)</span>
                <span>600+ (J1+)</span>
              </div>
            </div>

            <div className={`mt-4 rounded-xl border p-3.5 text-xs leading-relaxed ${levelInfo.bgClass}`}>
              <div className="font-bold text-slate-900">{levelInfo.titleJa}</div>
              <p className="mt-1 text-slate-700">{levelInfo.descZh}</p>
            </div>

            {/* Visa / Career Milestone Badges */}
            <div className="mt-4 flex flex-wrap gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  record.irtScore >= 400
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                400点 签证/高度人才+10分：{record.irtScore >= 400 ? '已达标' : `差 ${400 - record.irtScore} 分`}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  record.irtScore >= 480
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                <Award className="h-3.5 w-3.5" />
                480点 高度人才+15分(同N1)：{record.irtScore >= 480 ? '已达标' : `差 ${480 - record.irtScore} 分`}
              </span>
            </div>
          </div>

          {/* Part & Subsection Breakdown */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-md space-y-5">
            <h2 className="text-sm font-bold text-slate-900">三大板块 & 九大题型正答率诊断</h2>

            {/* 3 Parts */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(['listening', 'listening_reading', 'reading'] as BjtPart[]).map((p) => {
                const stat = record.partScores[p];
                if (!stat || stat.total === 0) return null;
                const pct = Math.round((stat.correct / stat.total) * 100);
                return (
                  <div key={p} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="text-xs font-bold text-[#1B365D]">{BJT_PARTS[p].nameZh}</div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="text-2xl font-extrabold text-slate-900">{pct}%</span>
                      <span className="text-xs font-medium text-slate-500">
                        {stat.correct} / {stat.total} 問
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 75 ? 'bg-emerald-600' : pct >= 55 ? 'bg-amber-500' : 'bg-[#C83E37]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 9 Subsections */}
            <div className="space-y-2">
              {(Object.keys(record.subsectionScores) as BjtSubsection[]).map((subId) => {
                const st = record.subsectionScores[subId];
                if (!st || st.total === 0) return null;
                const meta = SUBSECTION_MAP[subId];
                const pct = Math.round((st.correct / st.total) * 100);
                return (
                  <div key={subId} className="flex items-center gap-3 text-xs">
                    <div className="w-44 shrink-0 font-semibold text-slate-700 truncate">
                      {meta.nameJa}
                    </div>
                    <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 75 ? 'bg-emerald-600' : pct >= 55 ? 'bg-amber-500' : 'bg-[#C83E37]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="w-20 text-right font-mono font-bold text-slate-700">
                      {st.correct}/{st.total} ({pct}%)
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Level Reference Mini Table */}
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
              {BJT_LEVELS.map((lv) => (
                <span
                  key={lv.level}
                  className={`rounded px-2 py-0.5 text-[10.5px] font-semibold ${
                    lv.level === record.level
                      ? lv.badgeClass
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {lv.level}: {lv.min}–{lv.max}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Full Post-Exam Question Review (Audio Replay + Script + Chinese Explanation) */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-6 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                逐题精讲复盘（开放音频重听、倍速、日语原文脚本与考点解析）
              </h2>
              <p className="text-xs text-slate-500">
                所有错题已自动加入你的「错题本」，方便随时针对性复训。
              </p>
            </div>
            <div className="flex rounded-lg border border-slate-200 bg-white p-1 text-xs font-semibold">
              {(
                [
                  { id: 'wrong', label: `只看错题 (${wrongIds.length})` },
                  { id: 'all', label: `全部题目 (${questions.length})` },
                  { id: 'correct', label: `答对题目 (${record.correctCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={`rounded-md px-3 py-1.5 transition cursor-pointer ${
                    filterMode === tab.id
                      ? 'bg-[#1B365D] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {filteredQuestions.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                该筛选条件下没有题目。
              </div>
            ) : (
              filteredQuestions.map((q) => {
                const chosen = record.answers[q.id];
                const isRight = chosen === q.correctIndex;
                const isOpen = expandedId === q.id || (filterMode === 'wrong' && filteredQuestions.length <= 5);
                const isBookmarked = bookmarkedIds.includes(q.id);

                return (
                  <div key={q.id} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setExpandedId(expandedId === q.id ? null : q.id)}
                        className="flex flex-1 items-start gap-3 text-left cursor-pointer"
                      >
                        {isRight ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="h-5 w-5 text-[#C83E37] shrink-0 mt-0.5" />
                        )}
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-bold text-[#1B365D]">
                              {SUBSECTION_MAP[q.subsection].nameJa}
                            </span>
                            <span className="font-semibold text-slate-700">{q.topic}</span>
                            <span className="text-slate-400">
                              你的选择：{chosen !== undefined ? `選択肢 ${chosen + 1}` : '未作答'} ／ 正解：選択肢{' '}
                              {q.correctIndex + 1}
                            </span>
                          </div>
                          <div className="text-sm font-bold text-slate-900">{q.questionText}</div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(q.id)}
                          className={`rounded-lg border p-1.5 ${
                            isBookmarked
                              ? 'border-amber-300 bg-amber-50 text-amber-600'
                              : 'border-slate-200 text-slate-400 hover:text-slate-700'
                          }`}
                          title="收藏本题"
                        >
                          <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpandedId(expandedId === q.id ? null : q.id)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
                        >
                          <span>{isOpen ? '收起' : '展开精讲'}</span>
                          {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="mt-4 pl-0 sm:pl-8 space-y-4">
                        {(q.audioUrl || q.audioScript) && (
                          <CbtAudioPlayer
                            questionId={`review-${q.id}`}
                            audioUrl={q.audioUrl}
                            audioScript={q.audioScript}
                            strictExam={false}
                            autoStart={false}
                          />
                        )}

                        {q.material && <MaterialViewer material={q.material} />}

                        {q.readingPassage && (
                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 whitespace-pre-line text-xs leading-7 text-slate-800">
                            {q.readingPassage.content}
                          </div>
                        )}

                        {/* Choices with correctness highlight */}
                        <div className="grid grid-cols-1 gap-2">
                          {q.choices.map((c, cIdx) => {
                            const isAns = cIdx === q.correctIndex;
                            const isUserPick = cIdx === chosen;
                            return (
                              <div
                                key={cIdx}
                                className={`rounded-lg border px-3.5 py-2.5 text-xs flex items-start gap-2.5 ${
                                  isAns
                                    ? 'border-emerald-400 bg-emerald-50 text-emerald-950 font-semibold'
                                    : isUserPick
                                    ? 'border-red-300 bg-red-50 text-red-900'
                                    : 'border-slate-200 bg-white text-slate-700'
                                }`}
                              >
                                <span className="font-bold shrink-0">{cIdx + 1}.</span>
                                <span className="flex-1">{c}</span>
                                {isAns && (
                                  <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white shrink-0">
                                    正解
                                  </span>
                                )}
                                {isUserPick && !isAns && (
                                  <span className="rounded bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white shrink-0">
                                    你的选择
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Transcript */}
                        {q.audioScript && (
                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                            <div className="text-xs font-bold text-[#1B365D]">
                              音声スクリプト（完整对话脚本）
                            </div>
                            {q.audioScript.map((t, idx) => (
                              <div key={idx} className="flex gap-2 text-xs leading-relaxed text-slate-800">
                                <span className="font-bold text-slate-500 shrink-0 min-w-[78px]">
                                  {t.speakerLabel}：
                                </span>
                                <span>{t.text}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Explanation & Vocab */}
                        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-2">
                          <div className="text-xs font-bold text-[#1B365D]">
                            考点总结：{q.keyPointJa}
                          </div>
                          <p className="text-xs leading-6 text-slate-700">{q.explanationZh}</p>
                          {q.vocabNotes && q.vocabNotes.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {q.vocabNotes.map((v, idx) => (
                                <span
                                  key={idx}
                                  className="rounded-md border border-indigo-200 bg-white px-2.5 py-1 text-[11px] text-slate-700"
                                >
                                  <strong className="text-[#1B365D]">{v.term}</strong>（{v.reading}）：
                                  {v.meaning}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
