import crypto from 'node:crypto';
import https from 'node:https';
import { isValidDiscordWebhookUrl } from './market-config.js';
import { buildSignalRationale } from './chart-snapshot.js';
import { formatAssetDisplayName } from './ict-engine.js';

const TELEGRAM_TOKEN_RE = /^\d+:[A-Za-z0-9_-]{20,120}$/;

function sendHttpsRequestIpv4({ hostname, reqPath, contentType, bodyBuffer, timeoutMs = 15000 }) {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname,
        port: 443,
        path: reqPath,
        method: 'POST',
        family: 4,
        timeout: timeoutMs,
        headers: {
          'Content-Type': contentType,
          'Content-Length': bodyBuffer.length,
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let json = null;
          try {
            json = JSON.parse(text);
          } catch {
            json = null;
          }
          resolve({ status: res.statusCode || 0, text, json });
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error(`Timeout sau ${Math.round(timeoutMs / 1000)}s`));
    });
    req.on('error', (err) => reject(err));
    req.write(bodyBuffer);
    req.end();
  });
}

function postJsonIpv4(hostname, reqPath, payloadObj, timeoutMs = 15000) {
  const bodyBuffer = Buffer.from(JSON.stringify(payloadObj), 'utf8');
  return sendHttpsRequestIpv4({
    hostname,
    reqPath,
    contentType: 'application/json',
    bodyBuffer,
    timeoutMs,
  });
}

function postMultipartIpv4(hostname, reqPath, { fields = [], files = [] } = {}, timeoutMs = 20000) {
  const boundary = `----MagicTraderBoundary${crypto.randomBytes(12).toString('hex')}`;
  const chunks = [];
  const cleanHeaderAttr = (val) => String(val ?? '').replace(/[\r\n"]/g, '_');

  for (const field of fields) {
    if (!field || !field.name) continue;
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${cleanHeaderAttr(field.name)}"\r\n\r\n${String(
          field.value ?? ''
        )}\r\n`,
        'utf8'
      )
    );
  }

  for (const file of files) {
    if (!file || !file.name || !Buffer.isBuffer(file.data)) continue;
    const filename = cleanHeaderAttr(file.filename || 'signal-chart.png');
    const mime = cleanHeaderAttr(file.contentType || 'application/octet-stream');
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${cleanHeaderAttr(
          file.name
        )}"; filename="${filename}"\r\nContent-Type: ${mime}\r\n\r\n`,
        'utf8'
      )
    );
    chunks.push(file.data);
    chunks.push(Buffer.from('\r\n', 'utf8'));
  }

  chunks.push(Buffer.from(`--${boundary}--\r\n`, 'utf8'));
  const bodyBuffer = Buffer.concat(chunks);

  return sendHttpsRequestIpv4({
    hostname,
    reqPath,
    contentType: `multipart/form-data; boundary=${boundary}`,
    bodyBuffer,
    timeoutMs,
  });
}

function mapTelegramError(status, data, errMsg) {
  const desc = String(data?.description || errMsg || '').trim();
  const retryAfter = data?.parameters?.retry_after;
  if (status === 429 || desc.includes('Too Many Requests')) {
    return `Telegram đang chặn tạm (HTTP 429 Too Many Requests${retryAfter ? `, chờ ${retryAfter}s` : ''}). Bot Token này có thể đang bị dùng chung hoặc gửi quá nhiều request — hãy tạo Bot mới riêng trên @BotFather!`;
  }
  if (status === 401 || /Unauthorized/i.test(desc)) {
    return 'Telegram Bot Token không hợp lệ hoặc đã bị thu hồi (HTTP 401 Unauthorized).';
  }
  if (status === 400 && /chat not found/i.test(desc)) {
    return 'Không tìm thấy Chat ID (400 chat not found). Hãy mở khung chat với Bot trên Telegram và bấm nút Start (/start) ít nhất 1 lần, đồng thời kiểm tra lại dãy số Chat ID.';
  }
  if (status === 403 || /blocked by the user/i.test(desc)) {
    return 'Bot đang bị bạn chặn hoặc chưa mở chat (HTTP 403). Hãy vào Telegram bấm Restart / Unblock bot.';
  }
  if (/Timeout/i.test(desc)) {
    return 'Telegram API phản hồi quá chậm (>15s — có thể do Bot Token bị giới hạn 429 hoặc mạng/ISP chặn api.telegram.org).';
  }
  return desc || `HTTP ${status || 'Network Error'}`;
}

export function formatSignalDateTimeVn(signal) {
  const rawTime = Number(signal?.time);
  const createdMs = Date.parse(signal?.createdAt || '');
  const ms =
    Number.isFinite(rawTime) && rawTime > 0
      ? rawTime * 1000
      : Number.isFinite(createdMs)
        ? createdMs
        : Date.now();
  const shifted = new Date(ms + 7 * 3600 * 1000);
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  const mo = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = shifted.getUTCFullYear();
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${dd}/${mo}/${yyyy} ${hh}:${mm}`;
}

export function formatSignalText(signal, { isTest = false } = {}) {
  const dirIcon = signal.direction === 'Buy' ? '🟢 MUA (BUY)' : '🔴 BÁN (SELL)';
  const prefix = isTest ? '🧪 [TIN THỬ] ' : '🚨 ';
  const assetDisplay = formatAssetDisplayName(signal.asset);
  const dateTimeVn = formatSignalDateTimeVn(signal);
  const rationale = buildSignalRationale(signal).slice(0, 2);
  const scoreMeta =
    signal.qualityScore != null
      ? ` · Điểm A+: ${signal.qualityScore}/100${signal.probabilityLabel ? ` (${signal.probabilityLabel})` : ''}`
      : '';
  const lines = [
    `${prefix}MAGIC TRADER ICT · ${assetDisplay} [${signal.timeframe}] · ${dateTimeVn}`,
    `${dirIcon} · ${signal.pattern} (${signal.model}) · Hạng: ${signal.grade}${scoreMeta}`,
    `⏱ Thời gian VN: ${dateTimeVn}${signal.killzoneLabel ? ` · Killzone: ${signal.killzoneLabel}` : ''}${signal.sessionLabel ? ` · ${signal.sessionLabel}` : ''}`,
    `🎯 Entry: ${signal.entryPrice} | SL: ${signal.slPrice} (${signal.slPoints} pts)`,
    `✂️ Bóp SL (nến xác nhận): ${signal.tightSlPrice}`,
    `✅ TP 1.5R: ${signal.tp15R} | TP 2R: ${signal.tp2R}`,
    `🧩 Hợp lưu: ${(signal.confluences || []).join(', ') || 'Chuẩn mô hình'}`,
    ...(signal.scoreBreakdown
      ? [
          `📊 Trụ cột (100đ): Thanh khoản ${signal.scoreBreakdown.liquidity}/25 · Killzone ${signal.scoreBreakdown.killzone}/20 · Nến ${signal.scoreBreakdown.execution}/20 · HTF ${signal.scoreBreakdown.htfContext}/20 · SMT/SL ${signal.scoreBreakdown.smtAndRisk}/15`,
        ]
      : []),
    `📝 Lý do vào lệnh:`,
    ...rationale.map((r) => `• [${r.tag}] ${r.text}`),
  ];

  if (Array.isArray(signal.warnings) && signal.warnings.length > 0) {
    lines.push(`⚠️ CẢNH BÁO BỘ LỌC: ${signal.warnings.join(' | ')}`);
  }
  return lines.join('\n');
}

export function formatDiscordEmbed(signal, { isTest = false, hasImage = false } = {}) {
  const isBlocked = signal.grade === 'BLOCKED' || (signal.warnings && signal.warnings.length > 0);
  const color = isBlocked ? 0xd97706 : signal.direction === 'Buy' ? 0x059669 : 0xe11d48;
  const titlePrefix = isTest ? '🧪 [TEST] ' : '';
  const dirLabel = signal.direction === 'Buy' ? '🟢 BUY' : '🔴 SELL';
  const assetDisplay = formatAssetDisplayName(signal.asset);
  const dateTimeVn = formatSignalDateTimeVn(signal);
  const rationaleText = buildSignalRationale(signal)
    .slice(0, 3)
    .map((r) => `• **${r.tag}:** ${r.text}`)
    .join('\n')
    .slice(0, 1000);

  const gradeValue = [
    `**${signal.grade}**${signal.qualityScore != null ? ` · **${signal.qualityScore}/100**` : ''}`,
    signal.probabilityLabel ? signal.probabilityLabel : '',
  ]
    .filter(Boolean)
    .join('\n');

  const sessionFieldVal = [
    `${dateTimeVn}${signal.sessionLabel ? ` · ${signal.sessionLabel}` : ''}`,
    signal.killzoneLabel ? `Killzone: **${signal.killzoneLabel}**` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const fields = [
    { name: 'Mẫu hình & Khung', value: `${signal.pattern} (${signal.timeframe})`, inline: true },
    { name: 'Xếp hạng & Xác suất', value: gradeValue, inline: true },
    {
      name: 'Phiên / Killzone VN',
      value: sessionFieldVal,
      inline: true,
    },
    { name: 'Entry', value: `\`${signal.entryPrice}\``, inline: true },
    { name: 'SL (Bóp SL)', value: `\`${signal.slPrice}\` (\`${signal.tightSlPrice}\`) · ${signal.slPoints} pts`, inline: true },
    { name: 'TP Mục Tiêu', value: `1.5R: \`${signal.tp15R}\`\n2.0R: \`${signal.tp2R}\``, inline: true },
    { name: 'Hợp lưu xác nhận', value: (signal.confluences || []).join(' · ') || 'Chuẩn ICT', inline: false },
    ...(signal.scoreBreakdown
      ? [
          {
            name: '📊 Điểm 5 Trụ Cột A+ (Thang 100)',
            value: `Thanh khoản: \`${signal.scoreBreakdown.liquidity}/25\` · Killzone: \`${signal.scoreBreakdown.killzone}/20\` · Lực nến: \`${signal.scoreBreakdown.execution}/20\` · HTF/OP: \`${signal.scoreBreakdown.htfContext}/20\` · SMT/SL: \`${signal.scoreBreakdown.smtAndRisk}/15\``,
            inline: false,
          },
        ]
      : []),
    { name: '📝 Lý do vào lệnh (Dual-TF)', value: rationaleText, inline: false },
  ];

  if (Array.isArray(signal.warnings) && signal.warnings.length > 0) {
    fields.push({
      name: '⚠️ Bộ Lọc Kỷ Luật / Cảnh Báo',
      value: signal.warnings.join('\n'),
      inline: false,
    });
  }

  const embed = {
    title: `${titlePrefix}${dirLabel} ${assetDisplay} [${signal.timeframe}] · ${dateTimeVn} — ${signal.model}`,
    color,
    fields,
    footer: {
      text: 'Magic Trader Academy Command Center · Xác nhận Checklist 6 Bước trước khi vào lệnh',
    },
    timestamp: new Date().toISOString(),
  };

  if (hasImage) {
    embed.image = { url: 'attachment://signal-chart.png' };
  }

  return {
    username: 'Magic Trader ICT Radar',
    embeds: [embed],
  };
}

export async function sendTelegramAlert({
  botToken,
  chatId,
  signal,
  isTest = false,
  imageBuffer = null,
}) {
  const cleanToken = String(botToken || '').trim();
  const cleanChatId = String(chatId || '').trim();
  if (!cleanToken || !cleanChatId) {
    return { channel: 'telegram', ok: false, skipped: true, error: 'Thiếu Bot Token hoặc Chat ID' };
  }
  if (!TELEGRAM_TOKEN_RE.test(cleanToken)) {
    return {
      channel: 'telegram',
      ok: false,
      error: 'Định dạng Bot Token không đúng (phải có dạng 123456789:AAH... không dấu cách).',
    };
  }
  const text = formatSignalText(signal, { isTest });
  const hasImage = Buffer.isBuffer(imageBuffer) && imageBuffer.length > 0;

  try {
    if (hasImage) {
      const photoRes = await postMultipartIpv4(
        'api.telegram.org',
        `/bot${cleanToken}/sendPhoto`,
        {
          fields: [
            { name: 'chat_id', value: cleanChatId },
            { name: 'caption', value: text.slice(0, 1020) },
          ],
          files: [
            {
              name: 'photo',
              filename: 'signal-chart.png',
              contentType: 'image/png',
              data: imageBuffer,
            },
          ],
        },
        20000
      );
      const photoData = photoRes.json || {};
      const desc = String(photoData.description || photoRes.text || '');
      const isRejectedPhoto400 = photoRes.status === 400 && !/chat not found/i.test(desc);
      if (!isRejectedPhoto400) {
        if (photoRes.status >= 200 && photoRes.status < 300 && photoData.ok !== false) {
          return { channel: 'telegram', ok: true };
        }
        return {
          channel: 'telegram',
          ok: false,
          error: mapTelegramError(photoRes.status, photoData, photoRes.text),
        };
      }
    }

    const res = await postJsonIpv4(
      'api.telegram.org',
      `/bot${cleanToken}/sendMessage`,
      {
        chat_id: cleanChatId,
        text,
        disable_web_page_preview: true,
      },
      15000
    );
    const data = res.json || {};
    if (res.status < 200 || res.status >= 300 || data.ok === false) {
      return {
        channel: 'telegram',
        ok: false,
        error: mapTelegramError(res.status, data, res.text),
      };
    }
    return { channel: 'telegram', ok: true };
  } catch (err) {
    return {
      channel: 'telegram',
      ok: false,
      error: mapTelegramError(0, null, err.message),
    };
  }
}

export function buildDiscordWebhookTarget(webhookUrl, threadId = '') {
  const cleanUrl = String(webhookUrl || '').trim();
  const parsed = new URL(cleanUrl);
  const cleanThreadId = String(threadId || '').trim();
  const validThreadId = /^\d{17,22}$/.test(cleanThreadId) ? cleanThreadId : '';
  if (validThreadId) {
    parsed.searchParams.set('thread_id', validThreadId);
  }
  return {
    hostname: parsed.hostname,
    reqPath: `${parsed.pathname}${parsed.search}`,
    threadId: validThreadId,
  };
}

async function sendWithDiscordRetry(target, sendOnce, channelKey = 'discord') {
  let res = await sendOnce();
  if (res.status === 429) {
    const retryAfterSec = Number(res.json?.retry_after);
    const waitMs = Number.isFinite(retryAfterSec)
      ? Math.min(5000, Math.max(500, Math.ceil(retryAfterSec * 1000)))
      : 1000;
    await new Promise((r) => setTimeout(r, waitMs));
    res = await sendOnce();
  }
  if (res.status >= 200 && res.status < 300) {
    return { channel: channelKey, ok: true };
  }
  const errText = String(res.json?.message || res.text || '').trim();
  const baseErr = errText.slice(0, 160) || `HTTP ${res.status || 'Network Error'}`;
  if (res.status === 404 && target.threadId) {
    return {
      channel: channelKey,
      ok: false,
      error: `Không tìm thấy Thread Discord (${target.threadId}) — có thể chủ đề đã bị xóa hoặc không thuộc kênh webhook (${baseErr}).`,
    };
  }
  return {
    channel: channelKey,
    ok: false,
    error: baseErr,
  };
}

export async function sendDiscordWebhookPayload({
  webhookUrl,
  payload,
  threadId = '',
  imageBuffer = null,
  imageFilename = 'signal-chart.png',
  channelKey = 'discord',
}) {
  const cleanUrl = String(webhookUrl || '').trim();
  if (!cleanUrl) {
    return { channel: channelKey, ok: false, skipped: true, error: 'Thiếu Discord Webhook URL' };
  }
  if (!isValidDiscordWebhookUrl(cleanUrl)) {
    return { channel: channelKey, ok: false, error: 'Discord Webhook URL không hợp lệ' };
  }
  try {
    const target = buildDiscordWebhookTarget(cleanUrl, threadId);
    const hasImage = Buffer.isBuffer(imageBuffer) && imageBuffer.length > 0;
    return await sendWithDiscordRetry(
      target,
      () =>
        hasImage
          ? postMultipartIpv4(
              target.hostname,
              target.reqPath,
              {
                fields: [{ name: 'payload_json', value: JSON.stringify(payload) }],
                files: [
                  {
                    name: 'files[0]',
                    filename: imageFilename,
                    contentType: 'image/png',
                    data: imageBuffer,
                  },
                ],
              },
              20000
            )
          : postJsonIpv4(target.hostname, target.reqPath, payload, 15000),
      channelKey
    );
  } catch (err) {
    return { channel: channelKey, ok: false, error: err.message };
  }
}

export async function sendDiscordAlert({
  webhookUrl,
  signal,
  isTest = false,
  imageBuffer = null,
  threadId = '',
  channelKey = 'discord',
}) {
  const hasImage = Buffer.isBuffer(imageBuffer) && imageBuffer.length > 0;
  const payload = formatDiscordEmbed(signal, { isTest, hasImage });
  return sendDiscordWebhookPayload({
    webhookUrl,
    payload,
    threadId,
    imageBuffer,
    imageFilename: 'signal-chart.png',
    channelKey,
  });
}

export function formatJournalTradePayload(trade, { action = 'create', hasImage = false } = {}) {
  const t = trade || {};
  const isBuy = t.direction !== 'Sell';
  const dirIcon = isBuy ? '🟢 BUY' : '🔴 SELL';
  const outcome = t.outcome || 'BE';
  const color = outcome === 'Win' ? 0x059669 : outcome === 'Loss' ? 0xe11d48 : 0x64748b;
  const rVal = Number(t.rMultiple || 0);
  const pnlVal = Number(t.pnlUsd || 0);
  const rStr = `${rVal >= 0 ? '+' : ''}${rVal.toFixed(2).replace(/\.?0+$/, '') || '0'}R`;
  const pnlStr = `${pnlVal >= 0 ? '+' : '-'}$${Math.abs(pnlVal).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
  const actionTag = action === 'update' ? 'CẬP NHẬT NHẬT KÝ' : 'NHẬT KÝ LỆNH MỚI';

  const fields = [
    {
      name: 'Mô hình & Phiên',
      value: `${t.model || 'ICT Setup'} · ${t.session || 'New York'}`,
      inline: true,
    },
    {
      name: 'Kết quả (R / PnL)',
      value: `**${outcome}** · **${rStr}** (${pnlStr})`,
      inline: true,
    },
  ];

  if (t.checklistGrade || Number.isFinite(Number(t.checklistScore))) {
    const scoreTxt =
      Number.isFinite(Number(t.checklistScore)) && t.checklistScore !== null
        ? ` (${t.checklistScore}%)`
        : '';
    fields.push({
      name: 'Checklist',
      value: `Hạng **${t.checklistGrade || 'A'}**${scoreTxt}`,
      inline: true,
    });
  }

  const priceParts = [];
  if (Number.isFinite(Number(t.entryPrice)) && t.entryPrice !== null) {
    priceParts.push(`Entry: \`${t.entryPrice}\``);
  }
  if (Number.isFinite(Number(t.slPrice)) && t.slPrice !== null) {
    priceParts.push(`SL: \`${t.slPrice}\``);
  }
  if (Number.isFinite(Number(t.tpPrice)) && t.tpPrice !== null) {
    priceParts.push(`TP: \`${t.tpPrice}\``);
  }
  if (Number.isFinite(Number(t.exitPrice)) && t.exitPrice !== null) {
    priceParts.push(`Exit: \`${t.exitPrice}\``);
  }
  if (priceParts.length > 0) {
    fields.push({
      name: 'Mức giá khớp & Rủi ro',
      value: `${priceParts.join(' · ')}${t.slPoints ? ` (${t.slPoints} pts · Risk $${t.riskUsd || 0})` : ''}`.slice(
        0,
        1000
      ),
      inline: false,
    });
  }

  if (Array.isArray(t.setupTags) && t.setupTags.length > 0) {
    fields.push({
      name: 'Hợp lưu Setup',
      value: t.setupTags.map((s) => `\`${s}\``).join(' · ').slice(0, 1000),
      inline: false,
    });
  }

  if (Array.isArray(t.mistakeTags) && t.mistakeTags.length > 0) {
    fields.push({
      name: '⚠️ Lỗi kỷ luật cần rút kinh nghiệm',
      value: t.mistakeTags.join(' · ').slice(0, 1000),
      inline: false,
    });
  }

  if (t.notes) {
    fields.push({
      name: '📝 Ghi chú & Bài học sau lệnh',
      value: String(t.notes).trim().slice(0, 960),
      inline: false,
    });
  }

  const embed = {
    title: `📓 [${actionTag}] ${dirIcon} ${t.asset || 'US100'} · ${t.date || ''}${
      t.time ? ` ${t.time}` : ''
    } — ${outcome} (${rStr})`.slice(0, 250),
    color,
    fields,
    footer: {
      text: 'Magic Trader Nhật Ký Lệnh · Đồng bộ tự động từ Nhật Ký Giao Dịch Web',
    },
    timestamp: new Date().toISOString(),
  };

  if (hasImage) {
    embed.image = { url: 'attachment://trade-chart.png' };
  }

  return {
    username: 'Magic Trader Nhật Ký Lệnh',
    embeds: [embed],
  };
}

export async function sendJournalTradeAlert({
  webhookUrl,
  trade,
  action = 'create',
  imageBuffer = null,
}) {
  const hasImage = Buffer.isBuffer(imageBuffer) && imageBuffer.length > 0;
  const payload = formatJournalTradePayload(trade, { action, hasImage });
  return sendDiscordWebhookPayload({
    webhookUrl,
    payload,
    imageBuffer,
    imageFilename: 'trade-chart.png',
    channelKey: 'discord_journal',
  });
}

export function formatBlockedSignalAlertPayload(signal, { hasImage = false } = {}) {
  const s = signal || {};
  const dirLabel = s.direction === 'Buy' ? '🟢 BUY' : '🔴 SELL';
  const dateTimeVn = formatSignalDateTimeVn(s);
  const warnings = Array.isArray(s.warnings) && s.warnings.length > 0 ? s.warnings : ['Tín hiệu vi phạm bộ lọc kỷ luật'];

  const embed = {
    title: `⚠️ [BỘ LỌC KỶ LUẬT CHẶN] ${dirLabel} ${s.asset} [${s.timeframe}] · ${dateTimeVn}`.slice(
      0,
      250
    ),
    color: 0xd97706,
    description:
      'Radar phát hiện mô hình nến nhưng **KHÔNG đẩy tín hiệu vào kênh lệnh** do chạm quy tắc bảo vệ tài khoản:',
    fields: [
      {
        name: '🚫 Lý do bị chặn (ĐỨNG NGOÀI QUAN SÁT)',
        value: warnings.map((w) => `• **${w}**`).join('\n').slice(0, 1000),
        inline: false,
      },
      {
        name: 'Mẫu hình & Phiên',
        value: `${s.pattern || ''} (${s.model || ''}) · ${s.sessionLabel || ''}`.slice(0, 1000),
        inline: true,
      },
      {
        name: 'Vùng giá tham khảo',
        value: `Entry: \`${s.entryPrice}\` · SL: \`${s.slPrice}\``,
        inline: true,
      },
      {
        name: '🛡️ Hành động đúng chuẩn ICT',
        value:
          '• Kiên nhẫn đứng ngoài, không cố bắt dao rơi hoặc vào trước mốc `20:30` khi cây `19H` đã bị quét sớm.',
        inline: false,
      },
    ],
    footer: {
      text: 'Magic Trader Cảnh Báo Phiên · Bộ lọc tự động bảo vệ vốn',
    },
    timestamp: new Date().toISOString(),
  };

  if (hasImage) {
    embed.image = { url: 'attachment://signal-chart.png' };
  }

  return {
    username: 'Magic Trader Cảnh Báo Phiên',
    embeds: [embed],
  };
}

export function formatSessionAlertPayload({
  kind = 'live_status',
  dstMode = 'summer',
  snapshots = {},
  vnClock = {},
} = {}) {
  const isWinter = dstMode === 'winter';
  const dstLabel = isWinter ? 'Giờ Mùa Đông (Lùi 1 tiếng)' : 'Giờ Mùa Hè (Chuẩn)';
  const nyOpenTime = isWinter ? '21:30' : '20:30';
  const opIndexTime = isWinter ? '20:00' : '19:00';
  const opGoldTime = isWinter ? '19:00' : '18:00';

  const metaByKind = {
    asia_prep: {
      title: '🌏 CHUẨN BỊ PHIÊN Á (08:00 – 11:00 VN)',
      color: 0x0284c7,
      desc: 'Thiết lập biên độ tích lũy Asia High / Asia Low để làm thanh khoản mục tiêu cho phiên London & New York.',
    },
    london_open: {
      title: `🏛️ MỞ PHIÊN ÂU / LONDON CR (${isWinter ? '14:00' : '13:00'} VN)`,
      color: 0x2563eb,
      desc: `Theo dõi các nhịp quét Asia High/Low và setup **PM CR Model** khung \`M4\` trong 2 giờ đầu phiên Âu.`,
    },
    ny_cr_prep: {
      title: `🌆 CHUẨN BỊ PHIÊN MỸ & MỐC 7H OP (${opIndexTime} VN)`,
      color: 0x7c3aed,
      desc: `Sắp đóng/mở mốc **7H OP** (Gold \`${opGoldTime}\`, US100/SP500 \`${opIndexTime}\`). Đánh dấu cây nến \`${isWinter ? '20H' : '19H'}\` và tuyệt đối kiểm tra xem có bị quét trước \`${nyOpenTime}\` không.`,
    },
    ny_open_2030: {
      title: `🔔 SẮP MỞ CỬA NEW YORK EQUITY (${nyOpenTime} VN)`,
      color: 0xd97706,
      desc: `Giờ vàng biến động mạnh nhất ngày! Xác nhận lại bộ lọc \`${nyOpenTime}\`, tin tức USD hôm nay và **SMT phân kỳ US100 vs SP500**.`,
    },
    futures_cutoff_0000: {
      title: '⏰ CẢNH BÁO CẮT LỆNH QUỸ FUTURES (00:00 VN)',
      color: 0xe11d48,
      desc: 'Còn 30 phút tới mốc đóng phiên ngày quỹ Futures — chủ động chốt lời/quản trị vị thế để không dính quy tắc giữ lệnh qua ngày.',
    },
    live_status: {
      title: '📡 TRẠNG THÁI PHIÊN & BỘ LỌC ICT HIỆN TẠI',
      color: 0x059669,
      desc: 'Tổng hợp trạng thái Killzone, bộ lọc kỷ luật và các mốc thanh khoản trực tiếp từ ICT Radar.',
    },
  };

  const meta = metaByKind[kind] || metaByKind.live_status;
  const us100Guard = snapshots?.US100?.guardrails || {};
  const us100Lv = snapshots?.US100?.levels || {};
  const xauLv = snapshots?.XAUUSD?.levels || {};
  const spLv = snapshots?.SP500?.levels || {};

  const guardrailLines = [
    `• **Bộ lọc ${nyOpenTime} NY Open:** ${us100Guard.ny2030Message || 'Bình thường'}`,
    `• **SMT (US100 vs SP500):** ${us100Guard.smtMessage || 'Đang đồng bộ nến M5'}`,
    `• **Chuỗi FVG cản:** ${
      us100Guard.fvgChainWarning
        ? `⚠️ Có ${us100Guard.fvgChainCount} FVG ngược hướng trên US100`
        : 'An toàn'
    }`,
  ];

  const levelLines = [];
  if (xauLv.op7h?.price) levelLines.push(`• **XAUUSD OP 7H (${opGoldTime}):** \`${xauLv.op7h.price}\``);
  if (us100Lv.op7h?.price) levelLines.push(`• **US100 OP 7H (${opIndexTime}):** \`${us100Lv.op7h.price}\``);
  if (spLv.op7h?.price) levelLines.push(`• **SP500 OP 7H (${opIndexTime}):** \`${spLv.op7h.price}\``);

  const fields = [
    {
      name: '🕒 Thời gian & Chế độ DST',
      value: `Giờ VN: \`${vnClock?.weekdayLabel || ''} ${vnClock?.dateDisplay || ''} ${vnClock?.timeVn || ''}\`\nChế độ: **${dstLabel}**`,
      inline: false,
    },
    {
      name: '🛡️ Trạng thái Bộ Lọc Kỷ Luật',
      value: guardrailLines.join('\n').slice(0, 1000),
      inline: false,
    },
  ];

  if (levelLines.length > 0) {
    fields.push({
      name: '📍 Mốc Opening Price 7H trực tiếp',
      value: levelLines.join('\n').slice(0, 1000),
      inline: false,
    });
  }

  return {
    username: 'Magic Trader Cảnh Báo Phiên',
    embeds: [
      {
        title: meta.title,
        color: meta.color,
        description: meta.desc,
        fields,
        footer: {
          text: 'Magic Trader Cảnh Báo Phiên · Nhắc giờ Killzone & Bộ Lọc Kỷ Luật',
        },
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

export async function dispatchExternalAlerts(
  rawConfig,
  signal,
  { isTest = false, imageBuffer = null } = {}
) {
  const alerts = rawConfig?.alerts || {};
  const tasks = [];
  if (alerts.telegram?.enabled && alerts.telegram.botToken && alerts.telegram.chatId) {
    tasks.push(
      sendTelegramAlert({
        botToken: alerts.telegram.botToken,
        chatId: alerts.telegram.chatId,
        signal,
        isTest,
        imageBuffer,
      })
    );
  }
  const assetKey = String(signal?.asset || '').toUpperCase();
  const focusAssets =
    Array.isArray(alerts.focusAssets) && alerts.focusAssets.length > 0
      ? alerts.focusAssets.map((a) => String(a).toUpperCase())
      : ['XAUUSD', 'US100'];
  const minQualityScore = Number.isFinite(Number(alerts.minQualityScore))
    ? Number(alerts.minQualityScore)
    : 80;

  if (alerts.discord?.enabled && alerts.discord.webhookUrl) {
    const threadId = String(alerts.discord?.threadIds?.[assetKey] || '').trim();
    tasks.push(
      sendDiscordAlert({
        webhookUrl: alerts.discord.webhookUrl,
        signal,
        isTest,
        imageBuffer,
        threadId,
        channelKey: 'discord',
      })
    );
  }

  const isCleanAPlus =
    String(signal?.grade || '').toUpperCase() === 'A+' &&
    (!Array.isArray(signal?.warnings) || signal.warnings.length === 0);
  const meetsAPlusFocusAndScore =
    focusAssets.includes(assetKey) &&
    (isTest || signal?.qualityScore == null || Number(signal.qualityScore) >= minQualityScore);

  if (
    alerts.discord?.aPlusWebhookUrl &&
    alerts.discord?.autoAPlus !== false &&
    isCleanAPlus &&
    meetsAPlusFocusAndScore
  ) {
    const hasImage = Buffer.isBuffer(imageBuffer) && imageBuffer.length > 0;
    const aPlusPayload = formatDiscordEmbed(signal, { isTest, hasImage });
    aPlusPayload.username = 'Magic Trader Kèo A+';
    if (aPlusPayload.embeds?.[0]?.title) {
      aPlusPayload.embeds[0].title = `⭐ [KÈO A+] ${aPlusPayload.embeds[0].title}`.slice(0, 250);
    }
    tasks.push(
      sendDiscordWebhookPayload({
        webhookUrl: alerts.discord.aPlusWebhookUrl,
        payload: aPlusPayload,
        imageBuffer,
        imageFilename: 'signal-chart.png',
        channelKey: 'discord_aplus',
      })
    );
  }

  if (tasks.length === 0) return [];
  const settled = await Promise.allSettled(tasks);
  return settled.map((r) => (r.status === 'fulfilled' ? r.value : { ok: false, error: r.reason?.message }));
}
