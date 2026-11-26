import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ValidationError } from './store.js';

export const BROKER_PRESETS = {
  exness: {
    id: 'exness',
    label: 'Exness MT5',
    symbolMap: { US100: 'USTECm', SP500: 'US500m', XAUUSD: 'XAUUSDm' },
  },
  the5ers: {
    id: 'the5ers',
    label: 'The5ers (Five Percent Online MT5)',
    symbolMap: { US100: 'NAS100', SP500: 'SPX500', XAUUSD: 'XAUUSD' },
  },
  standard: {
    id: 'standard',
    label: 'MT5 Chuẩn / Raw',
    symbolMap: { US100: 'US100', SP500: 'US500', XAUUSD: 'XAUUSD' },
  },
};

export const DISCORD_WEBHOOK_RE =
  /^https:\/\/(?:discord\.com|discordapp\.com|ptb\.discord\.com|canary\.discord\.com)\/api\/webhooks\/\d+\/[A-Za-z0-9._-]+(?:\?.*)?$/i;

const VALID_PROVIDERS = new Set(['yahoo_live', 'mt5', 'oanda', 'simulator']);
const VALID_GRADES = new Set(['A+', 'A', 'B']);
const VALID_ASSETS = new Set(['XAUUSD', 'US100', 'SP500']);
const SAFE_SYMBOL_RE = /^[A-Za-z0-9._#-]{1,32}$/;
const DISCORD_SNOWFLAKE_RE = /^\d{17,22}$/;

export function isValidDiscordWebhookUrl(url) {
  return typeof url === 'string' && DISCORD_WEBHOOK_RE.test(url.trim());
}

export function maskSecret(value) {
  if (!value || typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (trimmed.length <= 6) return '••••••';
  return `••••${trimmed.slice(-4)}`;
}

function isMaskedValue(val) {
  return typeof val === 'string' && val.includes('••••');
}

function writeJsonAtomicSync(filePath, data) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tempPath = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tempPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  fs.renameSync(tempPath, filePath);
}

function defaultMarketConfig() {
  return {
    provider: 'yahoo_live',
    pollIntervalSec: 15,
    mt5: {
      brokerPreset: 'exness',
      bridgeSecret: `mta_${crypto.randomBytes(12).toString('hex')}`,
      symbolMap: { ...BROKER_PRESETS.exness.symbolMap },
    },
    oanda: {
      environment: 'practice',
      apiToken: '',
      accountId: '',
      symbolMap: { US100: 'NAS100_USD', SP500: 'SPX500_USD', XAUUSD: 'XAU_USD' },
    },
    alerts: {
      webSound: true,
      webBrowserNotification: true,
      minGrade: 'A+',
      focusAssets: ['XAUUSD', 'US100'],
      minQualityScore: 80,
      requireKillzone: true,
      enable2030Filter: true,
      enableFvgChainFilter: true,
      enableSlVolatilityFilter: true,
      enableCandleForceFilter: true,
      telegram: {
        enabled: false,
        botToken: '',
        chatId: '',
      },
      discord: {
        enabled: false,
        webhookUrl: '',
        newsWebhookUrl: '',
        summaryWebhookUrl: '',
        aPlusWebhookUrl: '',
        journalWebhookUrl: '',
        sessionWebhookUrl: '',
        autoDailyNews: true,
        autoWeeklyNews: true,
        autoWeeklySummary: true,
        autoAPlus: true,
        autoJournalLog: true,
        autoSessionAlerts: true,
        threadIds: { US100: '', SP500: '', XAUUSD: '' },
      },
    },
    updatedAt: null,
  };
}

function sanitizeSymbolMap(patchMap, existingMap, fieldPrefix) {
  const next = { ...existingMap };
  if (!patchMap || typeof patchMap !== 'object' || Array.isArray(patchMap)) {
    throw new ValidationError(`${fieldPrefix} must be an object`);
  }
  for (const canonical of ['US100', 'SP500', 'XAUUSD']) {
    if (patchMap[canonical] !== undefined) {
      const sym = String(patchMap[canonical] ?? '').trim();
      if (!SAFE_SYMBOL_RE.test(sym)) {
        throw new ValidationError(`${fieldPrefix}.${canonical} contains invalid characters`);
      }
      next[canonical] = sym;
    }
  }
  return next;
}

export function createMarketConfigStore({ dataDir }) {
  const configFile = path.join(dataDir, 'market-config.json');

  function ensureConfig() {
    fs.mkdirSync(dataDir, { recursive: true });
    const defaults = defaultMarketConfig();
    if (!fs.existsSync(configFile)) {
      writeJsonAtomicSync(configFile, defaults);
      return defaults;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(configFile, 'utf8'));
      const merged = {
        ...defaults,
        ...parsed,
        mt5: {
          ...defaults.mt5,
          ...(parsed.mt5 || {}),
          symbolMap: {
            ...defaults.mt5.symbolMap,
            ...(parsed.mt5?.symbolMap || {}),
          },
        },
        oanda: {
          ...defaults.oanda,
          ...(parsed.oanda || {}),
          symbolMap: {
            ...defaults.oanda.symbolMap,
            ...(parsed.oanda?.symbolMap || {}),
          },
        },
        alerts: {
          ...defaults.alerts,
          ...(parsed.alerts || {}),
          focusAssets:
            Array.isArray(parsed.alerts?.focusAssets) && parsed.alerts.focusAssets.length > 0
              ? parsed.alerts.focusAssets
              : [...defaults.alerts.focusAssets],
          minQualityScore: Number.isFinite(Number(parsed.alerts?.minQualityScore))
            ? Number(parsed.alerts.minQualityScore)
            : defaults.alerts.minQualityScore,
          requireKillzone: parsed.alerts?.requireKillzone !== false,
          enableSlVolatilityFilter: parsed.alerts?.enableSlVolatilityFilter !== false,
          enableCandleForceFilter: parsed.alerts?.enableCandleForceFilter !== false,
          telegram: {
            ...defaults.alerts.telegram,
            ...(parsed.alerts?.telegram || {}),
          },
          discord: {
            ...defaults.alerts.discord,
            ...(parsed.alerts?.discord || {}),
            threadIds: {
              ...defaults.alerts.discord.threadIds,
              ...(parsed.alerts?.discord?.threadIds || {}),
            },
          },
        },
      };
      return merged;
    } catch {
      writeJsonAtomicSync(configFile, defaults);
      return defaults;
    }
  }

  function getRawConfig() {
    return structuredClone(ensureConfig());
  }

  function getPublicConfig() {
    const raw = ensureConfig();
    return {
      provider: raw.provider,
      pollIntervalSec: raw.pollIntervalSec,
      mt5: {
        brokerPreset: raw.mt5.brokerPreset,
        bridgeSecret: raw.mt5.bridgeSecret,
        symbolMap: { ...raw.mt5.symbolMap },
      },
      oanda: {
        environment: raw.oanda.environment,
        hasApiToken: Boolean(raw.oanda.apiToken),
        apiTokenMasked: maskSecret(raw.oanda.apiToken),
        accountId: raw.oanda.accountId,
        symbolMap: { ...raw.oanda.symbolMap },
      },
      alerts: {
        webSound: raw.alerts.webSound,
        webBrowserNotification: raw.alerts.webBrowserNotification,
        minGrade: raw.alerts.minGrade,
        focusAssets: [...(raw.alerts.focusAssets || ['XAUUSD', 'US100'])],
        minQualityScore: Number(raw.alerts.minQualityScore ?? 80),
        requireKillzone: raw.alerts.requireKillzone !== false,
        enable2030Filter: raw.alerts.enable2030Filter,
        enableFvgChainFilter: raw.alerts.enableFvgChainFilter,
        enableSlVolatilityFilter: raw.alerts.enableSlVolatilityFilter !== false,
        enableCandleForceFilter: raw.alerts.enableCandleForceFilter !== false,
        telegram: {
          enabled: raw.alerts.telegram.enabled,
          hasBotToken: Boolean(raw.alerts.telegram.botToken),
          botTokenMasked: maskSecret(raw.alerts.telegram.botToken),
          chatId: raw.alerts.telegram.chatId,
        },
        discord: {
          enabled: raw.alerts.discord.enabled,
          hasWebhookUrl: Boolean(raw.alerts.discord.webhookUrl),
          webhookUrlMasked: raw.alerts.discord.webhookUrl
            ? `https://discord.com/api/webhooks/••••${raw.alerts.discord.webhookUrl.slice(-6)}`
            : '',
          hasNewsWebhookUrl: Boolean(raw.alerts.discord.newsWebhookUrl),
          newsWebhookUrlMasked: raw.alerts.discord.newsWebhookUrl
            ? `https://discord.com/api/webhooks/••••${raw.alerts.discord.newsWebhookUrl.slice(-6)}`
            : '',
          hasSummaryWebhookUrl: Boolean(raw.alerts.discord.summaryWebhookUrl),
          summaryWebhookUrlMasked: raw.alerts.discord.summaryWebhookUrl
            ? `https://discord.com/api/webhooks/••••${raw.alerts.discord.summaryWebhookUrl.slice(-6)}`
            : '',
          hasAPlusWebhookUrl: Boolean(raw.alerts.discord.aPlusWebhookUrl),
          aPlusWebhookUrlMasked: raw.alerts.discord.aPlusWebhookUrl
            ? `https://discord.com/api/webhooks/••••${raw.alerts.discord.aPlusWebhookUrl.slice(-6)}`
            : '',
          hasJournalWebhookUrl: Boolean(raw.alerts.discord.journalWebhookUrl),
          journalWebhookUrlMasked: raw.alerts.discord.journalWebhookUrl
            ? `https://discord.com/api/webhooks/••••${raw.alerts.discord.journalWebhookUrl.slice(-6)}`
            : '',
          hasSessionWebhookUrl: Boolean(raw.alerts.discord.sessionWebhookUrl),
          sessionWebhookUrlMasked: raw.alerts.discord.sessionWebhookUrl
            ? `https://discord.com/api/webhooks/••••${raw.alerts.discord.sessionWebhookUrl.slice(-6)}`
            : '',
          autoDailyNews: raw.alerts.discord.autoDailyNews !== false,
          autoWeeklyNews: raw.alerts.discord.autoWeeklyNews !== false,
          autoWeeklySummary: raw.alerts.discord.autoWeeklySummary !== false,
          autoAPlus: raw.alerts.discord.autoAPlus !== false,
          autoJournalLog: raw.alerts.discord.autoJournalLog !== false,
          autoSessionAlerts: raw.alerts.discord.autoSessionAlerts !== false,
          threadIds: { ...raw.alerts.discord.threadIds },
        },
      },
      brokerPresets: BROKER_PRESETS,
      updatedAt: raw.updatedAt,
    };
  }

  function updateConfig(patch = {}) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
      throw new ValidationError('Market config payload must be an object');
    }
    const next = ensureConfig();

    if (patch.provider !== undefined) {
      const p = String(patch.provider).trim();
      if (!VALID_PROVIDERS.has(p)) {
        throw new ValidationError('provider must be yahoo_live, mt5, oanda, or simulator');
      }
      next.provider = p;
    }

    if (patch.pollIntervalSec !== undefined) {
      const sec = Number(patch.pollIntervalSec);
      if (!Number.isFinite(sec) || sec < 5 || sec > 120) {
        throw new ValidationError('pollIntervalSec must be between 5 and 120 seconds');
      }
      next.pollIntervalSec = Math.round(sec);
    }

    if (patch.mt5 !== undefined) {
      if (!patch.mt5 || typeof patch.mt5 !== 'object' || Array.isArray(patch.mt5)) {
        throw new ValidationError('mt5 config must be an object');
      }
      if (patch.mt5.brokerPreset !== undefined) {
        const presetId = String(patch.mt5.brokerPreset).trim();
        if (!BROKER_PRESETS[presetId]) {
          throw new ValidationError('Invalid mt5.brokerPreset');
        }
        next.mt5.brokerPreset = presetId;
      }
      if (patch.mt5.regenerateSecret === true) {
        next.mt5.bridgeSecret = `mta_${crypto.randomBytes(12).toString('hex')}`;
      } else if (patch.mt5.bridgeSecret !== undefined) {
        const tok = String(patch.mt5.bridgeSecret).trim();
        if (tok.length < 8 || tok.length > 128 || /\s/.test(tok)) {
          throw new ValidationError('mt5.bridgeSecret must be 8-128 non-whitespace chars');
        }
        next.mt5.bridgeSecret = tok;
      }
      if (patch.mt5.symbolMap !== undefined) {
        next.mt5.symbolMap = sanitizeSymbolMap(patch.mt5.symbolMap, next.mt5.symbolMap, 'mt5.symbolMap');
      }
    }

    if (patch.oanda !== undefined) {
      if (!patch.oanda || typeof patch.oanda !== 'object' || Array.isArray(patch.oanda)) {
        throw new ValidationError('oanda config must be an object');
      }
      if (patch.oanda.environment !== undefined) {
        if (patch.oanda.environment !== 'practice' && patch.oanda.environment !== 'live') {
          throw new ValidationError('oanda.environment must be practice or live');
        }
        next.oanda.environment = patch.oanda.environment;
      }
      if (patch.oanda.clearApiToken === true) {
        next.oanda.apiToken = '';
      } else if (patch.oanda.apiToken !== undefined) {
        const tok = String(patch.oanda.apiToken).trim();
        if (tok && !isMaskedValue(tok)) {
          if (tok.length < 8 || tok.length > 256 || /\s/.test(tok)) {
            throw new ValidationError('Invalid oanda.apiToken format');
          }
          next.oanda.apiToken = tok;
        }
      }
      if (patch.oanda.accountId !== undefined) {
        next.oanda.accountId = String(patch.oanda.accountId || '').trim().slice(0, 64);
      }
      if (patch.oanda.symbolMap !== undefined) {
        next.oanda.symbolMap = sanitizeSymbolMap(
          patch.oanda.symbolMap,
          next.oanda.symbolMap,
          'oanda.symbolMap'
        );
      }
    }

    if (patch.alerts !== undefined) {
      if (!patch.alerts || typeof patch.alerts !== 'object' || Array.isArray(patch.alerts)) {
        throw new ValidationError('alerts config must be an object');
      }
      const a = patch.alerts;
      if (a.webSound !== undefined) next.alerts.webSound = Boolean(a.webSound);
      if (a.webBrowserNotification !== undefined) {
        next.alerts.webBrowserNotification = Boolean(a.webBrowserNotification);
      }
      if (a.requireKillzone !== undefined) next.alerts.requireKillzone = Boolean(a.requireKillzone);
      if (a.enable2030Filter !== undefined) next.alerts.enable2030Filter = Boolean(a.enable2030Filter);
      if (a.enableFvgChainFilter !== undefined) {
        next.alerts.enableFvgChainFilter = Boolean(a.enableFvgChainFilter);
      }
      if (a.enableSlVolatilityFilter !== undefined) {
        next.alerts.enableSlVolatilityFilter = Boolean(a.enableSlVolatilityFilter);
      }
      if (a.enableCandleForceFilter !== undefined) {
        next.alerts.enableCandleForceFilter = Boolean(a.enableCandleForceFilter);
      }
      if (a.minQualityScore !== undefined) {
        const sc = Math.round(Number(a.minQualityScore));
        if (!Number.isFinite(sc) || sc < 50 || sc > 95) {
          throw new ValidationError('alerts.minQualityScore must be an integer between 50 and 95');
        }
        next.alerts.minQualityScore = sc;
      }
      if (a.focusAssets !== undefined) {
        if (!Array.isArray(a.focusAssets) || a.focusAssets.length === 0) {
          throw new ValidationError('alerts.focusAssets must be a non-empty array');
        }
        const deduped = [];
        for (const item of a.focusAssets) {
          const clean = String(item || '').trim().toUpperCase();
          if (!VALID_ASSETS.has(clean)) {
            throw new ValidationError(`Invalid asset in alerts.focusAssets: ${clean}`);
          }
          if (!deduped.includes(clean)) deduped.push(clean);
        }
        next.alerts.focusAssets = deduped;
      }
      if (a.minGrade !== undefined) {
        const g = String(a.minGrade).trim().toUpperCase();
        if (!VALID_GRADES.has(g)) {
          throw new ValidationError('alerts.minGrade must be A+, A, or B');
        }
        next.alerts.minGrade = g;
      }

      if (a.telegram !== undefined) {
        if (!a.telegram || typeof a.telegram !== 'object' || Array.isArray(a.telegram)) {
          throw new ValidationError('alerts.telegram must be an object');
        }
        if (a.telegram.enabled !== undefined) next.alerts.telegram.enabled = Boolean(a.telegram.enabled);
        if (a.telegram.clearBotToken === true) {
          next.alerts.telegram.botToken = '';
        } else if (a.telegram.botToken !== undefined) {
          const tok = String(a.telegram.botToken).trim();
          if (tok && !isMaskedValue(tok)) {
            if (tok.length < 10 || tok.length > 180 || /\s/.test(tok)) {
              throw new ValidationError('Telegram Bot Token không hợp lệ');
            }
            next.alerts.telegram.botToken = tok;
          }
        }
        if (a.telegram.chatId !== undefined) {
          next.alerts.telegram.chatId = String(a.telegram.chatId || '').trim().slice(0, 64);
        }
      }

      if (a.discord !== undefined) {
        if (!a.discord || typeof a.discord !== 'object' || Array.isArray(a.discord)) {
          throw new ValidationError('alerts.discord must be an object');
        }
        if (a.discord.enabled !== undefined) next.alerts.discord.enabled = Boolean(a.discord.enabled);
        for (const boolKey of [
          'autoDailyNews',
          'autoWeeklyNews',
          'autoWeeklySummary',
          'autoAPlus',
          'autoJournalLog',
          'autoSessionAlerts',
        ]) {
          if (a.discord[boolKey] !== undefined) {
            next.alerts.discord[boolKey] = Boolean(a.discord[boolKey]);
          }
        }
        const webhookSpecs = [
          { field: 'webhookUrl', clearField: 'clearWebhookUrl', label: 'Discord Webhook' },
          { field: 'newsWebhookUrl', clearField: 'clearNewsWebhookUrl', label: 'Discord Webhook #tin-tuc' },
          { field: 'summaryWebhookUrl', clearField: 'clearSummaryWebhookUrl', label: 'Discord Webhook #tong-hop-tuan' },
          { field: 'aPlusWebhookUrl', clearField: 'clearAPlusWebhookUrl', label: 'Discord Webhook #tin-hieu-a-plus' },
          { field: 'journalWebhookUrl', clearField: 'clearJournalWebhookUrl', label: 'Discord Webhook #nhat-ky-lenh' },
          { field: 'sessionWebhookUrl', clearField: 'clearSessionWebhookUrl', label: 'Discord Webhook #canh-bao-phien' },
        ];
        for (const spec of webhookSpecs) {
          if (a.discord[spec.clearField] === true) {
            next.alerts.discord[spec.field] = '';
          } else if (a.discord[spec.field] !== undefined) {
            const url = String(a.discord[spec.field]).trim();
            if (url && !isMaskedValue(url)) {
              if (!isValidDiscordWebhookUrl(url)) {
                throw new ValidationError(
                  `${spec.label} phải là URL hợp lệ dạng https://discord.com/api/webhooks/...`
                );
              }
              next.alerts.discord[spec.field] = url;
            }
          }
        }
        if (a.discord.threadIds !== undefined) {
          if (!a.discord.threadIds || typeof a.discord.threadIds !== 'object' || Array.isArray(a.discord.threadIds)) {
            throw new ValidationError('alerts.discord.threadIds must be an object');
          }
          for (const assetKey of ['US100', 'SP500', 'XAUUSD']) {
            if (a.discord.threadIds[assetKey] !== undefined) {
              const tid = String(a.discord.threadIds[assetKey] ?? '').trim();
              if (tid && !DISCORD_SNOWFLAKE_RE.test(tid)) {
                throw new ValidationError('Discord Thread ID không hợp lệ (chỉ gồm 17–22 chữ số)');
              }
              next.alerts.discord.threadIds[assetKey] = tid;
            }
          }
        }
      }
    }

    next.updatedAt = new Date().toISOString();
    writeJsonAtomicSync(configFile, next);
    return getPublicConfig();
  }

  return {
    getRawConfig,
    getPublicConfig,
    updateConfig,
  };
}
