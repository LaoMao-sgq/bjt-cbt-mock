import fs from 'node:fs';
import path from 'node:path';
import { SET2_PART1 } from './set2/part1.ts';
import { SET2_PART2 } from './set2/part2.ts';
import { SET2_PART3 } from './set2/part3.ts';
import type { BankManifest, QuestionBankFile } from '../src/types/bjt.ts';

const outDir = path.resolve('public/question-banks');
fs.mkdirSync(outDir, { recursive: true });

const set2Questions = [...SET2_PART1, ...SET2_PART2, ...SET2_PART3];

const set2File: QuestionBankFile = {
  pack: {
    id: 'set2-official-mock',
    name: '第2回 公式準拠 CBT 完全模試（80問）',
    nameZh: '第2套 80题全真 CBT 强化模拟卷',
    description:
      '参考《公式模擬テスト》《模試と対策》《実力養成問題集》高频考点编写：奉茶礼仪、棚卸し、相見積り、気が置けない、四字熟语、交际费税前1万标准与SLA条文。',
    examSet: 'mock_2',
    file: 'set2-official-mock.json',
    questionCount: set2Questions.length,
  },
  questions: set2Questions,
};

fs.writeFileSync(
  path.join(outDir, 'set2-official-mock.json'),
  JSON.stringify(set2File, null, 2),
  'utf-8'
);

// Build manifest.json from all pack files
const packFiles = ['set1-official-mock.json', 'set2-official-mock.json', 'extra-j1-challenge.json'];
const packs = packFiles.map((fileName) => {
  const parsed = JSON.parse(
    fs.readFileSync(path.join(outDir, fileName), 'utf-8')
  ) as QuestionBankFile;
  return parsed.pack;
});

const manifest: BankManifest = {
  version: '2.0.0',
  updatedAt: '2026-12-14',
  packs,
};

fs.writeFileSync(
  path.join(outDir, 'manifest.json'),
  JSON.stringify(manifest, null, 2),
  'utf-8'
);

const totalQs = packs.reduce((sum, p) => sum + p.questionCount, 0);
console.log(
  `Built set2-official-mock.json (${set2Questions.length} Qs) & manifest.json (Total across ${packs.length} JSON banks: ${totalQs} Qs)`
);
