import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SUPPORTED_ASSETS,
  SUPPORTED_TIMEFRAMES,
  aggregateCandles,
  analyzeMarket,
  buildSimulatedSession,
  computeSessionLevels,
  detectFVGs,
  normalizeM1Bars,
  roundPrice,
} from './ict-engine.js';
import {
  dispatchExternalAlerts,
  formatBlockedSignalAlertPayload,
  sendDiscordWebhookPayload,
} from './notifier.js';
import {
  renderSignalChartPng,
  resolveHigherTimeframe,
  sanitizeSignalFilename,
} from './chart-snapshot.js';
import { createSignalTracker } from './signal-tracker.js';

function getTimeframeDurationSec(tf) {
  const clean = String(tf || 'M4').toUpperCase();
  if (clean === 'M1') return 60;
  if (clean === 'M4') return 240;
  if (clean === 'M5') return 300;
  if (clean === 'M15') return 900;
  if (clean === 'H1') return 3600;
  if (clean === '7H') return 25200;
  return 240;
}

const YAHOO_MAP = {
  US100: { symbol: 'NQ=F', label: 'Nasdaq 100 Futures (Yahoo)' },
  SP500: { symbol: 'ES=F', label: 'S&P 500 Futures (Yahoo)' },
  XAUUSD: { symbol: 'GC=F', label: 'Gold Futures (Yahoo)' },
};

const GRADE_RANK = { 'A+': 3, A: 2, B: 1, BLOCKED: 0 };
const MAX_M1_BUFFER = 2500;
const MAX_SIGNAL_HISTORY = 100;

function writeJsonAtomicSync(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, filePath);
}

function getOandaBaseUrl(env) {
  return env === 'live'
    ? 'https://api-fxtrade.oanda.com'
    : 'https://api-fxpractice.oanda.com';
}

function mapMt5Symbol(rawSymbol, symbolMap) {
  const clean = String(rawSymbol || '').trim();
  if (!clean) return null;
  const upper = clean.toUpperCase();
  for (const canonical of SUPPORTED_ASSETS) {
    const mapped = String(symbolMap?.[canonical] || '').trim().toUpperCase();
    if (mapped && upper === mapped) return canonical;
  }
  if (/^(USTEC|NAS100|US100|NDX|NQ)/i.test(upper)) return 'US100';
  if (/^(US500|SPX500|SP500|ES\b)/i.test(upper)) return 'SP500';
  if (/^(XAU|GOLD)/i.test(upper)) return 'XAUUSD';
  return null;
}

export async function testOandaConnection(oandaCfg) {
  const token = String(oandaCfg?.apiToken || '').trim();
  if (!token) {
    throw new Error('Chưa nhập OANDA API Token');
  }
  const base = getOandaBaseUrl(oandaCfg?.environment);
  const inst = oandaCfg?.symbolMap?.XAUUSD || 'XAU_USD';
  const url = `${base}/v3/instruments/${encodeURIComponent(inst)}/candles?granularity=M1&count=3&price=M`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.errorMessage || `OANDA HTTP ${res.status}`);
  }
  const candles = body.candles || [];
  const last = candles[candles.length - 1];
  return {
    ok: true,
    environment: oandaCfg?.environment || 'practice',
    instrument: inst,
    candlesCount: candles.length,
    latestClose: last?.mid?.c ? Number(last.mid.c) : null,
    latestTime: last?.time || null,
  };
}

export function createMarketHub({ configStore, getDstMode, dataDir, fontsDir = null }) {
  const signalsFile = path.join(dataDir, 'signals-history.json');
  const chartsDir = path.join(dataDir, 'signal-charts');
  const resolvedFontsDir =
    fontsDir || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'fonts');

  const buffers = {
    US100: [],
    SP500: [],
    XAUUSD: [],
  };
  const quotes = {
    US100: null,
    SP500: null,
    XAUUSD: null,
  };
  const analysisCache = {
    US100: null,
    SP500: null,
    XAUUSD: null,
  };

  let signalHistory = [];
  const knownSignalIds = new Set();
  const primedAssets = new Set();

  let statusState = {
    provider: configStore.getRawConfig().provider,
    state: 'initializing',
    lastSyncAt: null,
    lastError: null,
    mt5: {
      connected: false,
      broker: null,
      server: null,
      lastIngestAt: null,
      symbolsSeen: [],
    },
  };

  const sseClients = new Set();
  let pollTimer = null;
  let pollInFlight = false;
  let simSeedShift = 0;

  function loadSignalHistory() {
    try {
      if (fs.existsSync(signalsFile)) {
        const parsed = JSON.parse(fs.readFileSync(signalsFile, 'utf8'));
        if (Array.isArray(parsed)) {
          signalHistory = parsed.slice(0, MAX_SIGNAL_HISTORY).map((s) =>
            s?.chartImageUrl ? { ...s, chartImageUrl: getSignalChartUrl(s.id) } : s
          );
          for (const s of signalHistory) {
            if (s?.id) knownSignalIds.add(s.id);
          }
        }
      }
    } catch {
      signalHistory = [];
    }
  }

  function persistSignalHistory() {
    try {
      writeJsonAtomicSync(signalsFile, signalHistory.slice(0, MAX_SIGNAL_HISTORY));
    } catch {
      // Non-fatal persistence failure
    }
  }

  loadSignalHistory();
  pruneChartFiles();
  const signalTracker = createSignalTracker({ dataDir });
  signalTracker.syncFromHistory(signalHistory);

  function broadcastSse(eventName, payload) {
    if (sseClients.size === 0) return;
    const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of sseClients) {
      try {
        res.write(frame);
      } catch {
        sseClients.delete(res);
      }
    }
  }

  function mergeBars(asset, incomingBars) {
    const cleanIncoming = normalizeM1Bars(incomingBars);
    if (cleanIncoming.length === 0) return buffers[asset];
    const map = new Map();
    for (const b of buffers[asset]) map.set(b.time, b);
    for (const b of cleanIncoming) map.set(b.time, b);
    const merged = Array.from(map.values())
      .sort((a, b) => a.time - b.time)
      .slice(-MAX_M1_BUFFER);
    buffers[asset] = merged;
    return merged;
  }

  function updateQuoteFromBars(asset, sourceLabel, liveQuote = null) {
    const bars = buffers[asset];
    if (!bars || bars.length === 0) return;
    const lastBar = bars[bars.length - 1];
    const refBar = bars.length > 60 ? bars[bars.length - 61] : bars[0];
    const lastPrice = Number.isFinite(Number(liveQuote?.bid)) ? roundPrice(liveQuote.bid) : lastBar.close;
    const askPrice = Number.isFinite(Number(liveQuote?.ask)) ? roundPrice(liveQuote.ask) : lastPrice;
    const spread =
      Number.isFinite(Number(liveQuote?.spread))
        ? roundPrice(liveQuote.spread)
        : roundPrice(Math.max(0, askPrice - lastPrice));
    const changePct = refBar.close > 0 ? roundPrice(((lastPrice - refBar.close) / refBar.close) * 100) : 0;

    quotes[asset] = {
      asset,
      last: lastPrice,
      bid: lastPrice,
      ask: askPrice,
      spread,
      changePct,
      barTime: lastBar.time,
      sourceLabel,
      updatedAt: new Date().toISOString(),
    };
  }

  function meetsMinGrade(signalGrade, minGrade) {
    if (signalGrade === 'BLOCKED') return true; // Still notify user in UI if blocked warning occurred
    return (GRADE_RANK[signalGrade] ?? 0) >= (GRADE_RANK[minGrade] ?? 1);
  }

  function formatDeliverySummary(deliveryResults) {
    return deliveryResults
      .map((r) => `${r.channel}:${r.ok ? 'OK' : `FAIL(${r.error || 'err'})`}`)
      .join(', ');
  }

  function getSignalChartUrl(id) {
    return `/api/market/signals/${encodeURIComponent(id)}/chart.png?v=3`;
  }

  function pruneChartFiles() {
    try {
      if (!fs.existsSync(chartsDir)) return;
      const keep = new Set(signalHistory.map((s) => sanitizeSignalFilename(s.id)));
      for (const entry of fs.readdirSync(chartsDir)) {
        if (!entry.endsWith('.png')) continue;
        if (!keep.has(entry)) {
          try {
            fs.unlinkSync(path.join(chartsDir, entry));
          } catch {
            // ignore unlink errors
          }
        }
      }
    } catch {
      // ignore prune errors
    }
  }

  function buildDualTfChartInputs(sig, rawM1Bars, dstMode, { sliceAtSignal = true } = {}) {
    const tf = String(sig.timeframe || 'M4').toUpperCase();
    const asset = SUPPORTED_ASSETS.includes(sig.asset) ? sig.asset : 'US100';
    const tfSec = getTimeframeDurationSec(tf);
    const cutoffTime =
      sliceAtSignal && Number.isFinite(Number(sig.time)) ? Number(sig.time) + tfSec + 60 : Infinity;
    const slicedM1 = (Array.isArray(rawM1Bars) ? rawM1Bars : []).filter(
      (b) => Number(b?.time) <= cutoffTime
    );
    const candles = slicedM1.length > 0 ? aggregateCandles(slicedM1, tf, { dstMode, asset }) : [];
    const fvgs = candles.length > 0 ? detectFVGs(candles) : [];
    const levels = slicedM1.length > 0 ? computeSessionLevels(slicedM1, { asset, dstMode }) : null;

    const h1Candles = slicedM1.length > 0 ? aggregateCandles(slicedM1, 'H1', { dstMode, asset }) : [];
    const m15Candles =
      slicedM1.length > 0 ? aggregateCandles(slicedM1, 'M15', { dstMode, asset }) : [];
    const h7Candles =
      (tf === 'H1' || tf === '7H') && slicedM1.length > 0
        ? aggregateCandles(slicedM1, '7H', { dstMode, asset })
        : [];
    const htfTf = resolveHigherTimeframe(tf, h1Candles.length, m15Candles.length);
    const htfCandles = htfTf === '7H' ? h7Candles : htfTf === 'M15' ? m15Candles : h1Candles;
    const htfFvgs = htfCandles.length > 0 ? detectFVGs(htfCandles) : [];

    return { candles, fvgs, htfTf, htfCandles, htfFvgs, levels };
  }

  async function ensureSignalChartBuffer(sig, { m1BarsOverride = null, forceRender = false } = {}) {
    if (!sig || !sig.id) return null;
    const filename = sanitizeSignalFilename(sig.id);
    const filePath = path.join(chartsDir, filename);
    const chartUrl = getSignalChartUrl(sig.id);

    try {
      if (!forceRender && fs.existsSync(filePath)) {
        const cached = fs.readFileSync(filePath);
        if (cached.length > 128) {
          if (sig.chartImageUrl !== chartUrl) {
            sig.chartImageUrl = chartUrl;
            persistSignalHistory();
            broadcastSse('signal_update', { signal: sig });
          }
          return cached;
        }
      }

      const dstMode = typeof getDstMode === 'function' ? getDstMode() : 'summer';
      const rawSource = Array.isArray(m1BarsOverride) ? m1BarsOverride : buffers[sig.asset] || [];
      const chartInputs = buildDualTfChartInputs(sig, rawSource, dstMode, { sliceAtSignal: true });

      const pngBuffer = await renderSignalChartPng({
        signal: sig,
        ...chartInputs,
        isTest: Boolean(sig.isTest),
        outputPath: filePath,
        fontsDir: resolvedFontsDir,
      });

      if (sig.chartImageUrl !== chartUrl) {
        sig.chartImageUrl = chartUrl;
        persistSignalHistory();
        broadcastSse('signal_update', { signal: sig });
      }
      return pngBuffer;
    } catch (err) {
      console.warn(`[chart snapshot] ${sig.id} error:`, err?.message || err);
      return null;
    }
  }

  async function deliverAndRecordSignal(
    rawCfg,
    sig,
    { isTest = Boolean(sig?.isTest), logTag = 'alert dispatch', m1BarsOverride = null } = {}
  ) {
    const imageBuffer = await ensureSignalChartBuffer(sig, { m1BarsOverride });
    const deliveryResults = await dispatchExternalAlerts(rawCfg, sig, { isTest, imageBuffer });
    if (Array.isArray(deliveryResults) && deliveryResults.length > 0) {
      sig.delivery = deliveryResults;
      sig.lastDispatchedAt = new Date().toISOString();
      persistSignalHistory();
      console.log(
        `[${logTag}] ${sig.asset} ${sig.timeframe} ${sig.direction} (${sig.grade}) -> ${formatDeliverySummary(deliveryResults)}`
      );
      broadcastSse('signal_update', { signal: sig });
    }
    return deliveryResults;
  }

  function recomputeAllAnalyses({ emitNewSignals = true, forceNotifyExternal = false } = {}) {
    const rawCfg = configStore.getRawConfig();
    const dstMode = typeof getDstMode === 'function' ? getDstMode() : 'summer';
    const newlyEmitted = [];
    const pendingExternalDispatches = [];
    const pendingBlockedAlerts = [];
    const nowSec = Math.floor(Date.now() / 1000);
    const focusAssets =
      Array.isArray(rawCfg.alerts?.focusAssets) && rawCfg.alerts.focusAssets.length > 0
        ? rawCfg.alerts.focusAssets.map((a) => String(a).toUpperCase())
        : ['XAUUSD', 'US100'];
    const minGrade = rawCfg.alerts?.minGrade || 'A+';
    const minQualityScore = Number.isFinite(Number(rawCfg.alerts?.minQualityScore))
      ? Number(rawCfg.alerts.minQualityScore)
      : 80;

    function hasRecentSameDirectionDelivery(candSig) {
      return signalHistory.some(
        (prev) =>
          prev &&
          !prev.isTest &&
          prev.id !== candSig.id &&
          prev.asset === candSig.asset &&
          prev.direction === candSig.direction &&
          prev.timeframe === candSig.timeframe &&
          Math.abs(Number(candSig.time) - Number(prev.time)) < 900 &&
          Array.isArray(prev.delivery) &&
          prev.delivery.some((d) => d && d.ok) &&
          Number(candSig.qualityScore ?? 0) < Number(prev.qualityScore ?? 0) + 8
      );
    }

    for (const asset of SUPPORTED_ASSETS) {
      const peerAsset = asset === 'US100' ? 'SP500' : asset === 'SP500' ? 'US100' : null;
      const bars = buffers[asset] || [];
      const wasPrimed = primedAssets.has(asset);
      const latestBarTime = bars.length > 0 ? bars[bars.length - 1].time : nowSec;

      const result = analyzeMarket({
        asset,
        m1Bars: bars,
        peerM1Bars: peerAsset ? buffers[peerAsset] : [],
        timeframe: 'M4',
        dstMode,
        alertConfig: rawCfg.alerts,
      });
      analysisCache[asset] = result;

      if (emitNewSignals && Array.isArray(result.signals)) {
        for (const sig of result.signals) {
          if (knownSignalIds.has(sig.id)) continue;
          // Evaluate freshness relative to latest bar in feed so delayed providers (e.g. Yahoo ~10m delay) still emit live closed setups
          const feedAgeSec = latestBarTime - sig.time;
          if (feedAgeSec > 5400 && !forceNotifyExternal) {
            knownSignalIds.add(sig.id);
            continue;
          }
          knownSignalIds.add(sig.id);
          const enriched = {
            ...sig,
            provider: rawCfg.provider,
            createdAt: new Date().toISOString(),
          };
          const tracked = signalTracker.recordSignal(enriched);
          if (tracked?.outcome) {
            enriched.outcome = tracked.outcome;
          }
          signalHistory.unshift(enriched);
          newlyEmitted.push(enriched);

          const isFocus = focusAssets.includes(String(enriched.asset || '').toUpperCase());
          const meetsScore =
            minGrade !== 'A+' ||
            enriched.qualityScore == null ||
            Number(enriched.qualityScore) >= minQualityScore;
          const isLiveSignal = (wasPrimed || forceNotifyExternal) && feedAgeSec <= 900;
          if (
            isLiveSignal &&
            isFocus &&
            enriched.grade !== 'BLOCKED' &&
            meetsMinGrade(enriched.grade, minGrade) &&
            meetsScore &&
            !hasRecentSameDirectionDelivery(enriched)
          ) {
            pendingExternalDispatches.push(enriched);
          } else if (
            isLiveSignal &&
            isFocus &&
            enriched.grade === 'BLOCKED' &&
            rawCfg.alerts?.discord?.sessionWebhookUrl &&
            rawCfg.alerts?.discord?.autoSessionAlerts !== false
          ) {
            pendingBlockedAlerts.push(enriched);
          }
        }
      }

      if (bars.length > 0) {
        const resolvedChanges = signalTracker.evaluateAssetBars(asset, bars);
        if (resolvedChanges.length > 0) {
          let dirtyHistory = false;
          for (const chg of resolvedChanges) {
            const match = signalHistory.find((s) => s.id === chg.id);
            if (match) {
              match.outcome = chg.outcome;
              dirtyHistory = true;
              broadcastSse('signal_update', { signal: match });
            }
          }
          if (dirtyHistory) {
            persistSignalHistory();
          }
        }
        primedAssets.add(asset);
      }
    }

    if (newlyEmitted.length > 0) {
      signalHistory = signalHistory.slice(0, MAX_SIGNAL_HISTORY);
      persistSignalHistory();
      pruneChartFiles();
      for (const sig of newlyEmitted) {
        broadcastSse('signal', { signal: sig });
      }
      if (pendingExternalDispatches.length > 0) {
        (async () => {
          for (let i = 0; i < pendingExternalDispatches.length; i += 1) {
            const sig = pendingExternalDispatches[i];
            try {
              await deliverAndRecordSignal(rawCfg, sig, { logTag: 'alert dispatch' });
            } catch (err) {
              console.warn(`[alert dispatch] ${sig.asset} error:`, err?.message || err);
            }
            if (i + 1 < pendingExternalDispatches.length) {
              await new Promise((r) => setTimeout(r, 350));
            }
          }
        })();
      }
      if (pendingBlockedAlerts.length > 0) {
        (async () => {
          for (let i = 0; i < pendingBlockedAlerts.length; i += 1) {
            const sig = pendingBlockedAlerts[i];
            try {
              const imageBuffer = await ensureSignalChartBuffer(sig);
              const payload = formatBlockedSignalAlertPayload(sig, {
                hasImage: Buffer.isBuffer(imageBuffer) && imageBuffer.length > 0,
              });
              const res = await sendDiscordWebhookPayload({
                webhookUrl: rawCfg.alerts.discord.sessionWebhookUrl,
                payload,
                imageBuffer,
                imageFilename: 'signal-chart.png',
                channelKey: 'discord_session',
              });
              sig.delivery = Array.isArray(sig.delivery) ? [...sig.delivery, res] : [res];
              sig.lastDispatchedAt = new Date().toISOString();
              persistSignalHistory();
              broadcastSse('signal_update', { signal: sig });
            } catch (err) {
              console.warn(`[session blocked alert] ${sig.asset} error:`, err?.message || err);
            }
            if (i + 1 < pendingBlockedAlerts.length) {
              await new Promise((r) => setTimeout(r, 350));
            }
          }
        })();
      }
    }

    broadcastSse('snapshot', {
      status: getStatus(),
      quotes,
      signalsCount: signalHistory.length,
    });
  }

  async function pollYahoo() {
    const fetchedAny = { ok: false, errors: [] };
    for (const asset of SUPPORTED_ASSETS) {
      const spec = YAHOO_MAP[asset];
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        spec.symbol
      )}?interval=1m&range=2d`;
      try {
        const res = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0' },
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const result = json?.chart?.result?.[0];
        const tsList = result?.timestamp || [];
        const q = result?.indicators?.quote?.[0] || {};
        const parsedBars = [];
        for (let i = 0; i < tsList.length; i++) {
          const o = q.open?.[i];
          const h = q.high?.[i];
          const l = q.low?.[i];
          const c = q.close?.[i];
          if (o == null || h == null || l == null || c == null) continue;
          parsedBars.push({
            time: Number(tsList[i]),
            open: Number(o),
            high: Number(h),
            low: Number(l),
            close: Number(c),
            volume: Number(q.volume?.[i] || 0),
          });
        }
        if (parsedBars.length > 0) {
          mergeBars(asset, parsedBars);
          updateQuoteFromBars(asset, spec.label);
          fetchedAny.ok = true;
        }
      } catch (err) {
        fetchedAny.errors.push(`${asset}: ${err.message}`);
      }
    }

    statusState = {
      ...statusState,
      provider: 'yahoo_live',
      state: fetchedAny.ok ? 'online' : 'error',
      lastSyncAt: new Date().toISOString(),
      lastError: fetchedAny.errors.length > 0 && !fetchedAny.ok ? fetchedAny.errors.join('; ') : null,
    };
    recomputeAllAnalyses({ emitNewSignals: true });
  }

  async function pollOanda(rawCfg) {
    const token = String(rawCfg?.oanda?.apiToken || '').trim();
    if (!token) {
      statusState = {
        ...statusState,
        provider: 'oanda',
        state: 'waiting_config',
        lastError: 'Chưa nhập OANDA API Token trong Cài đặt kết nối',
      };
      broadcastSse('snapshot', { status: getStatus(), quotes });
      return;
    }

    const base = getOandaBaseUrl(rawCfg.oanda.environment);
    const errors = [];
    let anyOk = false;

    for (const asset of SUPPORTED_ASSETS) {
      const inst = rawCfg.oanda.symbolMap?.[asset];
      if (!inst) continue;
      const count = buffers[asset].length < 100 ? 500 : 12;
      const url = `${base}/v3/instruments/${encodeURIComponent(
        inst
      )}/candles?granularity=M1&count=${count}&price=M`;
      try {
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.timeout(10000),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.errorMessage || `HTTP ${res.status}`);
        const bars = (body.candles || [])
          .filter((c) => c?.mid)
          .map((c) => ({
            time: Math.floor(Date.parse(c.time) / 1000),
            open: Number(c.mid.o),
            high: Number(c.mid.h),
            low: Number(c.mid.l),
            close: Number(c.mid.c),
            volume: Number(c.volume || 0),
          }));
        if (bars.length > 0) {
          mergeBars(asset, bars);
          updateQuoteFromBars(asset, `OANDA (${inst})`);
          anyOk = true;
        }
      } catch (err) {
        errors.push(`${asset}: ${err.message}`);
      }
    }

    statusState = {
      ...statusState,
      provider: 'oanda',
      state: anyOk ? 'online' : 'error',
      lastSyncAt: new Date().toISOString(),
      lastError: errors.length > 0 && !anyOk ? errors.join('; ') : null,
    };
    recomputeAllAnalyses({ emitNewSignals: true });
  }

  function pollSimulator({ forceSignal = false } = {}) {
    simSeedShift += 1;
    const nowSec = Math.floor(Date.now() / 1000);
    for (const asset of SUPPORTED_ASSETS) {
      const bars = buildSimulatedSession({
        asset,
        nowSec,
        barsCount: 480,
        seedShift: simSeedShift,
        forceSignal,
      });
      buffers[asset] = bars;
      updateQuoteFromBars(asset, 'ICT Live Simulator');
    }
    statusState = {
      ...statusState,
      provider: 'simulator',
      state: 'online',
      lastSyncAt: new Date().toISOString(),
      lastError: null,
    };
    recomputeAllAnalyses({ emitNewSignals: true });
  }

  async function runPollCycle() {
    if (pollInFlight) return;
    pollInFlight = true;
    try {
      const cfg = configStore.getRawConfig();
      if (cfg.provider === 'yahoo_live') {
        await pollYahoo();
      } else if (cfg.provider === 'oanda') {
        await pollOanda(cfg);
      } else if (cfg.provider === 'simulator') {
        pollSimulator();
      } else if (cfg.provider === 'mt5') {
        const lastMs = statusState.mt5?.lastIngestAt
          ? Date.parse(statusState.mt5.lastIngestAt)
          : 0;
        const stale = !lastMs || Date.now() - lastMs > 25000;
        statusState = {
          ...statusState,
          provider: 'mt5',
          state: stale ? 'waiting_mt5' : 'online',
          mt5: {
            ...statusState.mt5,
            connected: !stale,
          },
          lastError: stale ? 'Đang chờ MetaTrader 5 EA đẩy dữ liệu M1 sang cổng 3456...' : null,
        };
        broadcastSse('snapshot', { status: getStatus(), quotes });
      }
    } finally {
      pollInFlight = false;
    }
  }

  function resetBuffersForProviderSwitch(nextProvider) {
    for (const asset of SUPPORTED_ASSETS) {
      buffers[asset] = [];
      quotes[asset] = null;
      analysisCache[asset] = null;
    }
    primedAssets.clear();
    statusState.provider = nextProvider;
    statusState.lastError = null;
  }

  function scheduleLoop(immediate = false) {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    const cfg = configStore.getRawConfig();
    const intervalMs =
      cfg.provider === 'simulator'
        ? 3000
        : cfg.provider === 'mt5'
          ? 5000
          : Math.max(5000, Number(cfg.pollIntervalSec || 15) * 1000);
    if (immediate) {
      runPollCycle().catch(() => {});
    }
    pollTimer = setInterval(() => {
      runPollCycle().catch(() => {});
    }, intervalMs);
  }

  let activeProvider = configStore.getRawConfig().provider;
  scheduleLoop(true);

  function reconfigure() {
    const cfg = configStore.getRawConfig();
    if (cfg.provider !== activeProvider) {
      activeProvider = cfg.provider;
      resetBuffersForProviderSwitch(cfg.provider);
    }
    scheduleLoop(true);
  }

  function ingestMt5Payload(payload = {}) {
    if (!payload || typeof payload !== 'object') {
      throw new Error('MT5 payload must be an object');
    }
    const rawCfg = configStore.getRawConfig();
    const symbolsObj = payload.symbols;
    if (!symbolsObj || typeof symbolsObj !== 'object') {
      throw new Error('MT5 payload missing symbols object');
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const seenList = new Set(statusState.mt5?.symbolsSeen || []);
    let barsIngested = 0;

    for (const [brokerSym, entry] of Object.entries(symbolsObj)) {
      if (!entry || typeof entry !== 'object') continue;
      const canonical =
        entry.canonical && SUPPORTED_ASSETS.includes(entry.canonical)
          ? entry.canonical
          : mapMt5Symbol(brokerSym, rawCfg.mt5?.symbolMap);
      if (!canonical) continue;

      seenList.add(`${canonical}:${brokerSym}`);
      const incomingBars = Array.isArray(entry.bars)
        ? entry.bars.filter((b) => Number(b?.time) > 1600000000 && Number(b?.time) <= nowSec + 600)
        : [];
      if (incomingBars.length > 0) {
        mergeBars(canonical, incomingBars);
        barsIngested += incomingBars.length;
      }

      if (buffers[canonical].length > 0) {
        const lastIdx = buffers[canonical].length - 1;
        if (Number.isFinite(Number(entry.bid))) {
          const bid = roundPrice(entry.bid);
          const cur = buffers[canonical][lastIdx];
          cur.close = bid;
          cur.high = roundPrice(Math.max(cur.high, bid));
          cur.low = roundPrice(Math.min(cur.low, bid));
        }
        updateQuoteFromBars(canonical, `MT5 ${payload.broker || 'EA'} (${brokerSym})`, {
          bid: entry.bid,
          ask: entry.ask,
          spread: entry.spread,
        });
      }
    }

    const nowIso = new Date().toISOString();
    statusState = {
      ...statusState,
      provider: rawCfg.provider === 'mt5' ? 'mt5' : rawCfg.provider,
      state: 'online',
      lastSyncAt: nowIso,
      lastError: null,
      mt5: {
        connected: true,
        broker: String(payload.broker || rawCfg.mt5?.brokerPreset || 'MT5').slice(0, 64),
        server: String(payload.server || '').slice(0, 64),
        lastIngestAt: nowIso,
        symbolsSeen: Array.from(seenList),
      },
    };

    recomputeAllAnalyses({ emitNewSignals: true });
    return {
      ok: true,
      barsIngested,
      symbolsSeen: statusState.mt5.symbolsSeen,
      signalsCount: signalHistory.length,
    };
  }

  async function triggerSimulatedSignal(asset = 'US100', direction = 'Buy') {
    const cleanAsset = SUPPORTED_ASSETS.includes(asset) ? asset : 'US100';
    const rawCfg = configStore.getRawConfig();
    const dstMode = typeof getDstMode === 'function' ? getDstMode() : 'summer';

    // Generate synthetic bars containing an authentic Sweep + Engulfing/Cemented pattern anchored near live price
    const nowSec = Math.floor(Date.now() / 1000);
    const liveAnchor = quotes[cleanAsset]?.last || null;
    const simDir = direction === 'Sell' ? 'Sell' : 'Buy';
    const simBars = buildSimulatedSession({
      asset: cleanAsset,
      nowSec,
      barsCount: 720,
      seedShift: liveAnchor ? 1 : Math.floor(Math.random() * 1000) + 1,
      forceSignal: true,
      anchorPrice: liveAnchor,
      direction: simDir,
    });
    const peerAsset = cleanAsset === 'US100' ? 'SP500' : 'US100';
    const peerBars = buildSimulatedSession({
      asset: peerAsset,
      nowSec,
      barsCount: 720,
      seedShift: 1,
      forceSignal: false,
      anchorPrice: quotes[peerAsset]?.last || null,
      direction: simDir,
    });

    const analysis = analyzeMarket({
      asset: cleanAsset,
      m1Bars: simBars,
      peerM1Bars: peerBars,
      timeframe: 'M4',
      dstMode,
      alertConfig: {
        ...rawCfg.alerts,
        ignoreKillzoneForDemo: true,
      },
    });

    const baseSig = analysis.signals[0] || {
      asset: cleanAsset,
      timeframe: 'M4',
      model: 'CR / Magic Model',
      pattern: direction === 'Sell' ? 'Engulfing Sell M4' : 'Cemented Low M4',
      direction,
      time: Math.floor(nowSec / 60) * 60,
      timeLabel: 'Demo',
      entryPrice: simBars[simBars.length - 1].close,
      slPrice: roundPrice(simBars[simBars.length - 1].close - 18),
      tightSlPrice: roundPrice(simBars[simBars.length - 1].close - 11),
      slPoints: 18,
      tp15R: roundPrice(simBars[simBars.length - 1].close + 27),
      tp2R: roundPrice(simBars[simBars.length - 1].close + 36),
      defaultRr: 1.5,
      grade: 'A+',
      confluences: ['Sweep Keylevel H1', 'Engulfing M4', 'SMT Phân Kỳ Tăng'],
      warnings: [],
      smtState: 'bullish',
      sessionLabel: 'New York Live Test',
    };

    const testSig = {
      ...baseSig,
      id: `sig_test_${cleanAsset}_${Date.now()}`,
      isTest: true,
      provider: rawCfg.provider,
      createdAt: new Date().toISOString(),
    };

    signalHistory.unshift(testSig);
    signalHistory = signalHistory.slice(0, MAX_SIGNAL_HISTORY);
    knownSignalIds.add(testSig.id);
    persistSignalHistory();
    pruneChartFiles();

    broadcastSse('signal', { signal: testSig });
    const deliveryResults = await deliverAndRecordSignal(rawCfg, testSig, {
      isTest: true,
      logTag: 'alert sim-dispatch',
      m1BarsOverride: simBars,
    });

    return { ok: true, signal: testSig, deliveryResults };
  }

  function getSnapshot(asset = 'US100', timeframe = 'M4') {
    const cleanAsset = SUPPORTED_ASSETS.includes(asset) ? asset : 'US100';
    const cleanTf = SUPPORTED_TIMEFRAMES.includes(String(timeframe || '').toUpperCase())
      ? String(timeframe).toUpperCase()
      : 'M4';
    const rawCfg = configStore.getRawConfig();
    const dstMode = typeof getDstMode === 'function' ? getDstMode() : 'summer';
    const peerAsset = cleanAsset === 'US100' ? 'SP500' : cleanAsset === 'SP500' ? 'US100' : null;

    const analysis = analyzeMarket({
      asset: cleanAsset,
      m1Bars: buffers[cleanAsset],
      peerM1Bars: peerAsset ? buffers[peerAsset] : [],
      timeframe: cleanTf,
      dstMode,
      alertConfig: rawCfg.alerts,
    });

    return {
      ...analysis,
      quote: quotes[cleanAsset],
      quotes,
      status: getStatus(),
    };
  }

  function getStatus() {
    return {
      ...statusState,
      dstMode: typeof getDstMode === 'function' ? getDstMode() : 'summer',
      barCounts: {
        US100: buffers.US100.length,
        SP500: buffers.SP500.length,
        XAUUSD: buffers.XAUUSD.length,
      },
      quotes,
      signalsCount: signalHistory.length,
    };
  }

  function getSignals() {
    return signalHistory.map((s) => {
      if (!s || s.isTest || s.grade === 'BLOCKED') return s;
      const outcome = signalTracker.getOutcome(s.id);
      return outcome ? { ...s, outcome } : s;
    });
  }

  function getWeeklySummary(opts = {}) {
    return signalTracker.computeWeeklySummary(opts);
  }

  function clearSignals() {
    signalHistory = [];
    persistSignalHistory();
    pruneChartFiles();
    broadcastSse('snapshot', { status: getStatus(), quotes, signalsCount: 0 });
  }

  async function getSignalChartPng(signalId) {
    const sig = signalHistory.find((s) => s.id === signalId);
    if (!sig) return null;
    return ensureSignalChartBuffer(sig);
  }

  async function renderSampleChartPng(sampleSignal) {
    if (!sampleSignal) return null;
    const asset = SUPPORTED_ASSETS.includes(sampleSignal.asset) ? sampleSignal.asset : 'US100';
    const dstMode = typeof getDstMode === 'function' ? getDstMode() : 'summer';
    const rawBars = buffers[asset] || [];
    const lastClose = rawBars.length > 0 ? rawBars[rawBars.length - 1].close : NaN;
    const sampleEntry = Number(sampleSignal.entryPrice);
    const useRealBars =
      rawBars.length >= 24 &&
      Number.isFinite(lastClose) &&
      Number.isFinite(sampleEntry) &&
      Math.abs(lastClose - sampleEntry) <= Math.max(50, sampleEntry * 0.03);
    const anchorSig = useRealBars ? { ...sampleSignal, time: rawBars[rawBars.length - 1].time } : sampleSignal;
    const chartInputs = useRealBars
      ? buildDualTfChartInputs(anchorSig, rawBars, dstMode, { sliceAtSignal: false })
      : {
          candles: [],
          fvgs: [],
          htfTf: resolveHigherTimeframe(sampleSignal.timeframe || 'M4'),
          htfCandles: [],
          htfFvgs: [],
          levels: null,
        };
    return renderSignalChartPng({
      signal: anchorSig,
      ...chartInputs,
      isTest: true,
      fontsDir: resolvedFontsDir,
    });
  }

  async function dispatchSignalById(signalId) {
    const sig = signalHistory.find((s) => s.id === signalId);
    if (!sig) {
      return { ok: false, error: 'Không tìm thấy tín hiệu trong lịch sử' };
    }
    const rawCfg = configStore.getRawConfig();
    const deliveryResults = await deliverAndRecordSignal(rawCfg, sig, {
      isTest: Boolean(sig.isTest),
      logTag: 'alert manual-dispatch',
    });
    if (!Array.isArray(deliveryResults) || deliveryResults.length === 0) {
      return {
        ok: false,
        error: 'Chưa bật kênh Discord hoặc Telegram trong Cấu hình kết nối',
        signal: sig,
        deliveryResults: [],
      };
    }
    return { ok: true, signal: sig, deliveryResults };
  }

  function addSseClient(req, res) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Content-Type-Options': 'nosniff',
    });
    res.write(`event: hello\ndata: ${JSON.stringify({ status: getStatus() })}\n\n`);
    sseClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  }

  function stop() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    for (const res of sseClients) {
      try {
        res.end();
      } catch {
        // ignore
      }
    }
    sseClients.clear();
  }

  return {
    getStatus,
    getSnapshot,
    getSignals,
    getWeeklySummary,
    clearSignals,
    dispatchSignalById,
    getSignalChartPng,
    renderSampleChartPng,
    ingestMt5Payload,
    triggerSimulatedSignal,
    addSseClient,
    reconfigure,
    stop,
  };
}
