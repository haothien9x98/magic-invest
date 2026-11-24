import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { SEED_TRADES, DEFAULT_PROGRESS } from './seed-data.js';

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
  }
}

export class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NotFoundError';
    this.statusCode = 404;
  }
}

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;
const SAFE_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_UPLOAD_NAME_RE = /^[a-zA-Z0-9._-]{1,120}\.(png|jpg|jpeg|webp)$/i;
const DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\r\n]+)$/i;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB binary limit

export function getTodayVnDate(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function clone(value) {
  return structuredClone(value);
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function sanitizeString(val, maxLen = 200, fieldName = 'field') {
  if (val === undefined || val === null) return '';
  if (typeof val !== 'string') {
    throw new ValidationError(`${fieldName} must be a string`);
  }
  return val.trim().slice(0, maxLen);
}

function sanitizeOptionalNumber(val, fieldName, { min = -Infinity, max = Infinity } = {}) {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < min || num > max) {
    throw new ValidationError(`${fieldName} must be a finite number`);
  }
  return round2(num);
}

function sanitizeRequiredNumber(val, fieldName, { defaultVal = 0, min = -Infinity, max = Infinity } = {}) {
  if (val === undefined || val === null || val === '') return defaultVal;
  const num = Number(val);
  if (!Number.isFinite(num) || num < min || num > max) {
    throw new ValidationError(`${fieldName} must be a finite number`);
  }
  return round2(num);
}

function sanitizeTagArray(arr, fieldName, maxItems = 25, maxLen = 64) {
  if (arr === undefined || arr === null) return [];
  if (!Array.isArray(arr)) {
    throw new ValidationError(`${fieldName} must be an array of strings`);
  }
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    if (typeof item !== 'string') {
      throw new ValidationError(`${fieldName} entries must be strings`);
    }
    const clean = item.trim().slice(0, maxLen);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= maxItems) break;
    }
  }
  return out;
}

function sanitizeScreenshots(arr) {
  if (arr === undefined || arr === null) return [];
  if (!Array.isArray(arr)) {
    throw new ValidationError('screenshots must be an array');
  }
  const out = [];
  for (const item of arr.slice(0, 12)) {
    if (typeof item !== 'string') {
      throw new ValidationError('screenshots entries must be strings');
    }
    const clean = item.trim().slice(0, 400);
    if (!clean) continue;
    if (clean.includes('..') || clean.includes('\\') || /^javascript:/i.test(clean)) {
      throw new ValidationError('Invalid screenshot path');
    }
    if (!clean.startsWith('/uploads/') && !clean.startsWith('/academy-files/')) {
      throw new ValidationError('Screenshot URL must start with /uploads/ or /academy-files/');
    }
    if (!out.includes(clean)) out.push(clean);
  }
  return out;
}

function normalizeDirection(val) {
  const s = sanitizeString(val || 'Buy', 16, 'direction').toLowerCase();
  if (s === 'buy' || s === 'long') return 'Buy';
  if (s === 'sell' || s === 'short') return 'Sell';
  throw new ValidationError('direction must be Buy or Sell');
}

function normalizeSource(val, fallback = 'mine') {
  if (val === undefined || val === null || val === '') return fallback;
  const s = sanitizeString(val, 32, 'source').toLowerCase();
  if (s === 'mine' || s === 'mentor-backtest') return s;
  throw new ValidationError('source must be "mine" or "mentor-backtest"');
}

function normalizeOutcome(val, pnlUsd, rMultiple) {
  if (val === undefined || val === null || val === '') {
    if (pnlUsd > 0 || rMultiple > 0) return 'Win';
    if (pnlUsd < 0 || rMultiple < 0) return 'Loss';
    return 'BE';
  }
  const s = sanitizeString(val, 16, 'outcome').toLowerCase();
  if (s === 'win' || s === 'w') return 'Win';
  if (s === 'loss' || s === 'l') return 'Loss';
  if (s === 'be' || s === 'breakeven' || s === 'even') return 'BE';
  throw new ValidationError('outcome must be Win, Loss, or BE');
}

function validateTradePayload(payload, { isUpdate = false, existing = null } = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ValidationError('Request body must be a JSON object');
  }

  const nowIso = new Date().toISOString();
  const base = existing || {};

  const source =
    payload.source !== undefined
      ? normalizeSource(payload.source)
      : base.source || 'mine';

  const date =
    payload.date !== undefined
      ? sanitizeString(payload.date, 16, 'date')
      : base.date || getTodayVnDate();
  if (!SAFE_DATE_RE.test(date)) {
    throw new ValidationError('date must use YYYY-MM-DD format');
  }

  const time =
    payload.time !== undefined
      ? sanitizeString(payload.time, 16, 'time')
      : base.time || '';

  const asset =
    payload.asset !== undefined
      ? sanitizeString(payload.asset, 32, 'asset')
      : base.asset || '';
  if (!asset) {
    throw new ValidationError('asset is required');
  }

  const session =
    payload.session !== undefined
      ? sanitizeString(payload.session, 40, 'session')
      : base.session || 'New York';

  const model =
    payload.model !== undefined
      ? sanitizeString(payload.model, 80, 'model')
      : base.model || '';
  if (!model) {
    throw new ValidationError('model is required');
  }

  const direction =
    payload.direction !== undefined
      ? normalizeDirection(payload.direction)
      : base.direction || 'Buy';

  const entryPrice =
    payload.entryPrice !== undefined
      ? sanitizeOptionalNumber(payload.entryPrice, 'entryPrice', { min: 0 })
      : base.entryPrice ?? null;

  const slPrice =
    payload.slPrice !== undefined
      ? sanitizeOptionalNumber(payload.slPrice, 'slPrice', { min: 0 })
      : base.slPrice ?? null;

  const tpPrice =
    payload.tpPrice !== undefined
      ? sanitizeOptionalNumber(payload.tpPrice, 'tpPrice', { min: 0 })
      : base.tpPrice ?? null;

  const exitPrice =
    payload.exitPrice !== undefined
      ? sanitizeOptionalNumber(payload.exitPrice, 'exitPrice', { min: 0 })
      : base.exitPrice ?? null;

  let slPoints =
    payload.slPoints !== undefined
      ? sanitizeOptionalNumber(payload.slPoints, 'slPoints', { min: 0 })
      : base.slPoints ?? null;

  if (slPoints === null && entryPrice !== null && slPrice !== null) {
    slPoints = round2(Math.abs(entryPrice - slPrice));
  }

  const riskUsd =
    payload.riskUsd !== undefined
      ? sanitizeRequiredNumber(payload.riskUsd, 'riskUsd', { defaultVal: 500, min: 0 })
      : base.riskUsd ?? 500;

  const pnlUsd =
    payload.pnlUsd !== undefined
      ? sanitizeRequiredNumber(payload.pnlUsd, 'pnlUsd', { defaultVal: 0 })
      : base.pnlUsd ?? 0;

  let rMultiple;
  if (payload.rMultiple !== undefined && payload.rMultiple !== null && payload.rMultiple !== '') {
    rMultiple = sanitizeRequiredNumber(payload.rMultiple, 'rMultiple', { defaultVal: 0 });
  } else if (isUpdate && payload.pnlUsd === undefined && payload.riskUsd === undefined && base.rMultiple !== undefined) {
    rMultiple = base.rMultiple;
  } else if (riskUsd > 0) {
    rMultiple = round2(pnlUsd / riskUsd);
  } else {
    rMultiple = base.rMultiple ?? 0;
  }

  const outcome =
    payload.outcome !== undefined
      ? normalizeOutcome(payload.outcome, pnlUsd, rMultiple)
      : isUpdate && base.outcome && payload.pnlUsd === undefined && payload.rMultiple === undefined
        ? base.outcome
        : normalizeOutcome(undefined, pnlUsd, rMultiple);

  const checklistGrade =
    payload.checklistGrade !== undefined
      ? sanitizeString(payload.checklistGrade, 16, 'checklistGrade')
      : base.checklistGrade || '';

  const checklistScore =
    payload.checklistScore !== undefined
      ? sanitizeOptionalNumber(payload.checklistScore, 'checklistScore', { min: 0, max: 100 })
      : base.checklistScore ?? null;

  const setupTags =
    payload.setupTags !== undefined
      ? sanitizeTagArray(payload.setupTags, 'setupTags')
      : base.setupTags || [];

  const mistakeTags =
    payload.mistakeTags !== undefined
      ? sanitizeTagArray(payload.mistakeTags, 'mistakeTags')
      : base.mistakeTags || [];

  const screenshots =
    payload.screenshots !== undefined
      ? sanitizeScreenshots(payload.screenshots)
      : base.screenshots || [];

  const notes =
    payload.notes !== undefined
      ? sanitizeString(payload.notes, 5000, 'notes')
      : base.notes || '';

  let id = base.id;
  if (!isUpdate) {
    if (payload.id !== undefined && payload.id !== null && payload.id !== '') {
      const candidate = sanitizeString(payload.id, 80, 'id');
      if (!SAFE_ID_RE.test(candidate)) {
        throw new ValidationError('Invalid trade id format');
      }
      id = candidate;
    } else {
      id = `trade-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    }
  }

  return {
    id,
    source,
    date,
    time,
    asset,
    session,
    model,
    direction,
    entryPrice,
    slPrice,
    tpPrice,
    exitPrice,
    slPoints,
    riskUsd,
    pnlUsd,
    rMultiple,
    outcome,
    checklistGrade,
    checklistScore,
    setupTags,
    mistakeTags,
    screenshots,
    notes,
    createdAt: base.createdAt || nowIso,
    updatedAt: nowIso,
  };
}

function validateImageMagicBytes(buf, ext) {
  if (buf.length < 12) return false;
  if (ext === 'png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === 'jpg' || ext === 'jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === 'webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export function createStore({ dataDir }) {
  const tradesFile = path.join(dataDir, 'trades.json');
  const progressFile = path.join(dataDir, 'progress.json');
  const uploadsDir = path.join(dataDir, 'uploads');
  const writeQueues = new Map();

  function enqueueWrite(key, task) {
    const prev = writeQueues.get(key) || Promise.resolve();
    const next = prev.then(task, task);
    writeQueues.set(
      key,
      next.catch(() => {})
    );
    return next;
  }

  function writeJsonAtomicSync(filePath, data) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmpPath = `${filePath}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    const serialized = `${JSON.stringify(data, null, 2)}\n`;
    try {
      fs.writeFileSync(tmpPath, serialized, 'utf8');
      fs.renameSync(tmpPath, filePath);
    } catch (err) {
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch {
        // Ignore cleanup failure
      }
      throw err;
    }
  }

  function ensureInitialized() {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(uploadsDir, { recursive: true });
    if (!fs.existsSync(tradesFile)) {
      writeJsonAtomicSync(tradesFile, clone(SEED_TRADES));
    }
    if (!fs.existsSync(progressFile)) {
      const initial = clone(DEFAULT_PROGRESS);
      initial.updatedAt = new Date().toISOString();
      writeJsonAtomicSync(progressFile, initial);
    }
  }

  function readTradesSync() {
    ensureInitialized();
    const raw = fs.readFileSync(tradesFile, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Corrupted trades.json: expected array');
    }
    return parsed;
  }

  function readProgressSync() {
    ensureInitialized();
    const raw = fs.readFileSync(progressFile, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Corrupted progress.json: expected object');
    }
    const defaults = clone(DEFAULT_PROGRESS);
    return {
      ...defaults,
      ...parsed,
      settings: {
        ...defaults.settings,
        ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
      },
      checklist: Array.isArray(parsed.checklist) ? parsed.checklist : defaults.checklist,
      driveWatched:
        parsed.driveWatched && typeof parsed.driveWatched === 'object' && !Array.isArray(parsed.driveWatched)
          ? parsed.driveWatched
          : {},
      backtestCount: Number.isInteger(parsed.backtestCount) ? parsed.backtestCount : 0,
      dailyNotes: typeof parsed.dailyNotes === 'string' ? parsed.dailyNotes : '',
    };
  }

  async function listTrades(filters = {}) {
    const all = readTradesSync();
    const source = (filters.source || 'all').toLowerCase();
    const model = (filters.model || '').trim().toLowerCase();
    const asset = (filters.asset || '').trim().toLowerCase();
    const session = (filters.session || '').trim().toLowerCase();
    const outcome = (filters.outcome || '').trim().toLowerCase();
    const q = (filters.q || '').trim().toLowerCase();
    const sort = (filters.sort || 'desc').toLowerCase();

    const filtered = all.filter((t) => {
      if (source !== 'all' && (t.source || '').toLowerCase() !== source) return false;
      if (model && model !== 'all' && (t.model || '').toLowerCase() !== model) return false;
      if (asset && asset !== 'all' && (t.asset || '').toLowerCase() !== asset) return false;
      if (session && session !== 'all' && (t.session || '').toLowerCase() !== session) return false;
      if (outcome && outcome !== 'all' && (t.outcome || '').toLowerCase() !== outcome) return false;
      if (q) {
        const haystack = [
          t.date,
          t.asset,
          t.session,
          t.model,
          t.direction,
          t.outcome,
          t.checklistGrade,
          t.notes,
          ...(Array.isArray(t.setupTags) ? t.setupTags : []),
          ...(Array.isArray(t.mistakeTags) ? t.mistakeTags : []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      const cmp =
        (a.date || '').localeCompare(b.date || '') ||
        (a.time || '').localeCompare(b.time || '') ||
        (a.createdAt || '').localeCompare(b.createdAt || '');
      return sort === 'asc' ? cmp : -cmp;
    });

    return filtered;
  }

  async function createTrade(payload) {
    return enqueueWrite('trades', () => {
      const trades = readTradesSync();
      const trade = validateTradePayload(payload, { isUpdate: false });
      if (trades.some((t) => t.id === trade.id)) {
        trade.id = `trade-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      }
      trades.push(trade);
      writeJsonAtomicSync(tradesFile, trades);
      return trade;
    });
  }

  async function updateTrade(id, payload) {
    if (!SAFE_ID_RE.test(id || '')) {
      throw new ValidationError('Invalid trade ID');
    }
    return enqueueWrite('trades', () => {
      const trades = readTradesSync();
      const idx = trades.findIndex((t) => t.id === id);
      if (idx === -1) {
        throw new NotFoundError(`Trade not found: ${id}`);
      }
      const updated = validateTradePayload(payload, {
        isUpdate: true,
        existing: trades[idx],
      });
      trades[idx] = updated;
      writeJsonAtomicSync(tradesFile, trades);
      return updated;
    });
  }

  async function deleteTrade(id) {
    if (!SAFE_ID_RE.test(id || '')) {
      throw new ValidationError('Invalid trade ID');
    }
    return enqueueWrite('trades', () => {
      const trades = readTradesSync();
      const idx = trades.findIndex((t) => t.id === id);
      if (idx === -1) {
        throw new NotFoundError(`Trade not found: ${id}`);
      }
      trades.splice(idx, 1);
      writeJsonAtomicSync(tradesFile, trades);
      return { ok: true, deletedId: id };
    });
  }

  async function importTrades(payload) {
    const rawList = Array.isArray(payload) ? payload : payload?.trades;
    if (!Array.isArray(rawList)) {
      throw new ValidationError('Import body must be an array or { trades: [...] }');
    }
    if (rawList.length > 500) {
      throw new ValidationError('Maximum 500 trades per import batch');
    }

    return enqueueWrite('trades', () => {
      const trades = readTradesSync();
      const existingIds = new Set(trades.map((t) => t.id));
      let imported = 0;
      let skipped = 0;
      const added = [];

      for (const item of rawList) {
        if (item && typeof item.id === 'string' && existingIds.has(item.id)) {
          skipped += 1;
          continue;
        }
        const validated = validateTradePayload(item, { isUpdate: false });
        while (existingIds.has(validated.id)) {
          validated.id = `trade-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
        }
        existingIds.add(validated.id);
        trades.push(validated);
        added.push(validated);
        imported += 1;
      }

      if (imported > 0) {
        writeJsonAtomicSync(tradesFile, trades);
      }
      return {
        ok: true,
        imported,
        skipped,
        total: trades.length,
        trades: added,
      };
    });
  }

  async function saveUpload({ filename, dataUrl }) {
    ensureInitialized();
    if (typeof dataUrl !== 'string') {
      throw new ValidationError('dataUrl is required');
    }
    const match = DATA_URL_RE.exec(dataUrl.trim());
    if (!match) {
      throw new ValidationError('dataUrl must be a base64 image (png, jpg, jpeg, or webp)');
    }

    const rawMimeExt = match[1].toLowerCase();
    const ext = rawMimeExt === 'jpeg' ? 'jpg' : rawMimeExt;
    const base64Clean = match[2].replace(/\s+/g, '');
    const buf = Buffer.from(base64Clean, 'base64');

    if (buf.length === 0 || buf.length > MAX_UPLOAD_BYTES) {
      throw new ValidationError('Uploaded image must be between 1 byte and 10 MB');
    }
    if (!validateImageMagicBytes(buf, rawMimeExt)) {
      throw new ValidationError('Image binary signature does not match declared MIME type');
    }

    const baseName = path
      .basename(sanitizeString(filename || 'chart', 80, 'filename'), path.extname(filename || ''))
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'chart';

    const savedName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${baseName}.${ext}`;
    const destPath = path.join(uploadsDir, savedName);
    const tmpPath = `${destPath}.tmp`;
    fs.writeFileSync(tmpPath, buf);
    fs.renameSync(tmpPath, destPath);

    return {
      url: `/uploads/${savedName}`,
      filename: savedName,
      sizeBytes: buf.length,
    };
  }

  function resolveUploadPath(fileName) {
    ensureInitialized();
    if (!SAFE_UPLOAD_NAME_RE.test(fileName || '') || fileName.includes('..')) {
      throw new ValidationError('Invalid upload filename');
    }
    const fullPath = path.resolve(uploadsDir, fileName);
    const rel = path.relative(uploadsDir, fullPath);
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new ValidationError('Invalid upload path');
    }
    return fullPath;
  }

  async function getProgress() {
    return readProgressSync();
  }

  async function updateProgress(patch) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
      throw new ValidationError('Progress payload must be a JSON object');
    }

    return enqueueWrite('progress', () => {
      const current = readProgressSync();
      const next = clone(current);

      if (patch.settings !== undefined) {
        if (!patch.settings || typeof patch.settings !== 'object' || Array.isArray(patch.settings)) {
          throw new ValidationError('settings must be an object');
        }
        const s = patch.settings;
        if (s.accountBalance !== undefined) {
          const bal = Number(s.accountBalance);
          if (!Number.isFinite(bal) || bal <= 0 || bal > 1000000000) {
            throw new ValidationError('settings.accountBalance must be > 0');
          }
          next.settings.accountBalance = round2(bal);
        }
        if (s.riskPerTradeUsd !== undefined) {
          const rUsd = Number(s.riskPerTradeUsd);
          if (!Number.isFinite(rUsd) || rUsd < 0 || rUsd > 10000000) {
            throw new ValidationError('settings.riskPerTradeUsd must be >= 0');
          }
          next.settings.riskPerTradeUsd = round2(rUsd);
        }
        if (s.riskPct !== undefined) {
          const rPct = Number(s.riskPct);
          if (!Number.isFinite(rPct) || rPct < 0 || rPct > 100) {
            throw new ValidationError('settings.riskPct must be between 0 and 100');
          }
          next.settings.riskPct = round2(rPct);
        }
        if (s.maxTradesPerDay !== undefined) {
          const maxT = Number(s.maxTradesPerDay);
          if (!Number.isInteger(maxT) || maxT < 1 || maxT > 20) {
            throw new ValidationError('settings.maxTradesPerDay must be an integer between 1 and 20');
          }
          next.settings.maxTradesPerDay = maxT;
        }
        if (s.dstMode !== undefined) {
          if (s.dstMode !== 'summer' && s.dstMode !== 'winter') {
            throw new ValidationError('settings.dstMode must be "summer" or "winter"');
          }
          next.settings.dstMode = s.dstMode;
        }
        if (s.theme !== undefined) {
          if (s.theme !== 'dark' && s.theme !== 'light') {
            throw new ValidationError('settings.theme must be "dark" or "light"');
          }
          next.settings.theme = s.theme;
        }
      }

      if (patch.checklist !== undefined) {
        if (Array.isArray(patch.checklist)) {
          next.checklist = patch.checklist.slice(0, 100).map((item) => {
            if (!item || typeof item !== 'object') {
              throw new ValidationError('checklist items must be objects');
            }
            const id = sanitizeString(item.id, 64, 'checklist.id');
            if (!SAFE_ID_RE.test(id)) {
              throw new ValidationError('Invalid checklist item id');
            }
            return {
              id,
              week: Number.isInteger(item.week) ? item.week : 1,
              dayLabel: sanitizeString(item.dayLabel || '', 64, 'checklist.dayLabel'),
              title: sanitizeString(item.title || '', 200, 'checklist.title'),
              description: sanitizeString(item.description || '', 600, 'checklist.description'),
              docPath: sanitizeString(item.docPath || '', 240, 'checklist.docPath'),
              driveIds: Array.isArray(item.driveIds)
                ? item.driveIds.filter((d) => typeof d === 'string').slice(0, 10)
                : [],
              done: Boolean(item.done),
            };
          });
        } else if (patch.checklist && typeof patch.checklist === 'object') {
          for (const [id, done] of Object.entries(patch.checklist)) {
            const target = next.checklist.find((item) => item.id === id);
            if (target) target.done = Boolean(done);
          }
        } else {
          throw new ValidationError('checklist must be an array or id->boolean map');
        }
      }

      if (patch.driveWatched !== undefined) {
        if (!patch.driveWatched || typeof patch.driveWatched !== 'object' || Array.isArray(patch.driveWatched)) {
          throw new ValidationError('driveWatched must be an object map');
        }
        const mergedDrive = { ...next.driveWatched };
        for (const [k, v] of Object.entries(patch.driveWatched)) {
          if (!SAFE_ID_RE.test(k)) {
            throw new ValidationError(`Invalid driveWatched key: ${k}`);
          }
          mergedDrive[k] = Boolean(v);
        }
        next.driveWatched = mergedDrive;
      }

      if (patch.backtestCount !== undefined) {
        const count = Number(patch.backtestCount);
        if (!Number.isInteger(count) || count < 0 || count > 100000) {
          throw new ValidationError('backtestCount must be a non-negative integer');
        }
        next.backtestCount = count;
      }

      if (patch.dailyNotes !== undefined) {
        if (typeof patch.dailyNotes !== 'string') {
          throw new ValidationError('dailyNotes must be a string');
        }
        next.dailyNotes = patch.dailyNotes.slice(0, 20000);
      }

      next.updatedAt = new Date().toISOString();
      writeJsonAtomicSync(progressFile, next);
      return next;
    });
  }

  return {
    init: ensureInitialized,
    listTrades,
    createTrade,
    updateTrade,
    deleteTrade,
    importTrades,
    saveUpload,
    resolveUploadPath,
    getProgress,
    updateProgress,
  };
}
