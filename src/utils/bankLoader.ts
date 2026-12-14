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

  // Validate required fields on each question
  const sanitized: BjtQuestion[] = questions.map((q, i) => {
    if (!q.id || !q.part || !q.subsection || !Array.isArray(q.choices) || q.choices.length !== 4) {
      throw new Error(`第 ${i + 1} 题缺少必填字段（id / part / subsection / 4个choices）。`);
    }
    return {
      ...q,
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
 * Randomly draws an official-spec 80-question CBT exam from the entire pool
 * matching exact official subsection counts (5+10+10, 5+10+10, 10+10+10).
 */
export function buildRandomOfficial80Exam(questions: BjtQuestion[]): BjtQuestion[] {
  const quotas: [BjtSubsection, number][] = [
    ['p1_context', 5],
    ['p1_spoken', 10],
    ['p1_unified', 10],
    ['p2_situation', 5],
    ['p2_material', 10],
    ['p2_unified', 10],
    ['p3_vocab_grammar', 10],
    ['p3_expression', 10],
    ['p3_unified', 10],
  ];
  const selected: BjtQuestion[] = [];
  for (const [sub, count] of quotas) {
    const pool = shuffle(questions.filter((q) => q.subsection === sub));
    selected.push(...pool.slice(0, count));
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
    const pool = shuffle(questions.filter((q) => q.subsection === sub));
    selected.push(...pool.slice(0, 3));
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
