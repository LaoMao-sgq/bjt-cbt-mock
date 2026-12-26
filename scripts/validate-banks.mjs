import fs from 'node:fs';
import path from 'node:path';

const BANKS_DIR = path.resolve('public/question-banks');
const PUBLIC_DIR = path.resolve('public');

const manifest = JSON.parse(fs.readFileSync(path.join(BANKS_DIR, 'manifest.json'), 'utf-8'));
const seenIds = new Set();
const grandAns = [0, 0, 0, 0];
let totalQuestions = 0;
let errors = 0;

function fail(msg) {
  console.error('FAIL:', msg);
  errors++;
}

for (const pack of manifest.packs) {
  const filePath = path.join(BANKS_DIR, pack.file);
  if (!fs.existsSync(filePath)) {
    fail(`Missing bank file: ${pack.file}`);
    continue;
  }

  const bank = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  const qs = bank.questions;
  if (!Array.isArray(qs) || qs.length !== pack.questionCount) {
    fail(`${pack.file}: expected ${pack.questionCount} questions, got ${qs?.length}`);
  }

  const ans = [0, 0, 0, 0];
  const groups = new Map();

  qs.forEach((q, idx) => {
    totalQuestions++;
    if (!q.id || seenIds.has(q.id)) fail(`${pack.file}#${idx}: missing or duplicate id ${q.id}`);
    seenIds.add(q.id);

    if (!Array.isArray(q.choices) || q.choices.length !== 4 || q.choices.some((c) => !c || !c.trim())) {
      fail(`${q.id}: must have 4 non-empty choices`);
    }
    if (![0, 1, 2, 3].includes(q.correctIndex)) {
      fail(`${q.id}: invalid correctIndex ${q.correctIndex}`);
    } else {
      ans[q.correctIndex]++;
      grandAns[q.correctIndex]++;
    }

    if (!q.questionText || !q.questionText.trim()) fail(`${q.id}: empty questionText`);
    if (!q.explanationZh || !q.explanationZh.trim()) fail(`${q.id}: empty explanationZh`);

    // Check unverified hyped claims
    if (/殿堂级|必考|90%\s*没准备/.test(q.explanationZh)) {
      fail(`${q.id}: hyped wording still present in explanationZh`);
    }

    // Check explanationZh option consistency (correct option must NEVER appear inside 排除...)
    const correctNum = String(q.correctIndex + 1);
    const exclMatches = [...q.explanationZh.matchAll(/排除\s*([1-4])(?:[、,，和与/]\s*([1-4]))?(?:[、,，和与/]\s*([1-4]))?/g)];
    for (const m of exclMatches) {
      const nums = [m[1], m[2], m[3]].filter(Boolean);
      if (nums.includes(correctNum)) {
        fail(`${q.id}: explanationZh excludes correct option ${correctNum}! ("${m[0]}")`);
      }
    }
    const rightMatches = [...q.explanationZh.matchAll(/(?:故选|故选项|正确(?:的)?是选项|完全(?:吻合|一致|符合)的是选项)\s*([1-4])/g)];
    for (const m of rightMatches) {
      if (m[1] !== correctNum) {
        fail(`${q.id}: explanationZh claims option ${m[1]} is right, but correctIndex+1 is ${correctNum}!`);
      }
    }

    // Check MP3 existence & Part 1 audioScript <-> choices 1-to-1 sync
    if (q.part === 'listening' || q.part === 'listening_reading') {
      if (!q.audioUrl) fail(`${q.id}: missing audioUrl`);
      else {
        const audioPath = path.join(PUBLIC_DIR, q.audioUrl.replace(/^\/+/, ''));
        if (!fs.existsSync(audioPath)) fail(`${q.id}: missing MP3 file ${q.audioUrl}`);
      }
      if (!Array.isArray(q.audioScript) || q.audioScript.length === 0) {
        fail(`${q.id}: missing audioScript`);
      }
    }

    if (q.part === 'listening' && Array.isArray(q.audioScript)) {
      const pos = ['1。', '2。', '3。', '4。'].map((lbl) =>
        q.audioScript.findIndex((t) => t.text.trim() === lbl)
      );
      if (pos.some((p) => p < 0 || p + 1 >= q.audioScript.length)) {
        fail(`${q.id}: Part 1 audioScript missing 1。..4。 markers`);
      } else {
        for (let k = 0; k < 4; k++) {
          const spoken = q.audioScript[pos[k] + 1].text.trim();
          const choice = q.choices[k].trim();
          const normS = spoken.replace(/[。、！？「」\s]/g, '');
          const normC = choice.replace(/[。、！？「」\s]/g, '');
          // Spoken option and choice text should closely match (prefix or full overlap)
          const minPrefix = Math.min(8, normS.length, normC.length);
          if (minPrefix >= 4 && !normS.includes(normC.slice(0, minPrefix)) && !normC.includes(normS.slice(0, minPrefix))) {
            fail(`${q.id} choice ${k + 1}: audioScript "${spoken.slice(0, 24)}" != choice "${choice.slice(0, 24)}"`);
          }
        }
      }
    }

    if (q.subsection === 'p1_spoken' && !q.speakerRoleCard) {
      fail(`${q.id}: p1_spoken missing spoiler-free speakerRoleCard`);
    }

    if (q.groupId) {
      if (!groups.has(q.groupId)) groups.set(q.groupId, []);
      groups.get(q.groupId).push(idx);
    }
  });

  // Validate answer balance per pack (each of 0..3 must be 20%..30%)
  for (let opt = 0; opt < 4; opt++) {
    const pct = (ans[opt] / qs.length) * 100;
    if (pct < 20 || pct > 30) {
      fail(`${pack.file}: imbalanced option ${opt + 1} (${ans[opt]}/${qs.length} = ${pct.toFixed(1)}%)`);
    }
  }

  // Validate atomic group adjacency & size >= 2
  for (const [gid, idxs] of groups.entries()) {
    if (idxs.length < 2) fail(`${pack.file}: groupId ${gid} has only ${idxs.length} item`);
    for (let i = 1; i < idxs.length; i++) {
      if (idxs[i] !== idxs[i - 1] + 1) {
        fail(`${pack.file}: groupId ${gid} items are not consecutive (${idxs.join(',')})`);
      }
    }
  }

  console.log(`OK ${pack.file}: ${qs.length} Qs, ans=${JSON.stringify(ans)}, groups=${groups.size}`);
}

console.log(`TOTAL: ${totalQuestions} unique Qs, grandAns=${JSON.stringify(grandAns)} (${grandAns.map((n) => ((n / totalQuestions) * 100).toFixed(1) + '%').join(' / ')})`);

if (errors > 0) {
  console.error(`\nBank QA FAILED with ${errors} error(s)!`);
  process.exit(1);
}
console.log('\nALL BANK STATIC QA CHECKS PASSED!');
