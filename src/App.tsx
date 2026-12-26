import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Clock,
  Database,
  Download,
  FileSpreadsheet,
  FolderOpen,
  GraduationCap,
  Headphones,
  History,
  Layers,
  Play,
  RotateCcw,
  Shuffle,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  Zap,
} from 'lucide-react';
import { BJT_PARTS, BJT_SUBSECTIONS, SUBSECTION_MAP, getBjtLevel } from './data/bjtMeta';
import type { BankPackMeta, BjtPart, BjtQuestion, BjtSubsection, ExamAttemptRecord } from './types/bjt';
import {
  buildQuick27Exam,
  buildRandomOfficial80Exam,
  deleteCustomBank,
  exportBankAsJson,
  getQuestionsByExamSet,
  getQuestionsByPart,
  getQuestionsBySubsection,
  isPortableMode,
  loadAllQuestionBanks,
  saveCustomBank,
  validateAndParseBankJson,
} from './utils/bankLoader';
import {
  addMistakeIds,
  loadBookmarkIds,
  loadExamHistory,
  loadMistakeIds,
  removeMistakeId,
  saveExamAttempt,
  toggleBookmarkId,
} from './utils/storage';
import { BjtExamGuide } from './components/BjtExamGuide';
import { CbtExamRunner } from './components/CbtExamRunner';
import { ExamResultReport } from './components/ExamResultReport';
import { KeigoFlashcards } from './components/KeigoFlashcards';

type MainTab = 'exams' | 'drills' | 'flashcards' | 'banks' | 'guide' | 'review';

interface ActiveSession {
  mode: 'full_cbt' | 'quick_cbt' | 'drill';
  title: string;
  questions: BjtQuestion[];
}

export function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('exams');
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [resultRecord, setResultRecord] = useState<ExamAttemptRecord | null>(null);

  // Dynamically loaded question banks (NOT hardcoded!)
  const [packs, setPacks] = useState<BankPackMeta[]>([]);
  const [questions, setQuestions] = useState<BjtQuestion[]>([]);
  const [questionMap, setQuestionMap] = useState<Record<string, BjtQuestion>>({});
  const [bankSource, setBankSource] = useState<'external_json' | 'portable_embedded'>('external_json');
  const [loadingBanks, setLoadingBanks] = useState(true);
  const [bankError, setBankError] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [history, setHistory] = useState<ExamAttemptRecord[]>(() => loadExamHistory());
  const [mistakeIds, setMistakeIds] = useState<string[]>(() => loadMistakeIds());
  const [bookmarkIds, setBookmarkIds] = useState<string[]>(() => loadBookmarkIds());

  const [drillPartFilter, setDrillPartFilter] = useState<'all' | BjtPart>('all');

  const refreshBanks = async () => {
    setLoadingBanks(true);
    setBankError(null);
    try {
      const loaded = await loadAllQuestionBanks();
      setPacks(loaded.packs);
      setQuestions(loaded.questions);
      setQuestionMap(loaded.questionMap);
      setBankSource(loaded.source);
    } catch (err) {
      setBankError(err instanceof Error ? err.message : '题库加载失败');
    } finally {
      setLoadingBanks(false);
    }
  };

  useEffect(() => {
    refreshBanks();
  }, []);

  const bankStats = useMemo(() => {
    const listeningCount = questions.filter((q) => q.part === 'listening').length;
    const listeningReadingCount = questions.filter((q) => q.part === 'listening_reading').length;
    const readingCount = questions.filter((q) => q.part === 'reading').length;
    return {
      total: questions.length,
      listeningCount,
      listeningReadingCount,
      readingCount,
      audioQuestionCount: listeningCount + listeningReadingCount,
    };
  }, [questions]);

  const bestScore = useMemo(() => {
    if (history.length === 0) return null;
    return Math.max(...history.map((h) => h.irtScore));
  }, [history]);

  const handleToggleBookmark = (id: string) => {
    setBookmarkIds(toggleBookmarkId(id));
  };

  const handleExamComplete = (record: ExamAttemptRecord) => {
    const nextHistory = saveExamAttempt(record);
    setHistory(nextHistory);

    const wrong = record.questionIds.filter((qId) => {
      const q = questionMap[qId];
      return q && record.answers[qId] !== q.correctIndex;
    });
    if (wrong.length > 0) {
      setMistakeIds(addMistakeIds(wrong));
    }

    setSession(null);
    setResultRecord(record);
  };

  const launchSession = (
    mode: 'full_cbt' | 'quick_cbt' | 'drill',
    title: string,
    qs: BjtQuestion[]
  ) => {
    if (qs.length === 0) return;
    setResultRecord(null);
    setSession({ mode, title, questions: qs });
  };

  const launchSubsectionDrill = (subId: BjtSubsection) => {
    const qs = getQuestionsBySubsection(questions, subId);
    const meta = SUBSECTION_MAP[subId];
    launchSession('drill', `${meta.nameJa}（${meta.nameZh}）专项训练`, qs);
  };

  const launchByIds = (ids: string[], title: string) => {
    const qs = ids.map((id) => questionMap[id]).filter(Boolean);
    launchSession('drill', title, qs);
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = validateAndParseBankJson(text, file.name);
      saveCustomBank(parsed);
      setImportNotice(`成功导入题库「${parsed.pack.nameZh}」（${parsed.questions.length} 题）！`);
      await refreshBanks();
    } catch (err) {
      setImportNotice(`导入失败：${err instanceof Error ? err.message : 'JSON 解析错误'}`);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteCustomPack = async (packId: string) => {
    deleteCustomBank(packId);
    setImportNotice('已移除该自定义题库包。');
    await refreshBanks();
  };

  // Active Exam or Drill Screen
  if (session) {
    return (
      <CbtExamRunner
        mode={session.mode}
        title={session.title}
        questions={session.questions}
        bookmarkedIds={bookmarkIds}
        onToggleBookmark={handleToggleBookmark}
        onComplete={handleExamComplete}
        onExit={() => setSession(null)}
      />
    );
  }

  // Instant IRT Result Report & Full Post-Exam Review
  if (resultRecord) {
    return (
      <ExamResultReport
        record={resultRecord}
        questionMap={questionMap}
        bookmarkedIds={bookmarkIds}
        onToggleBookmark={handleToggleBookmark}
        onRetryWrong={(wrongIds) => launchByIds(wrongIds, '本次错题集中复训')}
        onGoHome={() => setResultRecord(null)}
      />
    );
  }

  const portable = isPortableMode();
  const mock1Qs = getQuestionsByExamSet(questions, 'mock_1');
  const mock2Qs = getQuestionsByExamSet(questions, 'mock_2');
  const mock3Qs = getQuestionsByExamSet(questions, 'mock_3');
  const extraQs = getQuestionsByExamSet(questions, 'extra_bank');

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1B365D] text-white font-extrabold text-sm shadow-sm">
              BJT
            </div>
            <div className="truncate">
              <div className="flex items-center gap-2 text-sm font-extrabold tracking-tight text-[#1B365D] truncate">
                <span>BJT ビジネス日本語 CBT 模擬試験</span>
                {portable && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                    <Smartphone className="h-3 w-3" /> 离线便携版
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                外部 JSON 题库驱动 · 共 {bankStats.total} 题（含 {bankStats.audioQuestionCount} 题日语听力）
              </div>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-bold shrink-0">
            {(
              [
                { id: 'exams', label: '全真 CBT 模考', icon: Play },
                { id: 'drills', label: '九大题型专项', icon: Headphones },
                { id: 'flashcards', label: '敬语闪卡', icon: Zap },
                { id: 'banks', label: `题库文件 (${packs.length})`, icon: Database },
                { id: 'guide', label: '考情攻略', icon: BookOpen },
                { id: 'review', label: `错题 (${mistakeIds.length})`, icon: BookMarked },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 transition cursor-pointer ${
                    activeTab === item.id
                      ? 'bg-[#1B365D] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Mobile Tab Bar */}
        <div className="flex lg:hidden border-t border-slate-100 bg-slate-50 px-2 py-1.5 gap-1 overflow-x-auto text-xs font-bold">
          {(
            [
              { id: 'exams', label: '全真模考' },
              { id: 'drills', label: '专项' },
              { id: 'flashcards', label: '敬语闪卡' },
              { id: 'banks', label: `题库(${packs.length})` },
              { id: 'guide', label: '攻略' },
              { id: 'review', label: `错题(${mistakeIds.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 ${
                activeTab === item.id ? 'bg-[#1B365D] text-white' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 space-y-6">
        {loadingBanks ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-600">
            正在从本地题库文件加载题目...
          </div>
        ) : bankError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800 space-y-2">
            <div className="font-bold">本地题库加载失败</div>
            <p className="text-xs">{bankError}</p>
          </div>
        ) : (
          <>
            {/* =============================================================== */}
            {/* TAB 1: FULL CBT MOCK EXAMS HUB */}
            {/* =============================================================== */}
            {activeTab === 'exams' && (
              <>
                {/* Hero Banner */}
                <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1B365D] via-[#224372] to-[#132642] p-6 sm:p-8 text-white shadow-lg">
                  <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    <div className="lg:col-span-8 space-y-3">
                      <div className="inline-flex flex-wrap items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-sky-100">
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>
                          第1部盲听不显选项 · 仅播1遍 · 不可回退 ·{' '}
                          {bankSource === 'portable_embedded'
                            ? '手机单文件离线模式'
                            : '本地 JSON 题库实时驱动'}
                        </span>
                      </div>
                      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
                        用真实 CBT 机考标准 + 本地 {bankStats.total} 题大题库备战 BJT
                      </h1>
                      <p className="text-xs sm:text-sm leading-relaxed text-slate-200 max-w-2xl">
                        内置 <strong>3 套完整 80 题官方规格模拟卷</strong> +{' '}
                        <strong>40 题 J1/J1+ 难点强化库</strong>（共 {bankStats.total} 题），支持<strong>分层随机 80 题练习卷</strong>、<strong>一对话连考两题</strong>、<strong>第3部复查总览页</strong>、<strong>逐句点读精听</strong>与<strong>听觉敬语闪卡</strong>。
                      </p>
                    </div>

                    <div className="lg:col-span-4 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
                        <div className="text-[11px] text-sky-200">本地题库总量</div>
                        <div className="mt-1 text-2xl font-extrabold">{bankStats.total} 問</div>
                        <div className="text-[10.5px] text-slate-300">{packs.length} 个独立 JSON 题包</div>
                      </div>
                      <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
                        <div className="text-[11px] text-sky-200">日语听力/听读解题</div>
                        <div className="mt-1 text-2xl font-extrabold">{bankStats.audioQuestionCount} 問</div>
                        <div className="text-[10.5px] text-slate-300">
                          {portable ? '手机多角色语音引擎' : '多角色神经网络 MP3'}
                        </div>
                      </div>
                      <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
                        <div className="text-[11px] text-sky-200">最高模拟 IRT 分</div>
                        <div className="mt-1 text-2xl font-extrabold">
                          {bestScore !== null ? `${bestScore}` : '—'}
                        </div>
                        <div className="text-[10.5px] text-slate-300">
                          {bestScore !== null ? `级别 ${getBjtLevel(bestScore).level}` : '尚未完成模考'}
                        </div>
                      </div>
                      <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
                        <div className="text-[11px] text-sky-200">错题本待攻克</div>
                        <div className="mt-1 text-2xl font-extrabold">{mistakeIds.length} 問</div>
                        <div className="text-[10.5px] text-slate-300">自动收录随时复训</div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Primary Mock Exam Cards (3 Full 80-Q Official-Spec Exams) */}
                <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {/* Mock Set 1 */}
                  <div className="flex flex-col justify-between rounded-2xl border-2 border-[#1B365D] bg-white p-5 shadow-md">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#1B365D] px-2.5 py-0.5 text-[11px] font-bold text-white">
                          第 1 套完整卷
                        </span>
                        <span className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                          <Clock className="h-3.5 w-3.5" /> {mock1Qs.length} 問
                        </span>
                      </div>
                      <h2 className="text-base font-extrabold text-slate-900">
                        第1回 全真 CBT 标准卷（80 問）
                      </h2>
                      <p className="text-xs leading-relaxed text-slate-600">
                        名片礼仪、电话内外有别、客诉初动、四半期売上グラフ、报销规程、与信管理、下请法与禀议审批等核心职场必考场景。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        launchSession('full_cbt', '第1回 全真 CBT 模拟考试（80問）', mock1Qs)
                      }
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B365D] py-2.5 text-xs font-bold text-white shadow hover:bg-[#132846] transition cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>开始第 1 套 80 题 CBT</span>
                    </button>
                  </div>

                  {/* Mock Set 2 */}
                  <div className="flex flex-col justify-between rounded-2xl border-2 border-[#0F766E] bg-white p-5 shadow-md">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#0F766E] px-2.5 py-0.5 text-[11px] font-bold text-white">
                          第 2 套完整卷
                        </span>
                        <span className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                          <Clock className="h-3.5 w-3.5" /> {mock2Qs.length} 問
                        </span>
                      </div>
                      <h2 className="text-base font-extrabold text-slate-900">
                        第2回 全真 CBT 强化卷（80 問）
                      </h2>
                      <p className="text-xs leading-relaxed text-slate-600">
                        参考《公式模擬テスト》《模試と対策》高频考点：奉茶伴手礼、気が置けない、相見積り、棚卸し、折线图逆转、交际费税前1万与SLA。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        launchSession('full_cbt', '第2回 全真 CBT 强化模拟考（80問）', mock2Qs)
                      }
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] py-2.5 text-xs font-bold text-white shadow hover:bg-[#0D625B] transition cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>开始第 2 套 80 题 CBT</span>
                    </button>
                  </div>

                  {/* Mock Set 3 */}
                  <div className="flex flex-col justify-between rounded-2xl border-2 border-[#C83E37] bg-white p-5 shadow-md">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#C83E37] px-2.5 py-0.5 text-[11px] font-bold text-white">
                          NEW · 第 3 套实战卷
                        </span>
                        <span className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                          <Clock className="h-3.5 w-3.5" /> {mock3Qs.length} 問
                        </span>
                      </div>
                      <h2 className="text-base font-extrabold text-slate-900">
                        第3回 连问 & 数值专练卷（80 問）
                      </h2>
                      <p className="text-xs leading-relaxed text-slate-600">
                        新增真实 BJT「一对话连考两题（連問）」、电话分机/营业日/税额/盈亏平衡点数值陷阱、发票制度、該非判定、PBR与生成式AI规范。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        launchSession('full_cbt', '第3回 连问&数值专练 CBT（80問）', mock3Qs)
                      }
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#C83E37] py-2.5 text-xs font-bold text-white shadow hover:bg-[#AD322C] transition cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>开始第 3 套 80 题 CBT</span>
                    </button>
                  </div>
                </section>

                {/* Secondary Exam Modes Row */}
                <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  {/* Random 80-Q Stratified Practice Pool */}
                  <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-indigo-300 transition">
                    <div className="space-y-2">
                      <span className="inline-block rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-[#1B365D]">
                        分层随机练习卷（非等值卷）
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900">
                        全库分层随机 80 题练习卷
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-600">
                        从当前 {bankStats.total} 题中按官方 9 大题型配比（5+10+10 / 5+10+10 / 10+10+10）分层抽取 80 题，连问题组整组保留不被拆散。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          const drawn = buildRandomOfficial80Exam(questions);
                          launchSession('full_cbt', '全库分层随机 80 题 CBT 练习卷', drawn);
                        } catch (err) {
                          setBankError(err instanceof Error ? err.message : '随机组卷失败，题库题量不足。');
                        }
                      }}
                      className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1B365D] py-2.5 text-xs font-bold text-white hover:bg-[#132846] cursor-pointer"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      <span>分层随机抽取 80 题</span>
                    </button>
                  </div>

                  {/* Quick 27-Q CBT */}
                  <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-red-300 transition">
                    <div className="space-y-2">
                      <span className="inline-block rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-[#C83E37]">
                        35 分钟全题型快速体验
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900">
                        全 9 题型快速练习（27 問）
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-600">
                        从 9 个官方小题型各随机抽 3 题，快速体验盲听、图表先读与 2 秒自动切题节奏（短卷仅看趋势，估分请做完整 80 题）。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        launchSession(
                          'quick_cbt',
                          '全题型快速体验练习（27問）',
                          buildQuick27Exam(questions)
                        )
                      }
                      className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#C83E37] py-2.5 text-xs font-bold text-white hover:bg-[#AD322C] cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>立即开始 27 题练习</span>
                    </button>
                  </div>

                  {/* J1+ Extra Bank 40 Qs */}
                  <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-amber-300 transition">
                    <div className="space-y-2">
                      <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                        J1 / J1+ 冲刺 480+ 分
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900">
                        高频难点专项库（{extraQs.length} 問）
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-600">
                        聚焦二重敬语辨错、汇率锁汇、专利共有谈判、质量召回公关、ESG 与 BCP 灾备等高分拉开差距的硬核题。
                      </p>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          launchSession('quick_cbt', `J1+ 难点库 CBT（${extraQs.length}問）`, extraQs)
                        }
                        className="flex items-center justify-center gap-1 rounded-xl bg-amber-700 py-2.5 text-xs font-bold text-white hover:bg-amber-800 cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>CBT 考测</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          launchSession('drill', `J1+ 难点库精练（${extraQs.length}問）`, extraQs)
                        }
                        className="flex items-center justify-center gap-1 rounded-xl border border-amber-700 bg-white py-2.5 text-xs font-bold text-amber-800 hover:bg-amber-50 cursor-pointer"
                      >
                        <GraduationCap className="h-3.5 w-3.5" />
                        <span>逐题精讲</span>
                      </button>
                    </div>
                  </div>
                </section>

                {/* Part-by-Part Quick Practice Strip */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        按三大部门专项突击（专治听力薄弱环节）
                      </h3>
                      <p className="text-xs text-slate-500">
                        想连续猛刷第1部纯盲听或第2部图表听读解？直接按部门进入严格盲练或精讲模式。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('drills')}
                      className="text-xs font-bold text-[#1B365D] hover:underline cursor-pointer"
                    >
                      查看全部 9 大细分题型 →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {(['listening', 'listening_reading', 'reading'] as BjtPart[]).map((partId) => {
                      const p = BJT_PARTS[partId];
                      const qs = getQuestionsByPart(questions, partId);
                      return (
                        <div
                          key={partId}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-bold text-[#1B365D]">{p.nameJa}</span>
                              <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                                {qs.length} 問
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{p.summaryZh}</p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                launchSession('quick_cbt', `${p.nameJa} 严格CBT（${qs.length}問）`, qs)
                              }
                              className="flex-1 rounded-lg bg-[#1B365D] py-2 text-xs font-bold text-white hover:bg-[#132846] cursor-pointer"
                            >
                              严格 CBT 盲练
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                launchSession('drill', `${p.nameJa} 精听精讲（${qs.length}問）`, qs)
                              }
                              className="flex-1 rounded-lg border border-slate-300 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              精讲练习
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            {/* =============================================================== */}
            {/* TAB 2: 9 SUBSECTIONS DRILLS */}
            {/* =============================================================== */}
            {activeTab === 'drills' && (
              <section className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-xl font-extrabold text-slate-900">九大官方题型专项突破</h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                      专项训练默认开启第1部「盲听隐选项模式」，答完可立即核对答案、倍速重听、展开完整日语对话脚本与中文考点精讲。
                    </p>
                  </div>
                  <div className="flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold">
                    {(
                      [
                        { id: 'all', label: `全部 (${bankStats.total})` },
                        { id: 'listening', label: `第1部 聴解 (${bankStats.listeningCount})` },
                        {
                          id: 'listening_reading',
                          label: `第2部 聴読解 (${bankStats.listeningReadingCount})`,
                        },
                        { id: 'reading', label: `第3部 読解 (${bankStats.readingCount})` },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setDrillPartFilter(f.id)}
                        className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                          drillPartFilter === f.id
                            ? 'bg-[#1B365D] text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {BJT_SUBSECTIONS.filter(
                    (s) => drillPartFilter === 'all' || s.part === drillPartFilter
                  ).map((sub) => {
                    const qs = getQuestionsBySubsection(questions, sub.id);
                    const partInfo = BJT_PARTS[sub.part];
                    return (
                      <div
                        key={sub.id}
                        className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-[#1B365D]/40 hover:shadow-md transition"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-[#1B365D]">
                              {partInfo.nameJa}
                            </span>
                            <span className="text-xs font-mono font-bold text-slate-600">
                              {qs.length} 問収録
                            </span>
                          </div>
                          <div>
                            <h3 className="text-base font-extrabold text-slate-900">{sub.nameJa}</h3>
                            <div className="text-xs font-medium text-slate-500">{sub.nameZh}</div>
                          </div>
                          <p className="text-xs leading-relaxed text-slate-600">{sub.descriptionZh}</p>
                          <div className="rounded-lg bg-amber-50/80 border border-amber-200/70 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900">
                            {sub.cbtRuleNote}
                          </div>
                        </div>

                        <div className="mt-4 flex gap-2 pt-3 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => launchSubsectionDrill(sub.id)}
                            className="flex-1 rounded-xl bg-[#1B365D] py-2 text-xs font-bold text-white hover:bg-[#132846] cursor-pointer"
                          >
                            精听/精练 ({qs.length}問)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              launchSession('quick_cbt', `${sub.nameJa} 严格CBT测验`, qs)
                            }
                            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            CBT 考测
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* =============================================================== */}
            {/* TAB 2.5: AUDITORY KEIGO & BUSINESS FLASHCARDS */}
            {/* =============================================================== */}
            {activeTab === 'flashcards' && <KeigoFlashcards />}

            {/* =============================================================== */}
            {/* TAB 3: LOCAL JSON QUESTION BANK MANAGER */}
            {/* =============================================================== */}
            {activeTab === 'banks' && (
              <section className="space-y-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <FolderOpen className="h-5 w-5 text-[#1B365D]" />
                      <h1 className="text-lg font-extrabold text-slate-900">
                        本地 JSON 题库文件管理（非写死 · 可自由扩充与导入导出）
                      </h1>
                    </div>
                    <p className="text-xs text-slate-600">
                      {bankSource === 'portable_embedded'
                        ? '当前处于单文件离线便携版：已内置全部本地题库文件，且仍可随时从手机/电脑导入额外 JSON 题库包。'
                        : '当前直接读取本地目录 public/question-banks/*.json 下的外部题库文件。你可以直接编辑/新增 JSON 文件，或通过下方按钮导入朋友分享的题库。'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportJsonFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-1.5 rounded-xl bg-[#1B365D] px-4 py-2.5 text-xs font-bold text-white shadow hover:bg-[#132846] cursor-pointer"
                    >
                      <Upload className="h-4 w-4" />
                      <span>导入本地 JSON 题库</span>
                    </button>
                  </div>
                </div>

                {importNotice && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs font-semibold text-[#1B365D]">
                    {importNotice}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {packs.map((pack) => {
                    const packQs = getQuestionsByExamSet(questions, pack.examSet);
                    const p1 = packQs.filter((q) => q.part === 'listening').length;
                    const p2 = packQs.filter((q) => q.part === 'listening_reading').length;
                    const p3 = packQs.filter((q) => q.part === 'reading').length;

                    return (
                      <div
                        key={pack.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                              <Layers className="h-3 w-3 text-[#1B365D]" />
                              {pack.file}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                pack.isCustom
                                  ? 'bg-teal-100 text-teal-800'
                                  : 'bg-indigo-50 text-[#1B365D]'
                              }`}
                            >
                              {pack.isCustom ? '用户导入 JSON' : '本地题库文件'} · {packQs.length} 問
                            </span>
                          </div>

                          <div>
                            <h3 className="text-base font-extrabold text-slate-900">{pack.nameZh}</h3>
                            <div className="text-[11px] font-medium text-slate-500">{pack.name}</div>
                          </div>
                          <p className="text-xs leading-relaxed text-slate-600">{pack.description}</p>
                          <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-slate-600">
                            <span className="rounded bg-slate-50 border border-slate-200 px-2 py-0.5">
                              聴解 {p1}
                            </span>
                            <span className="rounded bg-slate-50 border border-slate-200 px-2 py-0.5">
                              聴読解 {p2}
                            </span>
                            <span className="rounded bg-slate-50 border border-slate-200 px-2 py-0.5">
                              読解 {p3}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() =>
                              launchSession(
                                packQs.length >= 60 ? 'full_cbt' : 'quick_cbt',
                                pack.nameZh,
                                packQs
                              )
                            }
                            className="flex-1 rounded-xl bg-[#1B365D] py-2 text-xs font-bold text-white hover:bg-[#132846] cursor-pointer"
                          >
                            CBT 模考
                          </button>
                          <button
                            type="button"
                            onClick={() => launchSession('drill', `${pack.nameZh}（精练）`, packQs)}
                            className="flex-1 rounded-xl border border-slate-300 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            逐题精练
                          </button>
                          <button
                            type="button"
                            onClick={() => exportBankAsJson(pack, packQs)}
                            title="导出为 JSON 题库文件"
                            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>导出 JSON</span>
                          </button>
                          {pack.isCustom && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomPack(pack.id)}
                              title="移除此导入题库"
                              className="rounded-xl border border-red-200 bg-red-50 p-2 text-red-600 hover:bg-red-100 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* =============================================================== */}
            {/* TAB 4: EXAM GUIDE */}
            {/* =============================================================== */}
            {activeTab === 'guide' && <BjtExamGuide />}

            {/* =============================================================== */}
            {/* TAB 5: MISTAKE NOTEBOOK, BOOKMARKS & SCORE HISTORY */}
            {/* =============================================================== */}
            {activeTab === 'review' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="rounded-2xl border border-red-200 bg-white p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <RotateCcw className="h-4 w-4 text-[#C83E37]" />
                        <span>我的错题本（{mistakeIds.length} 問）</span>
                      </h2>
                      {mistakeIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            launchByIds(mistakeIds, `错题本集中重做（${mistakeIds.length}問）`)
                          }
                          className="rounded-lg bg-[#C83E37] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#AD322C] cursor-pointer"
                        >
                          重做全部错题
                        </button>
                      )}
                    </div>

                    {mistakeIds.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4">
                        暂无错题记录。完成模拟考试或专项练习后，答错的题目会自动收录于此。
                      </p>
                    ) : (
                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 pr-1">
                        {mistakeIds.map((id) => {
                          const q = questionMap[id];
                          if (!q) return null;
                          return (
                            <div
                              key={id}
                              className="py-2.5 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-[#1B365D]">
                                    {SUBSECTION_MAP[q.subsection].nameJa}
                                  </span>
                                  <span className="font-semibold text-slate-800 truncate">
                                    {q.topic}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                                  {q.keyPointJa}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => launchByIds([id], `错题单题复训：${q.topic}`)}
                                  className="rounded border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                  重练
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setMistakeIds(removeMistakeId(id))}
                                  title="已掌握，移出错题本"
                                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <BookMarked className="h-4 w-4 text-amber-600" />
                        <span>重点收藏夹（{bookmarkIds.length} 問）</span>
                      </h2>
                      {bookmarkIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            launchByIds(bookmarkIds, `重点收藏题集中练习（${bookmarkIds.length}問）`)
                          }
                          className="rounded-lg bg-[#1B365D] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#132846] cursor-pointer"
                        >
                          练习收藏题
                        </button>
                      )}
                    </div>

                    {bookmarkIds.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4">
                        做题或复盘时点击右上角「收藏」按钮，即可将经典敬语/陷阱题加入收藏夹。
                      </p>
                    ) : (
                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 pr-1">
                        {bookmarkIds.map((id) => {
                          const q = questionMap[id];
                          if (!q) return null;
                          return (
                            <div
                              key={id}
                              className="py-2.5 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                    {SUBSECTION_MAP[q.subsection].nameJa}
                                  </span>
                                  <span className="font-semibold text-slate-800 truncate">
                                    {q.topic}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                                  {q.keyPointJa}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => launchByIds([id], `收藏单题复训：${q.topic}`)}
                                className="rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 shrink-0 cursor-pointer"
                              >
                                去练习
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Exam Attempt History */}
                <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                  <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <History className="h-4 w-4 text-[#1B365D]" />
                      <span>历史模拟成绩记录（点击查看完整 IRT 报告与解析）</span>
                    </div>
                    <span className="text-xs text-slate-500">共 {history.length} 次记录</span>
                  </div>

                  {history.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">
                      还没有考试记录，快去「全真 CBT 模考」完成你的第一次测试吧！
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600">
                            <th className="px-4 py-2.5 font-bold">测试名称</th>
                            <th className="px-4 py-2.5 font-bold">日期</th>
                            <th className="px-4 py-2.5 font-bold">正答数</th>
                            <th className="px-4 py-2.5 font-bold">推定 IRT 分</th>
                            <th className="px-4 py-2.5 font-bold">等级</th>
                            <th className="px-4 py-2.5 font-bold text-right">操作</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {history.map((rec) => {
                            const lv = getBjtLevel(rec.irtScore);
                            return (
                              <tr key={rec.id} className="hover:bg-slate-50">
                                <td className="px-4 py-3 font-bold text-slate-800">{rec.label}</td>
                                <td className="px-4 py-3 text-slate-500">
                                  {new Date(rec.timestamp).toLocaleString('zh-CN', {
                                    month: '2-digit',
                                    day: '2-digit',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </td>
                                <td className="px-4 py-3 font-mono font-semibold text-slate-700">
                                  {rec.correctCount} / {rec.totalQuestions}
                                </td>
                                <td className="px-4 py-3 font-mono font-extrabold text-[#1B365D]">
                                  {rec.irtScore} 点
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`rounded px-2 py-0.5 text-[11px] font-bold ${lv.badgeClass}`}
                                  >
                                    {rec.level}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setResultRecord(rec)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-[#1B365D] hover:bg-indigo-100 cursor-pointer"
                                  >
                                    <FileSpreadsheet className="h-3.5 w-3.5" />
                                    <span>查看报告与精讲</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-[11px] text-slate-500">
        BJT ビジネス日本語能力テスト CBT 全真模擬システム · 共加载 {bankStats.total} 题（{packs.length} 个本地 JSON 题库）·{' '}
        {portable ? '单文件离线便携版（免服务器运行）' : '本地服务器模式'}
      </footer>
    </div>
  );
}

export default App;
