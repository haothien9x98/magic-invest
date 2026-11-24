/**
 * Position Size, Prop-Firm Risk & Fibo 0.25 Lab (#view-calculator)
 * - Card A: Lot / Contract / Micro-Contract Position Size, R:R Targets, Nasdaq 100pt Benchmark (KN #2), Prop Firm Drawdown %
 * - Card B: Weekly 3 Win / 2 Loss-BE Probability Simulator (KN #4 & 7H CRT)
 * - Card C: Interactive Fibonacci 0.25 Candle Strength & Reversal Lab (KN #12) with live SVG candlestick chart
 */

const INSTRUMENT_PRESETS = [
  {
    id: 'US100_MNQ',
    asset: 'US100',
    label: 'US100 — Micro Nasdaq (MNQ · $2/pt)',
    shortLabel: 'US100 MNQ ($2/pt)',
    pointValue: 2,
    unitName: 'hợp đồng MNQ',
    isFutures: true,
    entry: 24898.64,
    sl: 24868.30,
    decimals: 2,
  },
  {
    id: 'US100_NQ',
    asset: 'US100',
    label: 'US100 — E-mini Nasdaq (NQ · $20/pt)',
    shortLabel: 'US100 NQ ($20/pt)',
    pointValue: 20,
    unitName: 'hợp đồng NQ',
    isFutures: true,
    entry: 24898.64,
    sl: 24868.30,
    decimals: 2,
  },
  {
    id: 'US100_CFD',
    asset: 'US100',
    label: 'US100 — CFD ($1/pt/lot)',
    shortLabel: 'US100 CFD ($1/pt)',
    pointValue: 1,
    unitName: 'Lot CFD',
    isFutures: false,
    entry: 24898.64,
    sl: 24868.30,
    decimals: 2,
  },
  {
    id: 'SP500_MES',
    asset: 'SP500',
    label: 'SP500 — Micro S&P (MES · $5/pt)',
    shortLabel: 'SP500 MES ($5/pt)',
    pointValue: 5,
    unitName: 'hợp đồng MES',
    isFutures: true,
    entry: 6815.00,
    sl: 6805.00,
    decimals: 2,
  },
  {
    id: 'SP500_ES',
    asset: 'SP500',
    label: 'SP500 — E-mini S&P (ES · $50/pt)',
    shortLabel: 'SP500 ES ($50/pt)',
    pointValue: 50,
    unitName: 'hợp đồng ES',
    isFutures: true,
    entry: 6815.00,
    sl: 6805.00,
    decimals: 2,
  },
  {
    id: 'XAUUSD_STD',
    asset: 'XAUUSD',
    label: 'XAUUSD — Gold Spot ($100/oz/lot)',
    shortLabel: 'XAUUSD ($100/pt/lot)',
    pointValue: 100,
    unitName: 'Lot (100 oz)',
    isFutures: false,
    entry: 4571.78,
    sl: 4562.27,
    decimals: 2,
  },
  {
    id: 'US30_CFD',
    asset: 'US30',
    label: 'US30 — Dow Jones CFD ($1/pt/lot)',
    shortLabel: 'US30 CFD ($1/pt)',
    pointValue: 1,
    unitName: 'Lot CFD',
    isFutures: false,
    entry: 42520.00,
    sl: 42470.00,
    decimals: 2,
  },
];

const MODEL_RR_PRESETS = [
  { id: 'cr', label: 'CR / Magic Model (1.5R)', rr: 1.5, modelName: '19H-20H CR Model' },
  { id: 'crt', label: '7H CRT Swing (2.0R)', rr: 2.0, modelName: '7H CRT Swing' },
  { id: 'h1', label: 'H1 Strategy (1.0R)', rr: 1.0, modelName: 'H1 Strategy' },
  { id: 'custom', label: 'Mở rộng / PB (3.0R)', rr: 3.0, modelName: 'CSD & PB' },
];

const FIBO_PRESETS = [
  {
    id: 'bull_strong',
    label: '1 Nến Tăng Khỏe (>0.25)',
    mode: 'single',
    c1: { open: 24910, high: 25000, low: 24900, close: 24988 },
    c2: { open: 24988, high: 25020, low: 24980, close: 25015 },
  },
  {
    id: 'bull_weak',
    label: '1 Nến Tăng Yếu (<0.25)',
    mode: 'single',
    c1: { open: 24910, high: 25000, low: 24900, close: 24955 },
    c2: { open: 24955, high: 24970, low: 24920, close: 24930 },
  },
  {
    id: 'pair_bear_rev',
    label: 'Cặp 2 Nến Đảo Chiều Giảm',
    mode: 'pair',
    c1: { open: 24915, high: 25005, low: 24900, close: 24995 },
    c2: { open: 24995, high: 25010, low: 24945, close: 24955 },
  },
  {
    id: 'pair_bull_rev',
    label: 'Cặp 2 Nến Đảo Chiều Tăng',
    mode: 'pair',
    c1: { open: 24990, high: 25000, low: 24905, close: 24912 },
    c2: { open: 24912, high: 24965, low: 24895, close: 24958 },
  },
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtNum(n, digits = 2) {
  if (!Number.isFinite(n)) return '0';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function fmtSignedUsd(n) {
  if (!Number.isFinite(n)) return '$0';
  const sign = n > 0 ? '+' : n < 0 ? '-' : '';
  return `${sign}$${Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

function injectCalcStyles() {
  if (document.getElementById('calc-module-styles')) return;
  const style = document.createElement('style');
  style.id = 'calc-module-styles';
  style.textContent = `
    .calc-tabs-control {
      flex-wrap: wrap;
      max-width: 100%;
    }
    .calc-tabs-control .seg-btn {
      white-space: nowrap;
    }
    .calc-form-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .calc-weekly-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 84px), 1fr));
      gap: 8px;
    }
    #calc-card-outputs .data-table th,
    #calc-card-outputs .data-table td {
      padding: 8px 9px;
      font-size: 12.5px;
    }
    @media (max-width: 639px) {
      .calc-form-2 {
        grid-template-columns: minmax(0, 1fr);
      }
      .calc-tabs-control {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        width: 100%;
      }
      #calc-card-outputs .data-table th,
      #calc-card-outputs .data-table td {
        padding: 7px 6px;
        font-size: 11.5px;
      }
    }
  `;
  document.head.appendChild(style);
}

export function initCalculator(container, ctx) {
  injectCalcStyles();
  const settings = ctx.getSettings();

  const state = {
    activeTab: 'all', // 'all' | 'position' | 'simulator' | 'fibo'
    // Card A: Position Size
    presetId: 'US100_MNQ',
    asset: 'US100',
    pointValue: 2,
    unitName: 'hợp đồng MNQ',
    isFutures: true,
    balance: Number(settings.accountBalance) || 100000,
    riskInputMode: 'usd', // 'usd' | 'pct'
    riskUsd: Number(settings.riskPerTradeUsd) || 500,
    riskPct: Number(settings.riskPct) || 0.5,
    dailyLimitPct: 5,
    maxDdPct: 10,
    direction: 'Buy',
    modelRrId: 'crt',
    slInputMode: 'price', // 'price' | 'points'
    entryPrice: 24898.64,
    slPrice: 24868.30,
    slPointsManual: 30.34,
    // Card B: Weekly Simulator
    simRiskUsd: Number(settings.riskPerTradeUsd) || 500,
    simAvgWinR: 2.0,
    simWinDays: 3,
    simLossDays: 2,
    // Card C: Fibo 0.25 Lab
    fiboMode: 'single', // 'single' | 'pair'
    c1: { open: 24910, high: 25000, low: 24900, close: 24988 },
    c2: { open: 24988, high: 25020, low: 24945, close: 24955 },
  };

  function computePosition() {
    const balance = Math.max(1, Number(state.balance) || 100000);
    const pointValue = Math.max(0.01, Number(state.pointValue) || 1);
    const riskUsd =
      state.riskInputMode === 'pct'
        ? (balance * Math.max(0, Number(state.riskPct) || 0)) / 100
        : Math.max(0, Number(state.riskUsd) || 0);
    const riskPct = (riskUsd / balance) * 100;

    const entry = Number(state.entryPrice) || 0;
    const sl = Number(state.slPrice) || 0;
    const slPoints =
      state.slInputMode === 'points'
        ? Math.max(0.01, Number(state.slPointsManual) || 0.01)
        : Math.max(0.01, Math.abs(entry - sl));

    const effectiveSlPrice =
      state.slInputMode === 'points'
        ? state.direction === 'Buy'
          ? entry - slPoints
          : entry + slPoints
        : sl;

    const dirSign = state.direction === 'Buy' ? 1 : -1;
    const slDirectionMismatch =
      state.slInputMode === 'price' &&
      ((state.direction === 'Buy' && sl >= entry) || (state.direction === 'Sell' && sl <= entry));

    const riskPerOneUnit = slPoints * pointValue;
    const exactSize = riskPerOneUnit > 0 ? riskUsd / riskPerOneUnit : 0;
    const roundedSize = state.isFutures ? Math.max(1, Math.round(exactSize)) : Math.floor(exactSize * 100) / 100;
    const actualRiskAtRounded = roundedSize * riskPerOneUnit;

    const targets = [1, 1.5, 2, 3].map((r) => ({
      r,
      price: entry + dirSign * slPoints * r,
      points: slPoints * r,
      profitUsd: riskUsd * r,
    }));

    const nasdaq100R = slPoints > 0 ? 100 / slPoints : 0;
    const nasdaq100Usd = nasdaq100R * riskUsd;
    const selectedPreset = MODEL_RR_PRESETS.find((m) => m.id === state.modelRrId) || MODEL_RR_PRESETS[1];
    const selectedTargetPts = slPoints * selectedPreset.rr;

    const dailyLimitUsd = (balance * state.dailyLimitPct) / 100;
    const maxDdUsd = (balance * state.maxDdPct) / 100;
    const pctOfDailyLimit = dailyLimitUsd > 0 ? (riskUsd / dailyLimitUsd) * 100 : 0;
    const pctOfMaxDd = maxDdUsd > 0 ? (riskUsd / maxDdUsd) * 100 : 0;
    const lossesToBlowMaxDd = riskUsd > 0 ? Math.floor(maxDdUsd / riskUsd) : 0;

    return {
      balance,
      pointValue,
      riskUsd,
      riskPct,
      entry,
      effectiveSlPrice,
      slPoints,
      slDirectionMismatch,
      exactSize,
      roundedSize,
      actualRiskAtRounded,
      targets,
      nasdaq100R,
      nasdaq100Usd,
      selectedPreset,
      selectedTargetPts,
      dailyLimitUsd,
      maxDdUsd,
      pctOfDailyLimit,
      pctOfMaxDd,
      lossesToBlowMaxDd,
    };
  }

  function computeSimulator() {
    const winDays = Math.max(0, Math.min(5, Math.round(state.simWinDays)));
    const maxLosses = 5 - winDays;
    const lossDays = Math.max(0, Math.min(maxLosses, Math.round(state.simLossDays)));
    const beDays = 5 - winDays - lossDays;

    const risk = Math.max(0, Number(state.simRiskUsd) || 0);
    const avgWinR = Math.max(0.5, Number(state.simAvgWinR) || 2);

    const winR = winDays * avgWinR;
    const lossR = lossDays * -1;
    const weeklyR = winR + lossR;
    const weeklyUsd = weeklyR * risk;
    const monthlyUsd = weeklyUsd * 4;
    const monthlyR = weeklyR * 4;
    const vndMillion = (weeklyUsd * 25333) / 1000000;

    const days = [];
    let cumR = 0;
    const labels = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6'];
    for (let i = 0; i < 5; i += 1) {
      let type = 'BE';
      let dayR = 0;
      if (i < winDays) {
        type = 'Win';
        dayR = avgWinR;
      } else if (i < winDays + lossDays) {
        type = 'Loss';
        dayR = -1;
      }
      cumR += dayR;
      days.push({
        label: labels[i],
        type,
        dayR,
        dayUsd: dayR * risk,
        cumR,
        cumUsd: cumR * risk,
      });
    }

    return { winDays, lossDays, beDays, risk, avgWinR, weeklyR, weeklyUsd, monthlyUsd, monthlyR, vndMillion, days };
  }

  function computeFibo() {
    const normalizeCandle = (raw) => {
      const open = Number(raw.open) || 0;
      const close = Number(raw.close) || 0;
      const high = Math.max(Number(raw.high) || 0, open, close);
      const low = Math.min(Number(raw.low) || 0, open, close);
      return { open, high, low, close, bullish: close >= open };
    };

    const c1 = normalizeCandle(state.c1);
    const c2 = normalizeCandle(state.c2);

    if (state.fiboMode === 'single') {
      const range = Math.max(0.0001, c1.high - c1.low);
      if (c1.bullish) {
        // Fibo 1 = Low, Fibo 0 = High; threshold 0.25 from High = High - 0.25 * range
        const fib0 = c1.high;
        const fib1 = c1.low;
        const fib025 = c1.high - 0.25 * range;
        const fib050 = c1.low + 0.5 * range;
        const wickPct = ((c1.high - c1.close) / range) * 100;
        const isStrong = c1.close >= fib025;
        return {
          mode: 'single',
          c1,
          c2,
          fib0,
          fib1,
          fib025,
          fib050,
          wickPct,
          isStrong,
          badgeText: isStrong ? 'LỰC TĂNG KHỎE (> 0.25)' : 'LỰC TĂNG SUY YẾU (< 0.25)',
          badgeClass: isStrong ? 'badge-win' : 'badge-amber',
          explanation: isStrong
            ? `Nến tăng đóng cửa (${fmtNum(c1.close)}) vượt mốc Fibo 0.25 (${fmtNum(fib025)}). Râu trên chỉ chiếm ${wickPct.toFixed(1)}% (<25%) → Xác suất nến sau tiếp diễn TĂNG cao.`
            : `Nến tăng đóng cửa (${fmtNum(c1.close)}) tụt dưới mốc Fibo 0.25 (${fmtNum(fib025)}). Râu trên bị từ chối ${wickPct.toFixed(1)}% (>25%) → Lực tăng đã suy yếu.`,
        };
      }
      // Bearish single candle: Fibo 1 = High, Fibo 0 = Low; threshold 0.25 from Low = Low + 0.25 * range
      const fib0 = c1.low;
      const fib1 = c1.high;
      const fib025 = c1.low + 0.25 * range;
      const fib050 = c1.low + 0.5 * range;
      const wickPct = ((c1.close - c1.low) / range) * 100;
      const isStrong = c1.close <= fib025;
      return {
        mode: 'single',
        c1,
        c2,
        fib0,
        fib1,
        fib025,
        fib050,
        wickPct,
        isStrong,
        badgeText: isStrong ? 'LỰC GIẢM KHỎE (< 0.25)' : 'LỰC GIẢM SUY YẾU (> 0.25)',
        badgeClass: isStrong ? 'badge-loss' : 'badge-amber',
        explanation: isStrong
          ? `Nến giảm đóng cửa (${fmtNum(c1.close)}) giữ dưới mốc Fibo 0.25 (${fmtNum(fib025)}). Râu dưới chỉ chiếm ${wickPct.toFixed(1)}% (<25%) → Xác suất nến sau tiếp diễn GIẢM cao.`
          : `Nến giảm rút chân đóng cửa (${fmtNum(c1.close)}) vượt lên trên Fibo 0.25 (${fmtNum(fib025)}). Râu dưới chiếm ${wickPct.toFixed(1)}% (>25%) → Lực giảm không còn mạnh.`,
      };
    }

    // Mode 'pair': 2-candle reversal per KN #12 Part B
    if (c1.bullish) {
      // Previous bullish: Fibo 1 = C1 Low, Fibo 0 = C1 Close
      const fib1 = c1.low;
      const fib0 = c1.close;
      const span = Math.max(0.0001, c1.close - c1.low);
      const fib025 = c1.close - 0.25 * span;
      const fib050 = c1.low + 0.5 * span;
      const isReversal = !c2.bullish && c2.close <= fib025;
      return {
        mode: 'pair',
        c1,
        c2,
        fib0,
        fib1,
        fib025,
        fib050,
        isReversal,
        badgeText: isReversal ? 'XÁC SUẤT ĐẢO CHIỀU GIẢM' : 'CHƯA XÁC NHẬN ĐẢO CHIỀU',
        badgeClass: isReversal ? 'badge-loss' : 'badge-neutral',
        explanation: isReversal
          ? `Kéo Fibo từ Đáy Nến 1 (${fmtNum(fib1)}) lên Đóng cửa Nến 1 (${fmtNum(fib0)}). Nến 2 giảm đóng (${fmtNum(c2.close)}) xuyên dưới mốc 0.25 (${fmtNum(fib025)}) → Xác suất đảo chiều GIẢM cao (sweep hoặc không đều hợp lệ).`
          : `Nến 2 đóng cửa (${fmtNum(c2.close)}) chưa đóng xuyên xuống dưới mốc 0.25 (${fmtNum(fib025)}) của Nến 1 tăng → Chưa đủ tín hiệu đảo chiều giảm.`,
      };
    }

    // Previous bearish: Fibo 1 = C1 High, Fibo 0 = C1 Close
    const fib1 = c1.high;
    const fib0 = c1.close;
    const span = Math.max(0.0001, c1.high - c1.close);
    const fib025 = c1.close + 0.25 * span;
    const fib050 = c1.close + 0.5 * span;
    const isReversal = c2.bullish && c2.close >= fib025;
    return {
      mode: 'pair',
      c1,
      c2,
      fib0,
      fib1,
      fib025,
      fib050,
      isReversal,
      badgeText: isReversal ? 'XÁC SUẤT ĐẢO CHIỀU TĂNG' : 'CHƯA XÁC NHẬN ĐẢO CHIỀU',
      badgeClass: isReversal ? 'badge-win' : 'badge-neutral',
      explanation: isReversal
        ? `Kéo Fibo từ Đỉnh Nến 1 (${fmtNum(fib1)}) xuống Đóng cửa Nến 1 (${fmtNum(fib0)}). Nến 2 tăng đóng (${fmtNum(c2.close)}) vượt lên trên mốc 0.25 (${fmtNum(fib025)}) → Xác suất đảo chiều TĂNG cao.`
        : `Nến 2 đóng cửa (${fmtNum(c2.close)}) chưa đóng vượt lên trên mốc 0.25 (${fmtNum(fib025)}) của Nến 1 giảm → Chưa đủ tín hiệu đảo chiều tăng.`,
    };
  }

  function renderFiboSvg(fibo) {
    const prices = [fibo.c1.high, fibo.c1.low, fibo.fib0, fibo.fib1, fibo.fib025];
    if (fibo.mode === 'pair') {
      prices.push(fibo.c2.high, fibo.c2.low);
    }
    const rawMin = Math.min(...prices);
    const rawMax = Math.max(...prices);
    const pad = Math.max(5, (rawMax - rawMin) * 0.16);
    const minP = rawMin - pad;
    const maxP = rawMax + pad;
    const span = Math.max(0.0001, maxP - minP);

    const W = 540;
    const H = 270;
    const topY = 22;
    const botY = 242;
    const chartH = botY - topY;
    const lineX1 = 20;
    const lineX2 = 365;
    const labelX = 374;
    const yOf = (p) => topY + ((maxP - p) / span) * chartH;

    const drawCandle = (c, cx, width, label) => {
      const yHigh = yOf(c.high);
      const yLow = yOf(c.low);
      const yOpen = yOf(c.open);
      const yClose = yOf(c.close);
      const bodyTop = Math.min(yOpen, yClose);
      const bodyH = Math.max(4, Math.abs(yClose - yOpen));
      const fill = c.bullish ? 'var(--accent-emerald)' : 'var(--accent-rose)';
      return `
        <line x1="${cx}" y1="${yHigh.toFixed(1)}" x2="${cx}" y2="${yLow.toFixed(1)}" stroke="${fill}" stroke-width="2.5" />
        <rect x="${cx - width / 2}" y="${bodyTop.toFixed(1)}" width="${width}" height="${bodyH.toFixed(1)}" rx="3" fill="${fill}" fill-opacity="0.9" stroke="${fill}" stroke-width="1" />
        <circle cx="${cx + width / 2 + 6}" cy="${yClose.toFixed(1)}" r="3.8" fill="var(--text-primary)" stroke="var(--bg-code)" stroke-width="1.4" />
        <text x="${cx}" y="${H - 6}" text-anchor="middle" fill="var(--text-secondary)" font-size="11.5" font-weight="600">${label}</text>
      `;
    };

    const y0 = yOf(fibo.fib0);
    const y025 = yOf(fibo.fib025);
    const y050 = yOf(fibo.fib050);
    const y1 = yOf(fibo.fib1);

    // Prevent label overlap if prices are very tight
    const labelSpecs = [
      { key: '0', y: y0, ly: y0 },
      { key: '025', y: y025, ly: y025 },
      { key: '050', y: y050, ly: y050 },
      { key: '1', y: y1, ly: y1 },
    ].sort((a, b) => a.y - b.y);
    for (let i = 1; i < labelSpecs.length; i += 1) {
      if (labelSpecs[i].ly - labelSpecs[i - 1].ly < 15) {
        labelSpecs[i].ly = labelSpecs[i - 1].ly + 15;
      }
    }
    const labelY = Object.fromEntries(labelSpecs.map((s) => [s.key, Math.min(botY - 2, s.ly)]));

    const bandTop = Math.min(y0, y025);
    const bandH = Math.abs(y025 - y0);

    return `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ đo lực nến Fibonacci 0.25" class="chart-svg" style="max-height:280px;background:var(--bg-code);border-radius:var(--radius-sm);border:1px solid var(--border-subtle);">
        <title>Biểu đồ lực nến Fibonacci 0.25 (${escapeHtml(fibo.badgeText)})</title>
        <!-- Strong Zone Band (0 -> 0.25) -->
        <rect x="${lineX1}" y="${bandTop.toFixed(1)}" width="${lineX2 - lineX1}" height="${bandH.toFixed(1)}" fill="var(--accent-cyan)" fill-opacity="0.11" />

        <!-- Fibo Level Lines -->
        <line x1="${lineX1}" y1="${y1.toFixed(1)}" x2="${lineX2}" y2="${y1.toFixed(1)}" stroke="var(--text-muted)" stroke-width="1.1" stroke-dasharray="4 3" />
        <text x="${labelX}" y="${(labelY['1'] + 4).toFixed(1)}" fill="var(--text-secondary)" font-size="11.5" font-weight="600" font-family="var(--font-mono)">1.00 · ${fmtNum(fibo.fib1)}</text>

        <line x1="${lineX1}" y1="${y050.toFixed(1)}" x2="${lineX2}" y2="${y050.toFixed(1)}" stroke="var(--text-muted)" stroke-width="1" stroke-dasharray="2 4" opacity="0.7" />
        <text x="${labelX}" y="${(labelY['050'] + 4).toFixed(1)}" fill="var(--text-secondary)" font-size="11" font-family="var(--font-mono)">0.50 · ${fmtNum(fibo.fib050)}</text>

        <line x1="${lineX1}" y1="${y025.toFixed(1)}" x2="${lineX2}" y2="${y025.toFixed(1)}" stroke="var(--accent-amber)" stroke-width="2" stroke-dasharray="6 3" />
        <text x="${labelX}" y="${(labelY['025'] + 4).toFixed(1)}" fill="var(--accent-amber)" font-size="12" font-weight="700" font-family="var(--font-mono)">0.25 · ${fmtNum(fibo.fib025)}</text>

        <line x1="${lineX1}" y1="${y0.toFixed(1)}" x2="${lineX2}" y2="${y0.toFixed(1)}" stroke="var(--accent-cyan)" stroke-width="1.4" stroke-dasharray="4 3" />
        <text x="${labelX}" y="${(labelY['0'] + 4).toFixed(1)}" fill="var(--accent-cyan)" font-size="11.5" font-weight="600" font-family="var(--font-mono)">0.00 · ${fmtNum(fibo.fib0)}</text>

        <!-- Candlesticks -->
        ${
          fibo.mode === 'single'
            ? drawCandle(fibo.c1, 192, 46, 'Nến 1 (Đo lực đơn)')
            : `${drawCandle(fibo.c1, 132, 42, 'Nến 1 (Gốc Fibo)')}${drawCandle(fibo.c2, 252, 42, 'Nến 2 (Xác nhận)')}`
        }
      </svg>
    `;
  }

  function renderPositionOutputsHtml(pos) {
    return `
      <div class="stack-md" id="calc-card-outputs" style="min-width:0;">
        <div class="calc-kpi-3">
          <div class="kpi-card">
            <span class="kpi-label">Khối lượng chuẩn</span>
            <span class="kpi-value text-cyan" id="calc-out-size">${fmtNum(pos.exactSize, 2)}</span>
            <span class="kpi-sub">${escapeHtml(state.unitName)} · ${state.isFutures ? `Làm tròn ${pos.roundedSize} HĐ ($${fmtNum(pos.actualRiskAtRounded)})` : `Lot CFD/FX`}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Rủi ro (1R)</span>
            <span class="kpi-value text-amber" id="calc-out-risk">$${fmtNum(pos.riskUsd)}</span>
            <span class="kpi-sub">${pos.riskPct.toFixed(2)}% vốn ($${pos.balance.toLocaleString('en-US')})</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Khoảng cách SL</span>
            <span class="kpi-value" id="calc-out-slpts">${fmtNum(pos.slPoints)} pts</span>
            <span class="kpi-sub">$${fmtNum(pos.pointValue)}/pt · SL giá ${fmtNum(pos.effectiveSlPrice)}</span>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mục tiêu</th>
                <th class="num">Giá TP</th>
                <th class="num">Biên độ</th>
                <th class="num">Lợi nhuận</th>
              </tr>
            </thead>
            <tbody>
              ${pos.targets
                .map(
                  (t) => `
                <tr ${Math.abs(t.r - pos.selectedPreset.rr) < 0.01 ? 'style="background:var(--accent-cyan-soft);"' : ''}>
                  <td><strong>${t.r}R</strong> ${Math.abs(t.r - pos.selectedPreset.rr) < 0.01 ? '<span class="badge badge-cyan">Chuẩn</span>' : ''}</td>
                  <td class="num fw-600">${fmtNum(t.price)}</td>
                  <td class="num">${fmtNum(t.points)} pts</td>
                  <td class="num text-win fw-700">+$${fmtNum(t.profitUsd)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>

        <div class="grid-2">
          <div class="alert alert-info" style="flex-direction:column;gap:4px;">
            <strong>⚡ Benchmark 100 Point Nasdaq (KN #2)</strong>
            <span class="text-sm">
              Tại SL <strong>${fmtNum(pos.slPoints)} pts</strong>, chạy đủ <strong>100 point</strong> =
              <strong class="mono text-cyan">${pos.nasdaq100R.toFixed(2)}R</strong> (<strong>+$${fmtNum(pos.nasdaq100Usd)}</strong>).
            </span>
            <span class="text-xs text-secondary">
              TP ${pos.selectedPreset.rr}R cần ${fmtNum(pos.selectedTargetPts)} pts ${pos.selectedTargetPts <= 100 ? '✅ Nằm gọn trong ngưỡng 100 pt dễ TP!' : '⚠️ Vượt 100 pt — cân nhắc kéo BE sớm.'}
            </span>
          </div>
          <div class="alert alert-warning" style="flex-direction:column;gap:4px;">
            <strong>🛡️ Tác động Quỹ Prop Firm</strong>
            <span class="text-sm">
              1R chiếm <strong class="mono">${pos.pctOfDailyLimit.toFixed(1)}%</strong> hạn mức ngày ($${fmtNum(pos.dailyLimitUsd, 0)}) &amp;
              <strong class="mono">${pos.pctOfMaxDd.toFixed(1)}%</strong> Max DD ($${fmtNum(pos.maxDdUsd, 0)}).
            </span>
            <span class="text-xs text-secondary">
              Chịu được <strong>${pos.lossesToBlowMaxDd} lệnh SL</strong> liên tiếp · Max 2 lệnh/ngày = ${(pos.pctOfDailyLimit * 2).toFixed(1)}% Daily DD.
            </span>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    const pos = computePosition();
    const sim = computeSimulator();
    const fibo = computeFibo();

    const showA = state.activeTab === 'all' || state.activeTab === 'position';
    const showB = state.activeTab === 'all' || state.activeTab === 'simulator';
    const showC = state.activeTab === 'all' || state.activeTab === 'fibo';

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Máy Tính Khối Lượng, Prop Firm &amp; Fibo 0.25 Lab</h1>
          <p class="page-subtitle">
            Quy đổi Lot / Hợp đồng chuẩn xác theo Risk <strong>1R</strong>, mô phỏng xác suất tuần <strong>3W / 2L-BE (KN #4)</strong> &amp; đo lực nến <strong>Fibo 0.25 (KN #12)</strong>
          </p>
        </div>
        <div class="page-actions">
          <div class="segmented-control calc-tabs-control">
            <button type="button" class="seg-btn ${state.activeTab === 'all' ? 'active' : ''}" data-calc-tab="all">Tất cả</button>
            <button type="button" class="seg-btn ${state.activeTab === 'position' ? 'active' : ''}" data-calc-tab="position">Tính Lot &amp; R:R</button>
            <button type="button" class="seg-btn ${state.activeTab === 'simulator' ? 'active' : ''}" data-calc-tab="simulator">Tuần 3W/2L</button>
            <button type="button" class="seg-btn ${state.activeTab === 'fibo' ? 'active' : ''}" data-calc-tab="fibo">Fibo 0.25 Lab</button>
          </div>
        </div>
      </div>

      ${
        showA
          ? `
        <!-- CARD A: Position Size, R:R & Prop Firm Guardrails -->
        <div class="card panel-accent-cyan" id="calc-card-position">
          <div class="card-header">
            <h2 class="card-title">A. Tính Lot / Hợp Đồng, Mục Tiêu R:R &amp; Đánh Giá Rủi Ro Quỹ</h2>
            <div class="flex-center">
              <button type="button" class="btn btn-secondary btn-sm" id="calc-save-defaults">Lưu Risk mặc định</button>
              <button type="button" class="btn btn-primary btn-sm" id="calc-to-journal">Ghi lệnh vào Nhật Ký →</button>
            </div>
          </div>
          <div class="card-body grid-2" style="align-items:start;">
            <!-- Left Inputs -->
            <div class="stack-md" style="min-width:0;">
              <div class="calc-form-2">
                <div class="form-group">
                  <label class="form-label" for="calc-preset">Sản phẩm &amp; Quy chuẩn hợp đồng</label>
                  <select class="select" id="calc-preset">
                    ${INSTRUMENT_PRESETS.map(
                      (p) => `<option value="${p.id}" ${state.presetId === p.id ? 'selected' : ''}>${escapeHtml(p.label)}</option>`
                    ).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="calc-model-rr">Mô hình / Tỷ lệ R:R chuẩn</label>
                  <select class="select" id="calc-model-rr">
                    ${MODEL_RR_PRESETS.map(
                      (m) => `<option value="${m.id}" ${state.modelRrId === m.id ? 'selected' : ''}>${escapeHtml(m.label)}</option>`
                    ).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="calc-point-val">Giá trị 1 điểm / 1 lot ($/pt)</label>
                  <input type="number" step="0.1" min="0.01" class="input mono" id="calc-point-val" value="${state.pointValue}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="calc-balance">Số dư tài khoản ($)</label>
                  <input type="number" step="500" min="100" class="input mono" id="calc-balance" value="${state.balance}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Cách nhập Risk (1R)</label>
                  <div class="segmented-control" style="width:100%;">
                    <button type="button" class="seg-btn ${state.riskInputMode === 'usd' ? 'active' : ''}" data-calc-rmode="usd" style="flex:1;">Cố định ($)</button>
                    <button type="button" class="seg-btn ${state.riskInputMode === 'pct' ? 'active' : ''}" data-calc-rmode="pct" style="flex:1;">Theo % vốn</button>
                  </div>
                </div>
                ${
                  state.riskInputMode === 'usd'
                    ? `
                  <div class="form-group">
                    <label class="form-label" for="calc-risk-usd">Risk mỗi lệnh ($)</label>
                    <input type="number" step="25" min="1" class="input mono" id="calc-risk-usd" value="${state.riskUsd}" />
                  </div>
                `
                    : `
                  <div class="form-group">
                    <label class="form-label" for="calc-risk-pct">Risk mỗi lệnh (%)</label>
                    <input type="number" step="0.1" min="0.05" max="20" class="input mono" id="calc-risk-pct" value="${state.riskPct}" />
                  </div>
                `
                }
                <div class="form-group">
                  <label class="form-label">Chiều lệnh</label>
                  <div class="segmented-control" style="width:100%;">
                    <button type="button" class="seg-btn ${state.direction === 'Buy' ? 'active' : ''}" data-calc-dir="Buy" style="flex:1;">BUY</button>
                    <button type="button" class="seg-btn ${state.direction === 'Sell' ? 'active' : ''}" data-calc-dir="Sell" style="flex:1;">SELL</button>
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Nhập SL theo</label>
                  <div class="segmented-control" style="width:100%;">
                    <button type="button" class="seg-btn ${state.slInputMode === 'price' ? 'active' : ''}" data-calc-slmode="price" style="flex:1;">Giá Entry/SL</button>
                    <button type="button" class="seg-btn ${state.slInputMode === 'points' ? 'active' : ''}" data-calc-slmode="points" style="flex:1;">Số Points</button>
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label" for="calc-entry">Entry Price</label>
                  <input type="number" step="0.01" class="input mono" id="calc-entry" value="${state.entryPrice}" />
                </div>
                ${
                  state.slInputMode === 'price'
                    ? `
                  <div class="form-group">
                    <label class="form-label" for="calc-sl">Stop Loss Price</label>
                    <input type="number" step="0.01" class="input mono" id="calc-sl" value="${state.slPrice}" />
                  </div>
                `
                    : `
                  <div class="form-group">
                    <label class="form-label" for="calc-sl-pts">Khoảng SL (Points)</label>
                    <input type="number" step="0.1" min="0.1" class="input mono" id="calc-sl-pts" value="${state.slPointsManual}" />
                  </div>
                `
                }
                <div class="form-group">
                  <label class="form-label" for="calc-daily-lim">Max DD Ngày Quỹ (%)</label>
                  <input type="number" step="0.5" min="1" max="20" class="input mono" id="calc-daily-lim" value="${state.dailyLimitPct}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="calc-max-dd">Max DD Tài Khoản (%)</label>
                  <input type="number" step="1" min="1" max="30" class="input mono" id="calc-max-dd" value="${state.maxDdPct}" />
                </div>
              </div>

              ${
                pos.slDirectionMismatch
                  ? `<div class="alert alert-warning"><span>⚠️ <strong>Lưu ý:</strong> Với lệnh <strong>${state.direction}</strong>, SL (${fmtNum(state.slPrice)}) đang nằm sai phía so với Entry (${fmtNum(state.entryPrice)}). Hãy kiểm tra lại chiều lệnh hoặc mức SL!</span></div>`
                  : ''
              }
            </div>

            <!-- Right Outputs -->
            ${renderPositionOutputsHtml(pos)}
          </div>
        </div>
      `
          : ''
      }

      ${
        showB || showC
          ? `<div class="${showB && showC ? 'grid-2' : 'stack-md'}" style="align-items:start;">`
          : ''
      }

      ${
        showB
          ? `
        <!-- CARD B: Weekly 3 Win / 2 Loss-BE Probability Simulator -->
        <div class="card panel-accent-emerald" id="calc-card-simulator" style="min-width:0;">
          <div class="card-header">
            <h2 class="card-title">B. Mô Phỏng Xác Suất Tuần 3 Win / 2 Loss-BE (KN #4)</h2>
            <span class="badge badge-success">Weekly Expectancy</span>
          </div>
          <div class="card-body stack-md">
            <div class="chip-group">
              <button type="button" class="chip ${sim.winDays === 3 && sim.lossDays === 2 ? 'active' : ''}" data-sim-preset="3-2">3W – 2L (+4R)</button>
              <button type="button" class="chip ${sim.winDays === 3 && sim.lossDays === 1 ? 'active' : ''}" data-sim-preset="3-1">3W – 1L – 1BE (+5R)</button>
              <button type="button" class="chip ${sim.winDays === 3 && sim.lossDays === 0 ? 'active' : ''}" data-sim-preset="3-0">3W – 2BE (+6R)</button>
              <button type="button" class="chip ${sim.winDays === 4 && sim.lossDays === 1 ? 'active' : ''}" data-sim-preset="4-1">4W – 1L (BT #1)</button>
            </div>

            <div class="calc-form-2">
              <div class="form-group">
                <label class="form-label" for="sim-risk">Risk / lệnh ($): <strong class="mono">$${sim.risk}</strong></label>
                <input type="range" id="sim-risk" min="100" max="2000" step="50" value="${sim.risk}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sim-avgr">TP trung bình (R): <strong class="mono">${sim.avgWinR.toFixed(1)}R</strong></label>
                <input type="range" id="sim-avgr" min="1.0" max="3.0" step="0.25" value="${sim.avgWinR}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sim-wins">Số ngày WIN / tuần: <strong class="mono">${sim.winDays} ngày</strong></label>
                <input type="range" id="sim-wins" min="0" max="5" step="1" value="${sim.winDays}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sim-losses">Số ngày LOSS (-1R): <strong class="mono">${sim.lossDays} ngày</strong> (còn ${sim.beDays} BE)</label>
                <input type="range" id="sim-losses" min="0" max="${5 - sim.winDays}" step="1" value="${sim.lossDays}" />
              </div>
            </div>

            <div class="kpi-strip">
              <div class="kpi-card">
                <span class="kpi-label">Lãi ròng Tuần</span>
                <span class="kpi-value ${sim.weeklyUsd >= 0 ? 'text-win' : 'text-loss'}" id="sim-out-weekly">${fmtSignedUsd(sim.weeklyUsd)}</span>
                <span class="kpi-sub">${sim.weeklyR >= 0 ? '+' : ''}${sim.weeklyR.toFixed(2)}R · ~${sim.vndMillion >= 0 ? '+' : ''}${sim.vndMillion.toFixed(1)} triệu VNĐ</span>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Dự phóng Tháng (4 tuần)</span>
                <span class="kpi-value ${sim.monthlyUsd >= 0 ? 'text-cyan' : 'text-loss'}">${fmtSignedUsd(sim.monthlyUsd)}</span>
                <span class="kpi-sub">${sim.monthlyR >= 0 ? '+' : ''}${sim.monthlyR.toFixed(1)}R · Tỷ lệ thắng ngày ${((sim.winDays / 5) * 100).toFixed(0)}%</span>
              </div>
            </div>

            <div class="calc-weekly-strip">
              ${sim.days
                .map(
                  (d) => `
                <div style="padding:8px;border-radius:var(--radius-sm);border:1px solid var(--border-subtle);background:var(--bg-elevated);text-align:center;min-width:0;">
                  <div class="text-xs text-muted">${d.label}</div>
                  <div class="mono fw-700 ${d.type === 'Win' ? 'text-win' : d.type === 'Loss' ? 'text-loss' : 'text-secondary'}" style="margin:3px 0;">
                    ${d.dayR > 0 ? `+${d.dayR}R` : d.dayR < 0 ? `${d.dayR}R` : 'BE'}
                  </div>
                  <div class="text-xs mono text-muted">${fmtSignedUsd(d.dayUsd)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </div>
      `
          : ''
      }

      ${
        showC
          ? `
        <!-- CARD C: Interactive Fibo 0.25 Candle Strength & Reversal Lab (KN #12) -->
        <div class="card panel-accent-amber" id="calc-card-fibo" style="min-width:0;">
          <div class="card-header">
            <h2 class="card-title">C. Phòng Lab Đọc Lực Nến Fibonacci 0.25 (KN #12)</h2>
            <span class="badge ${fibo.badgeClass}" id="fibo-verdict-badge">${fibo.badgeText}</span>
          </div>
          <div class="card-body stack-md">
            <div class="flex-between">
              <div class="segmented-control" style="flex-wrap:wrap;max-width:100%;">
                <button type="button" class="seg-btn ${state.fiboMode === 'single' ? 'active' : ''}" data-fibo-mode="single">1 Nến (Tiếp diễn)</button>
                <button type="button" class="seg-btn ${state.fiboMode === 'pair' ? 'active' : ''}" data-fibo-mode="pair">Cặp 2 Nến (Đảo chiều)</button>
              </div>
              <div class="chip-group">
                ${FIBO_PRESETS.map(
                  (fp) => `<button type="button" class="chip" data-fibo-preset="${fp.id}">${escapeHtml(fp.label)}</button>`
                ).join('')}
              </div>
            </div>

            <div class="calc-form-2">
              <div class="form-group">
                <label class="form-label" for="fibo-c1-open">Nến 1 Open</label>
                <input type="number" step="0.5" class="input mono" id="fibo-c1-open" value="${state.c1.open}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="fibo-c1-high">Nến 1 High</label>
                <input type="number" step="0.5" class="input mono" id="fibo-c1-high" value="${state.c1.high}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="fibo-c1-low">Nến 1 Low</label>
                <input type="number" step="0.5" class="input mono" id="fibo-c1-low" value="${state.c1.low}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="fibo-c1-close">Nến 1 Close</label>
                <input type="number" step="0.5" class="input mono" id="fibo-c1-close" value="${state.c1.close}" />
              </div>
              ${
                state.fiboMode === 'pair'
                  ? `
                <div class="form-group">
                  <label class="form-label" for="fibo-c2-open">Nến 2 Open</label>
                  <input type="number" step="0.5" class="input mono" id="fibo-c2-open" value="${state.c2.open}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="fibo-c2-high">Nến 2 High</label>
                  <input type="number" step="0.5" class="input mono" id="fibo-c2-high" value="${state.c2.high}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="fibo-c2-low">Nến 2 Low</label>
                  <input type="number" step="0.5" class="input mono" id="fibo-c2-low" value="${state.c2.low}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="fibo-c2-close">Nến 2 Close</label>
                  <input type="number" step="0.5" class="input mono" id="fibo-c2-close" value="${state.c2.close}" />
                </div>
              `
                  : ''
              }
            </div>

            <div class="chart-wrap" id="fibo-svg-wrap">
              ${renderFiboSvg(fibo)}
            </div>

            <div class="alert alert-info" id="fibo-explanation">
              <span>${escapeHtml(fibo.explanation)}</span>
            </div>
          </div>
        </div>
      `
          : ''
      }

      ${showB || showC ? `</div>` : ''}
    `;

    // Wire Tabs
    container.querySelectorAll('[data-calc-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeTab = btn.dataset.calcTab;
        render();
      });
    });

    // Wire Card A
    container.querySelector('#calc-preset')?.addEventListener('change', (e) => {
      const p = INSTRUMENT_PRESETS.find((x) => x.id === e.target.value);
      if (!p) return;
      state.presetId = p.id;
      state.asset = p.asset;
      state.pointValue = p.pointValue;
      state.unitName = p.unitName;
      state.isFutures = p.isFutures;
      state.entryPrice = p.entry;
      state.slPrice = p.sl;
      state.slPointsManual = Math.round(Math.abs(p.entry - p.sl) * 100) / 100;
      state.direction = p.entry > p.sl ? 'Buy' : 'Sell';
      render();
    });

    function refreshPositionOutputsOnly() {
      const p = computePosition();
      const elSize = container.querySelector('#calc-out-size');
      const elRisk = container.querySelector('#calc-out-risk');
      const elSlPts = container.querySelector('#calc-out-slpts');
      if (elSize) elSize.textContent = fmtNum(p.exactSize, 2);
      if (elRisk) elRisk.textContent = `$${fmtNum(p.riskUsd)}`;
      if (elSlPts) elSlPts.textContent = `${fmtNum(p.slPoints)} pts`;
      const elSidePanel = container.querySelector('#calc-card-outputs');
      if (elSidePanel) {
        const tmp = document.createElement('div');
        tmp.innerHTML = renderPositionOutputsHtml(p);
        elSidePanel.innerHTML = tmp.firstElementChild.innerHTML;
      }
    }

    const bindNum = (selector, handler) => {
      container.querySelector(selector)?.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (Number.isFinite(val)) {
          handler(val);
          refreshPositionOutputsOnly();
        }
      });
      container.querySelector(selector)?.addEventListener('change', () => render());
    };

    bindNum('#calc-point-val', (v) => {
      state.pointValue = v;
    });
    bindNum('#calc-balance', (v) => {
      state.balance = v;
      if (state.riskInputMode === 'usd') {
        state.riskPct = Math.round(((state.riskUsd / Math.max(1, v)) * 100) * 100) / 100;
      } else {
        state.riskUsd = Math.round((v * state.riskPct) / 100);
      }
    });
    bindNum('#calc-risk-usd', (v) => {
      state.riskUsd = v;
      state.riskPct = Math.round(((v / Math.max(1, state.balance)) * 100) * 100) / 100;
    });
    bindNum('#calc-risk-pct', (v) => {
      state.riskPct = v;
      state.riskUsd = Math.round(((state.balance * v) / 100) * 100) / 100;
    });
    bindNum('#calc-entry', (v) => {
      state.entryPrice = v;
    });
    bindNum('#calc-sl', (v) => {
      state.slPrice = v;
    });
    bindNum('#calc-sl-pts', (v) => {
      state.slPointsManual = v;
    });
    bindNum('#calc-daily-lim', (v) => {
      state.dailyLimitPct = v;
    });
    bindNum('#calc-max-dd', (v) => {
      state.maxDdPct = v;
    });

    container.querySelectorAll('[data-calc-rmode]').forEach((b) => {
      b.addEventListener('click', () => {
        state.riskInputMode = b.dataset.calcRmode;
        render();
      });
    });

    container.querySelectorAll('[data-calc-dir]').forEach((b) => {
      b.addEventListener('click', () => {
        state.direction = b.dataset.calcDir;
        if (state.slInputMode === 'price') {
          const dist = Math.abs(state.entryPrice - state.slPrice) || 20;
          state.slPrice =
            state.direction === 'Buy'
              ? Math.round((state.entryPrice - dist) * 100) / 100
              : Math.round((state.entryPrice + dist) * 100) / 100;
        }
        render();
      });
    });

    container.querySelector('#calc-model-rr')?.addEventListener('change', (e) => {
      state.modelRrId = e.target.value;
      render();
    });

    container.querySelectorAll('[data-calc-slmode]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.calcSlmode === 'points' && state.slInputMode === 'price') {
          state.slPointsManual = Math.round(Math.abs(state.entryPrice - state.slPrice) * 100) / 100;
        }
        state.slInputMode = b.dataset.calcSlmode;
        render();
      });
    });

    container.querySelector('#calc-save-defaults')?.addEventListener('click', async () => {
      await ctx.saveSettings({
        accountBalance: pos.balance,
        riskPerTradeUsd: Math.round(pos.riskUsd * 100) / 100,
        riskPct: Math.round(pos.riskPct * 100) / 100,
      });
      ctx.toast(`Đã lưu mặc định: Vốn $${pos.balance.toLocaleString('en-US')} · 1R = $${fmtNum(pos.riskUsd)}`, 'success');
    });

    container.querySelector('#calc-to-journal')?.addEventListener('click', () => {
      const tpObj = pos.targets.find((t) => Math.abs(t.r - pos.selectedPreset.rr) < 0.01) || pos.targets[2];
      ctx.openJournalWithPrefill({
        source: 'mine',
        asset: state.asset,
        model: pos.selectedPreset.modelName,
        direction: state.direction,
        entryPrice: Number(pos.entry.toFixed(2)),
        slPrice: Number(pos.effectiveSlPrice.toFixed(2)),
        tpPrice: Number(tpObj.price.toFixed(2)),
        slPoints: Number(pos.slPoints.toFixed(2)),
        riskUsd: Number(pos.riskUsd.toFixed(2)),
        notes: `Tính từ Calculator (${state.unitName}): ${fmtNum(pos.exactSize, 2)} lot/HĐ · Mục tiêu ${pos.selectedPreset.rr}R.`,
      });
    });

    // Wire Card B Simulator
    container.querySelectorAll('[data-sim-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [w, l] = btn.dataset.simPreset.split('-').map(Number);
        state.simWinDays = w;
        state.simLossDays = l;
        render();
      });
    });

    container.querySelector('#sim-risk')?.addEventListener('input', (e) => {
      state.simRiskUsd = Number(e.target.value);
      render();
    });
    container.querySelector('#sim-avgr')?.addEventListener('input', (e) => {
      state.simAvgWinR = Number(e.target.value);
      render();
    });
    container.querySelector('#sim-wins')?.addEventListener('input', (e) => {
      state.simWinDays = Number(e.target.value);
      if (state.simLossDays > 5 - state.simWinDays) {
        state.simLossDays = 5 - state.simWinDays;
      }
      render();
    });
    container.querySelector('#sim-losses')?.addEventListener('input', (e) => {
      state.simLossDays = Number(e.target.value);
      render();
    });

    // Wire Card C Fibo 0.25 Lab
    container.querySelectorAll('[data-fibo-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.fiboMode = btn.dataset.fiboMode;
        render();
      });
    });

    container.querySelectorAll('[data-fibo-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fp = FIBO_PRESETS.find((x) => x.id === btn.dataset.fiboPreset);
        if (!fp) return;
        state.fiboMode = fp.mode;
        state.c1 = { ...fp.c1 };
        state.c2 = { ...fp.c2 };
        render();
      });
    });

    function refreshFiboOutputsOnly() {
      const nextFibo = computeFibo();
      const wrap = container.querySelector('#fibo-svg-wrap');
      const badge = container.querySelector('#fibo-verdict-badge');
      const expl = container.querySelector('#fibo-explanation');
      if (wrap) wrap.innerHTML = renderFiboSvg(nextFibo);
      if (badge) {
        badge.className = `badge ${nextFibo.badgeClass}`;
        badge.textContent = nextFibo.badgeText;
      }
      if (expl) expl.innerHTML = `<span>${escapeHtml(nextFibo.explanation)}</span>`;
    }

    const bindFiboInput = (id, target, key) => {
      container.querySelector(id)?.addEventListener('input', (e) => {
        const v = parseFloat(e.target.value);
        if (Number.isFinite(v)) {
          target[key] = v;
          refreshFiboOutputsOnly();
        }
      });
      container.querySelector(id)?.addEventListener('change', (e) => {
        const v = parseFloat(e.target.value);
        if (Number.isFinite(v)) {
          target[key] = v;
          render();
        }
      });
    };
    bindFiboInput('#fibo-c1-open', state.c1, 'open');
    bindFiboInput('#fibo-c1-high', state.c1, 'high');
    bindFiboInput('#fibo-c1-low', state.c1, 'low');
    bindFiboInput('#fibo-c1-close', state.c1, 'close');
    bindFiboInput('#fibo-c2-open', state.c2, 'open');
    bindFiboInput('#fibo-c2-high', state.c2, 'high');
    bindFiboInput('#fibo-c2-low', state.c2, 'low');
    bindFiboInput('#fibo-c2-close', state.c2, 'close');
  }

  ctx.onNavigate('calculator', (opts) => {
    if (!opts) return;
    if (opts.asset) {
      const match = INSTRUMENT_PRESETS.find((p) => p.asset === opts.asset);
      if (match) {
        state.presetId = match.id;
        state.asset = match.asset;
        state.pointValue = match.pointValue;
        state.unitName = match.unitName;
        state.isFutures = match.isFutures;
        state.entryPrice = match.entry;
        state.slPrice = match.sl;
      }
    }
    if (opts.direction === 'Buy' || opts.direction === 'Sell') {
      state.direction = opts.direction;
    }
    if (Number.isFinite(Number(opts.entryPrice))) {
      state.slInputMode = 'price';
      state.entryPrice = Number(opts.entryPrice);
    }
    if (Number.isFinite(Number(opts.slPrice))) {
      state.slInputMode = 'price';
      state.slPrice = Number(opts.slPrice);
      state.slPointsManual = Math.round(Math.abs(state.entryPrice - state.slPrice) * 100) / 100;
    }
    if (opts.rr === 1.5) state.modelRrId = 'cr';
    else if (opts.rr === 2.0) state.modelRrId = 'crt';
    else if (opts.rr === 1.0) state.modelRrId = 'h1';
    render();
  });

  render();
}
