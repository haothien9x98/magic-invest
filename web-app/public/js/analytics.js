/**
 * Performance & Discipline Analytics (#view-analytics)
 * - Source selector (Tất cả / Lệnh của tôi / Backtest Mẫu Mentor)
 * - KPI Cards (Net PnL, Net R, Win Rate, Profit Factor, Expectancy, Max DD, Discipline %)
 * - Pure SVG Equity Curve Chart ($ USD vs R-Multiple toggle + hover tooltip)
 * - Pure SVG Breakdown Charts & Tables (By Model, By Asset, By Session)
 * - Rule-Break Leak Cost Analyzer (Clean disciplined vs Mistake-tagged trades)
 */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtUsd(n) {
  const num = Number(n) || 0;
  const sign = num > 0 ? '+' : num < 0 ? '-' : '';
  return `${sign}$${Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function fmtR(n) {
  const num = Number(n) || 0;
  const sign = num > 0 ? '+' : '';
  return `${sign}${num.toFixed(2)}R`;
}

function injectAnalyticsStyles() {
  if (document.getElementById('analytics-module-styles')) return;
  const style = document.createElement('style');
  style.id = 'analytics-module-styles';
  style.textContent = `
    .anl-breakdown-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    .anl-breakdown-grid > .card {
      min-width: 0;
    }
    .anl-breakdown-table th,
    .anl-breakdown-table td {
      padding: 8px 7px;
      font-size: 12px;
    }
    .anl-pt-group:focus {
      outline: none;
    }
    .anl-pt-group:focus-visible circle:last-of-type {
      stroke: var(--accent-cyan);
      stroke-width: 3;
    }
    @media (max-width: 1180px) {
      .anl-breakdown-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    @media (max-width: 520px) {
      .anl-kpi-primary {
        grid-template-columns: minmax(0, 1fr);
      }
      .anl-src-control {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        width: 100%;
      }
    }
  `;
  document.head.appendChild(style);
}

function buildEquitySvg(curve, metric) {
  if (!Array.isArray(curve) || curve.length === 0) {
    return `
      <div class="alert alert-info">
        <span>Chưa có dữ liệu lệnh cho bộ lọc này để vẽ đường cong Equity.</span>
      </div>
    `;
  }

  const isUsd = metric === 'usd';
  const W = 840;
  const H = 290;
  const padL = 72;
  const padR = 26;
  const padT = 22;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const rawVals = [0, ...curve.map((p) => (isUsd ? Number(p.cumPnlUsd) : Number(p.cumR)))];
  let minVal = Math.min(...rawVals);
  let maxVal = Math.max(...rawVals);
  if (minVal === maxVal) {
    minVal -= isUsd ? 500 : 1;
    maxVal += isUsd ? 500 : 1;
  } else {
    const margin = (maxVal - minVal) * 0.12;
    minVal = Math.min(0, minVal - margin);
    maxVal = Math.max(0, maxVal + margin);
  }
  const valSpan = Math.max(0.0001, maxVal - minVal);

  const n = curve.length;
  const xAt = (idx) => (n === 1 ? padL + plotW * 0.5 : padL + (idx / n) * plotW);
  const yAt = (v) => padT + ((maxVal - v) / valSpan) * plotH;

  const yZero = yAt(0);
  const coords = [{ x: xAt(0), y: yZero, val: 0, pt: null }];
  for (let i = 0; i < n; i += 1) {
    const pt = curve[i];
    const val = isUsd ? Number(pt.cumPnlUsd) : Number(pt.cumR);
    coords.push({ x: xAt(i + 1), y: yAt(val), val, pt });
  }

  const polylinePts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPts = `${coords[0].x.toFixed(1)},${yZero.toFixed(1)} ${polylinePts} ${coords[coords.length - 1].x.toFixed(1)},${yZero.toFixed(1)}`;

  const ticks = 4;
  const gridLines = [];
  for (let i = 0; i <= ticks; i += 1) {
    const v = minVal + (valSpan * i) / ticks;
    const y = yAt(v);
    const label = isUsd
      ? `${v < 0 ? '-' : ''}$${Math.round(Math.abs(v)).toLocaleString('en-US')}`
      : `${v.toFixed(1)}R`;
    gridLines.push({ y, label });
  }

  const finalVal = coords[coords.length - 1].val;
  const strokeColor = finalVal >= 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)';

  return `
    <div class="chart-wrap" id="anl-equity-wrap" style="position:relative;">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ đường cong Equity (${isUsd ? 'USD' : 'R-Multiple'})" class="chart-svg" id="anl-equity-svg" style="max-height:310px;">
        <title>Đường cong tăng trưởng Equity</title>
        <defs>
          <linearGradient id="anlEqGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.28" />
            <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0.02" />
          </linearGradient>
        </defs>

        <!-- Grid Lines -->
        ${gridLines
          .map(
            (g) => `
          <line x1="${padL}" y1="${g.y.toFixed(1)}" x2="${W - padR}" y2="${g.y.toFixed(1)}" stroke="var(--border-strong)" stroke-opacity="0.45" stroke-width="1" />
          <text x="${padL - 8}" y="${(g.y + 4).toFixed(1)}" text-anchor="end" fill="var(--text-secondary)" font-size="11.5" font-family="var(--font-mono)">${g.label}</text>
        `
          )
          .join('')}

        <!-- Zero Baseline -->
        <line x1="${padL}" y1="${yZero.toFixed(1)}" x2="${W - padR}" y2="${yZero.toFixed(1)}" stroke="var(--text-muted)" stroke-opacity="0.7" stroke-width="1.5" stroke-dasharray="5 4" />

        <!-- Area + Path -->
        <polygon points="${areaPts}" fill="url(#anlEqGrad)" />
        <polyline points="${polylinePts}" fill="none" stroke="${strokeColor}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />

        <!-- X Axis Trade Labels -->
        ${coords
          .slice(1)
          .map((c, idx) => {
            const showLabel = n <= 14 || idx === 0 || idx === n - 1 || (idx + 1) % Math.ceil(n / 10) === 0;
            return showLabel
              ? `<text x="${c.x.toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="var(--text-secondary)" font-size="11" font-family="var(--font-mono)">#${c.pt.index}</text>`
              : '';
          })
          .join('')}

        <!-- Interactive Points -->
        ${coords
          .slice(1)
          .map((c, idx) => {
            const dotColor =
              c.pt.outcome === 'Win'
                ? 'var(--accent-emerald)'
                : c.pt.outcome === 'Loss'
                  ? 'var(--accent-rose)'
                  : 'var(--accent-amber)';
            const ariaDesc = `#${c.pt.index} ${c.pt.date} ${c.pt.asset} ${fmtUsd(c.pt.pnlUsd)} (${fmtR(c.pt.rMultiple)})`;
            return `
              <g class="anl-pt-group" data-pt-idx="${idx}" tabindex="0" role="button" aria-label="${escapeHtml(ariaDesc)}">
                <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="12" fill="transparent" style="cursor:pointer;" />
                <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5" fill="${dotColor}" stroke="var(--bg-surface)" stroke-width="1.8" style="cursor:pointer;" />
              </g>
            `;
          })
          .join('')}
      </svg>
      <div class="chart-tooltip" id="anl-equity-tooltip" hidden></div>
    </div>
  `;
}

function buildBreakdownBarSvg(rows, titleLabel = 'Biểu đồ phân bổ hiệu suất') {
  if (!Array.isArray(rows) || rows.length === 0) {
    return `<div class="text-xs text-muted">Chưa có dữ liệu nhóm.</div>`;
  }
  const maxAbs = Math.max(100, ...rows.map((r) => Math.abs(Number(r.netPnl) || 0)));
  const rowH = 34;
  const W = 460;
  const H = Math.max(60, rows.length * rowH + 14);
  const labelW = 138;
  const barMaxW = 196;

  return `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(titleLabel)}" class="chart-svg" style="max-height:${Math.min(260, H + 10)}px;">
      ${rows
        .map((r, i) => {
          const y = 10 + i * rowH;
          const pnl = Number(r.netPnl) || 0;
          const barW = Math.max(4, (Math.abs(pnl) / maxAbs) * barMaxW);
          const color = pnl >= 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)';
          const shortLabel = (r.label || 'Khác').slice(0, 19);
          return `
            <text x="4" y="${y + 16}" fill="var(--text-primary)" font-size="12" font-weight="600">${escapeHtml(shortLabel)}</text>
            <rect x="${labelW}" y="${y + 5}" width="${barMaxW}" height="14" rx="4" fill="var(--border-strong)" fill-opacity="0.28" />
            <rect x="${labelW}" y="${y + 5}" width="${barW.toFixed(1)}" height="14" rx="4" fill="${color}" fill-opacity="0.9" />
            <text x="${W - 4}" y="${y + 16}" text-anchor="end" fill="${color}" font-size="12" font-weight="700" font-family="var(--font-mono)">${fmtUsd(pnl)}</text>
          `;
        })
        .join('')}
    </svg>
  `;
}

function renderBreakdownCard(title, rows, keyHeader) {
  return `
    <div class="card">
      <div class="card-header">
        <h2 class="card-title">${escapeHtml(title)}</h2>
        <span class="badge badge-neutral">${rows.length} nhóm</span>
      </div>
      <div class="card-body stack-md">
        <div class="chart-wrap">
          ${buildBreakdownBarSvg(rows, title)}
        </div>
        <div class="table-wrap">
          <table class="data-table anl-breakdown-table">
            <thead>
              <tr>
                <th>${escapeHtml(keyHeader)}</th>
                <th class="num">Lệnh / WR</th>
                <th class="num">PnL / R</th>
                <th class="num">Kỷ luật</th>
              </tr>
            </thead>
            <tbody>
              ${
                rows.length === 0
                  ? `<tr><td colspan="4" class="text-center text-muted">Không có dữ liệu</td></tr>`
                  : rows
                      .map((r) => {
                        const disc = Number(r.disciplineRate ?? 100);
                        const pnlPos = Number(r.netPnl) >= 0;
                        const rPos = Number(r.netR) >= 0;
                        return `
                    <tr>
                      <td class="fw-600">${escapeHtml(r.label)}</td>
                      <td class="num">
                        <div>${r.trades} <span class="text-xs text-muted">(${r.wins}W/${r.losses}L)</span></div>
                        <div class="text-xs text-cyan">${Number(r.winRate || 0).toFixed(1)}% WR</div>
                      </td>
                      <td class="num">
                        <div class="fw-700 ${pnlPos ? 'text-win' : 'text-loss'}">${fmtUsd(r.netPnl)}</div>
                        <div class="text-xs fw-600 ${rPos ? 'text-win' : 'text-loss'}">${fmtR(r.netR)}</div>
                      </td>
                      <td class="num fw-600 ${disc >= 90 ? 'text-win' : 'text-amber'}">${disc.toFixed(0)}%</td>
                    </tr>
                  `;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

export async function initAnalytics(container, ctx) {
  injectAnalyticsStyles();

  const state = {
    source: 'all', // 'all' | 'mine' | 'mentor-backtest'
    equityMetric: 'usd', // 'usd' | 'r'
    data: null,
    loading: true,
    error: '',
  };

  async function loadAnalytics() {
    state.loading = true;
    state.error = '';
    if (!state.data) render();
    try {
      state.data = await ctx.api.getAnalytics(state.source);
      state.loading = false;
    } catch (err) {
      state.loading = false;
      state.error = err.message || 'Không thể tải dữ liệu phân tích';
      ctx.toast(`Không tải được phân tích hiệu suất: ${state.error}`, 'error');
    }
  }

  function renderHeader() {
    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Phân Tích Hiệu Suất &amp; Chi Phí Phá Quy Tắc</h1>
          <p class="page-subtitle">
            Đánh giá đường cong Equity, Profit Factor, Expectancy theo Mô hình / Tài sản / Phiên &amp; đo lường tổn thất do vi phạm kỷ luật
          </p>
        </div>
        <div class="page-actions">
          <div class="segmented-control anl-src-control">
            <button type="button" class="seg-btn ${state.source === 'all' ? 'active' : ''}" data-anl-src="all">Tất cả</button>
            <button type="button" class="seg-btn ${state.source === 'mine' ? 'active' : ''}" data-anl-src="mine">Lệnh của tôi</button>
            <button type="button" class="seg-btn ${state.source === 'mentor-backtest' ? 'active' : ''}" data-anl-src="mentor-backtest">Backtest Mẫu (Mentor)</button>
          </div>
        </div>
      </div>
    `;
  }

  function wireCommonHeaderActions() {
    container.querySelectorAll('[data-anl-src]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.source = btn.dataset.anlSrc;
        await loadAnalytics();
        render();
      });
    });
  }

  function render() {
    if (state.loading && !state.data) {
      container.innerHTML = `
        ${renderHeader()}
        <div class="anl-kpi-primary">
          <div class="skeleton skeleton-card" style="height:96px;"></div>
          <div class="skeleton skeleton-card" style="height:96px;"></div>
          <div class="skeleton skeleton-card" style="height:96px;"></div>
          <div class="skeleton skeleton-card" style="height:96px;"></div>
        </div>
        <div class="anl-kpi-secondary">
          <div class="skeleton skeleton-card" style="height:96px;"></div>
          <div class="skeleton skeleton-card" style="height:96px;"></div>
          <div class="skeleton skeleton-card" style="height:96px;"></div>
        </div>
        <div class="card">
          <div class="card-body stack-md">
            <div class="skeleton skeleton-line" style="height:22px;width:45%;"></div>
            <div class="skeleton skeleton-card" style="height:240px;"></div>
          </div>
        </div>
      `;
      wireCommonHeaderActions();
      return;
    }

    if (state.error) {
      container.innerHTML = `
        ${renderHeader()}
        <div class="card">
          <div class="card-body">
            <div class="error-state" role="alert">
              <div class="error-state-body">
                <span class="error-state-icon" aria-hidden="true">⚠</span>
                <div>
                  <div class="error-state-title">Không tải được dữ liệu phân tích</div>
                  <div class="error-state-desc">${escapeHtml(state.error)}</div>
                </div>
              </div>
              <div class="error-state-actions">
                <button type="button" class="btn btn-primary btn-sm" id="anl-btn-retry">Thử lại</button>
              </div>
            </div>
          </div>
        </div>
      `;
      wireCommonHeaderActions();
      container.querySelector('#anl-btn-retry')?.addEventListener('click', async () => {
        await loadAnalytics();
        render();
      });
      return;
    }

    const d = state.data;
    if (!d || Number(d.totalTrades || 0) === 0) {
      const isMine = state.source === 'mine';
      container.innerHTML = `
        ${renderHeader()}
        <div class="card">
          <div class="card-body">
            <div class="empty-state" id="anl-empty-state">
              <div class="empty-state-icon" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M3 3v18h18" stroke-linecap="round" />
                  <path d="M7 14l4-4 4 3 5-7" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </div>
              <h2 class="empty-state-title">
                ${isMine ? 'Chưa có lệnh cá nhân nào để phân tích' : 'Chưa có dữ liệu lệnh cho nguồn này'}
              </h2>
              <p class="empty-state-desc">
                ${
                  isMine
                    ? 'Hãy thực hiện Checklist 6 Bước trước khi giao dịch và ghi lại lệnh đầu tiên vào Nhật Ký để hệ thống vẽ đường cong Equity, Expectancy và đo lường kỷ luật.'
                    : 'Hãy chuyển sang nguồn Tất cả hoặc Backtest Mẫu Mentor để xem hiệu suất chuẩn.'
                }
              </p>
              <div class="empty-state-actions">
                ${
                  isMine
                    ? `
                  <button type="button" class="btn btn-primary btn-sm" id="anl-empty-add">Ghi Lệnh Đầu Tiên</button>
                  <button type="button" class="btn btn-secondary btn-sm" id="anl-empty-checklist">Mở Checklist</button>
                  <button type="button" class="btn btn-ghost btn-sm" id="anl-empty-mentor">Xem Backtest Mẫu Mentor</button>
                `
                    : `
                  <button type="button" class="btn btn-primary btn-sm" id="anl-empty-all">Xem tất cả lệnh</button>
                `
                }
              </div>
            </div>
          </div>
        </div>
      `;
      wireCommonHeaderActions();
      container.querySelector('#anl-empty-add')?.addEventListener('click', () => {
        ctx.openJournalWithPrefill({ source: 'mine' });
      });
      container.querySelector('#anl-empty-checklist')?.addEventListener('click', () => {
        ctx.navigateTo('checklist');
      });
      container.querySelector('#anl-empty-mentor')?.addEventListener('click', async () => {
        state.source = 'mentor-backtest';
        await loadAnalytics();
        render();
      });
      container.querySelector('#anl-empty-all')?.addEventListener('click', async () => {
        state.source = 'all';
        await loadAnalytics();
        render();
      });
      return;
    }

    const pfDisplay =
      d.profitFactor === null ? '∞' : Number(d.profitFactor || 0).toFixed(2);
    const leaks = d.ruleLeaks || {
      count: 0,
      costUsd: 0,
      costR: 0,
      netPnl: 0,
      netR: 0,
      cleanCount: d.totalTrades,
      cleanNetPnl: d.netPnl,
      cleanNetR: d.netR,
      byTag: [],
    };
    const hasLeaks = leaks.count > 0;

    container.innerHTML = `
      ${renderHeader()}

      <!-- Primary KPI Cards (4-col balanced) -->
      <div class="anl-kpi-primary">
        <div class="kpi-card">
          <span class="kpi-label">Net PnL ($)</span>
          <span class="kpi-value ${d.netPnl >= 0 ? 'text-win' : 'text-loss'}" id="anl-kpi-pnl">${fmtUsd(d.netPnl)}</span>
          <span class="kpi-sub">Lãi gộp ${fmtUsd(d.grossProfitUsd)} · Lỗ -$${Number(d.grossLossUsd || 0).toLocaleString('en-US')}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Net R</span>
          <span class="kpi-value ${d.netR >= 0 ? 'text-win' : 'text-loss'}" id="anl-kpi-r">${fmtR(d.netR)}</span>
          <span class="kpi-sub">Avg Win ${fmtR(d.avgWinR)} · Avg Loss ${fmtR(d.avgLossR)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Win Rate</span>
          <span class="kpi-value text-cyan" id="anl-kpi-wr">${Number(d.winRate || 0).toFixed(1)}%</span>
          <span class="kpi-sub">${d.totalTrades} lệnh (${d.wins}W – ${d.losses}L – ${d.breakevens}BE)</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Profit Factor</span>
          <span class="kpi-value text-amber">${pfDisplay}</span>
          <span class="kpi-sub">Gross Profit / Gross Loss</span>
        </div>
      </div>

      <!-- Secondary KPI Cards (3-col balanced) -->
      <div class="anl-kpi-secondary">
        <div class="kpi-card">
          <span class="kpi-label">Expectancy</span>
          <span class="kpi-value ${d.expectancyR >= 0 ? 'text-win' : 'text-loss'}">${fmtR(d.expectancyR)}</span>
          <span class="kpi-sub">${fmtUsd(d.expectancyUsd)} / lệnh</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Max Drawdown</span>
          <span class="kpi-value text-loss">-$${Number(d.maxDrawdownUsd || 0).toLocaleString('en-US')}</span>
          <span class="kpi-sub">-${Number(d.maxDrawdownR || 0).toFixed(2)}R sụt giảm tối đa</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Tuân Thủ Checklist</span>
          <span class="kpi-value ${d.disciplineRate >= 90 ? 'text-win' : 'text-amber'}">${Number(d.disciplineRate || 0).toFixed(1)}%</span>
          <span class="kpi-sub">${leaks.cleanCount}/${d.totalTrades} lệnh sạch kỷ luật</span>
        </div>
      </div>

      <!-- Pure SVG Equity Curve Chart -->
      <div class="card panel-accent-cyan">
        <div class="card-header">
          <h2 class="card-title">Đường Cong Tăng Trưởng Equity (${state.equityMetric === 'usd' ? 'USD $' : 'R-Multiple'})</h2>
          <div class="flex-center">
            <div class="segmented-control">
              <button type="button" class="seg-btn ${state.equityMetric === 'usd' ? 'active' : ''}" data-anl-metric="usd">$ (USD)</button>
              <button type="button" class="seg-btn ${state.equityMetric === 'r' ? 'active' : ''}" data-anl-metric="r">R-Multiple</button>
            </div>
          </div>
        </div>
        <div class="card-body stack-sm">
          ${buildEquitySvg(d.equityCurve || [], state.equityMetric)}
          <div class="legend-row">
            <span class="legend-item"><span style="width:10px;height:10px;border-radius:50%;background:var(--accent-emerald);display:inline-block;"></span> Win</span>
            <span class="legend-item"><span style="width:10px;height:10px;border-radius:50%;background:var(--accent-rose);display:inline-block;"></span> Loss</span>
            <span class="legend-item"><span style="width:10px;height:10px;border-radius:50%;background:var(--accent-amber);display:inline-block;"></span> BE (Hòa vốn)</span>
            <span class="text-xs text-muted">Di chuột hoặc chạm vào từng điểm để xem chi tiết ngày, tài sản và PnL.</span>
          </div>
        </div>
      </div>

      <!-- Breakdown Grid: Model / Asset / Session -->
      <div class="anl-breakdown-grid">
        ${renderBreakdownCard('Hiệu Suất Theo Mô Hình', d.byModel || [], 'Mô hình')}
        ${renderBreakdownCard('Hiệu Suất Theo Tài Sản', d.byAsset || [], 'Tài sản')}
        ${renderBreakdownCard('Hiệu Suất Theo Phiên', d.bySession || [], 'Phiên')}
      </div>

      <!-- Rule-Break Leak Cost Analyzer -->
      <div class="card ${hasLeaks ? 'panel-accent-rose' : 'panel-accent-emerald'}">
        <div class="card-header">
          <h2 class="card-title">Bộ Phân Tích Chi Phí Phá Quy Tắc (Rule-Break Leak Cost Analyzer)</h2>
          <span class="badge ${hasLeaks ? 'badge-danger' : 'badge-win'}">
            ${hasLeaks ? `${leaks.count} lệnh dính lỗi` : '0 lệnh vi phạm'}
          </span>
        </div>
        <div class="card-body stack-md">
          ${
            !hasLeaks
              ? `
            <div class="alert alert-success">
              <span>✅ <strong>Tuyệt vời!</strong> Không có lệnh nào vi phạm quy tắc Checklist (0 mistakeTags). Toàn bộ lợi nhuận <strong>${fmtUsd(leaks.cleanNetPnl)} (${fmtR(leaks.cleanNetR)})</strong> đến từ ${leaks.cleanCount} lệnh tuân thủ kỷ luật 100%.</span>
            </div>
          `
              : `
            <div class="alert alert-danger">
              <span>⚠️ <strong>Cảnh báo rò rỉ vốn:</strong> Có <strong>${leaks.count} lệnh</strong> vi phạm quy tắc gây thiệt hại trực tiếp <strong>-$${Number(leaks.costUsd || 0).toLocaleString('en-US')} (-${Number(leaks.costR || 0).toFixed(2)}R)</strong> (PnL nhóm vi phạm: <strong>${fmtUsd(leaks.netPnl)}</strong>). Nếu loại bỏ các lỗi này, nhóm lệnh sạch kỷ luật đạt <strong>${fmtUsd(leaks.cleanNetPnl)} (${fmtR(leaks.cleanNetR)})</strong>!</span>
            </div>
          `
          }

          <div class="grid-2">
            <div class="kpi-card">
              <span class="kpi-label">Nhóm Lệnh Sạch Kỷ Luật</span>
              <span class="kpi-value text-win">${fmtUsd(leaks.cleanNetPnl)}</span>
              <span class="kpi-sub">${leaks.cleanCount} lệnh · ${fmtR(leaks.cleanNetR)}</span>
            </div>
            <div class="kpi-card">
              <span class="kpi-label">Nhóm Lệnh Vi Phạm Quy Tắc (Leak Cost)</span>
              <span class="kpi-value ${hasLeaks ? 'text-loss' : 'text-secondary'}">${hasLeaks ? `-$${Number(leaks.costUsd || 0).toLocaleString('en-US')}` : '$0'}</span>
              <span class="kpi-sub">${
                hasLeaks
                  ? `${leaks.count} lệnh vi phạm · Thiệt hại -${Number(leaks.costR || 0).toFixed(2)}R · Ròng ${fmtUsd(leaks.netPnl)}`
                  : '0 lệnh vi phạm · Thiệt hại 0.00R · Kỷ luật 100%'
              }</span>
            </div>
          </div>

          ${
            leaks.byTag && leaks.byTag.length > 0
              ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Loại Lỗi Vi Phạm (Mistake Tag)</th>
                    <th class="num">Số lần mắc</th>
                    <th class="num">Thiệt hại ($)</th>
                    <th class="num">Thiệt hại (R)</th>
                    <th class="num">PnL Ròng Nhóm</th>
                  </tr>
                </thead>
                <tbody>
                  ${leaks.byTag
                    .map(
                      (row) => `
                    <tr>
                      <td><span class="badge badge-danger">${escapeHtml(row.tag)}</span></td>
                      <td class="num fw-600">${row.count}</td>
                      <td class="num text-loss fw-700">-$${Number(row.costUsd || 0).toLocaleString('en-US')}</td>
                      <td class="num text-loss">-${Number(row.costR || 0).toFixed(2)}R</td>
                      <td class="num ${row.netPnl >= 0 ? 'text-win' : 'text-loss'}">${fmtUsd(row.netPnl)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `
              : ''
          }
        </div>
      </div>
    `;

    wireCommonHeaderActions();

    // Wire Equity Metric Toggle
    container.querySelectorAll('[data-anl-metric]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.equityMetric = btn.dataset.anlMetric;
        render();
      });
    });

    // Wire Equity SVG Tooltip (mouse, touch click, keyboard focus)
    const eqWrap = container.querySelector('#anl-equity-wrap');
    const tooltip = container.querySelector('#anl-equity-tooltip');
    const curve = d.equityCurve || [];

    if (eqWrap && tooltip && curve.length > 0) {
      const showPointTooltip = (g) => {
        const idx = Number(g.dataset.ptIdx);
        const pt = curve[idx];
        if (!pt) return;
        tooltip.innerHTML = `
          <div class="fw-700">#${pt.index} · ${escapeHtml(pt.date)} ${escapeHtml(pt.time || '')}</div>
          <div class="text-secondary">${escapeHtml(pt.asset)} ${escapeHtml(pt.direction)} · ${escapeHtml(pt.model)}</div>
          <div class="mono fw-700 ${pt.pnlUsd >= 0 ? 'text-win' : 'text-loss'}">
            Lệnh: ${fmtUsd(pt.pnlUsd)} (${fmtR(pt.rMultiple)})
          </div>
          <div class="mono text-xs text-cyan">
            Lũy kế: ${fmtUsd(pt.cumPnlUsd)} (${fmtR(pt.cumR)})
          </div>
        `;
        tooltip.hidden = false;

        const wrapRect = eqWrap.getBoundingClientRect();
        const ptRect = g.getBoundingClientRect();
        const maxLeft = Math.max(8, wrapRect.width - 205);
        let left = ptRect.left - wrapRect.left + 14;
        if (left > maxLeft) left = Math.max(8, ptRect.left - wrapRect.left - 195);
        const top = Math.max(8, ptRect.top - wrapRect.top - 12);
        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
      };

      eqWrap.querySelectorAll('.anl-pt-group').forEach((g) => {
        g.addEventListener('mouseenter', () => showPointTooltip(g));
        g.addEventListener('focus', () => showPointTooltip(g));
        g.addEventListener('click', (e) => {
          e.stopPropagation();
          showPointTooltip(g);
        });
        g.addEventListener('mouseleave', () => {
          tooltip.hidden = true;
        });
        g.addEventListener('blur', () => {
          tooltip.hidden = true;
        });
      });

      eqWrap.addEventListener('click', () => {
        tooltip.hidden = true;
      });
    }
  }

  ctx.onNavigate('analytics', async () => {
    await loadAnalytics();
    render();
  });

  ctx.onDataChanged(async () => {
    await loadAnalytics();
    render();
  });

  await loadAnalytics();
  render();
}
