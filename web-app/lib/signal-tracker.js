import fs from 'node:fs';
import path from 'node:path';
import { getVnClockParts } from './economic-news.js';

const MAX_LEDGER_SIGNALS = 2000;
const RETENTION_SEC = 35 * 86400;
const VN_OFFSET_MS = 7 * 3600 * 1000;

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

function round1(n) {
  return Math.round(Number(n) * 10) / 10;
}

function writeJsonAtomicSync(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, filePath);
}

export function getTimeframeDurationSec(tf) {
  const clean = String(tf || 'M4').toUpperCase();
  if (clean === 'M1') return 60;
  if (clean === 'M4') return 240;
  if (clean === 'M5') return 300;
  if (clean === 'M15') return 900;
  if (clean === 'H1') return 3600;
  if (clean === '7H') return 25200;
  return 240;
}

export function getVnWeekBounds(nowMs = Date.now(), weekOffset = 0) {
  const vn = getVnClockParts(nowMs);
  const daySinceMonday = (vn.weekdayIdx + 6) % 7;
  const monShiftedMs = Date.UTC(
    vn.year,
    vn.month - 1,
    vn.day - daySinceMonday + Number(weekOffset || 0) * 7,
    0,
    0,
    0,
    0
  );
  const startMs = monShiftedMs - VN_OFFSET_MS;
  const endMs = startMs + 7 * 86400 * 1000 - 1;
  const startParts = getVnClockParts(startMs);
  const endParts = getVnClockParts(endMs);

  return {
    weekKey: startParts.isoWeekKey,
    startSec: Math.floor(startMs / 1000),
    endSec: Math.floor(endMs / 1000),
    monDisplay: startParts.dateDisplay,
    sunDisplay: endParts.dateDisplay,
    weekLabel: `${startParts.shortDate} – ${endParts.dateDisplay}`,
  };
}

function formatSecVn(sec) {
  if (!Number.isFinite(Number(sec)) || Number(sec) <= 0) return '';
  const p = getVnClockParts(Number(sec) * 1000);
  return `${p.shortDate} ${p.timeVn}`;
}

export function createSignalTracker({ dataDir }) {
  const ledgerFile = path.join(dataDir, 'signals-ledger.json');
  let ledger = [];
  const indexById = new Map();

  function rebuildIndex() {
    indexById.clear();
    for (let i = 0; i < ledger.length; i += 1) {
      if (ledger[i]?.id) {
        indexById.set(ledger[i].id, ledger[i]);
      }
    }
  }

  function pruneAndSort() {
    const cutoffSec = Math.floor(Date.now() / 1000) - RETENTION_SEC;
    ledger = ledger
      .filter((item) => item && item.id && Number(item.time) >= cutoffSec)
      .sort((a, b) => Number(b.time) - Number(a.time))
      .slice(0, MAX_LEDGER_SIGNALS);
    rebuildIndex();
  }

  function loadLedger() {
    try {
      if (fs.existsSync(ledgerFile)) {
        const parsed = JSON.parse(fs.readFileSync(ledgerFile, 'utf8'));
        if (Array.isArray(parsed)) {
          ledger = parsed;
          pruneAndSort();
          return;
        }
      }
    } catch {
      ledger = [];
    }
    rebuildIndex();
  }

  function persistLedger() {
    try {
      writeJsonAtomicSync(ledgerFile, ledger);
    } catch {
      // non-fatal ledger persistence failure
    }
  }

  loadLedger();

  function buildLedgerRecord(sig) {
    if (!sig || !sig.id) return null;
    if (sig.isTest === true || String(sig.grade || '').toUpperCase() === 'BLOCKED') return null;

    const dir = sig.direction === 'Buy' || sig.direction === 'Sell' ? sig.direction : null;
    const sigTime = Number(sig.time);
    const entryPrice = Number(sig.entryPrice);
    const slPrice = Number(sig.slPrice);
    const tp15R = Number(sig.tp15R);
    const tp2R = Number(sig.tp2R);

    if (
      !dir ||
      !Number.isFinite(sigTime) ||
      !Number.isFinite(entryPrice) ||
      !Number.isFinite(slPrice) ||
      !Number.isFinite(tp15R) ||
      !Number.isFinite(tp2R)
    ) {
      return null;
    }

    const timeframe = String(sig.timeframe || 'M4').toUpperCase();
    const targetRr = Number(sig.defaultRr) === 2 ? 2 : 1.5;
    const targetTpPrice = targetRr === 2 ? tp2R : tp15R;
    const entryCloseTime = sigTime + getTimeframeDurationSec(timeframe);

    const existingOutcome =
      sig.outcome && typeof sig.outcome === 'object' ? sig.outcome : null;

    return {
      id: sig.id,
      asset: String(sig.asset || 'US100').toUpperCase(),
      timeframe,
      model: String(sig.model || ''),
      pattern: String(sig.pattern || ''),
      direction: dir,
      time: sigTime,
      timeLabel: String(sig.timeLabel || ''),
      entryPrice,
      slPrice,
      tightSlPrice: Number.isFinite(Number(sig.tightSlPrice)) ? Number(sig.tightSlPrice) : slPrice,
      slPoints: Number.isFinite(Number(sig.slPoints)) ? Number(sig.slPoints) : 0,
      tp15R,
      tp2R,
      defaultRr: targetRr,
      grade: String(sig.grade || 'B'),
      qualityScore: Number.isFinite(Number(sig.qualityScore)) ? Number(sig.qualityScore) : null,
      killzoneLabel: String(sig.killzoneLabel || ''),
      sessionLabel: String(sig.sessionLabel || ''),
      provider: String(sig.provider || ''),
      createdAt: sig.createdAt || new Date().toISOString(),
      entryCloseTime,
      outcome: existingOutcome?.status
        ? {
            status: existingOutcome.status,
            targetRr: existingOutcome.targetRr ?? targetRr,
            targetTpPrice: existingOutcome.targetTpPrice ?? targetTpPrice,
            realizedR: Number(existingOutcome.realizedR || 0),
            resolvedAtBarTime: existingOutcome.resolvedAtBarTime || null,
            resolvedAtIso: existingOutcome.resolvedAtIso || null,
            resolvedPrice: existingOutcome.resolvedPrice ?? null,
            maxFavorableR: Number(existingOutcome.maxFavorableR || 0),
          }
        : {
            status: 'OPEN',
            targetRr,
            targetTpPrice,
            realizedR: 0,
            resolvedAtBarTime: null,
            resolvedAtIso: null,
            resolvedPrice: null,
            maxFavorableR: 0,
          },
    };
  }

  function recordSignal(sig, { persist = true } = {}) {
    const rec = buildLedgerRecord(sig);
    if (!rec) return null;
    if (indexById.has(rec.id)) {
      return indexById.get(rec.id);
    }
    ledger.unshift(rec);
    pruneAndSort();
    if (persist) persistLedger();
    return rec;
  }

  function syncFromHistory(historyArray = []) {
    if (!Array.isArray(historyArray) || historyArray.length === 0) return 0;
    let added = 0;
    for (const sig of historyArray) {
      if (!sig?.id || indexById.has(sig.id)) continue;
      const rec = buildLedgerRecord(sig);
      if (rec) {
        ledger.push(rec);
        added += 1;
      }
    }
    if (added > 0) {
      pruneAndSort();
      persistLedger();
    }
    return added;
  }

  function evaluateAssetBars(asset, m1Bars = []) {
    const cleanAsset = String(asset || '').toUpperCase();
    const barsRaw = Array.isArray(m1Bars) ? m1Bars : [];
    if (barsRaw.length === 0) return [];

    const openRecords = ledger.filter(
      (rec) => rec.asset === cleanAsset && rec.outcome?.status === 'OPEN'
    );
    if (openRecords.length === 0) return [];

    const bars = [...barsRaw].sort((a, b) => Number(a.time) - Number(b.time));
    const latestBarTime = Number(bars[bars.length - 1]?.time || 0);

    let anyDirty = false;
    const resolvedChanges = [];

    for (const rec of openRecords) {
      const risk = Math.abs(rec.entryPrice - rec.slPrice);
      const targetRr = rec.outcome.targetRr === 2 ? 2 : 1.5;
      const targetTp = Number(rec.outcome.targetTpPrice);
      let resolved = false;

      for (const bar of bars) {
        const barTime = Number(bar?.time);
        const barHigh = Number(bar?.high);
        const barLow = Number(bar?.low);
        if (
          !Number.isFinite(barTime) ||
          !Number.isFinite(barHigh) ||
          !Number.isFinite(barLow) ||
          barTime < rec.entryCloseTime
        ) {
          continue;
        }

        if (risk > 0) {
          const favDist =
            rec.direction === 'Buy' ? barHigh - rec.entryPrice : rec.entryPrice - barLow;
          const favR = round2(Math.max(0, favDist / risk));
          if (favR > Number(rec.outcome.maxFavorableR || 0)) {
            rec.outcome.maxFavorableR = favR;
            anyDirty = true;
          }
        }

        const hitSl = rec.direction === 'Buy' ? barLow <= rec.slPrice : barHigh >= rec.slPrice;
        const hitTp = rec.direction === 'Buy' ? barHigh >= targetTp : barLow <= targetTp;

        // Conservative tie-break: if the same M1 candle spans both SL and TP, count as SL (-1R)
        if (hitSl) {
          rec.outcome = {
            ...rec.outcome,
            status: 'SL',
            realizedR: -1,
            resolvedPrice: rec.slPrice,
            resolvedAtBarTime: barTime,
            resolvedAtIso: new Date(barTime * 1000).toISOString(),
          };
          anyDirty = true;
          resolved = true;
          resolvedChanges.push({ id: rec.id, outcome: { ...rec.outcome } });
          break;
        }

        if (hitTp) {
          rec.outcome = {
            ...rec.outcome,
            status: 'TP',
            realizedR: targetRr,
            resolvedPrice: targetTp,
            resolvedAtBarTime: barTime,
            resolvedAtIso: new Date(barTime * 1000).toISOString(),
          };
          anyDirty = true;
          resolved = true;
          resolvedChanges.push({ id: rec.id, outcome: { ...rec.outcome } });
          break;
        }
      }

      if (!resolved && latestBarTime > 0) {
        const expirySec = rec.timeframe === '7H' ? 72 * 3600 : 24 * 3600;
        if (latestBarTime >= rec.entryCloseTime + expirySec) {
          rec.outcome = {
            ...rec.outcome,
            status: 'EXPIRED',
            realizedR: 0,
            resolvedPrice: null,
            resolvedAtBarTime: latestBarTime,
            resolvedAtIso: new Date(latestBarTime * 1000).toISOString(),
          };
          anyDirty = true;
          resolvedChanges.push({ id: rec.id, outcome: { ...rec.outcome } });
        }
      }
    }

    if (anyDirty) {
      persistLedger();
    }

    return resolvedChanges;
  }

  function getOutcome(signalId) {
    const rec = indexById.get(signalId);
    return rec?.outcome ? { ...rec.outcome } : null;
  }

  function computeBucketStats(records) {
    let tpCount = 0;
    let slCount = 0;
    let openCount = 0;
    let expiredCount = 0;
    let grossWinR = 0;
    let grossLossR = 0;

    for (const rec of records) {
      const st = rec.outcome?.status || 'OPEN';
      if (st === 'TP') {
        tpCount += 1;
        grossWinR += Number(rec.outcome?.realizedR || rec.outcome?.targetRr || 1.5);
      } else if (st === 'SL') {
        slCount += 1;
        grossLossR += Math.abs(Number(rec.outcome?.realizedR ?? -1));
      } else if (st === 'EXPIRED') {
        expiredCount += 1;
      } else {
        openCount += 1;
      }
    }

    const closedCount = tpCount + slCount;
    const netR = round2(grossWinR - grossLossR);
    return {
      total: records.length,
      tpCount,
      slCount,
      openCount,
      expiredCount,
      closedCount,
      winRate: closedCount > 0 ? round1((tpCount / closedCount) * 100) : null,
      grossWinR: round2(grossWinR),
      grossLossR: round2(grossLossR),
      netR,
      expectancyR: closedCount > 0 ? round2(netR / closedCount) : 0,
    };
  }

  function computeWeeklySummary({ weekOffset = 0, nowMs = Date.now() } = {}) {
    const safeOffset = Math.max(-12, Math.min(0, Math.trunc(Number(weekOffset) || 0)));
    const bounds = getVnWeekBounds(nowMs, safeOffset);

    const weekRecords = ledger
      .filter((rec) => Number(rec.time) >= bounds.startSec && Number(rec.time) <= bounds.endSec)
      .sort((a, b) => Number(b.time) - Number(a.time));

    const totals = computeBucketStats(weekRecords);

    const byAsset = {};
    for (const asset of ['XAUUSD', 'US100', 'SP500']) {
      byAsset[asset] = computeBucketStats(weekRecords.filter((r) => r.asset === asset));
    }

    const byGrade = {};
    for (const grade of ['A+', 'A', 'B']) {
      byGrade[grade] = computeBucketStats(weekRecords.filter((r) => r.grade === grade));
    }

    const byTimeframe = {};
    for (const tf of ['M4', 'M5']) {
      byTimeframe[tf] = computeBucketStats(weekRecords.filter((r) => r.timeframe === tf));
    }

    const signals = weekRecords.map((r) => ({
      id: r.id,
      asset: r.asset,
      timeframe: r.timeframe,
      direction: r.direction,
      grade: r.grade,
      model: r.model,
      pattern: r.pattern,
      time: r.time,
      dateTimeVn: formatSecVn(r.time),
      entryPrice: r.entryPrice,
      slPrice: r.slPrice,
      targetTpPrice: r.outcome?.targetTpPrice ?? r.tp15R,
      targetRr: r.outcome?.targetRr ?? 1.5,
      status: r.outcome?.status || 'OPEN',
      realizedR: Number(r.outcome?.realizedR || 0),
      resolvedAtBarTime: r.outcome?.resolvedAtBarTime || null,
      resolvedDateTimeVn: formatSecVn(r.outcome?.resolvedAtBarTime),
    }));

    return {
      weekOffset: safeOffset,
      weekKey: bounds.weekKey,
      weekLabel: bounds.weekLabel,
      startSec: bounds.startSec,
      endSec: bounds.endSec,
      totalSignals: totals.total,
      tpCount: totals.tpCount,
      slCount: totals.slCount,
      openCount: totals.openCount,
      expiredCount: totals.expiredCount,
      closedCount: totals.closedCount,
      winRate: totals.winRate,
      grossWinR: totals.grossWinR,
      grossLossR: totals.grossLossR,
      netR: totals.netR,
      expectancyR: totals.expectancyR,
      byAsset,
      byGrade,
      byTimeframe,
      signals,
      generatedAt: new Date(nowMs).toISOString(),
    };
  }

  return {
    recordSignal,
    syncFromHistory,
    evaluateAssetBars,
    getOutcome,
    computeWeeklySummary,
    getLedgerSize: () => ledger.length,
  };
}

function fmtSignedR(r) {
  const num = Number(r || 0);
  const fixed = Number.isInteger(num) ? `${num}.0R` : `${num.toFixed(2).replace(/0$/, '')}R`;
  return num > 0 ? `+${fixed}` : fixed;
}

export function formatWeeklySummaryPayload(summary, { nowMs = Date.now() } = {}) {
  const s = summary || {};
  const netR = Number(s.netR || 0);
  const netStr = fmtSignedR(netR);
  const color = netR > 0 ? 0x059669 : netR < 0 ? 0xe11d48 : 0x64748b;

  if (!s.totalSignals) {
    return {
      username: 'Magic Trader Tổng Hợp Tuần',
      embeds: [
        {
          title: `📊 TỔNG HỢP TÍN HIỆU TUẦN (${s.weekLabel || ''}) · 0.0R`,
          color: 0x64748b,
          description:
            'Tuần này chưa ghi nhận tín hiệu hợp lệ nào (ngoài tín hiệu TEST hoặc tín hiệu bị Bộ Lọc Kỷ Luật chặn).',
          footer: {
            text: 'Magic Trader Tổng Hợp Tuần · Thống kê tự động theo nến M1 thực tế (UTC+7)',
          },
          timestamp: new Date(nowMs).toISOString(),
        },
      ],
    };
  }

  const wrText = s.winRate !== null && s.winRate !== undefined ? `${s.winRate}%` : 'Chưa chốt';
  const fields = [
    {
      name: '💰 Tổng Net R Tuần',
      value: `**${netStr}**\n(+${s.grossWinR}R thắng / -${s.grossLossR}R thua)\nKỳ vọng: **${fmtSignedR(s.expectancyR)}/lệnh**`,
      inline: true,
    },
    {
      name: '🎯 Tỷ Lệ TP / SL',
      value: `• ✅ TP: **${s.tpCount}**\n• ❌ SL: **${s.slCount}**\n• Win Rate: **${wrText}**`,
      inline: true,
    },
    {
      name: '📌 Trạng Thái Lệnh',
      value: `• Tổng hợp lệ: **${s.totalSignals}**\n• ⏳ Đang chạy: **${s.openCount}**\n• ⌛ Hết hạn: **${s.expiredCount}**`,
      inline: true,
    },
  ];

  const assetLabels = {
    XAUUSD: 'XAUUSD',
    US100: 'NAS100 (US100)',
    SP500: 'SP500',
  };
  const assetLines = [];
  for (const asset of ['XAUUSD', 'US100', 'SP500']) {
    const label = assetLabels[asset] || asset;
    const b = s.byAsset?.[asset];
    if (!b || b.total === 0) {
      assetLines.push(`• **${label}:** Chưa có lệnh`);
      continue;
    }
    const wr = b.winRate !== null ? `WR ${b.winRate}%` : 'Chưa chốt';
    assetLines.push(
      `• **${label}:** ${b.tpCount} TP / ${b.slCount} SL (${wr}) → **${fmtSignedR(b.netR)}**${
        b.openCount > 0 ? ` *(+${b.openCount} đang chạy)*` : ''
      }`
    );
  }

  const focusAPlusClosed = (s.signals || []).filter(
    (item) =>
      (item.asset === 'XAUUSD' || item.asset === 'US100') &&
      item.grade === 'A+' &&
      (item.status === 'TP' || item.status === 'SL')
  );
  if (focusAPlusClosed.length > 0) {
    const fpTp = focusAPlusClosed.filter((x) => x.status === 'TP').length;
    const fpSl = focusAPlusClosed.filter((x) => x.status === 'SL').length;
    const fpNet = round2(focusAPlusClosed.reduce((acc, x) => acc + Number(x.realizedR || 0), 0));
    const fpWr = round1((fpTp / focusAPlusClosed.length) * 100);
    assetLines.push(
      `• ⭐ **A+ Trọng tâm (XAU + NAS100):** ${fpTp} TP / ${fpSl} SL (WR ${fpWr}%) → **${fmtSignedR(fpNet)}**`
    );
  }
  fields.push({
    name: '📈 Kết quả theo từng mã',
    value: assetLines.join('\n').slice(0, 1020),
    inline: false,
  });

  const gradeParts = ['A+', 'A', 'B']
    .map((g) => {
      const b = s.byGrade?.[g];
      if (!b || b.total === 0) return null;
      return `Hạng **${g}**: ${b.tpCount}W/${b.slCount}L (**${fmtSignedR(b.netR)}**)`;
    })
    .filter(Boolean);
  const tfParts = ['M4', 'M5']
    .map((tf) => {
      const b = s.byTimeframe?.[tf];
      if (!b || b.total === 0) return null;
      return `Khung **${tf}**: ${b.tpCount}W/${b.slCount}L (**${fmtSignedR(b.netR)}**)`;
    })
    .filter(Boolean);

  if (gradeParts.length > 0 || tfParts.length > 0) {
    fields.push({
      name: '🏷️ Phân bổ theo Hạng & Khung thời gian',
      value: [gradeParts.join(' · '), tfParts.join(' · ')].filter(Boolean).join('\n').slice(0, 1020),
      inline: false,
    });
  }

  const closedSignals = (s.signals || []).filter(
    (item) => item.status === 'TP' || item.status === 'SL'
  );
  if (closedSignals.length > 0) {
    const maxShow = 14;
    const lines = [];
    for (let i = 0; i < Math.min(closedSignals.length, maxShow); i += 1) {
      const sig = closedSignals[i];
      const icon = sig.status === 'TP' ? '✅' : '❌';
      const dir = sig.direction === 'Buy' ? 'BUY' : 'SELL';
      const rTxt = fmtSignedR(sig.realizedR);
      const line = `• ${icon} \`${sig.dateTimeVn}\` **${sig.asset}** ${dir} [${sig.timeframe}] (${sig.grade}) → **${sig.status} ${rTxt}**`;
      if (lines.join('\n').length + line.length + 32 > 960) break;
      lines.push(line);
    }
    if (closedSignals.length > lines.length) {
      lines.push(`• *... (+${closedSignals.length - lines.length} lệnh đã chốt khác trong tuần)*`);
    }
    fields.push({
      name: `📋 Chi tiết lệnh đã chốt (mới nhất: ${lines.length}/${closedSignals.length})`,
      value: lines.join('\n').slice(0, 1020),
      inline: false,
    });
  } else {
    fields.push({
      name: '📋 Chi tiết lệnh',
      value: `Hiện có **${s.openCount}** lệnh đang chạy trên biểu đồ M1 — hệ thống sẽ tự chốt TP/SL ngay khi giá chạm mục tiêu.`,
      inline: false,
    });
  }

  return {
    username: 'Magic Trader Tổng Hợp Tuần',
    embeds: [
      {
        title: `📊 TỔNG HỢP TÍN HIỆU TUẦN (${s.weekLabel}) · ${netStr}`.slice(0, 250),
        color,
        description:
          'Quy ước tính R chuẩn ICT: chạm **TP** đạt **+1.5R** (M4 / M5 thông thường) hoặc **+2.0R** (7H CRT M5); chạm **SL** tính **-1.0R** (ưu tiên tính SL nếu 1 nến M1 quét cả 2 đầu).',
        fields,
        footer: {
          text: 'Magic Trader Tổng Hợp Tuần · Tổng kết tự động T7 08:00 VN (UTC+7)',
        },
        timestamp: new Date(nowMs).toISOString(),
      },
    ],
  };
}
