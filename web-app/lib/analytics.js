import { getTodayVnDate } from './store.js';

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function compareTradesChronological(a, b) {
  return (
    (a.date || '').localeCompare(b.date || '') ||
    (a.time || '').localeCompare(b.time || '') ||
    (a.createdAt || '').localeCompare(b.createdAt || '') ||
    (a.id || '').localeCompare(b.id || '')
  );
}

function buildGroupStats(items, keyField) {
  const map = new Map();

  for (const t of items) {
    const rawKey = (t[keyField] || 'Khác').trim() || 'Khác';
    let entry = map.get(rawKey);
    if (!entry) {
      entry = {
        key: rawKey,
        label: rawKey,
        [keyField]: rawKey,
        trades: 0,
        wins: 0,
        losses: 0,
        breakevens: 0,
        netPnl: 0,
        netR: 0,
        grossProfitUsd: 0,
        grossLossUsd: 0,
        cleanTrades: 0,
      };
      map.set(rawKey, entry);
    }

    entry.trades += 1;
    if (t.outcome === 'Win') entry.wins += 1;
    else if (t.outcome === 'Loss') entry.losses += 1;
    else entry.breakevens += 1;

    const pnl = Number(t.pnlUsd) || 0;
    const r = Number(t.rMultiple) || 0;
    entry.netPnl = round2(entry.netPnl + pnl);
    entry.netR = round2(entry.netR + r);
    if (pnl > 0) entry.grossProfitUsd = round2(entry.grossProfitUsd + pnl);
    if (pnl < 0) entry.grossLossUsd = round2(entry.grossLossUsd + Math.abs(pnl));
    if (!Array.isArray(t.mistakeTags) || t.mistakeTags.length === 0) {
      entry.cleanTrades += 1;
    }
  }

  return Array.from(map.values())
    .map((e) => ({
      key: e.key,
      label: e.label,
      [keyField]: e[keyField],
      trades: e.trades,
      wins: e.wins,
      losses: e.losses,
      breakevens: e.breakevens,
      winRate: e.trades > 0 ? round2((e.wins / e.trades) * 100) : 0,
      netPnl: e.netPnl,
      netR: e.netR,
      profitFactor:
        e.grossLossUsd > 0
          ? round2(e.grossProfitUsd / e.grossLossUsd)
          : e.grossProfitUsd > 0
            ? null
            : 0,
      disciplineRate: e.trades > 0 ? round2((e.cleanTrades / e.trades) * 100) : 100,
    }))
    .sort((a, b) => b.trades - a.trades || b.netPnl - a.netPnl);
}

export function computeAnalytics(allTrades, { source = 'all', progress = null } = {}) {
  const normalizedSource = ['all', 'mine', 'mentor-backtest'].includes((source || 'all').toLowerCase())
    ? (source || 'all').toLowerCase()
    : 'all';

  const filtered = allTrades
    .filter((t) => normalizedSource === 'all' || t.source === normalizedSource)
    .slice()
    .sort(compareTradesChronological);

  let wins = 0;
  let losses = 0;
  let breakevens = 0;
  let netPnl = 0;
  let netR = 0;
  let grossProfitUsd = 0;
  let grossLossUsd = 0;
  let sumWinR = 0;
  let sumLossR = 0;
  let cleanCount = 0;
  let cleanNetPnl = 0;
  let cleanNetR = 0;

  let peakUsd = 0;
  let peakR = 0;
  let maxDrawdownUsd = 0;
  let maxDrawdownR = 0;

  let leakCount = 0;
  let leakCostUsd = 0;
  let leakCostR = 0;
  let leakNetPnl = 0;
  let leakNetR = 0;
  const leakTagMap = new Map();

  const equityCurve = [];

  for (let i = 0; i < filtered.length; i += 1) {
    const t = filtered[i];
    const pnl = Number(t.pnlUsd) || 0;
    const r = Number(t.rMultiple) || 0;

    if (t.outcome === 'Win') {
      wins += 1;
      sumWinR += r;
    } else if (t.outcome === 'Loss') {
      losses += 1;
      sumLossR += r;
    } else {
      breakevens += 1;
    }

    netPnl = round2(netPnl + pnl);
    netR = round2(netR + r);

    if (pnl > 0) grossProfitUsd = round2(grossProfitUsd + pnl);
    if (pnl < 0) grossLossUsd = round2(grossLossUsd + Math.abs(pnl));

    if (netPnl > peakUsd) peakUsd = netPnl;
    const ddUsd = round2(peakUsd - netPnl);
    if (ddUsd > maxDrawdownUsd) maxDrawdownUsd = ddUsd;

    if (netR > peakR) peakR = netR;
    const ddR = round2(peakR - netR);
    if (ddR > maxDrawdownR) maxDrawdownR = ddR;

    const mistakes = Array.isArray(t.mistakeTags) ? t.mistakeTags.filter(Boolean) : [];
    if (mistakes.length === 0) {
      cleanCount += 1;
      cleanNetPnl = round2(cleanNetPnl + pnl);
      cleanNetR = round2(cleanNetR + r);
    } else {
      leakCount += 1;
      leakNetPnl = round2(leakNetPnl + pnl);
      leakNetR = round2(leakNetR + r);
      if (pnl < 0) leakCostUsd = round2(leakCostUsd + Math.abs(pnl));
      if (r < 0) leakCostR = round2(leakCostR + Math.abs(r));

      for (const tag of mistakes) {
        let entry = leakTagMap.get(tag);
        if (!entry) {
          entry = { tag, count: 0, costUsd: 0, costR: 0, netPnl: 0, netR: 0 };
          leakTagMap.set(tag, entry);
        }
        entry.count += 1;
        entry.netPnl = round2(entry.netPnl + pnl);
        entry.netR = round2(entry.netR + r);
        if (pnl < 0) entry.costUsd = round2(entry.costUsd + Math.abs(pnl));
        if (r < 0) entry.costR = round2(entry.costR + Math.abs(r));
      }
    }

    equityCurve.push({
      index: i + 1,
      id: t.id,
      date: t.date,
      time: t.time || '',
      asset: t.asset,
      model: t.model,
      direction: t.direction,
      pnlUsd: round2(pnl),
      rMultiple: round2(r),
      cumPnlUsd: netPnl,
      cumR: netR,
      outcome: t.outcome,
    });
  }

  const totalTrades = filtered.length;
  const winRate = totalTrades > 0 ? round2((wins / totalTrades) * 100) : 0;
  const profitFactor =
    grossLossUsd > 0 ? round2(grossProfitUsd / grossLossUsd) : grossProfitUsd > 0 ? null : 0;
  const expectancyR = totalTrades > 0 ? round2(netR / totalTrades) : 0;
  const expectancyUsd = totalTrades > 0 ? round2(netPnl / totalTrades) : 0;
  const avgWinR = wins > 0 ? round2(sumWinR / wins) : 0;
  const avgLossR = losses > 0 ? round2(sumLossR / losses) : 0;
  const disciplineRate = totalTrades > 0 ? round2((cleanCount / totalTrades) * 100) : 100;

  // Today status strictly tracks the user's own trades (`source === 'mine'`) on today's UTC+7 date
  const todayDate = getTodayVnDate();
  const maxTradesPerDay = progress?.settings?.maxTradesPerDay || 2;
  const todayTrades = allTrades
    .filter((t) => t.source === 'mine' && t.date === todayDate)
    .slice()
    .sort(compareTradesChronological);

  const todayCount = todayTrades.length;
  const firstTradeOutcome = todayTrades[0]?.outcome || null;
  let canTradeMore = true;
  let warning = '';

  if (firstTradeOutcome === 'Win') {
    canTradeMore = false;
    warning =
      'Lệnh 1 hôm nay đã WIN — Theo Kinh nghiệm #4: Lệnh 1 Win → Nghỉ ngay để bảo toàn lợi nhuận!';
  } else if (todayCount >= maxTradesPerDay) {
    canTradeMore = false;
    warning = `Đã đạt giới hạn tối đa ${todayCount}/${maxTradesPerDay} lệnh hôm nay (Kinh nghiệm #4) — Dừng giao dịch!`;
  }

  return {
    source: normalizedSource,
    totalTrades,
    wins,
    losses,
    breakevens,
    winRate,
    netPnl,
    netR,
    grossProfitUsd,
    grossLossUsd,
    profitFactor,
    expectancyR,
    expectancyUsd,
    avgWinR,
    avgLossR,
    maxDrawdownUsd,
    maxDrawdownR,
    disciplineRate,
    equityCurve,
    byModel: buildGroupStats(filtered, 'model'),
    byAsset: buildGroupStats(filtered, 'asset'),
    bySession: buildGroupStats(filtered, 'session'),
    ruleLeaks: {
      count: leakCount,
      costUsd: leakCostUsd,
      costR: leakCostR,
      netPnl: leakNetPnl,
      netR: leakNetR,
      cleanCount,
      cleanNetPnl,
      cleanNetR,
      byTag: Array.from(leakTagMap.values()).sort((a, b) => b.count - a.count || b.costUsd - a.costUsd),
    },
    todayStatus: {
      todayDate,
      todayCount,
      maxTradesPerDay,
      firstTradeOutcome,
      canTradeMore,
      warning,
    },
  };
}
