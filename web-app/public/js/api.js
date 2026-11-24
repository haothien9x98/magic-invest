/**
 * API client for Magic Trader Academy ICT Command Center.
 * Pure browser Fetch wrapper — zero external dependencies.
 * Automatically delegates to browser `static-backend.js` when `window.__MTA_STATIC_MODE__` is enabled (GitHub Pages).
 */

export const isStaticMode = () =>
  Boolean(typeof window !== 'undefined' && window.__MTA_STATIC_MODE__);

let staticBackendPromise = null;
function getStaticBackend() {
  if (!staticBackendPromise) {
    staticBackendPromise = import('./static-backend.js').then((m) => m.staticBackend);
  }
  return staticBackendPromise;
}

export class ApiError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

async function request(url, options = {}) {
  const { method = 'GET', body = undefined, headers = {} } = options;
  const init = {
    method,
    headers: { ...headers },
  };

  if (body !== undefined) {
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
    if (!init.headers['Content-Type']) {
      init.headers['Content-Type'] = 'application/json';
    }
  }

  let res;
  try {
    res = await fetch(url, init);
  } catch (networkErr) {
    throw new ApiError(`Không thể kết nối máy chủ (${networkErr.message})`, 0, null);
  }

  const contentType = res.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    data = await res.json().catch(() => null);
  } else {
    data = await res.text().catch(() => null);
  }

  if (!res.ok) {
    const msg =
      (data && typeof data === 'object' && (data.error || data.message)) ||
      (typeof data === 'string' && data.trim()) ||
      `Lỗi HTTP ${res.status}`;
    throw new ApiError(msg, res.status, data);
  }

  return data;
}

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val === undefined || val === null || val === '') continue;
    search.set(key, String(val));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  async health() {
    if (isStaticMode()) return (await getStaticBackend()).health();
    return request('/api/health');
  },

  async getTrades(filters = {}) {
    if (isStaticMode()) return (await getStaticBackend()).getTrades(filters);
    return request(`/api/trades${buildQuery(filters)}`);
  },

  async createTrade(trade) {
    if (isStaticMode()) return (await getStaticBackend()).createTrade(trade);
    return request('/api/trades', {
      method: 'POST',
      body: trade,
    });
  },

  async updateTrade(id, trade) {
    if (isStaticMode()) return (await getStaticBackend()).updateTrade(id, trade);
    return request(`/api/trades/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: trade,
    });
  },

  async deleteTrade(id) {
    if (isStaticMode()) return (await getStaticBackend()).deleteTrade(id);
    return request(`/api/trades/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async importTrades(payload) {
    if (isStaticMode()) return (await getStaticBackend()).importTrades(payload);
    const body = Array.isArray(payload) ? { trades: payload } : payload;
    return request('/api/trades/import', {
      method: 'POST',
      body,
    });
  },

  async uploadImage(filename, dataUrl) {
    if (isStaticMode()) return (await getStaticBackend()).uploadImage(filename, dataUrl);
    return request('/api/uploads', {
      method: 'POST',
      body: { filename, dataUrl },
    });
  },

  async getAnalytics(source = 'all') {
    if (isStaticMode()) return (await getStaticBackend()).getAnalytics(source);
    return request(`/api/analytics${buildQuery({ source })}`);
  },

  async getProgress() {
    if (isStaticMode()) return (await getStaticBackend()).getProgress();
    return request('/api/progress');
  },

  async saveProgress(progressPayload) {
    if (isStaticMode()) return (await getStaticBackend()).saveProgress(progressPayload);
    return request('/api/progress', {
      method: 'PUT',
      body: progressPayload,
    });
  },

  async getAcademyCatalog() {
    if (isStaticMode()) return (await getStaticBackend()).getAcademyCatalog();
    return request('/api/academy/catalog');
  },

  async getAcademyDoc(docPath) {
    if (isStaticMode()) return (await getStaticBackend()).getAcademyDoc(docPath);
    return request(`/api/academy/doc${buildQuery({ path: docPath })}`);
  },

  async getMarketStatus() {
    if (isStaticMode()) return (await getStaticBackend()).getMarketStatus();
    return request('/api/market/status');
  },

  async getMarketConfig() {
    if (isStaticMode()) return (await getStaticBackend()).getMarketConfig();
    return request('/api/market/config');
  },

  async saveMarketConfig(patch) {
    if (isStaticMode()) return (await getStaticBackend()).saveMarketConfig(patch);
    return request('/api/market/config', {
      method: 'PUT',
      body: patch,
    });
  },

  async getMarketCandles(asset = 'US100', tf = 'M4') {
    if (isStaticMode()) return (await getStaticBackend()).getMarketCandles(asset, tf);
    return request(`/api/market/candles${buildQuery({ asset, tf })}`);
  },

  async getMarketSignals() {
    if (isStaticMode()) return (await getStaticBackend()).getMarketSignals();
    return request('/api/market/signals');
  },

  async clearMarketSignals() {
    if (isStaticMode()) return (await getStaticBackend()).clearMarketSignals();
    return request('/api/market/signals', { method: 'DELETE' });
  },

  async dispatchMarketSignal(id) {
    if (isStaticMode()) return (await getStaticBackend()).dispatchMarketSignal(id);
    return request(`/api/market/signals/${encodeURIComponent(id)}/dispatch`, { method: 'POST' });
  },

  async testOanda(payload = {}) {
    if (isStaticMode()) return (await getStaticBackend()).testOanda(payload);
    return request('/api/market/oanda/test', {
      method: 'POST',
      body: payload,
    });
  },

  async testAlerts(payload = {}) {
    if (isStaticMode()) return (await getStaticBackend()).testAlerts(payload);
    return request('/api/market/alerts/test', {
      method: 'POST',
      body: payload,
    });
  },

  async simulateSignal(payload = {}) {
    if (isStaticMode()) return (await getStaticBackend()).simulateSignal(payload);
    return request('/api/market/simulate-signal', {
      method: 'POST',
      body: payload,
    });
  },

  async getMarketNews(refresh = false) {
    if (isStaticMode()) return (await getStaticBackend()).getMarketNews(refresh);
    return request(`/api/market/news${refresh ? '?refresh=1' : ''}`);
  },

  async dispatchMarketNews(payload = {}) {
    if (isStaticMode()) return (await getStaticBackend()).dispatchMarketNews(payload);
    return request('/api/market/news/dispatch', {
      method: 'POST',
      body: payload,
    });
  },

  async getWeeklySummary(weekOffset = 0) {
    if (isStaticMode()) return (await getStaticBackend()).getWeeklySummary(weekOffset);
    return request(`/api/market/weekly-summary${buildQuery({ weekOffset })}`);
  },

  async dispatchWeeklySummary(payload = {}) {
    if (isStaticMode()) return (await getStaticBackend()).dispatchWeeklySummary(payload);
    return request('/api/market/weekly-summary/dispatch', {
      method: 'POST',
      body: payload,
    });
  },

  async dispatchAPlusSignal(payload = {}) {
    if (isStaticMode()) return (await getStaticBackend()).dispatchAPlusSignal(payload);
    return request('/api/market/aplus/dispatch', {
      method: 'POST',
      body: payload,
    });
  },

  async dispatchJournalTrade(payload = {}) {
    if (isStaticMode()) return (await getStaticBackend()).dispatchJournalTrade(payload);
    return request('/api/market/journal/dispatch', {
      method: 'POST',
      body: payload,
    });
  },

  async dispatchSessionAlert(payload = {}) {
    if (isStaticMode()) return (await getStaticBackend()).dispatchSessionAlert(payload);
    return request('/api/market/session-alert/dispatch', {
      method: 'POST',
      body: payload,
    });
  },
};

export default api;
