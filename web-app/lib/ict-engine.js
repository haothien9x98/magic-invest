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
export const DEFAULT_FOCUS_ASSETS = ['XAUUSD', 'US100'];
export const SUPPORTED_TIMEFRAMES = ['M1', 'M4', 'M5', 'M15', 'H1', '7H'];

export const ASSET_SL_BOUNDS = {
  XAUUSD: { minPts: 1.5, idealMaxPts: 14.0, hardMaxPts: 24.0 },
  US100: { minPts: 10.0, idealMaxPts: 85.0, hardMaxPts: 140.0 },
  SP500: { minPts: 2.5, idealMaxPts: 22.0, hardMaxPts: 38.0 },
};

export function formatAssetDisplayName(asset) {
  const clean = String(asset || '').toUpperCase();
  if (clean === 'US100') return 'NAS100 (US100)';
  if (clean === 'XAUUSD') return 'XAUUSD';
  if (clean === 'SP500') return 'SP500';
  return clean || 'NAS100 (US100)';
}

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
      preNyRange: null,
      nyRange: null,
      prevH1Range: null,
      sessionMid: null,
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
  const preNyStart = sessionAnchorDayUnix + 17 * 3600 + winOffsetSec;
  const preNyEnd = sessionAnchorDayUnix + (20 * 3600 + 30 * 60) + winOffsetSec;
  const nyStart = sessionAnchorDayUnix + 19 * 3600 + winOffsetSec;
  const nyOpenTime = sessionAnchorDayUnix + (20 * 3600 + 30 * 60) + winOffsetSec;

  const asiaBars = clean.filter((b) => b.time >= asiaStart && b.time < asiaEnd);
  const londonBars = clean.filter((b) => b.time >= londonStart && b.time < londonEnd);
  const preNyBars = clean.filter((b) => b.time >= preNyStart && b.time < preNyEnd);
  const nyBars = clean.filter((b) => b.time >= nyStart);

  const dayBars = clean.filter((b) => b.time >= asiaStart);
  const daySummary = summarizeRange(dayBars.length > 0 ? dayBars : clean);
  const sessionMid = daySummary ? roundPrice((daySummary.high + daySummary.low) / 2) : null;

  const h1Bars = aggregateCandles(clean, 'H1', { dstMode, asset });
  const prevH1 = h1Bars.length > 1 ? h1Bars[h1Bars.length - 2] : null;
  const prevH1Range = prevH1
    ? {
        high: prevH1.high,
        low: prevH1.low,
        startTime: prevH1.time,
        endTime: prevH1.time + 3600,
        barCount: 60,
      }
    : null;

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
    nyOpenTime,
    opHourLabel: asset === 'XAUUSD' ? (isWinter ? '19:00' : '18:00') : isWinter ? '20:00' : '19:00',
    asiaRange: summarizeRange(asiaBars),
    londonRange: summarizeRange(londonBars),
    preNyRange: summarizeRange(preNyBars),
    nyRange: summarizeRange(nyBars),
    prevH1Range,
    sessionMid,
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

export function evaluateKillzone(unixSec, { asset = 'US100', dstMode = 'summer' } = {}) {
  const cleanAsset = String(asset || 'US100').toUpperCase();
  const vn = toVnParts(unixSec);
  const totalMin = vn.totalMin;
  const isWinter = dstMode === 'winter';
  const wOff = isWinter ? 60 : 0;
  const isFuturesDeadZone = totalMin < 6 * 60;

  if (cleanAsset === 'XAUUSD') {
    const nyStart = 18 * 60 + wOff;
    const nyEnd = isWinter ? 24 * 60 - 1 : 23 * 60 + 30;
    if (totalMin >= nyStart && totalMin <= nyEnd) {
      return {
        inKillzone: true,
        tier: 'prime',
        points: 20,
        label: 'NY & 7H OP Gold Prime',
        isFuturesDeadZone: false,
      };
    }
    if (totalMin >= 6 * 60 && totalMin <= 10 * 60 + 30) {
      return {
        inKillzone: true,
        tier: 'prime',
        points: 18,
        label: 'Asia Magic Model 07H',
        isFuturesDeadZone: false,
      };
    }
    const ldnStart = 13 * 60 + wOff;
    const ldnEnd = 17 * 60 + wOff;
    if (totalMin >= ldnStart && totalMin <= ldnEnd) {
      return {
        inKillzone: true,
        tier: 'active',
        points: 16,
        label: 'London CR Gold',
        isFuturesDeadZone: false,
      };
    }
    return {
      inKillzone: false,
      tier: 'off',
      points: 0,
      label: 'Ngoài Killzone',
      isFuturesDeadZone,
    };
  }

  // US100 (NAS100) & SP500
  const nyPrimeStart = 20 * 60 + 30 + wOff;
  const nyPrimeEnd = isWinter ? 24 * 60 - 1 : 23 * 60 + 45;
  if (totalMin >= nyPrimeStart && totalMin <= nyPrimeEnd) {
    return {
      inKillzone: true,
      tier: 'prime',
      points: 20,
      label: 'NY Prime Killzone',
      isFuturesDeadZone: false,
    };
  }
  const preNyStart = 19 * 60 + wOff;
  if (totalMin >= preNyStart && totalMin < nyPrimeStart) {
    return {
      inKillzone: true,
      tier: 'active',
      points: 15,
      label: 'Pre-NY 7H OP / 19H CR',
      isFuturesDeadZone: false,
    };
  }
  const ldnStart = 13 * 60 + 30 + wOff;
  const ldnEnd = 16 * 60 + 30 + wOff;
  if (totalMin >= ldnStart && totalMin <= ldnEnd) {
    return {
      inKillzone: true,
      tier: 'active',
      points: 15,
      label: 'London CR Indices',
      isFuturesDeadZone: false,
    };
  }
  if (totalMin >= 6 * 60 && totalMin <= 9 * 60 + 30) {
    return {
      inKillzone: true,
      tier: 'active',
      points: 12,
      label: 'Asia 6H–7H CR',
      isFuturesDeadZone: false,
    };
  }

  return {
    inKillzone: false,
    tier: 'off',
    points: 0,
    label: 'Ngoài Killzone',
    isFuturesDeadZone,
  };
}

export function computeAtr(bars, period = 14, endIdx = null) {
  if (!Array.isArray(bars) || bars.length === 0) return 0;
  const last = endIdx === null ? bars.length - 1 : Math.min(bars.length - 1, Math.max(0, endIdx));
  if (last === 0) {
    return roundPrice(Math.max(0, Number(bars[0].high) - Number(bars[0].low)));
  }
  const start = Math.max(1, last - period + 1);
  let sumTr = 0;
  let count = 0;
  for (let i = start; i <= last; i++) {
    const cur = bars[i];
    const prev = bars[i - 1];
    const tr = Math.max(
      cur.high - cur.low,
      Math.abs(cur.high - prev.close),
      Math.abs(cur.low - prev.close)
    );
    if (Number.isFinite(tr)) {
      sumTr += tr;
      count += 1;
    }
  }
  return count > 0 ? roundPrice(sumTr / count) : 0;
}

export function evaluateCandleForce(bars, idx, direction, fvgs = []) {
  const curr = bars?.[idx];
  if (!curr) {
    return {
      closePos: 0.5,
      oppWickRatio: 0.5,
      bodyRatio: 0,
      strongFibo025: false,
      weakRejection: false,
      extremeRejection: false,
      vShapeDisplacement: false,
    };
  }
  const range = Math.max(1e-6, curr.high - curr.low);
  const body = Math.abs(curr.close - curr.open);
  const bodyRatio = body / range;
  const closePos =
    direction === 'Buy' ? (curr.close - curr.low) / range : (curr.high - curr.close) / range;
  const oppWickRatio = Math.max(0, 1 - closePos);

  const strongFibo025 = closePos >= 0.75 && bodyRatio >= 0.45;
  const weakRejection = oppWickRatio > 0.45;
  const extremeRejection = oppWickRatio > 0.5;

  const prevSlice = bars.slice(Math.max(0, idx - 6), idx);
  const avgBody =
    prevSlice.length > 0
      ? prevSlice.reduce((sum, b) => sum + Math.abs(b.close - b.open), 0) / prevSlice.length
      : body;

  const expectedFvgType = direction === 'Buy' ? 'bull' : 'bear';
  const expectedInvType = direction === 'Buy' ? 'bear' : 'bull';
  const hasMatchingFvgOrIfvg =
    Array.isArray(fvgs) &&
    fvgs.some(
      (g) =>
        (g.type === expectedFvgType && g.createdIdx === idx) ||
        (g.type === expectedInvType && g.inverted && g.invertedTime === curr.time)
    );

  const vShapeDisplacement = (avgBody > 0 && body >= avgBody * 1.15) || hasMatchingFvgOrIfvg;

  return {
    closePos: roundPrice(closePos, 3),
    oppWickRatio: roundPrice(oppWickRatio, 3),
    bodyRatio: roundPrice(bodyRatio, 3),
    strongFibo025,
    weakRejection,
    extremeRejection,
    vShapeDisplacement,
  };
}

function checkH1FvgTouch(h1Fvgs, direction, barTime, clusterLow, clusterHigh, buf) {
  if (!Array.isArray(h1Fvgs) || h1Fvgs.length === 0) return false;
  const expectedType = direction === 'Buy' ? 'bull' : 'bear';
  const zLow = clusterLow - buf;
  const zHigh = clusterHigh + buf;
  return h1Fvgs.some(
    (g) =>
      g &&
      !g.inverted &&
      g.type === expectedType &&
      Number(g.time) < barTime &&
      Number(g.bottom) <= zHigh &&
      Number(g.top) >= zLow
  );
}

function evaluateSignalQuality({
  asset,
  direction,
  timeframe,
  pattern,
  sweptMajorKeylevel,
  hasIfvg,
  op7hAligned,
  h1FvgMatched,
  discountAligned,
  smtMatched,
  candleForce,
  killzoneInfo,
  slPoints,
  atrPoints,
  warnings,
  alertConfig = {},
}) {
  const cleanAsset = String(asset || 'US100').toUpperCase();
  const bounds = ASSET_SL_BOUNDS[cleanAsset] || ASSET_SL_BOUNDS.US100;
  const focusAssets =
    Array.isArray(alertConfig.focusAssets) && alertConfig.focusAssets.length > 0
      ? alertConfig.focusAssets.map((a) => String(a).toUpperCase())
      : DEFAULT_FOCUS_ASSETS;
  const minQualityScore = Number.isFinite(Number(alertConfig.minQualityScore))
    ? Number(alertConfig.minQualityScore)
    : 80;
  const requireKillzone = alertConfig.requireKillzone !== false;
  const ignoreKillzoneForDemo = alertConfig.ignoreKillzoneForDemo === true;

  // 1. Liquidity (max 25)
  const isM5Op7hIfvg = timeframe === 'M5' && op7hAligned && hasIfvg;
  const liquidityScore = sweptMajorKeylevel ? 25 : isM5Op7hIfvg ? 22 : 10;

  // 2. Killzone (max 20)
  const effectiveInKillzone = ignoreKillzoneForDemo ? true : killzoneInfo.inKillzone;
  const effectiveKillzoneLabel = ignoreKillzoneForDemo
    ? 'Demo Prime Killzone (TEST)'
    : killzoneInfo.label;
  const killzoneScore = ignoreKillzoneForDemo ? 20 : killzoneInfo.points;

  // 3. Execution & Candle Force (max 20)
  let executionScore =
    /Cemented|CSD \+ iFVG/i.test(pattern) ? 10 : 7;
  if (candleForce.strongFibo025) executionScore += 6;
  if (candleForce.vShapeDisplacement) executionScore += 4;
  if (candleForce.weakRejection) executionScore = Math.max(0, executionScore - 10);
  executionScore = Math.min(20, executionScore);

  // 4. HTF Context (max 20)
  let htfContextScore = 0;
  if (op7hAligned) htfContextScore += 8;
  if (h1FvgMatched) htfContextScore += 8;
  if (discountAligned) htfContextScore += 4;
  htfContextScore = Math.min(20, htfContextScore);

  // 5. SMT & SL/ATR (max 15)
  let smtPart = 0;
  if (cleanAsset === 'US100' || cleanAsset === 'SP500') {
    if (smtMatched) smtPart = 10;
  } else if (cleanAsset === 'XAUUSD') {
    const hasGoldConfluence =
      sweptMajorKeylevel && (h1FvgMatched || hasIfvg || op7hAligned || candleForce.strongFibo025);
    if (hasGoldConfluence) smtPart = 10;
  }
  const slInIdealBounds =
    slPoints >= bounds.minPts &&
    slPoints <= bounds.idealMaxPts &&
    (atrPoints <= 0 || slPoints <= Math.max(bounds.idealMaxPts * 0.85, atrPoints * 3.5));
  const riskPart = slInIdealBounds ? 5 : 0;
  const smtAndRiskScore = Math.min(15, smtPart + riskPart);

  const rawTotal =
    liquidityScore + killzoneScore + executionScore + htfContextScore + smtAndRiskScore;
  const qualityScore = Math.max(0, Math.min(100, Math.round(rawTotal)));

  const isBlocked = Array.isArray(warnings) && warnings.length > 0;
  const hasMajorLiquiditySweep = Boolean(sweptMajorKeylevel || isM5Op7hIfvg);
  const slHealthy = slPoints <= bounds.idealMaxPts * 1.25;

  let grade = 'B';
  if (isBlocked) {
    grade = 'BLOCKED';
  } else if (
    qualityScore >= minQualityScore &&
    hasMajorLiquiditySweep &&
    (effectiveInKillzone || !requireKillzone) &&
    slHealthy
  ) {
    grade = 'A+';
  } else if (qualityScore >= 62) {
    grade = 'A';
  }

  let probabilityEstimate = 48;
  let probabilityLabel = 'Trung bình (<55%)';
  if (grade === 'BLOCKED') {
    probabilityEstimate = null;
    probabilityLabel = 'Bị lọc kỷ luật';
  } else if (grade === 'A+' && qualityScore >= 90) {
    probabilityEstimate = 78;
    probabilityLabel = 'Rất cao (~75–80%)';
  } else if (grade === 'A+') {
    probabilityEstimate = 72;
    probabilityLabel = 'Cao A+ (~70–75%)';
  } else if (grade === 'A') {
    probabilityEstimate = 60;
    probabilityLabel = 'Khá (~58–64%)';
  }

  return {
    grade,
    qualityScore,
    probabilityEstimate,
    probabilityLabel,
    killzoneLabel: effectiveKillzoneLabel,
    inKillzone: effectiveInKillzone,
    isFocusAsset: focusAssets.includes(cleanAsset),
    assetLabel: formatAssetDisplayName(cleanAsset),
    scoreBreakdown: {
      liquidity: liquidityScore,
      killzone: killzoneScore,
      execution: executionScore,
      htfContext: htfContextScore,
      smtAndRisk: smtAndRiskScore,
    },
  };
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
  const h1Bars = aggregateCandles(cleanM1, 'H1', { dstMode, asset });

  const levels = computeSessionLevels(cleanM1, { asset, dstMode });
  const chartFvgs = detectFVGs(chartCandles);
  const m4Fvgs = detectFVGs(m4Bars);
  const m5Fvgs = detectFVGs(m5Bars);
  const h1Fvgs = detectFVGs(h1Bars);

  const smt =
    asset === 'US100' || asset === 'SP500'
      ? detectSMTDivergence(cleanM1, peerM1Bars)
      : { state: 'none', summary: 'SMT áp dụng cho cặp US100 vs SP500', primarySwing: null, peerSwing: null };

  const enable2030Filter = alertConfig.enable2030Filter !== false;
  const enableFvgChainFilter = alertConfig.enableFvgChainFilter !== false;
  const enableCandleForceFilter = alertConfig.enableCandleForceFilter !== false;
  const enableSlVolatilityFilter = alertConfig.enableSlVolatilityFilter !== false;
  const requireKillzone = alertConfig.requireKillzone !== false;
  const ignoreKillzoneForDemo = alertConfig.ignoreKillzoneForDemo === true;
  const bounds = ASSET_SL_BOUNDS[asset] || ASSET_SL_BOUNDS.US100;
  const buf = getAssetBufferPoints(asset);

  const focusAssets =
    Array.isArray(alertConfig.focusAssets) && alertConfig.focusAssets.length > 0
      ? alertConfig.focusAssets.map((a) => String(a).toUpperCase())
      : DEFAULT_FOCUS_ASSETS;
  const minQualityScore = Number.isFinite(Number(alertConfig.minQualityScore))
    ? Number(alertConfig.minQualityScore)
    : 80;

  const detectedSignals = [];
  const rawMarkers = [];

  // Reference liquidity levels for sweeps
  const keyHighs = [
    levels.activeCr?.high,
    levels.asiaRange?.high,
    levels.londonRange?.high,
    levels.preNyRange?.high,
    levels.prev7hHigh,
    levels.prevH1Range?.high,
  ].filter((n) => Number.isFinite(n));

  const keyLows = [
    levels.activeCr?.low,
    levels.asiaRange?.low,
    levels.londonRange?.low,
    levels.preNyRange?.low,
    levels.prev7hLow,
    levels.prevH1Range?.low,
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
    const m4Atr = computeAtr(m4Bars, 14, i - 1);
    const kz = evaluateKillzone(curr.time, { asset, dstMode });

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
      const candleForce = evaluateCandleForce(m4Bars, i, 'Buy', m4Fvgs);
      const op7hAligned = Boolean(levels.op7h && clusterLow <= levels.op7h.price);
      const h1FvgMatched = checkH1FvgTouch(h1Fvgs, 'Buy', curr.time, clusterLow, clusterHigh, buf);
      const discountAligned = Boolean(levels.sessionMid && curr.close <= levels.sessionMid);
      const invBullM4 = m4Fvgs.some((g) => g.type === 'bear' && g.inverted && g.invertedTime === curr.time);

      const targets = buildSignalTargets({
        asset,
        direction: 'Buy',
        entryPrice: curr.close,
        clusterExtreme: clusterLow,
        confirmCandleExtreme: curr.low,
      });

      const warnings = [];
      const hasReplacementCr = Boolean(levels.crSecond && levels.crSecond.barCount >= 15);
      const blocksEarly2030 =
        levels.ny19hEarlySweep.triggered &&
        enable2030Filter &&
        ((Number.isFinite(levels.nyOpenTime) && curr.time < levels.nyOpenTime) || !hasReplacementCr);
      if (blocksEarly2030) {
        warnings.push(levels.ny19hEarlySweep.message);
      }
      if (opposingChain >= 2 && enableFvgChainFilter) {
        warnings.push(`Chuỗi ${opposingChain} FVG giảm dựng đứng ngược hướng trước điểm quét`);
      }
      if (enableCandleForceFilter && candleForce.extremeRejection) {
        warnings.push('Nến xác nhận rút râu ngược >50% (vi phạm lực nến Fibo 0.25)');
      }
      if (
        enableSlVolatilityFilter &&
        (targets.slPoints > bounds.hardMaxPts ||
          (m4Atr > 0 && targets.slPoints > bounds.idealMaxPts && targets.slPoints > m4Atr * 4.0))
      ) {
        warnings.push(`SL quá rộng (${targets.slPoints} pts) so với biên độ chuẩn — bỏ qua để giữ R:R`);
      }
      if (asset === 'US100' && kz.isFuturesDeadZone && !ignoreKillzoneForDemo && requireKillzone) {
        warnings.push('Sau mốc 00:00 VN cắt lệnh Quỹ Futures (ngoài phiên NAS100)');
      }

      const confluences = [pattern];
      if (sweptSessionLow) confluences.push('Sweep Keylevel Phiên / H1');
      else confluences.push('Sweep Đáy Cục Bộ');
      if (smtMatched) confluences.push('SMT Phân Kỳ Tăng');
      if (op7hAligned) confluences.push('Dưới Opening Price 7H');
      if (h1FvgMatched) confluences.push('Hợp lưu H1 FVG');
      if (candleForce.strongFibo025) confluences.push('Lực Nến Fibo 0.25');
      if (kz.inKillzone || ignoreKillzoneForDemo) {
        confluences.push(ignoreKillzoneForDemo ? 'Demo Prime Killzone (TEST)' : kz.label);
      }

      const evalRes = evaluateSignalQuality({
        asset,
        direction: 'Buy',
        timeframe: 'M4',
        pattern,
        sweptMajorKeylevel: sweptSessionLow,
        hasIfvg: invBullM4,
        op7hAligned,
        h1FvgMatched,
        discountAligned,
        smtMatched,
        candleForce,
        killzoneInfo: kz,
        slPoints: targets.slPoints,
        atrPoints: m4Atr,
        warnings,
        alertConfig,
      });

      const isBlocked = evalRes.grade === 'BLOCKED';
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
        grade: evalRes.grade,
        qualityScore: evalRes.qualityScore,
        probabilityEstimate: evalRes.probabilityEstimate,
        probabilityLabel: evalRes.probabilityLabel,
        killzoneLabel: evalRes.killzoneLabel,
        inKillzone: evalRes.inKillzone,
        isFocusAsset: evalRes.isFocusAsset,
        assetLabel: evalRes.assetLabel,
        scoreBreakdown: evalRes.scoreBreakdown,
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
        text: isBlocked ? `! ${pattern}` : `BUY ${evalRes.grade === 'A+' ? '⭐A+ ' : ''}${pattern}`,
      });
    }

    if ((sweptSessionHigh || sweptLocalHigh) && (isCementedSell || isEngulfSell)) {
      const pattern = isCementedSell ? 'Cemented High M4' : 'Engulfing Sell M4';
      const smtMatched = smt.state === 'bearish';
      const opposingChain = countOpposingFvgChain(m4Fvgs, 'Sell', i);
      const candleForce = evaluateCandleForce(m4Bars, i, 'Sell', m4Fvgs);
      const op7hAligned = Boolean(levels.op7h && clusterHigh >= levels.op7h.price);
      const h1FvgMatched = checkH1FvgTouch(h1Fvgs, 'Sell', curr.time, clusterLow, clusterHigh, buf);
      const discountAligned = Boolean(levels.sessionMid && curr.close >= levels.sessionMid);
      const invBearM4 = m4Fvgs.some((g) => g.type === 'bull' && g.inverted && g.invertedTime === curr.time);

      const targets = buildSignalTargets({
        asset,
        direction: 'Sell',
        entryPrice: curr.close,
        clusterExtreme: clusterHigh,
        confirmCandleExtreme: curr.high,
      });

      const warnings = [];
      const hasReplacementCr = Boolean(levels.crSecond && levels.crSecond.barCount >= 15);
      const blocksEarly2030 =
        levels.ny19hEarlySweep.triggered &&
        enable2030Filter &&
        ((Number.isFinite(levels.nyOpenTime) && curr.time < levels.nyOpenTime) || !hasReplacementCr);
      if (blocksEarly2030) {
        warnings.push(levels.ny19hEarlySweep.message);
      }
      if (opposingChain >= 2 && enableFvgChainFilter) {
        warnings.push(`Chuỗi ${opposingChain} FVG tăng dựng đứng ngược hướng trước điểm quét`);
      }
      if (enableCandleForceFilter && candleForce.extremeRejection) {
        warnings.push('Nến xác nhận rút râu ngược >50% (vi phạm lực nến Fibo 0.25)');
      }
      if (
        enableSlVolatilityFilter &&
        (targets.slPoints > bounds.hardMaxPts ||
          (m4Atr > 0 && targets.slPoints > bounds.idealMaxPts && targets.slPoints > m4Atr * 4.0))
      ) {
        warnings.push(`SL quá rộng (${targets.slPoints} pts) so với biên độ chuẩn — bỏ qua để giữ R:R`);
      }
      if (asset === 'US100' && kz.isFuturesDeadZone && !ignoreKillzoneForDemo && requireKillzone) {
        warnings.push('Sau mốc 00:00 VN cắt lệnh Quỹ Futures (ngoài phiên NAS100)');
      }

      const confluences = [pattern];
      if (sweptSessionHigh) confluences.push('Sweep Keylevel Phiên / H1');
      else confluences.push('Sweep Đỉnh Cục Bộ');
      if (smtMatched) confluences.push('SMT Phân Kỳ Giảm');
      if (op7hAligned) confluences.push('Trên Opening Price 7H');
      if (h1FvgMatched) confluences.push('Hợp lưu H1 FVG');
      if (candleForce.strongFibo025) confluences.push('Lực Nến Fibo 0.25');
      if (kz.inKillzone || ignoreKillzoneForDemo) {
        confluences.push(ignoreKillzoneForDemo ? 'Demo Prime Killzone (TEST)' : kz.label);
      }

      const evalRes = evaluateSignalQuality({
        asset,
        direction: 'Sell',
        timeframe: 'M4',
        pattern,
        sweptMajorKeylevel: sweptSessionHigh,
        hasIfvg: invBearM4,
        op7hAligned,
        h1FvgMatched,
        discountAligned,
        smtMatched,
        candleForce,
        killzoneInfo: kz,
        slPoints: targets.slPoints,
        atrPoints: m4Atr,
        warnings,
        alertConfig,
      });

      const isBlocked = evalRes.grade === 'BLOCKED';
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
        grade: evalRes.grade,
        qualityScore: evalRes.qualityScore,
        probabilityEstimate: evalRes.probabilityEstimate,
        probabilityLabel: evalRes.probabilityLabel,
        killzoneLabel: evalRes.killzoneLabel,
        inKillzone: evalRes.inKillzone,
        isFocusAsset: evalRes.isFocusAsset,
        assetLabel: evalRes.assetLabel,
        scoreBreakdown: evalRes.scoreBreakdown,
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
        text: isBlocked ? `! ${pattern}` : `SELL ${evalRes.grade === 'A+' ? '⭐A+ ' : ''}${pattern}`,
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
    const m5Atr = computeAtr(m5Bars, 14, i - 1);
    const kz = evaluateKillzone(curr.time, { asset, dstMode });

    const sweptSessionLowM5 = keyLows.some((lvl) => clusterLow <= lvl && curr.close > lvl);
    const sweptSessionHighM5 = keyHighs.some((lvl) => clusterHigh >= lvl && curr.close < lvl);

    if (bullCsd && (invBull || sweptSessionLowM5 || (levels.op7h && clusterLow <= levels.op7h.price))) {
      const pattern = invBull ? 'CSD + iFVG M5' : '7H OP Sweep + CSD';
      const opposingChain = countOpposingFvgChain(m5Fvgs, 'Buy', i);
      const candleForce = evaluateCandleForce(m5Bars, i, 'Buy', m5Fvgs);
      const op7hAligned = Boolean(levels.op7h && clusterLow <= levels.op7h.price);
      const h1FvgMatched = checkH1FvgTouch(h1Fvgs, 'Buy', curr.time, clusterLow, clusterHigh, buf);
      const discountAligned = Boolean(levels.sessionMid && curr.close <= levels.sessionMid);
      const smtMatched = smt.state === 'bullish';

      const targets = buildSignalTargets({
        asset,
        direction: 'Buy',
        entryPrice: curr.close,
        clusterExtreme: clusterLow,
        confirmCandleExtreme: curr.low,
      });

      const warnings = [];
      if (opposingChain >= 2 && enableFvgChainFilter) {
        warnings.push(`Chuỗi ${opposingChain} FVG giảm M5 ngược chiều`);
      }
      if (enableCandleForceFilter && candleForce.extremeRejection) {
        warnings.push('Nến xác nhận rút râu ngược >50% (vi phạm lực nến Fibo 0.25)');
      }
      if (
        enableSlVolatilityFilter &&
        (targets.slPoints > bounds.hardMaxPts ||
          (m5Atr > 0 && targets.slPoints > bounds.idealMaxPts && targets.slPoints > m5Atr * 4.0))
      ) {
        warnings.push(`SL quá rộng (${targets.slPoints} pts) so với biên độ chuẩn — bỏ qua để giữ R:R`);
      }
      if (asset === 'US100' && kz.isFuturesDeadZone && !ignoreKillzoneForDemo && requireKillzone) {
        warnings.push('Sau mốc 00:00 VN cắt lệnh Quỹ Futures (ngoài phiên NAS100)');
      }

      const confluences = ['CSD Đảo Chiều M5'];
      if (sweptSessionLowM5) confluences.push('Sweep Keylevel Phiên / H1');
      if (invBull) confluences.push('iFVG Tăng');
      if (op7hAligned) confluences.push('Tạo Râu Dưới 7H OP');
      if (h1FvgMatched) confluences.push('Hợp lưu H1 FVG');
      if (smtMatched) confluences.push('SMT Phân Kỳ Tăng');
      if (candleForce.strongFibo025) confluences.push('Lực Nến Fibo 0.25');
      if (kz.inKillzone || ignoreKillzoneForDemo) {
        confluences.push(ignoreKillzoneForDemo ? 'Demo Prime Killzone (TEST)' : kz.label);
      }

      const evalRes = evaluateSignalQuality({
        asset,
        direction: 'Buy',
        timeframe: 'M5',
        pattern,
        sweptMajorKeylevel: sweptSessionLowM5,
        hasIfvg: invBull,
        op7hAligned,
        h1FvgMatched,
        discountAligned,
        smtMatched,
        candleForce,
        killzoneInfo: kz,
        slPoints: targets.slPoints,
        atrPoints: m5Atr,
        warnings,
        alertConfig,
      });

      detectedSignals.push({
        id: `sig_${asset}_M5_Buy_${curr.time}`,
        asset,
        timeframe: 'M5',
        model: '7H CRT / CSD M5',
        pattern,
        direction: 'Buy',
        time: curr.time,
        timeLabel: formatVnTime(curr.time),
        ...targets,
        defaultRr: 2.0,
        grade: evalRes.grade,
        qualityScore: evalRes.qualityScore,
        probabilityEstimate: evalRes.probabilityEstimate,
        probabilityLabel: evalRes.probabilityLabel,
        killzoneLabel: evalRes.killzoneLabel,
        inKillzone: evalRes.inKillzone,
        isFocusAsset: evalRes.isFocusAsset,
        assetLabel: evalRes.assetLabel,
        scoreBreakdown: evalRes.scoreBreakdown,
        confluences,
        warnings,
        smtState: smt.state,
        sessionLabel: `7H OP ${levels.opHourLabel}`,
      });
      rawMarkers.push({
        time: getBucketTime(curr.time, timeframe, { dstMode, asset }),
        position: 'belowBar',
        color: evalRes.grade === 'BLOCKED' ? '#b45309' : '#1d4ed8',
        shape: 'circle',
        text: invBull ? 'CSD+iFVG' : 'CSD M5',
      });
    }

    if (bearCsd && (invBear || sweptSessionHighM5 || (levels.op7h && clusterHigh >= levels.op7h.price))) {
      const pattern = invBear ? 'CSD + iFVG M5' : '7H OP Sweep + CSD';
      const opposingChain = countOpposingFvgChain(m5Fvgs, 'Sell', i);
      const candleForce = evaluateCandleForce(m5Bars, i, 'Sell', m5Fvgs);
      const op7hAligned = Boolean(levels.op7h && clusterHigh >= levels.op7h.price);
      const h1FvgMatched = checkH1FvgTouch(h1Fvgs, 'Sell', curr.time, clusterLow, clusterHigh, buf);
      const discountAligned = Boolean(levels.sessionMid && curr.close >= levels.sessionMid);
      const smtMatched = smt.state === 'bearish';

      const targets = buildSignalTargets({
        asset,
        direction: 'Sell',
        entryPrice: curr.close,
        clusterExtreme: clusterHigh,
        confirmCandleExtreme: curr.high,
      });

      const warnings = [];
      if (opposingChain >= 2 && enableFvgChainFilter) {
        warnings.push(`Chuỗi ${opposingChain} FVG tăng M5 ngược chiều`);
      }
      if (enableCandleForceFilter && candleForce.extremeRejection) {
        warnings.push('Nến xác nhận rút râu ngược >50% (vi phạm lực nến Fibo 0.25)');
      }
      if (
        enableSlVolatilityFilter &&
        (targets.slPoints > bounds.hardMaxPts ||
          (m5Atr > 0 && targets.slPoints > bounds.idealMaxPts && targets.slPoints > m5Atr * 4.0))
      ) {
        warnings.push(`SL quá rộng (${targets.slPoints} pts) so với biên độ chuẩn — bỏ qua để giữ R:R`);
      }
      if (asset === 'US100' && kz.isFuturesDeadZone && !ignoreKillzoneForDemo && requireKillzone) {
        warnings.push('Sau mốc 00:00 VN cắt lệnh Quỹ Futures (ngoài phiên NAS100)');
      }

      const confluences = ['CSD Đảo Chiều M5'];
      if (sweptSessionHighM5) confluences.push('Sweep Keylevel Phiên / H1');
      if (invBear) confluences.push('iFVG Giảm');
      if (op7hAligned) confluences.push('Tạo Râu Trên 7H OP');
      if (h1FvgMatched) confluences.push('Hợp lưu H1 FVG');
      if (smtMatched) confluences.push('SMT Phân Kỳ Giảm');
      if (candleForce.strongFibo025) confluences.push('Lực Nến Fibo 0.25');
      if (kz.inKillzone || ignoreKillzoneForDemo) {
        confluences.push(ignoreKillzoneForDemo ? 'Demo Prime Killzone (TEST)' : kz.label);
      }

      const evalRes = evaluateSignalQuality({
        asset,
        direction: 'Sell',
        timeframe: 'M5',
        pattern,
        sweptMajorKeylevel: sweptSessionHighM5,
        hasIfvg: invBear,
        op7hAligned,
        h1FvgMatched,
        discountAligned,
        smtMatched,
        candleForce,
        killzoneInfo: kz,
        slPoints: targets.slPoints,
        atrPoints: m5Atr,
        warnings,
        alertConfig,
      });

      detectedSignals.push({
        id: `sig_${asset}_M5_Sell_${curr.time}`,
        asset,
        timeframe: 'M5',
        model: '7H CRT / CSD M5',
        pattern,
        direction: 'Sell',
        time: curr.time,
        timeLabel: formatVnTime(curr.time),
        ...targets,
        defaultRr: 2.0,
        grade: evalRes.grade,
        qualityScore: evalRes.qualityScore,
        probabilityEstimate: evalRes.probabilityEstimate,
        probabilityLabel: evalRes.probabilityLabel,
        killzoneLabel: evalRes.killzoneLabel,
        inKillzone: evalRes.inKillzone,
        isFocusAsset: evalRes.isFocusAsset,
        assetLabel: evalRes.assetLabel,
        scoreBreakdown: evalRes.scoreBreakdown,
        confluences,
        warnings,
        smtState: smt.state,
        sessionLabel: `7H OP ${levels.opHourLabel}`,
      });
      rawMarkers.push({
        time: getBucketTime(curr.time, timeframe, { dstMode, asset }),
        position: 'aboveBar',
        color: evalRes.grade === 'BLOCKED' ? '#b45309' : '#6d28d9',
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

  const refSec = lastBar ? lastBar.time : Math.floor(Date.now() / 1000);
  const vnNow = toVnParts(refSec);
  const nearFuturesCutoff = vnNow.hour === 23 && vnNow.minute >= 30;
  const currentKillzone = evaluateKillzone(refSec, { asset, dstMode });
  const atrPoints = computeAtr(m4Bars, 14, Math.max(0, m4ClosedCount - 1));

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
      killzoneLabel: currentKillzone.label,
      inKillzone: currentKillzone.inKillzone,
      killzoneTier: currentKillzone.tier,
      atrPoints,
      isFocusAsset: focusAssets.includes(String(asset || '').toUpperCase()),
      focusAssets,
      minQualityScore,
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
  direction = 'Buy',
} = {}) {
  const base = Number.isFinite(Number(anchorPrice)) && Number(anchorPrice) > 0
    ? Number(anchorPrice)
    : SIM_BASE_PRICES[asset] || 25140;
  const stepUnit = asset === 'US100' ? 3.8 : asset === 'SP500' ? 1.0 : 0.55;
  const isSell = direction === 'Sell';
  const sign = isSell ? -1 : 1; // +1 means final surge goes UP (Buy), -1 means final drop goes DOWN (Sell)
  const currentMin = Math.floor(nowSec / 60) * 60;
  const startSec = currentMin - (barsCount - 1) * 60;
  const bars = [];

  const anchor =
    base + (asset === 'US100' ? seedShift * 3 : asset === 'SP500' ? seedShift * 0.8 : seedShift * 0.4);

  // Build bounded range-bound candles up to distFromEnd = 13
  let price = anchor;
  const preCount = Math.max(0, barsCount - 13);
  for (let idx = 0; idx < preCount; idx++) {
    const t = startSec + idx * 60;
    const distFromEnd = barsCount - 1 - idx;
    const phase = (idx + seedShift) * 0.24;
    let target =
      anchor +
      Math.sin(phase) * stepUnit * 3.8 +
      Math.cos(phase * 0.47) * stepUnit * 2.2;

    if (asset === 'SP500' && !forceSignal && distFromEnd >= 74 && distFromEnd <= 86) {
      // SP500 leaves a slightly deeper extreme in prevWin so recent US100 sweep produces clean SMT divergence
      target = anchor - sign * stepUnit * 9.5;
    }

    const open = roundPrice(price);
    const close = roundPrice(target);
    const wickUp = Math.abs(Math.sin(idx * 1.7 + 1)) * stepUnit * 0.9 + stepUnit * 0.25;
    const wickDown = Math.abs(Math.cos(idx * 1.3 + 2)) * stepUnit * 0.9 + stepUnit * 0.25;
    bars.push({
      time: t,
      open,
      high: roundPrice(Math.max(open, close) + wickUp),
      low: roundPrice(Math.min(open, close) - wickDown),
      close,
      volume: 120 + (idx % 9) * 35,
    });
    price = close;
  }

  // Reference recent 90-bar extreme (covers prevH1 & active session range) so our sweep clears it cleanly
  const refWindow = bars.slice(-110);
  const refHigh = refWindow.length ? Math.max(...refWindow.map((b) => b.high)) : anchor + stepUnit * 6;
  const refLow = refWindow.length ? Math.min(...refWindow.map((b) => b.low)) : anchor - stepUnit * 6;

  for (let idx = preCount; idx < barsCount; idx++) {
    const t = startSec + idx * 60;
    const distFromEnd = barsCount - 1 - idx;
    const isPeerMuted = asset === 'SP500' && !forceSignal;

    let open = roundPrice(price);
    let close = open;
    let wickUp = stepUnit * 0.35;
    let wickDown = stepUnit * 0.35;

    if (isPeerMuted) {
      close = roundPrice(anchor + sign * (Math.sin(idx) * stepUnit * 1.2 + stepUnit * 1.5));
    } else if (distFromEnd >= 9 && distFromEnd <= 12) {
      // Approach keylevel smoothly without creating opposing FVG chain
      const stepProgress = (13 - distFromEnd) / 4;
      const goal = isSell
        ? refHigh - stepUnit * 0.8 + stepUnit * 0.4 * stepProgress
        : refLow + stepUnit * 0.8 - stepUnit * 0.4 * stepProgress;
      close = roundPrice(open + (goal - open) * 0.65);
    } else if (distFromEnd >= 6 && distFromEnd <= 8) {
      // Clean liquidity sweep strictly beyond refHigh/refLow
      const sweepLevel = isSell ? refHigh + stepUnit * 2.2 : refLow - stepUnit * 2.2;
      if (distFromEnd === 7) {
        close = roundPrice(isSell ? refHigh + stepUnit * 1.0 : refLow - stepUnit * 1.0);
        if (isSell) wickUp = Math.max(stepUnit * 1.2, sweepLevel - Math.max(open, close));
        else wickDown = Math.max(stepUnit * 1.2, Math.min(open, close) - sweepLevel);
      } else if (distFromEnd === 8) {
        close = roundPrice(isSell ? refHigh + stepUnit * 0.6 : refLow - stepUnit * 0.6);
      } else {
        close = roundPrice(isSell ? refHigh - stepUnit * 0.6 : refLow + stepUnit * 0.6);
      }
    } else if (distFromEnd >= 1 && distFromEnd <= 5) {
      // Strong Cemented Low/High M4 displacement returning ~40-55% inside range (well inside opp side -> no counter SMT)
      const stepFrac = (6 - distFromEnd) / 5;
      const goal = isSell
        ? refHigh - stepUnit * (1.2 + 4.8 * stepFrac)
        : refLow + stepUnit * (1.2 + 4.8 * stepFrac);
      close = roundPrice(goal);
      if (isSell) {
        wickUp = stepUnit * 0.18;
        wickDown = stepUnit * 0.12;
      } else {
        wickUp = stepUnit * 0.12;
        wickDown = stepUnit * 0.18;
      }
    } else {
      close = roundPrice(open + sign * stepUnit * 0.45);
      if (isSell) wickDown = stepUnit * 0.12;
      else wickUp = stepUnit * 0.12;
    }

    bars.push({
      time: t,
      open,
      high: roundPrice(Math.max(open, close) + wickUp),
      low: roundPrice(Math.min(open, close) - wickDown),
      close,
      volume: 140 + (idx % 9) * 35,
    });
    price = close;
  }

  return bars;
}
