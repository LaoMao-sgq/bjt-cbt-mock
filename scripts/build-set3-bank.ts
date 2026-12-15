import fs from 'node:fs';
import path from 'node:path';
import { SET3_PART1 } from './set3/part1.ts';
import { SET3_PART2 } from './set3/part2.ts';
import { SET3_PART3 } from './set3/part3.ts';
import type { BankManifest, QuestionBankFile } from '../src/types/bjt.ts';

const outDir = path.resolve('public/question-banks');
fs.mkdirSync(outDir, { recursive: true });

const set3Questions = [...SET3_PART1, ...SET3_PART2, ...SET3_PART3];

const set3File: QuestionBankFile = {
  pack: {
    id: 'set3-official-mock',
    name: '第3回 公式準拠 CBT 完全模試（80問・連問＆数値強化）',
    nameZh: '第3套 80题全真 CBT 实战卷（含连问 & 数字/金额专练）',
    description:
      '新增真实 BJT「一对话连考两题（連問）」题组、电话号码/分机/营业日/税额/盈亏平衡点数值陷阱、インボイス制度、該非判定、PBR改革与生成式AI社内合规等最新商务考点。',
    examSet: 'mock_3',
    file: 'set3-official-mock.json',
    questionCount: set3Questions.length,
  },
  questions: set3Questions,
};

fs.writeFileSync(
  path.join(outDir, 'set3-official-mock.json'),
  JSON.stringify(set3File, null, 2),
  'utf-8'
);

const packFiles = [
  'set1-official-mock.json',
  'set2-official-mock.json',
  'set3-official-mock.json',
  'extra-j1-challenge.json',
];
const packs = packFiles.map((fileName) => {
  const parsed = JSON.parse(
    fs.readFileSync(path.join(outDir, fileName), 'utf-8')
  ) as QuestionBankFile;
  return parsed.pack;
});

const manifest: BankManifest = {
  version: '3.0.0',
  updatedAt: '2026-12-15',
  packs,
};

fs.writeFileSync(
  path.join(outDir, 'manifest.json'),
  JSON.stringify(manifest, null, 2),
  'utf-8'
);

const totalQs = packs.reduce((sum, p) => sum + p.questionCount, 0);
console.log(
  `Built set3-official-mock.json (${set3Questions.length} Qs) & manifest.json (Total across ${packs.length} JSON banks: ${totalQs} Qs)`
);
