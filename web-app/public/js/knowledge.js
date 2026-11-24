/**
 * ICT Knowledge Hub, 7-Diagram Gallery & 4-Week Study / Backtest Progress Tracker
 * Pure ES Module — zero external dependencies.
 *
 * Mounts inside `#view-knowledge` via `export function initKnowledge(container, ctx)`.
 */

import { renderMarkdown } from './markdown.js';

const DEFAULT_DOC_PATH = '05_Chien_Luoc_va_So_Do_ICT/CHIEN_LUOC_GIAO_DICH_ICT_HOAN_CHINH.md';
const MAX_BACKTEST_TARGET = 100;

const DRIVE_CHANNEL_ORDER = [
  {
    id: 'kien-thuc-ict',
    title: '#kiến-thức-ict',
    subtitle: '9 bài nền tảng ICT (11 video Google Drive view-only — Bai 00 đến Bai 08)',
  },
  {
    id: 'mau-hinh-cr-model',
    title: '#mẫu-hình-cr-model',
    subtitle: '4 mô hình CR Model theo phiên Á / Âu / Mỹ & 7H CRT Swing (5 video Drive)',
  },
  {
    id: 'mau-hinh-khac',
    title: '#mẫu-hình-khác',
    subtitle: '5 chiến lược mở rộng: Premarket Asia, NY Liquidity, Magic Model, Magic Lines, H1 (5 video Drive)',
  },
];

function escapeAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeText(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectScopedStyles() {
  if (document.getElementById('knowledge-module-styles')) return;
  const style = document.createElement('style');
  style.id = 'knowledge-module-styles';
  style.textContent = `
    .k-tab-panel {
      min-width: 0;
    }
    .k-reader-shell {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
      max-width: 100%;
    }
    .k-reader-topbar {
      position: sticky;
      top: calc(var(--topbar-height) + 8px);
      z-index: 18;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      padding: 10px 14px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
    }
    .k-reader-topbar-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      min-width: 0;
    }
    .k-reader-meta {
      min-width: 0;
      flex: 1 1 220px;
    }
    .k-reader-title {
      font-size: 15px;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    .k-reader-path {
      overflow-wrap: anywhere;
      word-break: break-word;
      margin-top: 2px;
    }
    .k-reader-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      flex-shrink: 0;
    }
    .k-toc-drawer {
      background: var(--bg-elevated);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      padding: 8px 10px;
      max-height: 220px;
      overflow-y: auto;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .k-toc-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 9px;
      border-radius: 99px;
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
      color: var(--text-secondary);
      font-size: 11.5px;
      font-weight: 500;
      cursor: pointer;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      transition: border-color 0.14s ease, color 0.14s ease;
    }
    .k-toc-pill:hover {
      border-color: var(--accent-cyan);
      color: var(--accent-cyan);
    }
    .k-toc-pill.level-3 {
      font-size: 11px;
      opacity: 0.9;
    }
    .k-mobile-tree-toggle {
      display: none;
    }
    .k-doc-search-row {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--border-subtle);
    }
    .k-doc-item-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 6px;
    }
    .k-doc-sub {
      display: block;
      font-size: 10.5px;
      color: var(--text-muted);
      font-family: var(--font-mono);
      margin-top: 2px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .k-diagram-body {
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex: 1;
      min-width: 0;
    }
    .k-diagram-desc {
      margin: 0;
      font-size: 12.5px;
      color: var(--text-secondary);
      line-height: 1.5;
      flex: 1;
    }
    .k-week-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .k-milestone-row {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 11px 13px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-subtle);
      background: var(--bg-elevated);
      transition: border-color 0.14s ease, background 0.14s ease;
    }
    .k-milestone-row.done {
      border-color: var(--accent-emerald-border);
      background: var(--accent-emerald-soft);
    }
    .k-milestone-check {
      width: 18px;
      height: 18px;
      margin-top: 2px;
      accent-color: var(--accent-emerald);
      cursor: pointer;
      flex-shrink: 0;
    }
    .k-drive-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 12px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-subtle);
      background: var(--bg-elevated);
      flex-wrap: wrap;
    }
    .k-drive-row.watched {
      border-color: var(--accent-emerald-border);
      background: var(--accent-emerald-soft);
    }
    .k-drive-info {
      flex: 1 1 220px;
      min-width: 0;
    }
    .k-drive-info .mono {
      overflow-wrap: anywhere;
    }
    .k-counter-big {
      font-family: var(--font-mono);
      font-variant-numeric: tabular-nums;
      font-size: 28px;
      font-weight: 800;
      line-height: 1.1;
    }
    .k-sync-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 10px;
    }
    .k-sync-tile {
      padding: 10px 12px;
      border-radius: var(--radius-sm);
      background: var(--bg-elevated);
      border: 1px solid var(--border-subtle);
      min-width: 0;
    }
    .markdown-body a {
      overflow-wrap: anywhere;
    }
    @media (max-width: 1080px) {
      .k-reader-topbar {
        position: static;
      }
      .k-mobile-tree-toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        width: 100%;
        padding: 10px 14px;
        border-radius: var(--radius-md);
        border: 1px solid var(--border-strong);
        background: var(--bg-surface);
        color: var(--text-primary);
        cursor: pointer;
        text-align: left;
        min-height: 44px;
        box-shadow: var(--shadow-sm);
      }
      .doc-tree.collapsed-mobile {
        display: none;
      }
    }
    @media (max-width: 900px) {
      .k-toc-pill {
        min-height: 36px;
        padding: 6px 12px;
        font-size: 12px;
      }
      .k-milestone-check {
        width: 20px;
        height: 20px;
      }
      .doc-item {
        min-height: 40px;
        padding: 8px 10px;
      }
      .k-drive-check-chip {
        min-height: 36px;
        padding: 6px 12px;
      }
    }
  `;
  document.head.appendChild(style);
}

export async function initKnowledge(container, ctx) {
  injectScopedStyles();

  const state = {
    activeTab: 'library', // 'library' | 'diagrams' | 'tracker'
    catalog: null,
    activeDocPath: DEFAULT_DOC_PATH,
    activeDocData: null,
    searchQuery: '',
    hideScripts: false,
    tocExpanded: true,
    mobileTreeOpen: false,
    activeWeekFilter: 'all', // 'all' | 1 | 2 | 3 | 4
    progress: ctx.getProgress(),
    journalSummary: {
      mineCount: 0,
      mineWinRate: 0,
      mineNetR: 0,
      mentorCount: 11,
      mentorWinRate: 72.73,
      mentorNetPnl: 6300,
    },
    loadingCatalog: true,
    loadingDoc: false,
    errorMsg: '',
  };

  let notesSaveTimer = null;
  let lastNotesSavedAt = '';

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Kho Kiến Thức ICT &amp; Lộ Trình Học Tập</h1>
        <p class="page-subtitle" id="k-subtitle">
          Đọc trọn bộ Playbook, tóm tắt bài giảng, 7 sơ đồ kỹ thuật 1600×900 và theo dõi tiến độ 4 tuần + 100 lệnh backtest.
        </p>
      </div>
      <div class="page-actions" id="k-stats-badges">
        <span class="badge badge-cyan">Đang tải thư viện...</span>
      </div>
    </div>

    <div class="tabs" id="k-subtabs" role="tablist" aria-label="Phân khu Kho Kiến Thức">
      <button class="tab-btn active" id="k-tab-library" type="button" role="tab" aria-selected="true" data-ktab="library">
        Tài Liệu (<span id="k-count-docs">28</span> Docs)
      </button>
      <button class="tab-btn" id="k-tab-diagrams" type="button" role="tab" aria-selected="false" data-ktab="diagrams">
        7 Sơ Đồ (1600×900)
      </button>
      <button class="tab-btn" id="k-tab-tracker" type="button" role="tab" aria-selected="false" data-ktab="tracker">
        Lộ Trình 4 Tuần (<span id="k-count-drive">21</span> Drive)
      </button>
    </div>

    <div id="k-panel-library" class="k-tab-panel"></div>
    <div id="k-panel-diagrams" class="k-tab-panel" hidden></div>
    <div id="k-panel-tracker" class="k-tab-panel" hidden></div>
  `;

  const panelLibrary = container.querySelector('#k-panel-library');
  const panelDiagrams = container.querySelector('#k-panel-diagrams');
  const panelTracker = container.querySelector('#k-panel-tracker');
  const statsBadgesEl = container.querySelector('#k-stats-badges');

  function renderCatalogSkeleton() {
    panelLibrary.innerHTML = `
      <div class="knowledge-layout">
        <div class="doc-tree">
          <div class="stack-sm">
            <div class="skeleton skeleton-line" style="height:34px;"></div>
            <div class="skeleton skeleton-line" style="width:70%;"></div>
            <div class="skeleton skeleton-line"></div>
            <div class="skeleton skeleton-line"></div>
            <div class="skeleton skeleton-line" style="width:85%;"></div>
            <div class="skeleton skeleton-line"></div>
          </div>
        </div>
        <div class="card">
          <div class="card-body stack-md">
            <div class="skeleton skeleton-line" style="height:24px;width:62%;"></div>
            <div class="skeleton skeleton-line" style="width:45%;"></div>
            <div class="skeleton skeleton-line"></div>
            <div class="skeleton skeleton-line"></div>
            <div class="skeleton skeleton-line" style="width:90%;"></div>
            <div class="skeleton skeleton-card" style="height:180px;"></div>
          </div>
        </div>
      </div>
    `;
  }

  function renderReaderSkeleton() {
    return `
      <div class="stack-md" aria-busy="true" aria-label="Đang tải tài liệu">
        <div class="skeleton skeleton-line" style="height:26px;width:68%;"></div>
        <div class="skeleton skeleton-line"></div>
        <div class="skeleton skeleton-line" style="width:92%;"></div>
        <div class="skeleton skeleton-line" style="width:80%;"></div>
        <div class="skeleton skeleton-card" style="height:160px;"></div>
        <div class="skeleton skeleton-line"></div>
        <div class="skeleton skeleton-line" style="width:76%;"></div>
      </div>
    `;
  }

  function updateMobileTreeToggleLabel(docTitle) {
    const activeDocEl = panelLibrary.querySelector('#k-mobile-active-doc');
    const toggleBtn = panelLibrary.querySelector('#k-mobile-tree-toggle');
    const chevronEl = panelLibrary.querySelector('#k-mobile-tree-chevron');
    const asideEl = panelLibrary.querySelector('#k-doc-tree-aside');

    if (activeDocEl && docTitle) {
      activeDocEl.textContent = docTitle;
    }
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', state.mobileTreeOpen ? 'true' : 'false');
    }
    if (chevronEl) {
      chevronEl.textContent = state.mobileTreeOpen ? 'Thu gọn ▲' : 'Chọn tài liệu ▼';
    }
    if (asideEl) {
      asideEl.classList.toggle('collapsed-mobile', !state.mobileTreeOpen);
    }
  }

  // -----------------------------------------------------------------------
  // Data Loading
  // -----------------------------------------------------------------------
  async function refreshJournalSummary() {
    try {
      const [mine, mentor] = await Promise.all([
        ctx.api.getAnalytics('mine').catch(() => null),
        ctx.api.getAnalytics('mentor-backtest').catch(() => null),
      ]);
      if (mine) {
        state.journalSummary.mineCount = Number(mine.totalTrades || 0);
        state.journalSummary.mineWinRate = Number(mine.winRate || 0);
        state.journalSummary.mineNetR = Number(mine.netR || 0);
      }
      if (mentor) {
        state.journalSummary.mentorCount = Number(mentor.totalTrades || 11);
        state.journalSummary.mentorWinRate = Number(mentor.winRate || 72.73);
        state.journalSummary.mentorNetPnl = Number(mentor.netPnl || 6300);
      }
    } catch {
      // Keep fallback numbers cleanly
    }
  }

  function updateHeaderBadges() {
    if (!state.catalog) return;
    const { stats } = state.catalog;
    const doneSteps = (state.progress.checklist || []).filter((c) => c.done).length;
    const totalSteps = (state.progress.checklist || []).length || 21;
    const watchedDrive = Object.values(state.progress.driveWatched || {}).filter(Boolean).length;
    const btCount = Number(state.progress.backtestCount || 0);

    const docSpan = container.querySelector('#k-count-docs');
    const imgSpan = container.querySelector('#k-count-imgs');
    const drvSpan = container.querySelector('#k-count-drive');
    if (docSpan) docSpan.textContent = String(stats.mdCount);
    if (imgSpan) imgSpan.textContent = String(stats.pngCount);
    if (drvSpan) drvSpan.textContent = String(stats.driveBlockedCount);

    if (statsBadgesEl) {
      statsBadgesEl.innerHTML = `
        <span class="badge badge-cyan mono">${stats.mdCount} tài liệu · ${stats.pngCount} ảnh</span>
        <span class="badge badge-emerald mono">Lộ trình: ${doneSteps}/${totalSteps}</span>
        <span class="badge badge-amber mono">Drive: ${watchedDrive}/${stats.driveBlockedCount}</span>
        <span class="badge badge-violet mono">Backtest: ${btCount}/${MAX_BACKTEST_TARGET}</span>
      `;
    }
  }

  async function loadDocument(docPath, anchorSlug = '', { scroll = true } = {}) {
    const targetPath = docPath || DEFAULT_DOC_PATH;
    state.activeDocPath = targetPath;
    state.loadingDoc = true;
    renderTreeSelection();

    const readerBody = panelLibrary.querySelector('#k-reader-body');
    const readerTitle = panelLibrary.querySelector('#k-reader-title');
    const readerPath = panelLibrary.querySelector('#k-reader-path');
    if (readerTitle) readerTitle.textContent = 'Đang tải tài liệu...';
    if (readerPath) readerPath.textContent = targetPath;
    updateMobileTreeToggleLabel(targetPath.split('/').pop() || targetPath);
    if (readerBody) {
      readerBody.innerHTML = renderReaderSkeleton();
    }

    try {
      const doc = await ctx.api.getAcademyDoc(targetPath);
      state.activeDocData = doc;
      state.loadingDoc = false;

      const resolvedTitle = doc.title || targetPath;
      if (readerTitle) readerTitle.textContent = resolvedTitle;
      if (readerPath) readerPath.textContent = doc.path;
      updateMobileTreeToggleLabel(resolvedTitle);

      if (readerBody) {
        readerBody.innerHTML = renderMarkdown(doc.markdown || '', {
          baseUrl: doc.baseUrl,
          docPath: doc.path,
        });
      }

      buildMiniToc();

      if (anchorSlug) {
        requestAnimationFrame(() => scrollToReaderAnchor(anchorSlug));
      } else if (scroll) {
        const readerTop = panelLibrary.querySelector('#k-reader-card');
        readerTop?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (err) {
      state.loadingDoc = false;
      if (readerTitle) readerTitle.textContent = 'Lỗi tải tài liệu';
      if (readerBody) {
        readerBody.innerHTML = `
          <div class="error-state" role="alert">
            <div class="error-state-body">
              <span class="error-state-icon" aria-hidden="true">⚠</span>
              <div>
                <div class="error-state-title">Không mở được tài liệu</div>
                <div class="error-state-desc">
                  <span class="mono">${escapeText(targetPath)}</span><br />
                  ${escapeText(err.message)}
                </div>
              </div>
            </div>
            <div class="error-state-actions">
              <button type="button" class="btn btn-primary btn-sm" id="k-retry-doc">Thử lại</button>
              <button type="button" class="btn btn-secondary btn-sm" id="k-fallback-doc">Về Playbook chính</button>
            </div>
          </div>
        `;
        readerBody.querySelector('#k-retry-doc')?.addEventListener('click', () => {
          loadDocument(targetPath, anchorSlug, { scroll: false });
        });
        readerBody.querySelector('#k-fallback-doc')?.addEventListener('click', () => {
          loadDocument(DEFAULT_DOC_PATH, '', { scroll: true });
        });
      }
    }
  }

  function scrollToReaderAnchor(anchorSlug) {
    const readerBody = panelLibrary.querySelector('#k-reader-body');
    if (!readerBody || !anchorSlug) return;
    const headings = readerBody.querySelectorAll('h1[id], h2[id], h3[id], h4[id]');
    let target = null;
    for (const h of headings) {
      if (h.id === anchorSlug) {
        target = h;
        break;
      }
    }
    if (!target) {
      const lower = anchorSlug.toLowerCase();
      for (const h of headings) {
        if (h.id.toLowerCase() === lower) {
          target = h;
          break;
        }
      }
    }
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function buildMiniToc() {
    const readerBody = panelLibrary.querySelector('#k-reader-body');
    const tocWrap = panelLibrary.querySelector('#k-toc-drawer');
    const tocCountEl = panelLibrary.querySelector('#k-toc-count');
    if (!readerBody || !tocWrap) return;

    const headings = [...readerBody.querySelectorAll('h2[id], h3[id]')];
    if (tocCountEl) tocCountEl.textContent = String(headings.length);

    if (headings.length === 0) {
      tocWrap.innerHTML = '<span class="text-xs text-muted">Tài liệu ngắn không có mục con.</span>';
      return;
    }

    tocWrap.innerHTML = headings
      .slice(0, 36)
      .map((h) => {
        const level = h.tagName === 'H3' ? 'level-3' : 'level-2';
        const text = (h.textContent || '').trim();
        return `
          <button type="button" class="k-toc-pill ${level}" data-toc-id="${escapeAttr(h.id)}" title="${escapeAttr(text)}">
            ${h.tagName === 'H3' ? '↳ ' : ''}${escapeText(text)}
          </button>
        `;
      })
      .join('');
  }

  // -----------------------------------------------------------------------
  // Render Sub-Tab 1: Document Library
  // -----------------------------------------------------------------------
  function renderLibraryShell() {
    const totalDocsCount = state.catalog?.stats?.mdCount || 28;
    const activeDocLabel = state.activeDocData?.title || state.activeDocPath.split('/').pop() || 'Chọn tài liệu';

    panelLibrary.innerHTML = `
      <div class="knowledge-layout">
        <button
          type="button"
          class="k-mobile-tree-toggle"
          id="k-mobile-tree-toggle"
          aria-expanded="${state.mobileTreeOpen ? 'true' : 'false'}"
          aria-controls="k-doc-tree-aside"
        >
          <span style="min-width:0;flex:1;">
            <span class="text-xs text-muted" style="display:block;">Danh mục tài liệu (<span id="k-mobile-doc-count">${totalDocsCount}</span>)</span>
            <strong class="text-sm" id="k-mobile-active-doc" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeText(activeDocLabel)}</strong>
          </span>
          <span class="badge badge-cyan" id="k-mobile-tree-chevron">${state.mobileTreeOpen ? 'Thu gọn ▲' : 'Chọn tài liệu ▼'}</span>
        </button>

        <aside class="doc-tree ${state.mobileTreeOpen ? '' : 'collapsed-mobile'}" id="k-doc-tree-aside" aria-label="Danh mục tài liệu ICT">
          <div class="k-doc-search-row">
            <input
              id="k-doc-search"
              class="input"
              type="search"
              placeholder="Tìm tiêu đề, tên file, mô hình..."
              value="${escapeAttr(state.searchQuery)}"
            />
            <div class="flex-between">
              <label class="flex-center text-xs text-secondary" style="cursor:pointer;">
                <input id="k-hide-scripts" type="checkbox" ${state.hideScripts ? 'checked' : ''} />
                <span>Ẩn file *_script.md</span>
              </label>
              <span class="text-xs text-muted mono" id="k-tree-match-count"></span>
            </div>
          </div>
          <div id="k-doc-groups"></div>
        </aside>

        <div class="k-reader-shell" id="k-reader-card">
          <div class="k-reader-topbar">
            <div class="k-reader-topbar-row">
              <div class="k-reader-meta">
                <div class="fw-700 k-reader-title" id="k-reader-title">Đang tải tài liệu...</div>
                <div class="text-xs text-muted mono k-reader-path" id="k-reader-path">${escapeText(state.activeDocPath)}</div>
              </div>
              <div class="k-reader-actions">
                <button type="button" class="btn btn-sm btn-secondary" id="k-toggle-toc-btn" aria-expanded="${state.tocExpanded ? 'true' : 'false'}">
                  Mục lục (<span id="k-toc-count">0</span>)
                </button>
                <button type="button" class="btn btn-sm btn-ghost" id="k-go-diagrams-btn">
                  7 Sơ Đồ
                </button>
              </div>
            </div>
            <div class="k-toc-drawer" id="k-toc-drawer" ${state.tocExpanded ? '' : 'hidden'}></div>
          </div>

          <div class="card">
            <div class="card-body" style="min-width:0;">
              <article class="markdown-body" id="k-reader-body">
                ${renderReaderSkeleton()}
              </article>
            </div>
          </div>
        </div>
      </div>
    `;

    // Wire Library Tree Controls
    const mobileTreeToggleBtn = panelLibrary.querySelector('#k-mobile-tree-toggle');
    const searchInput = panelLibrary.querySelector('#k-doc-search');
    const hideScriptsCb = panelLibrary.querySelector('#k-hide-scripts');
    const toggleTocBtn = panelLibrary.querySelector('#k-toggle-toc-btn');
    const goDiagramsBtn = panelLibrary.querySelector('#k-go-diagrams-btn');
    const tocDrawer = panelLibrary.querySelector('#k-toc-drawer');
    const readerBody = panelLibrary.querySelector('#k-reader-body');
    const groupsEl = panelLibrary.querySelector('#k-doc-groups');

    mobileTreeToggleBtn?.addEventListener('click', () => {
      state.mobileTreeOpen = !state.mobileTreeOpen;
      updateMobileTreeToggleLabel();
    });

    searchInput?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value || '';
      renderDocTree();
    });

    hideScriptsCb?.addEventListener('change', (e) => {
      state.hideScripts = Boolean(e.target.checked);
      renderDocTree();
    });

    toggleTocBtn?.addEventListener('click', () => {
      state.tocExpanded = !state.tocExpanded;
      if (tocDrawer) tocDrawer.hidden = !state.tocExpanded;
      toggleTocBtn.setAttribute('aria-expanded', state.tocExpanded ? 'true' : 'false');
    });

    goDiagramsBtn?.addEventListener('click', () => switchTab('diagrams'));

    tocDrawer?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-toc-id]');
      if (btn) scrollToReaderAnchor(btn.dataset.tocId);
    });

    groupsEl?.addEventListener('click', (e) => {
      const clearBtn = e.target.closest('#k-clear-doc-search');
      if (clearBtn) {
        state.searchQuery = '';
        state.hideScripts = false;
        if (searchInput) searchInput.value = '';
        if (hideScriptsCb) hideScriptsCb.checked = false;
        renderDocTree();
        return;
      }
      const itemBtn = e.target.closest('[data-doc-path]');
      if (itemBtn) {
        if (window.matchMedia('(max-width: 1080px)').matches) {
          state.mobileTreeOpen = false;
          updateMobileTreeToggleLabel();
        }
        loadDocument(itemBtn.dataset.docPath);
      }
    });

    // Event delegation inside rendered Markdown: click-to-zoom images & internal .md / anchor links
    readerBody?.addEventListener('click', (e) => {
      const img = e.target.closest('.doc-img');
      if (img) {
        e.preventDefault();
        ctx.openLightbox(img.dataset.zoomSrc || img.src, img.dataset.zoomCaption || img.alt || 'Biểu đồ ICT');
        return;
      }

      const docLink = e.target.closest('a[data-doc-path]');
      if (docLink) {
        e.preventDefault();
        loadDocument(docLink.dataset.docPath, docLink.dataset.docAnchor || '');
        return;
      }

      const anchorLink = e.target.closest('a[data-anchor]');
      if (anchorLink) {
        e.preventDefault();
        scrollToReaderAnchor(anchorLink.dataset.anchor);
      }
    });

    renderDocTree();
  }

  function renderDocTree() {
    const groupsEl = panelLibrary.querySelector('#k-doc-groups');
    const countEl = panelLibrary.querySelector('#k-tree-match-count');
    if (!groupsEl || !state.catalog) return;

    const q = state.searchQuery.trim().toLowerCase();
    let totalShown = 0;

    const html = state.catalog.groups
      .map((group) => {
        const filtered = (group.docs || []).filter((doc) => {
          if (state.hideScripts && doc.isScript) return false;
          if (!q) return true;
          return (
            (doc.title || '').toLowerCase().includes(q) ||
            (doc.fileName || '').toLowerCase().includes(q) ||
            (doc.path || '').toLowerCase().includes(q)
          );
        });

        if (filtered.length === 0) return '';
        totalShown += filtered.length;

        const itemsHtml = filtered
          .map((doc) => {
            const isActive = doc.path === state.activeDocPath;
            const scriptBadge = doc.isScript ? '<span class="badge badge-neutral" style="font-size:10px;padding:1px 5px;">Script</span>' : '';
            return `
              <button
                type="button"
                class="doc-item ${isActive ? 'active' : ''}"
                data-doc-path="${escapeAttr(doc.path)}"
                title="${escapeAttr(doc.path)}"
              >
                <div class="k-doc-item-row">
                  <span>${escapeText(doc.title)}</span>
                  ${scriptBadge}
                </div>
                <span class="k-doc-sub">${escapeText(doc.fileName)}</span>
              </button>
            `;
          })
          .join('');

        return `
          <div class="doc-group">
            <div class="doc-group-title">${escapeText(group.label)} (${filtered.length})</div>
            ${itemsHtml}
          </div>
        `;
      })
      .join('');

    if (countEl) countEl.textContent = `${totalShown} tài liệu`;

    groupsEl.innerHTML =
      html ||
      `
      <div class="empty-state" style="padding:18px 12px;">
        <div class="empty-state-title" style="font-size:13.5px;">Không tìm thấy tài liệu</div>
        <p class="empty-state-desc" style="font-size:12px;">Không có tài liệu nào khớp bộ lọc hoặc từ khóa hiện tại.</p>
        <div class="empty-state-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="k-clear-doc-search">Xóa bộ lọc tìm kiếm</button>
        </div>
      </div>
      `;
  }

  function renderTreeSelection() {
    const items = panelLibrary.querySelectorAll('.doc-item[data-doc-path]');
    items.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.docPath === state.activeDocPath);
    });
  }

  // -----------------------------------------------------------------------
  // Render Sub-Tab 2: 7-Diagram Technical Gallery (1600x900)
  // -----------------------------------------------------------------------
  function renderDiagramsGallery() {
    if (!state.catalog) return;
    const diagrams = state.catalog.diagrams || [];

    panelDiagrams.innerHTML = `
      <div class="stack-md">
        <div class="alert alert-info">
          <div>
            <strong>Bộ 7 Sơ Đồ Kỹ Thuật Độ Phân Giải Cao (1600×900 PNG)</strong><br />
            <span class="text-sm text-secondary">
              Tổng hợp trực quan toàn bộ hệ thống ICT Magic Trader Academy: Lộ trình học, Lịch phiên DST, Cấu trúc CSD &amp; 3 điều kiện PB, Engulfing vs. Cemented M4, Lưu đồ CR Model, Quy trình 7H CRT Swing và Checklist 6 bước. Bấm vào bất kỳ sơ đồ nào để mở Lightbox, giữ chuột kéo để di chuyển và cuộn chuột để phóng to/thu nhỏ.
            </span>
          </div>
          <button type="button" class="btn btn-sm btn-secondary" id="k-diag-readme-btn">Xem mục lục sơ đồ (.md)</button>
        </div>

        <div class="diagram-grid" id="k-diagram-grid">
          ${diagrams
            .map(
              (d) => `
              <article class="diagram-card" data-diagram-id="${escapeAttr(d.id)}">
                <img
                  src="${escapeAttr(d.url)}"
                  alt="${escapeAttr(d.title)}"
                  loading="lazy"
                  data-zoom-src="${escapeAttr(d.url)}"
                  data-zoom-caption="Sơ đồ ${escapeAttr(d.number)} — ${escapeAttr(d.title)}"
                />
                <div class="k-diagram-body">
                  <div class="flex-between">
                    <span class="badge badge-cyan mono">Sơ đồ ${escapeText(d.number)} · 1600×900</span>
                    <span class="text-xs text-muted mono">${escapeText(d.id)}</span>
                  </div>
                  <h3 class="card-title" style="font-size:14.5px; line-height:1.35;">${escapeText(d.title)}</h3>
                  <p class="k-diagram-desc">${escapeText(d.description)}</p>
                  <div class="flex-between" style="padding-top:6px; border-top:1px solid var(--border-subtle);">
                    <button
                      type="button"
                      class="btn btn-sm btn-primary"
                      data-zoom-btn="${escapeAttr(d.url)}"
                      data-zoom-caption="Sơ đồ ${escapeAttr(d.number)} — ${escapeAttr(d.title)}"
                    >
                      Phóng to Lightbox
                    </button>
                    <button
                      type="button"
                      class="btn btn-sm btn-ghost"
                      data-open-doc="${escapeAttr(d.docPath)}"
                    >
                      Mở tài liệu gốc →
                    </button>
                  </div>
                </div>
              </article>
            `
            )
            .join('')}
        </div>
      </div>
    `;

    panelDiagrams.querySelector('#k-diag-readme-btn')?.addEventListener('click', () => {
      switchTab('library');
      loadDocument('05_Chien_Luoc_va_So_Do_ICT/diagrams/README.md');
    });

    panelDiagrams.querySelector('#k-diagram-grid')?.addEventListener('click', (e) => {
      const zoomImg = e.target.closest('img[data-zoom-src]');
      if (zoomImg) {
        ctx.openLightbox(zoomImg.dataset.zoomSrc, zoomImg.dataset.zoomCaption);
        return;
      }
      const zoomBtn = e.target.closest('[data-zoom-btn]');
      if (zoomBtn) {
        ctx.openLightbox(zoomBtn.dataset.zoomBtn, zoomBtn.dataset.zoomCaption);
        return;
      }
      const openDocBtn = e.target.closest('[data-open-doc]');
      if (openDocBtn) {
        switchTab('library');
        loadDocument(openDocBtn.dataset.openDoc);
      }
    });
  }

  // -----------------------------------------------------------------------
  // Render Sub-Tab 3: 4-Week Study Tracker, 100-Trade Counter & 21 Drive Links
  // -----------------------------------------------------------------------
  function renderTracker() {
    if (!state.catalog) return;

    const checklist = state.progress.checklist || [];
    const driveWatched = state.progress.driveWatched || {};
    const btCount = Number(state.progress.backtestCount || 0);
    const btPct = Math.min(100, Math.round((btCount / MAX_BACKTEST_TARGET) * 100));

    const totalMilestones = checklist.length;
    const doneMilestones = checklist.filter((item) => item.done).length;
    const milestonePct = totalMilestones ? Math.round((doneMilestones / totalMilestones) * 100) : 0;

    const driveVideos = state.catalog.driveVideos || [];
    const watchedDriveCount = driveVideos.filter((v) => Boolean(driveWatched[v.id])).length;
    const drivePct = driveVideos.length ? Math.round((watchedDriveCount / driveVideos.length) * 100) : 0;

    const weekStats = [1, 2, 3, 4].map((w) => {
      const items = checklist.filter((c) => Number(c.week) === w);
      const done = items.filter((c) => c.done).length;
      return { week: w, total: items.length, done };
    });

    const filteredMilestones =
      state.activeWeekFilter === 'all'
        ? checklist
        : checklist.filter((c) => Number(c.week) === Number(state.activeWeekFilter));

    const driveById = new Map(driveVideos.map((v) => [v.id, v]));

    panelTracker.innerHTML = `
      <div class="stack-lg">
        <!-- Top Row: Backtest 100 Counter & Study Summary -->
        <div class="grid-2">
          <div class="card panel-accent-violet">
            <div class="card-header">
              <h2 class="card-title">Bộ Đếm Backtest 100 Lệnh (Tuần 3 Nghiệm Thu)</h2>
              <span class="badge badge-violet mono">${btCount} / ${MAX_BACKTEST_TARGET} lệnh (${btPct}%)</span>
            </div>
            <div class="card-body stack-md">
              <div class="flex-between">
                <div>
                  <div class="k-counter-big text-cyan" id="k-bt-display">${btCount} <span class="text-muted" style="font-size:16px;">/ 100</span></div>
                  <div class="text-xs text-secondary" style="margin-top:4px;">
                    Mục tiêu Tuần 3: Hoàn thành tối thiểu 100 lệnh Bar Replay cho 1 mô hình chủ lực (Net R &gt; 0, Tuân thủ ≥ 90%).
                  </div>
                </div>
                <div class="flex-center">
                  <button type="button" class="btn btn-sm btn-secondary" data-bt-delta="-1">-1</button>
                  <button type="button" class="btn btn-sm btn-primary" data-bt-delta="1">+1</button>
                  <button type="button" class="btn btn-sm btn-success" data-bt-delta="5">+5</button>
                  <button type="button" class="btn btn-sm btn-ghost text-rose" id="k-bt-reset">Reset</button>
                </div>
              </div>

              <div class="progress-bar" aria-label="Tiến độ 100 lệnh backtest">
                <div class="progress-fill ${btCount >= 100 ? 'emerald' : ''}" style="width:${btPct}%;"></div>
              </div>

              <div class="k-sync-grid">
                <div class="k-sync-tile">
                  <div class="text-xs text-muted">Nhật Ký Cá Nhân (Lệnh của tôi)</div>
                  <div class="fw-700 mono" style="margin-top:3px;" id="k-sync-mine">
                    ${state.journalSummary.mineCount} lệnh (${state.journalSummary.mineWinRate.toFixed(1)}% WR · ${state.journalSummary.mineNetR >= 0 ? '+' : ''}${state.journalSummary.mineNetR.toFixed(2)}R)
                  </div>
                </div>
                <div class="k-sync-tile">
                  <div class="text-xs text-muted">Mentor Backtest Baseline</div>
                  <div class="fw-700 mono text-emerald" style="margin-top:3px;" id="k-sync-mentor">
                    ${state.journalSummary.mentorCount} lệnh (${state.journalSummary.mentorWinRate.toFixed(1)}% WR · +$${Number(state.journalSummary.mentorNetPnl).toLocaleString('en-US')})
                  </div>
                </div>
              </div>
            </div>
            <div class="card-footer">
              <button type="button" class="btn btn-sm btn-secondary" id="k-sync-from-journal">
                Đồng bộ từ Nhật Ký Cá Nhân (${state.journalSummary.mineCount})
              </button>
              <button type="button" class="btn btn-sm btn-ghost" id="k-open-journal-btn">
                Mở Nhật Ký Lệnh →
              </button>
            </div>
          </div>

          <div class="card panel-accent-cyan">
            <div class="card-header">
              <h2 class="card-title">Tổng Tiến Độ Khóa Học &amp; Ghi Chú Cá Nhân</h2>
              <span class="badge badge-emerald mono">${doneMilestones}/${totalMilestones} mốc · ${watchedDriveCount}/21 Drive</span>
            </div>
            <div class="card-body stack-md">
              <div class="stack-sm">
                <div class="flex-between text-sm">
                  <span class="fw-600">Hoàn thành Lộ trình 4 Tuần</span>
                  <span class="mono text-emerald fw-700">${doneMilestones}/${totalMilestones} (${milestonePct}%)</span>
                </div>
                <div class="progress-bar">
                  <div class="progress-fill emerald" style="width:${milestonePct}%;"></div>
                </div>
              </div>

              <div class="stack-sm">
                <div class="flex-between text-sm">
                  <span class="fw-600">Video Google Drive đã tự mở xem</span>
                  <span class="mono text-amber fw-700">${watchedDriveCount}/${driveVideos.length} (${drivePct}%)</span>
                </div>
                <div class="progress-bar">
                  <div class="progress-fill amber" style="width:${drivePct}%;"></div>
                </div>
              </div>

              <div class="form-group">
                <div class="flex-between">
                  <label class="form-label" for="k-daily-notes">Ghi chú học tập &amp; tự chấm kỷ luật hàng ngày</label>
                  <span class="text-xs text-muted" id="k-notes-status">${lastNotesSavedAt ? `Đã lưu lúc ${lastNotesSavedAt}` : 'Tự động lưu'}</span>
                </div>
                <textarea
                  id="k-daily-notes"
                  class="textarea"
                  rows="4"
                  placeholder="Ghi lại bài học rút ra, điều kiện FVG/CSD, lỗi hay mắc hôm nay (Bài 8 — Mentor dặn ghi chép tay rõ từng điều kiện)..."
                >${escapeText(state.progress.dailyNotes || '')}</textarea>
              </div>
            </div>
          </div>
        </div>

        <!-- Section 2: 4-Week Study Milestones -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Lộ Trình Học &amp; Thực Hành 4 Tuần (${doneMilestones}/${totalMilestones})</h2>
              <div class="text-xs text-secondary" style="margin-top:3px;">
                Học tuần tự từ Bài 00–08 trước khi sang CR Model &amp; Mẫu hình khác.
              </div>
            </div>
            <div class="k-week-tabs">
              <button type="button" class="btn btn-sm ${state.activeWeekFilter === 'all' ? 'btn-primary' : 'btn-secondary'}" data-week-filter="all">
                Tất cả (${doneMilestones}/${totalMilestones})
              </button>
              ${weekStats
                .map(
                  (ws) => `
                  <button type="button" class="btn btn-sm ${Number(state.activeWeekFilter) === ws.week ? 'btn-primary' : 'btn-secondary'}" data-week-filter="${ws.week}">
                    Tuần ${ws.week} (${ws.done}/${ws.total})
                  </button>
                `
                )
                .join('')}
            </div>
          </div>
          <div class="card-body stack-sm" id="k-milestones-list">
            ${filteredMilestones
              .map((item) => {
                const linkedDrivePills = (item.driveIds || [])
                  .map((drvId) => {
                    const dv = driveById.get(drvId);
                    if (!dv) return '';
                    const isWatched = Boolean(driveWatched[dv.id]);
                    return `
                      <a
                        href="${escapeAttr(dv.url)}"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="badge ${isWatched ? 'badge-emerald' : 'badge-amber'}"
                        title="Mở video Drive view-only: ${escapeAttr(dv.title)}"
                      >
                        🔒 ${escapeText(dv.fileName)} ${isWatched ? '✓' : '↗'}
                      </a>
                    `;
                  })
                  .join('');

                return `
                  <div class="k-milestone-row ${item.done ? 'done' : ''}">
                    <input
                      type="checkbox"
                      class="k-milestone-check"
                      id="ms-${escapeAttr(item.id)}"
                      data-milestone-id="${escapeAttr(item.id)}"
                      ${item.done ? 'checked' : ''}
                      aria-label="Đánh dấu hoàn thành ${escapeAttr(item.title)}"
                    />
                    <div style="flex:1; min-width:0;">
                      <div class="flex-between">
                        <label for="ms-${escapeAttr(item.id)}" class="fw-600" style="cursor:pointer;">
                          <span class="badge badge-neutral" style="margin-right:6px;">${escapeText(item.dayLabel)}</span>
                          ${escapeText(item.title)}
                        </label>
                        ${
                          item.docPath
                            ? `<button type="button" class="btn btn-sm btn-ghost" data-open-doc="${escapeAttr(item.docPath)}">Đọc tài liệu →</button>`
                            : ''
                        }
                      </div>
                      <div class="text-sm text-secondary" style="margin-top:4px;">${escapeText(item.description)}</div>
                      ${linkedDrivePills ? `<div class="flex-center" style="margin-top:7px;">${linkedDrivePills}</div>` : ''}
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <!-- Section 3: Transparent 21 Blocked Google Drive Videos Checklist -->
        <div class="card panel-accent-amber">
          <div class="card-header">
            <div>
              <h2 class="card-title">Danh Sách 21 Video Google Drive (Trạng thái: [Bị chặn - Drive view-only])</h2>
              <div class="text-xs text-secondary" style="margin-top:3px;">
                Chủ sở hữu tắt tải xuống &amp; phụ đề (view-only). Ứng dụng giữ nguyên 21 link gốc minh bạch để bạn chủ động mở xem trực tiếp trên trình duyệt và tự tick theo dõi tiến độ.
              </div>
            </div>
            <span class="badge badge-amber mono">Đã xem: ${watchedDriveCount} / ${driveVideos.length}</span>
          </div>
          <div class="card-body stack-lg" id="k-drive-groups">
            ${DRIVE_CHANNEL_ORDER.map((ch) => {
              const items = driveVideos.filter((v) => v.channel === ch.id);
              const chWatched = items.filter((v) => Boolean(driveWatched[v.id])).length;
              return `
                <div class="stack-sm">
                  <div class="flex-between">
                    <div>
                      <span class="fw-700 text-cyan mono">${escapeText(ch.title)}</span>
                      <span class="text-xs text-secondary" style="margin-left:8px;">${escapeText(ch.subtitle)}</span>
                    </div>
                    <span class="badge ${chWatched === items.length ? 'badge-emerald' : 'badge-neutral'} mono">${chWatched}/${items.length}</span>
                  </div>
                  ${items
                    .map((v) => {
                      const watched = Boolean(driveWatched[v.id]);
                      return `
                        <div class="k-drive-row ${watched ? 'watched' : ''}">
                          <div class="k-drive-info">
                            <div class="flex-center">
                              <span class="badge badge-neutral mono">#${String(v.index).padStart(2, '0')} · T${v.week}</span>
                              <span class="fw-600">${escapeText(v.title)}</span>
                            </div>
                            <div class="text-xs text-muted" style="margin-top:3px;">
                              File: <span class="mono">${escapeText(v.fileName)}</span> ·
                              <span class="text-amber">[Bị chặn - Drive view-only]</span>
                            </div>
                          </div>
                          <div class="flex-center">
                            <a
                              href="${escapeAttr(v.url)}"
                              target="_blank"
                              rel="noopener noreferrer"
                              class="btn btn-sm btn-secondary"
                            >
                              Mở link Drive ↗
                            </a>
                            <label class="chip k-drive-check-chip ${watched ? 'active' : ''}" style="cursor:pointer;">
                              <input
                                type="checkbox"
                                data-drive-id="${escapeAttr(v.id)}"
                                ${watched ? 'checked' : ''}
                                style="accent-color:var(--accent-emerald);"
                              />
                              <span>Đã tự xem trên Drive</span>
                            </label>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    // Wire Tracker Interactions
    panelTracker.querySelectorAll('[data-bt-delta]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const delta = Number(btn.dataset.btDelta || 0);
        const nextVal = Math.max(0, Number(state.progress.backtestCount || 0) + delta);
        await saveBacktestCount(nextVal);
      });
    });

    panelTracker.querySelector('#k-bt-reset')?.addEventListener('click', async () => {
      await saveBacktestCount(0);
      ctx.toast('Đã đặt lại bộ đếm Backtest về 0/100', 'info');
    });

    panelTracker.querySelector('#k-sync-from-journal')?.addEventListener('click', async () => {
      await refreshJournalSummary();
      const target = Math.max(0, state.journalSummary.mineCount);
      await saveBacktestCount(target);
      ctx.toast(`Đã đồng bộ bộ đếm theo ${target} lệnh trong Nhật Ký Cá Nhân`, 'success');
    });

    panelTracker.querySelector('#k-open-journal-btn')?.addEventListener('click', () => {
      ctx.navigateTo('journal');
    });

    panelTracker.querySelectorAll('[data-week-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.weekFilter;
        state.activeWeekFilter = val === 'all' ? 'all' : Number(val);
        renderTracker();
      });
    });

    panelTracker.querySelector('#k-milestones-list')?.addEventListener('change', async (e) => {
      const cb = e.target.closest('input[data-milestone-id]');
      if (!cb) return;
      const id = cb.dataset.milestoneId;
      const checked = Boolean(cb.checked);
      try {
        const updated = await ctx.saveProgress({ checklist: { [id]: checked } });
        state.progress = updated;
        updateHeaderBadges();
        renderTracker();
      } catch {
        cb.checked = !checked;
      }
    });

    panelTracker.querySelector('#k-milestones-list')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-open-doc]');
      if (btn) {
        switchTab('library');
        loadDocument(btn.dataset.openDoc);
      }
    });

    panelTracker.querySelector('#k-drive-groups')?.addEventListener('change', async (e) => {
      const cb = e.target.closest('input[data-drive-id]');
      if (!cb) return;
      const drvId = cb.dataset.driveId;
      const checked = Boolean(cb.checked);
      try {
        const updated = await ctx.saveProgress({ driveWatched: { [drvId]: checked } });
        state.progress = updated;
        updateHeaderBadges();
        renderTracker();
      } catch {
        cb.checked = !checked;
      }
    });

    const notesEl = panelTracker.querySelector('#k-daily-notes');
    const notesStatusEl = panelTracker.querySelector('#k-notes-status');
    const persistNotes = async () => {
      if (!notesEl) return;
      const val = notesEl.value;
      if (val === (state.progress.dailyNotes || '')) return;
      if (notesStatusEl) notesStatusEl.textContent = 'Đang lưu...';
      try {
        const updated = await ctx.saveProgress({ dailyNotes: val });
        state.progress = updated;
        lastNotesSavedAt = new Date().toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        if (notesStatusEl) notesStatusEl.textContent = `Đã lưu lúc ${lastNotesSavedAt}`;
      } catch {
        if (notesStatusEl) notesStatusEl.textContent = 'Lỗi lưu ghi chú';
      }
    };

    notesEl?.addEventListener('input', () => {
      if (notesStatusEl) notesStatusEl.textContent = 'Chưa lưu...';
      if (notesSaveTimer) clearTimeout(notesSaveTimer);
      notesSaveTimer = setTimeout(persistNotes, 650);
    });

    notesEl?.addEventListener('blur', () => {
      if (notesSaveTimer) {
        clearTimeout(notesSaveTimer);
        notesSaveTimer = null;
      }
      persistNotes();
    });
  }

  async function saveBacktestCount(nextVal) {
    try {
      const updated = await ctx.saveProgress({ backtestCount: nextVal });
      state.progress = updated;
      updateHeaderBadges();
      renderTracker();
    } catch {
      // ctx.saveProgress already emits error toast
    }
  }

  // -----------------------------------------------------------------------
  // Sub-Tab Switching & External Navigation Hooks
  // -----------------------------------------------------------------------
  function switchTab(tabName) {
    const valid = tabName === 'diagrams' || tabName === 'tracker' ? tabName : 'library';
    state.activeTab = valid;

    container.querySelectorAll('#k-subtabs .tab-btn').forEach((btn) => {
      const active = btn.dataset.ktab === valid;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    panelLibrary.hidden = valid !== 'library';
    panelDiagrams.hidden = valid !== 'diagrams';
    panelTracker.hidden = valid !== 'tracker';
  }

  async function applySubOpts(subOpts = {}) {
    if (!subOpts || typeof subOpts !== 'object') return;
    if (subOpts.tab) {
      switchTab(subOpts.tab);
    }
    if (subOpts.docPath) {
      switchTab('library');
      if (state.catalog) {
        await loadDocument(subOpts.docPath);
      } else {
        state.activeDocPath = subOpts.docPath;
      }
    }
  }

  container.querySelector('#k-subtabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ktab]');
    if (btn) switchTab(btn.dataset.ktab);
  });

  ctx.onNavigate('knowledge', (subOpts) => {
    applySubOpts(subOpts);
  });

  container.addEventListener('view:activate', (e) => {
    if (e.detail && Object.keys(e.detail).length > 0) {
      applySubOpts(e.detail);
    }
  });

  ctx.onDataChanged(async (detail) => {
    if (detail?.type === 'progress' && detail.progress) {
      state.progress = detail.progress;
      updateHeaderBadges();
      return;
    }
    if (detail?.type !== 'settings') {
      await refreshJournalSummary();
      if (state.catalog && state.activeTab === 'tracker') {
        const mineEl = panelTracker.querySelector('#k-sync-mine');
        const mentorEl = panelTracker.querySelector('#k-sync-mentor');
        const syncBtn = panelTracker.querySelector('#k-sync-from-journal');
        if (mineEl) {
          mineEl.textContent = `${state.journalSummary.mineCount} lệnh (${state.journalSummary.mineWinRate.toFixed(1)}% WR · ${state.journalSummary.mineNetR >= 0 ? '+' : ''}${state.journalSummary.mineNetR.toFixed(2)}R)`;
        }
        if (mentorEl) {
          mentorEl.textContent = `${state.journalSummary.mentorCount} lệnh (${state.journalSummary.mentorWinRate.toFixed(1)}% WR · +$${Number(state.journalSummary.mentorNetPnl).toLocaleString('en-US')})`;
        }
        if (syncBtn) {
          syncBtn.textContent = `Đồng bộ từ Nhật Ký Cá Nhân (${state.journalSummary.mineCount})`;
        }
      }
    }
  });

  // -----------------------------------------------------------------------
  // Initial Bootstrap Load
  // -----------------------------------------------------------------------
  const pendingOpts = ctx.consumePendingSubOpts('knowledge');
  if (pendingOpts) {
    if (pendingOpts.tab) state.activeTab = pendingOpts.tab;
    if (pendingOpts.docPath) state.activeDocPath = pendingOpts.docPath;
  }

  async function bootstrapKnowledge() {
    state.loadingCatalog = true;
    state.errorMsg = '';
    if (statsBadgesEl) {
      statsBadgesEl.innerHTML = '<span class="badge badge-cyan">Đang tải thư viện...</span>';
    }
    renderCatalogSkeleton();
    switchTab(state.activeTab);

    try {
      const [catalog, progress] = await Promise.all([
        ctx.api.getAcademyCatalog(),
        ctx.api.getProgress().catch(() => ctx.getProgress()),
        refreshJournalSummary(),
      ]);

      state.catalog = catalog;
      if (progress) state.progress = progress;
      state.loadingCatalog = false;

      updateHeaderBadges();
      renderLibraryShell();
      renderDiagramsGallery();
      renderTracker();
      switchTab(state.activeTab);

      await loadDocument(state.activeDocPath, '', { scroll: false });
    } catch (err) {
      state.loadingCatalog = false;
      state.errorMsg = err.message;
      if (statsBadgesEl) {
        statsBadgesEl.innerHTML = '<span class="badge badge-danger">Lỗi tải thư viện</span>';
      }
      const errHtml = `
        <div class="card">
          <div class="card-body">
            <div class="error-state" role="alert">
              <div class="error-state-body">
                <span class="error-state-icon" aria-hidden="true">⚠</span>
                <div>
                  <div class="error-state-title">Không tải được Kho Kiến Thức ICT</div>
                  <div class="error-state-desc">${escapeText(err.message)}</div>
                </div>
              </div>
              <div class="error-state-actions">
                <button type="button" class="btn btn-primary btn-sm" data-k-retry-catalog>Thử lại</button>
              </div>
            </div>
          </div>
        </div>
      `;
      panelLibrary.innerHTML = errHtml;
      panelDiagrams.innerHTML = errHtml;
      panelTracker.innerHTML = errHtml;
      container.querySelectorAll('[data-k-retry-catalog]').forEach((btn) => {
        btn.addEventListener('click', bootstrapKnowledge);
      });
    }
  }

  await bootstrapKnowledge();
}

export default initKnowledge;
