/**
 * Browser-side static backend for GitHub Pages deployment.
 * Loaded dynamically only when `window.__MTA_STATIC_MODE__ === true`.
 */

import { SEED_TRADES, DEFAULT_PROGRESS } from './engine/seed-data.js';
import { computeAnalytics } from './engine/analytics.js';
import {
  SUPPORTED_ASSETS,
  SUPPORTED_TIMEFRAMES,
  analyzeMarket,
  buildSimulatedSession,
  roundPrice,
} from './engine/ict-engine.js';

const TRADES_KEY = 'mta_pages_trades_v1';
const PROGRESS_KEY = 'mta_pages_progress_v1';
const SIGNALS_KEY = 'mta_pages_signals_v1';
const CONFIG_KEY = 'mta_pages_config_v1';

class StaticApiError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function clone(val) {
  return JSON.parse(JSON.stringify(val));
}

function normalizeStaticAssetPath(url) {
  if (typeof url === 'string' && url.startsWith('/academy-files/')) {
    return `.${url}`;
  }
  return url;
}

function normalizeSeedTrade(t) {
  return {
    ...clone(t),
    screenshots: Array.isArray(t.screenshots)
      ? t.screenshots.map(normalizeStaticAssetPath)
      : [],
  };
}

function readJsonStorage(key, fallbackFactory) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed !== null && parsed !== undefined) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  const initial = fallbackFactory();
  try {
    window.localStorage.setItem(key, JSON.stringify(initial));
  } catch {
    // ignore quota errors
  }
  return initial;
}

function writeJsonStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function getAllTradesRaw() {
  const list = readJsonStorage(TRADES_KEY, () => SEED_TRADES.map(normalizeSeedTrade));
  return Array.isArray(list) ? list : SEED_TRADES.map(normalizeSeedTrade);
}

function getProgressRaw() {
  const base = clone(DEFAULT_PROGRESS);
  const stored = readJsonStorage(PROGRESS_KEY, () => base);
  return {
    ...base,
    ...(stored || {}),
    settings: {
      ...base.settings,
      ...(stored?.settings || {}),
    },
    driveWatched: {
      ...(stored?.driveWatched || {}),
    },
    checklist: Array.isArray(stored?.checklist) ? stored.checklist : base.checklist,
  };
}

function getMarketConfigRaw() {
  const base = {
    provider: 'simulator',
    pollIntervalSec: 15,
    mt5: {
      brokerPreset: 'exness',
      bridgeSecret: 'local-only-when-running-node-server',
      symbolMap: { US100: 'USTECm', SP500: 'US500m', XAUUSD: 'XAUUSDm' },
    },
    oanda: {
      environment: 'practice',
      hasApiToken: false,
      apiTokenMasked: '',
      accountId: '',
      symbolMap: { US100: 'NAS100_USD', SP500: 'SPX500_USD', XAUUSD: 'XAU_USD' },
    },
    alerts: {
      webSound: true,
      webBrowserNotification: false,
      minGrade: 'A+',
      focusAssets: ['XAUUSD', 'US100'],
      minQualityScore: 80,
      requireKillzone: true,
      enable2030Filter: true,
      enableFvgChainFilter: true,
      enableSlVolatilityFilter: true,
      enableCandleForceFilter: true,
      telegram: { enabled: false, hasBotToken: false, botTokenMasked: '', chatId: '' },
      discord: {
        enabled: false,
        hasWebhookUrl: false,
        webhookUrlMasked: '',
        hasNewsWebhookUrl: false,
        newsWebhookUrlMasked: '',
        hasSummaryWebhookUrl: false,
        summaryWebhookUrlMasked: '',
        hasAPlusWebhookUrl: false,
        aPlusWebhookUrlMasked: '',
        hasJournalWebhookUrl: false,
        journalWebhookUrlMasked: '',
        hasSessionWebhookUrl: false,
        sessionWebhookUrlMasked: '',
        autoDailyNews: true,
        autoWeeklyNews: true,
        autoWeeklySummary: true,
        autoAPlus: true,
        autoJournalLog: true,
        autoSessionAlerts: true,
        threadIds: { US100: '', SP500: '', XAUUSD: '' },
      },
    },
    brokerPresets: {
      exness: { id: 'exness', label: 'Exness MT5', symbolMap: { US100: 'USTECm', SP500: 'US500m', XAUUSD: 'XAUUSDm' } },
      the5ers: { id: 'the5ers', label: 'The5ers MT5', symbolMap: { US100: 'NAS100', SP500: 'SPX500', XAUUSD: 'XAUUSD' } },
      standard: { id: 'standard', label: 'MT5 Chuẩn / Raw', symbolMap: { US100: 'US100', SP500: 'US500', XAUUSD: 'XAUUSD' } },
    },
    updatedAt: null,
  };
  const stored = readJsonStorage(CONFIG_KEY, () => base);
  return {
    ...base,
    ...(stored || {}),
    provider: 'simulator',
    alerts: {
      ...base.alerts,
      ...(stored?.alerts || {}),
    },
  };
}

let catalogCache = null;
const simBuffers = { US100: [], SP500: [], XAUUSD: [] };
let simStep = 0;

function ensureSimulatedBars() {
  simStep += 1;
  const nowSec = Math.floor(Date.now() / 1000);
  for (const asset of SUPPORTED_ASSETS) {
    simBuffers[asset] = buildSimulatedSession({
      asset,
      nowSec,
      barsCount: 480,
      seedShift: simStep,
      forceSignal: false,
    });
  }
}

function buildQuotes() {
  if (simBuffers.US100.length === 0) ensureSimulatedBars();
  const quotes = {};
  for (const asset of SUPPORTED_ASSETS) {
    const bars = simBuffers[asset];
    const last = bars[bars.length - 1];
    const ref = bars.length > 60 ? bars[bars.length - 61] : bars[0];
    const chg = ref?.close > 0 ? roundPrice(((last.close - ref.close) / ref.close) * 100) : 0;
    quotes[asset] = {
      asset,
      last: last.close,
      bid: last.close,
      ask: last.close,
      spread: 0,
      changePct: chg,
      barTime: last.time,
      sourceLabel: 'ICT Simulator (GitHub Pages)',
      updatedAt: new Date().toISOString(),
    };
  }
  return quotes;
}

function buildMarketStatus() {
  const quotes = buildQuotes();
  const sigs = readJsonStorage(SIGNALS_KEY, () => []);
  return {
    provider: 'simulator',
    state: 'online',
    staticMode: true,
    lastSyncAt: new Date().toISOString(),
    lastError: null,
    dstMode: getProgressRaw().settings?.dstMode || 'summer',
    barCounts: {
      US100: simBuffers.US100.length,
      SP500: simBuffers.SP500.length,
      XAUUSD: simBuffers.XAUUSD.length,
    },
    quotes,
    signalsCount: Array.isArray(sigs) ? sigs.length : 0,
  };
}

function extractTitle(md, fallback) {
  const lines = String(md || '').split(/\r?\n/);
  for (const line of lines.slice(0, 25)) {
    const m = /^#\s+(.+)$/.exec(line.trim());
    if (m) return m[1].replace(/`/g, '').trim();
  }
  return fallback;
}

function requireNodeServerError() {
  return Promise.reject(
    new StaticApiError(
      'Tính năng kết nối Live & gửi Discord/Telegram cần chạy máy chủ Node.js trên máy hoặc VPS (`npm start` trong web-app). Bản GitHub Pages chạy hoàn toàn trên trình duyệt với ICT Simulator & Nhật ký localStorage.',
      400
    )
  );
}

export const staticBackend = {
  async health() {
    return { ok: true, mode: 'github-pages-static', uptimeSec: Math.floor(performance.now() / 1000) };
  },

  async getTrades(filters = {}) {
    let list = getAllTradesRaw();
    const { source = 'all', model = '', asset = '', session = '', outcome = '', q = '', sort = 'desc' } = filters;
    if (source && source !== 'all') list = list.filter((t) => t.source === source);
    if (model) list = list.filter((t) => t.model === model);
    if (asset) list = list.filter((t) => t.asset === asset);
    if (session) list = list.filter((t) => t.session === session);
    if (outcome) list = list.filter((t) => t.outcome === outcome);
    if (q) {
      const ql = q.toLowerCase();
      list = list.filter((t) =>
        `${t.asset} ${t.model} ${t.session} ${t.notes || ''} ${(t.setupTags || []).join(' ')}`.toLowerCase().includes(ql)
      );
    }
    list.sort((a, b) => {
      const cmp = (a.date || '').localeCompare(b.date || '') || (a.time || '').localeCompare(b.time || '');
      return sort === 'asc' ? cmp : -cmp;
    });
    return { total: list.length, trades: list };
  },

  async createTrade(payload) {
    const list = getAllTradesRaw();
    const risk = Number(payload?.riskUsd || 500);
    const pnl = Number(payload?.pnlUsd || 0);
    const rMult =
      payload?.rMultiple !== undefined && payload.rMultiple !== ''
        ? Number(payload.rMultiple)
        : risk > 0
          ? Math.round((pnl / risk) * 100) / 100
          : 0;
    const trade = {
      id: `trade-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      source: payload?.source || 'mine',
      date: payload?.date || new Date().toISOString().slice(0, 10),
      time: payload?.time || '',
      asset: payload?.asset || 'US100',
      session: payload?.session || 'New York',
      model: payload?.model || '19H-20H CR Model',
      direction: payload?.direction === 'Sell' ? 'Sell' : 'Buy',
      entryPrice: payload?.entryPrice ?? null,
      slPrice: payload?.slPrice ?? null,
      tpPrice: payload?.tpPrice ?? null,
      exitPrice: payload?.exitPrice ?? null,
      slPoints: payload?.slPoints ?? null,
      riskUsd: risk,
      pnlUsd: pnl,
      rMultiple: rMult,
      outcome: payload?.outcome || (pnl > 0 ? 'Win' : pnl < 0 ? 'Loss' : 'BE'),
      checklistGrade: payload?.checklistGrade || '',
      checklistScore: payload?.checklistScore ?? null,
      setupTags: Array.isArray(payload?.setupTags) ? payload.setupTags : [],
      mistakeTags: Array.isArray(payload?.mistakeTags) ? payload.mistakeTags : [],
      screenshots: Array.isArray(payload?.screenshots) ? payload.screenshots : [],
      notes: String(payload?.notes || ''),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    list.unshift(trade);
    writeJsonStorage(TRADES_KEY, list);
    return { trade };
  },

  async updateTrade(id, patch) {
    const list = getAllTradesRaw();
    const idx = list.findIndex((t) => t.id === id);
    if (idx < 0) throw new StaticApiError('Không tìm thấy giao dịch', 404);
    const updated = { ...list[idx], ...patch, id, updatedAt: new Date().toISOString() };
    list[idx] = updated;
    writeJsonStorage(TRADES_KEY, list);
    return { trade: updated };
  },

  async deleteTrade(id) {
    const list = getAllTradesRaw().filter((t) => t.id !== id);
    writeJsonStorage(TRADES_KEY, list);
    return { ok: true, deletedId: id };
  },

  async importTrades(payload) {
    const incoming = Array.isArray(payload) ? payload : payload?.trades || [];
    const list = getAllTradesRaw();
    let count = 0;
    for (const item of incoming) {
      if (!item || typeof item !== 'object') continue;
      list.unshift(normalizeSeedTrade({ ...item, id: item.id || `imp-${Date.now()}-${count}` }));
      count += 1;
    }
    writeJsonStorage(TRADES_KEY, list);
    return { imported: count, total: list.length };
  },

  async uploadImage(filename, dataUrl) {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      throw new StaticApiError('Ảnh không hợp lệ', 400);
    }
    if (dataUrl.length > 5 * 1024 * 1024) {
      throw new StaticApiError('Ảnh vượt quá 5MB cho lưu trữ trình duyệt', 400);
    }
    return { url: dataUrl, filename };
  },

  async getAnalytics(source = 'all') {
    const trades = getAllTradesRaw();
    const progress = getProgressRaw();
    return computeAnalytics(trades, { source, progress });
  },

  async getProgress() {
    return getProgressRaw();
  },

  async saveProgress(payload) {
    const cur = getProgressRaw();
    const next = {
      ...cur,
      ...payload,
      settings: { ...cur.settings, ...(payload?.settings || {}) },
      driveWatched: { ...cur.driveWatched, ...(payload?.driveWatched || {}) },
    };
    writeJsonStorage(PROGRESS_KEY, next);
    return next;
  },

  async getAcademyCatalog() {
    if (catalogCache) return catalogCache;
    const res = await fetch('./static-data/catalog.json');
    if (!res.ok) throw new StaticApiError('Không tải được danh mục kiến thức tĩnh', res.status);
    catalogCache = await res.json();
    return catalogCache;
  },

  async getAcademyDoc(docPath) {
    const clean = String(docPath || '').replace(/^\/+/, '');
    if (!clean || clean.includes('..')) {
      throw new StaticApiError('Đường dẫn tài liệu không hợp lệ', 400);
    }
    const res = await fetch(`./academy-files/${clean}`);
    if (!res.ok) throw new StaticApiError(`Không tải được tài liệu ${clean}`, res.status);
    const markdown = await res.text();
    const parts = clean.split('/');
    const fileName = parts[parts.length - 1];
    const dirPosix = parts.slice(0, -1).join('/');
    return {
      path: clean,
      title: extractTitle(markdown, fileName),
      markdown,
      baseUrl: dirPosix ? `./academy-files/${dirPosix}/` : './academy-files/',
    };
  },

  async getMarketStatus() {
    return buildMarketStatus();
  },

  async getMarketConfig() {
    return getMarketConfigRaw();
  },

  async saveMarketConfig(patch) {
    const cur = getMarketConfigRaw();
    const next = {
      ...cur,
      ...(patch || {}),
      provider: 'simulator',
      alerts: { ...cur.alerts, ...(patch?.alerts || {}) },
      updatedAt: new Date().toISOString(),
    };
    writeJsonStorage(CONFIG_KEY, next);
    return next;
  },

  async getMarketCandles(asset = 'US100', tf = 'M4') {
    if (simBuffers.US100.length === 0) ensureSimulatedBars();
    const cleanAsset = SUPPORTED_ASSETS.includes(asset) ? asset : 'US100';
    const cleanTf = SUPPORTED_TIMEFRAMES.includes(String(tf).toUpperCase()) ? String(tf).toUpperCase() : 'M4';
    const peerAsset = cleanAsset === 'US100' ? 'SP500' : cleanAsset === 'SP500' ? 'US100' : null;
    const dstMode = getProgressRaw().settings?.dstMode || 'summer';
    const cfg = getMarketConfigRaw();

    const analysis = analyzeMarket({
      asset: cleanAsset,
      m1Bars: simBuffers[cleanAsset],
      peerM1Bars: peerAsset ? simBuffers[peerAsset] : [],
      timeframe: cleanTf,
      dstMode,
      alertConfig: cfg.alerts,
    });
    const quotes = buildQuotes();
    return {
      ...analysis,
      quote: quotes[cleanAsset],
      quotes,
      status: buildMarketStatus(),
    };
  },

  async getMarketSignals() {
    const list = readJsonStorage(SIGNALS_KEY, () => []);
    return { signals: Array.isArray(list) ? list : [] };
  },

  async clearMarketSignals() {
    writeJsonStorage(SIGNALS_KEY, []);
    return { ok: true };
  },

  async simulateSignal(payload = {}) {
    const cleanAsset = SUPPORTED_ASSETS.includes(payload?.asset) ? payload.asset : 'US100';
    const dstMode = getProgressRaw().settings?.dstMode || 'summer';
    const cfg = getMarketConfigRaw();
    const nowSec = Math.floor(Date.now() / 1000);
    const simDir = payload?.direction === 'Sell' ? 'Sell' : 'Buy';
    const simBars = buildSimulatedSession({
      asset: cleanAsset,
      nowSec,
      barsCount: 480,
      seedShift: Math.floor(Math.random() * 500) + 1,
      forceSignal: true,
      direction: simDir,
    });
    const peerAsset = cleanAsset === 'US100' ? 'SP500' : 'US100';
    const peerBars = buildSimulatedSession({
      asset: peerAsset,
      nowSec,
      barsCount: 480,
      seedShift: 1,
      forceSignal: false,
      direction: simDir,
    });
    const analysis = analyzeMarket({
      asset: cleanAsset,
      m1Bars: simBars,
      peerM1Bars: peerBars,
      timeframe: 'M4',
      dstMode,
      alertConfig: {
        ...cfg.alerts,
        ignoreKillzoneForDemo: true,
      },
    });
    const baseSig = analysis.signals[0] || {
      asset: cleanAsset,
      timeframe: 'M4',
      model: 'CR / Magic Model',
      pattern: simDir === 'Sell' ? 'Cemented High M4' : 'Cemented Low M4',
      direction: simDir,
      time: Math.floor(nowSec / 60) * 60,
      timeLabel: 'Simulator',
      entryPrice: simBars[simBars.length - 1].close,
      slPrice: roundPrice(simBars[simBars.length - 1].close - 18),
      tightSlPrice: roundPrice(simBars[simBars.length - 1].close - 11),
      slPoints: 18,
      tp15R: roundPrice(simBars[simBars.length - 1].close + 27),
      tp2R: roundPrice(simBars[simBars.length - 1].close + 36),
      defaultRr: 1.5,
      grade: 'A+',
      qualityScore: 92,
      probabilityEstimate: 78,
      probabilityLabel: 'Rất cao (~75–80%)',
      killzoneLabel: 'Demo Prime Killzone (TEST)',
      inKillzone: true,
      isFocusAsset: ['XAUUSD', 'US100'].includes(cleanAsset),
      assetLabel: cleanAsset === 'US100' ? 'NAS100 (US100)' : cleanAsset,
      scoreBreakdown: {
        liquidity: 25,
        killzone: 20,
        execution: 20,
        htfContext: 12,
        smtAndRisk: 15,
      },
      confluences: ['Sweep Keylevel Phiên / H1', 'Cemented Low M4', 'Lực Nến Fibo 0.25', 'SMT Phân Kỳ Tăng'],
      warnings: [],
      sessionLabel: 'ICT Simulator Demo',
    };
    const testSig = {
      ...baseSig,
      id: `sig_test_${cleanAsset}_${Date.now()}`,
      isTest: true,
      provider: 'simulator',
      createdAt: new Date().toISOString(),
    };
    const prev = readJsonStorage(SIGNALS_KEY, () => []);
    const next = [testSig, ...(Array.isArray(prev) ? prev : [])].slice(0, 50);
    writeJsonStorage(SIGNALS_KEY, next);
    return { ok: true, signal: testSig, deliveryResults: [] };
  },

  dispatchMarketSignal: requireNodeServerError,
  testOanda: requireNodeServerError,
  testAlerts: requireNodeServerError,
  getMarketNews: requireNodeServerError,
  dispatchMarketNews: requireNodeServerError,
  getWeeklySummary: requireNodeServerError,
  dispatchWeeklySummary: requireNodeServerError,
  dispatchAPlusSignal: requireNodeServerError,
  dispatchJournalTrade: requireNodeServerError,
  dispatchSessionAlert: requireNodeServerError,
};
