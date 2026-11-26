import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { formatAssetDisplayName } from './ict-engine.js';

const execFileAsync = promisify(execFile);

export const CHART_WIDTH = 1400;
export const CHART_HEIGHT = 820;
export const CHART_VERSION = 'v3';
const VN_OFFSET_SEC = 7 * 3600;

let renderQueue = Promise.resolve();

export function sanitizeSignalFilename(signalId) {
  const safe = String(signalId || 'signal')
    .replace(/[^A-Za-z0-9._-]/g, '_')
    .replace(/\.+/g, '_')
    .slice(0, 92);
  return `${safe || 'signal'}_${CHART_VERSION}.png`;
}

export function findHeadlessBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return candidate;
    } catch {
      // skip inaccessible path
    }
  }
  return null;
}

export function tfDurationSec(tf) {
  const clean = String(tf || 'M4').toUpperCase();
  if (clean === 'M1') return 60;
  if (clean === 'M4') return 240;
  if (clean === 'M5') return 300;
  if (clean === 'M15') return 900;
  if (clean === 'H1') return 3600;
  if (clean === '7H') return 25200;
  return 240;
}

export function resolveHigherTimeframe(entryTf, h1Count = 0, m15Count = 0) {
  const clean = String(entryTf || 'M4').toUpperCase();
  if (clean === 'H1' || clean === '7H') return '7H';
  if (clean === 'M15') return 'H1';
  if (Number(h1Count) < 8 && Number(m15Count) >= 8) {
    return 'M15';
  }
  return 'H1';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtPrice(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '--';
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function fmtAxisTimeVn(unixSec) {
  const d = new Date((Math.floor(Number(unixSec) || 0) + VN_OFFSET_SEC) * 1000);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function fmtDateTimeVn(unixSec) {
  const d = new Date((Math.floor(Number(unixSec) || 0) + VN_OFFSET_SEC) * 1000);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mo = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${dd}/${mo}/${yyyy} ${hh}:${mm}`;
}

function clampText(text, maxLen = 156) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(10, maxLen - 3)).trimEnd()}...`;
}

function sanitizeCandles(candles) {
  return (Array.isArray(candles) ? candles : [])
    .filter(
      (c) =>
        c &&
        Number.isFinite(Number(c.time)) &&
        Number.isFinite(Number(c.open)) &&
        Number.isFinite(Number(c.high)) &&
        Number.isFinite(Number(c.low)) &&
        Number.isFinite(Number(c.close)) &&
        Number(c.high) >= Number(c.low)
    )
    .map((c) => ({
      time: Number(c.time),
      open: Number(c.open),
      high: Number(c.high),
      low: Number(c.low),
      close: Number(c.close),
    }))
    .sort((a, b) => a.time - b.time);
}

export function buildSyntheticFallbackCandles(signal, tfOverride = null, barCount = 32) {
  const isBuy = signal?.direction !== 'Sell';
  const entry = Number.isFinite(Number(signal?.entryPrice)) ? Number(signal.entryPrice) : 25000;
  const rawSl = Number(signal?.slPrice);
  const rawRisk =
    Number.isFinite(rawSl) && Math.abs(entry - rawSl) > 0
      ? Math.abs(entry - rawSl)
      : Math.max(5, entry * 0.0008);
  const tf = tfOverride || signal?.timeframe || 'M4';
  const tfSec = tfDurationSec(tf);
  const stepScale = tf === 'H1' || tf === '7H' ? 2.1 : tf === 'M15' ? 1.45 : 1.0;
  const baseTime = Number.isFinite(Number(signal?.time))
    ? Math.floor(Number(signal.time) / tfSec) * tfSec
    : Math.floor(Date.now() / 1000 / tfSec) * tfSec;

  const count = Math.max(12, barCount);
  const bars = [];
  let cursor = isBuy ? entry + rawRisk * 0.45 * stepScale : entry - rawRisk * 0.45 * stepScale;

  for (let i = 0; i < count; i++) {
    const time = baseTime - (count - 1 - i) * tfSec;
    if (i < count - 3) {
      const drift = (isBuy ? -rawRisk * 0.032 : rawRisk * 0.032) * stepScale;
      const wave = Math.sin(i * 0.9) * rawRisk * 0.16 * stepScale;
      const open = cursor;
      const close = open + drift + wave * 0.35;
      const bodyMax = Math.max(open, close);
      const bodyMin = Math.min(open, close);
      bars.push({
        time,
        open,
        high: bodyMax + rawRisk * 0.14 * stepScale,
        low: bodyMin - rawRisk * 0.14 * stepScale,
        close,
      });
      cursor = close;
    } else if (i === count - 3) {
      const open = cursor;
      const close = isBuy ? entry - rawRisk * 0.45 : entry + rawRisk * 0.45;
      bars.push({
        time,
        open,
        high: Math.max(open, close) + rawRisk * 0.14 * stepScale,
        low: Math.min(open, close) - rawRisk * 0.14 * stepScale,
        close,
      });
      cursor = close;
    } else if (i === count - 2) {
      const open = cursor;
      const close = isBuy ? entry - rawRisk * 0.68 : entry + rawRisk * 0.68;
      const sweepExtreme = isBuy ? entry - rawRisk * 0.92 : entry + rawRisk * 0.92;
      bars.push({
        time,
        open,
        high: isBuy ? Math.max(open, close) + rawRisk * 0.12 : sweepExtreme,
        low: isBuy ? sweepExtreme : Math.min(open, close) - rawRisk * 0.12,
        close,
      });
      cursor = close;
    } else {
      const open = cursor;
      const close = entry;
      const wickTail = isBuy ? entry - rawRisk * 0.84 : entry + rawRisk * 0.84;
      bars.push({
        time,
        open,
        high: isBuy ? entry + rawRisk * 0.12 : Math.max(open, wickTail),
        low: isBuy ? Math.min(open, wickTail) : entry - rawRisk * 0.12,
        close,
      });
    }
  }
  return bars;
}

export function buildSignalRationale(signal, { htfTf = 'H1', htfCandles = [], levels = null, usingFallback = false } = {}) {
  const sig = signal || {};
  const isBuy = sig.direction !== 'Sell';
  const asset = sig.asset || 'US100';
  const entryTf = String(sig.timeframe || 'M4').toUpperCase();
  const resolvedHtf = String(htfTf || resolveHigherTimeframe(entryTf)).toUpperCase();
  const confluences = Array.isArray(sig.confluences) ? sig.confluences.filter(Boolean) : [];
  const warnings = Array.isArray(sig.warnings) ? sig.warnings.filter(Boolean) : [];
  const isBlocked = sig.grade === 'BLOCKED' || warnings.length > 0;

  const entryStr = fmtPrice(sig.entryPrice);
  const slStr = fmtPrice(sig.slPrice);
  const tightSlStr = Number.isFinite(Number(sig.tightSlPrice)) ? fmtPrice(sig.tightSlPrice) : null;
  const tp15Str = Number.isFinite(Number(sig.tp15R)) ? fmtPrice(sig.tp15R) : null;
  const tp2Str = fmtPrice(sig.tp2R);
  const slPts = Number.isFinite(Number(sig.slPoints)) ? `${sig.slPoints} pts` : 'theo đáy/đỉnh quét';

  // 1) Higher-TF context & liquidity sweep reason
  const htfParts = [];
  if (confluences.some((c) => /Keylevel Phiên|H1/i.test(c))) {
    htfParts.push(
      `Giá quét thanh khoản Keylevel ${resolvedHtf}/Phiên (${sig.sessionLabel || 'CRT/CR'}) rồi rút chân đảo chiều ${isBuy ? 'lên' : 'xuống'}`
    );
  } else if (confluences.some((c) => /Opening Price 7H|7H OP/i.test(c))) {
    htfParts.push(
      `Giá ${isBuy ? 'nhúng râu quét dưới' : 'chọc râu quét trên'} mốc Opening Price 7H rồi đóng nến quay lại theo cấu trúc ${resolvedHtf}`
    );
  } else if (confluences.some((c) => /Cục Bộ/i.test(c))) {
    htfParts.push(
      `Giá tạo cụm quét ${isBuy ? 'đáy cục bộ (SSL)' : 'đỉnh cục bộ (BSL)'} trong bối cảnh cấu trúc ${resolvedHtf}`
    );
  } else if (confluences.some((c) => /iFVG/i.test(c))) {
    htfParts.push(
      `Xu hướng ${resolvedHtf} hình thành điểm đảo chiều/tiếp diễn ${isBuy ? 'Tăng' : 'Giảm'} (iFVG + CSD) trong ${sig.sessionLabel || 'phiên giao dịch'}`
    );
  } else {
    htfParts.push(`Bối cảnh ${resolvedHtf} ưu tiên tìm nhịp ${isBuy ? 'mua lên (Bullish)' : 'bán xuống (Bearish)'} tại ${sig.sessionLabel || 'phiên giao dịch'}`);
  }

  const extraLevelNotes = [];
  if (levels?.op7h?.price && !confluences.some((c) => /7H OP|Opening Price/i.test(c))) {
    extraLevelNotes.push(`OP 7H ${fmtPrice(levels.op7h.price)}`);
  }
  if (levels?.activeCr?.high && levels?.activeCr?.low) {
    extraLevelNotes.push(`CR ${fmtPrice(levels.activeCr.low)}–${fmtPrice(levels.activeCr.high)}`);
  } else if (Array.isArray(htfCandles) && htfCandles.length >= 2) {
    const prevHtf = htfCandles[htfCandles.length - 2];
    extraLevelNotes.push(`${resolvedHtf} trước ${fmtPrice(prevHtf.low)}–${fmtPrice(prevHtf.high)}`);
  }
  if (extraLevelNotes.length > 0) {
    htfParts.push(extraLevelNotes.slice(0, 2).join(' · '));
  }

  // 2) Entry-TF trigger & ICT confluences
  const headerUnixSec = Number.isFinite(Number(sig.time)) ? Number(sig.time) : Math.floor(Date.now() / 1000);
  const dtVn = fmtDateTimeVn(headerUnixSec);
  const triggerParts = [`Đóng nến ${entryTf} lúc ${dtVn} VN xác nhận mẫu hình ${sig.pattern || sig.model || 'ICT Setup'}`];
  if (sig.killzoneLabel) {
    triggerParts.push(`Killzone: ${sig.killzoneLabel}`);
  }
  const secondaryConf = confluences.filter((c) => !c.includes(sig.pattern || '___') && c !== sig.killzoneLabel);
  if (secondaryConf.length > 0) {
    triggerParts.push(`Hợp lưu: ${secondaryConf.join(', ')}`);
  } else if (sig.smtState === 'bullish' || sig.smtState === 'bearish') {
    triggerParts.push(`Có SMT ${sig.smtState === 'bullish' ? 'Tăng' : 'Giảm'} (US100/SP500)`);
  } else {
    triggerParts.push(`Thuộc mô hình ${sig.model || 'CR / Magic Model'}`);
  }

  // 3) Execution & R:R Plan
  const dirLabel = isBuy ? 'MUA (BUY)' : 'BÁN (SELL)';
  const assetDisplay = formatAssetDisplayName(asset);
  const planParts = [`Vào ${dirLabel} ${assetDisplay} tại ${entryStr}`, `SL ${slStr} (${slPts} · chuẩn ATR)`];
  if (tightSlStr && tightSlStr !== slStr) {
    planParts.push(`Bóp SL ${tightSlStr}`);
  }
  planParts.push(`TP 1.5R ${tp15Str || '--'} / TP 2.0R ${tp2Str}`);

  // 4) Discipline / Filter check
  const scorePart = sig.qualityScore != null ? ` · ${Math.round(sig.qualityScore)}/100đ` : '';
  const probPart = sig.probabilityLabel ? ` (${sig.probabilityLabel})` : '';
  const guardTag = isBlocked ? 'CẢNH BÁO' : 'XÁC NHẬN';
  const guardText = isBlocked
    ? `BỘ LỌC CHẶN TỰ ĐỘNG: ${warnings.join(' · ')} (chỉ quan sát, không vào lệnh mù quáng)`
    : `Hạng ${sig.grade || 'A'}${scorePart}${probPart} · An toàn bộ lọc 20:30, lực nến Fibo 0.25 & chuỗi FVG${usingFallback ? ' (Biểu đồ test)' : ''}`;

  return [
    {
      tag: `TF LỚN (${resolvedHtf})`,
      tagBg: '#eff6ff',
      tagFg: '#1d4ed8',
      tagBorder: '#bfdbfe',
      text: clampText(htfParts.join(' · '), 156),
      isWarn: false,
    },
    {
      tag: `TF ENTRY (${entryTf})`,
      tagBg: isBuy ? '#ecfdf5' : '#fff1f2',
      tagFg: isBuy ? '#047857' : '#be123c',
      tagBorder: isBuy ? '#a7f3d0' : '#fecdd3',
      text: clampText(triggerParts.join(' · '), 156),
      isWarn: false,
    },
    {
      tag: 'KẾ HOẠCH R:R',
      tagBg: '#fffbeb',
      tagFg: '#b45309',
      tagBorder: '#fde68a',
      text: clampText(planParts.join(' · '), 156),
      isWarn: false,
    },
    {
      tag: guardTag,
      tagBg: isBlocked ? '#fff1f2' : '#f1f5f9',
      tagFg: isBlocked ? '#be123c' : '#334155',
      tagBorder: isBlocked ? '#fecdd3' : '#cbd5e1',
      text: clampText(guardText, 156),
      isWarn: isBlocked,
    },
  ];
}

function resolveVerticalCollisions(items, minGap, minY, maxY) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const sorted = items
    .map((item) => ({ ...item, y: Math.max(minY, Math.min(maxY, item.rawY)) }))
    .sort((a, b) => a.rawY - b.rawY);

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].y < sorted[i - 1].y + minGap) {
      sorted[i].y = sorted[i - 1].y + minGap;
    }
  }
  const lastIdx = sorted.length - 1;
  if (sorted[lastIdx].y > maxY) {
    sorted[lastIdx].y = maxY;
  }
  for (let i = lastIdx - 1; i >= 0; i--) {
    if (sorted[i].y > sorted[i + 1].y - minGap) {
      sorted[i].y = sorted[i + 1].y - minGap;
    }
  }
  if (sorted[0].y < minY) {
    sorted[0].y = minY;
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].y < sorted[i - 1].y + minGap) {
        sorted[i].y = Math.min(maxY, sorted[i - 1].y + minGap);
      }
    }
  }
  return sorted;
}

function buildFontFaceCss(fontsDir) {
  if (!fontsDir) return '';
  const specs = [
    { family: 'Inter', weight: '400 700', file: 'inter-vietnamese-5.woff2' },
    { family: 'Inter', weight: '400 700', file: 'inter-latin-7.woff2' },
    { family: 'JetBrains Mono', weight: '400 600', file: 'jetbrains-mono-vietnamese-11.woff2' },
    { family: 'JetBrains Mono', weight: '400 600', file: 'jetbrains-mono-latin-13.woff2' },
  ];
  const rules = [];
  for (const s of specs) {
    const full = path.join(fontsDir, s.file);
    try {
      if (fs.existsSync(full)) {
        rules.push(
          `@font-face{font-family:'${s.family}';font-style:normal;font-weight:${s.weight};src:url('${pathToFileURL(full).href}') format('woff2');}`
        );
      }
    } catch {
      // fallback to system fonts
    }
  }
  return rules.join('\n');
}

function selectWindowCandles(validCandles, sigTime, maxBars, futureExtra = 0) {
  let anchorIdx = Number.isFinite(sigTime) ? validCandles.findIndex((c) => c.time === sigTime) : -1;
  if (anchorIdx < 0 && Number.isFinite(sigTime)) {
    for (let i = validCandles.length - 1; i >= 0; i--) {
      if (validCandles[i].time <= sigTime) {
        anchorIdx = i;
        break;
      }
    }
  }
  if (anchorIdx < 0) anchorIdx = validCandles.length - 1;
  const endIdx = Math.min(validCandles.length, anchorIdx + 1 + futureExtra);
  const startIdx = Math.max(0, endIdx - maxBars);
  return {
    visible: validCandles.slice(startIdx, endIdx),
    anchorLocalIdx: Math.max(0, anchorIdx - startIdx),
  };
}

function renderHigherTfPanel({
  htfTf,
  htfCandles,
  htfFvgs,
  levels,
  entryPrice,
  slPrice,
  sigTime,
  entryTf,
  isBuy,
  usingFallback,
}) {
  const panelLeft = 24;
  const panelWidth = 528;
  const headerY = 94;
  const plotLeft = 24;
  const plotRight = 468;
  const plotTop = 122;
  const plotBottom = 514;
  const plotWidth = plotRight - plotLeft;
  const plotHeight = plotBottom - plotTop;

  const win = selectWindowCandles(htfCandles, sigTime, 24, 0);
  const visible = win.visible;
  const anchorIdx = win.anchorLocalIdx;
  const anchorBar = visible[anchorIdx] || visible[visible.length - 1];

  const pricePool = [entryPrice];
  if (Number.isFinite(slPrice)) pricePool.push(slPrice);
  for (const c of visible) {
    pricePool.push(c.high, c.low);
  }
  const candleMin = Math.min(...pricePool);
  const candleMax = Math.max(...pricePool);
  const baseSpan = Math.max(candleMax - candleMin, Math.abs(entryPrice) * 0.0015 || 1);

  const rawCandidates = [
    levels?.activeCr?.high ? { label: 'CR High', price: Number(levels.activeCr.high), color: '#475569' } : null,
    levels?.activeCr?.low ? { label: 'CR Low', price: Number(levels.activeCr.low), color: '#475569' } : null,
    levels?.op7h?.price ? { label: 'OP 7H', price: Number(levels.op7h.price), color: '#7c3aed' } : null,
    levels?.prev7hHigh ? { label: 'Prev 7H H', price: Number(levels.prev7hHigh), color: '#9333ea' } : null,
    levels?.prev7hLow ? { label: 'Prev 7H L', price: Number(levels.prev7hLow), color: '#9333ea' } : null,
    levels?.asiaRange?.high ? { label: 'Asia H', price: Number(levels.asiaRange.high), color: '#0284c7' } : null,
    levels?.asiaRange?.low ? { label: 'Asia L', price: Number(levels.asiaRange.low), color: '#0284c7' } : null,
    levels?.londonRange?.high ? { label: 'LDN H', price: Number(levels.londonRange.high), color: '#0d9488' } : null,
    levels?.londonRange?.low ? { label: 'LDN L', price: Number(levels.londonRange.low), color: '#0d9488' } : null,
  ].filter(
    (lv) =>
      lv &&
      Number.isFinite(lv.price) &&
      lv.price >= candleMin - baseSpan * 0.15 &&
      lv.price <= candleMax + baseSpan * 0.15
  );

  // Deduplicate nearby keylevels (max 5)
  const selectedLevels = [];
  for (const lv of rawCandidates) {
    if (selectedLevels.some((existing) => Math.abs(existing.price - lv.price) < baseSpan * 0.04)) {
      continue;
    }
    selectedLevels.push(lv);
    if (selectedLevels.length >= 5) break;
  }

  for (const lv of selectedLevels) {
    pricePool.push(lv.price);
  }
  const rawMin = Math.min(...pricePool);
  const rawMax = Math.max(...pricePool);
  const rawSpan = Math.max(rawMax - rawMin, Math.abs(entryPrice) * 0.0012 || 1);
  const yMin = rawMin - rawSpan * 0.12;
  const yMax = rawMax + rawSpan * 0.12;
  const yForPrice = (p) => plotTop + ((yMax - p) / (yMax - yMin)) * plotHeight;

  const totalSlots = visible.length + 2;
  const slotW = plotWidth / totalSlots;
  const xForIdx = (idx) => plotLeft + (idx + 0.5) * slotW;
  const candleBodyW = Math.max(5, Math.min(18, Math.floor(slotW * 0.62)));

  const anchorX = xForIdx(anchorIdx);
  const yEntry = yForPrice(entryPrice);
  const clampedYEntry = Math.max(plotTop + 10, Math.min(plotBottom - 10, yEntry));

  const svgs = [];
  // Sub-header bar
  svgs.push(
    `<rect x="${panelLeft}" y="${headerY}" width="${panelWidth}" height="24" rx="4" fill="#f1f5f9" stroke="#e2e8f0" stroke-width="1"/>`,
    `<text x="${panelLeft + 10}" y="${headerY + 16}" font-family="Inter, Segoe UI, sans-serif" font-size="11" font-weight="700" fill="#1e293b">TF LỚN (${escapeHtml(htfTf)}) · BỐI CẢNH &amp; KEYLEVEL</text>`,
    `<text x="${panelLeft + panelWidth - 10}" y="${headerY + 15.5}" text-anchor="end" font-family="JetBrains Mono, Consolas, monospace" font-size="10" fill="#64748b">${visible.length} nến${usingFallback ? ' (Demo)' : ''}</text>`,
    `<rect x="${plotLeft}" y="${plotTop}" width="${plotWidth}" height="${plotHeight}" rx="6" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>`
  );

  // Horizontal gridlines & axis labels (skip grid label near Entry blue pill)
  for (let g = 0; g <= 4; g++) {
    const gy = plotTop + (plotHeight * g) / 4;
    const gp = yMax - ((yMax - yMin) * g) / 4;
    svgs.push(
      `<line x1="${plotLeft}" y1="${gy.toFixed(1)}" x2="${plotRight}" y2="${gy.toFixed(1)}" stroke="#f1f5f9" stroke-width="1"/>`
    );
    if (Math.abs(gy - clampedYEntry) >= 22) {
      svgs.push(
        `<text x="${plotRight + 6}" y="${(gy + 3.5).toFixed(1)}" font-family="JetBrains Mono, Consolas, monospace" font-size="9.5" fill="#94a3b8">${escapeHtml(fmtPrice(gp))}</text>`
      );
    }
  }

  // Vertical time ticks (left panel)
  const step = Math.max(4, Math.ceil(visible.length / 4));
  const ticks = [];
  for (let i = 0; i < visible.length; i += step) {
    const tx = xForIdx(i);
    if (Math.abs(tx - anchorX) < 42) continue;
    svgs.push(
      `<line x1="${tx.toFixed(1)}" y1="${plotTop}" x2="${tx.toFixed(1)}" y2="${plotBottom}" stroke="#f8fafc" stroke-width="1"/>`
    );
    ticks.push(
      `<text x="${tx.toFixed(1)}" y="${plotBottom + 16}" text-anchor="middle" font-family="JetBrains Mono, Consolas, monospace" font-size="10" fill="#64748b">${escapeHtml(fmtAxisTimeVn(visible[i].time))}</text>`
    );
  }
  ticks.push(
    `<text x="${anchorX.toFixed(1)}" y="${plotBottom + 16}" text-anchor="middle" font-family="JetBrains Mono, Consolas, monospace" font-size="10" font-weight="600" fill="#2563eb">${escapeHtml(fmtAxisTimeVn(anchorBar.time))}</text>`
  );

  // HTF FVGs
  const firstTime = visible[0].time;
  const lastTime = visible[visible.length - 1].time;
  const visFvgs = (Array.isArray(htfFvgs) ? htfFvgs : [])
    .filter(
      (g) =>
        g &&
        !g.inverted &&
        Number.isFinite(g.top) &&
        Number.isFinite(g.bottom) &&
        Number(g.time) >= firstTime &&
        Number(g.time) <= lastTime
    )
    .slice(-4);
  for (const gap of visFvgs) {
    let idx = visible.findIndex((c) => c.time >= gap.time);
    if (idx < 0) idx = 0;
    const gx = xForIdx(idx) - candleBodyW / 2;
    const gw = Math.max(8, Math.min(plotRight - 4 - gx, slotW * 5));
    const yTop = Math.max(plotTop, Math.min(plotBottom, yForPrice(gap.top)));
    const yBot = Math.max(plotTop, Math.min(plotBottom, yForPrice(gap.bottom)));
    const gh = Math.max(2, yBot - yTop);
    const fill = gap.type === 'bull' ? 'rgba(16, 185, 129, 0.11)' : 'rgba(244, 63, 94, 0.11)';
    const stroke = gap.type === 'bull' ? 'rgba(5, 150, 105, 0.28)' : 'rgba(225, 29, 72, 0.28)';
    svgs.push(
      `<rect x="${gx.toFixed(1)}" y="${yTop.toFixed(1)}" width="${gw.toFixed(1)}" height="${gh.toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="0.8"/>`
    );
  }

  // Active HTF Candle highlight band + top label
  const bandX = anchorX - slotW * 0.48;
  const tagText = `Điểm vào ${entryTf}`;
  const tagW = tagText.length * 6.2 + 12;
  const tagCenterX = Math.max(plotLeft + tagW / 2 + 4, Math.min(plotRight - tagW / 2 - 4, anchorX));
  svgs.push(
    `<rect x="${bandX.toFixed(1)}" y="${plotTop}" width="${(slotW * 0.96).toFixed(1)}" height="${plotHeight}" fill="rgba(37, 99, 235, 0.08)" stroke="rgba(37, 99, 235, 0.30)" stroke-width="1" stroke-dasharray="3,3"/>`,
    `<rect x="${(tagCenterX - tagW / 2).toFixed(1)}" y="${plotTop + 6}" width="${tagW.toFixed(1)}" height="17" rx="4" fill="#eff6ff" stroke="#93c5fd" stroke-width="1"/>`,
    `<text x="${tagCenterX.toFixed(1)}" y="${plotTop + 17.5}" text-anchor="middle" font-family="Inter, Segoe UI, sans-serif" font-size="9.5" font-weight="700" fill="#1d4ed8">${escapeHtml(tagText)}</text>`
  );

  // Candlesticks
  for (let i = 0; i < visible.length; i++) {
    const c = visible[i];
    const cx = xForIdx(i);
    const bull = c.close >= c.open;
    const fill = bull ? '#10b981' : '#f43f5e';
    const stroke = bull ? '#047857' : '#be123c';
    const yH = yForPrice(c.high);
    const yL = yForPrice(c.low);
    const yO = yForPrice(c.open);
    const yC = yForPrice(c.close);
    svgs.push(
      `<line x1="${cx.toFixed(1)}" y1="${yH.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${yL.toFixed(1)}" stroke="${stroke}" stroke-width="1.35"/>`,
      `<rect x="${(cx - candleBodyW / 2).toFixed(1)}" y="${Math.min(yO, yC).toFixed(1)}" width="${candleBodyW}" height="${Math.max(1.8, Math.abs(yC - yO)).toFixed(1)}" rx="1" fill="${fill}" stroke="${stroke}" stroke-width="0.9"/>`
    );
  }

  // Collision-free HTF Keylevels
  const resolvedLvLabels = resolveVerticalCollisions(
    selectedLevels.map((lv) => ({ ...lv, rawY: yForPrice(lv.price) })),
    17,
    plotTop + 28,
    plotBottom - 10
  );
  for (const lv of resolvedLvLabels) {
    const rawLineY = Math.max(plotTop + 2, Math.min(plotBottom - 2, lv.rawY));
    const txt = `${lv.label} ${fmtPrice(lv.price)}`;
    const bgW = txt.length * 5.6 + 10;
    svgs.push(
      `<line x1="${plotLeft}" y1="${rawLineY.toFixed(1)}" x2="${plotRight}" y2="${rawLineY.toFixed(1)}" stroke="${lv.color}" stroke-width="1" stroke-dasharray="3,4" opacity="0.62"/>`,
      `<rect x="${plotLeft + 4}" y="${(lv.y - 7.5).toFixed(1)}" width="${bgW.toFixed(1)}" height="14" rx="3" fill="rgba(255,255,255,0.88)" stroke="${lv.color}" stroke-width="0.6" opacity="0.92"/>`,
      `<text x="${plotLeft + 8}" y="${(lv.y + 2.5).toFixed(1)}" font-family="Inter, Segoe UI, sans-serif" font-size="9" font-weight="700" fill="${lv.color}">${escapeHtml(txt)}</text>`
    );
  }

  // Entry level line + right axis pill + dot on HTF candle
  svgs.push(
    `<line x1="${plotLeft}" y1="${clampedYEntry.toFixed(1)}" x2="${plotRight}" y2="${clampedYEntry.toFixed(1)}" stroke="#2563eb" stroke-width="1.5" stroke-dasharray="4,3"/>`,
    `<circle cx="${anchorX.toFixed(1)}" cy="${clampedYEntry.toFixed(1)}" r="4" fill="${isBuy ? '#059669' : '#e11d48'}" stroke="#ffffff" stroke-width="1.6"/>`,
    `<rect x="${plotRight + 5}" y="${(clampedYEntry - 9.5).toFixed(1)}" width="79" height="19" rx="4" fill="#2563eb"/>`,
    `<text x="${plotRight + 9.5}" y="${(clampedYEntry + 3.2).toFixed(1)}" font-family="JetBrains Mono, Consolas, monospace" font-size="9.5" font-weight="600" fill="#ffffff">${escapeHtml(fmtPrice(entryPrice))}</text>`
  );

  svgs.push(...ticks);
  return svgs.join('\n');
}

export function buildSignalChartHtml({
  signal,
  candles = [],
  fvgs = [],
  htfTf = null,
  htfCandles = [],
  htfFvgs = [],
  levels = null,
  isTest = false,
  fontsDir = null,
}) {
  const sig = signal || {};
  const asset = sig.asset || 'US100';
  const tf = String(sig.timeframe || 'M4').toUpperCase();
  const isBuy = sig.direction !== 'Sell';
  const isBlocked =
    sig.grade === 'BLOCKED' || (Array.isArray(sig.warnings) && sig.warnings.length > 0);
  const showTestBadge = Boolean(isTest || sig.isTest);
  const sigTime = Number(sig.time);

  // Entry TF candles
  const validEntry = sanitizeCandles(candles);
  const usingEntryFallback = validEntry.length < 6;
  let visibleCandles;
  let entryLocalIdx;
  if (usingEntryFallback) {
    visibleCandles = buildSyntheticFallbackCandles(sig, tf, 30);
    entryLocalIdx = visibleCandles.length - 1;
  } else {
    const win = selectWindowCandles(validEntry, sigTime, 34, 1);
    visibleCandles = win.visible;
    entryLocalIdx = win.anchorLocalIdx;
  }

  // Higher TF candles
  const validHtf = sanitizeCandles(htfCandles);
  const resolvedHtfTf = htfTf || resolveHigherTimeframe(tf, validHtf.length, validHtf.length);
  const usingHtfFallback = validHtf.length < 4;
  const effectiveHtfCandles = usingHtfFallback
    ? buildSyntheticFallbackCandles(sig, resolvedHtfTf, 18)
    : validHtf;

  const entryBar = visibleCandles[entryLocalIdx] || visibleCandles[visibleCandles.length - 1];
  const entryPrice = Number.isFinite(Number(sig.entryPrice)) ? Number(sig.entryPrice) : entryBar.close;
  const slPrice = Number.isFinite(Number(sig.slPrice))
    ? Number(sig.slPrice)
    : isBuy
      ? entryPrice - 15
      : entryPrice + 15;
  const tightSlPrice = Number.isFinite(Number(sig.tightSlPrice)) ? Number(sig.tightSlPrice) : null;
  const tp15R = Number.isFinite(Number(sig.tp15R)) ? Number(sig.tp15R) : null;
  const tp2R = Number.isFinite(Number(sig.tp2R))
    ? Number(sig.tp2R)
    : tp15R !== null
      ? tp15R
      : isBuy
        ? entryPrice + 30
        : entryPrice - 30;

  // Render Left Panel (TF Lớn)
  const htfPanelSvg = renderHigherTfPanel({
    htfTf: resolvedHtfTf,
    htfCandles: effectiveHtfCandles,
    htfFvgs,
    levels,
    entryPrice,
    slPrice,
    sigTime,
    entryTf: tf,
    isBuy,
    usingFallback: usingHtfFallback,
  });

  // Right Panel — TF Entry coordinates
  const entPanelLeft = 568;
  const entPanelWidth = 808;
  const plotLeft = 568;
  const plotRight = 1214;
  const plotTop = 122;
  const plotBottom = 514;
  const plotWidth = plotRight - plotLeft;
  const plotHeight = plotBottom - plotTop;

  const pricePool = [entryPrice, slPrice, tp2R];
  if (tightSlPrice !== null) pricePool.push(tightSlPrice);
  if (tp15R !== null) pricePool.push(tp15R);
  for (const c of visibleCandles) {
    pricePool.push(c.high, c.low);
  }

  const rawMin = Math.min(...pricePool);
  const rawMax = Math.max(...pricePool);
  const rawSpan = Math.max(rawMax - rawMin, Math.abs(entryPrice) * 0.0008 || 1);
  const yMin = rawMin - rawSpan * 0.14;
  const yMax = rawMax + rawSpan * 0.14;
  const yForPrice = (price) => plotTop + ((yMax - price) / (yMax - yMin)) * plotHeight;

  const totalSlots = visibleCandles.length + 10;
  const slotW = plotWidth / totalSlots;
  const xForIdx = (idx) => plotLeft + (idx + 0.5) * slotW;
  const candleBodyW = Math.max(4, Math.min(16, Math.floor(slotW * 0.62)));

  const entryX = xForIdx(entryLocalIdx);
  const zoneStartX = Math.round(entryX - candleBodyW * 0.35);
  const zoneEndX = plotRight - 2;

  const firstVisibleTime = visibleCandles[0].time;
  const lastVisibleTime = visibleCandles[visibleCandles.length - 1].time;

  // Gridlines & time ticks (Right Panel)
  const gridSvgs = [];
  const rightGridLabels = [];
  for (let g = 0; g <= 4; g++) {
    const gy = plotTop + (plotHeight * g) / 4;
    const gp = yMax - ((yMax - yMin) * g) / 4;
    gridSvgs.push(
      `<line x1="${plotLeft}" y1="${gy.toFixed(1)}" x2="${plotRight}" y2="${gy.toFixed(1)}" stroke="#f1f5f9" stroke-width="1"/>`
    );
    rightGridLabels.push({ gy, text: fmtPrice(gp) });
  }

  const timeTicks = [];
  const step = Math.max(4, Math.ceil(visibleCandles.length / 5));
  for (let i = 0; i < visibleCandles.length; i += step) {
    const tx = xForIdx(i);
    if (Math.abs(tx - entryX) < 38) continue;
    gridSvgs.push(
      `<line x1="${tx.toFixed(1)}" y1="${plotTop}" x2="${tx.toFixed(1)}" y2="${plotBottom}" stroke="#f8fafc" stroke-width="1"/>`
    );
    timeTicks.push(
      `<text x="${tx.toFixed(1)}" y="${plotBottom + 16}" text-anchor="middle" font-family="JetBrains Mono, Consolas, monospace" font-size="10" fill="#64748b">${escapeHtml(fmtAxisTimeVn(visibleCandles[i].time))}</text>`
    );
  }
  timeTicks.push(
    `<text x="${entryX.toFixed(1)}" y="${plotBottom + 16}" text-anchor="middle" font-family="JetBrains Mono, Consolas, monospace" font-size="10" font-weight="600" fill="#2563eb">${escapeHtml(fmtAxisTimeVn(entryBar.time))}</text>`
  );

  // Entry FVG zones
  const fvgSvgs = [];
  if (Array.isArray(fvgs)) {
    const visibleFvgs = fvgs
      .filter(
        (gap) =>
          gap &&
          !gap.inverted &&
          Number.isFinite(gap.top) &&
          Number.isFinite(gap.bottom) &&
          Number(gap.time) >= firstVisibleTime &&
          Number(gap.time) <= lastVisibleTime
      )
      .slice(-6);

    for (const gap of visibleFvgs) {
      let gapIdx = visibleCandles.findIndex((c) => c.time >= gap.time);
      if (gapIdx < 0) gapIdx = 0;
      const gx = xForIdx(gapIdx) - candleBodyW / 2;
      const gw = gx < zoneStartX ? Math.max(6, zoneStartX - gx) : 6;
      const yTop = Math.max(plotTop, Math.min(plotBottom, yForPrice(gap.top)));
      const yBot = Math.max(plotTop, Math.min(plotBottom, yForPrice(gap.bottom)));
      const gh = Math.max(2, yBot - yTop);
      const fill = gap.type === 'bull' ? 'rgba(16, 185, 129, 0.09)' : 'rgba(244, 63, 94, 0.09)';
      const stroke = gap.type === 'bull' ? 'rgba(5, 150, 105, 0.25)' : 'rgba(225, 29, 72, 0.25)';
      fvgSvgs.push(
        `<rect x="${gx.toFixed(1)}" y="${yTop.toFixed(1)}" width="${gw.toFixed(1)}" height="${gh.toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="0.8"/>`
      );
    }
  }

  // Entry-panel session keylevels strictly inside raw range
  const levelSvgs = [];
  const candidateLevels = [
    levels?.activeCr?.high ? { label: 'CR High', price: Number(levels.activeCr.high), color: '#475569' } : null,
    levels?.activeCr?.low ? { label: 'CR Low', price: Number(levels.activeCr.low), color: '#475569' } : null,
    levels?.op7h?.price ? { label: 'OP 7H', price: Number(levels.op7h.price), color: '#7c3aed' } : null,
  ].filter((lv) => lv && Number.isFinite(lv.price) && lv.price >= rawMin && lv.price <= rawMax);

  for (const lv of candidateLevels) {
    const ly = yForPrice(lv.price);
    const txt = `${lv.label} ${fmtPrice(lv.price)}`;
    const pillW = txt.length * 5.7 + 10;
    levelSvgs.push(
      `<line x1="${plotLeft}" y1="${ly.toFixed(1)}" x2="${zoneStartX}" y2="${ly.toFixed(1)}" stroke="${lv.color}" stroke-width="1" stroke-dasharray="2,4" opacity="0.58"/>`,
      `<rect x="${plotLeft + 5}" y="${(ly - 13).toFixed(1)}" width="${pillW.toFixed(1)}" height="14" rx="3" fill="rgba(255,255,255,0.88)" stroke="${lv.color}" stroke-width="0.6" opacity="0.92"/>`,
      `<text x="${plotLeft + 9}" y="${(ly - 3).toFixed(1)}" font-family="Inter, Segoe UI, sans-serif" font-size="9" font-weight="700" fill="${lv.color}">${escapeHtml(txt)}</text>`
    );
  }

  // Candlesticks (Right Panel)
  const candleSvgs = [];
  for (let i = 0; i < visibleCandles.length; i++) {
    const c = visibleCandles[i];
    const cx = xForIdx(i);
    const bull = c.close >= c.open;
    const fill = bull ? '#10b981' : '#f43f5e';
    const stroke = bull ? '#047857' : '#be123c';
    const yHigh = yForPrice(c.high);
    const yLow = yForPrice(c.low);
    const yOpen = yForPrice(c.open);
    const yClose = yForPrice(c.close);
    const bodyTop = Math.min(yOpen, yClose);
    const bodyH = Math.max(1.8, Math.abs(yClose - yOpen));

    candleSvgs.push(
      `<line x1="${cx.toFixed(1)}" y1="${yHigh.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${yLow.toFixed(1)}" stroke="${stroke}" stroke-width="1.35"/>`,
      `<rect x="${(cx - candleBodyW / 2).toFixed(1)}" y="${bodyTop.toFixed(1)}" width="${candleBodyW}" height="${bodyH.toFixed(1)}" rx="1" fill="${fill}" stroke="${stroke}" stroke-width="0.9"/>`
    );
  }

  // Risk / Reward Position Box & Lines
  const yEntry = yForPrice(entryPrice);
  const ySl = yForPrice(slPrice);
  const yTightSl = tightSlPrice !== null ? yForPrice(tightSlPrice) : null;
  const yTp15 = tp15R !== null ? yForPrice(tp15R) : null;
  const yTp2 = yForPrice(tp2R);

  const rewardTop = Math.min(yEntry, yTp2);
  const rewardH = Math.max(2, Math.abs(yTp2 - yEntry));
  const riskTop = Math.min(yEntry, ySl);
  const riskH = Math.max(2, Math.abs(ySl - yEntry));

  const boxW = Math.max(40, zoneEndX - zoneStartX);
  const zoneSvgs = [
    `<rect x="${zoneStartX}" y="${rewardTop.toFixed(1)}" width="${boxW}" height="${rewardH.toFixed(1)}" fill="rgba(16, 185, 129, 0.14)" stroke="rgba(5, 150, 105, 0.25)" stroke-width="1"/>`,
    `<rect x="${zoneStartX}" y="${riskTop.toFixed(1)}" width="${boxW}" height="${riskH.toFixed(1)}" fill="rgba(225, 29, 72, 0.13)" stroke="rgba(225, 29, 72, 0.25)" stroke-width="1"/>`,
    `<line x1="${plotLeft}" y1="${yEntry.toFixed(1)}" x2="${zoneStartX}" y2="${yEntry.toFixed(1)}" stroke="#2563eb" stroke-width="1" stroke-dasharray="4,4" opacity="0.45"/>`,
    `<line x1="${zoneStartX}" y1="${yEntry.toFixed(1)}" x2="${plotRight}" y2="${yEntry.toFixed(1)}" stroke="#2563eb" stroke-width="2.2"/>`,
    `<line x1="${zoneStartX}" y1="${yTp2.toFixed(1)}" x2="${plotRight}" y2="${yTp2.toFixed(1)}" stroke="#047857" stroke-width="1.8"/>`,
    `<line x1="${zoneStartX}" y1="${ySl.toFixed(1)}" x2="${plotRight}" y2="${ySl.toFixed(1)}" stroke="#e11d48" stroke-width="1.8"/>`,
  ];

  if (yTp15 !== null) {
    zoneSvgs.push(
      `<line x1="${zoneStartX}" y1="${yTp15.toFixed(1)}" x2="${plotRight}" y2="${yTp15.toFixed(1)}" stroke="#059669" stroke-width="1.6" stroke-dasharray="5,4"/>`
    );
  }
  const hasDistinctTightSl =
    yTightSl !== null && tightSlPrice !== null && Math.abs(tightSlPrice - slPrice) > 1e-6;
  if (hasDistinctTightSl) {
    zoneSvgs.push(
      `<line x1="${zoneStartX}" y1="${yTightSl.toFixed(1)}" x2="${plotRight}" y2="${yTightSl.toFixed(1)}" stroke="#d97706" stroke-width="1.5" stroke-dasharray="4,3"/>`
    );
  }

  // Right-axis collision-free price pills + inline R:R tags
  const levelItems = [
    {
      key: 'tp2',
      shortLabel: 'TP 2.0R',
      pillText: `TP2 ${fmtPrice(tp2R)}`,
      rawY: yTp2,
      bg: '#047857',
      fg: '#ffffff',
      tagBg: '#ecfdf5',
      tagFg: '#065f46',
      tagBorder: '#a7f3d0',
    },
    ...(yTp15 !== null
      ? [
          {
            key: 'tp15',
            shortLabel: 'TP 1.5R',
            pillText: `TP1 ${fmtPrice(tp15R)}`,
            rawY: yTp15,
            bg: '#059669',
            fg: '#ffffff',
            tagBg: '#ecfdf5',
            tagFg: '#047857',
            tagBorder: '#a7f3d0',
          },
        ]
      : []),
    {
      key: 'entry',
      shortLabel: 'ENTRY',
      pillText: `ENT ${fmtPrice(entryPrice)}`,
      rawY: yEntry,
      bg: '#2563eb',
      fg: '#ffffff',
      tagBg: '#eff6ff',
      tagFg: '#1d4ed8',
      tagBorder: '#bfdbfe',
    },
    ...(hasDistinctTightSl
      ? [
          {
            key: 'tightSl',
            shortLabel: 'BÓP SL',
            pillText: `BSL ${fmtPrice(tightSlPrice)}`,
            rawY: yTightSl,
            bg: '#d97706',
            fg: '#ffffff',
            tagBg: '#fffbeb',
            tagFg: '#b45309',
            tagBorder: '#fde68a',
          },
        ]
      : []),
    {
      key: 'sl',
      shortLabel: 'SL',
      pillText: `SL ${fmtPrice(slPrice)}`,
      rawY: ySl,
      bg: '#e11d48',
      fg: '#ffffff',
      tagBg: '#fff1f2',
      tagFg: '#be123c',
      tagBorder: '#fecdd3',
    },
  ];

  const resolvedPills = resolveVerticalCollisions(levelItems, 22, plotTop + 12, plotBottom - 12);
  const resolvedTags = resolveVerticalCollisions(levelItems, 18, plotTop + 11, plotBottom - 11);

  const labelSvgs = [];
  for (const gl of rightGridLabels) {
    if (!resolvedPills.some((p) => Math.abs(gl.gy - p.y) < 17)) {
      labelSvgs.push(
        `<text x="${plotRight + 8}" y="${(gl.gy + 3.5).toFixed(1)}" font-family="JetBrains Mono, Consolas, monospace" font-size="10" fill="#94a3b8">${escapeHtml(gl.text)}</text>`
      );
    }
  }
  for (const p of resolvedPills) {
    const pillX = plotRight + 8;
    const pillY = p.y - 10;
    labelSvgs.push(
      `<path d="M ${plotRight} ${p.rawY.toFixed(1)} L ${(plotRight + 4).toFixed(1)} ${p.rawY.toFixed(1)} L ${pillX} ${p.y.toFixed(1)}" fill="none" stroke="${p.bg}" stroke-width="1.2" opacity="0.8"/>`,
      `<rect x="${pillX}" y="${pillY.toFixed(1)}" width="152" height="20" rx="4" fill="${p.bg}"/>`,
      `<text x="${pillX + 8}" y="${(p.y + 3.5).toFixed(1)}" font-family="JetBrains Mono, Consolas, monospace" font-size="11" font-weight="600" fill="${p.fg}">${escapeHtml(p.pillText)}</text>`
    );
  }

  const inlineTagX = Math.min(zoneEndX - 72, Math.round(zoneStartX + Math.max(36, boxW * 0.25)));
  for (const t of resolvedTags) {
    const tagW = t.shortLabel.length * 6.8 + 14;
    labelSvgs.push(
      `<rect x="${inlineTagX}" y="${(t.y - 8.5).toFixed(1)}" width="${tagW.toFixed(1)}" height="17" rx="4" fill="${t.tagBg}" stroke="${t.tagBorder}" stroke-width="1"/>`,
      `<text x="${inlineTagX + 7}" y="${(t.y + 3.2).toFixed(1)}" font-family="Inter, Segoe UI, sans-serif" font-size="10" font-weight="700" fill="${t.tagFg}">${escapeHtml(t.shortLabel)}</text>`
    );
  }

  // Entry Candle Highlight & Marker Arrow
  const bandX = entryX - slotW * 0.48;
  const markerYBase = isBuy
    ? Math.min(plotBottom - 24, yForPrice(entryBar.low) + 18)
    : Math.max(plotTop + 24, yForPrice(entryBar.high) - 18);
  const arrowPath = isBuy
    ? `M ${entryX.toFixed(1)} ${(markerYBase - 9).toFixed(1)} L ${(entryX - 7).toFixed(1)} ${(markerYBase + 3).toFixed(1)} L ${(entryX + 7).toFixed(1)} ${(markerYBase + 3).toFixed(1)} Z`
    : `M ${entryX.toFixed(1)} ${(markerYBase + 9).toFixed(1)} L ${(entryX - 7).toFixed(1)} ${(markerYBase - 3).toFixed(1)} L ${(entryX + 7).toFixed(1)} ${(markerYBase - 3).toFixed(1)} Z`;
  const arrowColor = isBuy ? '#059669' : '#e11d48';
  const markerTextY = isBuy ? markerYBase + 16 : markerYBase - 9;

  const entryMarkerSvg = `
    <rect x="${bandX.toFixed(1)}" y="${plotTop}" width="${(slotW * 0.96).toFixed(1)}" height="${plotHeight}" fill="rgba(37, 99, 235, 0.07)" stroke="rgba(37, 99, 235, 0.28)" stroke-width="1" stroke-dasharray="3,3"/>
    <circle cx="${entryX.toFixed(1)}" cy="${yEntry.toFixed(1)}" r="4.5" fill="#2563eb" stroke="#ffffff" stroke-width="2"/>
    <path d="${arrowPath}" fill="${arrowColor}"/>
    <text x="${entryX.toFixed(1)}" y="${markerTextY.toFixed(1)}" text-anchor="middle" font-family="Inter, Segoe UI, sans-serif" font-size="10" font-weight="700" fill="${arrowColor}">${isBuy ? 'VÀO BUY' : 'VÀO SELL'}</text>
  `;

  // 5 KPI Boxes (y: 550..612)
  const slPtsText = Number.isFinite(Number(sig.slPoints)) ? `-${sig.slPoints} pts` : 'Stop Loss';
  const kpis = [
    {
      label: 'ENTRY',
      val: fmtPrice(entryPrice),
      sub: `${asset} · ${resolvedHtfTf} → ${tf}`,
      border: '#bfdbfe',
      bg: '#eff6ff',
      titleColor: '#1d4ed8',
      valColor: '#1e3a8a',
    },
    {
      label: 'STOP LOSS (SL)',
      val: fmtPrice(slPrice),
      sub: slPtsText,
      border: '#fecdd3',
      bg: '#fff1f2',
      titleColor: '#be123c',
      valColor: '#9f1239',
    },
    {
      label: 'BÓP SL (XÁC NHẬN)',
      val: tightSlPrice !== null ? fmtPrice(tightSlPrice) : '--',
      sub: 'Giảm nửa rủi ro',
      border: '#fde68a',
      bg: '#fffbeb',
      titleColor: '#b45309',
      valColor: '#92400e',
    },
    {
      label: 'TP 1.5R',
      val: tp15R !== null ? fmtPrice(tp15R) : '--',
      sub: 'Chốt 50% / BE',
      border: '#a7f3d0',
      bg: '#ecfdf5',
      titleColor: '#047857',
      valColor: '#065f46',
    },
    {
      label: 'TP 2.0R',
      val: fmtPrice(tp2R),
      sub: 'Mục tiêu chính',
      border: '#6ee7b7',
      bg: '#ecfdf5',
      titleColor: '#065f46',
      valColor: '#064e3b',
    },
  ];

  const kpiSvg = kpis
    .map((k, idx) => {
      const boxWidth = 261;
      const gap = 11.75;
      const x = 24 + idx * (boxWidth + gap);
      const y = 550;
      return `
        <rect x="${x.toFixed(1)}" y="${y}" width="${boxWidth}" height="62" rx="8" fill="${k.bg}" stroke="${k.border}" stroke-width="1.2"/>
        <text x="${(x + 12).toFixed(1)}" y="${y + 18}" font-family="Inter, Segoe UI, sans-serif" font-size="10" font-weight="700" letter-spacing="0.04em" fill="${k.titleColor}">${escapeHtml(k.label)}</text>
        <text x="${(x + 12).toFixed(1)}" y="${y + 39}" font-family="JetBrains Mono, Consolas, monospace" font-size="16" font-weight="700" fill="${k.valColor}">${escapeHtml(k.val)}</text>
        <text x="${(x + 12).toFixed(1)}" y="${y + 54}" font-family="Inter, Segoe UI, sans-serif" font-size="10" fill="#475569">${escapeHtml(k.sub)}</text>
      `;
    })
    .join('\n');

  // Bottom Entry Rationale Box (y: 624..796)
  const rationaleRows = buildSignalRationale(sig, {
    htfTf: resolvedHtfTf,
    htfCandles: effectiveHtfCandles,
    levels,
    usingFallback: usingEntryFallback || usingHtfFallback,
  });
  const rationaleAccent = isBlocked ? '#d97706' : isBuy ? '#059669' : '#e11d48';
  const targetRr = Number(sig.defaultRr) === 2 ? '2.0' : '1.5';
  const rationaleRowsSvg = rationaleRows
    .map((row, idx) => {
      const rowY = 681 + idx * 30;
      return `
        <rect x="42" y="${rowY - 13.5}" width="128" height="20" rx="4" fill="${row.tagBg}" stroke="${row.tagBorder}" stroke-width="1"/>
        <text x="106" y="${rowY}" text-anchor="middle" font-family="Inter, Segoe UI, sans-serif" font-size="10" font-weight="700" fill="${row.tagFg}">${escapeHtml(row.tag)}</text>
        <text x="182" y="${rowY}" font-family="Inter, Segoe UI, sans-serif" font-size="11" font-weight="${row.isWarn ? '700' : '500'}" fill="${row.isWarn ? '#be123c' : '#1e293b'}">${escapeHtml(row.text)}</text>
      `;
    })
    .join('\n');

  const assetDisplay = formatAssetDisplayName(asset);
  const isAPlus = !isBlocked && String(sig.grade || '').toUpperCase() === 'A+';
  const scoreSuffix = sig.qualityScore != null ? ` · ${Math.round(sig.qualityScore)}/100` : '';
  const gradeText = isBlocked
    ? 'BỊ LỌC'
    : `${isAPlus ? '⭐ ' : ''}Hạng ${sig.grade || 'A'}${scoreSuffix}`;
  const gradeBg = isBlocked ? '#fffbeb' : isAPlus ? '#ecfdf5' : '#eff6ff';
  const gradeBorder = isBlocked ? '#fde68a' : isAPlus ? '#6ee7b7' : '#bfdbfe';
  const gradeFg = isBlocked ? '#b45309' : isAPlus ? '#047857' : '#1d4ed8';

  const titleText = `${assetDisplay} · ${resolvedHtfTf} → ${tf}`;
  const titleEstW = Math.max(190, Math.round(titleText.length * 10.6));
  const gradeX = Math.max(326, 106 + titleEstW + 16);
  const gradeW = Math.max(92, Math.round(gradeText.length * 7.8 + 20));
  const testX = gradeX + gradeW + 10;

  const dirBg = isBuy ? '#ecfdf5' : '#fff1f2';
  const dirBorder = isBuy ? '#a7f3d0' : '#fecdd3';
  const dirFg = isBuy ? '#047857' : '#be123c';

  const entHeadBg = isBlocked ? '#fffbeb' : isBuy ? '#ecfdf5' : '#fff1f2';
  const entHeadBorder = isBlocked ? '#fde68a' : isBuy ? '#a7f3d0' : '#fecdd3';
  const entHeadFg = isBlocked ? '#92400e' : isBuy ? '#065f46' : '#9f1239';

  const subtitle = clampText(`${sig.pattern || 'ICT Setup'} · ${sig.model || 'CR / Magic Model'}`, 68);
  const headerUnixSec = Number.isFinite(sigTime) ? sigTime : entryBar.time;
  const chartDateTime = fmtDateTimeVn(headerUnixSec);
  const sessionInfo = clampText(
    [`Nến ${chartDateTime}`, sig.killzoneLabel || sig.sessionLabel || ''].filter(Boolean).join(' · '),
    60
  );

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <style>
    ${buildFontFaceCss(fontsDir)}
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${CHART_WIDTH}px;
      height: ${CHART_HEIGHT}px;
      overflow: hidden;
      background: #f8fafc;
      font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
    }
  </style>
</head>
<body>
  <svg xmlns="http://www.w3.org/2000/svg" width="${CHART_WIDTH}" height="${CHART_HEIGHT}" viewBox="0 0 ${CHART_WIDTH} ${CHART_HEIGHT}">
    <rect width="${CHART_WIDTH}" height="${CHART_HEIGHT}" fill="#f8fafc"/>
    <rect x="12" y="10" width="${CHART_WIDTH - 24}" height="${CHART_HEIGHT - 20}" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.2"/>

    <!-- Header -->
    <rect x="24" y="22" width="72" height="26" rx="6" fill="${dirBg}" stroke="${dirBorder}" stroke-width="1"/>
    <text x="60" y="39" text-anchor="middle" font-family="Inter, Segoe UI, sans-serif" font-size="12.5" font-weight="700" fill="${dirFg}">${isBuy ? '▲ BUY' : '▼ SELL'}</text>

    <text x="106" y="41" font-family="Inter, Segoe UI, sans-serif" font-size="18" font-weight="700" fill="#0f172a">${escapeHtml(titleText)}</text>

    <rect x="${gradeX}" y="22" width="${gradeW}" height="26" rx="6" fill="${gradeBg}" stroke="${gradeBorder}" stroke-width="1"/>
    <text x="${(gradeX + gradeW / 2).toFixed(1)}" y="39" text-anchor="middle" font-family="JetBrains Mono, Consolas, monospace" font-size="12" font-weight="700" fill="${gradeFg}">${escapeHtml(gradeText)}</text>

    ${
      showTestBadge
        ? `<rect x="${testX}" y="22" width="58" height="26" rx="6" fill="#fffbeb" stroke="#fcd34d" stroke-width="1"/>
           <text x="${testX + 29}" y="39" text-anchor="middle" font-family="Inter, Segoe UI, sans-serif" font-size="11.5" font-weight="700" fill="#b45309">TEST</text>`
        : ''
    }

    <text x="24" y="69" font-family="Inter, Segoe UI, sans-serif" font-size="13" font-weight="600" fill="#334155">${escapeHtml(subtitle)}</text>

    <text x="1376" y="39" text-anchor="end" font-family="Inter, Segoe UI, sans-serif" font-size="12.5" font-weight="600" fill="#0f172a">${escapeHtml(sessionInfo)}</text>
    <text x="1376" y="69" text-anchor="end" font-family="Inter, Segoe UI, sans-serif" font-size="12" fill="#64748b">Magic Trader Academy · Dual-TF (${escapeHtml(resolvedHtfTf)} + ${escapeHtml(tf)}) Entry Snapshot</text>

    <line x1="24" y1="84" x2="1376" y2="84" stroke="#e2e8f0" stroke-width="1.2"/>

    <!-- Left Panel: Higher TF -->
    ${htfPanelSvg}

    <!-- Right Panel: Entry TF -->
    <rect x="${entPanelLeft}" y="94" width="${entPanelWidth}" height="24" rx="4" fill="${entHeadBg}" stroke="${entHeadBorder}" stroke-width="1"/>
    <text x="${entPanelLeft + 10}" y="110" font-family="Inter, Segoe UI, sans-serif" font-size="11" font-weight="700" fill="${entHeadFg}">TF ENTRY (${escapeHtml(tf)}) · TÍN HIỆU &amp; VÙNG R:R</text>
    <text x="${entPanelLeft + entPanelWidth - 10}" y="109.5" text-anchor="end" font-family="JetBrains Mono, Consolas, monospace" font-size="10" fill="#475569">Entry · SL · Bóp SL · TP 1.5R · TP 2.0R</text>
    <rect x="${plotLeft}" y="${plotTop}" width="${plotWidth}" height="${plotHeight}" rx="6" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>

    ${gridSvgs.join('\n')}
    ${fvgSvgs.join('\n')}
    ${zoneSvgs.join('\n')}
    ${candleSvgs.join('\n')}
    ${levelSvgs.join('\n')}
    ${entryMarkerSvg}
    ${labelSvgs.join('\n')}
    ${timeTicks.join('\n')}

    <!-- KPI Footer -->
    ${kpiSvg}

    <!-- Entry Rationale Panel -->
    <rect x="24" y="624" width="1352" height="172" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>
    <rect x="24" y="624" width="5" height="172" rx="2" fill="${rationaleAccent}"/>
    <text x="42" y="647" font-family="Inter, Segoe UI, sans-serif" font-size="12.5" font-weight="700" fill="#0f172a">LÝ DO VÀO LỆNH &amp; PHÂN TÍCH HỢP LƯU ICT (${escapeHtml(resolvedHtfTf)} → ${escapeHtml(tf)})</text>
    <text x="1360" y="647" text-anchor="end" font-family="JetBrains Mono, Consolas, monospace" font-size="11" font-weight="600" fill="#64748b">R:R mục tiêu 1:${targetRr} · UTC+7</text>
    <line x1="40" y1="658" x2="1360" y2="658" stroke="#e2e8f0" stroke-width="1"/>
    ${rationaleRowsSvg}
  </svg>
</body>
</html>`;
}

function safeRemoveDir(dirPath) {
  try {
    fs.rmSync(dirPath, { recursive: true, force: true });
  } catch {
    setTimeout(() => {
      try {
        fs.rmSync(dirPath, { recursive: true, force: true });
      } catch {
        // ignore delayed Windows file lock
      }
    }, 450).unref();
  }
}

function writeAtomicBinarySync(filePath, buffer) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, buffer);
  fs.renameSync(tmp, filePath);
}

async function renderSignalChartPngInternal({
  signal,
  candles = [],
  fvgs = [],
  htfTf = null,
  htfCandles = [],
  htfFvgs = [],
  levels = null,
  isTest = false,
  outputPath = null,
  fontsDir = null,
}) {
  const browserPath = findHeadlessBrowser();
  if (!browserPath) {
    throw new Error('Không tìm thấy Chrome hoặc Edge để xuất ảnh biểu đồ');
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mta-chart-'));
  const profileDir = path.join(tmpDir, 'profile');
  const htmlPath = path.join(tmpDir, 'chart.html');
  const outPng = path.join(tmpDir, 'out.png');

  try {
    fs.mkdirSync(profileDir, { recursive: true });
    const html = buildSignalChartHtml({
      signal,
      candles,
      fvgs,
      htfTf,
      htfCandles,
      htfFvgs,
      levels,
      isTest,
      fontsDir,
    });
    fs.writeFileSync(htmlPath, html, 'utf8');

    const args = [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-extensions',
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--window-size=${CHART_WIDTH},${CHART_HEIGHT}`,
      `--user-data-dir=${profileDir}`,
      `--screenshot=${outPng}`,
      pathToFileURL(htmlPath).href,
    ];

    await execFileAsync(browserPath, args, {
      timeout: 15000,
      windowsHide: true,
    });

    if (!fs.existsSync(outPng)) {
      throw new Error('Headless browser không tạo được tệp out.png');
    }
    const pngBuffer = fs.readFileSync(outPng);
    if (
      pngBuffer.length < 128 ||
      pngBuffer[0] !== 0x89 ||
      pngBuffer[1] !== 0x50 ||
      pngBuffer[2] !== 0x4e ||
      pngBuffer[3] !== 0x47
    ) {
      throw new Error('Dữ liệu ảnh xuất ra không phải PNG hợp lệ');
    }

    if (outputPath) {
      writeAtomicBinarySync(outputPath, pngBuffer);
    }
    return pngBuffer;
  } finally {
    safeRemoveDir(tmpDir);
  }
}

export function renderSignalChartPng(opts) {
  const run = () => renderSignalChartPngInternal(opts);
  const task = renderQueue.then(run, run);
  renderQueue = task.catch(() => {});
  return task;
}
