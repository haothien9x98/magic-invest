#!/usr/bin/env node
/**
 * Build static GitHub Pages bundle for Magic Trader Academy ICT Command Center.
 * Zero external dependencies — outputs a self-contained site into `--out` (default: ../_site).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACADEMY_DIAGRAMS, DRIVE_VIDEOS } from '../lib/seed-data.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_APP_ROOT = path.resolve(__dirname, '..');
const ACADEMY_ROOT = path.resolve(WEB_APP_ROOT, '..');
const PUBLIC_DIR = path.join(WEB_APP_ROOT, 'public');

function parseOutDir() {
  const args = process.argv.slice(2);
  let outArg = path.join(ACADEMY_ROOT, '_site');
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--out' && args[i + 1]) {
      outArg = path.resolve(process.cwd(), args[i + 1]);
      i += 1;
    }
  }
  return outArg;
}

const DOC_GROUPS = [
  { id: 'playbook', label: 'Playbook & Lộ Trình' },
  { id: 'fundamentals', label: '01 Kiến Thức ICT' },
  { id: 'cr-model', label: '02 CR Model & 7H CRT Backtest' },
  { id: 'other-models', label: '03 Mô Hình Khác' },
  { id: 'mentor', label: '04 Kinh Nghiệm Mentor & TradingView' },
];

function classifyDocCategory(relPosix) {
  if (relPosix.startsWith('01_Kien_Thuc_ICT/')) return 'fundamentals';
  if (relPosix.startsWith('02_Mau_Hinh_CR_Model/')) return 'cr-model';
  if (relPosix.startsWith('03_Mau_Hinh_Khac/')) return 'other-models';
  if (relPosix.startsWith('04_Kinh_Nghiem_va_Backtest_Mentor/')) return 'mentor';
  return 'playbook';
}

function extractMarkdownTitle(markdown, fallbackName) {
  const lines = String(markdown || '').split(/\r?\n/);
  for (const line of lines.slice(0, 25)) {
    const m = /^#\s+(.+)$/.exec(line.trim());
    if (m) return m[1].replace(/`/g, '').trim();
  }
  return fallbackName;
}

function copyDirRecursive(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const src = path.join(srcDir, entry.name);
    const dest = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(src, dest);
    } else if (entry.isFile()) {
      fs.copyFileSync(src, dest);
    }
  }
}

function buildStaticCatalogAndCopyAcademy(outDir) {
  const academyDestRoot = path.join(outDir, 'academy-files');
  fs.mkdirSync(academyDestRoot, { recursive: true });

  const docs = [];
  let pngCount = 0;

  function walk(dirPath) {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const fullPath = path.join(dirPath, entry.name);
      const relPosix = path.relative(ACADEMY_ROOT, fullPath).split(path.sep).join('/');

      if (entry.isDirectory()) {
        if (entry.name === 'web-app' || entry.name === 'node_modules' || entry.name === '_site' || entry.name === 'docs') {
          continue;
        }
        walk(fullPath);
        continue;
      }

      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (ext !== '.md' && ext !== '.png') continue;

      const destFile = path.join(academyDestRoot, relPosix);
      fs.mkdirSync(path.dirname(destFile), { recursive: true });
      fs.copyFileSync(fullPath, destFile);

      if (ext === '.png') {
        pngCount += 1;
      } else if (ext === '.md') {
        const content = fs.readFileSync(fullPath, 'utf8');
        const stat = fs.statSync(fullPath);
        const category = classifyDocCategory(relPosix);
        const title = extractMarkdownTitle(content, entry.name);
        const dirPosix = path.posix.dirname(relPosix);
        docs.push({
          path: relPosix,
          title,
          category,
          fileName: entry.name,
          sizeBytes: stat.size,
          isScript: entry.name.endsWith('_script.md'),
          baseUrl: dirPosix === '.' ? './academy-files/' : `./academy-files/${dirPosix}/`,
        });
      }
    }
  }

  walk(ACADEMY_ROOT);

  const priorityOrder = new Map([
    ['05_Chien_Luoc_va_So_Do_ICT/CHIEN_LUOC_GIAO_DICH_ICT_HOAN_CHINH.md', 1],
    ['05_Chien_Luoc_va_So_Do_ICT/LO_TRINH_LUYEN_TAP_VA_BACKTEST.md', 2],
    ['05_Chien_Luoc_va_So_Do_ICT/diagrams/README.md', 3],
    ['README.md', 4],
  ]);

  docs.sort((a, b) => {
    const pa = priorityOrder.get(a.path) ?? 100;
    const pb = priorityOrder.get(b.path) ?? 100;
    if (pa !== pb) return pa - pb;
    return a.path.localeCompare(b.path);
  });

  const groups = DOC_GROUPS.map((g) => ({
    id: g.id,
    label: g.label,
    docs: docs.filter((d) => d.category === g.id),
  }));

  const diagrams = ACADEMY_DIAGRAMS.map((diag) => {
    const relUrl = diag.url.startsWith('/') ? `.${diag.url}` : diag.url;
    return {
      ...diag,
      url: relUrl,
    };
  });

  const catalog = {
    stats: {
      mdCount: docs.length,
      pngCount,
      driveBlockedCount: DRIVE_VIDEOS.length,
      diagramsCount: diagrams.length,
    },
    groups,
    docs,
    diagrams,
    driveVideos: DRIVE_VIDEOS,
  };

  const staticDataDir = path.join(outDir, 'static-data');
  fs.mkdirSync(staticDataDir, { recursive: true });
  fs.writeFileSync(path.join(staticDataDir, 'catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');

  return catalog.stats;
}

function build() {
  const outDir = parseOutDir();
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  // 1. Copy public frontend assets
  copyDirRecursive(PUBLIC_DIR, outDir);

  // 2. Copy shared pure-JS engines for browser static mode
  const engineOut = path.join(outDir, 'js', 'engine');
  fs.mkdirSync(engineOut, { recursive: true });
  for (const libName of ['ict-engine.js', 'analytics.js', 'seed-data.js']) {
    fs.copyFileSync(path.join(WEB_APP_ROOT, 'lib', libName), path.join(engineOut, libName));
  }
  fs.writeFileSync(
    path.join(engineOut, 'store.js'),
    `export function getTodayVnDate(now = new Date()) {\n  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);\n}\n`,
    'utf8'
  );

  // 3. Copy MT5 template so Settings link works cleanly offline/Pages
  const mt5Src = path.join(WEB_APP_ROOT, 'mt5', 'MagicTrader_ICT_Bridge.mq5');
  if (fs.existsSync(mt5Src)) {
    const mt5DestDir = path.join(outDir, 'mt5');
    fs.mkdirSync(mt5DestDir, { recursive: true });
    fs.copyFileSync(mt5Src, path.join(mt5DestDir, 'MagicTrader_ICT_Bridge.mq5'));
  }

  // 4. Copy Academy markdown/png curriculum & write static-data/catalog.json
  const stats = buildStaticCatalogAndCopyAcademy(outDir);

  // 5. Inject GitHub Pages static mode bootstrap before js/app.js
  const indexFile = path.join(outDir, 'index.html');
  let indexHtml = fs.readFileSync(indexFile, 'utf8');
  if (!indexHtml.includes('__MTA_STATIC_MODE__')) {
    indexHtml = indexHtml.replace(
      '<script type="module" src="./js/app.js"></script>',
      '<script>window.__MTA_STATIC_MODE__ = true;</script>\n  <script type="module" src="./js/app.js"></script>'
    );
    fs.writeFileSync(indexFile, indexHtml, 'utf8');
  }

  // 6. Disable Jekyll on GitHub Pages
  fs.writeFileSync(path.join(outDir, '.nojekyll'), '\n', 'utf8');

  console.log(
    `Built GitHub Pages site at ${outDir}: ${stats.mdCount} docs, ${stats.pngCount} PNGs, ${stats.diagramsCount} diagrams`
  );
}

build();
