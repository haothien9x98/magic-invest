import fs from 'node:fs';
import path from 'node:path';

const CALENDAR_THISWEEK_URL = 'https://nfs.faireconomy.media/ff_calendar_thisweek.json';
const CALENDAR_NEXTWEEK_URL = 'https://nfs.faireconomy.media/ff_calendar_nextweek.json';
const CACHE_TTL_MS = 30 * 60 * 1000;
const VN_OFFSET_MS = 7 * 3600 * 1000;

const MAJOR_CURRENCIES = new Set(['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'CHF', 'AUD', 'NZD', 'CNY']);
const WEEKDAY_VI = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const WEEKDAY_SHORT_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const IMPACT_RANK = { High: 3, Holiday: 2, Medium: 1, Low: 0 };

function writeJsonAtomicSync(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, filePath);
}

export function getVnClockParts(ms = Date.now()) {
  const safeMs = Number.isFinite(Number(ms)) ? Number(ms) : Date.now();
  const shifted = new Date(safeMs + VN_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const hour = shifted.getUTCHours();
  const minute = shifted.getUTCMinutes();
  const weekdayIdx = shifted.getUTCDay();

  const mmStr = String(month).padStart(2, '0');
  const ddStr = String(day).padStart(2, '0');
  const hhStr = String(hour).padStart(2, '0');
  const minStr = String(minute).padStart(2, '0');

  // ISO-8601 week key anchored in Vietnam calendar date
  const isoDate = new Date(Date.UTC(year, month - 1, day));
  const dayNum = isoDate.getUTCDay() || 7;
  isoDate.setUTCDate(isoDate.getUTCDate() + 4 - dayNum);
  const isoYear = isoDate.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const weekNo = Math.ceil(((isoDate - yearStart) / 86400000 + 1) / 7);
  const isoWeekKey = `${isoYear}-W${String(weekNo).padStart(2, '0')}`;

  return {
    year,
    month,
    day,
    hour,
    minute,
    weekdayIdx,
    weekdayLabel: WEEKDAY_VI[weekdayIdx],
    weekdayShort: WEEKDAY_SHORT_VI[weekdayIdx],
    dateKey: `${year}-${mmStr}-${ddStr}`,
    dateDisplay: `${ddStr}/${mmStr}/${year}`,
    shortDate: `${ddStr}/${mmStr}`,
    timeVn: `${hhStr}:${minStr}`,
    isoWeekKey,
  };
}

function getVnWeekWindowMs(ms = Date.now(), weekOffset = 0) {
  const vn = getVnClockParts(ms);
  const daySinceMonday = (vn.weekdayIdx + 6) % 7;
  const monMidnightUtcFromShifted = Date.UTC(
    vn.year,
    vn.month - 1,
    vn.day - daySinceMonday + weekOffset * 7,
    0,
    0,
    0,
    0
  );
  const startMs = monMidnightUtcFromShifted - VN_OFFSET_MS;
  const endMs = startMs + 7 * 86400 * 1000 - 1;
  const startParts = getVnClockParts(startMs);
  const endParts = getVnClockParts(endMs);
  return {
    weekKey: startParts.isoWeekKey,
    startMs,
    endMs,
    weekLabel: `${startParts.shortDate} – ${endParts.dateDisplay}`,
  };
}

export function normalizeCalendarEvent(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const timestampMs = Date.parse(raw.date || '');
  if (!Number.isFinite(timestampMs)) return null;

  const title = String(raw.title || '').trim();
  const country = String(raw.country || '').trim().toUpperCase();
  const impact = String(raw.impact || 'Low').trim();
  if (!title || !country) return null;

  const vn = getVnClockParts(timestampMs);
  const forecast = String(raw.forecast || '').trim();
  const previous = String(raw.previous || '').trim();

  return {
    id: `${country}_${timestampMs}_${title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40)}`,
    title,
    country,
    impact,
    impactRank: IMPACT_RANK[impact] ?? 0,
    forecast,
    previous,
    rawDate: String(raw.date || ''),
    timestampMs,
    dateKey: vn.dateKey,
    dateDisplay: vn.dateDisplay,
    shortDate: vn.shortDate,
    timeVn: vn.timeVn,
    weekdayIdx: vn.weekdayIdx,
    weekdayLabel: vn.weekdayLabel,
    isoWeekKey: vn.isoWeekKey,
    isUsd: country === 'USD',
  };
}

export function isImportantEvent(ev) {
  if (!ev) return false;
  if (ev.country === 'USD') {
    return ev.impact === 'High' || ev.impact === 'Medium' || ev.impact === 'Holiday';
  }
  if (MAJOR_CURRENCIES.has(ev.country)) {
    return ev.impact === 'High';
  }
  return false;
}

export function filterImportantEvents(events = []) {
  return (Array.isArray(events) ? events : [])
    .map((item) => (item?.timestampMs ? item : normalizeCalendarEvent(item)))
    .filter((ev) => ev && isImportantEvent(ev))
    .sort((a, b) => a.timestampMs - b.timestampMs || b.impactRank - a.impactRank);
}

async function fetchJsonWithTimeout(url, timeoutMs = 12000) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'MagicTraderAcademy/1.0',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} (${url})`);
  }
  const data = await res.json();
  if (!Array.isArray(data)) {
    throw new Error(`Unexpected calendar payload from ${url}`);
  }
  return data;
}

export async function fetchEconomicNews({ dataDir, forceRefresh = false, nowMs = Date.now() } = {}) {
  const cacheFile = dataDir ? path.join(dataDir, 'news-cache.json') : null;
  let cached = null;

  if (cacheFile && fs.existsSync(cacheFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      if (parsed && Array.isArray(parsed.rawEvents)) {
        cached = parsed;
      }
    } catch {
      cached = null;
    }
  }

  const cacheAgeMs = cached?.fetchedAtMs ? nowMs - Number(cached.fetchedAtMs) : Infinity;
  let rawEvents = cached?.rawEvents || [];
  let fetchedAt = cached?.fetchedAt || null;
  let stale = false;
  let fetchError = null;

  if (forceRefresh || !cached || cacheAgeMs > CACHE_TTL_MS) {
    try {
      const thisWeekRaw = await fetchJsonWithTimeout(CALENDAR_THISWEEK_URL, 12000);
      const vnNow = getVnClockParts(nowMs);
      let combined = [...thisWeekRaw];
      if (vnNow.weekdayIdx === 0 && vnNow.hour >= 12) {
        try {
          const nextWeekRaw = await fetchJsonWithTimeout(CALENDAR_NEXTWEEK_URL, 8000);
          combined = combined.concat(nextWeekRaw);
        } catch {
          // Optional nextweek feed returns 404 before ForexFactory rolls weeks; ignore cleanly
        }
      }
      rawEvents = combined;
      fetchedAt = new Date(nowMs).toISOString();
      if (cacheFile) {
        writeJsonAtomicSync(cacheFile, {
          fetchedAt,
          fetchedAtMs: nowMs,
          rawEvents,
        });
      }
    } catch (err) {
      fetchError = err?.message || String(err);
      if (cached && Array.isArray(cached.rawEvents) && cached.rawEvents.length > 0) {
        rawEvents = cached.rawEvents;
        fetchedAt = cached.fetchedAt;
        stale = true;
      } else {
        throw err;
      }
    }
  }

  const normalizedAll = [];
  const seenIds = new Set();
  for (const item of rawEvents) {
    const ev = normalizeCalendarEvent(item);
    if (!ev || seenIds.has(ev.id)) continue;
    seenIds.add(ev.id);
    normalizedAll.push(ev);
  }
  normalizedAll.sort((a, b) => a.timestampMs - b.timestampMs);

  const important = normalizedAll.filter(isImportantEvent);
  const vnNow = getVnClockParts(nowMs);
  const currentWeekBounds = getVnWeekWindowMs(nowMs, 0);
  const nextWeekBounds = getVnWeekWindowMs(nowMs, 1);

  const isSundayPreview = vnNow.weekdayIdx === 0 && vnNow.hour >= 18;
  const nextWeekEvents = important.filter(
    (ev) => ev.timestampMs >= nextWeekBounds.startMs && ev.timestampMs <= nextWeekBounds.endMs
  );
  const useNextWeek = isSundayPreview && nextWeekEvents.length > 0;
  const activeWeekBounds = useNextWeek ? nextWeekBounds : currentWeekBounds;

  const weeklyEvents = important.filter(
    (ev) => ev.timestampMs >= activeWeekBounds.startMs && ev.timestampMs <= activeWeekBounds.endMs
  );
  const dailyEvents = important.filter((ev) => ev.dateKey === vnNow.dateKey);

  return {
    fetchedAt: fetchedAt || new Date(nowMs).toISOString(),
    stale,
    fetchError,
    vnDateKey: vnNow.dateKey,
    vnDateDisplay: vnNow.dateDisplay,
    vnWeekdayLabel: vnNow.weekdayLabel,
    weekKey: activeWeekBounds.weekKey,
    weekLabel: activeWeekBounds.weekLabel,
    totalRawCount: normalizedAll.length,
    allImportant: important,
    dailyEvents,
    weeklyEvents,
  };
}

function getImpactIcon(ev) {
  if (ev.impact === 'High') return '🔴';
  if (ev.impact === 'Holiday') return '🏦';
  return '🟠';
}

function formatEventBullet(ev, { showDate = false } = {}) {
  const icon = getImpactIcon(ev);
  const timePart =
    ev.impact === 'Holiday'
      ? showDate
        ? `Cả ngày (${ev.shortDate})`
        : 'Cả ngày'
      : showDate
        ? `${ev.shortDate} ${ev.timeVn}`
        : ev.timeVn;
  const stats = [];
  if (ev.forecast) stats.push(`Dự báo: ${ev.forecast}`);
  if (ev.previous) stats.push(`Kỳ trước: ${ev.previous}`);
  const statText = stats.length > 0 ? ` *(${stats.join(' | ')})*` : '';
  return `• ${icon} **${timePart}** · \`${ev.country}\` **${ev.title}**${statText}`;
}

function packLinesWithinLimit(lines, maxChars = 980) {
  if (!Array.isArray(lines) || lines.length === 0) return '';
  const kept = [];
  let len = 0;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const nextLen = len + (kept.length > 0 ? 1 : 0) + line.length;
    if (nextLen > maxChars) {
      const remaining = lines.length - i;
      if (remaining > 0) {
        kept.push(`• *... (+${remaining} tin khác)*`);
      }
      break;
    }
    kept.push(line);
    len = nextLen;
  }
  return kept.join('\n').slice(0, 1020);
}

function trimEmbedToDiscordLimits(embed) {
  const out = { ...embed };
  if (out.title && out.title.length > 250) out.title = `${out.title.slice(0, 247)}...`;
  if (out.description && out.description.length > 3800) {
    out.description = `${out.description.slice(0, 3790)}...`;
  }
  const fields = Array.isArray(out.fields) ? out.fields.slice(0, 25) : [];
  out.fields = fields.map((f) => ({
    name: String(f.name || 'Thông tin').slice(0, 250),
    value: String(f.value || '-').slice(0, 1020),
    inline: Boolean(f.inline),
  }));

  const countTotal = () =>
    (out.title?.length || 0) +
    (out.description?.length || 0) +
    (out.footer?.text?.length || 0) +
    out.fields.reduce((acc, f) => acc + f.name.length + f.value.length, 0);

  while (countTotal() > 5600 && out.fields.length > 1) {
    out.fields.pop();
  }
  return out;
}

export function formatWeeklyNewsPayload(weeklyEvents = [], { weekLabel = '', nowMs = Date.now() } = {}) {
  const events = [...(Array.isArray(weeklyEvents) ? weeklyEvents : [])].sort(
    (a, b) => a.timestampMs - b.timestampMs
  );
  const resolvedLabel = weekLabel || getVnWeekWindowMs(nowMs, 0).weekLabel;
  const highCount = events.filter((e) => e.impact === 'High').length;
  const medUsdCount = events.filter((e) => e.isUsd && e.impact === 'Medium').length;
  const holidayCount = events.filter((e) => e.impact === 'Holiday').length;

  if (events.length === 0) {
    return {
      username: 'Magic Trader Tin Tức',
      embeds: [
        trimEmbedToDiscordLimits({
          title: `📅 LỊCH TIN KINH TẾ QUAN TRỌNG TUẦN (${resolvedLabel})`,
          color: 0x059669,
          description:
            'Tuần này hiện không có tin Đỏ (High) hoặc tin USD Trung Bình/Nghỉ lễ nổi bật trong lịch kinh tế.\n\n• Tiếp tục ưu tiên Killzone chuẩn (`19:00–22:00` Hè / `20:00–23:00` Đông) & xác nhận SMT trước khi vào lệnh.',
          footer: {
            text: 'Magic Trader Tin Tức · Nguồn ForexFactory (Giờ Việt Nam UTC+7)',
          },
          timestamp: new Date(nowMs).toISOString(),
        }),
      ],
    };
  }

  const byDay = new Map();
  for (const ev of events) {
    if (!byDay.has(ev.dateKey)) {
      byDay.set(ev.dateKey, {
        label: `📆 ${ev.weekdayLabel} (${ev.shortDate})`,
        items: [],
      });
    }
    byDay.get(ev.dateKey).items.push(ev);
  }

  const fields = [];
  for (const group of byDay.values()) {
    const lines = group.items.map((ev) => formatEventBullet(ev, { showDate: false }));
    fields.push({
      name: group.label,
      value: packLinesWithinLimit(lines, 960),
      inline: false,
    });
  }

  fields.push({
    name: '🛡️ Nguyên tắc ICT & Kỷ luật tin tức (KN #11)',
    value: [
      '• **Nến tin tức (News Candle):** Đỉnh & đáy cây nến ra tin đều là vùng **Liquidity** — tuyệt đối không đuổi lệnh giữa nến tin.',
      '• **Trước tin đỏ USD 5–15 phút:** Hạn chế mở lệnh mới trên `US100`, `SP500`, `XAUUSD`; nếu đã có lệnh lãi tốt, dời SL hoặc giảm rủi ro.',
      '• **Ngày Nghỉ Lễ USD (`🏦`):** Thanh khoản New York mỏng — ưu tiên đánh ngắn hoặc đứng ngoài chờ phiên sạch.',
    ].join('\n'),
    inline: false,
  });

  const hasRedUsd = events.some((e) => e.isUsd && e.impact === 'High');
  const embed = trimEmbedToDiscordLimits({
    title: `📅 LỊCH TIN KINH TẾ QUAN TRỌNG TUẦN (${resolvedLabel})`,
    color: hasRedUsd ? 0xe11d48 : 0xd97706,
    description: [
      `**Tổng quan tuần (giờ Việt Nam UTC+7):**`,
      `• 🔴 Tin mạnh (High): **${highCount}** · 🟠 Tin USD vừa (Medium): **${medUsdCount}**${
        holidayCount > 0 ? ` · 🏦 Nghỉ lễ USD: **${holidayCount}**` : ''
      }`,
      `• Bộ lọc ưu tiên toàn bộ tin \`USD\` ảnh hưởng trực tiếp \`US100\`, \`SP500\`, \`XAUUSD\` + tin Đỏ các đồng tiền chính.`,
    ].join('\n'),
    fields,
    footer: {
      text: 'Magic Trader Tin Tức · Cập nhật tự động đầu tuần (Giờ VN UTC+7)',
    },
    timestamp: new Date(nowMs).toISOString(),
  });

  return {
    username: 'Magic Trader Tin Tức',
    embeds: [embed],
  };
}

export function formatDailyNewsPayload(dailyEvents = [], { vnDateKey = '', nowMs = Date.now() } = {}) {
  const events = [...(Array.isArray(dailyEvents) ? dailyEvents : [])].sort(
    (a, b) => a.timestampMs - b.timestampMs
  );
  const vnNow = getVnClockParts(nowMs);
  const dateDisplay = events[0]?.dateDisplay || vnNow.dateDisplay;
  const weekdayLabel = events[0]?.weekdayLabel || vnNow.weekdayLabel;

  const usdEvents = events.filter((e) => e.isUsd);
  const globalHighEvents = events.filter((e) => !e.isUsd && e.impact === 'High');
  const hasUsdHigh = usdEvents.some((e) => e.impact === 'High');
  const hasUsdHoliday = usdEvents.some((e) => e.impact === 'Holiday');

  const color = hasUsdHigh ? 0xe11d48 : events.length > 0 ? 0xd97706 : 0x059669;

  if (events.length === 0) {
    return {
      username: 'Magic Trader Tin Tức',
      embeds: [
        trimEmbedToDiscordLimits({
          title: `🌅 TIN TỨC QUAN TRỌNG HÔM NAY · ${weekdayLabel} ${dateDisplay}`,
          color: 0x059669,
          description: [
            `✅ **Hôm nay (${vnDateKey || vnNow.dateKey}) không có tin kinh tế mạnh (Red/USD Medium/Holiday).**`,
            '',
            '• Đường giá thuận lợi giao dịch kỹ thuật theo cấu trúc phiên Á → Âu → Mỹ.',
            '• Vẫn tuân thủ **Checklist 6 Bước**, xác nhận Sweep Keylevel + Engulfing/Cemented M4 + SMT.',
          ].join('\n'),
          footer: {
            text: 'Magic Trader Tin Tức · Điểm tin sáng 07:00 VN (UTC+7)',
          },
          timestamp: new Date(nowMs).toISOString(),
        }),
      ],
    };
  }

  const fields = [];
  if (usdEvents.length > 0) {
    fields.push({
      name: '🇺🇸 Tin USD trọng tâm (US100 · SP500 · XAUUSD)',
      value: packLinesWithinLimit(
        usdEvents.map((ev) => formatEventBullet(ev, { showDate: false })),
        980
      ),
      inline: false,
    });
  }

  if (globalHighEvents.length > 0) {
    fields.push({
      name: '🌍 Tin mạnh quốc tế (High Impact)',
      value: packLinesWithinLimit(
        globalHighEvents.map((ev) => formatEventBullet(ev, { showDate: false })),
        980
      ),
      inline: false,
    });
  }

  const dangerTimes = usdEvents.filter((e) => e.impact !== 'Holiday').map((e) => `\`${e.timeVn}\``);
  const ruleLines = [];
  if (hasUsdHigh) {
    ruleLines.push(
      `• 🚨 **CẢNH BÁO TIN ĐỎ USD:** Tuyệt đối không vào lệnh mới trước giờ tin (**${dangerTimes.join(', ')}**) khoảng 10–15 phút.`
    );
  } else if (dangerTimes.length > 0) {
    ruleLines.push(
      `• ⚠️ **Khung giờ chú ý USD:** Theo dõi biến động quét thanh khoản quanh **${dangerTimes.join(', ')}** VN.`
    );
  }
  if (hasUsdHoliday) {
    ruleLines.push(
      '• 🏦 **Nghỉ lễ Hoa Kỳ (US Bank Holiday):** Phiên Mỹ có thể đi ngang/giật spread — giảm khối lượng hoặc bỏ qua setup yếu.'
    );
  }
  ruleLines.push(
    '• 📌 **KN #11:** Sau khi tin ra, chờ đóng nến xác nhận hướng thật trước khi tìm Setup ICT.'
  );

  fields.push({
    name: '🛡️ Hành động kỷ luật hôm nay',
    value: packLinesWithinLimit(ruleLines, 980),
    inline: false,
  });

  return {
    username: 'Magic Trader Tin Tức',
    embeds: [
      trimEmbedToDiscordLimits({
        title: `🌅 TIN TỨC QUAN TRỌNG HÔM NAY · ${weekdayLabel} ${dateDisplay}`,
        color,
        description: `Tổng cộng **${events.length}** sự kiện đáng chú ý hôm nay (đã quy đổi sang **giờ Việt Nam UTC+7**):`,
        fields,
        footer: {
          text: 'Magic Trader Tin Tức · Điểm tin sáng 07:00 VN (UTC+7)',
        },
        timestamp: new Date(nowMs).toISOString(),
      }),
    ],
  };
}
