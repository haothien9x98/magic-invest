import fs from 'node:fs';
import path from 'node:path';
import {
  fetchEconomicNews,
  formatDailyNewsPayload,
  formatWeeklyNewsPayload,
  getVnClockParts,
} from './economic-news.js';
import { formatWeeklySummaryPayload } from './signal-tracker.js';
import {
  formatDiscordEmbed,
  formatSessionAlertPayload,
  sendDiscordWebhookPayload,
  sendJournalTradeAlert,
} from './notifier.js';

function writeJsonAtomicSync(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, filePath);
}

function getDstSessionMilestones(dstMode) {
  const isWinter = dstMode === 'winter';
  return [
    { key: 'asia_prep', targetMin: 7 * 60 + 50 },
    { key: 'london_open', targetMin: (isWinter ? 13 : 12) * 60 + 50 },
    { key: 'ny_cr_prep', targetMin: (isWinter ? 19 : 18) * 60 + 50 },
    { key: 'ny_open_2030', targetMin: (isWinter ? 21 : 20) * 60 + 20 },
    { key: 'futures_cutoff_0000', targetMin: 23 * 60 + 30 },
  ];
}

export function createDiscordAutomations({
  configStore,
  marketHub,
  dataDir,
  getDstMode = () => 'summer',
  store = null,
}) {
  const stateFile = path.join(dataDir, 'automation-state.json');

  let state = {
    lastDailyNewsDate: null,
    lastWeeklyNewsWeekKey: null,
    lastWeeklySummaryWeekKey: null,
    sentSessionAlerts: {},
    lastRuns: [],
  };

  function pruneSessionAlerts(map = {}) {
    const entries = Object.entries(map || {});
    if (entries.length <= 60) return { ...map };
    entries.sort((a, b) => String(b[1] || '').localeCompare(String(a[1] || '')));
    return Object.fromEntries(entries.slice(0, 60));
  }

  function loadState() {
    try {
      if (fs.existsSync(stateFile)) {
        const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        if (parsed && typeof parsed === 'object') {
          state = {
            lastDailyNewsDate: parsed.lastDailyNewsDate || null,
            lastWeeklyNewsWeekKey: parsed.lastWeeklyNewsWeekKey || null,
            lastWeeklySummaryWeekKey: parsed.lastWeeklySummaryWeekKey || null,
            sentSessionAlerts: pruneSessionAlerts(parsed.sentSessionAlerts),
            lastRuns: Array.isArray(parsed.lastRuns) ? parsed.lastRuns.slice(0, 20) : [],
          };
        }
      }
    } catch {
      // keep defaults
    }
  }

  function saveState() {
    try {
      writeJsonAtomicSync(stateFile, state);
    } catch {
      // non-fatal
    }
  }

  function recordRun(kind, ok, detail) {
    state.lastRuns = [
      {
        kind,
        ok: Boolean(ok),
        detail: String(detail || ''),
        at: new Date().toISOString(),
      },
      ...state.lastRuns,
    ].slice(0, 20);
    saveState();
  }

  loadState();

  async function getNews({ forceRefresh = false } = {}) {
    return fetchEconomicNews({ dataDir, forceRefresh });
  }

  async function dispatchDailyNews({
    forceRefresh = false,
    webhookUrlOverride = '',
    markScheduled = false,
  } = {}) {
    const rawCfg = configStore.getRawConfig();
    const webhookUrl = String(
      webhookUrlOverride || rawCfg?.alerts?.discord?.newsWebhookUrl || ''
    ).trim();
    if (!webhookUrl) {
      return {
        ok: false,
        error: 'Chưa cấu hình Discord Webhook cho kênh #tin-tuc',
      };
    }

    const news = await fetchEconomicNews({ dataDir, forceRefresh });
    const payload = formatDailyNewsPayload(news.dailyEvents, { vnDateKey: news.vnDateKey });
    const delivery = await sendDiscordWebhookPayload({ webhookUrl, payload });
    if (!delivery.ok) {
      recordRun('daily_news', false, delivery.error || 'Discord error');
      return {
        ok: false,
        error: delivery.error || 'Gửi Discord #tin-tuc thất bại',
        newsCount: news.dailyEvents.length,
        vnDateKey: news.vnDateKey,
      };
    }

    if (markScheduled) {
      state.lastDailyNewsDate = news.vnDateKey;
    }
    recordRun('daily_news', true, `${news.vnDateKey} (${news.dailyEvents.length} tin)`);
    return {
      ok: true,
      mode: 'daily',
      vnDateKey: news.vnDateKey,
      vnDateDisplay: news.vnDateDisplay,
      eventsCount: news.dailyEvents.length,
      stale: news.stale,
    };
  }

  async function dispatchWeeklyNews({
    forceRefresh = false,
    webhookUrlOverride = '',
    markScheduled = false,
  } = {}) {
    const rawCfg = configStore.getRawConfig();
    const webhookUrl = String(
      webhookUrlOverride || rawCfg?.alerts?.discord?.newsWebhookUrl || ''
    ).trim();
    if (!webhookUrl) {
      return {
        ok: false,
        error: 'Chưa cấu hình Discord Webhook cho kênh #tin-tuc',
      };
    }

    const news = await fetchEconomicNews({ dataDir, forceRefresh });
    const payload = formatWeeklyNewsPayload(news.weeklyEvents, { weekLabel: news.weekLabel });
    const delivery = await sendDiscordWebhookPayload({ webhookUrl, payload });
    if (!delivery.ok) {
      recordRun('weekly_news', false, delivery.error || 'Discord error');
      return {
        ok: false,
        error: delivery.error || 'Gửi Discord #tin-tuc thất bại',
        eventsCount: news.weeklyEvents.length,
        weekKey: news.weekKey,
      };
    }

    if (markScheduled) {
      state.lastWeeklyNewsWeekKey = news.weekKey;
    }
    recordRun('weekly_news', true, `${news.weekKey} (${news.weeklyEvents.length} tin)`);
    return {
      ok: true,
      mode: 'weekly',
      weekKey: news.weekKey,
      weekLabel: news.weekLabel,
      eventsCount: news.weeklyEvents.length,
      stale: news.stale,
    };
  }

  async function dispatchWeeklySummary({
    weekOffset = 0,
    webhookUrlOverride = '',
    markScheduled = false,
  } = {}) {
    const rawCfg = configStore.getRawConfig();
    const webhookUrl = String(
      webhookUrlOverride || rawCfg?.alerts?.discord?.summaryWebhookUrl || ''
    ).trim();
    if (!webhookUrl) {
      return {
        ok: false,
        error: 'Chưa cấu hình Discord Webhook cho kênh #tong-hop-tuan',
      };
    }

    const summary = marketHub.getWeeklySummary({ weekOffset });
    const payload = formatWeeklySummaryPayload(summary);
    const delivery = await sendDiscordWebhookPayload({ webhookUrl, payload });
    if (!delivery.ok) {
      recordRun('weekly_summary', false, delivery.error || 'Discord error');
      return {
        ok: false,
        error: delivery.error || 'Gửi Discord #tong-hop-tuan thất bại',
        summary,
      };
    }

    if (markScheduled) {
      state.lastWeeklySummaryWeekKey = summary.weekKey;
    }
    recordRun(
      'weekly_summary',
      true,
      `${summary.weekKey} (${summary.tpCount} TP / ${summary.slCount} SL / ${summary.netR}R)`
    );
    return {
      ok: true,
      summary,
    };
  }

  async function dispatchLatestAPlusSignal({ signalId = '', webhookUrlOverride = '' } = {}) {
    const rawCfg = configStore.getRawConfig();
    const webhookUrl = String(
      webhookUrlOverride || rawCfg?.alerts?.discord?.aPlusWebhookUrl || ''
    ).trim();
    if (!webhookUrl) {
      return { ok: false, error: 'Chưa cấu hình Discord Webhook cho kênh #tin-hieu-a-plus' };
    }

    const allSignals = marketHub.getSignals() || [];
    const focusAssets =
      Array.isArray(rawCfg?.alerts?.focusAssets) && rawCfg.alerts.focusAssets.length > 0
        ? rawCfg.alerts.focusAssets.map((a) => String(a).toUpperCase())
        : ['XAUUSD', 'US100'];
    const minQualityScore = Number.isFinite(Number(rawCfg?.alerts?.minQualityScore))
      ? Number(rawCfg.alerts.minQualityScore)
      : 80;
    const isCleanAPlusSig = (s) =>
      String(s?.grade || '').toUpperCase() === 'A+' &&
      (!Array.isArray(s?.warnings) || s.warnings.length === 0);

    const targetSig = signalId
      ? allSignals.find((s) => s.id === signalId)
      : allSignals.find(
          (s) =>
            isCleanAPlusSig(s) &&
            focusAssets.includes(String(s?.asset || '').toUpperCase()) &&
            (s.qualityScore == null || Number(s.qualityScore) >= minQualityScore)
        ) || allSignals.find(isCleanAPlusSig);

    if (!targetSig) {
      return {
        ok: false,
        error: 'Chưa có tín hiệu Hạng A+ sạch nào trong lịch sử Radar hiện tại',
      };
    }

    const imageBuffer = await marketHub.getSignalChartPng(targetSig.id).catch(() => null);
    const hasImage = Buffer.isBuffer(imageBuffer) && imageBuffer.length > 0;
    const payload = formatDiscordEmbed(targetSig, { isTest: Boolean(targetSig.isTest), hasImage });
    payload.username = 'Magic Trader Kèo A+';
    if (payload.embeds?.[0]?.title) {
      payload.embeds[0].title = `⭐ [KÈO A+] ${payload.embeds[0].title}`.slice(0, 250);
    }

    const delivery = await sendDiscordWebhookPayload({
      webhookUrl,
      payload,
      imageBuffer,
      imageFilename: 'signal-chart.png',
      channelKey: 'discord_aplus',
    });

    recordRun(
      'aplus_signal',
      delivery.ok,
      delivery.ok ? `${targetSig.asset} ${targetSig.direction} (${targetSig.id})` : delivery.error
    );

    if (!delivery.ok) {
      return { ok: false, error: delivery.error || 'Gửi #tin-hieu-a-plus thất bại' };
    }
    return { ok: true, signal: targetSig };
  }

  function resolveTradeAttachmentBuffer(trade) {
    const firstShot = Array.isArray(trade?.screenshots) ? trade.screenshots[0] : '';
    if (!firstShot || typeof firstShot !== 'string' || !firstShot.startsWith('/uploads/')) {
      return null;
    }
    if (typeof store?.resolveUploadPath !== 'function') return null;
    try {
      const fileName = path.posix.basename(firstShot);
      const fullPath = store.resolveUploadPath(fileName);
      if (fs.existsSync(fullPath)) {
        const buf = fs.readFileSync(fullPath);
        if (buf.length > 0 && buf.length <= 7 * 1024 * 1024) {
          return buf;
        }
      }
    } catch {
      return null;
    }
    return null;
  }

  async function dispatchJournalTrade(
    trade,
    { action = 'create', webhookUrlOverride = '' } = {}
  ) {
    if (!trade || typeof trade !== 'object') {
      return { ok: false, error: 'Không có dữ liệu lệnh Nhật Ký để gửi' };
    }
    const rawCfg = configStore.getRawConfig();
    const webhookUrl = String(
      webhookUrlOverride || rawCfg?.alerts?.discord?.journalWebhookUrl || ''
    ).trim();
    if (!webhookUrl) {
      return { ok: false, error: 'Chưa cấu hình Discord Webhook cho kênh #nhat-ky-lenh' };
    }

    const imageBuffer = resolveTradeAttachmentBuffer(trade);
    const delivery = await sendJournalTradeAlert({
      webhookUrl,
      trade,
      action,
      imageBuffer,
    });
    recordRun(
      'journal_trade',
      delivery.ok,
      delivery.ok ? `${trade.asset} ${trade.outcome} (${trade.id})` : delivery.error
    );
    if (!delivery.ok) {
      return { ok: false, error: delivery.error || 'Gửi #nhat-ky-lenh thất bại' };
    }
    return { ok: true, trade };
  }

  async function dispatchSessionAlert({
    kind = 'live_status',
    webhookUrlOverride = '',
    markMilestoneKey = '',
  } = {}) {
    const rawCfg = configStore.getRawConfig();
    const webhookUrl = String(
      webhookUrlOverride || rawCfg?.alerts?.discord?.sessionWebhookUrl || ''
    ).trim();
    if (!webhookUrl) {
      return { ok: false, error: 'Chưa cấu hình Discord Webhook cho kênh #canh-bao-phien' };
    }

    const vn = getVnClockParts(Date.now());
    const dstMode = typeof getDstMode === 'function' ? getDstMode() : 'summer';
    const snapshots = {};
    for (const asset of ['US100', 'SP500', 'XAUUSD']) {
      try {
        snapshots[asset] = marketHub.getSnapshot(asset, 'M4');
      } catch {
        snapshots[asset] = null;
      }
    }

    const payload = formatSessionAlertPayload({ kind, dstMode, snapshots, vnClock: vn });
    const delivery = await sendDiscordWebhookPayload({
      webhookUrl,
      payload,
      channelKey: 'discord_session',
    });

    if (!delivery.ok) {
      recordRun('session_alert', false, delivery.error || 'Discord error');
      return { ok: false, error: delivery.error || 'Gửi #canh-bao-phien thất bại', kind };
    }

    if (markMilestoneKey) {
      state.sentSessionAlerts = pruneSessionAlerts({
        ...state.sentSessionAlerts,
        [markMilestoneKey]: new Date().toISOString(),
      });
    }
    recordRun('session_alert', true, `${kind} (${vn.timeVn} VN)`);
    return { ok: true, kind, dstMode, vnTime: vn.timeVn };
  }

  let tickInFlight = false;
  async function tick() {
    if (tickInFlight) return;
    tickInFlight = true;
    try {
      const rawCfg = configStore.getRawConfig();
      const dc = rawCfg?.alerts?.discord || {};
      const nowMs = Date.now();
      const vn = getVnClockParts(nowMs);

      if (dc.newsWebhookUrl) {
        const shouldWeeklyNews =
          dc.autoWeeklyNews !== false &&
          ((vn.weekdayIdx === 0 && vn.hour >= 19) || (vn.weekdayIdx === 1 && vn.hour >= 7));
        if (shouldWeeklyNews) {
          try {
            const news = await fetchEconomicNews({ dataDir, forceRefresh: false, nowMs });
            if (state.lastWeeklyNewsWeekKey !== news.weekKey) {
              await dispatchWeeklyNews({ forceRefresh: true, markScheduled: true });
            }
          } catch (err) {
            console.warn('[auto weekly-news]', err?.message || err);
          }
        }

        const shouldDailyNews =
          dc.autoDailyNews !== false &&
          vn.weekdayIdx >= 1 &&
          vn.weekdayIdx <= 5 &&
          vn.hour >= 7 &&
          state.lastDailyNewsDate !== vn.dateKey;
        if (shouldDailyNews) {
          try {
            await dispatchDailyNews({ forceRefresh: false, markScheduled: true });
          } catch (err) {
            console.warn('[auto daily-news]', err?.message || err);
          }
        }
      }

      if (dc.summaryWebhookUrl && dc.autoWeeklySummary !== false) {
        const isSatWrap = vn.weekdayIdx === 6 && vn.hour >= 8;
        const isSunCatchup = vn.weekdayIdx === 0;
        if (isSatWrap || isSunCatchup) {
          const summary = marketHub.getWeeklySummary({ weekOffset: 0, nowMs });
          if (state.lastWeeklySummaryWeekKey !== summary.weekKey) {
            try {
              await dispatchWeeklySummary({ weekOffset: 0, markScheduled: true });
            } catch (err) {
              console.warn('[auto weekly-summary]', err?.message || err);
            }
          }
        }
      }

      if (
        dc.sessionWebhookUrl &&
        dc.autoSessionAlerts !== false &&
        vn.weekdayIdx >= 1 &&
        vn.weekdayIdx <= 5
      ) {
        const dstMode = typeof getDstMode === 'function' ? getDstMode() : 'summer';
        const vnMin = vn.hour * 60 + vn.minute;
        for (const m of getDstSessionMilestones(dstMode)) {
          const milestoneKey = `${vn.dateKey}:${m.key}`;
          if (
            vnMin >= m.targetMin &&
            vnMin <= m.targetMin + 15 &&
            !state.sentSessionAlerts?.[milestoneKey]
          ) {
            try {
              await dispatchSessionAlert({ kind: m.key, markMilestoneKey: milestoneKey });
            } catch (err) {
              console.warn(`[auto session-alert:${m.key}]`, err?.message || err);
            }
          }
        }
      }
    } finally {
      tickInFlight = false;
    }
  }

  const startupTimer = setTimeout(() => {
    tick().catch(() => {});
  }, 12000);

  const pollTimer = setInterval(() => {
    tick().catch(() => {});
  }, 60 * 1000);

  function getAutomationStatus() {
    const vn = getVnClockParts(Date.now());
    const dstMode = typeof getDstMode === 'function' ? getDstMode() : 'summer';
    return {
      vnNow: `${vn.weekdayLabel} ${vn.dateDisplay} ${vn.timeVn} (UTC+7)`,
      dstMode,
      schedules: {
        dailyNews: 'Thứ 2 – Thứ 6 lúc 07:00 VN -> #tin-tuc',
        weeklyNews: 'Chủ Nhật 19:00 VN / Thứ 2 07:00 VN -> #tin-tuc',
        weeklySummary: 'Thứ 7 08:00 VN -> #tong-hop-tuan',
        aPlusSignals: 'Tự động lọc kèo A+ xác suất cao (XAUUSD & NAS100) -> #tin-hieu-a-plus',
        journalSync: 'Tự động gửi khi lưu/sửa Nhật Ký Web -> #nhat-ky-lenh',
        sessionAlerts: 'Killzone Á/Âu/Mỹ, 20:30, 00:00 & Tín hiệu Bị Chặn -> #canh-bao-phien',
      },
      ...state,
    };
  }

  function stop() {
    clearTimeout(startupTimer);
    clearInterval(pollTimer);
  }

  return {
    getNews,
    dispatchDailyNews,
    dispatchWeeklyNews,
    dispatchWeeklySummary,
    dispatchLatestAPlusSignal,
    dispatchJournalTrade,
    dispatchSessionAlert,
    getAutomationStatus,
    tick,
    stop,
  };
}
