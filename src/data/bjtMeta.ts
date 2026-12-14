import type { BjtPart, BjtQuestion, BjtSubsection, SubsectionMeta } from '../types/bjt';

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
    summaryZh: '画面仅显示场景图或提示，四个选项全部通过音频朗读且不显示文字，音频仅播放一次，不可返回上一题。',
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
    summaryZh: '结合屏幕上的图表、日程、邮件、平面图等视觉资料与商务对话音频交叉比对；图表是基准，音频往往包含修改或变量。',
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
    summaryZh: '30分钟完成30道商务词汇、敬语、邮件表达与公文长文阅读题。可在限时内自由跳转、标记复查并修改答案。',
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
    cbtRuleNote: '选项不显示文字 · 仅听1遍 · 不可返回',
  },
  {
    id: 'p1_spoken',
    part: 'listening',
    nameJa: '発言聴解問題',
    nameZh: '发言听解问题',
    officialCount: 10,
    descriptionZh: '听取一段职场发言或简短对话，快速判断对方意图、敬语对象或选出最恰当的商务回应。',
    cbtRuleNote: '选项不显示文字 · 仅听1遍 · 不可返回',
  },
  {
    id: 'p1_unified',
    part: 'listening',
    nameJa: '総合聴解問題',
    nameZh: '综合听解问题',
    officialCount: 10,
    descriptionZh: '听取较长的商务电话、会议讨论或社内通知，抓住转折、最终决定与后续行动要点。',
    cbtRuleNote: '选项不显示文字 · 仅听1遍 · 不可返回',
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
    descriptionZh: '边看销售额柱状图、报价单、预算表、库存表等数据资料，边听取补充/变更说明完成计算或匹配。',
    cbtRuleNote: '预读数据表 · 音频仅1遍 · 不可返回',
  },
  {
    id: 'p2_unified',
    part: 'listening_reading',
    nameJa: '総合聴読解問題',
    nameZh: '综合听读解问题',
    officialCount: 10,
    descriptionZh: '阅读真实商务邮件、日程表或会议备忘录，结合多人讨论音频判断最终变更后的方案或负责人。',
    cbtRuleNote: '预读文档 · 音频仅1遍 · 不可返回',
  },
  {
    id: 'p3_vocab_grammar',
    part: 'reading',
    nameJa: '語彙・文法問題',
    nameZh: '词汇・文法问题',
    officialCount: 10,
    descriptionZh: '考察高频商务书面语、尊敬语/谦让语/丁重语区分、惯用搭配及正式接续表达。',
    cbtRuleNote: '30分钟共享 · 可自由跳转与标记复查',
  },
  {
    id: 'p3_expression',
    part: 'reading',
    nameJa: '表現読解問題',
    nameZh: '表现读解问题',
    officialCount: 10,
    descriptionZh: '阅读短篇邮件、通知或致歉函，判断划线表达的真实商务意图、委婉拒绝含义或填入最得体的措辞。',
    cbtRuleNote: '30分钟共享 · 可自由跳转与标记复查',
  },
  {
    id: 'p3_unified',
    part: 'reading',
    nameJa: '総合読解問題',
    nameZh: '综合读解问题',
    officialCount: 10,
    descriptionZh: '速读长篇商务邮件、社内规章、新闻稿、会议纪要及企划书，精准提取条件、限制与逻辑结论。',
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
 * Simulated IRT (Item Response Theory) 0–800 score calculation.
 * Weights harder questions (difficulty 1..5) higher and maps weighted theta onto
 * a realistic BJT scaled score distribution (0–800) with guessing-floor calibration.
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
} {
  const partScores: Record<BjtPart, { correct: number; total: number }> = {
    listening: { correct: 0, total: 0 },
    listening_reading: { correct: 0, total: 0 },
    reading: { correct: 0, total: 0 },
  };
  const subsectionScores: Partial<Record<BjtSubsection, { correct: number; total: number }>> = {};

  let weightedEarned = 0;
  let weightedTotal = 0;
  let correctCount = 0;

  for (const q of questions) {
    const weight = 0.75 + q.difficulty * 0.28; // difficulty 1 -> 1.03, 5 -> 2.15
    weightedTotal += weight;
    partScores[q.part].total += 1;
    if (!subsectionScores[q.subsection]) {
      subsectionScores[q.subsection] = { correct: 0, total: 0 };
    }
    subsectionScores[q.subsection]!.total += 1;

    const chosen = answers[q.id];
    if (chosen === q.correctIndex) {
      correctCount += 1;
      weightedEarned += weight;
      partScores[q.part].correct += 1;
      subsectionScores[q.subsection]!.correct += 1;
    }
  }

  const ratio = weightedTotal > 0 ? weightedEarned / weightedTotal : 0;
  // Realistic BJT IRT curve:
  // ~25% random guessing -> ~160 pts (J5)
  // ~50% -> ~360 pts (J3)
  // ~65% -> ~465 pts (J2)
  // ~75% -> ~540 pts (J1)
  // ~88% -> ~645 pts (J1+)
  // 100% -> 800 pts
  let scaled: number;
  if (ratio <= 0) {
    scaled = 0;
  } else if (ratio >= 0.999) {
    scaled = 800;
  } else {
    // Smooth logistic-blended curve anchored to BJT score bands
    const adjusted = Math.pow(ratio, 0.92);
    scaled = Math.round(adjusted * 790);
    if (ratio > 0.85) {
      scaled = Math.round(620 + ((ratio - 0.85) / 0.15) * 180);
    } else if (ratio > 0.65) {
      scaled = Math.round(460 + ((ratio - 0.65) / 0.2) * 160);
    } else if (ratio > 0.45) {
      scaled = Math.round(320 + ((ratio - 0.45) / 0.2) * 140);
    } else {
      scaled = Math.round((ratio / 0.45) * 320);
    }
  }

  const irtScore = Math.max(0, Math.min(800, scaled));
  const level = getBjtLevel(irtScore).level;

  return {
    irtScore,
    level,
    correctCount,
    partScores,
    subsectionScores,
  };
}
