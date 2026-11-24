/**
 * Full CRUD Trade Journal (#view-journal)
 * Supports source tabs (Tất cả / Lệnh của tôi / Backtest Mẫu Mentor),
 * multi-filter search, summary strip, rich Add/Edit modal with Checklist prefill,
 * Base64 image screenshot upload + Lightbox zoom, CSV (UTF-8 BOM) & JSON export/import.
 */

const SETUP_TAGS = [
  'Keylevel HTF',
  'Sweep',
  'SMT',
  'V-Shape',
  'CSD',
  'PB',
  'iFVG',
  'FVG',
  'Engulfing M4',
  'Cemented M4',
  'Counter-Trend',
  'News Liquidity',
];

const MISTAKE_TAGS = [
  'Quét 19H trước 20:30',
  'Bắt đỉnh/đáy chuỗi FVG',
  'Quá 2 lệnh/ngày',
  'FOMO chưa đóng nến',
  'SL quá dài',
  'Không theo Checklist',
];

const MODEL_OPTIONS = [
  '19H-20H CR Model',
  '7H CRT Swing',
  '6H-7H AM CR Model',
  '13H-14H PM CR Model',
  'Magic Model',
  'CSD & PB',
  'D1 Swing',
  'Magic Lines',
  'H1 Strategy',
];

const ASSET_OPTIONS = ['US100', 'SP500', 'XAUUSD', 'US30'];
const SESSION_OPTIONS = ['New York', '7H CRT NY', 'London', 'Asia'];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getTodayVnDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function getNowVnTime() {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());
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

function csvEscape(val) {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh'));
    reader.readAsDataURL(file);
  });
}

function computeSummary(trades) {
  const count = trades.length;
  let wins = 0;
  let losses = 0;
  let bes = 0;
  let netPnl = 0;
  let netR = 0;
  let clean = 0;

  for (const t of trades) {
    if (t.outcome === 'Win') wins += 1;
    else if (t.outcome === 'Loss') losses += 1;
    else bes += 1;

    netPnl += Number(t.pnlUsd) || 0;
    netR += Number(t.rMultiple) || 0;
    if (!Array.isArray(t.mistakeTags) || t.mistakeTags.length === 0) clean += 1;
  }

  return {
    count,
    wins,
    losses,
    bes,
    winRate: count > 0 ? (wins / count) * 100 : 0,
    netPnl,
    netR,
    disciplineRate: count > 0 ? (clean / count) * 100 : 100,
  };
}

function injectJournalStyles() {
  if (document.getElementById('journal-module-styles')) return;
  const style = document.createElement('style');
  style.id = 'journal-module-styles';
  style.textContent = `
    .jrn-src-control {
      flex-wrap: wrap;
      max-width: 100%;
    }
    @media (min-width: 640px) and (max-width: 1080px) {
      #jrn-summary-strip {
        grid-template-columns: repeat(6, minmax(0, 1fr));
      }
      #jrn-summary-strip .kpi-card {
        grid-column: span 2;
      }
      #jrn-summary-strip .kpi-card:nth-child(4),
      #jrn-summary-strip .kpi-card:nth-child(5) {
        grid-column: span 3;
      }
    }
    @media (min-width: 721px) and (max-width: 960px) {
      .jrn-table-wrap {
        border: none;
        background: transparent;
        overflow: visible;
      }
      #jrn-table,
      #jrn-table tbody,
      #jrn-table tr,
      #jrn-table td {
        display: block;
        width: 100%;
      }
      #jrn-table thead {
        display: none;
      }
      #jrn-table tbody {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      #jrn-table tbody tr[data-trade-id] {
        background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-md);
        padding: 12px 14px;
        box-shadow: var(--shadow-sm);
        display: flex;
        flex-direction: column;
      }
      #jrn-table tbody tr[data-trade-id] td {
        display: grid;
        grid-template-columns: 104px minmax(0, 1fr);
        column-gap: 10px;
        row-gap: 3px;
        align-items: start;
        padding: 7px 0;
        border-bottom: 1px solid var(--border-subtle);
        text-align: right;
        max-width: none !important;
        white-space: normal;
      }
      #jrn-table tbody tr[data-trade-id] td:first-child {
        padding-top: 2px;
      }
      #jrn-table tbody tr[data-trade-id] td.jrn-td-actions {
        margin-top: auto;
        border-bottom: none;
        padding-bottom: 0;
        padding-top: 10px;
        align-items: center;
      }
      #jrn-table tbody tr[data-trade-id] td[data-label]::before {
        grid-column: 1;
        grid-row: 1 / span 4;
        content: attr(data-label);
        font-size: 10.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--text-muted);
        text-align: left;
        padding-top: 2px;
      }
      #jrn-table tbody tr[data-trade-id] td > * {
        grid-column: 2;
        min-width: 0;
        justify-self: end;
      }
      #jrn-table tbody tr[data-trade-id] td .chip-group {
        justify-content: flex-end;
      }
      #jrn-table tbody tr[data-trade-id] td.jrn-td-tags {
        grid-template-columns: minmax(0, 1fr);
        text-align: left;
        row-gap: 6px;
      }
      #jrn-table tbody tr[data-trade-id] td.jrn-td-tags[data-label]::before {
        grid-row: 1;
      }
      #jrn-table tbody tr[data-trade-id] td.jrn-td-tags > * {
        grid-column: 1;
        justify-self: stretch;
      }
      #jrn-table tbody tr[data-trade-id] td.jrn-td-tags .chip-group {
        justify-content: flex-start;
      }
    }
    @media (max-width: 639px) {
      .jrn-src-control {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        width: 100%;
      }
    }
  `;
  document.head.appendChild(style);
}

export async function initJournal(container, ctx) {
  injectJournalStyles();

  const state = {
    allTrades: [],
    filteredTrades: [],
    hasLoaded: false,
    loading: true,
    error: '',
    filters: {
      source: 'all',
      model: '',
      asset: '',
      session: '',
      outcome: '',
      q: '',
      sort: 'desc',
    },
    modalOpen: false,
    editingId: null,
    form: null,
    uploading: false,
    saving: false,
    deleteTarget: null,
  };

  function createEmptyForm(prefill = {}) {
    const defaultRisk = ctx.getSettings().riskPerTradeUsd || 500;
    const riskUsd = prefill.riskUsd !== undefined ? Number(prefill.riskUsd) : defaultRisk;
    const pnlUsd = prefill.pnlUsd !== undefined ? Number(prefill.pnlUsd) : 0;
    const rMultiple =
      prefill.rMultiple !== undefined
        ? Number(prefill.rMultiple)
        : riskUsd > 0 && pnlUsd !== 0
          ? Math.round((pnlUsd / riskUsd) * 100) / 100
          : 0;

    return {
      date: prefill.date || getTodayVnDate(),
      time: prefill.time || getNowVnTime(),
      source: prefill.source || 'mine',
      asset: prefill.asset || 'US100',
      session: prefill.session || 'New York',
      model: prefill.model || '19H-20H CR Model',
      direction: prefill.direction || 'Buy',
      entryPrice: prefill.entryPrice ?? '',
      slPrice: prefill.slPrice ?? '',
      tpPrice: prefill.tpPrice ?? '',
      exitPrice: prefill.exitPrice ?? '',
      slPoints: prefill.slPoints ?? '',
      riskUsd,
      pnlUsd,
      rMultiple,
      outcome: prefill.outcome || (pnlUsd > 0 ? 'Win' : pnlUsd < 0 ? 'Loss' : 'Win'),
      checklistGrade: prefill.checklistGrade || 'A',
      checklistScore: prefill.checklistScore ?? '',
      setupTags: Array.isArray(prefill.setupTags) ? [...prefill.setupTags] : [],
      mistakeTags: Array.isArray(prefill.mistakeTags) ? [...prefill.mistakeTags] : [],
      screenshots: Array.isArray(prefill.screenshots) ? [...prefill.screenshots] : [],
      notes: prefill.notes || '',
    };
  }

  async function fetchTrades() {
    state.loading = true;
    state.error = '';
    if (!state.hasLoaded) render();
    try {
      const [allRes, filteredRes] = await Promise.all([
        ctx.api.getTrades({ source: 'all', sort: 'desc' }),
        ctx.api.getTrades(state.filters),
      ]);
      state.allTrades = Array.isArray(allRes?.trades) ? allRes.trades : [];
      state.filteredTrades = Array.isArray(filteredRes?.trades) ? filteredRes.trades : [];
      state.loading = false;
      state.hasLoaded = true;
    } catch (err) {
      state.loading = false;
      state.error = err.message || 'Không tải được nhật ký lệnh';
      ctx.toast(`Không tải được nhật ký lệnh: ${state.error}`, 'error');
    }
  }

  function openModal(trade = null, prefill = null) {
    if (trade) {
      state.editingId = trade.id;
      state.form = createEmptyForm(trade);
    } else {
      state.editingId = null;
      state.form = createEmptyForm(prefill || {});
    }
    state.modalOpen = true;
    render();
  }

  function closeModal() {
    state.modalOpen = false;
    state.editingId = null;
    state.form = null;
    render();
  }

  function exportCsv() {
    const rows = state.filteredTrades;
    if (rows.length === 0) {
      ctx.toast('Không có lệnh nào để xuất CSV.', 'warning');
      return;
    }
    const headers = [
      'ID',
      'Nguồn',
      'Ngày',
      'Giờ',
      'Tài sản',
      'Phiên',
      'Mô hình',
      'Chiều',
      'Entry',
      'SL',
      'TP',
      'Exit',
      'SL Points',
      'Risk ($)',
      'PnL ($)',
      'R-Multiple',
      'Kết quả',
      'Checklist Grade',
      'Checklist Score',
      'Setup Tags',
      'Mistake Tags',
      'Ghi chú',
    ];
    const lines = [
      headers.map(csvEscape).join(','),
      ...rows.map((t) =>
        [
          t.id,
          t.source === 'mentor-backtest' ? 'Backtest Mentor' : 'Lệnh của tôi',
          t.date,
          t.time,
          t.asset,
          t.session,
          t.model,
          t.direction,
          t.entryPrice ?? '',
          t.slPrice ?? '',
          t.tpPrice ?? '',
          t.exitPrice ?? '',
          t.slPoints ?? '',
          t.riskUsd ?? 0,
          t.pnlUsd ?? 0,
          t.rMultiple ?? 0,
          t.outcome,
          t.checklistGrade || '',
          t.checklistScore ?? '',
          (t.setupTags || []).join(' | '),
          (t.mistakeTags || []).join(' | '),
          t.notes || '',
        ]
          .map(csvEscape)
          .join(',')
      ),
    ];

    const bom = '\uFEFF';
    const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `magic-trader-journal-${getTodayVnDate()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    ctx.toast(`Đã xuất ${rows.length} lệnh ra CSV (UTF-8 BOM cho Excel).`, 'success');
  }

  function exportJson() {
    const rows = state.filteredTrades;
    if (rows.length === 0) {
      ctx.toast('Không có lệnh nào để xuất JSON.', 'warning');
      return;
    }
    const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `magic-trader-journal-${getTodayVnDate()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    ctx.toast(`Đã xuất ${rows.length} lệnh ra JSON.`, 'success');
  }

  function renderModal() {
    if (!state.modalOpen || !state.form) return '';
    const f = state.form;
    const isEdit = Boolean(state.editingId);
    const allModels = Array.from(new Set([...MODEL_OPTIONS, f.model].filter(Boolean)));
    const allAssets = Array.from(new Set([...ASSET_OPTIONS, f.asset].filter(Boolean)));
    const allSessions = Array.from(new Set([...SESSION_OPTIONS, f.session].filter(Boolean)));

    return `
      <div class="modal-backdrop" id="jrn-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="jrn-modal-title">
        <div class="modal">
          <div class="modal-header">
            <h2 class="modal-title" id="jrn-modal-title">${isEdit ? 'Chỉnh Sửa Nhật Ký Lệnh' : 'Thêm Lệnh Mới Vào Nhật Ký'}</h2>
            <button type="button" class="btn-icon" id="jrn-modal-close" aria-label="Đóng">×</button>
          </div>

          <form id="jrn-trade-form" style="display:flex;flex-direction:column;overflow:hidden;flex:1;">
            <div class="modal-body stack-md">
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label" for="jf-date">Ngày giao dịch</label>
                  <input type="date" class="input mono" id="jf-date" value="${escapeHtml(f.date)}" required />
                </div>
                <div class="form-group">
                  <label class="form-label" for="jf-time">Giờ vào lệnh (UTC+7)</label>
                  <input type="text" class="input mono" id="jf-time" placeholder="20:45" value="${escapeHtml(f.time)}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="jf-source">Nguồn lệnh</label>
                  <select class="select" id="jf-source">
                    <option value="mine" ${f.source === 'mine' ? 'selected' : ''}>Lệnh của tôi (Live / Backtest)</option>
                    <option value="mentor-backtest" ${f.source === 'mentor-backtest' ? 'selected' : ''}>Backtest Mẫu (Mentor)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="jf-asset">Tài sản</label>
                  <select class="select" id="jf-asset">
                    ${allAssets.map((a) => `<option value="${escapeHtml(a)}" ${f.asset === a ? 'selected' : ''}>${escapeHtml(a)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="jf-session">Phiên</label>
                  <select class="select" id="jf-session">
                    ${allSessions.map((s) => `<option value="${escapeHtml(s)}" ${f.session === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="jf-model">Mô hình ICT</label>
                  <select class="select" id="jf-model">
                    ${allModels.map((m) => `<option value="${escapeHtml(m)}" ${f.model === m ? 'selected' : ''}>${escapeHtml(m)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="jf-direction">Chiều lệnh</label>
                  <select class="select" id="jf-direction">
                    <option value="Buy" ${f.direction === 'Buy' ? 'selected' : ''}>Buy (Long)</option>
                    <option value="Sell" ${f.direction === 'Sell' ? 'selected' : ''}>Sell (Short)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="jf-outcome">Kết quả</label>
                  <select class="select" id="jf-outcome">
                    <option value="Win" ${f.outcome === 'Win' ? 'selected' : ''}>Win</option>
                    <option value="Loss" ${f.outcome === 'Loss' ? 'selected' : ''}>Loss</option>
                    <option value="BE" ${f.outcome === 'BE' ? 'selected' : ''}>BE (Hòa vốn)</option>
                  </select>
                </div>
              </div>

              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label" for="jf-entry">Entry Price</label>
                  <input type="number" step="any" class="input mono" id="jf-entry" value="${f.entryPrice}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="jf-sl">Stop Loss Price</label>
                  <input type="number" step="any" class="input mono" id="jf-sl" value="${f.slPrice}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="jf-tp">Take Profit Price</label>
                  <input type="number" step="any" class="input mono" id="jf-tp" value="${f.tpPrice}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="jf-slpts">SL Points</label>
                  <input type="number" step="any" min="0" class="input mono" id="jf-slpts" value="${f.slPoints}" placeholder="Tự tính" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="jf-risk">Risk ($)</label>
                  <input type="number" step="any" min="0" class="input mono" id="jf-risk" value="${f.riskUsd}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="jf-pnl">PnL ($)</label>
                  <input type="number" step="any" class="input mono" id="jf-pnl" value="${f.pnlUsd}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="jf-rmult">R-Multiple</label>
                  <input type="number" step="0.01" class="input mono" id="jf-rmult" value="${f.rMultiple}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="jf-grade">Điểm Checklist</label>
                  <div style="display:flex;gap:6px;">
                    <select class="select" id="jf-grade" style="flex:1;">
                      <option value="A+" ${f.checklistGrade === 'A+' ? 'selected' : ''}>A+</option>
                      <option value="A" ${f.checklistGrade === 'A' ? 'selected' : ''}>A</option>
                      <option value="B" ${f.checklistGrade === 'B' ? 'selected' : ''}>B</option>
                      <option value="NO-TRADE" ${f.checklistGrade === 'NO-TRADE' ? 'selected' : ''}>NO-TRADE</option>
                      <option value="" ${!f.checklistGrade ? 'selected' : ''}>—</option>
                    </select>
                    <input type="number" min="0" max="100" class="input mono" id="jf-score" placeholder="0-100" value="${f.checklistScore}" style="width:74px;" />
                  </div>
                </div>
              </div>

              <div class="stack-sm">
                <label class="form-label">Setup Tags (Tín hiệu hợp lưu)</label>
                <div class="chip-group">
                  ${SETUP_TAGS.map((tag) => {
                    const active = f.setupTags.includes(tag);
                    return `<button type="button" class="chip ${active ? 'active' : ''}" data-jf-setup="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`;
                  }).join('')}
                </div>
              </div>

              <div class="stack-sm">
                <label class="form-label text-rose">Mistake Tags (Lỗi vi phạm quy tắc — dùng để phân tích chi phí rò rỉ)</label>
                <div class="chip-group">
                  ${MISTAKE_TAGS.map((tag) => {
                    const active = f.mistakeTags.includes(tag);
                    return `<button type="button" class="chip chip-danger ${active ? 'active' : ''}" data-jf-mistake="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`;
                  }).join('')}
                </div>
              </div>

              <div class="stack-sm">
                <div class="flex-between">
                  <label class="form-label">Ảnh Biểu Đồ (HTF &amp; Entry · PNG/JPG/WebP &le; 10MB)</label>
                  <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                    ${state.uploading ? 'Đang tải lên...' : '+ Tải ảnh biểu đồ'}
                    <input type="file" id="jf-upload-input" accept="image/png,image/jpeg,image/webp" multiple hidden />
                  </label>
                </div>
                ${
                  f.screenshots.length > 0
                    ? `
                  <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:4px;">
                    ${f.screenshots
                      .map(
                        (url, idx) => `
                      <div style="position:relative;border:1px solid var(--border-strong);border-radius:var(--radius-sm);overflow:hidden;width:116px;height:72px;background:var(--bg-canvas);">
                        <img src="${escapeHtml(url)}" alt="Chart ${idx + 1}" data-jf-preview="${escapeHtml(url)}" style="width:100%;height:100%;object-fit:cover;cursor:zoom-in;" />
                        <button type="button" data-jf-rmimg="${idx}" title="Xóa ảnh" style="position:absolute;top:3px;right:3px;width:20px;height:20px;border:none;border-radius:50%;background:rgba(0,0,0,0.75);color:#fff;cursor:pointer;font-size:12px;line-height:1;">×</button>
                      </div>
                    `
                      )
                      .join('')}
                  </div>
                `
                    : `<div class="text-xs text-muted">Chưa có ảnh biểu đồ đính kèm.</div>`
                }
              </div>

              <div class="form-group">
                <label class="form-label" for="jf-notes">Ghi chú bối cảnh &amp; bài học sau lệnh</label>
                <textarea class="textarea" id="jf-notes" rows="3" placeholder="Ghi lại lý do vào lệnh, trạng thái tâm lý, và bài học rút ra...">${escapeHtml(f.notes)}</textarea>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" id="jrn-modal-cancel">Hủy</button>
              <button type="submit" class="btn btn-primary" id="jrn-modal-save" ${state.saving || state.uploading ? 'disabled' : ''}>
                ${state.saving ? 'Đang lưu...' : isEdit ? 'Cập Nhật Lệnh' : 'Lưu Lệnh Mới'}
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  function renderDeleteConfirm() {
    if (!state.deleteTarget) return '';
    const t = state.deleteTarget;
    return `
      <div class="modal-backdrop" id="jrn-del-backdrop" role="dialog" aria-modal="true" aria-labelledby="jrn-del-title">
        <div class="modal" style="width:min(440px,100%);">
          <div class="modal-header">
            <h2 class="modal-title text-rose" id="jrn-del-title">Xác Nhận Xóa Lệnh</h2>
            <button type="button" class="btn-icon" id="jrn-del-close" aria-label="Đóng">×</button>
          </div>
          <div class="modal-body">
            <p style="margin:0;">
              Bạn có chắc chắn muốn xóa lệnh <strong>${escapeHtml(t.asset)} ${escapeHtml(t.direction)}</strong> ngày <strong class="mono">${escapeHtml(t.date)}</strong> (${escapeHtml(t.model)}, <strong>${fmtUsd(t.pnlUsd)}</strong>)?
            </p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="jrn-del-cancel">Hủy</button>
            <button type="button" class="btn btn-danger" id="jrn-del-confirm">Xóa Vĩnh Viễn</button>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    const pageHeaderHtml = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Nhật Ký Giao Dịch &amp; Backtest</h1>
          <p class="page-subtitle">
            Lưu trữ đầy đủ lệnh thực chiến, đối chiếu <strong>11 lệnh Backtest Mẫu của Mentor</strong>, gắn tag sai sót &amp; đính kèm ảnh biểu đồ
          </p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="jrn-export-csv">Xuất CSV</button>
          <button type="button" class="btn btn-secondary btn-sm" id="jrn-export-json">Xuất JSON</button>
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
            Nhập JSON
            <input type="file" id="jrn-import-json" accept="application/json,.json" hidden />
          </label>
          <button type="button" class="btn btn-primary" id="jrn-btn-add">+ Thêm Lệnh Mới</button>
        </div>
      </div>
    `;

    if (state.loading && !state.hasLoaded) {
      container.innerHTML = `
        ${pageHeaderHtml}
        <div class="kpi-strip">
          <div class="skeleton skeleton-card" style="height:88px;"></div>
          <div class="skeleton skeleton-card" style="height:88px;"></div>
          <div class="skeleton skeleton-card" style="height:88px;"></div>
          <div class="skeleton skeleton-card" style="height:88px;"></div>
          <div class="skeleton skeleton-card" style="height:88px;"></div>
        </div>
        <div class="card">
          <div class="card-body stack-sm">
            <div class="skeleton skeleton-line" style="height:22px;width:40%;"></div>
            <div class="skeleton skeleton-line"></div>
            <div class="skeleton skeleton-line"></div>
            <div class="skeleton skeleton-line" style="width:82%;"></div>
          </div>
        </div>
      `;
      return;
    }

    if (state.error) {
      container.innerHTML = `
        ${pageHeaderHtml}
        <div class="card">
          <div class="card-body">
            <div class="error-state" role="alert">
              <div class="error-state-body">
                <span class="error-state-icon" aria-hidden="true">⚠</span>
                <div>
                  <div class="error-state-title">Không tải được nhật ký giao dịch</div>
                  <div class="error-state-desc">${escapeHtml(state.error)}</div>
                </div>
              </div>
              <div class="error-state-actions">
                <button type="button" class="btn btn-primary btn-sm" id="jrn-btn-retry">Thử lại</button>
              </div>
            </div>
          </div>
        </div>
      `;
      container.querySelector('#jrn-btn-add')?.addEventListener('click', () => openModal(null));
      container.querySelector('#jrn-btn-retry')?.addEventListener('click', async () => {
        await fetchTrades();
        render();
      });
      return;
    }

    const allCount = state.allTrades.length;
    const mineCount = state.allTrades.filter((t) => t.source === 'mine').length;
    const mentorCount = state.allTrades.filter((t) => t.source === 'mentor-backtest').length;

    const dynamicModels = Array.from(
      new Set([...MODEL_OPTIONS, ...state.allTrades.map((t) => t.model).filter(Boolean)])
    );
    const dynamicAssets = Array.from(
      new Set([...ASSET_OPTIONS, ...state.allTrades.map((t) => t.asset).filter(Boolean)])
    );
    const dynamicSessions = Array.from(
      new Set([...SESSION_OPTIONS, ...state.allTrades.map((t) => t.session).filter(Boolean)])
    );

    const summary = computeSummary(state.filteredTrades);
    const hasExtraFilters = Boolean(
      state.filters.model ||
      state.filters.asset ||
      state.filters.session ||
      state.filters.outcome ||
      state.filters.q.trim()
    );
    const isMineZero = state.filters.source === 'mine' && mineCount === 0 && !hasExtraFilters;

    container.innerHTML = `
      ${pageHeaderHtml}

      <!-- Source Tabs + Filter Bar -->
      <div class="card">
        <div class="card-body stack-md">
          <div class="flex-between">
            <div class="segmented-control jrn-src-control">
              <button type="button" class="seg-btn ${state.filters.source === 'all' ? 'active' : ''}" data-jrn-src="all">
                Tất cả (${allCount})
              </button>
              <button type="button" class="seg-btn ${state.filters.source === 'mine' ? 'active' : ''}" data-jrn-src="mine">
                Lệnh của tôi (${mineCount})
              </button>
              <button type="button" class="seg-btn ${state.filters.source === 'mentor-backtest' ? 'active' : ''}" data-jrn-src="mentor-backtest">
                Backtest Mẫu Mentor (${mentorCount})
              </button>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" id="jrn-clear-filters">Đặt lại bộ lọc</button>
          </div>

          <div class="jrn-filter-grid">
            <div class="form-group">
              <label class="form-label" for="jrn-flt-model">Mô hình</label>
              <select class="select" id="jrn-flt-model">
                <option value="">Tất cả mô hình</option>
                ${dynamicModels.map((m) => `<option value="${escapeHtml(m)}" ${state.filters.model === m ? 'selected' : ''}>${escapeHtml(m)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="jrn-flt-asset">Tài sản</label>
              <select class="select" id="jrn-flt-asset">
                <option value="">Tất cả tài sản</option>
                ${dynamicAssets.map((a) => `<option value="${escapeHtml(a)}" ${state.filters.asset === a ? 'selected' : ''}>${escapeHtml(a)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="jrn-flt-session">Phiên</label>
              <select class="select" id="jrn-flt-session">
                <option value="">Tất cả phiên</option>
                ${dynamicSessions.map((s) => `<option value="${escapeHtml(s)}" ${state.filters.session === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="jrn-flt-outcome">Kết quả</label>
              <select class="select" id="jrn-flt-outcome">
                <option value="">Tất cả</option>
                <option value="Win" ${state.filters.outcome === 'Win' ? 'selected' : ''}>Win</option>
                <option value="Loss" ${state.filters.outcome === 'Loss' ? 'selected' : ''}>Loss</option>
                <option value="BE" ${state.filters.outcome === 'BE' ? 'selected' : ''}>BE</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="jrn-flt-q">Tìm kiếm (ghi chú / tag / ngày)</label>
              <input type="text" class="input" id="jrn-flt-q" placeholder="VD: CPI, iFVG, 2026-04..." value="${escapeHtml(state.filters.q)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="jrn-flt-sort">Thứ tự</label>
              <select class="select" id="jrn-flt-sort">
                <option value="desc" ${state.filters.sort === 'desc' ? 'selected' : ''}>Mới nhất trước</option>
                <option value="asc" ${state.filters.sort === 'asc' ? 'selected' : ''}>Cũ nhất trước</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <!-- Summary Strip for Filtered View -->
      <div class="kpi-strip" id="jrn-summary-strip">
        <div class="kpi-card">
          <span class="kpi-label">Số lệnh hiển thị</span>
          <span class="kpi-value" id="jrn-sum-count">${summary.count}</span>
          <span class="kpi-sub">${summary.wins}W – ${summary.losses}L – ${summary.bes}BE</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Win Rate</span>
          <span class="kpi-value text-cyan">${summary.winRate.toFixed(1)}%</span>
          <span class="kpi-sub">Theo bộ lọc hiện tại</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Net PnL ($)</span>
          <span class="kpi-value ${summary.netPnl >= 0 ? 'text-win' : 'text-loss'}">${fmtUsd(summary.netPnl)}</span>
          <span class="kpi-sub">Tổng lợi nhuận ròng</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Net R</span>
          <span class="kpi-value ${summary.netR >= 0 ? 'text-win' : 'text-loss'}">${fmtR(summary.netR)}</span>
          <span class="kpi-sub">Hiệu suất chuẩn R-Multiple</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Tuân thủ quy tắc</span>
          <span class="kpi-value ${summary.disciplineRate >= 90 ? 'text-win' : 'text-amber'}">${summary.disciplineRate.toFixed(0)}%</span>
          <span class="kpi-sub">Không dính mistakeTags</span>
        </div>
      </div>

      ${
        state.filteredTrades.length === 0
          ? `
        <div class="card" id="jrn-empty-state">
          <div class="card-body">
            <div class="empty-state">
              <div class="empty-state-icon" aria-hidden="true">
                ${
                  isMineZero
                    ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" stroke-linecap="round" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /><path d="M8 7h8M8 11h6" stroke-linecap="round" /></svg>'
                    : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.35-4.35" stroke-linecap="round" /></svg>'
                }
              </div>
              <h2 class="empty-state-title">
                ${isMineZero ? 'Bạn chưa có lệnh cá nhân nào' : 'Không tìm thấy lệnh phù hợp bộ lọc'}
              </h2>
              <p class="empty-state-desc">
                ${
                  isMineZero
                    ? 'Hãy chạy Checklist 6 Bước trước khi bấm lệnh để giữ kỷ luật ICT, sau đó ghi lại lệnh đầu tiên của bạn — hoặc đối chiếu 11 lệnh Backtest Mẫu của Mentor.'
                    : 'Không có lệnh nào khớp với từ khóa hoặc điều kiện lọc hiện tại. Bạn có thể đặt lại bộ lọc hoặc thêm lệnh mới.'
                }
              </p>
              <div class="empty-state-actions">
                ${
                  isMineZero
                    ? `
                  <button type="button" class="btn btn-primary btn-sm" id="jrn-empty-add">Ghi Lệnh Đầu Tiên</button>
                  <button type="button" class="btn btn-secondary btn-sm" id="jrn-empty-checklist">Mở Checklist</button>
                  <button type="button" class="btn btn-ghost btn-sm" id="jrn-empty-mentor">Xem Backtest Mẫu Mentor</button>
                `
                    : `
                  <button type="button" class="btn btn-primary btn-sm" id="jrn-empty-reset">Đặt lại bộ lọc</button>
                  <button type="button" class="btn btn-secondary btn-sm" id="jrn-empty-add">+ Thêm Lệnh Mới</button>
                `
                }
              </div>
            </div>
          </div>
        </div>
      `
          : `
      <!-- Trade Table (Responsive Mobile Cards at <=720px) -->
      <div class="table-wrap jrn-table-wrap">
        <table class="data-table" id="jrn-table">
          <thead>
            <tr>
              <th>Ngày / Giờ</th>
              <th>Tài sản &amp; Chiều</th>
              <th>Mô hình &amp; Phiên</th>
              <th class="num">Entry / SL / TP</th>
              <th class="num">R / PnL ($)</th>
              <th>Kết quả</th>
              <th>Checklist &amp; Tags</th>
              <th>Ảnh</th>
              <th class="text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${state.filteredTrades
              .map((t) => {
                const outCls = t.outcome === 'Win' ? 'badge-win' : t.outcome === 'Loss' ? 'badge-loss' : 'badge-be';
                const dirCls = t.direction === 'Buy' ? 'text-win' : 'text-loss';
                const srcBadge =
                  t.source === 'mentor-backtest'
                    ? '<span class="badge badge-amber">Mentor BT</span>'
                    : '<span class="badge badge-cyan">Của tôi</span>';
                const shots = Array.isArray(t.screenshots) ? t.screenshots : [];

                return `
                  <tr data-trade-id="${escapeHtml(t.id)}">
                    <td data-label="Ngày / Giờ">
                      <div class="mono fw-600">${escapeHtml(t.date)}</div>
                      <div class="text-xs text-muted">${escapeHtml(t.time || '—')} · ${srcBadge}</div>
                    </td>
                    <td data-label="Tài sản &amp; Chiều">
                      <div class="fw-700">${escapeHtml(t.asset)} <span class="${dirCls}">${escapeHtml(t.direction.toUpperCase())}</span></div>
                      <div class="text-xs text-muted mono">SL: ${t.slPoints !== null && t.slPoints !== undefined ? `${t.slPoints} pts` : '—'} · 1R $${t.riskUsd ?? 500}</div>
                    </td>
                    <td data-label="Mô hình &amp; Phiên">
                      <div class="fw-600">${escapeHtml(t.model)}</div>
                      <div class="text-xs text-secondary">${escapeHtml(t.session || '—')}</div>
                    </td>
                    <td class="num text-xs" data-label="Entry / SL / TP">
                      <div>E: ${t.entryPrice ?? '—'}</div>
                      <div class="text-muted">SL: ${t.slPrice ?? '—'} · TP: ${t.tpPrice ?? '—'}</div>
                    </td>
                    <td class="num" data-label="R / PnL ($)">
                      <div class="fw-700 ${Number(t.pnlUsd) >= 0 ? 'text-win' : 'text-loss'}">${fmtUsd(t.pnlUsd)}</div>
                      <div class="text-xs ${Number(t.rMultiple) >= 0 ? 'text-win' : 'text-loss'}">${fmtR(t.rMultiple)}</div>
                    </td>
                    <td data-label="Kết quả">
                      <span class="badge ${outCls}">${escapeHtml(t.outcome)}</span>
                    </td>
                    <td class="jrn-td-tags" data-label="Checklist &amp; Tags" style="max-width:250px;">
                      <div class="chip-group">
                        ${t.checklistGrade ? `<span class="badge badge-neutral">${escapeHtml(t.checklistGrade)}${t.checklistScore !== null && t.checklistScore !== undefined ? ` (${t.checklistScore})` : ''}</span>` : ''}
                        ${(t.setupTags || []).slice(0, 4).map((tag) => `<span class="badge badge-cyan">${escapeHtml(tag)}</span>`).join('')}
                        ${(t.mistakeTags || []).map((tag) => `<span class="badge badge-danger">${escapeHtml(tag)}</span>`).join('')}
                      </div>
                      ${t.notes ? `<div class="text-xs text-secondary" style="margin-top:4px;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;" title="${escapeHtml(t.notes)}">${escapeHtml(t.notes)}</div>` : ''}
                    </td>
                    <td data-label="Ảnh">
                      ${
                        shots.length > 0
                          ? `
                        <div style="display:flex;gap:4px;align-items:center;">
                          <img
                            src="${escapeHtml(shots[0])}"
                            alt="Chart ${escapeHtml(t.asset)}"
                            data-jrn-zoom="${escapeHtml(shots[0])}"
                            data-jrn-caption="${escapeHtml(`${t.date} · ${t.asset} ${t.direction} (${t.model}) · ${fmtUsd(t.pnlUsd)}`)}"
                            style="width:54px;height:36px;object-fit:cover;border-radius:4px;border:1px solid var(--border-strong);cursor:zoom-in;"
                          />
                          ${shots.length > 1 ? `<span class="badge badge-neutral mono" style="cursor:pointer;" data-jrn-zoom="${escapeHtml(shots[1])}" data-jrn-caption="${escapeHtml(`${t.date} · ${t.asset} ${t.direction}`)}">+${shots.length - 1}</span>` : ''}
                        </div>
                      `
                          : `<span class="text-xs text-muted">—</span>`
                      }
                    </td>
                    <td class="text-right jrn-td-actions" data-label="Thao tác">
                      <div style="display:inline-flex;gap:6px;">
                        <button type="button" class="btn btn-secondary btn-sm" data-jrn-edit="${escapeHtml(t.id)}">Sửa</button>
                        <button type="button" class="btn btn-danger btn-sm" data-jrn-del="${escapeHtml(t.id)}">Xóa</button>
                      </div>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
      `
      }

      ${renderModal()}
      ${renderDeleteConfirm()}
    `;

    // Wire empty state CTAs
    container.querySelector('#jrn-empty-add')?.addEventListener('click', () => {
      openModal(null, { source: state.filters.source === 'mentor-backtest' ? 'mentor-backtest' : 'mine' });
    });
    container.querySelector('#jrn-empty-checklist')?.addEventListener('click', () => {
      ctx.navigateTo('checklist');
    });
    container.querySelector('#jrn-empty-mentor')?.addEventListener('click', async () => {
      state.filters.source = 'mentor-backtest';
      await fetchTrades();
      render();
    });
    container.querySelector('#jrn-empty-reset')?.addEventListener('click', async () => {
      state.filters = { source: 'all', model: '', asset: '', session: '', outcome: '', q: '', sort: 'desc' };
      await fetchTrades();
      render();
    });

    // Wire toolbar & filters
    container.querySelector('#jrn-btn-add')?.addEventListener('click', () => openModal(null));
    container.querySelector('#jrn-export-csv')?.addEventListener('click', exportCsv);
    container.querySelector('#jrn-export-json')?.addEventListener('click', exportJson);

    container.querySelector('#jrn-import-json')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const res = await ctx.api.importTrades(parsed);
        ctx.toast(`Đã nhập ${res.imported} lệnh mới (bỏ qua ${res.skipped} trùng ID).`, 'success');
        await fetchTrades();
        ctx.emitDataChanged({ type: 'trades' });
        render();
      } catch (err) {
        ctx.toast(`Lỗi nhập JSON: ${err.message}`, 'error');
      } finally {
        e.target.value = '';
      }
    });

    container.querySelectorAll('[data-jrn-src]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        state.filters.source = btn.dataset.jrnSrc;
        await fetchTrades();
        render();
      });
    });

    container.querySelector('#jrn-clear-filters')?.addEventListener('click', async () => {
      state.filters = { source: 'all', model: '', asset: '', session: '', outcome: '', q: '', sort: 'desc' };
      await fetchTrades();
      render();
    });

    const bindFilterSelect = (sel, key) => {
      container.querySelector(sel)?.addEventListener('change', async (e) => {
        state.filters[key] = e.target.value;
        await fetchTrades();
        render();
      });
    };
    bindFilterSelect('#jrn-flt-model', 'model');
    bindFilterSelect('#jrn-flt-asset', 'asset');
    bindFilterSelect('#jrn-flt-session', 'session');
    bindFilterSelect('#jrn-flt-outcome', 'outcome');
    bindFilterSelect('#jrn-flt-sort', 'sort');

    let qDebounce = null;
    container.querySelector('#jrn-flt-q')?.addEventListener('input', (e) => {
      state.filters.q = e.target.value;
      clearTimeout(qDebounce);
      qDebounce = setTimeout(async () => {
        await fetchTrades();
        render();
        const inputEl = container.querySelector('#jrn-flt-q');
        if (inputEl) {
          inputEl.focus();
          inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
        }
      }, 220);
    });

    // Wire table actions
    container.querySelectorAll('[data-jrn-zoom]').forEach((el) => {
      el.addEventListener('click', () => {
        ctx.openLightbox(el.dataset.jrnZoom, el.dataset.jrnCaption || 'Ảnh biểu đồ lệnh');
      });
    });

    container.querySelectorAll('[data-jrn-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trade = state.allTrades.find((t) => t.id === btn.dataset.jrnEdit);
        if (trade) openModal(trade);
      });
    });

    container.querySelectorAll('[data-jrn-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trade = state.allTrades.find((t) => t.id === btn.dataset.jrnDel);
        if (trade) {
          state.deleteTarget = trade;
          render();
        }
      });
    });

    // Wire Delete Confirmation Modal
    container.querySelector('#jrn-del-close')?.addEventListener('click', () => {
      state.deleteTarget = null;
      render();
    });
    container.querySelector('#jrn-del-cancel')?.addEventListener('click', () => {
      state.deleteTarget = null;
      render();
    });
    container.querySelector('#jrn-del-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'jrn-del-backdrop') {
        state.deleteTarget = null;
        render();
      }
    });
    container.querySelector('#jrn-del-confirm')?.addEventListener('click', async () => {
      if (!state.deleteTarget) return;
      const targetId = state.deleteTarget.id;
      try {
        await ctx.api.deleteTrade(targetId);
        state.deleteTarget = null;
        ctx.toast('Đã xóa lệnh khỏi nhật ký.', 'info');
        await fetchTrades();
        ctx.emitDataChanged({ type: 'trades' });
        render();
      } catch (err) {
        ctx.toast(`Không xóa được lệnh: ${err.message}`, 'error');
      }
    });

    // Wire Add / Edit Modal
    if (state.modalOpen && state.form) {
      const f = state.form;
      container.querySelector('#jrn-modal-close')?.addEventListener('click', closeModal);
      container.querySelector('#jrn-modal-cancel')?.addEventListener('click', closeModal);
      container.querySelector('#jrn-modal-backdrop')?.addEventListener('click', (e) => {
        if (e.target.id === 'jrn-modal-backdrop') closeModal();
      });

      const syncField = (id, key, isNum = false) => {
        container.querySelector(id)?.addEventListener('input', (e) => {
          f[key] = isNum ? e.target.value : e.target.value;
        });
        container.querySelector(id)?.addEventListener('change', (e) => {
          f[key] = e.target.value;
        });
      };

      syncField('#jf-date', 'date');
      syncField('#jf-time', 'time');
      syncField('#jf-source', 'source');
      syncField('#jf-asset', 'asset');
      syncField('#jf-session', 'session');
      syncField('#jf-model', 'model');
      syncField('#jf-direction', 'direction');
      syncField('#jf-outcome', 'outcome');
      syncField('#jf-entry', 'entryPrice', true);
      syncField('#jf-sl', 'slPrice', true);
      syncField('#jf-tp', 'tpPrice', true);
      syncField('#jf-slpts', 'slPoints', true);
      syncField('#jf-grade', 'checklistGrade');
      syncField('#jf-score', 'checklistScore', true);
      syncField('#jf-notes', 'notes');

      const recalculateSlPoints = () => {
        const entry = parseFloat(f.entryPrice);
        const sl = parseFloat(f.slPrice);
        if (Number.isFinite(entry) && Number.isFinite(sl)) {
          const pts = Math.round(Math.abs(entry - sl) * 100) / 100;
          f.slPoints = pts;
          const ptsEl = container.querySelector('#jf-slpts');
          if (ptsEl) ptsEl.value = pts;
        }
      };
      container.querySelector('#jf-entry')?.addEventListener('change', recalculateSlPoints);
      container.querySelector('#jf-sl')?.addEventListener('change', recalculateSlPoints);

      const syncRiskPnlToR = () => {
        const risk = parseFloat(f.riskUsd);
        const pnl = parseFloat(f.pnlUsd);
        if (Number.isFinite(risk) && risk > 0 && Number.isFinite(pnl)) {
          const r = Math.round((pnl / risk) * 100) / 100;
          f.rMultiple = r;
          const rEl = container.querySelector('#jf-rmult');
          if (rEl) rEl.value = r;
          f.outcome = pnl > 0 ? 'Win' : pnl < 0 ? 'Loss' : 'BE';
          const outEl = container.querySelector('#jf-outcome');
          if (outEl) outEl.value = f.outcome;
        }
      };

      container.querySelector('#jf-risk')?.addEventListener('input', (e) => {
        f.riskUsd = e.target.value;
        syncRiskPnlToR();
      });
      container.querySelector('#jf-pnl')?.addEventListener('input', (e) => {
        f.pnlUsd = e.target.value;
        syncRiskPnlToR();
      });
      container.querySelector('#jf-rmult')?.addEventListener('input', (e) => {
        f.rMultiple = e.target.value;
      });

      container.querySelectorAll('[data-jf-setup]').forEach((chip) => {
        chip.addEventListener('click', () => {
          const tag = chip.dataset.jfSetup;
          const idx = f.setupTags.indexOf(tag);
          if (idx >= 0) f.setupTags.splice(idx, 1);
          else f.setupTags.push(tag);
          chip.classList.toggle('active', idx < 0);
        });
      });

      container.querySelectorAll('[data-jf-mistake]').forEach((chip) => {
        chip.addEventListener('click', () => {
          const tag = chip.dataset.jfMistake;
          const idx = f.mistakeTags.indexOf(tag);
          if (idx >= 0) f.mistakeTags.splice(idx, 1);
          else f.mistakeTags.push(tag);
          chip.classList.toggle('active', idx < 0);
        });
      });

      container.querySelector('#jf-upload-input')?.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        state.uploading = true;
        render();
        try {
          for (const file of files) {
            if (file.size > 10 * 1024 * 1024) {
              ctx.toast(`Tệp ${file.name} vượt quá giới hạn 10 MB.`, 'warning');
              continue;
            }
            const dataUrl = await readFileAsDataUrl(file);
            const saved = await ctx.api.uploadImage(file.name, dataUrl);
            if (saved && saved.url) {
              state.form.screenshots.push(saved.url);
            }
          }
          ctx.toast('Đã tải ảnh biểu đồ lên máy chủ cục bộ.', 'success');
        } catch (err) {
          ctx.toast(`Lỗi tải ảnh: ${err.message}`, 'error');
        } finally {
          state.uploading = false;
          render();
        }
      });

      container.querySelectorAll('[data-jf-preview]').forEach((img) => {
        img.addEventListener('click', () => {
          ctx.openLightbox(img.dataset.jfPreview, 'Ảnh biểu đồ đính kèm');
        });
      });

      container.querySelectorAll('[data-jf-rmimg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.jfRmimg);
          f.screenshots.splice(idx, 1);
          render();
        });
      });

      container.querySelector('#jrn-trade-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (state.saving) return;
        state.saving = true;

        const payload = {
          source: f.source,
          date: f.date,
          time: f.time,
          asset: f.asset,
          session: f.session,
          model: f.model,
          direction: f.direction,
          entryPrice: f.entryPrice === '' ? null : Number(f.entryPrice),
          slPrice: f.slPrice === '' ? null : Number(f.slPrice),
          tpPrice: f.tpPrice === '' ? null : Number(f.tpPrice),
          slPoints: f.slPoints === '' ? null : Number(f.slPoints),
          riskUsd: Number(f.riskUsd) || 0,
          pnlUsd: Number(f.pnlUsd) || 0,
          rMultiple: Number(f.rMultiple) || 0,
          outcome: f.outcome,
          checklistGrade: f.checklistGrade,
          checklistScore: f.checklistScore === '' ? null : Number(f.checklistScore),
          setupTags: [...f.setupTags],
          mistakeTags: [...f.mistakeTags],
          screenshots: [...f.screenshots],
          notes: f.notes,
        };

        try {
          if (state.editingId) {
            await ctx.api.updateTrade(state.editingId, payload);
            ctx.toast('Đã cập nhật lệnh thành công!', 'success');
          } else {
            await ctx.api.createTrade(payload);
            ctx.toast('Đã thêm lệnh mới vào nhật ký!', 'success');
          }
          state.saving = false;
          state.modalOpen = false;
          state.editingId = null;
          state.form = null;
          await fetchTrades();
          ctx.emitDataChanged({ type: 'trades' });
          render();
        } catch (err) {
          state.saving = false;
          ctx.toast(`Lỗi lưu lệnh: ${err.message}`, 'error');
          render();
        }
      });
    }
  }

  let lastPrefillRef = null;

  function handlePrefill(prefill) {
    if (!prefill || typeof prefill !== 'object') return;
    if (prefill === lastPrefillRef && state.modalOpen) return;
    lastPrefillRef = prefill;
    openModal(null, prefill);
  }

  container.addEventListener('journal:prefill', (e) => {
    const prefill = ctx.consumePendingPrefill() || e.detail;
    handlePrefill(prefill);
  });

  ctx.onNavigate('journal', async (opts) => {
    if (opts && opts.prefill) {
      const consumed = ctx.consumePendingPrefill() || opts.prefill;
      handlePrefill(consumed);
      await fetchTrades();
      return;
    }
    await fetchTrades();
    render();
  });

  ctx.onDataChanged(async (detail) => {
    if (detail?.type === 'trades') return; // already refreshed by our own mutation
    await fetchTrades();
    render();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const lightbox = document.getElementById('lightbox-modal');
    if (lightbox && !lightbox.hidden) return;
    if (state.deleteTarget) {
      state.deleteTarget = null;
      render();
    } else if (state.modalOpen) {
      closeModal();
    }
  });

  await fetchTrades();
  const initialPrefill = ctx.consumePendingPrefill();
  if (initialPrefill) {
    handlePrefill(initialPrefill);
  } else {
    render();
  }
}
