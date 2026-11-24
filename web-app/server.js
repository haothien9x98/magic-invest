import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore, ValidationError, NotFoundError } from './lib/store.js';
import { computeAnalytics } from './lib/analytics.js';
import { ACADEMY_DIAGRAMS, DRIVE_VIDEOS } from './lib/seed-data.js';
import { createMarketConfigStore, isValidDiscordWebhookUrl } from './lib/market-config.js';
import { createMarketHub, testOandaConnection } from './lib/market-providers.js';
import { sendTelegramAlert, sendDiscordAlert } from './lib/notifier.js';
import { createDiscordAutomations } from './lib/discord-automations.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const WEB_APP_ROOT = __dirname;
export const ACADEMY_ROOT = path.resolve(WEB_APP_ROOT, '..');
export const PUBLIC_DIR = path.join(WEB_APP_ROOT, 'public');
export const DATA_DIR = path.join(WEB_APP_ROOT, 'data');

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT) || 3456;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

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
  const lines = markdown.split(/\r?\n/);
  for (const line of lines.slice(0, 25)) {
    const m = /^#\s+(.+)$/.exec(line.trim());
    if (m) {
      return m[1].replace(/`/g, '').trim();
    }
  }
  return fallbackName;
}

function buildAcademyCatalog() {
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
        if (entry.name === 'web-app' || entry.name === 'node_modules') continue;
        walk(fullPath);
        continue;
      }

      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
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
          baseUrl: dirPosix === '.' ? '/academy-files/' : `/academy-files/${dirPosix}/`,
        });
      }
    }
  }

  walk(ACADEMY_ROOT);

  // Order playbook entries cleanly with CHIEN_LUOC first, LO_TRINH second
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
    const filePath = path.join(ACADEMY_ROOT, '05_Chien_Luoc_va_So_Do_ICT', 'diagrams', diag.filename);
    let version = 1;
    try {
      version = Math.floor(fs.statSync(filePath).mtimeMs);
    } catch {
      // Fallback version if diagram is missing
    }
    return {
      ...diag,
      url: `${diag.url}?v=${version}`,
    };
  });

  return {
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
}

function sendJson(res, statusCode, data) {
  const payload = `${JSON.stringify(data)}\n`;
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(payload);
}

function sendFile(res, filePath, contentType, cacheControl = 'no-cache') {
  const stream = fs.createReadStream(filePath);
  stream.on('open', () => {
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
    });
  });
  stream.on('error', () => {
    if (!res.headersSent) {
      sendJson(res, 500, { error: 'Failed to read file' });
    } else {
      res.destroy();
    }
  });
  stream.pipe(res);
}

async function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        settled = true;
        const err = new ValidationError(`Request body exceeds ${Math.round(maxBytes / 1024)} KB limit`);
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8').replace(/\0+$/g, '').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new ValidationError('Malformed JSON body'));
      }
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

function isTraversalOrForbidden(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') return false;
  if (rawInput.includes('\0') || rawInput.includes('\\')) return true;
  if (rawInput.includes('..')) return true;
  let decoded = rawInput;
  try {
    decoded = decodeURIComponent(rawInput);
  } catch {
    return true;
  }
  if (decoded.includes('\0') || decoded.includes('\\') || decoded.includes('..')) return true;
  return false;
}

function resolveSafeAcademyPath(relInput, allowedExts) {
  if (!relInput || typeof relInput !== 'string') {
    throw new ValidationError('Missing path parameter');
  }
  if (isTraversalOrForbidden(relInput)) {
    const err = new Error('Forbidden: path traversal blocked');
    err.statusCode = 403;
    throw err;
  }

  let decoded;
  try {
    decoded = decodeURIComponent(relInput);
  } catch {
    throw new ValidationError('Malformed URL path');
  }

  const normalized = decoded.replace(/^\/+/, '');
  if (!normalized || normalized.includes(':') || normalized.includes('..')) {
    const err = new Error('Forbidden path');
    err.statusCode = 403;
    throw err;
  }
  if (/^web-app(\/|$)/i.test(normalized)) {
    const err = new Error('Forbidden: access to web-app internals is blocked');
    err.statusCode = 403;
    throw err;
  }

  const ext = path.extname(normalized).toLowerCase();
  if (!allowedExts.includes(ext)) {
    const err = new Error(`Forbidden file extension: ${ext || '(none)'}`);
    err.statusCode = 403;
    throw err;
  }

  const fullPath = path.resolve(ACADEMY_ROOT, normalized);
  const relToAcademy = path.relative(ACADEMY_ROOT, fullPath);
  const relToWebApp = path.relative(WEB_APP_ROOT, fullPath);

  if (
    !relToAcademy ||
    relToAcademy.startsWith('..') ||
    path.isAbsolute(relToAcademy) ||
    !relToWebApp.startsWith('..')
  ) {
    const err = new Error('Forbidden: path escapes Academy root');
    err.statusCode = 403;
    throw err;
  }

  if (!fs.existsSync(fullPath)) {
    throw new NotFoundError('File not found');
  }

  const realAcademy = fs.realpathSync(ACADEMY_ROOT);
  const realWebApp = fs.realpathSync(WEB_APP_ROOT);
  const realTarget = fs.realpathSync(fullPath);
  const realRelAcademy = path.relative(realAcademy, realTarget);
  const realRelWebApp = path.relative(realWebApp, realTarget);

  if (
    !realRelAcademy ||
    realRelAcademy.startsWith('..') ||
    path.isAbsolute(realRelAcademy) ||
    !realRelWebApp.startsWith('..')
  ) {
    const err = new Error('Forbidden symlink path');
    err.statusCode = 403;
    throw err;
  }

  const stat = fs.statSync(realTarget);
  if (!stat.isFile()) {
    throw new NotFoundError('Target is not a file');
  }

  return {
    fullPath: realTarget,
    relPosix: relToAcademy.split(path.sep).join('/'),
    ext,
  };
}

export function createAppServer({ dataDir = DATA_DIR, port = PORT } = {}) {
  const store = createStore({ dataDir });
  store.init();

  let cachedDstMode = 'summer';
  store
    .getProgress()
    .then((p) => {
      if (p?.settings?.dstMode === 'winter' || p?.settings?.dstMode === 'summer') {
        cachedDstMode = p.settings.dstMode;
      }
    })
    .catch(() => {});

  const marketConfig = createMarketConfigStore({ dataDir });
  const marketHub = createMarketHub({
    configStore: marketConfig,
    getDstMode: () => cachedDstMode,
    dataDir,
  });
  const discordAutomations = createDiscordAutomations({
    configStore: marketConfig,
    marketHub,
    dataDir,
    getDstMode: () => cachedDstMode,
    store,
  });

  const server = http.createServer(async (req, res) => {
    try {
      const method = (req.method || 'GET').toUpperCase();
      const rawReqUrl = req.url || '/';
      const rawPathOnly = rawReqUrl.split('?')[0];

      // Block dot-segment traversal BEFORE URL normalization resolves `/a/../b`
      if (isTraversalOrForbidden(rawPathOnly)) {
        return sendJson(res, 403, { error: 'Forbidden: path traversal blocked' });
      }

      const urlObj = new URL(rawReqUrl, `http://${HOST}:${port}`);
      const pathname = urlObj.pathname;

      if (pathname === '/web-app' || pathname.startsWith('/web-app/')) {
        return sendJson(res, 403, { error: 'Forbidden: access to web-app internals is blocked' });
      }

      // ---------------------------------------------------------------------
      // Health Check
      // ---------------------------------------------------------------------
      if (method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, {
          ok: true,
          port,
          uptimeSec: Math.floor(process.uptime()),
          academyRoot: ACADEMY_ROOT,
        });
      }

      // ---------------------------------------------------------------------
      // Trades CRUD + Import
      // ---------------------------------------------------------------------
      if (method === 'GET' && pathname === '/api/trades') {
        const trades = await store.listTrades({
          source: urlObj.searchParams.get('source') || 'all',
          model: urlObj.searchParams.get('model') || '',
          asset: urlObj.searchParams.get('asset') || '',
          session: urlObj.searchParams.get('session') || '',
          outcome: urlObj.searchParams.get('outcome') || '',
          q: urlObj.searchParams.get('q') || '',
          sort: urlObj.searchParams.get('sort') || 'desc',
        });
        return sendJson(res, 200, { total: trades.length, trades });
      }

      if (method === 'POST' && pathname === '/api/trades') {
        const body = await readJsonBody(req, 1024 * 1024);
        const trade = await store.createTrade(body);
        if (trade?.source === 'mine') {
          const dcCfg = marketConfig.getRawConfig().alerts?.discord;
          if (dcCfg?.journalWebhookUrl && dcCfg?.autoJournalLog !== false) {
            discordAutomations
              .dispatchJournalTrade(trade, { action: 'create' })
              .catch((err) => console.warn('[journal discord]', err?.message || err));
          }
        }
        return sendJson(res, 201, { trade });
      }

      if (method === 'POST' && pathname === '/api/trades/import') {
        const body = await readJsonBody(req, 5 * 1024 * 1024);
        const result = await store.importTrades(body);
        return sendJson(res, 200, result);
      }

      if (pathname.startsWith('/api/trades/')) {
        const rawId = pathname.slice('/api/trades/'.length);
        let id;
        try {
          id = decodeURIComponent(rawId);
        } catch {
          return sendJson(res, 400, { error: 'Invalid trade ID encoding' });
        }
        if (!id || id.includes('/')) {
          return sendJson(res, 404, { error: 'Trade endpoint not found' });
        }

        if (method === 'PUT') {
          const body = await readJsonBody(req, 1024 * 1024);
          const trade = await store.updateTrade(id, body);
          if (trade?.source === 'mine') {
            const dcCfg = marketConfig.getRawConfig().alerts?.discord;
            if (dcCfg?.journalWebhookUrl && dcCfg?.autoJournalLog !== false) {
              discordAutomations
                .dispatchJournalTrade(trade, { action: 'update' })
                .catch((err) => console.warn('[journal discord]', err?.message || err));
            }
          }
          return sendJson(res, 200, { trade });
        }
        if (method === 'DELETE') {
          const result = await store.deleteTrade(id);
          return sendJson(res, 200, result);
        }
      }

      // ---------------------------------------------------------------------
      // Image Uploads (Base64 Data URL -> data/uploads/)
      // ---------------------------------------------------------------------
      if (method === 'POST' && pathname === '/api/uploads') {
        const body = await readJsonBody(req, 15 * 1024 * 1024);
        const saved = await store.saveUpload(body);
        return sendJson(res, 201, saved);
      }

      if (method === 'GET' && pathname.startsWith('/uploads/')) {
        const fileName = pathname.slice('/uploads/'.length);
        const fullPath = store.resolveUploadPath(fileName);
        if (!fs.existsSync(fullPath)) {
          return sendJson(res, 404, { error: 'Uploaded file not found' });
        }
        const ext = path.extname(fullPath).toLowerCase();
        return sendFile(res, fullPath, MIME_TYPES[ext] || 'application/octet-stream', 'public, max-age=86400');
      }

      // ---------------------------------------------------------------------
      // Analytics & Progress
      // ---------------------------------------------------------------------
      if (method === 'GET' && pathname === '/api/analytics') {
        const source = urlObj.searchParams.get('source') || 'all';
        const allTrades = await store.listTrades({ source: 'all', sort: 'asc' });
        const progress = await store.getProgress();
        const analytics = computeAnalytics(allTrades, { source, progress });
        return sendJson(res, 200, analytics);
      }

      if (method === 'GET' && pathname === '/api/progress') {
        const progress = await store.getProgress();
        return sendJson(res, 200, progress);
      }

      if (method === 'PUT' && pathname === '/api/progress') {
        const body = await readJsonBody(req, 1024 * 1024);
        const progress = await store.updateProgress(body);
        if (progress?.settings?.dstMode === 'winter' || progress?.settings?.dstMode === 'summer') {
          const prevDst = cachedDstMode;
          cachedDstMode = progress.settings.dstMode;
          if (prevDst !== cachedDstMode) {
            marketHub.reconfigure();
          }
        }
        return sendJson(res, 200, progress);
      }

      // ---------------------------------------------------------------------
      // Real-Time Market Chart, MT5 Bridge, OANDA & Signal Alerts API
      // ---------------------------------------------------------------------
      if (method === 'GET' && pathname === '/api/market/status') {
        return sendJson(res, 200, marketHub.getStatus());
      }

      if (method === 'GET' && pathname === '/api/market/config') {
        return sendJson(res, 200, marketConfig.getPublicConfig());
      }

      if (method === 'PUT' && pathname === '/api/market/config') {
        const body = await readJsonBody(req, 512 * 1024);
        const updated = marketConfig.updateConfig(body);
        marketHub.reconfigure();
        return sendJson(res, 200, updated);
      }

      if (method === 'GET' && pathname === '/api/market/candles') {
        const asset = urlObj.searchParams.get('asset') || 'US100';
        const tf = urlObj.searchParams.get('tf') || 'M4';
        return sendJson(res, 200, marketHub.getSnapshot(asset, tf));
      }

      if (method === 'GET' && pathname === '/api/market/signals') {
        return sendJson(res, 200, { signals: marketHub.getSignals() });
      }

      if (method === 'DELETE' && pathname === '/api/market/signals') {
        marketHub.clearSignals();
        return sendJson(res, 200, { ok: true });
      }

      const signalChartMatch =
        method === 'GET' ? pathname.match(/^\/api\/market\/signals\/([^/]+)\/chart\.png$/) : null;
      if (signalChartMatch) {
        let signalId = signalChartMatch[1];
        try {
          signalId = decodeURIComponent(signalId);
        } catch {
          return sendJson(res, 400, { error: 'Signal ID không hợp lệ' });
        }
        const pngBuffer = await marketHub.getSignalChartPng(signalId);
        if (!pngBuffer) {
          return sendJson(res, 404, { error: 'Không tìm thấy hoặc chưa tạo được ảnh biểu đồ cho tín hiệu này' });
        }
        res.writeHead(200, {
          'Content-Type': 'image/png',
          'Content-Length': pngBuffer.length,
          'Cache-Control': 'public, max-age=300',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(pngBuffer);
        return;
      }

      const signalDispatchMatch =
        method === 'POST' ? pathname.match(/^\/api\/market\/signals\/([^/]+)\/dispatch$/) : null;
      if (signalDispatchMatch) {
        let signalId = signalDispatchMatch[1];
        try {
          signalId = decodeURIComponent(signalId);
        } catch {
          return sendJson(res, 400, { error: 'Signal ID không hợp lệ' });
        }
        const result = await marketHub.dispatchSignalById(signalId);
        if (!result.ok) {
          return sendJson(res, result.signal ? 400 : 404, result);
        }
        return sendJson(res, 200, result);
      }

      if (method === 'GET' && pathname === '/api/market/stream') {
        return marketHub.addSseClient(req, res);
      }

      if (method === 'POST' && pathname === '/api/market/mt5/ingest') {
        const rawCfg = marketConfig.getRawConfig();
        const providedToken = String(req.headers['x-bridge-token'] || '').trim();
        if (!providedToken || providedToken !== rawCfg.mt5?.bridgeSecret) {
          return sendJson(res, 401, { error: 'Unauthorized: invalid X-Bridge-Token' });
        }
        const body = await readJsonBody(req, 3 * 1024 * 1024);
        const result = marketHub.ingestMt5Payload(body);
        return sendJson(res, 200, result);
      }

      if (method === 'GET' && pathname === '/api/market/mt5/ea') {
        const eaTemplatePath = path.join(WEB_APP_ROOT, 'mt5', 'MagicTrader_ICT_Bridge.mq5');
        if (!fs.existsSync(eaTemplatePath)) {
          return sendJson(res, 404, { error: 'MT5 EA template not found' });
        }
        const rawCfg = marketConfig.getRawConfig();
        const escMql = (v) => String(v || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
        const content = fs
          .readFileSync(eaTemplatePath, 'utf8')
          .replace('__BRIDGE_TOKEN__', escMql(rawCfg.mt5?.bridgeSecret))
          .replace('__SYM_US100__', escMql(rawCfg.mt5?.symbolMap?.US100 || 'USTECm'))
          .replace('__SYM_SP500__', escMql(rawCfg.mt5?.symbolMap?.SP500 || 'US500m'))
          .replace('__SYM_XAUUSD__', escMql(rawCfg.mt5?.symbolMap?.XAUUSD || 'XAUUSDm'));
        res.writeHead(200, {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Disposition': 'attachment; filename="MagicTrader_ICT_Bridge.mq5"',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(content);
        return;
      }

      if (method === 'POST' && pathname === '/api/market/oanda/test') {
        const body = await readJsonBody(req, 256 * 1024);
        const saved = marketConfig.getRawConfig().oanda;
        const incomingToken = String(body?.apiToken || '').trim();
        const resolvedToken =
          incomingToken && !incomingToken.includes('••••') ? incomingToken : saved.apiToken;
        if (!resolvedToken) {
          throw new ValidationError('Chưa nhập OANDA API Token');
        }
        const oandaCfg = {
          environment: body?.environment || saved.environment,
          apiToken: resolvedToken,
          symbolMap: { ...saved.symbolMap, ...(body?.symbolMap || {}) },
        };
        const result = await testOandaConnection(oandaCfg);
        return sendJson(res, 200, result);
      }

      if (method === 'POST' && pathname === '/api/market/alerts/test') {
        const body = await readJsonBody(req, 256 * 1024);
        const savedAlerts = marketConfig.getRawConfig().alerts;
        const channel = String(body?.channel || 'all').toLowerCase();

        const rawDiscordUrl = String(body?.discordWebhookUrl || '').trim();
        if (rawDiscordUrl && !rawDiscordUrl.includes('••••') && !isValidDiscordWebhookUrl(rawDiscordUrl)) {
          throw new ValidationError(
            'Discord Webhook URL không hợp lệ (chỉ chấp nhận https://discord.com/api/webhooks/...)'
          );
        }

        const effectiveDiscordUrl =
          rawDiscordUrl && !rawDiscordUrl.includes('••••')
            ? rawDiscordUrl
            : savedAlerts.discord?.webhookUrl;

        const rawTgToken = String(body?.telegramBotToken || '').trim();
        const effectiveTgToken =
          rawTgToken && !rawTgToken.includes('••••')
            ? rawTgToken
            : savedAlerts.telegram?.botToken;
        const effectiveTgChat = String(body?.telegramChatId || savedAlerts.telegram?.chatId || '').trim();

        const sampleAsset = String(body?.asset || 'US100').trim().toUpperCase() || 'US100';
        const effectiveThreadId = String(
          body?.discordThreadId ?? savedAlerts.discord?.threadIds?.[sampleAsset] ?? ''
        ).trim();
        if (effectiveThreadId && !/^\d{17,22}$/.test(effectiveThreadId)) {
          throw new ValidationError('Discord Thread ID không hợp lệ (chỉ gồm 17–22 chữ số)');
        }

        const sampleSignal = {
          id: `test_${Date.now()}`,
          asset: sampleAsset,
          timeframe: 'M4',
          model: '19H–20H PM CR Model',
          pattern: 'Cemented Low M4 (TEST)',
          direction: 'Buy',
          time: Math.floor(Date.now() / 1000),
          timeLabel: 'Kiểm tra kết nối',
          entryPrice: 25142.5,
          slPrice: 25118.0,
          tightSlPrice: 25126.5,
          slPoints: 24.5,
          tp15R: 25179.25,
          tp2R: 25191.5,
          defaultRr: 1.5,
          grade: 'A+',
          confluences: ['Sweep Keylevel H1', 'Cemented Low M4', 'SMT Phân Kỳ Tăng'],
          warnings: [],
        };

        const imageBuffer = await marketHub.renderSampleChartPng(sampleSignal).catch(() => null);
        const results = [];
        if (channel === 'all' || channel === 'telegram') {
          results.push(
            await sendTelegramAlert({
              botToken: effectiveTgToken,
              chatId: effectiveTgChat,
              signal: sampleSignal,
              isTest: true,
              imageBuffer,
            })
          );
        }
        if (channel === 'all' || channel === 'discord') {
          results.push(
            await sendDiscordAlert({
              webhookUrl: effectiveDiscordUrl,
              signal: sampleSignal,
              isTest: true,
              imageBuffer,
              threadId: effectiveThreadId,
            })
          );
        }
        return sendJson(res, 200, { ok: true, results });
      }

      if (method === 'POST' && pathname === '/api/market/simulate-signal') {
        const body = await readJsonBody(req, 128 * 1024);
        const result = await marketHub.triggerSimulatedSignal(
          body?.asset || 'US100',
          body?.direction || 'Buy'
        );
        return sendJson(res, 200, result);
      }

      if (method === 'GET' && pathname === '/api/market/news') {
        const refresh = urlObj.searchParams.get('refresh') === '1';
        const newsData = await discordAutomations.getNews({ forceRefresh: refresh });
        return sendJson(res, 200, {
          ok: true,
          ...newsData,
          automation: discordAutomations.getAutomationStatus(),
        });
      }

      if (method === 'POST' && pathname === '/api/market/news/dispatch') {
        const body = await readJsonBody(req, 128 * 1024);
        const mode = String(body?.mode || 'daily').trim().toLowerCase();
        if (mode !== 'daily' && mode !== 'weekly') {
          throw new ValidationError('mode phải là daily hoặc weekly');
        }
        const rawOverride = String(body?.webhookUrl || '').trim();
        const isOverride = Boolean(rawOverride && !rawOverride.includes('••••'));
        if (isOverride && !isValidDiscordWebhookUrl(rawOverride)) {
          throw new ValidationError('Discord Webhook #tin-tuc không hợp lệ');
        }
        const forceRefresh = Boolean(body?.forceRefresh);
        const result =
          mode === 'weekly'
            ? await discordAutomations.dispatchWeeklyNews({
                forceRefresh,
                webhookUrlOverride: isOverride ? rawOverride : '',
                markScheduled: !isOverride,
              })
            : await discordAutomations.dispatchDailyNews({
                forceRefresh,
                webhookUrlOverride: isOverride ? rawOverride : '',
                markScheduled: !isOverride,
              });
        if (!result.ok) {
          return sendJson(res, 400, result);
        }
        return sendJson(res, 200, result);
      }

      if (method === 'GET' && pathname === '/api/market/weekly-summary') {
        const rawOffset = Number(urlObj.searchParams.get('weekOffset') || 0);
        const weekOffset = Number.isFinite(rawOffset)
          ? Math.max(-12, Math.min(0, Math.trunc(rawOffset)))
          : 0;
        const summary = marketHub.getWeeklySummary({ weekOffset });
        return sendJson(res, 200, {
          ok: true,
          summary,
          automation: discordAutomations.getAutomationStatus(),
        });
      }

      if (method === 'POST' && pathname === '/api/market/weekly-summary/dispatch') {
        const body = await readJsonBody(req, 128 * 1024);
        const rawOffset = Number(body?.weekOffset || 0);
        const weekOffset = Number.isFinite(rawOffset)
          ? Math.max(-12, Math.min(0, Math.trunc(rawOffset)))
          : 0;
        const rawOverride = String(body?.webhookUrl || '').trim();
        const isOverride = Boolean(rawOverride && !rawOverride.includes('••••'));
        if (isOverride && !isValidDiscordWebhookUrl(rawOverride)) {
          throw new ValidationError('Discord Webhook #tong-hop-tuan không hợp lệ');
        }
        const result = await discordAutomations.dispatchWeeklySummary({
          weekOffset,
          webhookUrlOverride: isOverride ? rawOverride : '',
          markScheduled: false,
        });
        if (!result.ok) {
          return sendJson(res, 400, result);
        }
        return sendJson(res, 200, result);
      }

      if (method === 'POST' && pathname === '/api/market/aplus/dispatch') {
        const body = await readJsonBody(req, 128 * 1024);
        const rawOverride = String(body?.webhookUrl || '').trim();
        const isOverride = Boolean(rawOverride && !rawOverride.includes('••••'));
        if (isOverride && !isValidDiscordWebhookUrl(rawOverride)) {
          throw new ValidationError('Discord Webhook #tin-hieu-a-plus không hợp lệ');
        }
        const result = await discordAutomations.dispatchLatestAPlusSignal({
          signalId: String(body?.signalId || '').trim(),
          webhookUrlOverride: isOverride ? rawOverride : '',
        });
        if (!result.ok) {
          return sendJson(res, 400, result);
        }
        return sendJson(res, 200, result);
      }

      if (method === 'POST' && pathname === '/api/market/journal/dispatch') {
        const body = await readJsonBody(req, 128 * 1024);
        const rawOverride = String(body?.webhookUrl || '').trim();
        const isOverride = Boolean(rawOverride && !rawOverride.includes('••••'));
        if (isOverride && !isValidDiscordWebhookUrl(rawOverride)) {
          throw new ValidationError('Discord Webhook #nhat-ky-lenh không hợp lệ');
        }
        const tradeId = String(body?.tradeId || '').trim();
        const allTrades = await store.listTrades({ source: 'all', sort: 'desc' });
        const targetTrade = tradeId
          ? allTrades.find((t) => t.id === tradeId)
          : allTrades.find((t) => t.source === 'mine') || allTrades[0];
        if (!targetTrade) {
          return sendJson(res, 404, { ok: false, error: 'Chưa có lệnh nào trong Nhật ký để gửi' });
        }
        const result = await discordAutomations.dispatchJournalTrade(targetTrade, {
          action: 'create',
          webhookUrlOverride: isOverride ? rawOverride : '',
        });
        if (!result.ok) {
          return sendJson(res, 400, result);
        }
        return sendJson(res, 200, result);
      }

      if (method === 'POST' && pathname === '/api/market/session-alert/dispatch') {
        const body = await readJsonBody(req, 128 * 1024);
        const rawOverride = String(body?.webhookUrl || '').trim();
        const isOverride = Boolean(rawOverride && !rawOverride.includes('••••'));
        if (isOverride && !isValidDiscordWebhookUrl(rawOverride)) {
          throw new ValidationError('Discord Webhook #canh-bao-phien không hợp lệ');
        }
        const result = await discordAutomations.dispatchSessionAlert({
          kind: String(body?.kind || 'live_status').trim(),
          webhookUrlOverride: isOverride ? rawOverride : '',
        });
        if (!result.ok) {
          return sendJson(res, 400, result);
        }
        return sendJson(res, 200, result);
      }

      // ---------------------------------------------------------------------
      // Academy Knowledge Catalog, Markdown Reader & Read-Only File Serving
      // ---------------------------------------------------------------------
      if (method === 'GET' && pathname === '/api/academy/catalog') {
        const catalog = buildAcademyCatalog();
        return sendJson(res, 200, catalog);
      }

      if (method === 'GET' && pathname === '/api/academy/doc') {
        const docRel = urlObj.searchParams.get('path') || '';
        if (!docRel) {
          return sendJson(res, 400, { error: 'Query parameter "path" is required' });
        }
        if (isTraversalOrForbidden(docRel)) {
          return sendJson(res, 403, { error: 'Forbidden: path traversal blocked' });
        }
        const resolved = resolveSafeAcademyPath(docRel, ['.md']);
        const markdown = fs.readFileSync(resolved.fullPath, 'utf8');
        const title = extractMarkdownTitle(markdown, path.basename(resolved.relPosix));
        const dirPosix = path.posix.dirname(resolved.relPosix);
        const baseUrl = dirPosix === '.' ? '/academy-files/' : `/academy-files/${dirPosix}/`;

        return sendJson(res, 200, {
          path: resolved.relPosix,
          title,
          markdown,
          baseUrl,
        });
      }

      if (method === 'GET' && pathname.startsWith('/academy-files/')) {
        const rawRel = rawPathOnly.slice('/academy-files/'.length);
        const resolved = resolveSafeAcademyPath(rawRel, ['.png', '.md']);
        return sendFile(
          res,
          resolved.fullPath,
          MIME_TYPES[resolved.ext] || 'application/octet-stream',
          'no-cache'
        );
      }

      // Any unmatched /api/* route returns clean 404 JSON
      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { error: `Unknown API route: ${method} ${pathname}` });
      }

      // ---------------------------------------------------------------------
      // Static Frontend Serving (web-app/public/* with SPA fallback)
      // ---------------------------------------------------------------------
      if (method !== 'GET' && method !== 'HEAD') {
        return sendJson(res, 405, { error: 'Method not allowed' });
      }

      if (!fs.existsSync(PUBLIC_DIR)) {
        return sendJson(res, 404, { error: 'Frontend public directory not found yet' });
      }

      let decodedPathname;
      try {
        decodedPathname = decodeURIComponent(pathname);
      } catch {
        return sendJson(res, 400, { error: 'Malformed URL' });
      }

      const relPublic = decodedPathname === '/' ? 'index.html' : decodedPathname.replace(/^\/+/, '');
      const candidatePath = path.resolve(PUBLIC_DIR, relPublic);
      const relCheck = path.relative(PUBLIC_DIR, candidatePath);
      if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) {
        return sendJson(res, 403, { error: 'Forbidden' });
      }

      if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile()) {
        const ext = path.extname(candidatePath).toLowerCase();
        return sendFile(res, candidatePath, MIME_TYPES[ext] || 'application/octet-stream', 'no-cache');
      }

      // SPA fallback to index.html for client-side routes without an explicit file extension
      const indexPath = path.join(PUBLIC_DIR, 'index.html');
      if (!path.extname(relPublic) && fs.existsSync(indexPath)) {
        return sendFile(res, indexPath, MIME_TYPES['.html'], 'no-cache');
      }

      return sendJson(res, 404, { error: 'Asset not found' });
    } catch (err) {
      const status = err.statusCode || (err instanceof ValidationError ? 400 : err instanceof NotFoundError ? 404 : 500);
      if (status >= 500) {
        console.error('[server error]', err);
      }
      return sendJson(res, status, { error: err.message || 'Internal server error' });
    }
  });

  server.on('close', () => {
    marketHub.stop();
    discordAutomations.stop();
  });

  return server;
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  const server = createAppServer({ dataDir: DATA_DIR, port: PORT });
  server.listen(PORT, HOST, () => {
    console.log(`Magic Trader Academy ICT Hub listening on http://${HOST}:${PORT}`);
  });
}
