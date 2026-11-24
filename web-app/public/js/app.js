/**
 * SPA Router, Theme/DST Persistence, Lightbox, Toast & Shared `ctx` Bus
 * Bootstraps all 6 modules cleanly with defensive module initialization.
 */

import { api } from './api.js';
import { initClock } from './clock.js';

const DEFAULT_SETTINGS = {
  accountBalance: 100000,
  riskPerTradeUsd: 500,
  riskPct: 0.5,
  maxTradesPerDay: 2,
  dstMode: 'summer',
  theme: 'light',
};

const VALID_VIEWS = new Set([
  'dashboard',
  'signals',
  'checklist',
  'calculator',
  'journal',
  'analytics',
  'knowledge',
]);

let progressState = {
  settings: { ...DEFAULT_SETTINGS },
  checklist: [],
  driveWatched: {},
  backtestCount: 0,
  dailyNotes: '',
};

let activeView = 'dashboard';
const dataListeners = new Set();
const navHandlers = new Map();
const pendingViewSubOpts = new Map();
let pendingJournalPrefill = null;

// =========================================================================
// Toast Notifications
// =========================================================================
export function toast(message, type = 'info', durationMs = 3800) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const el = document.createElement('div');
  el.className = `toast toast-${type}`;

  const textSpan = document.createElement('span');
  textSpan.textContent = message;

  const closeBtn = document.createElement('button');
  closeBtn.className = 'toast-close';
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Đóng thông báo');
  closeBtn.textContent = '×';

  el.appendChild(textSpan);
  el.appendChild(closeBtn);
  container.appendChild(el);

  const remove = () => {
    if (el.parentNode) el.parentNode.removeChild(el);
  };

  closeBtn.addEventListener('click', remove);
  if (durationMs > 0) {
    setTimeout(remove, durationMs);
  }
}

// =========================================================================
// Global Image Lightbox Modal (Interactive Zoom + Hold-Mouse Drag-to-Pan)
// =========================================================================
function setupLightbox() {
  const modal = document.getElementById('lightbox-modal');
  const img = document.getElementById('lightbox-img');
  const captionEl = document.getElementById('lightbox-caption');
  const closeBtn = document.getElementById('lightbox-close');
  const zoomBtn = document.getElementById('lightbox-zoom-btn');
  const zoomOutBtn = document.getElementById('lightbox-zoom-out');
  const zoomInBtn = document.getElementById('lightbox-zoom-in');
  const zoomLevelBtn = document.getElementById('lightbox-zoom-level');
  const resetBtn = document.getElementById('lightbox-reset-btn');
  const bodyEl = document.getElementById('lightbox-body');
  const rawLink = document.getElementById('lightbox-open-raw');

  const MIN_SCALE = 0.5;
  const MAX_SCALE = 5;
  let scale = 1;
  let tx = 0;
  let ty = 0;
  let lastFocusedElement = null;
  let backdropPointerDown = false;
  let hasUserTransformed = false;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let originTx = 0;
  let originTy = 0;
  let pinchStartDist = 0;
  let pinchStartScale = 1;
  const activePointers = new Map();

  function clampScale(next) {
    return Math.min(MAX_SCALE, Math.max(MIN_SCALE, next));
  }

  function computeNativeScale() {
    if (!img || !img.naturalWidth || !img.offsetWidth) return 2;
    const ratio = img.naturalWidth / Math.max(1, img.offsetWidth);
    return clampScale(Math.max(1.6, Math.min(3.5, ratio)));
  }

  function clampTranslation(nextTx, nextTy, targetScale = scale) {
    if (!bodyEl || !img) return { x: nextTx, y: nextTy };
    const stageW = bodyEl.clientWidth || 800;
    const stageH = bodyEl.clientHeight || 600;
    const baseW = img.offsetWidth || stageW * 0.8;
    const baseH = img.offsetHeight || stageH * 0.8;
    const maxX = Math.max(stageW * 0.45, (baseW * targetScale) * 0.5 + stageW * 0.25);
    const maxY = Math.max(stageH * 0.45, (baseH * targetScale) * 0.5 + stageH * 0.25);
    return {
      x: Math.max(-maxX, Math.min(maxX, nextTx)),
      y: Math.max(-maxY, Math.min(maxY, nextTy)),
    };
  }

  function applyTransform({ animate = false } = {}) {
    if (!img) return;
    if (!animate) {
      img.style.transition = 'none';
    } else {
      img.style.transition = '';
    }
    img.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    if (zoomLevelBtn) {
      zoomLevelBtn.textContent = `${Math.round(scale * 100)}%`;
    }
    if (zoomBtn) {
      zoomBtn.textContent = scale > 1.05 ? 'Vừa khung' : 'Phóng to 1:1';
    }
    if (zoomOutBtn) {
      zoomOutBtn.disabled = scale <= MIN_SCALE + 0.01;
    }
    if (zoomInBtn) {
      zoomInBtn.disabled = scale >= MAX_SCALE - 0.01;
    }
    bodyEl?.classList.toggle('is-zoomed', scale > 1.02);
  }

  function resetView({ animate = true } = {}) {
    scale = 1;
    tx = 0;
    ty = 0;
    applyTransform({ animate });
  }

  function zoomAt(nextScale, clientX, clientY, { animate = true } = {}) {
    if (!bodyEl) return;
    const clamped = clampScale(nextScale);
    if (Math.abs(clamped - scale) < 0.001) return;

    hasUserTransformed = true;
    const rect = bodyEl.getBoundingClientRect();
    const cx = clientX ?? (rect.left + rect.width / 2);
    const cy = clientY ?? (rect.top + rect.height / 2);
    const dx = cx - (rect.left + rect.width / 2);
    const dy = cy - (rect.top + rect.height / 2);
    const factor = clamped / scale;

    const rawTx = dx - factor * (dx - tx);
    const rawTy = dy - factor * (dy - ty);
    scale = clamped;
    const bounded = clampTranslation(rawTx, rawTy, scale);
    tx = bounded.x;
    ty = bounded.y;
    applyTransform({ animate });
  }

  function panBy(deltaX, deltaY) {
    const bounded = clampTranslation(tx + deltaX, ty + deltaY, scale);
    tx = bounded.x;
    ty = bounded.y;
    applyTransform({ animate: true });
  }

  function clearInteractionState() {
    activePointers.clear();
    isDragging = false;
    bodyEl?.classList.remove('is-dragging');
  }

  function closeLightbox() {
    if (!modal || modal.hidden) return;
    clearInteractionState();
    modal.hidden = true;
    resetView({ animate: false });
    if (img) img.src = '';
    if (lastFocusedElement && lastFocusedElement.isConnected) {
      lastFocusedElement.focus({ preventScroll: true });
    }
    lastFocusedElement = null;
  }

  function openLightbox(src, caption = '') {
    if (!modal || !img || !src) return;
    lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    clearInteractionState();
    hasUserTransformed = false;
    img.alt = caption || 'Ảnh kỹ thuật Magic Trader Academy';
    if (captionEl) captionEl.textContent = caption || 'Xem ảnh chi tiết';
    if (rawLink) rawLink.href = src;
    modal.hidden = false;
    resetView({ animate: false });
    img.src = src;
    closeBtn?.focus({ preventScroll: true });
  }

  img?.addEventListener('load', () => {
    if (!hasUserTransformed && modal && !modal.hidden) {
      resetView({ animate: false });
    }
  });

  closeBtn?.addEventListener('click', closeLightbox);

  modal?.addEventListener('pointerdown', (e) => {
    backdropPointerDown = e.target === modal;
  });

  modal?.addEventListener('click', (e) => {
    if (e.target === modal && backdropPointerDown) {
      closeLightbox();
    }
    backdropPointerDown = false;
  });

  zoomInBtn?.addEventListener('click', () => zoomAt(scale * 1.25));
  zoomOutBtn?.addEventListener('click', () => zoomAt(scale / 1.25));
  zoomLevelBtn?.addEventListener('click', () => resetView({ animate: true }));
  resetBtn?.addEventListener('click', () => resetView({ animate: true }));

  zoomBtn?.addEventListener('click', () => {
    if (scale > 1.05) {
      resetView({ animate: true });
    } else {
      zoomAt(computeNativeScale());
    }
  });

  bodyEl?.addEventListener(
    'wheel',
    (e) => {
      if (!modal || modal.hidden) return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
      zoomAt(scale * factor, e.clientX, e.clientY, { animate: false });
    },
    { passive: false }
  );

  bodyEl?.addEventListener('dblclick', (e) => {
    if (!modal || modal.hidden) return;
    if (scale <= 1.05) {
      zoomAt(Math.max(1.85, computeNativeScale()), e.clientX, e.clientY, { animate: true });
    } else {
      resetView({ animate: true });
    }
  });

  bodyEl?.addEventListener('pointerdown', (e) => {
    if (!modal || modal.hidden) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();

    try {
      bodyEl.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic event environments that reject setPointerCapture
    }

    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1) {
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      originTx = tx;
      originTy = ty;
      bodyEl.classList.add('is-dragging');
    } else if (activePointers.size === 2) {
      isDragging = false;
      const pts = Array.from(activePointers.values());
      pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      pinchStartScale = scale;
      bodyEl.classList.add('is-dragging');
    }
  });

  function handlePointerMove(e) {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1 && isDragging) {
      hasUserTransformed = true;
      const bounded = clampTranslation(
        originTx + (e.clientX - dragStartX),
        originTy + (e.clientY - dragStartY),
        scale
      );
      tx = bounded.x;
      ty = bounded.y;
      applyTransform({ animate: false });
    } else if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      zoomAt(pinchStartScale * (dist / pinchStartDist), midX, midY, { animate: false });
    }
  }

  function handlePointerEnd(e) {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.delete(e.pointerId);

    if (activePointers.size === 1) {
      const remaining = Array.from(activePointers.values())[0];
      isDragging = true;
      dragStartX = remaining.x;
      dragStartY = remaining.y;
      originTx = tx;
      originTy = ty;
      bodyEl?.classList.add('is-dragging');
    } else if (activePointers.size === 0) {
      isDragging = false;
      bodyEl?.classList.remove('is-dragging');
    }
  }

  document.addEventListener('pointermove', handlePointerMove);
  document.addEventListener('pointerup', handlePointerEnd);
  document.addEventListener('pointercancel', handlePointerEnd);
  bodyEl?.addEventListener('lostpointercapture', handlePointerEnd);

  document.addEventListener('keydown', (e) => {
    if (!modal || modal.hidden) return;
    if (e.key === 'Escape') {
      closeLightbox();
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      zoomAt(scale * 1.25);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      zoomAt(scale / 1.25);
    } else if (e.key === '0') {
      e.preventDefault();
      resetView({ animate: true });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      panBy(64, 0);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      panBy(-64, 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      panBy(0, 64);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      panBy(0, -64);
    }
  });

  return { openLightbox, closeLightbox };
}

// =========================================================================
// Theme & DST UI Sync
// =========================================================================
function applySettingsToDom(settings) {
  const theme = settings.theme === 'dark' ? 'dark' : 'light';
  const dstMode = settings.dstMode === 'winter' ? 'winter' : 'summer';

  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.dst = dstMode;

  const sunIcon = document.getElementById('theme-icon-sun');
  const moonIcon = document.getElementById('theme-icon-moon');
  const themeLabel = document.getElementById('theme-toggle-label');
  const themeBtn = document.getElementById('theme-toggle-btn');
  if (sunIcon && moonIcon && themeLabel) {
    sunIcon.hidden = theme === 'dark';
    moonIcon.hidden = theme === 'light';
    themeLabel.textContent = theme === 'light' ? 'Sáng' : 'Tối';
  }
  if (themeBtn) {
    themeBtn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
  }

  const dstBtn = document.getElementById('dst-toggle-btn');
  const dstLabel = document.getElementById('dst-toggle-label');
  if (dstBtn) {
    dstBtn.dataset.dst = dstMode;
    dstBtn.setAttribute('aria-pressed', dstMode === 'winter' ? 'true' : 'false');
  }
  if (dstLabel) {
    dstLabel.textContent = dstMode === 'winter' ? 'Mùa Đông (+1h)' : 'Mùa Hè (DST)';
  }

  const sidebarBal = document.getElementById('sidebar-balance');
  const sidebarRisk = document.getElementById('sidebar-risk');
  if (sidebarBal) {
    sidebarBal.textContent = `$${Number(settings.accountBalance || 100000).toLocaleString('en-US')}`;
  }
  if (sidebarRisk) {
    sidebarRisk.textContent = `$${Number(settings.riskPerTradeUsd || 500).toLocaleString('en-US')} (${Number(settings.riskPct ?? 0.5)}%)`;
  }
}

// =========================================================================
// Sidebar Mobile Drawer & View Navigation
// =========================================================================
function setSidebarExpanded(expanded) {
  const toggleBtn = document.getElementById('sidebar-toggle');
  if (toggleBtn) {
    toggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  }
}

function closeMobileSidebar({ restoreFocus = false } = {}) {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const wasOpen = Boolean(sidebar?.classList.contains('open'));
  sidebar?.classList.remove('open');
  if (backdrop) backdrop.hidden = true;
  setSidebarExpanded(false);
  if (restoreFocus && wasOpen) {
    document.getElementById('sidebar-toggle')?.focus({ preventScroll: true });
  }
}

function openMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  sidebar?.classList.add('open');
  if (backdrop) backdrop.hidden = false;
  setSidebarExpanded(true);
  document.getElementById('sidebar-close-btn')?.focus({ preventScroll: true });
}

// =========================================================================
// Main Bootstrap
// =========================================================================
async function bootstrap() {
  const { openLightbox } = setupLightbox();

  function navigateTo(view, subOpts = {}) {
    const target = VALID_VIEWS.has(view) ? view : 'dashboard';
    activeView = target;

    document.querySelectorAll('#main-nav .nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === target);
    });

    document.querySelectorAll('.view-section').forEach((sec) => {
      const isMatch = sec.dataset.view === target;
      sec.hidden = !isMatch;
      sec.classList.toggle('active', isMatch);
    });

    closeMobileSidebar();

    if (subOpts && Object.keys(subOpts).length > 0) {
      pendingViewSubOpts.set(target, subOpts);
    }

    const handler = navHandlers.get(target);
    if (typeof handler === 'function') {
      try {
        handler(subOpts || {});
      } catch (err) {
        console.error(`[nav handler ${target}]`, err);
      }
    }

    const section = document.getElementById(`view-${target}`);
    section?.dispatchEvent(new CustomEvent('view:activate', { detail: subOpts || {} }));

    if (window.location.hash !== `#${target}`) {
      history.replaceState(null, '', `#${target}`);
    }
  }

  function openJournalWithPrefill(prefillObj = {}) {
    pendingJournalPrefill = { ...prefillObj };
    navigateTo('journal', { prefill: pendingJournalPrefill });
    const journalSection = document.getElementById('view-journal');
    journalSection?.dispatchEvent(
      new CustomEvent('journal:prefill', { detail: pendingJournalPrefill })
    );
  }

  const ctx = {
    api,
    toast,
    openLightbox,
    navigateTo,
    openJournalWithPrefill,

    onDataChanged(fn) {
      if (typeof fn === 'function') dataListeners.add(fn);
      return () => dataListeners.delete(fn);
    },

    emitDataChanged(detail = {}) {
      for (const fn of dataListeners) {
        try {
          fn(detail);
        } catch (err) {
          console.error('[data listener error]', err);
        }
      }
    },

    onNavigate(viewName, fn) {
      if (typeof fn === 'function') navHandlers.set(viewName, fn);
    },

    consumePendingSubOpts(viewName) {
      const val = pendingViewSubOpts.get(viewName) || null;
      pendingViewSubOpts.delete(viewName);
      return val;
    },

    consumePendingPrefill() {
      const val = pendingJournalPrefill;
      pendingJournalPrefill = null;
      return val;
    },

    getSettings() {
      return { ...DEFAULT_SETTINGS, ...(progressState.settings || {}) };
    },

    async saveSettings(partial = {}) {
      const mergedSettings = {
        ...this.getSettings(),
        ...partial,
      };
      progressState = {
        ...progressState,
        settings: mergedSettings,
      };
      applySettingsToDom(mergedSettings);
      ctx.emitDataChanged({ type: 'settings', settings: mergedSettings });

      try {
        const saved = await api.saveProgress({ settings: mergedSettings });
        if (saved && saved.settings) {
          progressState = saved;
          applySettingsToDom(saved.settings);
        }
      } catch (err) {
        toast(`Không lưu được cài đặt: ${err.message}`, 'warning');
      }
      return this.getSettings();
    },

    getProgress() {
      return structuredClone(progressState);
    },

    async saveProgress(partial = {}) {
      if (!partial || typeof partial !== 'object') {
        throw new Error('saveProgress requires an object');
      }
      if (partial.settings) {
        progressState.settings = {
          ...this.getSettings(),
          ...partial.settings,
        };
        applySettingsToDom(progressState.settings);
      }
      try {
        const saved = await api.saveProgress(partial);
        if (saved && typeof saved === 'object') {
          progressState = {
            ...progressState,
            ...saved,
            settings: {
              ...DEFAULT_SETTINGS,
              ...(saved.settings || {}),
            },
          };
          applySettingsToDom(progressState.settings);
        }
        ctx.emitDataChanged({ type: 'progress', progress: progressState });
      } catch (err) {
        toast(`Lỗi lưu tiến độ: ${err.message}`, 'error');
        throw err;
      }
      return this.getProgress();
    },
  };

  // Expose ctx on window for debugging & clean inspection
  window.__MTA_CTX__ = ctx;

  // Wire Sidebar & Topbar Controls
  document.getElementById('sidebar-toggle')?.addEventListener('click', openMobileSidebar);
  document.getElementById('sidebar-close-btn')?.addEventListener('click', () =>
    closeMobileSidebar({ restoreFocus: true })
  );
  document.getElementById('sidebar-backdrop')?.addEventListener('click', () =>
    closeMobileSidebar({ restoreFocus: false })
  );

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const lightbox = document.getElementById('lightbox-modal');
    if (lightbox && !lightbox.hidden) return;
    const sidebar = document.getElementById('sidebar');
    if (sidebar && sidebar.classList.contains('open')) {
      closeMobileSidebar({ restoreFocus: true });
    }
  });

  document.querySelectorAll('#main-nav .nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigateTo(btn.dataset.view);
    });
  });

  document.querySelectorAll('[data-quick-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.quickView;
      const tab = btn.dataset.quickTab;
      const docPath = btn.dataset.docPath;
      navigateTo(view, { tab, docPath });
    });
  });

  document.getElementById('theme-toggle-btn')?.addEventListener('click', async () => {
    const next = ctx.getSettings().theme === 'light' ? 'dark' : 'light';
    await ctx.saveSettings({ theme: next });
  });

  document.getElementById('dst-toggle-btn')?.addEventListener('click', async () => {
    const next = ctx.getSettings().dstMode === 'winter' ? 'summer' : 'winter';
    await ctx.saveSettings({ dstMode: next });
    toast(
      `Đã chuyển lịch phiên sang ${next === 'winter' ? 'Mùa Đông (+1h Âu/Mỹ · Gate 21:30)' : 'Mùa Hè DST (Gate 20:30)'}`,
      'info'
    );
  });

  // Load initial progress & API health
  const statusDot = document.getElementById('api-status-dot');
  const statusText = document.getElementById('api-status-text');

  try {
    const [healthRes, progRes] = await Promise.all([
      api.health().catch(() => null),
      api.getProgress().catch(() => null),
    ]);

    if (healthRes && healthRes.ok) {
      statusDot?.classList.add('online');
      if (statusText) statusText.textContent = `Máy chủ cục bộ :${healthRes.port || 3456}`;
    } else {
      statusDot?.classList.add('offline');
      if (statusText) statusText.textContent = 'Mất kết nối API';
    }

    if (progRes && typeof progRes === 'object') {
      progressState = {
        ...progressState,
        ...progRes,
        settings: {
          ...DEFAULT_SETTINGS,
          ...(progRes.settings || {}),
        },
      };
    }
  } catch {
    statusDot?.classList.add('offline');
    if (statusText) statusText.textContent = 'Lỗi khởi tạo API';
  }

  applySettingsToDom(ctx.getSettings());

  // Initialize Dashboard & Live Clock
  const dashContainer = document.getElementById('view-dashboard');
  if (dashContainer) {
    initClock(dashContainer, ctx);
  }

  // Safely load peer modules (gracefully renders fallback notice if module isn't present yet)
  const moduleSpecs = [
    { view: 'signals', path: './signals.js', fn: 'initSignals', label: 'Biểu Đồ Live & Tín Hiệu ICT' },
    { view: 'checklist', path: './checklist.js', fn: 'initChecklist', label: 'Checklist Vào Lệnh' },
    { view: 'calculator', path: './calculator.js', fn: 'initCalculator', label: 'Tính Lot & Fibo 0.25' },
    { view: 'journal', path: './journal.js', fn: 'initJournal', label: 'Nhật Ký Giao Dịch' },
    { view: 'analytics', path: './analytics.js', fn: 'initAnalytics', label: 'Phân Tích Hiệu Suất' },
    { view: 'knowledge', path: './knowledge.js', fn: 'initKnowledge', label: 'Kho Kiến Thức ICT' },
  ];

  await Promise.allSettled(
    moduleSpecs.map(async (spec) => {
      const container = document.getElementById(`view-${spec.view}`);
      if (!container) return;
      try {
        const mod = await import(spec.path);
        const initFn = mod[spec.fn] || mod.default;
        if (typeof initFn === 'function') {
          await initFn(container, ctx);
        } else {
          throw new Error(`Không tìm thấy hàm ${spec.fn}`);
        }
      } catch (err) {
        console.warn(`[Module ${spec.path} pending/error]`, err);
        container.innerHTML = `
          <div class="error-state" role="alert">
            <div class="error-state-body">
              <div class="error-state-icon" aria-hidden="true">⚠</div>
              <div>
                <div class="error-state-title">${spec.label}</div>
                <div class="error-state-desc">
                  Không thể tải module <code>${spec.path}</code> (${err.message}).
                </div>
              </div>
            </div>
          </div>
        `;
      }
    })
  );

  // Restore hash route if specified
  const hashView = window.location.hash.replace(/^#/, '');
  if (VALID_VIEWS.has(hashView)) {
    navigateTo(hashView);
  } else {
    navigateTo(activeView);
  }
}

bootstrap();
