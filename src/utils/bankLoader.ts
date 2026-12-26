import type {
  BankManifest,
  BankPackMeta,
  BjtPart,
  BjtQuestion,
  BjtSubsection,
  QuestionBankFile,
} from '../types/bjt';

const CUSTOM_BANKS_KEY = 'bjt_custom_json_banks_v1';

declare global {
  interface Window {
    __BJT_PORTABLE_MODE__?: boolean;
    __BJT_EMBEDDED_BANKS__?: QuestionBankFile[];
  }
}

export function isPortableMode(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.__BJT_PORTABLE_MODE__) || window.location.protocol === 'file:';
}

/**
 * Resolves public asset paths cleanly under both root (/) and subpath deployments
 * such as GitHub Pages (https://<user>.github.io/<repo>/).
 */
export function resolveAssetUrl(assetPath: string): string {
  if (!assetPath) return assetPath;
  if (/^https?:\/\//i.test(assetPath) || assetPath.startsWith('data:')) {
    return assetPath;
  }
  const clean = assetPath.replace(/^\/+/, '');
  const base = import.meta.env.BASE_URL || './';
  return base.endsWith('/') ? `${base}${clean}` : `${base}/${clean}`;
}

export interface LoadedBankState {
  packs: BankPackMeta[];
  questions: BjtQuestion[];
  questionMap: Record<string, BjtQuestion>;
  source: 'external_json' | 'portable_embedded';
}

export function loadCustomBanks(): QuestionBankFile[] {
  try {
    const raw = localStorage.getItem(CUSTOM_BANKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomBank(bankFile: QuestionBankFile): QuestionBankFile[] {
  const existing = loadCustomBanks().filter((b) => b.pack.id !== bankFile.pack.id);
  const next = [...existing, bankFile];
  localStorage.setItem(CUSTOM_BANKS_KEY, JSON.stringify(next));
  return next;
}

export function deleteCustomBank(packId: string): QuestionBankFile[] {
  const next = loadCustomBanks().filter((b) => b.pack.id !== packId);
  localStorage.setItem(CUSTOM_BANKS_KEY, JSON.stringify(next));
  return next;
}

export function validateAndParseBankJson(
  rawText: string,
  fallbackFileName: string
): QuestionBankFile {
  const parsed = JSON.parse(rawText);

  let questions: BjtQuestion[];
  let pack: BankPackMeta;

  if (Array.isArray(parsed)) {
    questions = parsed;
    const baseName = fallbackFileName.replace(/\.json$/i, '');
    const examSet = `custom_${Date.now()}`;
    pack = {
      id: examSet,
      name: baseName,
      nameZh: `自定义导入题库：${baseName}`,
      description: `从本地 JSON 文件 ${fallbackFileName} 导入的题库。`,
      examSet,
      file: fallbackFileName,
      questionCount: questions.length,
      isCustom: true,
    };
  } else if (parsed && Array.isArray(parsed.questions)) {
    questions = parsed.questions;
    const p = parsed.pack ?? {};
    const id = typeof p.id === 'string' && p.id ? `custom_${p.id}` : `custom_${Date.now()}`;
    pack = {
      id,
      name: p.name || fallbackFileName.replace(/\.json$/i, ''),
      nameZh: p.nameZh || p.name || `自定义导入题库：${fallbackFileName}`,
      description: p.description || `从本地 JSON 文件 ${fallbackFileName} 导入的题库。`,
      examSet: p.examSet || id,
      file: fallbackFileName,
      questionCount: questions.length,
      isCustom: true,
    };
  } else {
    throw new Error('JSON 格式不正确：需包含 questions 数组或直接为题目数组。');
  }

  if (questions.length === 0) {
    throw new Error('题库 JSON 中没有题目。');
  }

  const validParts = new Set<BjtPart>(['listening', 'listening_reading', 'reading']);
  const validSubs = new Set<BjtSubsection>([
    'p1_context',
    'p1_spoken',
    'p1_unified',
    'p2_situation',
    'p2_material',
    'p2_unified',
    'p3_vocab_grammar',
    'p3_expression',
    'p3_unified',
  ]);
  const seenIds = new Set<string>();

  // Validate required fields, uniqueness, answer bounds, and content sanity on each question
  const sanitized: BjtQuestion[] = questions.map((q, i) => {
    const pos = `第 ${i + 1} 题${q?.id ? `（${q.id}）` : ''}`;
    if (!q?.id || typeof q.id !== 'string') {
      throw new Error(`${pos} 缺少有效的字符串 id。`);
    }
    if (seenIds.has(q.id)) {
      throw new Error(`${pos} 存在重复的题目 ID，请保证每题 ID 唯一。`);
    }
    seenIds.add(q.id);

    if (!validParts.has(q.part)) {
      throw new Error(`${pos} 的 part 字段无效（应为 listening / listening_reading / reading）。`);
    }
    if (!validSubs.has(q.subsection)) {
      throw new Error(`${pos} 的 subsection 字段无效（${String(q.subsection)}）。`);
    }
    if (!Array.isArray(q.choices) || q.choices.length !== 4 || q.choices.some((c) => !c || !String(c).trim())) {
      throw new Error(`${pos} 必须包含 4 个非空选项（choices）。`);
    }
    if (![0, 1, 2, 3].includes(q.correctIndex)) {
      throw new Error(`${pos} 的 correctIndex 必须为 0、1、2 或 3。`);
    }
    if (!q.questionText || !String(q.questionText).trim()) {
      throw new Error(`${pos} 缺少题干 questionText。`);
    }
    if (q.part === 'reading' && q.subsection === 'p3_unified' && !q.readingPassage?.content?.trim()) {
      throw new Error(`${pos} 为综合读解题，但缺少正文 readingPassage.content。`);
    }

    const diff = [1, 2, 3, 4, 5].includes(q.difficulty) ? q.difficulty : 3;
    return {
      ...q,
      difficulty: diff as 1 | 2 | 3 | 4 | 5,
      examSet: q.examSet || pack.examSet,
    };
  });

  pack.questionCount = sanitized.length;
  return { pack, questions: sanitized };
}

export async function loadAllQuestionBanks(): Promise<LoadedBankState> {
  let baseBanks: QuestionBankFile[] = [];
  let source: 'external_json' | 'portable_embedded' = 'external_json';

  if (typeof window !== 'undefined' && Array.isArray(window.__BJT_EMBEDDED_BANKS__)) {
    baseBanks = window.__BJT_EMBEDDED_BANKS__;
    source = 'portable_embedded';
  } else {
    const manifestRes = await fetch(resolveAssetUrl('question-banks/manifest.json'), {
      cache: 'no-store',
    });
    if (!manifestRes.ok) {
      throw new Error(`无法加载本地题库索引 manifest.json (HTTP ${manifestRes.status})`);
    }
    const manifest = (await manifestRes.json()) as BankManifest;
    const loaded = await Promise.all(
      manifest.packs.map(async (packMeta) => {
        const res = await fetch(resolveAssetUrl(`question-banks/${packMeta.file}`), {
          cache: 'no-store',
        });
        if (!res.ok) {
          throw new Error(`无法加载题库文件 ${packMeta.file} (HTTP ${res.status})`);
        }
        return (await res.json()) as QuestionBankFile;
      })
    );
    baseBanks = loaded;
  }

  const customBanks = loadCustomBanks();
  const allBanks = [...baseBanks, ...customBanks];

  const packs: BankPackMeta[] = [];
  const questions: BjtQuestion[] = [];
  const questionMap: Record<string, BjtQuestion> = {};

  for (const bank of allBanks) {
    packs.push({ ...bank.pack, questionCount: bank.questions.length });
    for (const q of bank.questions) {
      if (!questionMap[q.id]) {
        questionMap[q.id] = q;
        questions.push(q);
      }
    }
  }

  return { packs, questions, questionMap, source };
}

export function getQuestionsByExamSet(questions: BjtQuestion[], examSet: string): BjtQuestion[] {
  return questions.filter((q) => q.examSet === examSet);
}

export function getQuestionsByPart(questions: BjtQuestion[], part: BjtPart): BjtQuestion[] {
  return questions.filter((q) => q.part === part);
}

export function getQuestionsBySubsection(
  questions: BjtQuestion[],
  subsection: BjtSubsection
): BjtQuestion[] {
  return questions.filter((q) => q.subsection === subsection);
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Bundles questions sharing the same `groupId` (連問) into atomic units
 * so random exam builders NEVER split a 2-question audio/reading group.
 */
function toAtomicUnits(pool: BjtQuestion[]): BjtQuestion[][] {
  const grouped = new Map<string, BjtQuestion[]>();
  const singles: BjtQuestion[][] = [];

  for (const q of pool) {
    if (q.groupId) {
      const arr = grouped.get(q.groupId) ?? [];
      arr.push(q);
      grouped.set(q.groupId, arr);
    } else {
      singles.push([q]);
    }
  }

  // Only keep complete multi-question groups (size >= 2) as atomic units
  const multiUnits = [...grouped.values()].filter((g) => g.length >= 2);
  return [...singles, ...multiUnits];
}

function pickExactFromUnits(units: BjtQuestion[][], quota: number): BjtQuestion[] {
  const picked: BjtQuestion[] = [];
  const shuffled = shuffle(units);

  for (const unit of shuffled) {
    if (picked.length + unit.length <= quota) {
      picked.push(...unit);
    }
    if (picked.length === quota) break;
  }

  return picked;
}

/**
 * Builds a stratified 80-question practice exam matching official BJT subsection counts
 * (5+10+10 / 5+10+10 / 10+10+10):
 * - Keeps `groupId` paired questions (連問) strictly atomic and consecutive
 * - Caps high-difficulty `extra_bank` items (~20% max per subsection) so pool difficulty stays balanced
 * - Throws a clear Chinese error if the loaded bank pool is insufficient instead of silently returning <80 Qs
 */
export function buildRandomOfficial80Exam(questions: BjtQuestion[]): BjtQuestion[] {
  const quotas: [BjtSubsection, number, string][] = [
    ['p1_context', 5, '場面把握問題'],
    ['p1_spoken', 10, '発言聴解問題'],
    ['p1_unified', 10, '総合聴解問題'],
    ['p2_situation', 5, '状況把握問題'],
    ['p2_material', 10, '資料聴読解問題'],
    ['p2_unified', 10, '総合聴読解問題'],
    ['p3_vocab_grammar', 10, '語彙・文法問題'],
    ['p3_expression', 10, '表現読解問題'],
    ['p3_unified', 10, '総合読解問題'],
  ];

  const selected: BjtQuestion[] = [];

  for (const [sub, quota, labelJa] of quotas) {
    const subPool = questions.filter((q) => q.subsection === sub);
    if (subPool.length < quota) {
      throw new Error(
        `当前题库池中「${labelJa}」仅有 ${subPool.length} 题，不足官方 80 题配额所需的 ${quota} 题，无法生成完整随机卷。`
      );
    }

    // Stratify: keep standard mock items as backbone and cap extra_bank challenge items at <= 20%
    const standardUnits = toAtomicUnits(subPool.filter((q) => q.examSet !== 'extra_bank'));
    const extraUnits = toAtomicUnits(subPool.filter((q) => q.examSet === 'extra_bank'));
    const maxExtra = Math.min(Math.max(1, Math.floor(quota * 0.2)), extraUnits.reduce((s, u) => s + u.length, 0));

    const extraPicked = pickExactFromUnits(extraUnits, maxExtra);
    const needStandard = quota - extraPicked.length;
    let stdPicked = pickExactFromUnits(standardUnits, needStandard);

    // Fallback if standard units alone didn't fill exact quota due to 2-Q unit packing
    if (stdPicked.length + extraPicked.length < quota) {
      const allPicked = pickExactFromUnits(toAtomicUnits(subPool), quota);
      if (allPicked.length < quota) {
        throw new Error(`「${labelJa}」因连问题组打包限制无法凑齐 ${quota} 题，请补充单题题库。`);
      }
      selected.push(...allPicked);
    } else {
      selected.push(...stdPicked, ...extraPicked);
    }
  }

  return selected;
}

export function buildQuick27Exam(questions: BjtQuestion[]): BjtQuestion[] {
  const subs: BjtSubsection[] = [
    'p1_context',
    'p1_spoken',
    'p1_unified',
    'p2_situation',
    'p2_material',
    'p2_unified',
    'p3_vocab_grammar',
    'p3_expression',
    'p3_unified',
  ];
  const selected: BjtQuestion[] = [];
  for (const sub of subs) {
    const subPool = questions.filter((q) => q.subsection === sub);
    // Use atomic units so paired 連問 are never split in quick 27-Q practice
    const units = toAtomicUnits(subPool);
    const picked = pickExactFromUnits(units, Math.min(3, subPool.length));
    selected.push(...picked);
  }
  return selected;
}

export function exportBankAsJson(pack: BankPackMeta, questions: BjtQuestion[]): void {
  const payload: QuestionBankFile = {
    pack: { ...pack, questionCount: questions.length },
    questions,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = pack.file.endsWith('.json') ? pack.file : `${pack.id}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
