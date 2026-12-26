import type {
  BjtPart,
  BjtQuestion,
  BjtSubsection,
  IrtDiagnostics,
  IrtTierStat,
  PartRankInfo,
  SubsectionMeta,
} from '../types/bjt';

export const BJT_PARTS: Record<
  BjtPart,
  {
    id: BjtPart;
    order: number;
    nameJa: string;
    nameZh: string;
    officialCount: number;
    officialMinutes: number;
    canGoBack: boolean;
    audioPlayOnce: boolean;
    hideChoicesInExam: boolean;
    summaryZh: string;
  }
> = {
  listening: {
    id: 'listening',
    order: 1,
    nameJa: '第1部 聴解テスト',
    nameZh: '第1部 听解（纯听力）',
    officialCount: 25,
    officialMinutes: 45,
    canGoBack: false,
    audioPlayOnce: true,
    hideChoicesInExam: true,
    summaryZh: '画面仅显示场景图或提示，四个选项全部通过音频朗读且不显示文字，音频仅播放一次，播完后 1–2 秒自动跳转下一题，不可返回。',
  },
  listening_reading: {
    id: 'listening_reading',
    order: 2,
    nameJa: '第2部 聴読解テスト',
    nameZh: '第2部 听读解（看图/表+听音频）',
    officialCount: 25,
    officialMinutes: 30,
    canGoBack: false,
    audioPlayOnce: true,
    hideChoicesInExam: false,
    summaryZh: '以真实商务邮件、信函、日程表、进度表及图表等日常办公资料为主，结合对话音频交叉比对；音频播完 1–2 秒自动跳转，不可返回。',
  },
  reading: {
    id: 'reading',
    order: 3,
    nameJa: '第3部 読解テスト',
    nameZh: '第3部 读解（商务阅读）',
    officialCount: 30,
    officialMinutes: 30,
    canGoBack: true,
    audioPlayOnce: false,
    hideChoicesInExam: false,
    summaryZh: '30分钟完成 3 大节各 10 题（商务语法与词汇 / 敬语与自谦语表达 / 商务信函与邮件阅读）。可在限时内自由跳转、标记复查。',
  },
};

export const BJT_SUBSECTIONS: SubsectionMeta[] = [
  {
    id: 'p1_context',
    part: 'listening',
    nameJa: '場面把握問題',
    nameZh: '场面把握问题',
    officialCount: 5,
    descriptionZh: '观看商务场景图，听取状况说明或短对话，从纯音频朗读的4个选项中选出最符合现场礼仪或状况的一项。',
    cbtRuleNote: '选项不显示文字 · 播完2秒自动跳题 · 不可返回',
  },
  {
    id: 'p1_spoken',
    part: 'listening',
    nameJa: '発言聴解問題',
    nameZh: '发言听解问题',
    officialCount: 10,
    descriptionZh: '听取一段职场发言或简短对话，快速判断对方意图、敬语对象或选出最恰当的商务回应。',
    cbtRuleNote: '选项不显示文字 · 播完2秒自动跳题 · 不可返回',
  },
  {
    id: 'p1_unified',
    part: 'listening',
    nameJa: '総合聴解問題',
    nameZh: '综合听解问题',
    officialCount: 10,
    descriptionZh: '听取较长的商务电话、会议讨论或社内通知，抓住转折、最终决定与后续行动要点。',
    cbtRuleNote: '选项不显示文字 · 播完2秒自动跳题 · 不可返回',
  },
  {
    id: 'p2_situation',
    part: 'listening_reading',
    nameJa: '状況把握問題',
    nameZh: '状况把握问题',
    officialCount: 5,
    descriptionZh: '对照席次图、办公楼层图、组织架构图或流程图等视觉信息，结合对话音频做出准确判断。',
    cbtRuleNote: '预读图表 · 音频仅1遍 · 不可返回',
  },
  {
    id: 'p2_material',
    part: 'listening_reading',
    nameJa: '資料聴読解問題',
    nameZh: '资料听读解问题',
    officialCount: 10,
    descriptionZh: '边看日程表、项目进度表、报价单、商务邮件或数据图表等实务资料，边听取补充/变更说明完成判断或匹配。',
    cbtRuleNote: '预读办公资料 · 播完2秒自动跳题 · 不可返回',
  },
  {
    id: 'p2_unified',
    part: 'listening_reading',
    nameJa: '総合聴読解問題',
    nameZh: '综合听读解问题',
    officialCount: 10,
    descriptionZh: '阅读真实商务邮件、信函、出差日程或项目进度通知，结合多人讨论音频判断最终变更后的方案、时间或负责人。',
    cbtRuleNote: '预读邮件/日程 · 播完2秒自动跳题 · 不可返回',
  },
  {
    id: 'p3_vocab_grammar',
    part: 'reading',
    nameJa: '語彙・文法問題',
    nameZh: '商务语法・词汇（10题）',
    officialCount: 10,
    descriptionZh: '考察高频商务语法接续（〜につき/〜かねる/〜にあたって/〜をもって）、正式搭配与书面商务词汇。',
    cbtRuleNote: '30分钟共享 · 可自由跳转与标记复查',
  },
  {
    id: 'p3_expression',
    part: 'reading',
    nameJa: '表現読解問題',
    nameZh: '敬语・自谦语表达（10题）',
    officialCount: 10,
    descriptionZh: '专项考察商务邮件与对话中的尊敬语、谦让语（自谦语）、丁重语区分、内外关系、双重敬语纠错与缓冲措辞替换。',
    cbtRuleNote: '30分钟共享 · 可自由跳转与标记复查',
  },
  {
    id: 'p3_unified',
    part: 'reading',
    nameJa: '総合読解問題',
    nameZh: '信函・邮件综合阅读（10题）',
    officialCount: 10,
    descriptionZh: '速读真实商务往来邮件、正式信函、致歉/变更通知与社内规章（含一信多问连问），精准提取条件、截止日与后续动作。',
    cbtRuleNote: '30分钟共享 · 可自由跳转与标记复查',
  },
];

export const SUBSECTION_MAP: Record<BjtSubsection, SubsectionMeta> = BJT_SUBSECTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<BjtSubsection, SubsectionMeta>
);

export interface BjtLevelInfo {
  level: 'J1+' | 'J1' | 'J2' | 'J3' | 'J4' | 'J5';
  min: number;
  max: number;
  titleJa: string;
  descZh: string;
  color: string;
  bgClass: string;
  badgeClass: string;
}

export const BJT_LEVELS: BjtLevelInfo[] = [
  {
    level: 'J1+',
    min: 600,
    max: 800,
    titleJa: 'あらゆるビジネス場面で十分にコミュニケーションがとれる',
    descZh: '能在各种复杂商务场景中游刃有余地沟通、谈判与管理（顶配商业母语级水准）。',
    color: '#991B1B',
    bgClass: 'bg-red-50 border-red-200',
    badgeClass: 'bg-[#991B1B] text-white',
  },
  {
    level: 'J1',
    min: 530,
    max: 599,
    titleJa: '幅広いビジネス場面で適切なコミュニケーションがとれる',
    descZh: '能在广泛的商务场景中得体沟通，胜任日企正式商务谈判与汇报（远超480分高度人才加分线）。',
    color: '#1B365D',
    bgClass: 'bg-indigo-50 border-indigo-200',
    badgeClass: 'bg-[#1B365D] text-white',
  },
  {
    level: 'J2',
    min: 420,
    max: 529,
    titleJa: '限定されたビジネス場面で適切なコミュニケーションがとれる',
    descZh: '能在常见商务场景中得体沟通。480分以上可获日本高度人才签证15分加分（与JLPT N1同等加分）。',
    color: '#0F766E',
    bgClass: 'bg-teal-50 border-teal-200',
    badgeClass: 'bg-teal-700 text-white',
  },
  {
    level: 'J3',
    min: 320,
    max: 419,
    titleJa: '限定されたビジネス場面である程度のコミュニケーションがとれる',
    descZh: '具备基本职场沟通能力。400分以上常作为特定签证/就职门槛或高度人才10分加分线（与N2相当）。',
    color: '#B45309',
    bgClass: 'bg-amber-50 border-amber-200',
    badgeClass: 'bg-amber-700 text-white',
  },
  {
    level: 'J4',
    min: 200,
    max: 319,
    titleJa: '限定されたビジネス場面で最低限のコミュニケーションがとれる',
    descZh: '仅能应对非常有限的基础职场对话，听觉敬语和商务书面表达仍需系统训练。',
    color: '#475569',
    bgClass: 'bg-slate-50 border-slate-200',
    badgeClass: 'bg-slate-600 text-white',
  },
  {
    level: 'J5',
    min: 0,
    max: 199,
    titleJa: 'ビジネス場面でのコミュニケーション能力はほとんどない',
    descZh: '尚未掌握基本商务日语听读能力，建议从高频商务敬语与场景听力开始积累。',
    color: '#64748B',
    bgClass: 'bg-slate-100 border-slate-300',
    badgeClass: 'bg-slate-500 text-white',
  },
];

export function getBjtLevel(score: number): BjtLevelInfo {
  for (const lvl of BJT_LEVELS) {
    if (score >= lvl.min) return lvl;
  }
  return BJT_LEVELS[BJT_LEVELS.length - 1];
}

/**
 * 3-Parameter Logistic (3PL) IRT item parameters calibrated by BJT difficulty band (1..5).
 *   a: discrimination parameter
 *   b: item difficulty on standard latent ability scale (theta)
 *   c: pseudo-guessing floor for 4-choice items (~0.25)
 */
const IRT_3PL_PARAMS: Record<1 | 2 | 3 | 4 | 5, { a: number; b: number; c: number }> = {
  1: { a: 0.95, b: -1.8, c: 0.22 },
  2: { a: 1.05, b: -1.1, c: 0.23 },
  3: { a: 1.15, b: -0.35, c: 0.24 },
  4: { a: 1.3, b: 0.45, c: 0.25 },
  5: { a: 1.45, b: 1.35, c: 0.25 },
};

const IRT_SCALING_D = 1.702;

function get3plProb(theta: number, difficulty: 1 | 2 | 3 | 4 | 5): number {
  const { a, b, c } = IRT_3PL_PARAMS[difficulty] ?? IRT_3PL_PARAMS[3];
  const z = Math.max(-30, Math.min(30, IRT_SCALING_D * a * (theta - b)));
  return c + (1 - c) / (1 + Math.exp(-z));
}

/**
 * Expected A Posteriori (EAP) estimation of latent ability theta under the 3PL IRT model
 * using 121-point quadrature over [-3.6, +3.6] with N(0, 1.35^2) prior.
 */
function estimateThetaEap(
  questions: BjtQuestion[],
  answers: Record<string, number>,
  priorSd = 1.35
): { theta: number; seTheta: number } {
  if (questions.length === 0) {
    return { theta: 0, seTheta: priorSd };
  }

  const gridCount = 121;
  const minTheta = -3.6;
  const maxTheta = 3.6;
  const step = (maxTheta - minTheta) / (gridCount - 1);

  const logPost = new Float64Array(gridCount);
  let maxLogPost = -Infinity;

  for (let i = 0; i < gridCount; i++) {
    const theta = minTheta + i * step;
    let lp = -0.5 * (theta / priorSd) * (theta / priorSd);

    for (let j = 0; j < questions.length; j++) {
      const q = questions[j];
      const p = get3plProb(theta, q.difficulty);
      const isRight = answers[q.id] === q.correctIndex;
      lp += isRight ? Math.log(p) : Math.log(1 - p);
    }

    logPost[i] = lp;
    if (lp > maxLogPost) {
      maxLogPost = lp;
    }
  }

  let sumW = 0;
  let sumT = 0;
  let sumT2 = 0;

  for (let i = 0; i < gridCount; i++) {
    const theta = minTheta + i * step;
    const w = Math.exp(logPost[i] - maxLogPost);
    sumW += w;
    sumT += w * theta;
    sumT2 += w * theta * theta;
  }

  const mean = sumW > 0 ? sumT / sumW : 0;
  const variance = sumW > 0 ? Math.max(0.01, sumT2 / sumW - mean * mean) : priorSd * priorSd;

  return {
    theta: mean,
    seTheta: Math.sqrt(variance),
  };
}

/**
 * Drasgow standardized log-likelihood person-fit index (l_z).
 * Strongly negative values (< -1.35) signal inconsistent responses (e.g., missing easy items while guessing hard ones).
 */
function computePersonFitLz(
  questions: BjtQuestion[],
  answers: Record<string, number>,
  theta: number
): number {
  if (questions.length < 5) return 0;

  let obsLogLik = 0;
  let expLogLik = 0;
  let varLogLik = 0;

  for (const q of questions) {
    const p = Math.min(0.9999, Math.max(0.0001, get3plProb(theta, q.difficulty)));
    const qProb = 1 - p;
    const u = answers[q.id] === q.correctIndex ? 1 : 0;

    obsLogLik += u * Math.log(p) + (1 - u) * Math.log(qProb);
    expLogLik += p * Math.log(p) + qProb * Math.log(qProb);

    const logit = Math.log(p / qProb);
    varLogLik += p * qProb * logit * logit;
  }

  if (varLogLik <= 1e-6) return 0;
  return (obsLogLik - expLogLik) / Math.sqrt(varLogLik);
}

function thetaToBjtScore(theta: number, correctCount: number, total: number): number {
  if (total === 0 || correctCount === 0) return 0;
  if (correctCount === total && total >= 20) return 800;
  // Anchored so theta = 0 -> 420 (J2 boundary), theta = +0.55 -> ~497 (above 480 HSP line),
  // theta = +1.0 -> ~560 (J1), theta = +1.5 -> ~630 (J1+), pure 25% guessing -> ~140 (J5).
  const scaled = Math.round(420 + theta * 140);
  return Math.max(0, Math.min(800, scaled));
}

function thetaToPartRank(
  theta: number,
  correctCount: number,
  total: number
): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
  if (total === 0 || correctCount === 0) return 1;
  if (correctCount === total && total >= 5) return 7;
  if (theta >= 1.35) return 7;
  if (theta >= 0.8) return 6;
  if (theta >= 0.25) return 5;
  if (theta >= -0.3) return 4;
  if (theta >= -0.85) return 3;
  if (theta >= -1.4) return 2;
  return 1;
}

function makeTierStat(correct: number, total: number): IrtTierStat {
  return {
    correct,
    total,
    rate: total > 0 ? Math.round((correct / total) * 100) : 0,
  };
}

/**
 * 3PL IRT (Item Response Theory) EAP 0–800 score calculation.
 * Estimates latent ability theta using 3PL logistic probabilities (with c ≈ 0.25 guessing floor),
 * computes official-style 1–7 part ability ranks (部門別ランク), and generates response-pattern diagnostics.
 */
export function calculateIrtScore(
  questions: BjtQuestion[],
  answers: Record<string, number>
): {
  irtScore: number;
  level: BjtLevelInfo['level'];
  correctCount: number;
  partScores: Record<BjtPart, { correct: number; total: number }>;
  subsectionScores: Partial<Record<BjtSubsection, { correct: number; total: number }>>;
  partRanks: Partial<Record<BjtPart, PartRankInfo>>;
  irtDiagnostics: IrtDiagnostics;
} {
  const partScores: Record<BjtPart, { correct: number; total: number }> = {
    listening: { correct: 0, total: 0 },
    listening_reading: { correct: 0, total: 0 },
    reading: { correct: 0, total: 0 },
  };
  const partQuestions: Record<BjtPart, BjtQuestion[]> = {
    listening: [],
    listening_reading: [],
    reading: [],
  };
  const subsectionScores: Partial<Record<BjtSubsection, { correct: number; total: number }>> = {};

  let correctCount = 0;
  let fCorrect = 0;
  let fTotal = 0;
  let cCorrect = 0;
  let cTotal = 0;
  let hCorrect = 0;
  let hTotal = 0;

  for (const q of questions) {
    partScores[q.part].total += 1;
    partQuestions[q.part].push(q);
    if (!subsectionScores[q.subsection]) {
      subsectionScores[q.subsection] = { correct: 0, total: 0 };
    }
    subsectionScores[q.subsection]!.total += 1;

    const isRight = answers[q.id] === q.correctIndex;
    if (isRight) {
      correctCount += 1;
      partScores[q.part].correct += 1;
      subsectionScores[q.subsection]!.correct += 1;
    }

    if (q.difficulty <= 3) {
      fTotal += 1;
      if (isRight) fCorrect += 1;
    } else if (q.difficulty === 4) {
      cTotal += 1;
      if (isRight) cCorrect += 1;
    } else {
      hTotal += 1;
      if (isRight) hCorrect += 1;
    }
  }

  // Overall 3PL EAP estimation
  const { theta, seTheta } = estimateThetaEap(questions, answers);
  const irtScore = thetaToBjtScore(theta, correctCount, questions.length);
  const level = getBjtLevel(irtScore).level;
  const personFitLz = computePersonFitLz(questions, answers, theta);

  // Per-part 3PL EAP -> Official-style 1..7 Part Ability Ranks (部門別ランク)
  const partRanks: Partial<Record<BjtPart, PartRankInfo>> = {};
  for (const p of ['listening', 'listening_reading', 'reading'] as BjtPart[]) {
    const pQs = partQuestions[p];
    if (pQs.length > 0) {
      const pEst = estimateThetaEap(pQs, answers);
      partRanks[p] = {
        rank: thetaToPartRank(pEst.theta, partScores[p].correct, pQs.length),
        theta: Number(pEst.theta.toFixed(2)),
      };
    }
  }

  const tiers = {
    foundation: makeTierStat(fCorrect, fTotal),
    core: makeTierStat(cCorrect, cTotal),
    challenge: makeTierStat(hCorrect, hTotal),
  };

  // Classify response pattern for actionable BJT strategy feedback
  const isGuessingDiscount =
    fTotal >= 3 &&
    hTotal >= 2 &&
    (tiers.foundation.rate + 10 < tiers.challenge.rate ||
      (personFitLz < -1.35 && tiers.foundation.rate < 65 && hCorrect > 0));

  const isSolidProgression =
    !isGuessingDiscount &&
    fTotal >= 2 &&
    tiers.foundation.rate >= 70 &&
    (cTotal === 0 || tiers.foundation.rate >= tiers.core.rate - 8) &&
    (hTotal === 0 || tiers.foundation.rate >= tiers.challenge.rate - 5) &&
    personFitLz >= -1.2;

  const isFoundationGap = !isGuessingDiscount && fTotal >= 2 && tiers.foundation.rate < 60;

  const isFullLength = questions.length >= 60;
  const scoreMargin = Math.max(10, Math.round(seTheta * 140));
  const shortQuizNote = isFullLength
    ? ''
    : `（提示：本次为 ${questions.length} 题短卷/专项练习，样本量有限、误差带宽约 ±${scoreMargin} 点，仅作练习趋势参考，不可直接等同于正式 80 题 BJT 成绩。）`;

  let pattern: IrtDiagnostics['pattern'];
  let headlineZh: string;
  let summaryZh: string;

  if (isGuessingDiscount) {
    pattern = 'guessing_discount';
    headlineZh = '基础题失分拖累估值 · 触发 3PL 猜测折损';
    summaryZh = `基础/标准题正答率（${tiers.foundation.rate}%）明显偏低，却答对了 ${hCorrect}/${hTotal} 道高难题（${tiers.challenge.rate}%）。在 3PL 模拟模型下，低难度题失误会强烈下拽能力值 θ，同时高难题命中会被四选一猜测底线（c≈0.25）折损。实考中优先稳拿基础与中档题，提分效率远高于硬啃难题。${shortQuizNote}`;
  } else if (isSolidProgression) {
    pattern = 'solid_progression';
    headlineZh = isFullLength
      ? '稳健阶梯型作答 · 作答一致性良好'
      : `阶梯型作答趋势（${questions.length} 题短卷参考）`;
    summaryZh = `你的作答呈理想阶梯分布（基础题 ${tiers.foundation.rate}% → 实务题 ${tiers.core.rate}% → 高难题 ${tiers.challenge.rate}%），无明显猜测折损。基础盘稳固后，攻克实务与高难题可更有效推高估分。${shortQuizNote}`;
  } else if (isFoundationGap) {
    pattern = 'foundation_gap';
    headlineZh = '基础/标准题失分偏多 · 优先补齐底盘';
    summaryZh = `基础/标准题（难度 1–3）正答率为 ${tiers.foundation.rate}%。在 IRT 模拟模型下，基础题漏分对能力值 θ 惩罚最重，且会限制高难题的提分天花板。建议先用「听觉敬语卡片」与「分项精练」把基础题正答率拉到 80% 以上。${shortQuizNote}`;
  } else {
    pattern = 'balanced';
    headlineZh = isFullLength
      ? '均衡发挥型 · 具备继续冲高潜力'
      : `均衡作答趋势（${questions.length} 题短卷参考）`;
    summaryZh = `各难度档位正答率较为均衡（基础 ${tiers.foundation.rate}% / 实务 ${tiers.core.rate}% / 高难 ${tiers.challenge.rate}%），作答一致性正常。下一步集中复盘错题本里的实务敬语陷阱与数字细节，可稳定提升表现。${shortQuizNote}`;
  }

  const irtDiagnostics: IrtDiagnostics = {
    model: '3PL-EAP',
    theta: Number(theta.toFixed(2)),
    seTheta: Number(seTheta.toFixed(2)),
    scoreMargin,
    personFitLz: Number(personFitLz.toFixed(2)),
    tiers,
    pattern,
    headlineZh,
    summaryZh,
  };

  return {
    irtScore,
    level,
    correctCount,
    partScores,
    subsectionScores,
    partRanks,
    irtDiagnostics,
  };
}
