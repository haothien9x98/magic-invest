/**
 * Live Chart (TradingView Lightweight Charts™ + Optional TV Widget),
 * Multi-Source Data Connectors (MT5 Bridge / OANDA API / Yahoo Live / ICT Simulator),
 * & Real-Time Signal Radar (#view-signals)
 */

import { isStaticMode } from './api.js';

const ASSET_LABELS = {
  XAUUSD: { name: 'XAUUSD / Gold', tvSymbol: 'OANDA:XAUUSD', short: 'XAUUSD' },
  US100: { name: 'NAS100 (US100)', tvSymbol: 'NASDAQ:NDX', short: 'NAS100' },
  SP500: { name: 'SP500 / S&P 500', tvSymbol: 'SP:SPX', short: 'SP500' },
};

const TIMEFRAMES = ['M1', 'M4', 'M5', 'M15', 'H1', '7H'];

const PROVIDER_LABELS = {
  yahoo_live: 'Yahoo Futures Xem Thử (NQ=F / ES=F / GC=F)',
  mt5: 'MT5 Local Bridge (Exness / The5ers)',
  oanda: 'OANDA v20 Practice / Live API',
  simulator: 'ICT Live Simulator (Test Offline)',
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtPrice(val, asset = 'US100') {
  const num = Number(val);
  if (!Number.isFinite(num)) return '--';
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: asset === 'SP500' || asset === 'XAUUSD' ? 2 : 2,
  });
}

function formatVnShort(unixSec) {
  const shifted = (Math.floor(unixSec) + 7 * 3600) * 1000;
  const d = new Date(shifted);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mo = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}/${mo} ${hh}:${mm}`;
}

function formatDetectedTime(iso) {
  if (!iso) return '';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const shifted = new Date(ms + 7 * 3600 * 1000);
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  const ss = String(shifted.getUTCSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function formatSignalDateTimeVn(sig) {
  const rawTime = Number(sig?.time);
  const createdMs = Date.parse(sig?.createdAt || '');
  const ms =
    Number.isFinite(rawTime) && rawTime > 0
      ? rawTime * 1000
      : Number.isFinite(createdMs)
        ? createdMs
        : NaN;
  if (!Number.isFinite(ms)) return '';
  const shifted = new Date(ms + 7 * 3600 * 1000);
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  const mo = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = shifted.getUTCFullYear();
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${dd}/${mo}/${yyyy} ${hh}:${mm}`;
}

function playSignalChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ac = new AudioCtx();
    const now = ac.currentTime;

    const osc1 = ac.createOscillator();
    const gain1 = ac.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(880, now);
    osc1.frequency.exponentialRampToValueAtTime(1174.66, now + 0.14);
    gain1.gain.setValueAtTime(0.08, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc1.connect(gain1);
    gain1.connect(ac.destination);
    osc1.start(now);
    osc1.stop(now + 0.29);

    setTimeout(() => ac.close().catch(() => {}), 400);
  } catch {
    // Ignore Web Audio restriction before first user gesture
  }
}

function fireDesktopNotification(sig, ctx) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    const dirLabel = sig.direction === 'Buy' ? 'BUY' : 'SELL';
    const dtStr = formatSignalDateTimeVn(sig);
    const n = new Notification(
      `${dirLabel} ${sig.asset} [${sig.timeframe}]${dtStr ? ` · ${dtStr}` : ''} · Hạng ${sig.grade}`,
      {
        body: `${sig.pattern} · Entry ${sig.entryPrice} | SL ${sig.slPrice} | TP1.5R ${sig.tp15R}`,
        tag: sig.id,
      }
    );
    n.onclick = () => {
      window.focus();
      ctx.navigateTo('signals');
      n.close();
    };
  } catch {
    // Ignore OS notification block
  }
}

function resolveChartTheme(themeMode) {
  const isDark = themeMode === 'dark';
  return {
    bg: isDark ? '#111827' : '#ffffff',
    text: isDark ? '#cbd5e1' : '#334155',
    grid: isDark ? 'rgba(148, 163, 184, 0.08)' : '#f1f5f9',
    border: isDark ? '#243045' : '#e2e8f0',
    crosshair: isDark ? '#64748b' : '#94a3b8',
  };
}

export async function initSignals(container, ctx) {
  const state = {
    asset: 'US100',
    timeframe: 'M4',
    chartMode: 'lightweight', // 'lightweight' | 'tv_widget'
    radarFilter: 'aplus_focus', // 'aplus_focus' | 'XAUUSD' | 'US100' | 'all' | 'Buy' | 'Sell'
    settingsOpen: false,
    snapshot: null,
    config: null,
    signals: [],
    selectedSignalId: null,
    showSessionLines: true,
    showFvgLines: true,
    loading: true,
    lastSseConnected: false,
  };

  function getFocusConfig() {
    const rawFocus = state.config?.alerts?.focusAssets;
    const focusAssets =
      Array.isArray(rawFocus) && rawFocus.length > 0
        ? rawFocus.map((a) => String(a).toUpperCase())
        : ['XAUUSD', 'US100'];
    const minScore = Number.isFinite(Number(state.config?.alerts?.minQualityScore))
      ? Number(state.config.alerts.minQualityScore)
      : 80;
    return { focusAssets, minScore };
  }

  function isCleanAPlusFocusSignal(sig) {
    if (!sig) return false;
    const { focusAssets, minScore } = getFocusConfig();
    const isClean =
      String(sig.grade || '').toUpperCase() === 'A+' &&
      (!Array.isArray(sig.warnings) || sig.warnings.length === 0);
    const meetsScore = sig.qualityScore == null || Number(sig.qualityScore) >= minScore;
    return isClean && focusAssets.includes(String(sig.asset || '').toUpperCase()) && meetsScore;
  }

  let chart = null;
  let candleSeries = null;
  let activePriceLines = [];
  let resizeObserver = null;
  let sse = null;
  let refreshTimer = null;

  function updateSidebarBadge() {
    const badge = document.getElementById('nav-badge-signals');
    if (badge) {
      const count = state.signals.length;
      badge.textContent = count > 0 ? String(count) : 'LIVE';
    }
  }

  function renderShell() {
    container.innerHTML = `
      <div class="sig-shell">
        <div class="page-header-row">
          <div>
            <h1 class="page-title">Biểu Đồ Trực Tiếp &amp; Radar Tín Hiệu ICT</h1>
            <p class="page-subtitle">
              Tổng hợp nến <strong>M4</strong> &amp; <strong>7H Opening Price</strong> từ MT5 (Exness / The5ers), OANDA API hoặc nguồn xem thử · Lọc 20:30, FVG Chain, SMT &amp; bắn cảnh báo đa kênh.
            </p>
          </div>
          <div class="sig-status-strip">
            <span class="badge badge-neutral" id="sig-provider-badge">Đang kết nối...</span>
            <button type="button" class="btn btn-sm btn-secondary" id="sig-btn-sim">Bắn tín hiệu thử</button>
            <button type="button" class="btn btn-sm btn-secondary" id="sig-btn-notif">Bật thông báo Windows</button>
            <button type="button" class="btn btn-sm btn-primary" id="sig-btn-toggle-settings">⚙ Kết nối &amp; Cảnh báo</button>
          </div>
        </div>

        <div id="sig-mt5-waiting-banner"></div>

        <!-- 3 Live Asset Ticker Cards -->
        <div class="sig-ticker-grid" id="sig-ticker-grid"></div>

        <!-- Collapsible Settings Panel -->
        <div id="sig-settings-host" hidden></div>

        <!-- Main Split Workspace: Chart + Radar -->
        <div class="sig-workspace">
          <section class="sig-chart-card">
            <div class="sig-chart-toolbar">
              <div class="sig-tf-group" id="sig-tf-group">
                ${TIMEFRAMES.map(
                  (tf) =>
                    `<button type="button" class="sig-tf-btn ${state.timeframe === tf ? 'active' : ''}" data-tf="${tf}">${tf}</button>`
                ).join('')}
              </div>

              <div class="sig-overlay-pills">
                <label class="chip-toggle">
                  <input type="checkbox" id="sig-chk-sessions" ${state.showSessionLines ? 'checked' : ''} />
                  <span>Mốc Phiên &amp; 7H OP</span>
                </label>
                <label class="chip-toggle">
                  <input type="checkbox" id="sig-chk-fvg" ${state.showFvgLines ? 'checked' : ''} />
                  <span>FVG</span>
                </label>
                <div class="btn-group">
                  <button type="button" class="sig-tf-btn ${state.chartMode === 'lightweight' ? 'active' : ''}" data-chart-mode="lightweight">Biểu Đồ ICT</button>
                  <button type="button" class="sig-tf-btn ${state.chartMode === 'tv_widget' ? 'active' : ''}" data-chart-mode="tv_widget">TradingView Widget</button>
                </div>
              </div>
            </div>

            <div class="sig-chart-stage" id="sig-chart-stage">
              <div class="sig-chart-legend" id="sig-chart-legend">Đang nạp dữ liệu nến...</div>
              <div class="sig-chart-canvas" id="sig-chart-canvas"></div>
              <div class="sig-chart-canvas" id="sig-tv-widget-host" hidden></div>
            </div>

            <div class="sig-guardrail-bar" id="sig-guardrail-bar"></div>
          </section>

          <aside class="sig-radar-card">
            <div class="sig-radar-header">
              <div class="flex-between">
                <div>
                  <div class="card-title">Radar Tín Hiệu A+ Chọn Lọc</div>
                  <div class="text-xs text-muted" id="sig-radar-subtitle">Tập trung XAUUSD &amp; NAS100 · Hạng A+ ≥ 80đ</div>
                </div>
                <button type="button" class="btn btn-xs btn-ghost" id="sig-btn-clear-signals">Xóa log</button>
              </div>
              <div class="sig-tf-group" id="sig-radar-filters">
                <button type="button" class="sig-tf-btn ${state.radarFilter === 'aplus_focus' ? 'active' : ''}" data-rfilter="aplus_focus">⭐ A+ XAU/NAS</button>
                <button type="button" class="sig-tf-btn ${state.radarFilter === 'XAUUSD' ? 'active' : ''}" data-rfilter="XAUUSD">XAUUSD</button>
                <button type="button" class="sig-tf-btn ${state.radarFilter === 'US100' ? 'active' : ''}" data-rfilter="US100">NAS100</button>
                <button type="button" class="sig-tf-btn ${state.radarFilter === 'all' ? 'active' : ''}" data-rfilter="all">Tất cả</button>
                <button type="button" class="sig-tf-btn ${state.radarFilter === 'Buy' ? 'active' : ''}" data-rfilter="Buy">Buy</button>
                <button type="button" class="sig-tf-btn ${state.radarFilter === 'Sell' ? 'active' : ''}" data-rfilter="Sell">Sell</button>
              </div>
            </div>

            <div class="sig-radar-list" id="sig-radar-list"></div>
          </aside>
        </div>
      </div>
    `;

    wireShellEvents();
    initLightweightChart();
  }

  function initLightweightChart() {
    const canvasHost = container.querySelector('#sig-chart-canvas');
    if (!canvasHost || typeof window.LightweightCharts === 'undefined') return;

    const themeColors = resolveChartTheme(ctx.getSettings().theme);
    chart = window.LightweightCharts.createChart(canvasHost, {
      width: canvasHost.clientWidth || 720,
      height: canvasHost.clientHeight || 460,
      layout: {
        background: { type: 'solid', color: themeColors.bg },
        textColor: themeColors.text,
        fontFamily: "'Inter', system-ui, sans-serif",
        fontSize: 11.5,
      },
      grid: {
        vertLines: { color: themeColors.grid },
        horzLines: { color: themeColors.grid },
      },
      crosshair: {
        mode: 0,
        vertLine: { color: themeColors.crosshair, width: 1, style: 2 },
        horzLine: { color: themeColors.crosshair, width: 1, style: 2 },
      },
      rightPriceScale: {
        borderColor: themeColors.border,
      },
      timeScale: {
        borderColor: themeColors.border,
        timeVisible: true,
        secondsVisible: false,
        tickMarkFormatter: (time) => formatVnShort(time).split(' ')[1],
      },
      localization: {
        timeFormatter: (time) => `${formatVnShort(time)} VN`,
      },
    });

    candleSeries = chart.addCandlestickSeries({
      upColor: '#059669',
      downColor: '#e11d48',
      borderUpColor: '#047857',
      borderDownColor: '#be123c',
      wickUpColor: '#047857',
      wickDownColor: '#be123c',
    });

    chart.subscribeCrosshairMove((param) => {
      const legendEl = container.querySelector('#sig-chart-legend');
      if (!legendEl || !state.snapshot) return;
      const candles = state.snapshot.candles || [];
      if (candles.length === 0) return;

      let bar = candles[candles.length - 1];
      if (param && param.time && param.seriesData) {
        const hovered = param.seriesData.get(candleSeries);
        if (hovered) bar = { time: param.time, ...hovered };
      }
      legendEl.innerHTML = `
        <strong>${escapeHtml(state.asset)} · ${escapeHtml(state.timeframe)}</strong>
        <span>${escapeHtml(formatVnShort(bar.time))} VN</span>
        <span>O <strong>${fmtPrice(bar.open, state.asset)}</strong></span>
        <span>H <strong style="color:var(--accent-emerald)">${fmtPrice(bar.high, state.asset)}</strong></span>
        <span>L <strong style="color:var(--accent-rose)">${fmtPrice(bar.low, state.asset)}</strong></span>
        <span>C <strong>${fmtPrice(bar.close, state.asset)}</strong></span>
      `;
    });

    resizeObserver = new ResizeObserver((entries) => {
      if (!chart || state.chartMode !== 'lightweight') return;
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width);
        const h = Math.floor(entry.contentRect.height);
        if (w > 40 && h > 40) {
          chart.applyOptions({ width: w, height: h });
        }
      }
    });
    resizeObserver.observe(canvasHost);
  }

  function applyChartTheme() {
    if (!chart) return;
    const t = resolveChartTheme(ctx.getSettings().theme);
    chart.applyOptions({
      layout: { background: { type: 'solid', color: t.bg }, textColor: t.text },
      grid: { vertLines: { color: t.grid }, horzLines: { color: t.grid } },
      rightPriceScale: { borderColor: t.border },
      timeScale: { borderColor: t.border },
    });
    if (state.chartMode === 'tv_widget') renderTradingViewWidget();
  }

  function clearPriceLines() {
    if (!candleSeries) return;
    for (const line of activePriceLines) {
      try {
        candleSeries.removePriceLine(line);
      } catch {
        // ignore
      }
    }
    activePriceLines = [];
  }

  function addLine(price, color, title, lineStyle = 2, lineWidth = 1) {
    if (!candleSeries || !Number.isFinite(Number(price))) return;
    const line = candleSeries.createPriceLine({
      price: Number(price),
      color,
      lineWidth,
      lineStyle,
      axisLabelVisible: true,
      title,
    });
    activePriceLines.push(line);
  }

  function renderTradingViewWidget() {
    const widgetHost = container.querySelector('#sig-tv-widget-host');
    if (!widgetHost) return;
    const spec = ASSET_LABELS[state.asset] || ASSET_LABELS.US100;
    const tvTheme = ctx.getSettings().theme === 'dark' ? 'dark' : 'light';
    const tvInterval = state.timeframe === 'M1' ? '1' : state.timeframe === 'M5' ? '5' : state.timeframe === 'M15' ? '15' : state.timeframe === 'H1' ? '60' : '5';
    const src = `https://s.tradingview.com/widgetembed/?frameElementId=mta_tv_widget&symbol=${encodeURIComponent(
      spec.tvSymbol
    )}&interval=${tvInterval}&hidesidetoolbar=0&symboledit=1&saveimage=1&toolbarbg=f1f3f6&theme=${tvTheme}&style=1&timezone=Asia%2FBangkok`;

    widgetHost.innerHTML = `<iframe title="TradingView Widget ${escapeHtml(spec.name)}" src="${escapeHtml(
      src
    )}" style="width:100%;height:100%;border:0;" allowfullscreen loading="lazy"></iframe>`;
  }

  function renderChartData() {
    const snap = state.snapshot;
    const canvasHost = container.querySelector('#sig-chart-canvas');
    const widgetHost = container.querySelector('#sig-tv-widget-host');
    const legendEl = container.querySelector('#sig-chart-legend');

    if (canvasHost && widgetHost && legendEl) {
      const isLightweight = state.chartMode === 'lightweight';
      canvasHost.hidden = !isLightweight;
      legendEl.hidden = !isLightweight;
      widgetHost.hidden = isLightweight;
      if (!isLightweight) {
        renderTradingViewWidget();
        return;
      }
    }

    if (!chart || !candleSeries || !snap) return;
    const candles = Array.isArray(snap.candles) ? snap.candles : [];
    candleSeries.setData(candles);

    const markers = Array.isArray(snap.markers) ? snap.markers : [];
    try {
      candleSeries.setMarkers(markers);
    } catch {
      candleSeries.setMarkers([]);
    }

    clearPriceLines();
    const lv = snap.levels || {};
    const usedLineKeys = new Set();
    const addUniqueLevel = (price, color, title, lineStyle, lineWidth) => {
      if (!Number.isFinite(Number(price))) return;
      const key = `${Number(price).toFixed(2)}_${title.slice(0, 3)}`;
      if (usedLineKeys.has(Number(price).toFixed(2))) return;
      usedLineKeys.add(Number(price).toFixed(2));
      usedLineKeys.add(key);
      addLine(price, color, title, lineStyle, lineWidth);
    };

    if (state.showSessionLines) {
      if (lv.op7h) {
        addUniqueLevel(lv.op7h.price, '#6d28d9', `7H OP (${lv.opHourLabel})`, 0, 2);
      }
      if (lv.activeCr) {
        addUniqueLevel(lv.activeCr.high, '#2563eb', 'CR H1 High', 2, 1);
        addUniqueLevel(lv.activeCr.low, '#2563eb', 'CR H1 Low', 2, 1);
      }
      if (lv.asiaRange) {
        addUniqueLevel(lv.asiaRange.high, '#0284c7', 'Asia High', 3, 1);
        addUniqueLevel(lv.asiaRange.low, '#0284c7', 'Asia Low', 3, 1);
      }
      if (lv.londonRange) {
        addUniqueLevel(lv.londonRange.high, '#047857', 'London H', 3, 1);
        addUniqueLevel(lv.londonRange.low, '#047857', 'London L', 3, 1);
      }
    }

    if (state.showFvgLines && Array.isArray(snap.fvgs)) {
      const lastFvg = snap.fvgs[snap.fvgs.length - 1];
      if (lastFvg) {
        const col = lastFvg.type === 'bull' ? '#059669' : '#d97706';
        addLine(lastFvg.top, col, `${lastFvg.type === 'bull' ? 'FVG+' : 'FVG-'} Top`, 1, 1);
        addLine(lastFvg.bottom, col, `${lastFvg.type === 'bull' ? 'FVG+' : 'FVG-'} Bot`, 1, 1);
      }
    }

    const activeSig =
      state.signals.find((s) => s.id === state.selectedSignalId && s.asset === state.asset) ||
      state.signals.find((s) => s.asset === state.asset);

    if (activeSig) {
      addLine(activeSig.entryPrice, '#0f172a', `Entry ${activeSig.direction}`, 0, 2);
      addLine(activeSig.slPrice, '#be123c', 'SL', 2, 2);
      addLine(activeSig.tightSlPrice, '#d97706', 'Bóp SL', 3, 1);
      addLine(activeSig.tp15R, '#047857', 'TP 1.5R', 2, 2);
      addLine(activeSig.tp2R, '#059669', 'TP 2.0R', 3, 1);
    }

    if (candles.length > 0 && legendEl) {
      const b = candles[candles.length - 1];
      legendEl.innerHTML = `
        <strong>${escapeHtml(state.asset)} · ${escapeHtml(state.timeframe)}</strong>
        <span>${escapeHtml(formatVnShort(b.time))} VN</span>
        <span>O <strong>${fmtPrice(b.open, state.asset)}</strong></span>
        <span>H <strong style="color:var(--accent-emerald)">${fmtPrice(b.high, state.asset)}</strong></span>
        <span>L <strong style="color:var(--accent-rose)">${fmtPrice(b.low, state.asset)}</strong></span>
        <span>C <strong>${fmtPrice(b.close, state.asset)}</strong></span>
      `;
    } else if (legendEl) {
      legendEl.innerHTML = `<strong>${escapeHtml(state.asset)} · ${escapeHtml(state.timeframe)}</strong> <span>Đang chờ dữ liệu nến M1...</span>`;
    }

    const cw = canvasHost?.clientWidth || 0;
    const ch = canvasHost?.clientHeight || 0;
    if (cw > 40 && ch > 40) {
      chart.applyOptions({ width: cw, height: ch });
    }
    if (candles.length > 85 && state.timeframe !== '7H' && state.timeframe !== 'H1') {
      chart.timeScale().setVisibleLogicalRange({
        from: candles.length - 80,
        to: candles.length + 4,
      });
    } else {
      chart.timeScale().fitContent();
    }
  }

  function renderStatusAndTickers() {
    const status = state.snapshot?.status;
    const badgeEl = container.querySelector('#sig-provider-badge');
    const waitingHost = container.querySelector('#sig-mt5-waiting-banner');
    const quotes = status?.quotes || state.snapshot?.quotes || {};

    if (badgeEl && status) {
      const staticMode = isStaticMode() || Boolean(status.staticMode);
      const label = PROVIDER_LABELS[status.provider] || status.provider;
      let cls = 'badge badge-win';
      let txt = staticMode ? 'GitHub Pages · ICT Simulator' : `LIVE · ${label}`;
      if (status.state === 'waiting_mt5') {
        cls = 'badge badge-amber';
        txt = `Chờ EA MT5 kết nối...`;
      } else if (status.state === 'waiting_config') {
        cls = 'badge badge-amber';
        txt = `Chờ Token OANDA...`;
      } else if (status.state === 'error') {
        cls = 'badge badge-loss';
        txt = `Lỗi nguồn dữ liệu`;
      }
      badgeEl.className = cls;
      badgeEl.textContent = txt;
    }

    if (waitingHost && status) {
      if (isStaticMode() || status.staticMode) {
        waitingHost.innerHTML = `
          <div class="alert alert-info">
            <div>
              <strong>Chế độ GitHub Pages (Web Tĩnh):</strong>
              Biểu đồ &amp; tín hiệu đang chạy bằng <strong>ICT Simulator trên trình duyệt</strong>. Để nhận dữ liệu nến thật (Yahoo/OANDA/MT5) và bắn cảnh báo qua 6 kênh Discord / Telegram, hãy chạy <code>npm start</code> (<code>node server.js</code>) trong thư mục <code>web-app/</code> trên máy hoặc VPS.
            </div>
          </div>
        `;
      } else if (status.provider === 'mt5' && !status.mt5?.connected) {
        waitingHost.innerHTML = `
          <div class="alert alert-warning">
            <div>
              <strong>MT5 Local Bridge chưa nhận được gói tin từ MetaTrader 5:</strong>
              Mở <strong>Kết nối &amp; Cảnh báo</strong> để tải EA <code>MagicTrader_ICT_Bridge.mq5</code>, bật <code>Allow WebRequest</code> cho <code>http://127.0.0.1:3456</code> và gắn EA lên 1 chart trong MT5. Trong lúc chờ bạn vẫn có thể bấm <strong>Bắn tín hiệu thử</strong>.
            </div>
          </div>
        `;
      } else if (status.lastError && status.state === 'error') {
        waitingHost.innerHTML = `
          <div class="alert alert-danger">
            <div><strong>Cảnh báo nguồn dữ liệu:</strong> ${escapeHtml(status.lastError)}</div>
          </div>
        `;
      } else {
        waitingHost.innerHTML = '';
      }
    }

    const tickerGrid = container.querySelector('#sig-ticker-grid');
    if (tickerGrid) {
      const { focusAssets } = getFocusConfig();
      tickerGrid.innerHTML = ['XAUUSD', 'US100', 'SP500']
        .map((asset) => {
          const spec = ASSET_LABELS[asset];
          const q = quotes[asset];
          const barsCount = status?.barCounts?.[asset] || 0;
          const isActive = state.asset === asset;
          const isFocus = focusAssets.includes(asset);
          const chg = Number(q?.changePct || 0);
          const chgBadge =
            chg >= 0
              ? `<span class="badge badge-win mono">+${chg.toFixed(2)}%</span>`
              : `<span class="badge badge-loss mono">${chg.toFixed(2)}%</span>`;
          const focusPill = isFocus
            ? '<span class="sig-ticker-focus-badge">⭐ Trọng tâm A+</span>'
            : '<span class="sig-ticker-peer-badge">SMT Peer</span>';

          return `
            <button type="button" class="sig-ticker-card ${isFocus ? 'focus' : ''} ${isActive ? 'active' : ''}" data-select-asset="${asset}">
              <div class="sig-ticker-head">
                <span class="sig-ticker-name">${escapeHtml(spec.name)}</span>
                <div style="display:flex;align-items:center;gap:4px;">${focusPill}${q ? chgBadge : '<span class="badge badge-neutral">Chưa có nến</span>'}</div>
              </div>
              <div class="sig-ticker-price">${q ? fmtPrice(q.last, asset) : '--'}</div>
              <div class="sig-ticker-meta">
                <span>${escapeHtml(q?.sourceLabel || 'Đang đồng bộ')}</span>
                <span class="mono">${barsCount} nến M1 · ${q?.spread > 0 ? `Spread ${q.spread}` : 'Live'}</span>
              </div>
            </button>
          `;
        })
        .join('');
    }
  }

  function renderGuardrails() {
    const bar = container.querySelector('#sig-guardrail-bar');
    const snap = state.snapshot;
    if (!bar || !snap) return;
    const g = snap.guardrails || {};
    const lv = snap.levels || {};
    const { focusAssets, minScore } = getFocusConfig();
    const minGrade = state.config?.alerts?.minGrade || 'A+';
    const focusLabel = focusAssets.map((a) => (a === 'US100' ? 'NAS100' : a)).join(' & ');

    bar.innerHTML = `
      <div class="sig-guard-item ${g.ny2030Blocked ? 'warn' : 'ok'}">
        <strong>Bộ Lọc ${escapeHtml(lv.nyOpenLabel || '20:30')} NY Open</strong><br />
        <span class="text-secondary">${escapeHtml(g.ny2030Message || 'Bình thường')}</span>
      </div>
      <div class="sig-guard-item ${g.fvgChainWarning ? 'warn' : 'ok'}">
        <strong>Động Lượng Chuỗi FVG</strong><br />
        <span class="text-secondary">${
          g.fvgChainWarning
            ? `Cảnh báo: ${g.fvgChainCount} FVG ngược hướng liên tiếp (tránh chặn tàu)`
            : 'An toàn — Không có chuỗi FVG cản mạnh'
        }</span>
      </div>
      <div class="sig-guard-item ${g.smtState && g.smtState !== 'none' ? 'ok' : ''}">
        <strong>SMT (NAS100 vs SP500)</strong><br />
        <span class="text-secondary">${escapeHtml(g.smtMessage || 'Chưa phân kỳ')}</span>
      </div>
      <div class="sig-guard-item ${g.nearFuturesCutoff ? 'warn' : ''}">
        <strong>7H OP (${escapeHtml(lv.opHourLabel || '19:00')}) · Quỹ Futures 00:00</strong><br />
        <span class="text-secondary">${
          lv.op7h ? `OP: ${fmtPrice(lv.op7h.price, state.asset)}` : 'Chưa đủ dữ liệu OP 7H'
        } ${g.nearFuturesCutoff ? '· SẮP 00:00 CẮT LỆNH!' : ''}</span>
      </div>
      <div class="sig-guard-item ${g.inKillzone ? 'ok' : ''}">
        <strong>Chọn Lọc A+ (${escapeHtml(focusLabel)})</strong><br />
        <span class="text-secondary">${escapeHtml(g.killzoneLabel || 'Ngoài Killzone')}${g.atrPoints ? ` · ATR M4 ${g.atrPoints}pt` : ''} · Ngưỡng ${escapeHtml(minGrade)} ≥ ${minScore}đ</span>
      </div>
    `;
  }

  function renderRadarList() {
    const listEl = container.querySelector('#sig-radar-list');
    if (!listEl) return;
    const { focusAssets, minScore } = getFocusConfig();
    const subtitleEl = container.querySelector('#sig-radar-subtitle');
    const aPlusFocusCount = state.signals.filter(isCleanAPlusFocusSignal).length;
    if (subtitleEl) {
      const focusNames = focusAssets.map((a) => (a === 'US100' ? 'NAS100' : a)).join(' & ');
      subtitleEl.textContent = `Tập trung ${focusNames} · ${aPlusFocusCount} kèo A+ đạt ≥ ${minScore}đ`;
    }

    const filtered = state.signals.filter((s) => {
      if (state.radarFilter === 'aplus_focus') return isCleanAPlusFocusSignal(s);
      if (state.radarFilter === 'XAUUSD') return s.asset === 'XAUUSD';
      if (state.radarFilter === 'US100') return s.asset === 'US100';
      if (state.radarFilter === 'top') return s.grade === 'A+' || s.grade === 'A';
      if (state.radarFilter === 'Buy') return s.direction === 'Buy';
      if (state.radarFilter === 'Sell') return s.direction === 'Sell';
      return true;
    });

    if (filtered.length === 0) {
      const emptyTitle =
        state.radarFilter === 'aplus_focus'
          ? 'Chưa có kèo A+ đạt ngưỡng lọc trên XAUUSD / NAS100'
          : 'Chưa có tín hiệu khớp bộ lọc';
      listEl.innerHTML = `
        <div class="empty-state" style="padding:24px 12px;">
          <div class="empty-state-title" style="font-size:14px;">${emptyTitle}</div>
          <p class="empty-state-desc" style="font-size:12px;">
            Radar đang chấm điểm A+ (≥ ${minScore}/100) theo Keylevel Phiên/H1, Killzone, Fibo 0.25, 7H OP &amp; SMT. Chuyển tab <strong>Tất cả</strong> để xem cả kèo A/B/Bị lọc hoặc bấm <strong>Bắn tín hiệu thử</strong>.
          </p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered
      .map((sig) => {
        const isBlocked = sig.grade === 'BLOCKED' || (sig.warnings && sig.warnings.length > 0);
        const isAPlus = !isBlocked && String(sig.grade || '').toUpperCase() === 'A+';
        const cls = isBlocked ? 'blocked' : sig.direction === 'Buy' ? 'buy' : 'sell';
        const aPlusCls = isAPlus ? 'aplus' : '';
        const isSel = sig.id === state.selectedSignalId;
        const assetLabel = sig.asset === 'US100' ? 'NAS100 (US100)' : sig.asset;
        const dirBadge =
          sig.direction === 'Buy'
            ? '<span class="badge badge-win">BUY</span>'
            : '<span class="badge badge-loss">SELL</span>';
        const scorePart = sig.qualityScore != null ? ` · ${Math.round(sig.qualityScore)}/100` : '';
        const gradeBadge = isBlocked
          ? '<span class="badge badge-amber">BỊ LỌC</span>'
          : isAPlus
            ? `<span class="badge badge-win mono" title="${escapeHtml(sig.probabilityLabel || 'Xác suất cao A+')}">⭐ A+${escapeHtml(scorePart)}</span>`
            : `<span class="badge badge-cyan mono">Hạng ${escapeHtml(sig.grade)}${escapeHtml(scorePart)}</span>`;
        const deliveryItems = Array.isArray(sig.delivery)
          ? sig.delivery.filter((d) => d && !d.skipped)
          : [];
        const detected = formatDetectedTime(sig.createdAt);
        const outcome = !sig.isTest && sig.grade !== 'BLOCKED' ? sig.outcome : null;
        let outcomeBadgeHtml = '';
        if (outcome?.status === 'TP') {
          const rStr = Number(outcome.realizedR) > 0 ? `+${outcome.realizedR}R` : '+1.5R';
          outcomeBadgeHtml = `<span class="badge badge-win mono sig-outcome-badge" title="Đã chạm TP theo nến M1 thực tế">✅ TP ${escapeHtml(rStr)}</span>`;
        } else if (outcome?.status === 'SL') {
          outcomeBadgeHtml =
            '<span class="badge badge-loss mono sig-outcome-badge" title="Đã chạm SL theo nến M1 thực tế">❌ SL -1R</span>';
        } else if (outcome?.status === 'EXPIRED') {
          outcomeBadgeHtml =
            '<span class="badge badge-neutral sig-outcome-badge" title="Hết hạn 24h chưa chạm TP/SL">⌛ Hết hạn</span>';
        } else if (outcome?.status === 'OPEN') {
          outcomeBadgeHtml =
            '<span class="badge badge-cyan sig-outcome-badge" title="Đang theo dõi nến M1 để chốt TP/SL">⏳ Đang chạy</span>';
        }

        let deliveryHtml = '';
        if (deliveryItems.length > 0) {
          deliveryHtml = `<div class="chip-group" style="gap:4px;">${outcomeBadgeHtml}${deliveryItems
            .map((d) => {
              const label =
                d.channel === 'discord'
                  ? 'Discord'
                  : d.channel === 'discord_aplus'
                    ? 'Kèo A+'
                    : d.channel === 'discord_session'
                      ? 'Cảnh báo phiên'
                      : d.channel === 'telegram'
                        ? 'Telegram'
                        : d.channel;
              if (d.ok) {
                return `<span class="badge badge-win" title="Đã gửi ${escapeHtml(label)} thành công">${escapeHtml(label)} ✓</span>`;
              }
              const errTip = d.error ? `${label} lỗi: ${d.error}` : `Gửi ${label} thất bại`;
              return `<span class="badge badge-loss" title="${escapeHtml(errTip)}">${escapeHtml(label)} ✕</span>`;
            })
            .join('')}</div>`;
        } else if (sig.grade === 'BLOCKED') {
          deliveryHtml =
            '<div class="chip-group" style="gap:4px;"><span class="badge badge-neutral" title="Tín hiệu bị bộ lọc kỷ luật chặn, không tự động đẩy ra Discord/Telegram">Không đẩy (Bị lọc)</span></div>';
        } else {
          deliveryHtml =
            `<div class="chip-group" style="gap:4px;">${outcomeBadgeHtml}<span class="badge badge-neutral" title="Tín hiệu nạp từ lịch sử trước lúc bật/cập nhật server — bấm Gửi Discord/TG để đẩy thủ công">Chưa gửi ngoài</span></div>`;
        }

        const thumbHtml = sig.chartImageUrl
          ? `<button type="button" class="sig-chart-thumb" data-act-zoom-chart="${escapeHtml(sig.id)}" title="Bấm để phóng to ảnh biểu đồ lúc vào lệnh">
               <img src="${escapeHtml(sig.chartImageUrl)}" alt="Chart ${escapeHtml(sig.asset)} ${escapeHtml(sig.timeframe)}" loading="lazy" />
             </button>`
          : '';

        const headerDateTime = formatSignalDateTimeVn(sig);
        const sb = sig.scoreBreakdown;
        const scoreStripHtml = sb
          ? `<div class="sig-score-strip" title="Điểm chất lượng 5 trụ cột A+ (thang 100)">
               <span class="sig-score-pill">TK ${sb.liquidity}/25</span>
               <span class="sig-score-pill">KZ ${sb.killzone}/20</span>
               <span class="sig-score-pill">Nến ${sb.execution}/20</span>
               <span class="sig-score-pill">HTF ${sb.htfContext}/20</span>
               <span class="sig-score-pill">SMT/SL ${sb.smtAndRisk}/15</span>
               ${sig.probabilityLabel ? `<span class="sig-score-pill" style="color:var(--accent-emerald)">${escapeHtml(sig.probabilityLabel)}</span>` : ''}
             </div>`
          : '';

        return `
          <article class="sig-signal-item ${cls} ${aPlusCls} ${isSel ? 'selected' : ''}" data-sig-id="${escapeHtml(sig.id)}">
            <div class="flex-between">
              <div class="flex-wrap gap-1" style="display:flex;align-items:center;gap:6px;">
                <strong class="mono">${escapeHtml(assetLabel)}</strong>
                ${dirBadge}
                <span class="badge badge-neutral mono">${escapeHtml(sig.timeframe)}</span>
                ${
                  headerDateTime
                    ? `<span class="badge badge-neutral mono sig-title-dt" title="Thời gian nến (UTC+7)">${escapeHtml(headerDateTime)}</span>`
                    : ''
                }
                ${sig.isTest ? '<span class="badge badge-amber">TEST</span>' : ''}
              </div>
              ${gradeBadge}
            </div>

            <div class="text-xs fw-600" style="color:var(--text-primary);">${escapeHtml(sig.pattern)} · <span class="text-muted">${escapeHtml(sig.model)}</span></div>
            <div class="text-xs text-muted">Nến ${escapeHtml(sig.timeLabel)}${detected ? ` · Phát hiện ${escapeHtml(detected)}` : ''}${sig.killzoneLabel ? ` · ${escapeHtml(sig.killzoneLabel)}` : ''}${sig.sessionLabel ? ` · ${escapeHtml(sig.sessionLabel)}` : ''}</div>

            ${scoreStripHtml}

            <div class="sig-levels-grid mono">
              <div class="sig-level-cell"><span>Entry</span><strong>${fmtPrice(sig.entryPrice, sig.asset)}</strong></div>
              <div class="sig-level-cell"><span>SL (${sig.slPoints}pt)</span><strong style="color:var(--accent-rose)">${fmtPrice(sig.slPrice, sig.asset)}</strong></div>
              <div class="sig-level-cell"><span>Bóp SL</span><strong style="color:var(--accent-amber)">${fmtPrice(sig.tightSlPrice, sig.asset)}</strong></div>
              <div class="sig-level-cell"><span>TP 1.5R / 2R</span><strong style="color:var(--accent-emerald)">${fmtPrice(sig.tp15R, sig.asset)}</strong></div>
            </div>

            <div class="chip-group">
              ${(sig.confluences || []).map((c) => `<span class="chip">${escapeHtml(c)}</span>`).join('')}
            </div>

            ${
              isBlocked && sig.warnings?.length
                ? `<div class="text-xs" style="color:var(--accent-rose);font-weight:600;">⚠ ${escapeHtml(sig.warnings.join(' · '))}</div>`
                : ''
            }
            ${thumbHtml}
            ${deliveryHtml}

            <div class="flex-wrap" style="display:flex;gap:6px;flex-wrap:wrap;padding-top:4px;border-top:1px solid var(--border-subtle);">
              <button type="button" class="btn btn-xs btn-secondary" data-act-focus="${escapeHtml(sig.id)}">Xem trên Chart</button>
              <button type="button" class="btn btn-xs btn-ghost" data-act-zoom-chart="${escapeHtml(sig.id)}">📷 Ảnh lệnh</button>
              <button type="button" class="btn btn-xs btn-secondary" data-act-send="${escapeHtml(sig.id)}">↗ Gửi Discord/TG</button>
              <button type="button" class="btn btn-xs btn-primary" data-act-calc="${escapeHtml(sig.id)}">→ Tính Lot</button>
              <button type="button" class="btn btn-xs btn-ghost" data-act-chk="${escapeHtml(sig.id)}">→ Checklist</button>
              <button type="button" class="btn btn-xs btn-ghost" data-act-jrn="${escapeHtml(sig.id)}">→ Nhật Ký</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderSettingsPanel() {
    const host = container.querySelector('#sig-settings-host');
    if (!host) return;
    host.hidden = !state.settingsOpen;
    if (!state.settingsOpen || !state.config) return;

    const cfg = state.config;
    const presets = cfg.brokerPresets || {};
    const mt5Endpoint = `${window.location.origin}/api/market/mt5/ingest`;

    host.innerHTML = `
      <section class="sig-settings-card" id="sig-settings-panel">
        <div class="flex-between">
          <div>
            <h2 class="card-title">Cấu Hình Nguồn Dữ Liệu Real-Time &amp; Kênh Thông Báo</h2>
            <p class="text-xs text-muted">Mọi token OANDA / Telegram / Discord được lưu cục bộ trong <code>web-app/data/market-config.json</code> và tự ẩn khi hiển thị.</p>
          </div>
          <button type="button" class="btn btn-sm btn-ghost" id="sig-close-settings">Đóng ✕</button>
        </div>

        <div class="sig-settings-grid">
          <!-- Column 1: Data Source & MT5 -->
          <div class="sig-settings-sub">
            <div class="card-title" style="font-size:13.5px;">1. Chọn Nguồn Dữ Liệu Chính</div>
            <div class="form-group">
              <label class="form-label" for="cfg-provider">Nguồn Dữ Liệu</label>
              <select id="cfg-provider" class="select">
                <option value="mt5" ${cfg.provider === 'mt5' ? 'selected' : ''}>MT5 Local Bridge (Exness / The5ers / Chuẩn)</option>
                <option value="oanda" ${cfg.provider === 'oanda' ? 'selected' : ''}>OANDA v20 API (Demo / Live)</option>
                <option value="yahoo_live" ${cfg.provider === 'yahoo_live' ? 'selected' : ''}>Yahoo Futures Xem Thử (Mặc định)</option>
                <option value="simulator" ${cfg.provider === 'simulator' ? 'selected' : ''}>ICT Simulator (Chạy thử cuối tuần)</option>
              </select>
            </div>

            <div class="card-title" style="font-size:13px;margin-top:4px;">Cấu Hình MetaTrader 5 Bridge</div>
            <div class="btn-group">
              ${Object.values(presets)
                .map(
                  (p) =>
                    `<button type="button" class="sig-tf-btn ${cfg.mt5?.brokerPreset === p.id ? 'active' : ''}" data-mt5-preset="${escapeHtml(p.id)}">${escapeHtml(p.label.split(' ')[0])}</button>`
                )
                .join('')}
            </div>

            <div class="form-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;">
              <div class="form-group">
                <label class="form-label" for="cfg-mt5-us100">Mã US100</label>
                <input id="cfg-mt5-us100" class="input mono" value="${escapeHtml(cfg.mt5?.symbolMap?.US100 || 'USTECm')}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="cfg-mt5-sp500">Mã SP500</label>
                <input id="cfg-mt5-sp500" class="input mono" value="${escapeHtml(cfg.mt5?.symbolMap?.SP500 || 'US500m')}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="cfg-mt5-xau">Mã XAUUSD</label>
                <input id="cfg-mt5-xau" class="input mono" value="${escapeHtml(cfg.mt5?.symbolMap?.XAUUSD || 'XAUUSDm')}" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Endpoint WebRequest (thêm vào MT5 Options)</label>
              <input class="input mono" readonly value="${escapeHtml(mt5Endpoint)}" />
            </div>

            <div class="form-group">
              <label class="form-label">Bridge Token (tự điền trong EA tải về)</label>
              <input class="input mono" id="cfg-mt5-token" readonly value="${escapeHtml(cfg.mt5?.bridgeSecret || '')}" />
            </div>

            <div class="flex-wrap" style="display:flex;gap:8px;flex-wrap:wrap;">
              <a class="btn btn-sm btn-primary" href="${isStaticMode() ? './mt5/MagicTrader_ICT_Bridge.mq5' : '/api/market/mt5/ea'}" download="MagicTrader_ICT_Bridge.mq5" id="sig-download-ea">⬇ Tải EA MT5 (.mq5)</a>
              <button type="button" class="btn btn-sm btn-secondary" id="sig-view-mt5-guide">Hướng dẫn 4 bước cài MT5</button>
            </div>

            <div class="alert alert-info" id="sig-mt5-guide-box" hidden style="font-size:11.5px;line-height:1.48;">
              <div>
                <strong>4 Bước Cài MT5 Bridge (Exness / The5ers):</strong><br />
                1. MT5 → <strong>Tools → Options (Ctrl+O) → Expert Advisors</strong> → Tích <em>Allow WebRequest for listed URL</em> và thêm <code>http://127.0.0.1:3456</code>.<br />
                2. Bấm <strong>Tải EA MT5 (.mq5)</strong>, chép vào thư mục <code>MT5 → File → Open Data Folder → MQL5\Experts\</code>.<br />
                3. Mở <strong>MetaEditor (F4)</strong>, mở file EA và bấm <strong>Compile (F7)</strong> (0 errors).<br />
                4. Refresh Expert Advisors, kéo thả EA vào <strong>1 chart bất kỳ</strong> và bật nút <strong>Algo Trading</strong>.
              </div>
            </div>
          </div>

          <!-- Column 2: OANDA v20 API -->
          <div class="sig-settings-sub">
            <div class="card-title" style="font-size:13.5px;">2. Cấu Hình OANDA v20 API (Miễn Phí Practice)</div>
            <div class="form-group">
              <label class="form-label" for="cfg-oanda-env">Môi trường</label>
              <select id="cfg-oanda-env" class="select">
                <option value="practice" ${cfg.oanda?.environment === 'practice' ? 'selected' : ''}>Practice (Demo API — api-fxpractice)</option>
                <option value="live" ${cfg.oanda?.environment === 'live' ? 'selected' : ''}>Live (Tài khoản thực — api-fxtrade)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="cfg-oanda-token">OANDA API Token ${cfg.oanda?.hasApiToken ? `(Đã lưu: ${escapeHtml(cfg.oanda.apiTokenMasked)})` : ''}</label>
              <input id="cfg-oanda-token" type="password" class="input mono" placeholder="${cfg.oanda?.hasApiToken ? 'Để trống nếu giữ nguyên token cũ' : 'Dán OANDA Personal Access Token...'}" />
            </div>

            <div class="form-group">
              <label class="form-label" for="cfg-poll-sec">Chu kỳ cập nhật API (giây)</label>
              <input id="cfg-poll-sec" type="number" min="5" max="120" class="input mono" value="${escapeHtml(cfg.pollIntervalSec || 15)}" />
            </div>

            <div class="flex-wrap" style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-secondary" id="sig-test-oanda">Kiểm tra OANDA Token</button>
            </div>

            <div class="alert alert-info" style="margin-top:auto;">
              <div>Lấy Token Practice miễn phí trong trang <strong>OANDA Hub → Manage API Access</strong> (dùng cặp <code>NAS100_USD</code>, <code>SPX500_USD</code>, <code>XAU_USD</code>).</div>
            </div>
          </div>

          <!-- Column 3: Alerts (Web / Telegram / Discord) -->
          <div class="sig-settings-sub">
            <div class="card-title" style="font-size:13.5px;">3. Kênh Thông Báo &amp; Bộ Lọc A+ Xác Suất Cao</div>
            <div class="flex-wrap" style="display:flex;gap:10px;flex-wrap:wrap;">
              <label class="chip-toggle">
                <input type="checkbox" id="cfg-alert-sound" ${cfg.alerts?.webSound !== false ? 'checked' : ''} />
                <span>Âm thanh Web</span>
              </label>
              <label class="chip-toggle">
                <input type="checkbox" id="cfg-alert-notif" ${cfg.alerts?.webBrowserNotification !== false ? 'checked' : ''} />
                <span>Thông báo Windows</span>
              </label>
              <label class="chip-toggle">
                <input type="checkbox" id="cfg-filter-2030" ${cfg.alerts?.enable2030Filter !== false ? 'checked' : ''} />
                <span>Chặn cây 19h trước 20:30</span>
              </label>
              <label class="chip-toggle">
                <input type="checkbox" id="cfg-filter-fvg" ${cfg.alerts?.enableFvgChainFilter !== false ? 'checked' : ''} />
                <span>Cảnh báo chuỗi FVG</span>
              </label>
              <label class="chip-toggle">
                <input type="checkbox" id="cfg-filter-killzone" ${cfg.alerts?.requireKillzone !== false ? 'checked' : ''} />
                <span>Chỉ A+ trong Killzone</span>
              </label>
              <label class="chip-toggle">
                <input type="checkbox" id="cfg-filter-candle-force" ${cfg.alerts?.enableCandleForceFilter !== false ? 'checked' : ''} />
                <span>Lọc lực nến Fibo 0.25</span>
              </label>
              <label class="chip-toggle">
                <input type="checkbox" id="cfg-filter-sl-vol" ${cfg.alerts?.enableSlVolatilityFilter !== false ? 'checked' : ''} />
                <span>Lọc SL chuẩn ATR</span>
              </label>
            </div>

            <div class="form-group">
              <label class="form-label">Cặp tiền tập trung gửi tín hiệu (SP500 luôn chạy ngầm tính SMT cho NAS100)</label>
              <div class="flex-wrap" style="display:flex;gap:8px;flex-wrap:wrap;">
                <label class="chip-toggle">
                  <input type="checkbox" id="cfg-focus-xauusd" ${(!Array.isArray(cfg.alerts?.focusAssets) || cfg.alerts.focusAssets.includes('XAUUSD')) ? 'checked' : ''} />
                  <span>XAUUSD (Vàng)</span>
                </label>
                <label class="chip-toggle">
                  <input type="checkbox" id="cfg-focus-us100" ${(!Array.isArray(cfg.alerts?.focusAssets) || cfg.alerts.focusAssets.includes('US100')) ? 'checked' : ''} />
                  <span>NAS100 (US100)</span>
                </label>
                <label class="chip-toggle">
                  <input type="checkbox" id="cfg-focus-sp500" ${(Array.isArray(cfg.alerts?.focusAssets) && cfg.alerts.focusAssets.includes('SP500')) ? 'checked' : ''} />
                  <span>SP500</span>
                </label>
              </div>
            </div>

            <div class="form-grid" style="grid-template-columns:1fr 1fr;gap:8px;">
              <div class="form-group">
                <label class="form-label" for="cfg-min-grade">Hạng tối thiểu gửi ngoài</label>
                <select id="cfg-min-grade" class="select">
                  <option value="A+" ${(cfg.alerts?.minGrade || 'A+') === 'A+' ? 'selected' : ''}>Chỉ Hạng A+ (Xác suất cao)</option>
                  <option value="A" ${cfg.alerts?.minGrade === 'A' ? 'selected' : ''}>Hạng A &amp; A+ (Chọn lọc)</option>
                  <option value="B" ${cfg.alerts?.minGrade === 'B' ? 'selected' : ''}>Từ Hạng B trở lên (Đầy đủ)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="cfg-min-score">Điểm A+ tối thiểu (100đ)</label>
                <select id="cfg-min-score" class="select">
                  ${[70, 75, 80, 85, 90]
                    .map(
                      (sc) =>
                        `<option value="${sc}" ${Number(cfg.alerts?.minQualityScore ?? 80) === sc ? 'selected' : ''}>≥ ${sc}/100 điểm${sc === 80 ? ' (Khuyên dùng)' : ''}</option>`
                    )
                    .join('')}
                </select>
              </div>
            </div>

            <div style="border-top:1px solid var(--border-subtle);padding-top:8px;">
              <label class="chip-toggle" style="margin-bottom:6px;">
                <input type="checkbox" id="cfg-tg-enabled" ${cfg.alerts?.telegram?.enabled ? 'checked' : ''} />
                <span>Bật gửi Telegram Bot</span>
              </label>
              <div class="form-grid" style="grid-template-columns:1fr 1fr;gap:8px;">
                <input id="cfg-tg-token" type="password" class="input mono" placeholder="${cfg.alerts?.telegram?.hasBotToken ? `Đã lưu (${cfg.alerts.telegram.botTokenMasked})` : 'Telegram Bot Token'}" />
                <input id="cfg-tg-chat" class="input mono" placeholder="Chat ID (vd: -100...)" value="${escapeHtml(cfg.alerts?.telegram?.chatId || '')}" />
              </div>
            </div>

            <div style="border-top:1px solid var(--border-subtle);padding-top:8px;">
              <label class="chip-toggle" style="margin-bottom:6px;">
                <input type="checkbox" id="cfg-dc-enabled" ${cfg.alerts?.discord?.enabled ? 'checked' : ''} />
                <span>Bật gửi Discord Webhook</span>
              </label>
              <input id="cfg-dc-webhook" type="password" class="input mono" placeholder="${cfg.alerts?.discord?.hasWebhookUrl ? `Đã lưu (${cfg.alerts.discord.webhookUrlMasked})` : 'https://discord.com/api/webhooks/...'}" />
              <div class="form-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:6px;">
                <input id="cfg-dc-thread-xauusd" type="text" class="input mono" style="font-size:11.5px;" placeholder="Thread XAUUSD" title="Thread ID cho XAUUSD (trống = kênh chính)" value="${escapeHtml(cfg.alerts?.discord?.threadIds?.XAUUSD || '')}" />
                <input id="cfg-dc-thread-us100" type="text" class="input mono" style="font-size:11.5px;" placeholder="Thread US100" title="Thread ID cho US100 (trống = kênh chính)" value="${escapeHtml(cfg.alerts?.discord?.threadIds?.US100 || '')}" />
                <input id="cfg-dc-thread-sp500" type="text" class="input mono" style="font-size:11.5px;" placeholder="Thread SP500" title="Thread ID cho SP500 (trống = kênh chính)" value="${escapeHtml(cfg.alerts?.discord?.threadIds?.SP500 || '')}" />
              </div>

              <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border-subtle);display:flex;flex-direction:column;gap:6px;">
                <div class="text-xs fw-600" style="color:var(--text-secondary);">Kênh Tin Tức (#tin-tuc) &amp; Tổng Hợp Tuần (#tong-hop-tuan)</div>
                <input id="cfg-dc-news-webhook" type="password" class="input mono" style="font-size:12px;" placeholder="${cfg.alerts?.discord?.hasNewsWebhookUrl ? `Đã lưu #tin-tuc (${cfg.alerts.discord.newsWebhookUrlMasked})` : 'Webhook #tin-tuc (https://discord.com/api/webhooks/...)'}" />
                <input id="cfg-dc-summary-webhook" type="password" class="input mono" style="font-size:12px;" placeholder="${cfg.alerts?.discord?.hasSummaryWebhookUrl ? `Đã lưu #tong-hop-tuan (${cfg.alerts.discord.summaryWebhookUrlMasked})` : 'Webhook #tong-hop-tuan (https://discord.com/api/webhooks/...)'}" />
                <div class="flex-wrap" style="display:flex;gap:8px;flex-wrap:wrap;">
                  <label class="chip-toggle">
                    <input type="checkbox" id="cfg-dc-auto-daily-news" ${cfg.alerts?.discord?.autoDailyNews !== false ? 'checked' : ''} />
                    <span>Tin đầu ngày 07:00 VN</span>
                  </label>
                  <label class="chip-toggle">
                    <input type="checkbox" id="cfg-dc-auto-weekly-news" ${cfg.alerts?.discord?.autoWeeklyNews !== false ? 'checked' : ''} />
                    <span>Lịch tin tuần</span>
                  </label>
                  <label class="chip-toggle">
                    <input type="checkbox" id="cfg-dc-auto-weekly-summary" ${cfg.alerts?.discord?.autoWeeklySummary !== false ? 'checked' : ''} />
                    <span>Tổng hợp R cuối tuần</span>
                  </label>
                </div>
                <div class="flex-wrap" style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-xs btn-secondary" id="sig-send-daily-news">🌅 Gửi tin hôm nay</button>
                  <button type="button" class="btn btn-xs btn-secondary" id="sig-send-weekly-news">📅 Gửi tin tuần</button>
                  <button type="button" class="btn btn-xs btn-secondary" id="sig-send-weekly-summary">📊 Gửi tổng kết tuần</button>
                </div>
              </div>

              <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border-subtle);display:flex;flex-direction:column;gap:6px;">
                <div class="text-xs fw-600" style="color:var(--text-secondary);">Kênh mở rộng (#tin-hieu-a-plus · #nhat-ky-lenh · #canh-bao-phien)</div>
                <input id="cfg-dc-aplus-webhook" type="password" class="input mono" style="font-size:12px;" placeholder="${cfg.alerts?.discord?.hasAPlusWebhookUrl ? `Đã lưu #tin-hieu-a-plus (${cfg.alerts.discord.aPlusWebhookUrlMasked})` : 'Webhook #tin-hieu-a-plus (https://discord.com/api/webhooks/...)'}" />
                <input id="cfg-dc-journal-webhook" type="password" class="input mono" style="font-size:12px;" placeholder="${cfg.alerts?.discord?.hasJournalWebhookUrl ? `Đã lưu #nhat-ky-lenh (${cfg.alerts.discord.journalWebhookUrlMasked})` : 'Webhook #nhat-ky-lenh (https://discord.com/api/webhooks/...)'}" />
                <input id="cfg-dc-session-webhook" type="password" class="input mono" style="font-size:12px;" placeholder="${cfg.alerts?.discord?.hasSessionWebhookUrl ? `Đã lưu #canh-bao-phien (${cfg.alerts.discord.sessionWebhookUrlMasked})` : 'Webhook #canh-bao-phien (https://discord.com/api/webhooks/...)'}" />
                <div class="flex-wrap" style="display:flex;gap:8px;flex-wrap:wrap;">
                  <label class="chip-toggle">
                    <input type="checkbox" id="cfg-dc-auto-aplus" ${cfg.alerts?.discord?.autoAPlus !== false ? 'checked' : ''} />
                    <span>Kèo A+ riêng</span>
                  </label>
                  <label class="chip-toggle">
                    <input type="checkbox" id="cfg-dc-auto-journal" ${cfg.alerts?.discord?.autoJournalLog !== false ? 'checked' : ''} />
                    <span>Tự log Nhật Ký</span>
                  </label>
                  <label class="chip-toggle">
                    <input type="checkbox" id="cfg-dc-auto-session" ${cfg.alerts?.discord?.autoSessionAlerts !== false ? 'checked' : ''} />
                    <span>Cảnh báo phiên &amp; bộ lọc</span>
                  </label>
                </div>
                <div class="flex-wrap" style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-xs btn-secondary" id="sig-send-aplus">⭐ Gửi kèo A+</button>
                  <button type="button" class="btn btn-xs btn-secondary" id="sig-send-journal">📓 Gửi nhật ký</button>
                  <button type="button" class="btn btn-xs btn-secondary" id="sig-send-session-alert">🔔 Gửi trạng thái phiên</button>
                </div>
              </div>
            </div>

            <div class="flex-wrap" style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-secondary" id="sig-test-tg">Thử Telegram</button>
              <button type="button" class="btn btn-sm btn-secondary" id="sig-test-dc">Thử Discord</button>
              <button type="button" class="btn btn-sm btn-primary" id="sig-save-config" style="margin-left:auto;">💾 Lưu Cấu Hình</button>
            </div>
            <div id="sig-alert-test-result" hidden></div>
          </div>
        </div>
      </section>
    `;

    wireSettingsEvents();
  }

  function wireSettingsEvents() {
    const panel = container.querySelector('#sig-settings-panel');
    if (!panel) return;

    panel.querySelector('#sig-close-settings')?.addEventListener('click', () => {
      state.settingsOpen = false;
      renderSettingsPanel();
    });

    panel.querySelectorAll('[data-mt5-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.mt5Preset;
        const p = state.config?.brokerPresets?.[id];
        if (!p) return;
        panel.querySelector('#cfg-mt5-us100').value = p.symbolMap.US100;
        panel.querySelector('#cfg-mt5-sp500').value = p.symbolMap.SP500;
        panel.querySelector('#cfg-mt5-xau').value = p.symbolMap.XAUUSD;
        state.config.mt5.brokerPreset = id;
        panel.querySelectorAll('[data-mt5-preset]').forEach((b) => {
          b.classList.toggle('active', b.dataset.mt5Preset === id);
        });
      });
    });

    panel.querySelector('#sig-view-mt5-guide')?.addEventListener('click', () => {
      const guideBox = panel.querySelector('#sig-mt5-guide-box');
      if (guideBox) guideBox.hidden = !guideBox.hidden;
    });

    const resultBox = panel.querySelector('#sig-alert-test-result');
    function showTestResult(kind, text) {
      if (!resultBox) return;
      const cls =
        kind === 'success'
          ? 'alert alert-success'
          : kind === 'error'
            ? 'alert alert-danger'
            : 'alert alert-info';
      resultBox.hidden = false;
      resultBox.className = cls;
      resultBox.style.fontSize = '12px';
      resultBox.style.lineHeight = '1.45';
      resultBox.innerHTML = `<div>${escapeHtml(text)}</div>`;
    }

    const oandaTestBtn = panel.querySelector('#sig-test-oanda');
    oandaTestBtn?.addEventListener('click', async () => {
      const origText = oandaTestBtn.textContent;
      oandaTestBtn.disabled = true;
      oandaTestBtn.textContent = 'Đang kiểm tra...';
      showTestResult('info', '⏳ Đang kiểm tra kết nối OANDA API...');
      try {
        const env = panel.querySelector('#cfg-oanda-env').value;
        const tok = panel.querySelector('#cfg-oanda-token').value.trim();
        const res = await ctx.api.testOanda({ environment: env, apiToken: tok });
        const msg = `OANDA kết nối thành công (${res.instrument} · Close ${res.latestClose}).`;
        showTestResult('success', `✅ ${msg}`);
        ctx.toast(msg, 'success');
      } catch (err) {
        const msg = `OANDA lỗi: ${err.message}`;
        showTestResult('error', `❌ ${msg}`);
        ctx.toast(msg, 'error', 6500);
      } finally {
        oandaTestBtn.disabled = false;
        oandaTestBtn.textContent = origText;
      }
    });

    const tgTestBtn = panel.querySelector('#sig-test-tg');
    tgTestBtn?.addEventListener('click', async () => {
      const origText = tgTestBtn.textContent;
      tgTestBtn.disabled = true;
      tgTestBtn.textContent = 'Đang gửi...';
      showTestResult('info', '⏳ Đang gửi tin nhắn thử tới Telegram API (tối đa 15s)...');
      try {
        const res = await ctx.api.testAlerts({
          channel: 'telegram',
          telegramBotToken: panel.querySelector('#cfg-tg-token').value.trim(),
          telegramChatId: panel.querySelector('#cfg-tg-chat').value.trim(),
          asset: state.asset,
        });
        const first = res.results?.[0];
        if (first?.ok) {
          const okMsg = 'Đã gửi tin thử Telegram thành công! Hãy kiểm tra điện thoại.';
          showTestResult('success', `✅ ${okMsg}`);
          ctx.toast(okMsg, 'success', 5000);
        } else {
          const errMsg = first?.error || 'Kiểm tra lại Bot Token / Chat ID';
          showTestResult('error', `❌ Telegram chưa gửi được: ${errMsg}`);
          ctx.toast(`Telegram chưa gửi được: ${errMsg}`, 'error', 7000);
        }
      } catch (err) {
        showTestResult('error', `❌ Lỗi gửi Telegram: ${err.message}`);
        ctx.toast(`Lỗi Telegram: ${err.message}`, 'error', 6500);
      } finally {
        tgTestBtn.disabled = false;
        tgTestBtn.textContent = origText;
      }
    });

    const dcTestBtn = panel.querySelector('#sig-test-dc');
    dcTestBtn?.addEventListener('click', async () => {
      const origText = dcTestBtn.textContent;
      dcTestBtn.disabled = true;
      dcTestBtn.textContent = 'Đang gửi...';
      showTestResult('info', '⏳ Đang gửi tin nhắn thử tới Discord Webhook...');
      try {
        const assetThreadInputId =
          state.asset === 'XAUUSD'
            ? '#cfg-dc-thread-xauusd'
            : state.asset === 'SP500'
              ? '#cfg-dc-thread-sp500'
              : '#cfg-dc-thread-us100';
        const res = await ctx.api.testAlerts({
          channel: 'discord',
          discordWebhookUrl: panel.querySelector('#cfg-dc-webhook').value.trim(),
          discordThreadId: panel.querySelector(assetThreadInputId)?.value.trim() || '',
          asset: state.asset,
        });
        const first = res.results?.[0];
        if (first?.ok) {
          const okMsg = 'Đã gửi tin thử Discord thành công! Hãy kiểm tra kênh Discord trên điện thoại.';
          showTestResult('success', `✅ ${okMsg}`);
          ctx.toast(okMsg, 'success', 5000);
        } else {
          const errMsg = first?.error || 'Kiểm tra lại Webhook URL';
          showTestResult('error', `❌ Discord chưa gửi được: ${errMsg}`);
          ctx.toast(`Discord chưa gửi được: ${errMsg}`, 'error', 7000);
        }
      } catch (err) {
        showTestResult('error', `❌ Lỗi Discord: ${err.message}`);
        ctx.toast(`Lỗi Discord: ${err.message}`, 'error', 6500);
      } finally {
        dcTestBtn.disabled = false;
        dcTestBtn.textContent = origText;
      }
    });

    const dailyNewsBtn = panel.querySelector('#sig-send-daily-news');
    const weeklyNewsBtn = panel.querySelector('#sig-send-weekly-news');
    const weeklySummaryBtn = panel.querySelector('#sig-send-weekly-summary');

    async function handleManualNewsDispatch(btn, mode, label) {
      const origText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Đang gửi...';
      showTestResult('info', `⏳ Đang lấy lịch kinh tế & gửi ${label} tới #tin-tuc...`);
      try {
        const res = await ctx.api.dispatchMarketNews({
          mode,
          webhookUrl: panel.querySelector('#cfg-dc-news-webhook')?.value.trim() || '',
        });
        const okMsg =
          mode === 'weekly'
            ? `Đã gửi lịch tin tuần (${res.weekLabel}) với ${res.eventsCount} tin quan trọng tới #tin-tuc!`
            : `Đã gửi tin hôm nay (${res.vnDateDisplay}) gồm ${res.eventsCount} tin quan trọng tới #tin-tuc!`;
        showTestResult('success', `✅ ${okMsg}`);
        ctx.toast(okMsg, 'success', 5500);
      } catch (err) {
        const errMsg = `Chưa gửi được #tin-tuc: ${err.message}`;
        showTestResult('error', `❌ ${errMsg}`);
        ctx.toast(errMsg, 'error', 6500);
      } finally {
        btn.disabled = false;
        btn.textContent = origText;
      }
    }

    dailyNewsBtn?.addEventListener('click', () =>
      handleManualNewsDispatch(dailyNewsBtn, 'daily', 'tin đầu ngày hôm nay')
    );
    weeklyNewsBtn?.addEventListener('click', () =>
      handleManualNewsDispatch(weeklyNewsBtn, 'weekly', 'lịch tin quan trọng tuần')
    );

    weeklySummaryBtn?.addEventListener('click', async () => {
      const origText = weeklySummaryBtn.textContent;
      weeklySummaryBtn.disabled = true;
      weeklySummaryBtn.textContent = 'Đang tổng hợp...';
      showTestResult('info', '⏳ Đang tổng hợp TP / SL / Net R tuần tới #tong-hop-tuan...');
      try {
        const res = await ctx.api.dispatchWeeklySummary({
          weekOffset: 0,
          webhookUrl: panel.querySelector('#cfg-dc-summary-webhook')?.value.trim() || '',
        });
        const s = res.summary || {};
        const netSign = Number(s.netR || 0) >= 0 ? `+${s.netR}` : `${s.netR}`;
        const okMsg = `Đã gửi Tổng Kết Tuần (${s.weekLabel}): ${s.tpCount} TP / ${s.slCount} SL → Net ${netSign}R!`;
        showTestResult('success', `✅ ${okMsg}`);
        ctx.toast(okMsg, 'success', 5500);
      } catch (err) {
        const errMsg = `Chưa gửi được #tong-hop-tuan: ${err.message}`;
        showTestResult('error', `❌ ${errMsg}`);
        ctx.toast(errMsg, 'error', 6500);
      } finally {
        weeklySummaryBtn.disabled = false;
        weeklySummaryBtn.textContent = origText;
      }
    });

    const aPlusBtn = panel.querySelector('#sig-send-aplus');
    const journalBtn = panel.querySelector('#sig-send-journal');
    const sessionAlertBtn = panel.querySelector('#sig-send-session-alert');

    async function handleSimpleChannelDispatch(btn, loadingLabel, statusLabel, actionFn, formatOk) {
      const origText = btn.textContent;
      btn.disabled = true;
      btn.textContent = loadingLabel;
      showTestResult('info', statusLabel);
      try {
        const res = await actionFn();
        const okMsg = formatOk(res);
        showTestResult('success', `✅ ${okMsg}`);
        ctx.toast(okMsg, 'success', 5500);
      } catch (err) {
        const errMsg = `Chưa gửi được: ${err.message}`;
        showTestResult('error', `❌ ${errMsg}`);
        ctx.toast(errMsg, 'error', 6500);
      } finally {
        btn.disabled = false;
        btn.textContent = origText;
      }
    }

    aPlusBtn?.addEventListener('click', () =>
      handleSimpleChannelDispatch(
        aPlusBtn,
        'Đang gửi A+...',
        '⏳ Đang tìm kèo A+ gần nhất & gửi kèm ảnh Dual-TF tới #tin-hieu-a-plus...',
        () =>
          ctx.api.dispatchAPlusSignal({
            webhookUrl: panel.querySelector('#cfg-dc-aplus-webhook')?.value.trim() || '',
          }),
        (res) =>
          `Đã gửi kèo A+ ${res.signal?.asset || ''} ${res.signal?.direction || ''} (${res.signal?.pattern || ''}) tới #tin-hieu-a-plus!`
      )
    );

    journalBtn?.addEventListener('click', () =>
      handleSimpleChannelDispatch(
        journalBtn,
        'Đang gửi...',
        '⏳ Đang lấy lệnh mới nhất từ Nhật ký giao dịch & gửi tới #nhat-ky-lenh...',
        () =>
          ctx.api.dispatchJournalTrade({
            webhookUrl: panel.querySelector('#cfg-dc-journal-webhook')?.value.trim() || '',
          }),
        (res) =>
          `Đã gửi Nhật ký lệnh ${res.trade?.asset || ''} (${res.trade?.outcome || ''}) tới #nhat-ky-lenh!`
      )
    );

    sessionAlertBtn?.addEventListener('click', () =>
      handleSimpleChannelDispatch(
        sessionAlertBtn,
        'Đang gửi...',
        '⏳ Đang tổng hợp trạng thái phiên & bộ lọc ICT gửi tới #canh-bao-phien...',
        () =>
          ctx.api.dispatchSessionAlert({
            kind: 'live_status',
            webhookUrl: panel.querySelector('#cfg-dc-session-webhook')?.value.trim() || '',
          }),
        (res) =>
          `Đã gửi trạng thái phiên (${res.vnTime || ''} VN) tới #canh-bao-phien!`
      )
    );

    panel.querySelector('#sig-save-config')?.addEventListener('click', async () => {
      try {
        const patch = {
          provider: panel.querySelector('#cfg-provider').value,
          pollIntervalSec: Number(panel.querySelector('#cfg-poll-sec').value) || 15,
          mt5: {
            brokerPreset: state.config?.mt5?.brokerPreset || 'exness',
            symbolMap: {
              US100: panel.querySelector('#cfg-mt5-us100').value.trim(),
              SP500: panel.querySelector('#cfg-mt5-sp500').value.trim(),
              XAUUSD: panel.querySelector('#cfg-mt5-xau').value.trim(),
            },
          },
          oanda: {
            environment: panel.querySelector('#cfg-oanda-env').value,
          },
          alerts: {
            webSound: panel.querySelector('#cfg-alert-sound').checked,
            webBrowserNotification: panel.querySelector('#cfg-alert-notif').checked,
            requireKillzone: panel.querySelector('#cfg-filter-killzone')?.checked !== false,
            enable2030Filter: panel.querySelector('#cfg-filter-2030').checked,
            enableFvgChainFilter: panel.querySelector('#cfg-filter-fvg').checked,
            enableCandleForceFilter: panel.querySelector('#cfg-filter-candle-force')?.checked !== false,
            enableSlVolatilityFilter: panel.querySelector('#cfg-filter-sl-vol')?.checked !== false,
            focusAssets: (() => {
              const sel = [];
              if (panel.querySelector('#cfg-focus-xauusd')?.checked) sel.push('XAUUSD');
              if (panel.querySelector('#cfg-focus-us100')?.checked) sel.push('US100');
              if (panel.querySelector('#cfg-focus-sp500')?.checked) sel.push('SP500');
              return sel.length > 0 ? sel : ['XAUUSD', 'US100'];
            })(),
            minQualityScore: Number(panel.querySelector('#cfg-min-score')?.value || 80),
            minGrade: panel.querySelector('#cfg-min-grade').value,
            telegram: {
              enabled: panel.querySelector('#cfg-tg-enabled').checked,
              chatId: panel.querySelector('#cfg-tg-chat').value.trim(),
            },
            discord: {
              enabled: panel.querySelector('#cfg-dc-enabled').checked,
              autoDailyNews: panel.querySelector('#cfg-dc-auto-daily-news')?.checked !== false,
              autoWeeklyNews: panel.querySelector('#cfg-dc-auto-weekly-news')?.checked !== false,
              autoWeeklySummary: panel.querySelector('#cfg-dc-auto-weekly-summary')?.checked !== false,
              autoAPlus: panel.querySelector('#cfg-dc-auto-aplus')?.checked !== false,
              autoJournalLog: panel.querySelector('#cfg-dc-auto-journal')?.checked !== false,
              autoSessionAlerts: panel.querySelector('#cfg-dc-auto-session')?.checked !== false,
              threadIds: {
                XAUUSD: panel.querySelector('#cfg-dc-thread-xauusd')?.value.trim() || '',
                US100: panel.querySelector('#cfg-dc-thread-us100')?.value.trim() || '',
                SP500: panel.querySelector('#cfg-dc-thread-sp500')?.value.trim() || '',
              },
            },
          },
        };

        const oandaTok = panel.querySelector('#cfg-oanda-token').value.trim();
        if (oandaTok) patch.oanda.apiToken = oandaTok;
        const tgTok = panel.querySelector('#cfg-tg-token').value.trim();
        if (tgTok) patch.alerts.telegram.botToken = tgTok;
        const dcUrl = panel.querySelector('#cfg-dc-webhook').value.trim();
        if (dcUrl) patch.alerts.discord.webhookUrl = dcUrl;
        const newsDcUrl = panel.querySelector('#cfg-dc-news-webhook')?.value.trim();
        if (newsDcUrl) patch.alerts.discord.newsWebhookUrl = newsDcUrl;
        const summaryDcUrl = panel.querySelector('#cfg-dc-summary-webhook')?.value.trim();
        if (summaryDcUrl) patch.alerts.discord.summaryWebhookUrl = summaryDcUrl;
        const aPlusDcUrl = panel.querySelector('#cfg-dc-aplus-webhook')?.value.trim();
        if (aPlusDcUrl) patch.alerts.discord.aPlusWebhookUrl = aPlusDcUrl;
        const journalDcUrl = panel.querySelector('#cfg-dc-journal-webhook')?.value.trim();
        if (journalDcUrl) patch.alerts.discord.journalWebhookUrl = journalDcUrl;
        const sessionDcUrl = panel.querySelector('#cfg-dc-session-webhook')?.value.trim();
        if (sessionDcUrl) patch.alerts.discord.sessionWebhookUrl = sessionDcUrl;

        state.config = await ctx.api.saveMarketConfig(patch);
        ctx.toast('Đã lưu cấu hình nguồn dữ liệu & cảnh báo!', 'success');
        renderSettingsPanel();
        await loadSnapshot();
      } catch (err) {
        ctx.toast(`Không lưu được cấu hình: ${err.message}`, 'error');
      }
    });
  }

  function wireShellEvents() {
    container.querySelector('#sig-btn-toggle-settings')?.addEventListener('click', () => {
      state.settingsOpen = !state.settingsOpen;
      renderSettingsPanel();
    });

    container.querySelector('#sig-btn-notif')?.addEventListener('click', async () => {
      playSignalChime();
      if (typeof Notification === 'undefined') {
        ctx.toast('Trình duyệt không hỗ trợ Windows Notification.', 'warning');
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        ctx.toast('Đã bật thông báo Windows & âm thanh tín hiệu!', 'success');
      } else {
        ctx.toast('Bạn chưa cấp quyền Notification cho trang web.', 'warning');
      }
    });

    container.querySelector('#sig-btn-sim')?.addEventListener('click', async () => {
      try {
        playSignalChime();
        const res = await ctx.api.simulateSignal({ asset: state.asset, direction: 'Buy' });
        if (res?.signal) {
          state.selectedSignalId = res.signal.id;
          ctx.toast(`Đã phát tín hiệu thử ${res.signal.asset} ${res.signal.direction} (${res.signal.pattern})`, 'success');
          if (isStaticMode()) {
            await loadSnapshot();
          }
        }
      } catch (err) {
        ctx.toast(`Lỗi tạo tín hiệu thử: ${err.message}`, 'error');
      }
    });

    container.querySelector('#sig-ticker-grid')?.addEventListener('click', async (e) => {
      const card = e.target.closest('[data-select-asset]');
      if (!card) return;
      state.asset = card.dataset.selectAsset;
      renderStatusAndTickers();
      await loadSnapshot();
    });

    container.querySelector('#sig-tf-group')?.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-tf]');
      if (!btn) return;
      state.timeframe = btn.dataset.tf;
      container.querySelectorAll('[data-tf]').forEach((b) => {
        b.classList.toggle('active', b.dataset.tf === state.timeframe);
      });
      await loadSnapshot();
    });

    container.querySelectorAll('[data-chart-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.chartMode = btn.dataset.chartMode;
        container.querySelectorAll('[data-chart-mode]').forEach((b) => {
          b.classList.toggle('active', b.dataset.chartMode === state.chartMode);
        });
        renderChartData();
      });
    });

    container.querySelector('#sig-chk-sessions')?.addEventListener('change', (e) => {
      state.showSessionLines = e.target.checked;
      renderChartData();
    });

    container.querySelector('#sig-chk-fvg')?.addEventListener('change', (e) => {
      state.showFvgLines = e.target.checked;
      renderChartData();
    });

    container.querySelector('#sig-radar-filters')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-rfilter]');
      if (!btn) return;
      state.radarFilter = btn.dataset.rfilter;
      container.querySelectorAll('[data-rfilter]').forEach((b) => {
        b.classList.toggle('active', b.dataset.rfilter === state.radarFilter);
      });
      renderRadarList();
    });

    container.querySelector('#sig-btn-clear-signals')?.addEventListener('click', async () => {
      try {
        await ctx.api.clearMarketSignals();
        state.signals = [];
        state.selectedSignalId = null;
        updateSidebarBadge();
        renderRadarList();
        renderChartData();
      } catch (err) {
        ctx.toast(`Không xóa được log: ${err.message}`, 'error');
      }
    });

    container.querySelector('#sig-radar-list')?.addEventListener('click', (e) => {
      const focusBtn = e.target.closest('[data-act-focus]');
      if (focusBtn) {
        const sig = state.signals.find((s) => s.id === focusBtn.dataset.actFocus);
        if (!sig) return;
        state.selectedSignalId = sig.id;
        if (sig.asset !== state.asset) {
          state.asset = sig.asset;
          loadSnapshot();
        } else {
          renderChartData();
        }
        renderRadarList();
        return;
      }

      const calcBtn = e.target.closest('[data-act-calc]');
      if (calcBtn) {
        const sig = state.signals.find((s) => s.id === calcBtn.dataset.actCalc);
        if (!sig) return;
        ctx.navigateTo('calculator', {
          asset: sig.asset,
          direction: sig.direction,
          entryPrice: sig.entryPrice,
          slPrice: sig.slPrice,
          rr: sig.defaultRr || 1.5,
        });
        return;
      }

      const chkBtn = e.target.closest('[data-act-chk]');
      if (chkBtn) {
        const sig = state.signals.find((s) => s.id === chkBtn.dataset.actChk);
        if (!sig) return;
        ctx.navigateTo('checklist', {
          mode: sig.timeframe === 'M5' ? '7h-crt' : 'cr-model',
          asset: sig.asset,
          direction: sig.direction,
        });
        return;
      }

      const jrnBtn = e.target.closest('[data-act-jrn]');
      if (jrnBtn) {
        const sig = state.signals.find((s) => s.id === jrnBtn.dataset.actJrn);
        if (!sig) return;
        ctx.openJournalWithPrefill({
          source: 'mine',
          asset: sig.asset,
          session: sig.sessionLabel || 'New York',
          model: sig.model,
          direction: sig.direction,
          entryPrice: sig.entryPrice,
          slPrice: sig.slPrice,
          tpPrice: sig.defaultRr === 2 ? sig.tp2R : sig.tp15R,
          checklistGrade: sig.grade === 'BLOCKED' ? 'C' : sig.grade,
          setupTags: sig.confluences || [],
          riskUsd: ctx.getSettings().riskPerTradeUsd || 500,
          notes: `[Radar ${sig.pattern} · ${sig.timeframe} · ${sig.timeLabel}]\nHợp lưu: ${(sig.confluences || []).join(', ')}`,
        });
        return;
      }

      const zoomBtn = e.target.closest('[data-act-zoom-chart]');
      if (zoomBtn) {
        const sigId = zoomBtn.dataset.actZoomChart;
        const sig = state.signals.find((s) => s.id === sigId);
        if (!sig) return;
        if (isStaticMode() && !sig.chartImageUrl) {
          ctx.toast(
            'Ảnh Dual-TF PNG tự động được dựng khi chạy Node server local; bấm "Xem trên Chart" để xem ngay trên biểu đồ.',
            'info',
            5000
          );
          return;
        }
        const chartUrl =
          sig.chartImageUrl || `/api/market/signals/${encodeURIComponent(sig.id)}/chart.png`;
        const caption = `${sig.asset} ${sig.direction} ${sig.timeframe} · ${sig.pattern} (Entry ${fmtPrice(
          sig.entryPrice,
          sig.asset
        )} | SL ${fmtPrice(sig.slPrice, sig.asset)} | TP ${fmtPrice(sig.tp15R, sig.asset)} / ${fmtPrice(
          sig.tp2R,
          sig.asset
        )})`;
        ctx.openLightbox(chartUrl, caption);
        return;
      }

      const sendBtn = e.target.closest('[data-act-send]');
      if (sendBtn) {
        const sigId = sendBtn.dataset.actSend;
        const origText = sendBtn.textContent;
        sendBtn.disabled = true;
        sendBtn.textContent = 'Đang gửi...';
        (async () => {
          try {
            const res = await ctx.api.dispatchMarketSignal(sigId);
            if (res?.signal) applySignalUpdate(res.signal);
            const results = (res?.deliveryResults || []).filter((d) => d && !d.skipped);
            const parts = results.map((d) => {
              const name =
                d.channel === 'discord' ? 'Discord' : d.channel === 'telegram' ? 'Telegram' : d.channel;
              return `${name} ${d.ok ? '✓' : `✕ (${d.error || 'lỗi'})`}`;
            });
            const allOk = results.length > 0 && results.every((d) => d.ok);
            ctx.toast(
              `Đã gửi ${res?.signal?.asset || ''} ${res?.signal?.timeframe || ''}: ${parts.join(', ')}`,
              allOk ? 'success' : 'warning',
              5000
            );
          } catch (err) {
            ctx.toast(`Không gửi được tín hiệu: ${err.message}`, 'error', 5000);
          } finally {
            if (sendBtn.isConnected) {
              sendBtn.disabled = false;
              sendBtn.textContent = origText;
            }
          }
        })();
      }
    });
  }

  function applySignalUpdate(signal) {
    if (!signal || !signal.id) return false;
    const idx = state.signals.findIndex((s) => s.id === signal.id);
    if (idx < 0) return false;
    state.signals[idx] = signal;
    renderRadarList();
    return true;
  }

  async function loadSnapshot() {
    try {
      const [snap, sigRes] = await Promise.all([
        ctx.api.getMarketCandles(state.asset, state.timeframe),
        ctx.api.getMarketSignals(),
      ]);
      state.snapshot = snap;
      if (Array.isArray(sigRes?.signals)) {
        state.signals = sigRes.signals;
      }
      updateSidebarBadge();
      renderStatusAndTickers();
      renderGuardrails();
      renderRadarList();
      renderChartData();
    } catch (err) {
      console.warn('[signals loadSnapshot]', err);
    }
  }

  function connectSse() {
    if (sse) {
      sse.close();
      sse = null;
    }
    if (isStaticMode()) {
      state.lastSseConnected = true;
      return;
    }
    sse = new EventSource('/api/market/stream');

    sse.addEventListener('snapshot', (e) => {
      try {
        const data = JSON.parse(e.data);
        if (state.snapshot && data.status) {
          state.snapshot.status = data.status;
          state.snapshot.quotes = data.quotes || state.snapshot.quotes;
          renderStatusAndTickers();
        }
        // Only reload full candles when signals tab is active
        if (!container.hidden && !refreshTimer) {
          refreshTimer = setTimeout(() => {
            refreshTimer = null;
            loadSnapshot();
          }, 300);
        }
      } catch {
        // ignore malformed frame
      }
    });

    sse.addEventListener('signal', (e) => {
      try {
        const { signal } = JSON.parse(e.data);
        if (!signal) return;
        if (applySignalUpdate(signal)) return;
        state.signals.unshift(signal);
        state.signals = state.signals.slice(0, 100);
        updateSidebarBadge();
        renderRadarList();
        if (signal.asset === state.asset && !container.hidden) {
          state.selectedSignalId = signal.id;
          loadSnapshot();
        }
        if (state.config?.alerts?.webSound !== false) {
          playSignalChime();
        }
        if (state.config?.alerts?.webBrowserNotification !== false) {
          fireDesktopNotification(signal, ctx);
        }
        const toastDt = formatSignalDateTimeVn(signal);
        ctx.toast(
          `Tín hiệu ${signal.direction} ${signal.asset} [${signal.timeframe}]${toastDt ? ` · ${toastDt}` : ''} · ${signal.pattern} (Entry ${signal.entryPrice})`,
          signal.grade === 'BLOCKED' ? 'warning' : 'success',
          6000
        );
      } catch {
        // ignore
      }
    });

    sse.addEventListener('signal_update', (e) => {
      try {
        const { signal } = JSON.parse(e.data);
        applySignalUpdate(signal);
      } catch {
        // ignore
      }
    });
  }

  renderShell();
  try {
    state.config = await ctx.api.getMarketConfig();
  } catch {
    state.config = null;
  }
  await loadSnapshot();
  connectSse();

  container.addEventListener('view:activate', () => {
    loadSnapshot();
    const host = container.querySelector('#sig-chart-canvas');
    if (chart && host && host.clientWidth > 40 && host.clientHeight > 40) {
      chart.applyOptions({ width: host.clientWidth, height: host.clientHeight });
      chart.timeScale().fitContent();
    }
  });

  ctx.onNavigate('signals', () => {
    loadSnapshot();
  });

  ctx.onDataChanged((detail) => {
    if (detail?.type === 'settings') {
      applyChartTheme();
    }
  });
}
