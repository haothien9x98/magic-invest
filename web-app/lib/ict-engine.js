/**
 * Magic Trader Academy — Real-Time ICT Market Analysis & Signal Engine
 * Zero external dependencies. Implements:
 * - M1 -> M4 / M5 / M15 / H1 / 7H aggregation (UTC+7 DST-aware Opening Price)
 * - Asia (06:00-13:00), London (13:00-19:00 / +1h winter), NY CR H1 ranges & 7H OP
 * - Hard NY Open 20:30 (21:30 winter) 19H early-sweep filter
 * - Bullish/Bearish FVG & iFVG detection + opposing FVG chain warning
 * - M4 Engulfing (close > prev.open) & Cemented High/Low (close > prev.high / < prev.low)
 * - M5 CSD / iFVG / 7H CRT sweep setups + SMT Divergence (US100 vs SP500)
 */

export const SUPPORTED_ASSETS = ['US100', 'SP500', 'XAUUSD'];
export const SUPPORTED_TIMEFRAMES = ['M1', 'M4', 'M5', 'M15', 'H1', '7H'];

const VN_OFFSET_SEC = 7 * 3600;
const DAY_SEC = 86400;

export function roundPrice(val, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round((Number(val) + Number.EPSILON) * factor) / factor;
}

export function getAssetBufferPoints(asset) {
  if (asset === 'XAUUSD') return 0.6;
  if (asset === 'SP500') return 0.75;
  return 3.0;
}

export function toVnParts(unixSec) {
  const shiftedMs = (Math.floor(unixSec) + VN_OFFSET_SEC) * 1000;
  const d = new Date(shiftedMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const hour = d.getUTCHours();
  const minute = d.getUTCMinutes();
  return {
    dateStr: `${year}-${month}-${day}`,
    year,
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour,
    minute,
    totalMin: hour * 60 + minute,
    vnDayStartUnix: Math.floor((Math.floor(unixSec) + VN_OFFSET_SEC) / DAY_SEC) * DAY_SEC - VN_OFFSET_SEC,
  };
}

export function formatVnTime(unixSec) {
  const p = toVnParts(unixSec);
  const hh = String(p.hour).padStart(2, '0');
  const mm = String(p.minute).padStart(2, '0');
  return `${hh}:${mm} (${String(p.day).padStart(2, '0')}/${String(p.month).padStart(2, '0')})`;
}

export function normalizeM1Bars(rawBars) {
  if (!Array.isArray(rawBars) || rawBars.length === 0) return [];
  const byTime = new Map();
  for (const bar of rawBars) {
    if (!bar || typeof bar !== 'object') continue;
    const rawT = Number(bar.time);
    const open = Number(bar.open);
    const high = Number(bar.high);
    const low = Number(bar.low);
    const close = Number(bar.close);
    if (
      !Number.isFinite(rawT) ||
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close) ||
      high < low
    ) {
      continue;
    }
    const time = Math.floor(rawT / 60) * 60;
    byTime.set(time, {
      time,
      open: roundPrice(open),
      high: roundPrice(Math.max(high, open, close)),
      low: roundPrice(Math.min(low, open, close)),
      close: roundPrice(close),
      volume: Number.isFinite(Number(bar.volume)) ? Number(bar.volume) : 0,
    });
  }
  return Array.from(byTime.values()).sort((a, b) => a.time - b.time);
}

function getBucketTime(unixSec, timeframe, { dstMode = 'summer', asset = 'US100' } = {}) {
  const tf = String(timeframe || 'M4').toUpperCase();
  if (tf === 'M1') return Math.floor(unixSec / 60) * 60;
  if (tf === 'M4') return Math.floor(unixSec / 240) * 240;
  if (tf === 'M5') return Math.floor(unixSec / 300) * 300;
  if (tf === 'M15') return Math.floor(unixSec / 900) * 900;
  if (tf === 'H1') return Math.floor(unixSec / 3600) * 3600;
  if (tf === '7H') {
    const isWinter = dstMode === 'winter';
    const anchorUtcHour =
      asset === 'XAUUSD' ? (isWinter ? 12 : 11) : isWinter ? 13 : 12;
    const anchorSec = anchorUtcHour * 3600;
    return Math.floor((unixSec - anchorSec) / 25200) * 25200 + anchorSec;
  }
  return Math.floor(unixSec / 240) * 240;
}

export function aggregateCandles(m1Bars, timeframe = 'M4', opts = {}) {
  const clean = normalizeM1Bars(m1Bars);
  if (clean.length === 0) return [];
  const tf = String(timeframe || 'M4').toUpperCase();
  if (tf === 'M1') return clean;

  const buckets = new Map();
  for (const bar of clean) {
    const key = getBucketTime(bar.time, tf, opts);
    const existing = buckets.get(key);
    if (!existing) {
      buckets.set(key, {
        time: key,
        open: bar.open,
        high: bar.high,
        low: bar.low,
        close: bar.close,
        volume: bar.volume || 0,
      });
    } else {
      existing.high = Math.max(existing.high, bar.high);
      existing.low = Math.min(existing.low, bar.low);
      existing.close = bar.close;
      existing.volume += bar.volume || 0;
    }
  }
  return Array.from(buckets.values()).sort((a, b) => a.time - b.time);
}

function summarizeRange(bars) {
  if (!bars || bars.length === 0) return null;
  let high = -Infinity;
  let low = Infinity;
  for (const b of bars) {
    if (b.high > high) high = b.high;
    if (b.low < low) low = b.low;
  }
  return {
    high: roundPrice(high),
    low: roundPrice(low),
    startTime: bars[0].time,
    endTime: bars[bars.length - 1].time,
    barCount: bars.length,
  };
}

export function computeSessionLevels(m1Bars, { asset = 'US100', dstMode = 'summer' } = {}) {
  const clean = normalizeM1Bars(m1Bars);
  const isWinter = dstMode === 'winter';
  if (clean.length === 0) {
    return {
      dstMode,
      nyOpenLabel: isWinter ? '21:30' : '20:30',
      opHourLabel: asset === 'XAUUSD' ? (isWinter ? '19:00' : '18:00') : isWinter ? '20:00' : '19:00',
      asiaRange: null,
      londonRange: null,
      nyRange: null,
      activeCr: null,
      crFirst: null,
      crSecond: null,
      op7h: null,
      prev7hHigh: null,
      prev7hLow: null,
      ny19hEarlySweep: { triggered: false, side: null, sweepTime: null, message: 'Chưa vào cửa sổ 19H NY' },
    };
  }

  const latest = clean[clean.length - 1];
  const latestVn = toVnParts(latest.time);
  // If between 00:00 and 05:59 VN, active trading session belongs to previous VN evening
  const sessionAnchorDayUnix =
    latestVn.hour < 6 ? latestVn.vnDayStartUnix - DAY_SEC : latestVn.vnDayStartUnix;

  const winOffsetSec = isWinter ? 3600 : 0;
  const asiaStart = sessionAnchorDayUnix + 6 * 3600;
  const asiaEnd = sessionAnchorDayUnix + 13 * 3600;
  const londonStart = sessionAnchorDayUnix + 13 * 3600 + winOffsetSec;
  const londonEnd = sessionAnchorDayUnix + 19 * 3600 + winOffsetSec;
  const nyStart = sessionAnchorDayUnix + 19 * 3600 + winOffsetSec;
  const nyOpenTime = sessionAnchorDayUnix + (20 * 3600 + 30 * 60) + winOffsetSec;

  const asiaBars = clean.filter((b) => b.time >= asiaStart && b.time < asiaEnd);
  const londonBars = clean.filter((b) => b.time >= londonStart && b.time < londonEnd);
  const nyBars = clean.filter((b) => b.time >= nyStart);

  // Target CR H1 candles based on current session
  let crFirstHour = 19;
  let crSecondHour = 20;
  let crModelLabel = isWinter ? '20H–21H PM CR (NY)' : '19H–20H PM CR (NY)';

  if (latestVn.hour >= 6 && latestVn.hour < 13) {
    crFirstHour = 6;
    crSecondHour = 7;
    crModelLabel = '6H–7H AM CR (Asia)';
  } else if (
    latestVn.hour >= (isWinter ? 14 : 13) &&
    latestVn.hour < (isWinter ? 20 : 19)
  ) {
    crFirstHour = 13;
    crSecondHour = 14;
    crModelLabel = isWinter ? '14H–15H PM CR (London)' : '13H–14H PM CR (London)';
  }

  const h1Offset = crFirstHour === 6 ? 0 : winOffsetSec;
  const cr1Start = sessionAnchorDayUnix + crFirstHour * 3600 + h1Offset;
  const cr1End = cr1Start + 3600;
  const cr2Start = sessionAnchorDayUnix + crSecondHour * 3600 + h1Offset;
  const cr2End = cr2Start + 3600;

  const crFirst = summarizeRange(clean.filter((b) => b.time >= cr1Start && b.time < cr1End));
  const crSecond = summarizeRange(clean.filter((b) => b.time >= cr2Start && b.time < cr2End));

  // Hard filter check: did NY 19h (or 20h winter) candle get swept strictly BEFORE 20:30 (21:30 winter)?
  const nyFirstStart = sessionAnchorDayUnix + 19 * 3600 + winOffsetSec;
  const nyFirstEnd = nyFirstStart + 3600;
  const nyFirstRange = summarizeRange(clean.filter((b) => b.time >= nyFirstStart && b.time < nyFirstEnd));
  let ny19hEarlySweep = {
    triggered: false,
    side: null,
    sweepTime: null,
    message: `Mốc ${isWinter ? '21:30' : '20:30'} NY Open an toàn`,
  };

  if (nyFirstRange && nyFirstRange.barCount >= 30) {
    const preOpenBars = clean.filter((b) => b.time >= nyFirstEnd && b.time < nyOpenTime);
    for (const b of preOpenBars) {
      if (b.high > nyFirstRange.high) {
        ny19hEarlySweep = {
          triggered: true,
          side: 'high',
          sweepTime: b.time,
          message: `CẢNH BÁO 20:30: Đỉnh cây ${isWinter ? '20H' : '19H'} bị quét sớm lúc ${formatVnTime(b.time)} -> Bỏ cây 19H, chờ cây ${isWinter ? '21H' : '20H'}`,
        };
        break;
      }
      if (b.low < nyFirstRange.low) {
        ny19hEarlySweep = {
          triggered: true,
          side: 'low',
          sweepTime: b.time,
          message: `CẢNH BÁO 20:30: Đáy cây ${isWinter ? '20H' : '19H'} bị quét sớm lúc ${formatVnTime(b.time)} -> Bỏ cây 19H, chờ cây ${isWinter ? '21H' : '20H'}`,
        };
        break;
      }
    }
  }

  let activeCr = null;
  if (ny19hEarlySweep.triggered && crFirstHour === 19 && crSecond && crSecond.barCount >= 15) {
    activeCr = { ...crSecond, label: `Cây ${isWinter ? '21H' : '20H'} (Thay cây ${isWinter ? '20H' : '19H'})` };
  } else if (crFirst && crFirst.barCount >= 15) {
    const hLabel = `${crFirstHour + (h1Offset ? 1 : 0)}H`;
    activeCr = { ...crFirst, label: `${crModelLabel} · Nến ${hLabel}` };
  } else if (crSecond && crSecond.barCount >= 10) {
    const hLabel = `${crSecondHour + (h1Offset ? 1 : 0)}H`;
    activeCr = { ...crSecond, label: `${crModelLabel} · Nến ${hLabel}` };
  } else if (asiaBars.length >= 20) {
    activeCr = { ...summarizeRange(asiaBars), label: 'Asia Session Range' };
  }

  // 7H Opening Price & CRT Prev 7H Range
  const bars7h = aggregateCandles(clean, '7H', { dstMode, asset });
  const current7h = bars7h.length > 0 ? bars7h[bars7h.length - 1] : null;
  const prev7h = bars7h.length > 1 ? bars7h[bars7h.length - 2] : null;

  return {
    dstMode,
    nyOpenLabel: isWinter ? '21:30' : '20:30',
    opHourLabel: asset === 'XAUUSD' ? (isWinter ? '19:00' : '18:00') : isWinter ? '20:00' : '19:00',
    asiaRange: summarizeRange(asiaBars),
    londonRange: summarizeRange(londonBars),
    nyRange: summarizeRange(nyBars),
    activeCr,
    crFirst,
    crSecond,
    op7h: current7h ? { price: current7h.open, startTime: current7h.time } : null,
    prev7hHigh: prev7h ? prev7h.high : null,
    prev7hLow: prev7h ? prev7h.low : null,
    ny19hEarlySweep,
  };
}

export function detectFVGs(bars) {
  if (!Array.isArray(bars) || bars.length < 4) return [];
  const fvgs = [];
  for (let i = 2; i < bars.length; i++) {
    const a = bars[i - 2];
    const b = bars[i - 1];
    const c = bars[i];
    if (c.low > a.high && b.close > b.open) {
      fvgs.push({
        type: 'bull',
        top: roundPrice(c.low),
        bottom: roundPrice(a.high),
        time: b.time,
        createdIdx: i,
        mitigated: false,
        inverted: false,
        invertedTime: null,
      });
    } else if (c.high < a.low && b.close < b.open) {
      fvgs.push({
        type: 'bear',
        top: roundPrice(a.low),
        bottom: roundPrice(c.high),
        time: b.time,
        createdIdx: i,
        mitigated: false,
        inverted: false,
        invertedTime: null,
      });
    }
  }

  for (const gap of fvgs) {
    for (let j = gap.createdIdx + 1; j < bars.length; j++) {
      const k = bars[j];
      if (gap.type === 'bull') {
        if (k.low <= gap.top) gap.mitigated = true;
        if (!gap.inverted && k.close < gap.bottom) {
          gap.inverted = true;
          gap.invertedTime = k.time;
        }
      } else {
        if (k.high >= gap.bottom) gap.mitigated = true;
        if (!gap.inverted && k.close > gap.top) {
          gap.inverted = true;
          gap.invertedTime = k.time;
        }
      }
    }
  }
  return fvgs;
}

export function countOpposingFvgChain(fvgs, intendedDirection, endIdx, lookbackBars = 10) {
  const opposingType = intendedDirection === 'Buy' ? 'bear' : 'bull';
  const minIdx = Math.max(2, endIdx - lookbackBars);
  let count = 0;
  for (const gap of fvgs) {
    if (
      gap.type === opposingType &&
      gap.createdIdx >= minIdx &&
      gap.createdIdx <= endIdx &&
      !gap.inverted
    ) {
      count += 1;
    }
  }
  return count;
}

export function detectSMTDivergence(primaryM1Bars, peerM1Bars) {
  const empty = {
    state: 'none',
    summary: 'Cần cả US100 & SP500 đồng bộ để đối chiếu SMT',
    primarySwing: null,
    peerSwing: null,
  };
  if (!Array.isArray(primaryM1Bars) || !Array.isArray(peerM1Bars)) return empty;
  if (primaryM1Bars.length < 40 || peerM1Bars.length < 40) return empty;

  const pM5 = aggregateCandles(primaryM1Bars, 'M5');
  const peerMap = new Map(aggregateCandles(peerM1Bars, 'M5').map((b) => [b.time, b]));
  const paired = [];
  for (const b of pM5) {
    const q = peerMap.get(b.time);
    if (q) paired.push({ time: b.time, p: b, q });
  }
  if (paired.length < 18) return empty;

  const windowBars = paired.slice(-24);
  const splitIdx = Math.floor(windowBars.length * 0.55);
  const prevWin = windowBars.slice(0, splitIdx);
  const recentWin = windowBars.slice(splitIdx);
  if (prevWin.length < 4 || recentWin.length < 4) return empty;

  const prevLowP = Math.min(...prevWin.map((x) => x.p.low));
  const recLowP = Math.min(...recentWin.map((x) => x.p.low));
  const prevLowQ = Math.min(...prevWin.map((x) => x.q.low));
  const recLowQ = Math.min(...recentWin.map((x) => x.q.low));

  const prevHighP = Math.max(...prevWin.map((x) => x.p.high));
  const recHighP = Math.max(...recentWin.map((x) => x.p.high));
  const prevHighQ = Math.max(...prevWin.map((x) => x.q.high));
  const recHighQ = Math.max(...recentWin.map((x) => x.q.high));

  const bullSmt = (recLowP < prevLowP && recLowQ > prevLowQ) || (recLowP > prevLowP && recLowQ < prevLowQ);
  const bearSmt = (recHighP > prevHighP && recHighQ < prevHighQ) || (recHighP < prevHighP && recHighQ > prevHighQ);

  if (bullSmt) {
    return {
      state: 'bullish',
      summary: 'SMT Tăng Đáy: Một chỉ số quét đáy mới, chỉ số còn lại giữ đáy cao hơn',
      primarySwing: roundPrice(recLowP),
      peerSwing: roundPrice(recLowQ),
    };
  }
  if (bearSmt) {
    return {
      state: 'bearish',
      summary: 'SMT Giảm Đỉnh: Một chỉ số quét đỉnh mới, chỉ số còn lại không vượt đỉnh',
      primarySwing: roundPrice(recHighP),
      peerSwing: roundPrice(recHighQ),
    };
  }
  return {
    state: 'none',
    summary: 'Chưa xuất hiện phân kỳ SMT trên M5 gần nhất',
    primarySwing: roundPrice(recentWin[recentWin.length - 1].p.close),
    peerSwing: roundPrice(recentWin[recentWin.length - 1].q.close),
  };
}

function buildSignalTargets({ asset, direction, entryPrice, clusterExtreme, confirmCandleExtreme }) {
  const buf = getAssetBufferPoints(asset);
  const slRaw = direction === 'Buy' ? clusterExtreme - buf : clusterExtreme + buf;
  const tightRaw =
    direction === 'Buy' ? confirmCandleExtreme - buf * 0.5 : confirmCandleExtreme + buf * 0.5;

  const entry = roundPrice(entryPrice);
  const sl = roundPrice(slRaw);
  const tightSl = roundPrice(tightRaw);
  const riskDist = Math.max(buf, Math.abs(entry - sl));

  const tp15R = roundPrice(direction === 'Buy' ? entry + riskDist * 1.5 : entry - riskDist * 1.5);
  const tp2R = roundPrice(direction === 'Buy' ? entry + riskDist * 2.0 : entry - riskDist * 2.0);

  return {
    entryPrice: entry,
    slPrice: sl,
    tightSlPrice: tightSl,
    slPoints: roundPrice(riskDist),
    tp15R,
    tp2R,
  };
}

function gradeSignal({ confluencesCount, smtMatched, isBlocked }) {
  if (isBlocked) return 'BLOCKED';
  if (confluencesCount >= 3 || (confluencesCount >= 2 && smtMatched)) return 'A+';
  if (confluencesCount >= 2) return 'A';
  return 'B';
}

export function analyzeMarket({
  asset = 'US100',
  m1Bars = [],
  peerM1Bars = [],
  timeframe = 'M4',
  dstMode = 'summer',
  alertConfig = {},
} = {}) {
  const cleanM1 = normalizeM1Bars(m1Bars);
  const chartCandles = aggregateCandles(cleanM1, timeframe, { dstMode, asset });
  const m4Bars = aggregateCandles(cleanM1, 'M4', { dstMode, asset });
  const m5Bars = aggregateCandles(cleanM1, 'M5', { dstMode, asset });

  const levels = computeSessionLevels(cleanM1, { asset, dstMode });
  const chartFvgs = detectFVGs(chartCandles);
  const m4Fvgs = detectFVGs(m4Bars);
  const m5Fvgs = detectFVGs(m5Bars);

  const smt =
    asset === 'US100' || asset === 'SP500'
      ? detectSMTDivergence(cleanM1, peerM1Bars)
      : { state: 'none', summary: 'SMT áp dụng cho cặp US100 vs SP500', primarySwing: null, peerSwing: null };

  const enable2030Filter = alertConfig.enable2030Filter !== false;
  const enableFvgChainFilter = alertConfig.enableFvgChainFilter !== false;

  const detectedSignals = [];
  const rawMarkers = [];

  // Reference liquidity levels for sweeps
  const keyHighs = [
    levels.activeCr?.high,
    levels.asiaRange?.high,
    levels.londonRange?.high,
    levels.prev7hHigh,
  ].filter((n) => Number.isFinite(n));

  const keyLows = [
    levels.activeCr?.low,
    levels.asiaRange?.low,
    levels.londonRange?.low,
    levels.prev7hLow,
  ].filter((n) => Number.isFinite(n));

  // 1) Scan closed M4 bars for CR Model / Magic Model (Engulfing & Cemented High/Low)
  const m4ClosedCount = Math.max(0, m4Bars.length - 1);
  const m4ScanStart = Math.max(10, m4ClosedCount - 16);
  for (let i = m4ScanStart; i < m4ClosedCount; i++) {
    const prev = m4Bars[i - 1];
    const curr = m4Bars[i];
    const lookWindow = m4Bars.slice(Math.max(0, i - 10), i - 1);
    if (lookWindow.length < 4) continue;

    const priorSwingLow = Math.min(...lookWindow.map((b) => b.low));
    const priorSwingHigh = Math.max(...lookWindow.map((b) => b.high));
    const clusterLow = Math.min(prev.low, curr.low);
    const clusterHigh = Math.max(prev.high, curr.high);

    const sweptSessionLow = keyLows.some((lvl) => clusterLow <= lvl && Math.max(prev.open, curr.close) > lvl);
    const sweptLocalLow = clusterLow < priorSwingLow && curr.close > priorSwingLow;

    const sweptSessionHigh = keyHighs.some((lvl) => clusterHigh >= lvl && Math.min(prev.open, curr.close) < lvl);
    const sweptLocalHigh = clusterHigh > priorSwingHigh && curr.close < priorSwingHigh;

    const isCementedBuy = curr.close > prev.high && curr.close > curr.open;
    const isEngulfBuy = !isCementedBuy && prev.close < prev.open && curr.close > prev.open && curr.close > curr.open;

    const isCementedSell = curr.close < prev.low && curr.close < curr.open;
    const isEngulfSell = !isCementedSell && prev.close > prev.open && curr.close < prev.open && curr.close < curr.open;

    if ((sweptSessionLow || sweptLocalLow) && (isCementedBuy || isEngulfBuy)) {
      const pattern = isCementedBuy ? 'Cemented Low M4' : 'Engulfing Buy M4';
      const smtMatched = smt.state === 'bullish';
      const opposingChain = countOpposingFvgChain(m4Fvgs, 'Buy', i);
      const warnings = [];
      if (levels.ny19hEarlySweep.triggered && enable2030Filter) {
        warnings.push(levels.ny19hEarlySweep.message);
      }
      if (opposingChain >= 2 && enableFvgChainFilter) {
        warnings.push(`Chuỗi ${opposingChain} FVG giảm dựng đứng ngược hướng trước điểm quét`);
      }

      const confluences = [pattern];
      if (sweptSessionLow) confluences.push('Sweep Keylevel Phiên / H1');
      else confluences.push('Sweep Đáy Cục Bộ');
      if (smtMatched) confluences.push('SMT Phân Kỳ Tăng');
      if (levels.op7h && curr.low <= levels.op7h.price) confluences.push('Dưới Opening Price 7H');

      const targets = buildSignalTargets({
        asset,
        direction: 'Buy',
        entryPrice: curr.close,
        clusterExtreme: clusterLow,
        confirmCandleExtreme: curr.low,
      });

      const isBlocked = warnings.length > 0;
      const grade = gradeSignal({ confluencesCount: confluences.length, smtMatched, isBlocked });
      const sig = {
        id: `sig_${asset}_M4_Buy_${curr.time}`,
        asset,
        timeframe: 'M4',
        model: sweptSessionLow ? 'CR / Magic Model' : 'M4 Sweep Scalp',
        pattern,
        direction: 'Buy',
        time: curr.time,
        timeLabel: formatVnTime(curr.time),
        ...targets,
        defaultRr: 1.5,
        grade,
        confluences,
        warnings,
        smtState: smt.state,
        sessionLabel: levels.activeCr?.label || 'Intraday M4',
      };
      detectedSignals.push(sig);
      rawMarkers.push({
        time: getBucketTime(curr.time, timeframe, { dstMode, asset }),
        position: 'belowBar',
        color: isBlocked ? '#b45309' : '#059669',
        shape: 'arrowUp',
        text: isBlocked ? `! ${pattern}` : `BUY ${pattern}`,
      });
    }

    if ((sweptSessionHigh || sweptLocalHigh) && (isCementedSell || isEngulfSell)) {
      const pattern = isCementedSell ? 'Cemented High M4' : 'Engulfing Sell M4';
      const smtMatched = smt.state === 'bearish';
      const opposingChain = countOpposingFvgChain(m4Fvgs, 'Sell', i);
      const warnings = [];
      if (levels.ny19hEarlySweep.triggered && enable2030Filter) {
        warnings.push(levels.ny19hEarlySweep.message);
      }
      if (opposingChain >= 2 && enableFvgChainFilter) {
        warnings.push(`Chuỗi ${opposingChain} FVG tăng dựng đứng ngược hướng trước điểm quét`);
      }

      const confluences = [pattern];
      if (sweptSessionHigh) confluences.push('Sweep Keylevel Phiên / H1');
      else confluences.push('Sweep Đỉnh Cục Bộ');
      if (smtMatched) confluences.push('SMT Phân Kỳ Giảm');
      if (levels.op7h && curr.high >= levels.op7h.price) confluences.push('Trên Opening Price 7H');

      const targets = buildSignalTargets({
        asset,
        direction: 'Sell',
        entryPrice: curr.close,
        clusterExtreme: clusterHigh,
        confirmCandleExtreme: curr.high,
      });

      const isBlocked = warnings.length > 0;
      const grade = gradeSignal({ confluencesCount: confluences.length, smtMatched, isBlocked });
      const sig = {
        id: `sig_${asset}_M4_Sell_${curr.time}`,
        asset,
        timeframe: 'M4',
        model: sweptSessionHigh ? 'CR / Magic Model' : 'M4 Sweep Scalp',
        pattern,
        direction: 'Sell',
        time: curr.time,
        timeLabel: formatVnTime(curr.time),
        ...targets,
        defaultRr: 1.5,
        grade,
        confluences,
        warnings,
        smtState: smt.state,
        sessionLabel: levels.activeCr?.label || 'Intraday M4',
      };
      detectedSignals.push(sig);
      rawMarkers.push({
        time: getBucketTime(curr.time, timeframe, { dstMode, asset }),
        position: 'aboveBar',
        color: isBlocked ? '#b45309' : '#e11d48',
        shape: 'arrowDown',
        text: isBlocked ? `! ${pattern}` : `SELL ${pattern}`,
      });
    }
  }

  // 2) Scan closed M5 bars for 7H CRT / CSD & iFVG Continuation setups
  const m5ClosedCount = Math.max(0, m5Bars.length - 1);
  const m5ScanStart = Math.max(10, m5ClosedCount - 12);
  for (let i = m5ScanStart; i < m5ClosedCount; i++) {
    const curr = m5Bars[i];
    const prev = m5Bars[i - 1];
    const recentSlice = m5Bars.slice(Math.max(0, i - 10), i);
    const invBull = m5Fvgs.some((g) => g.type === 'bear' && g.inverted && g.invertedTime === curr.time);
    const invBear = m5Fvgs.some((g) => g.type === 'bull' && g.inverted && g.invertedTime === curr.time);

    // Last bearish bar open before bounce -> Bullish CSD
    const lastBear = [...recentSlice].reverse().find((b) => b.close < b.open);
    const bullCsd = lastBear && curr.close > lastBear.open && prev.close <= lastBear.open;

    const lastBull = [...recentSlice].reverse().find((b) => b.close > b.open);
    const bearCsd = lastBull && curr.close < lastBull.open && prev.close >= lastBull.open;

    const clusterLow = Math.min(...m5Bars.slice(Math.max(0, i - 4), i + 1).map((b) => b.low));
    const clusterHigh = Math.max(...m5Bars.slice(Math.max(0, i - 4), i + 1).map((b) => b.high));

    if (bullCsd && (invBull || (levels.op7h && clusterLow <= levels.op7h.price))) {
      const opposingChain = countOpposingFvgChain(m5Fvgs, 'Buy', i);
      const warnings = [];
      if (opposingChain >= 2 && enableFvgChainFilter) {
        warnings.push(`Chuỗi ${opposingChain} FVG giảm M5 ngược chiều`);
      }
      const confluences = ['CSD Đảo Chiều M5'];
      if (invBull) confluences.push('iFVG Tăng');
      if (levels.op7h && clusterLow <= levels.op7h.price) confluences.push('Tạo Râu Dưới 7H OP');
      if (smt.state === 'bullish') confluences.push('SMT Phân Kỳ Tăng');

      const targets = buildSignalTargets({
        asset,
        direction: 'Buy',
        entryPrice: curr.close,
        clusterExtreme: clusterLow,
        confirmCandleExtreme: curr.low,
      });

      const grade = gradeSignal({
        confluencesCount: confluences.length,
        smtMatched: smt.state === 'bullish',
        isBlocked: warnings.length > 0,
      });
      detectedSignals.push({
        id: `sig_${asset}_M5_Buy_${curr.time}`,
        asset,
        timeframe: 'M5',
        model: '7H CRT / CSD M5',
        pattern: invBull ? 'CSD + iFVG M5' : '7H OP Sweep + CSD',
        direction: 'Buy',
        time: curr.time,
        timeLabel: formatVnTime(curr.time),
        ...targets,
        defaultRr: 2.0,
        grade,
        confluences,
        warnings,
        smtState: smt.state,
        sessionLabel: `7H OP ${levels.opHourLabel}`,
      });
      rawMarkers.push({
        time: getBucketTime(curr.time, timeframe, { dstMode, asset }),
        position: 'belowBar',
        color: '#1d4ed8',
        shape: 'circle',
        text: invBull ? 'CSD+iFVG' : 'CSD M5',
      });
    }

    if (bearCsd && (invBear || (levels.op7h && clusterHigh >= levels.op7h.price))) {
      const opposingChain = countOpposingFvgChain(m5Fvgs, 'Sell', i);
      const warnings = [];
      if (opposingChain >= 2 && enableFvgChainFilter) {
        warnings.push(`Chuỗi ${opposingChain} FVG tăng M5 ngược chiều`);
      }
      const confluences = ['CSD Đảo Chiều M5'];
      if (invBear) confluences.push('iFVG Giảm');
      if (levels.op7h && clusterHigh >= levels.op7h.price) confluences.push('Tạo Râu Trên 7H OP');
      if (smt.state === 'bearish') confluences.push('SMT Phân Kỳ Giảm');

      const targets = buildSignalTargets({
        asset,
        direction: 'Sell',
        entryPrice: curr.close,
        clusterExtreme: clusterHigh,
        confirmCandleExtreme: curr.high,
      });

      const grade = gradeSignal({
        confluencesCount: confluences.length,
        smtMatched: smt.state === 'bearish',
        isBlocked: warnings.length > 0,
      });
      detectedSignals.push({
        id: `sig_${asset}_M5_Sell_${curr.time}`,
        asset,
        timeframe: 'M5',
        model: '7H CRT / CSD M5',
        pattern: invBear ? 'CSD + iFVG M5' : '7H OP Sweep + CSD',
        direction: 'Sell',
        time: curr.time,
        timeLabel: formatVnTime(curr.time),
        ...targets,
        defaultRr: 2.0,
        grade,
        confluences,
        warnings,
        smtState: smt.state,
        sessionLabel: `7H OP ${levels.opHourLabel}`,
      });
      rawMarkers.push({
        time: getBucketTime(curr.time, timeframe, { dstMode, asset }),
        position: 'aboveBar',
        color: '#6d28d9',
        shape: 'circle',
        text: invBear ? 'CSD+iFVG' : 'CSD M5',
      });
    }
  }

  // Deduplicate markers per timestamp & sort strictly ascending for Lightweight Charts
  const markerMap = new Map();
  for (const m of rawMarkers) {
    if (Number.isFinite(m.time)) markerMap.set(m.time, m);
  }
  const markers = Array.from(markerMap.values()).sort((a, b) => a.time - b.time);

  // Deduplicate & sort signals newest first
  const sigMap = new Map();
  for (const s of detectedSignals) sigMap.set(s.id, s);
  const signals = Array.from(sigMap.values()).sort((a, b) => b.time - a.time);

  const lastBar = cleanM1[cleanM1.length - 1] || null;
  const activeFvgList = chartFvgs.filter((g) => !g.inverted).slice(-6);
  const recentOppChain = Math.max(
    countOpposingFvgChain(m4Fvgs, 'Buy', m4ClosedCount - 1),
    countOpposingFvgChain(m4Fvgs, 'Sell', m4ClosedCount - 1)
  );

  const vnNow = lastBar ? toVnParts(lastBar.time) : toVnParts(Math.floor(Date.now() / 1000));
  const nearFuturesCutoff = vnNow.hour === 23 && vnNow.minute >= 30;

  return {
    asset,
    timeframe,
    candles: chartCandles,
    levels,
    fvgs: activeFvgList,
    markers,
    smt,
    guardrails: {
      ny2030Blocked: levels.ny19hEarlySweep.triggered,
      ny2030Message: levels.ny19hEarlySweep.message,
      fvgChainWarning: recentOppChain >= 2,
      fvgChainCount: recentOppChain,
      smtState: smt.state,
      smtMessage: smt.summary,
      nearFuturesCutoff,
    },
    signals,
  };
}

/**
 * Deterministic ICT live-ticking market simulator for weekend / offline preview
 * and end-to-end alert pipeline verification.
 */
const SIM_BASE_PRICES = {
  US100: 25140,
  SP500: 6842,
  XAUUSD: 4588,
};

export function buildSimulatedSession({
  asset = 'US100',
  nowSec = Math.floor(Date.now() / 1000),
  barsCount = 480,
  seedShift = 0,
  forceSignal = false,
  anchorPrice = null,
} = {}) {
  const base = Number.isFinite(Number(anchorPrice)) && Number(anchorPrice) > 0
    ? Number(anchorPrice)
    : SIM_BASE_PRICES[asset] || 25140;
  const stepUnit = asset === 'US100' ? 4.5 : asset === 'SP500' ? 1.15 : 0.75;
  const currentMin = Math.floor(nowSec / 60) * 60;
  const startSec = currentMin - (barsCount - 1) * 60;
  const bars = [];

  let price = base + (asset === 'US100' ? seedShift * 3 : asset === 'SP500' ? seedShift * 0.8 : seedShift * 0.5);

  for (let idx = 0; idx < barsCount; idx++) {
    const t = startSec + idx * 60;
    const phase = (idx + seedShift) * 0.19;
    let delta = Math.sin(phase) * stepUnit * 1.4 + Math.cos(phase * 0.43) * stepUnit * 0.9;

    // Last 12 minutes form a clean liquidity sweep below local low + strong M4 Engulfing / Cemented Low reversal
    // Keep SP500 slightly milder during US100's final sweep so US100 vs SP500 shows authentic Bullish SMT divergence
    const distFromEnd = barsCount - 1 - idx;
    if (asset === 'SP500' && !forceSignal && distFromEnd >= 58 && distFromEnd <= 66) {
      delta = distFromEnd > 61 ? -stepUnit * 3.8 : stepUnit * 3.2;
    } else if (distFromEnd >= 8 && distFromEnd <= 11) {
      delta = -stepUnit * 2.2;
    } else if (distFromEnd >= 5 && distFromEnd <= 7) {
      delta = asset === 'SP500' && !forceSignal ? -stepUnit * 0.9 : -stepUnit * 3.4;
    } else if (distFromEnd >= 1 && distFromEnd <= 4) {
      delta = stepUnit * (forceSignal ? 4.6 : 4.2); // strong M4 Engulfing/Cemented expansion
    } else if (distFromEnd === 0) {
      delta = stepUnit * 0.9;
    }

    const open = roundPrice(price);
    const close = roundPrice(price + delta);
    const wickUp = Math.abs(Math.sin(idx * 1.7 + 1)) * stepUnit * 1.2 + stepUnit * 0.35;
    const wickDown =
      distFromEnd >= 5 && distFromEnd <= 7 && (asset !== 'SP500' || forceSignal)
        ? stepUnit * 3.4
        : Math.abs(Math.cos(idx * 1.3 + 2)) * stepUnit * 1.1 + stepUnit * 0.35;
    const high = roundPrice(Math.max(open, close) + wickUp);
    const low = roundPrice(Math.min(open, close) - wickDown);

    bars.push({
      time: t,
      open,
      high,
      low,
      close,
      volume: 120 + (idx % 9) * 35,
    });
    price = close;
  }

  return bars;
}
