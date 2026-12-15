import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist-portable');
const banksDir = path.resolve('public/question-banks');
const outDir = path.resolve('portable');
fs.mkdirSync(outDir, { recursive: true });

// 1. Read built CSS and IIFE JS bundle
const cssPath = path.join(distDir, 'bundle.css');
const jsPath = path.join(distDir, 'bundle.js');

if (!fs.existsSync(cssPath) || !fs.existsSync(jsPath)) {
  console.error('Missing dist-portable/bundle.css or bundle.js. Run vite build --config vite.portable.config.ts first.');
  process.exit(1);
}

const css = fs.readFileSync(cssPath, 'utf-8');
const js = fs.readFileSync(jsPath, 'utf-8').replace(/<\/script/gi, '<\\/script');

// 2. Read all external local JSON question banks listed in manifest.json
const manifest = JSON.parse(fs.readFileSync(path.join(banksDir, 'manifest.json'), 'utf-8'));
const embeddedBanks = manifest.packs.map((pack) => {
  const filePath = path.join(banksDir, pack.file);
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
});

const totalQs = embeddedBanks.reduce((sum, b) => sum + b.questions.length, 0);
const safeBanksJson = JSON.stringify(embeddedBanks).replace(/<\/script/gi, '<\\/script');
const flashcardsPath = path.join(banksDir, 'keigo-flashcards.json');
const safeFlashcardsJson = fs.existsSync(flashcardsPath)
  ? fs.readFileSync(flashcardsPath, 'utf-8').replace(/<\/script/gi, '<\\/script')
  : '[]';

// 3. Assemble ONE completely self-contained HTML file (works offline on Android/iOS/PC via file://)
const html = `<!doctype html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
    <title>BJT ビジネス日本語能力テスト | CBT 全真模擬試験（单文件离线便携版）</title>
    <style>${css}</style>
  </head>
  <body class="bg-[#F6F8FB] text-[#1A2433] antialiased selection:bg-[#1B365D]/15 selection:text-[#1B365D]">
    <div id="root"></div>
    <script>
      window.__BJT_PORTABLE_MODE__ = true;
      window.__BJT_EMBEDDED_BANKS__ = ${safeBanksJson};
      window.__BJT_EMBEDDED_FLASHCARDS__ = ${safeFlashcardsJson};
    </script>
    <script>${js}</script>
  </body>
</html>
`;

const outFile = path.join(outDir, 'BJT-CBT-Mobile-Offline.html');
fs.writeFileSync(outFile, html, 'utf-8');

// Clean up intermediate dist-portable directory
fs.rmSync(distDir, { recursive: true, force: true });

const sizeKB = Math.round(fs.statSync(outFile).size / 1024);
console.log(`SUCCESS! Built single-file portable app: ${outFile}`);
console.log(`Embedded ${embeddedBanks.length} JSON banks (${totalQs} questions) | File size: ${sizeKB} KB`);
