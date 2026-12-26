export type BjtPart = 'listening' | 'listening_reading' | 'reading';

export type BjtSubsection =
  // Part 1: 聴解 (25 Qs, ~45 min)
  | 'p1_context'        // 場面把握問題 (5 Qs)
  | 'p1_spoken'         // 発言聴解問題 (10 Qs)
  | 'p1_unified'        // 総合聴解問題 (10 Qs)
  // Part 2: 聴読解 (25 Qs, ~30 min)
  | 'p2_situation'      // 状況把握問題 (5 Qs)
  | 'p2_material'       // 資料聴読解問題 (10 Qs)
  | 'p2_unified'        // 総合聴読解問題 (10 Qs)
  // Part 3: 読解 (30 Qs, 30 min)
  | 'p3_vocab_grammar'  // 語彙・文法問題 (10 Qs)
  | 'p3_expression'     // 表現読解問題 (10 Qs)
  | 'p3_unified';       // 総合読解問題 (10 Qs)

export type SpeakerRole =
  | 'narrator'
  | 'female_1'   // NanamiNeural - Female employee / receptionist / presenter
  | 'male_1'     // KeitaNeural - Male employee / colleague / sales rep
  | 'female_2'   // ShioriNeural - Senior female manager / client
  | 'male_2';    // DaichiNeural - Senior male boss / bucho / client

export interface DialogueTurn {
  speaker: SpeakerRole;
  speakerLabel: string; // e.g., "ナレーター", "女性社員", "部長", "取引先（男性）"
  text: string;
  pauseAfterMs?: number;
}

export interface TableMaterial {
  type: 'table';
  title: string;
  subtitle?: string;
  headers: string[];
  rows: string[][];
  footnote?: string;
  highlightCols?: number[];
}

export interface ChartMaterial {
  type: 'chart';
  chartKind: 'bar' | 'grouped_bar' | 'line' | 'pie';
  title: string;
  subtitle?: string;
  unit: string;
  labels: string[];
  series: {
    name: string;
    values: number[];
    color: string;
  }[];
  footnote?: string;
}

export interface EmailMaterial {
  type: 'email';
  from: string;
  to: string;
  cc?: string;
  date: string;
  subject: string;
  body: string;
  attachment?: string;
}

export interface DocumentMaterial {
  type: 'document';
  docType: 'memo' | 'notice' | 'schedule' | 'invoice' | 'minutes' | 'spec';
  headerLeft?: string;
  headerRight?: string;
  title: string;
  meta?: { label: string; value: string }[];
  sections?: { heading?: string; content: string; bullets?: string[] }[];
  table?: { headers: string[]; rows: string[][] };
  footer?: string;
}

export interface SceneIllustrationMaterial {
  type: 'scene';
  sceneId: string;
  captionJa: string;
  captionZh: string;
  settingLabel: string;
  visualType:
    | 'reception_card'
    | 'meeting_room'
    | 'phone_call'
    | 'seating_chart'
    | 'office_floorplan'
    | 'presentation'
    | 'delivery_warehouse'
    | 'restaurant_seating'
    | 'factory_tour'
    | 'elevator_escort'
    | 'conference_schedule'
    | 'org_chart'
    | 'product_comparison'
    | 'project_timeline';
  diagramData?: Record<string, unknown>;
}

export type QuestionMaterial =
  | TableMaterial
  | ChartMaterial
  | EmailMaterial
  | DocumentMaterial
  | SceneIllustrationMaterial;

export interface BjtQuestion {
  id: string;
  examSet: string;
  part: BjtPart;
  subsection: BjtSubsection;
  /** IRT difficulty parameter: 1 (J4/J3) to 5 (J1+) */
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** Business topic tag for analytics */
  topic: string;
  /** Optional workplace scene banner cue for p1_spoken questions (Drill mode only) */
  spokenSceneCue?: string;
  /** Spoiler-free visual role relationship card for p1_spoken (mirrors official BJT Part 1 speaker/listener context) */
  speakerRoleCard?: {
    speaker: string;
    listener: string;
    setting: string;
  };
  /** Atomic group identifier for paired multi-question sets (連問) so random builders never split them */
  groupId?: string;
  /** Optional label for 2-question audio/reading groups (連問) */
  audioGroupLabel?: string;
  /** Whether choices are AUDIO-ONLY in authentic Exam Mode (true for all Part 1!) */
  audioOnlyChoices: boolean;
  /** Pre-read seconds before audio plays in Exam Mode (e.g. 8-15s for Part 2 visuals) */
  preReadSeconds?: number;
  /** Audio file path under /audio/<id>.mp3 */
  audioUrl?: string;
  /** Structured audio script used both for TTS generation AND post-exam review transcript */
  audioScript?: DialogueTurn[];
  /** Visual material shown on screen (illustrations, charts, tables, emails, memos) */
  material?: QuestionMaterial;
  /** Reading passage (for Part 3) */
  readingPassage?: {
    title?: string;
    subtitle?: string;
    content: string;
    format?: 'plain' | 'email' | 'notice' | 'article' | 'minutes';
    meta?: { from?: string; to?: string; date?: string; subject?: string };
  };
  /** Question stem shown on screen (in Part 1 authentic CBT, stem is spoken; short label shown) */
  questionText: string;
  /** 4 choices (in Part 1 authentic Exam Mode, hidden from screen and read aloud in audio!) */
  choices: [string, string, string, string];
  /** 0-based index of the correct answer (0..3) */
  correctIndex: 0 | 1 | 2 | 3;
  /** Concise Japanese key point */
  keyPointJa: string;
  /** Detailed Chinese explanation including why distractors are wrong & business etiquette/keigo traps */
  explanationZh: string;
  /** High-frequency business vocabulary/expressions from this question */
  vocabNotes?: { term: string; reading: string; meaning: string }[];
}

export interface SubsectionMeta {
  id: BjtSubsection;
  part: BjtPart;
  nameJa: string;
  nameZh: string;
  officialCount: number;
  descriptionZh: string;
  cbtRuleNote: string;
}

export interface IrtTierStat {
  correct: number;
  total: number;
  rate: number; // 0..100
}

export interface IrtDiagnostics {
  model: '3PL-EAP';
  theta: number;
  seTheta: number;
  scoreMargin: number;
  personFitLz: number;
  tiers: {
    foundation: IrtTierStat; // difficulty 1-3
    core: IrtTierStat;       // difficulty 4
    challenge: IrtTierStat;  // difficulty 5
  };
  pattern: 'solid_progression' | 'guessing_discount' | 'foundation_gap' | 'balanced';
  headlineZh: string;
  summaryZh: string;
}

export interface PartRankInfo {
  rank: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  theta: number;
}

export interface ExamAttemptRecord {
  id: string;
  timestamp: number;
  mode: 'full_cbt' | 'quick_cbt' | 'drill';
  label: string;
  totalQuestions: number;
  correctCount: number;
  irtScore: number; // 0 - 800
  level: 'J5' | 'J4' | 'J3' | 'J2' | 'J1' | 'J1+';
  durationSeconds: number;
  partScores: Record<BjtPart, { correct: number; total: number }>;
  subsectionScores: Partial<Record<BjtSubsection, { correct: number; total: number }>>;
  partRanks?: Partial<Record<BjtPart, PartRankInfo>>;
  irtDiagnostics?: IrtDiagnostics;
  answers: Record<string, number>; // questionId -> chosenIndex (-1 if unanswered)
  questionIds: string[];
}

export interface BankPackMeta {
  id: string;
  name: string;
  nameZh: string;
  description: string;
  examSet: string;
  file: string;
  questionCount: number;
  isCustom?: boolean;
}

export interface BankManifest {
  version: string;
  updatedAt: string;
  packs: BankPackMeta[];
}

export interface QuestionBankFile {
  pack: BankPackMeta;
  questions: BjtQuestion[];
}

export type FlashcardCategory = 'keigo_subject' | 'business_vocab' | 'idiom_refusal' | 'chart_finance';

export interface KeigoFlashcard {
  id: string;
  category: FlashcardCategory;
  term: string;
  reading: string;
  meaningZh: string;
  /** For keigo_subject quiz: 'self' (己方/谦让) | 'other' (对方/尊敬) | 'neutral' (丁重/商务表达) */
  actorSide?: 'self' | 'other' | 'neutral';
  trapNoteZh: string;
  exampleJa: string;
  exampleZh: string;
}


