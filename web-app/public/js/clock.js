/**
 * Live Session / DST Killzone Clock & Tổng Quan Dashboard (#view-dashboard)
 * Covers Vietnam UTC+7 & America/New_York live clocks, Summer/Winter DST shift,
 * 20:30 / 21:30 NY Open Gate filter, 00:00 Futures cutoff, KN #4 Max 2 Trades/Day,
 * Mentor Baseline vs. User Analytics KPI comparison, and Survival Rules.
 */

const TIMELINE_START_MIN = 5 * 60; // 05:00 UTC+7
const TIMELINE_SPAN_MIN = 21 * 60; // 05:00 -> 02:00 (+1 day)

const SURVIVAL_RULES = [
  {
    num: '01',
    title: 'Bỏ lệnh khi SL quá dài',
    detail:
      'Thà bỏ lỡ một kèo thắng có khoảng dừng lỗ quá rộng còn hơn phá vỡ R:R chuẩn và chịu sụt giảm vốn nặng khi sai.',
  },
  {
    num: '02',
    title: 'Tránh chuỗi FVG ngược chiều',
    detail:
      'Không bắt đỉnh/đáy chống lại sóng dựng đứng đang mở chuỗi FVG liên tiếp hoặc vùng inducement + FVG cản (Bài 8 & BT #2 T5).',
  },
  {
    num: '03',
    title: 'Chấp nhận SL là chi phí kinh doanh',
    detail:
      'Mọi mô hình xác suất cao đều có ngày dính 2 SL. Tuyệt đối không gỡ lệnh, gồng lỗ hay nhồi lot trả thù thị trường.',
  },
  {
    num: '04',
    title: 'Đúng giờ · Đúng nến · Tối đa 2 lệnh',
    detail:
      'Không vào trước giờ mở NY (20:30 hè / 21:30 đông), không vào khi nến M4/M5 chưa đóng, Lệnh 1 Win → Nghỉ ngay (KN #4).',
  },
];

function getTimeParts(date, timeZone) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZoneName: 'short',
  });
  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      parts[part.type] = part.value;
    }
  }
  const hour = Number(parts.hour === '24' ? '0' : parts.hour);
  const minute = Number(parts.minute);
  const second = Number(parts.second);
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour,
    minute,
    second,
    hhmmss: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`,
    ddmm: `${parts.day}/${parts.month}`,
    zone: parts.timeZoneName || '',
  };
}

function formatCountdown(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function toTimelinePct(minOfDay) {
  const shifted = minOfDay < TIMELINE_START_MIN ? minOfDay + 24 * 60 : minOfDay;
  return ((shifted - TIMELINE_START_MIN) / TIMELINE_SPAN_MIN) * 100;
}

function getSchedule(dstMode) {
  const shift = dstMode === 'winter' ? 60 : 0;
  const nyOpenMin = 20 * 60 + 30 + shift; // 20:30 or 21:30
  const ny19StartMin = 19 * 60 + shift; // 19:00 or 20:00
  const ny19EndMin = 21 * 60 + shift; // 21:00 or 22:00
  const londonStartMin = 13 * 60 + shift; // 13:00 or 14:00
  const londonEndMin = 15 * 60 + shift; // 15:00 or 16:00
  const xauCrtOpMin = 18 * 60 + shift; // 18:00 or 19:00

  const nyOpenLabel = dstMode === 'winter' ? '21:30' : '20:30';
  const nyCrLabel = dstMode === 'winter' ? '20:00 & 21:00' : '19:00 & 20:00';
  const londonCrLabel = dstMode === 'winter' ? '14:00 & 15:00' : '13:00 & 14:00';
  const xauOpLabel = dstMode === 'winter' ? '19:00' : '18:00';
  const us100OpLabel = dstMode === 'winter' ? '20:00' : '19:00';

  const slots = [
    {
      id: 'asia-cr',
      cls: 'slot-asia',
      title: '6H–7H AM CR',
      hours: '06:00 – 08:00 (Cố định)',
      model: '6H - 7H AM CR Model',
      frames: 'H1 → M4 · TP 1.5R',
      startMin: 6 * 60,
      endMin: 8 * 60,
      checklistMode: 'cr-model',
    },
    {
      id: 'magic-lines-asia',
      cls: 'slot-magic',
      title: 'Magic Lines Á',
      hours: '11:00 – 13:00 (Cố định)',
      model: 'Magic Lines Strategy',
      frames: 'H1 (11h, 12h) → M5',
      startMin: 11 * 60,
      endMin: 13 * 60,
      checklistMode: 'cr-model',
    },
    {
      id: 'london-cr',
      cls: 'slot-london',
      title: dstMode === 'winter' ? '14–15H LDN CR' : '13–14H LDN CR',
      hours: `${londonCrLabel} VN`,
      model: '13H - 14H PM CR Model',
      frames: 'H1 → M4 (iFVG/Engulfing) · TP 1.5R',
      startMin: londonStartMin,
      endMin: londonEndMin,
      checklistMode: 'cr-model',
    },
    {
      id: 'ny-cr',
      cls: 'slot-ny',
      title: dstMode === 'winter' ? '20–21H NY CR' : '19–20H NY CR',
      hours: `${nyCrLabel} (Gate ${nyOpenLabel})`,
      model: '19H - 20H PM CR Model',
      frames: 'H1 → M4 (90% NAS/SP500) · TP 1.5R',
      startMin: ny19StartMin,
      endMin: ny19EndMin,
      checklistMode: 'cr-model',
    },
    {
      id: 'crt-7h',
      cls: 'slot-crt',
      title: `7H CRT (${xauOpLabel} XAU · ${us100OpLabel} US100)`,
      hours: `OP ${xauOpLabel}/${us100OpLabel} → Cắt 00:00`,
      model: '7H CRT Swing Trade',
      frames: '7H → M5 · Risk $500 · TP 2R',
      startMin: xauCrtOpMin,
      endMin: 24 * 60,
      checklistMode: '7h-crt',
    },
  ];

  return {
    dstMode,
    shift,
    nyOpenMin,
    ny19StartMin,
    ny19EndMin,
    londonStartMin,
    londonEndMin,
    xauCrtOpMin,
    nyOpenLabel,
    nyCrLabel,
    londonCrLabel,
    xauOpLabel,
    us100OpLabel,
    slots,
  };
}

function evaluateLiveState(vnParts, schedule) {
  const nowSec = vnParts.hour * 3600 + vnParts.minute * 60 + vnParts.second;
  const nowMin = vnParts.hour * 60 + vnParts.minute;
  const nyOpenSec = schedule.nyOpenMin * 60;
  const cutoffSec = 24 * 3600;
  const preOpenStartMin = schedule.ny19StartMin; // 19:00 or 20:00
  const preOpenEndMin = schedule.nyOpenMin; // 20:30 or 21:30

  // Determine Active Session Pill
  let sessionText = 'Ngoài Giờ Phiên Chính';
  let sessionTone = 'neutral';
  let activeSlotId = null;

  if (nowMin >= 6 * 60 && nowMin < 8 * 60) {
    sessionText = 'Asia 6H–7H AM CR Model';
    sessionTone = 'cyan';
    activeSlotId = 'asia-cr';
  } else if (nowMin >= 8 * 60 && nowMin < 11 * 60) {
    sessionText = 'Asia Range (07:00–12:00)';
    sessionTone = 'neutral';
  } else if (nowMin >= 11 * 60 && nowMin < 13 * 60) {
    sessionText = 'Magic Lines Á (11H–12H)';
    sessionTone = 'cyan';
    activeSlotId = 'magic-lines-asia';
  } else if (nowMin >= schedule.londonStartMin && nowMin < schedule.londonEndMin) {
    sessionText =
      schedule.dstMode === 'winter' ? 'London 14H–15H CR Model' : 'London 13H–14H CR Model';
    sessionTone = 'amber';
    activeSlotId = 'london-cr';
  } else if (nowMin >= schedule.xauCrtOpMin && nowMin < preOpenStartMin) {
    sessionText = `Pre-NY · 7H CRT XAU OP (${schedule.xauOpLabel})`;
    sessionTone = 'amber';
    activeSlotId = 'crt-7h';
  } else if (nowMin >= preOpenStartMin && nowMin < preOpenEndMin) {
    sessionText =
      schedule.dstMode === 'winter'
        ? '20H NY CR — CHỜ GATE 21:30'
        : '19H NY CR — CHỜ GATE 20:30';
    sessionTone = 'rose';
    activeSlotId = 'ny-cr';
  } else if (nowMin >= preOpenEndMin && nowMin < 24 * 60) {
    sessionText = `NY Open Killzone (>${schedule.nyOpenLabel})`;
    sessionTone = 'emerald';
    activeSlotId = 'ny-cr';
  } else if (nowMin >= 0 && nowMin < 2 * 60) {
    sessionText = 'Sau 00:00 Cutoff (Chỉ CFD giữ BE)';
    sessionTone = 'neutral';
  }

  // Determine 20:30 / 21:30 Gate Countdown & Status Alert
  let gateCountdownText = '';
  let gateTone = 'amber';
  let alertLevel = 'info';
  let alertTitle = '';
  let alertDesc = '';

  if (nowSec < nyOpenSec) {
    gateCountdownText = `Còn ${formatCountdown(nyOpenSec - nowSec)}`;
    if (nowMin >= preOpenStartMin) {
      gateTone = 'rose';
      alertLevel = 'warning';
      alertTitle = `CẢNH BÁO BỘ LỌC ${schedule.nyOpenLabel} NY OPEN — KHÔNG ENTRY SỚM`;
      alertDesc =
        `Đang ở khung nến ${schedule.dstMode === 'winter' ? '20:00' : '19:00'} TRƯỚC giờ mở cửa chứng khoán Mỹ (${schedule.nyOpenLabel}). ` +
        `Nếu giá quét đỉnh/đáy cây nến này ngay lúc này → BỎ CÂY ${schedule.dstMode === 'winter' ? '20H' : '19H'}, CHỜ CÂY ${schedule.dstMode === 'winter' ? '21H' : '20H'} (hoặc chờ sau ${schedule.nyOpenLabel} vòng lại sweep lần 2 theo KN #5).`;
    } else {
      gateTone = 'amber';
      alertLevel = 'info';
      alertTitle = `CHUẨN BỊ THANH KHOẢN TRƯỚC PHIÊN MỸ (${schedule.nyOpenLabel} NY OPEN)`;
      alertDesc =
        `Đánh dấu Asia High/Low (07:00–12:00), London High/Low và Pre-NY High/Low trên Indice Liquidity. ` +
        `Với CR Model phiên Mỹ, chỉ entry sau mốc ${schedule.nyOpenLabel} (cây ${schedule.dstMode === 'winter' ? '20H' : '19H'} quét trước ${schedule.nyOpenLabel} phải bỏ qua).`;
    }
  } else {
    gateTone = 'emerald';
    gateCountdownText = 'ĐÃ MỞ CỬA NY';
    alertLevel = 'success';
    alertTitle = `ĐÃ QUA MỐC ${schedule.nyOpenLabel} NY OPEN — AN TOÀN TÌM SETUP NY`;
    alertDesc =
      `Thị trường chứng khoán Mỹ đã mở cửa. Hợp lệ giao dịch 19H–20H CR Model (${schedule.nyCrLabel}), NY Indices Liquidity và 7H CRT Swing Trade (M5). ` +
      `Luôn kiểm tra chuỗi FVG ngược hướng & đóng nến M4/M5 hoàn chỉnh trước khi bấm lệnh.`;
  }

  if (nowMin >= 0 && nowMin < 5 * 60) {
    alertLevel = 'info';
    alertTitle = 'SAU GIỜ CẮT LỆNH FUTURES (00:00 VN) — NGHỈ NGƠI / CHUẨN BỊ NGÀY MỚI';
    alertDesc =
      'Tài khoản quỹ Futures bắt buộc đã đóng lệnh lúc 00:00. Chỉ giữ qua đêm với tài khoản CFD khi đã kéo SL về hòa vốn (BE). Phiên Asia 6H–7H AM CR sẽ bắt đầu lúc 06:00 sáng (giờ cố định quanh năm).';
  }

  const cutoffCountdownText = formatCountdown(cutoffSec - nowSec);

  return {
    nowMin,
    sessionText,
    sessionTone,
    activeSlotId,
    gateCountdownText,
    gateTone,
    cutoffCountdownText,
    alertLevel,
    alertTitle,
    alertDesc,
  };
}

function fmtUsd(val) {
  const num = Number(val) || 0;
  const sign = num > 0 ? '+' : num < 0 ? '-' : '';
  return `${sign}$${Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function fmtR(val) {
  const num = Number(val) || 0;
  const sign = num > 0 ? '+' : '';
  return `${sign}${num.toFixed(2)}R`;
}

export function initClock(container, ctx) {
  let mentorAnalytics = null;
  let myAnalytics = null;
  let allAnalytics = null;
  let analyticsLoadedOnce = false;
  let analyticsLoadError = false;
  let lastRenderedDst = null;
  let timerId = null;

  // DOM References in Topbar
  const elVnTime = document.getElementById('clock-vn-time');
  const elVnDate = document.getElementById('clock-vn-date');
  const elNyTime = document.getElementById('clock-ny-time');
  const elNyZone = document.getElementById('clock-ny-zone');
  const elDstBtn = document.getElementById('dst-toggle-btn');
  const elDstLabel = document.getElementById('dst-toggle-label');
  const elSessionPill = document.getElementById('active-session-pill');
  const elSessionText = document.getElementById('active-session-text');
  const elNyGateBadge = document.getElementById('ny-gate-badge');
  const elNyGateLabel = document.getElementById('ny-gate-label');
  const elNyGateCountdown = document.getElementById('ny-gate-countdown');
  const elCutoffCountdown = document.getElementById('futures-cutoff-countdown');
  const elDisciplineBadge = document.getElementById('discipline-badge');
  const elDisciplineText = document.getElementById('discipline-badge-text');

  function renderDashboardSkeleton() {
    const settings = ctx.getSettings();
    const dstMode = settings.dstMode === 'winter' ? 'winter' : 'summer';
    const schedule = getSchedule(dstMode);
    lastRenderedDst = dstMode;

    const hours = [5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Tổng Quan &amp; Đồng Hồ Phiên ICT</h1>
          <p class="page-subtitle">
            Lịch phiên theo giờ Việt Nam (UTC+7) · Đang áp dụng:
            <strong class="text-amber">${dstMode === 'winter' ? 'Mùa Đông (+1h Âu/Mỹ · Gate 21:30)' : 'Mùa Hè DST (Gate 20:30)'}</strong>
          </p>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary btn-sm" id="dash-btn-diagram-dst" type="button">
            Xem Sơ Đồ Lịch Phiên DST
          </button>
          <button class="btn btn-primary btn-sm" id="dash-btn-checklist" type="button">
            Mở Checklist 6 Bước
          </button>
          <button class="btn btn-success btn-sm" id="dash-btn-new-trade" type="button">
            + Ghi Lệnh Mới
          </button>
        </div>
      </div>

      <div id="dashboard-gate-alert" class="alert alert-info">
        <div>
          <div class="alert-title fw-700" id="dash-alert-title">Đang đồng bộ đồng hồ phiên...</div>
          <div class="text-sm text-secondary" id="dash-alert-desc" style="margin-top:4px;"></div>
        </div>
        <span class="badge badge-cyan mono" id="dash-alert-clock">--:--:--</span>
      </div>

      <!-- 24h ICT Session Timeline -->
      <section class="card panel-accent-cyan" id="dashboard-timeline-card">
        <div class="card-header">
          <h2 class="card-title">Trục Thời Gian Phiên Giao Dịch 21 Giờ (05:00 → 02:00 UTC+7)</h2>
          <div class="flex-center">
            <span class="badge ${dstMode === 'winter' ? 'badge-cyan' : 'badge-amber'}">
              ${dstMode === 'winter' ? 'Chế độ Mùa Đông (+1h Âu/Mỹ)' : 'Chế độ Mùa Hè (DST)'}
            </span>
            <button class="btn btn-secondary btn-sm" id="dash-dst-switch" type="button">
              Đổi sang ${dstMode === 'winter' ? 'Mùa Hè' : 'Mùa Đông'}
            </button>
          </div>
        </div>
        <div class="card-body timeline-card-body">
          <div class="timeline-scroll-wrap">
            <div class="timeline-24h">
              <div class="timeline-hours">
                ${hours
                  .map((h) => {
                    const pct = ((h - 5) / 21) * 100;
                    const label = `${String(h >= 24 ? h - 24 : h).padStart(2, '0')}:00`;
                    return `<span class="timeline-hour-tick" style="left:${pct.toFixed(2)}%">${label}</span>`;
                  })
                  .join('')}
              </div>
              <div class="timeline-track" id="dash-timeline-track">
                ${schedule.slots
                  .map((slot) => {
                    const left = toTimelinePct(slot.startMin);
                    const width = toTimelinePct(slot.endMin) - left;
                    return `
                      <div
                        class="timeline-slot ${slot.cls}"
                        data-slot-id="${slot.id}"
                        data-checklist-mode="${slot.checklistMode}"
                        role="button"
                        tabindex="0"
                        style="left:${left.toFixed(2)}%; width:${width.toFixed(2)}%;"
                        title="${slot.model} (${slot.hours}) — ${slot.frames}"
                      >
                        <span>${slot.title}</span>
                      </div>
                    `;
                  })
                  .join('')}
                <div
                  class="timeline-marker timeline-marker-ny"
                  style="left:${toTimelinePct(schedule.nyOpenMin).toFixed(2)}%;"
                  title="Mốc lọc cứng ${schedule.nyOpenLabel} NY Open"
                >
                  <span class="timeline-marker-label">NY ${schedule.nyOpenLabel}</span>
                </div>
                <div
                  class="timeline-marker timeline-marker-cutoff"
                  style="left:${toTimelinePct(24 * 60).toFixed(2)}%;"
                  title="00:00 Bắt buộc đóng lệnh quỹ Futures"
                >
                  <span class="timeline-marker-label">00:00 Cutoff</span>
                </div>
                <div class="timeline-now-needle" id="dash-now-needle" style="left:0%;"></div>
              </div>
            </div>
          </div>

          <div class="session-cards-grid" id="dash-session-cards">
            ${schedule.slots
              .map(
                (slot) => `
              <div class="session-mini-card" data-slot-card="${slot.id}">
                <div class="flex-between">
                  <strong class="text-sm">${slot.model}</strong>
                  <span class="badge mono">${slot.hours}</span>
                </div>
                <div class="text-xs text-secondary">${slot.frames}</div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- KPI Baseline Comparison & KN #4 Guardrail -->
      <div class="grid-2">
        <section class="card panel-accent-emerald" id="dashboard-kpi-comparison">
          <div class="card-header">
            <h2 class="card-title">Đối Chiếu Hiệu Suất: Mentor Baseline vs. Lệnh Của Tôi</h2>
            <button class="btn btn-ghost btn-sm" id="dash-btn-analytics" type="button">Xem Analytics →</button>
          </div>
          <div class="card-body stack-md" id="dash-kpi-body">
            <div class="skeleton-stack" aria-label="Đang tải dữ liệu thống kê">
              <div class="skeleton skeleton-line lg"></div>
              <div class="skeleton skeleton-line"></div>
              <div class="skeleton skeleton-line"></div>
              <div class="skeleton skeleton-line md"></div>
            </div>
          </div>
        </section>

        <section class="card panel-accent-amber" id="dashboard-guardrail-card">
          <div class="card-header">
            <h2 class="card-title">Kỷ Luật Tối Đa 2 Lệnh / Ngày (KN #4)</h2>
            <span class="badge badge-emerald" id="dash-guardrail-pill">0 / 2 lệnh</span>
          </div>
          <div class="card-body stack-md" id="dash-guardrail-body">
            <div class="skeleton-stack" aria-label="Đang kiểm tra nhật ký hôm nay">
              <div class="skeleton skeleton-card"></div>
              <div class="skeleton skeleton-line md"></div>
            </div>
          </div>
        </section>
      </div>

      <!-- Quick Action Navigation Cards -->
      <section class="quick-action-grid" aria-label="Lối tắt nghiệp vụ">
        <button class="quick-action-card" type="button" data-dash-nav="checklist">
          <div class="flex-between">
            <strong class="text-cyan">1. Checklist 6 Bước</strong>
            <span class="badge badge-cyan">Gate</span>
          </div>
          <span class="text-sm text-secondary">Kiểm tra bộ lọc 20:30/21:30, chuỗi FVG, SMT và chấm điểm A+/NO-TRADE trước khi vào lệnh.</span>
        </button>

        <button class="quick-action-card" type="button" data-dash-nav="calculator">
          <div class="flex-between">
            <strong class="text-amber">2. Tính Lot &amp; Fibo 0.25</strong>
            <span class="badge badge-amber">Risk $500</span>
          </div>
          <span class="text-sm text-secondary">Chia khối lượng US100/SP500/XAUUSD chuẩn 1R, mô phỏng tuần 3W/2L và đo lực nến Fibo 0.25.</span>
        </button>

        <button class="quick-action-card" type="button" data-dash-nav="journal">
          <div class="flex-between">
            <strong class="text-emerald">3. Nhật Ký Giao Dịch</strong>
            <span class="badge badge-win">11 Mentor</span>
          </div>
          <span class="text-sm text-secondary">Ghi chép lệnh kèm ảnh chart, lọc 11 lệnh Backtest US100 + XAUUSD mẫu của Mentor.</span>
        </button>

        <button class="quick-action-card" type="button" id="dash-quick-diagrams">
          <div class="flex-between">
            <strong class="text-violet">4. Playbook &amp; 7 Sơ Đồ</strong>
            <span class="badge badge-violet">28 Tài Liệu</span>
          </div>
          <span class="text-sm text-secondary">Tra cứu toàn bộ Playbook, 86 ảnh biểu đồ kỹ thuật, 7 sơ đồ 1600×900 và lộ trình 21 Drive.</span>
        </button>
      </section>

      <!-- 4 Survival Principles -->
      <section class="card" id="dashboard-principles-card">
        <div class="card-header">
          <h2 class="card-title">4 Nguyên Tắc Kỷ Luật Sống Còn (Magic Trader Playbook)</h2>
          <button class="btn btn-secondary btn-sm" id="dash-btn-diag-07" type="button">
            Mở Sơ Đồ 07: Quản Trị Vốn
          </button>
        </div>
        <div class="card-body">
          <div class="principle-grid">
            ${SURVIVAL_RULES.map(
              (r) => `
              <div class="principle-item">
                <div class="flex-between" style="margin-bottom:4px;">
                  <strong class="text-sm">${r.title}</strong>
                  <span class="badge badge-amber mono">#${r.num}</span>
                </div>
                <div class="text-xs text-secondary">${r.detail}</div>
              </div>
            `
            ).join('')}
          </div>
        </div>
      </section>
    `;

    // Wire Dashboard buttons
    container.querySelector('#dash-btn-diagram-dst')?.addEventListener('click', () => {
      ctx.openLightbox(
        './academy-files/05_Chien_Luoc_va_So_Do_ICT/diagrams/diag_02_lich_phien_giao_dich_dst.png',
        'Sơ đồ 02 — Lịch Phiên Giao Dịch Asia – London – New York & Quy Tắc DST (Giờ VN UTC+7)'
      );
    });

    container.querySelector('#dash-btn-diag-07')?.addEventListener('click', () => {
      ctx.openLightbox(
        './academy-files/05_Chien_Luoc_va_So_Do_ICT/diagrams/diag_07_quan_tri_von_va_checklist_giao_dich.png',
        'Sơ đồ 07 — Bảng Quản Trị Vốn & Checklist 6 Bước Trước Khi Bấm Nút Vào Lệnh'
      );
    });

    container.querySelector('#dash-btn-checklist')?.addEventListener('click', () => {
      ctx.navigateTo('checklist');
    });

    container.querySelector('#dash-btn-new-trade')?.addEventListener('click', () => {
      ctx.openJournalWithPrefill({ openModal: true });
    });

    container.querySelector('#dash-btn-analytics')?.addEventListener('click', () => {
      ctx.navigateTo('analytics');
    });

    container.querySelector('#dash-dst-switch')?.addEventListener('click', async () => {
      const next = ctx.getSettings().dstMode === 'winter' ? 'summer' : 'winter';
      await ctx.saveSettings({ dstMode: next });
      ctx.toast(
        `Đã chuyển sang lịch ${next === 'winter' ? 'Mùa Đông (+1h Âu/Mỹ · Gate 21:30)' : 'Mùa Hè DST (Gate 20:30)'}`,
        'info'
      );
    });

    container.querySelector('#dash-quick-diagrams')?.addEventListener('click', () => {
      ctx.navigateTo('knowledge', { tab: 'diagrams' });
    });

    container.querySelectorAll('[data-dash-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctx.navigateTo(btn.dataset.dashNav);
      });
    });

    container.querySelectorAll('[data-checklist-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        ctx.navigateTo('checklist', { mode: el.dataset.checklistMode });
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          ctx.navigateTo('checklist', { mode: el.dataset.checklistMode });
        }
      });
    });

    renderKpiAndGuardrail();
  }

  function renderKpiAndGuardrail() {
    const kpiBody = container.querySelector('#dash-kpi-body');
    const guardBody = container.querySelector('#dash-guardrail-body');
    const guardPill = container.querySelector('#dash-guardrail-pill');

    if (!analyticsLoadedOnce && !analyticsLoadError) {
      if (kpiBody) {
        kpiBody.innerHTML = `
          <div class="skeleton-stack" aria-label="Đang tải dữ liệu thống kê">
            <div class="skeleton skeleton-line lg"></div>
            <div class="skeleton skeleton-line"></div>
            <div class="skeleton skeleton-line"></div>
            <div class="skeleton skeleton-line md"></div>
          </div>
        `;
      }
      if (guardBody) {
        guardBody.innerHTML = `
          <div class="skeleton-stack" aria-label="Đang kiểm tra nhật ký hôm nay">
            <div class="skeleton skeleton-card"></div>
            <div class="skeleton skeleton-line md"></div>
          </div>
        `;
      }
      return;
    }

    if (analyticsLoadError) {
      if (kpiBody) {
        kpiBody.innerHTML = `
          <div class="error-state" role="alert">
            <div class="error-state-body">
              <div class="error-state-icon" aria-hidden="true">⚠</div>
              <div>
                <div class="error-state-title">Không tải được thống kê hiệu suất</div>
                <div class="error-state-desc">Máy chủ không phản hồi dữ liệu Analytics. Vui lòng kiểm tra kết nối và thử lại.</div>
              </div>
            </div>
            <div class="error-state-actions">
              <button type="button" class="btn btn-secondary btn-sm" id="dash-retry-analytics">Thử lại</button>
            </div>
          </div>
        `;
        kpiBody.querySelector('#dash-retry-analytics')?.addEventListener('click', () => refreshAnalytics());
      }
      if (guardBody) {
        guardBody.innerHTML = `
          <div class="error-state" role="alert">
            <div class="error-state-body">
              <div class="error-state-icon" aria-hidden="true">⚠</div>
              <div>
                <div class="error-state-title">Chưa đồng bộ được trạng thái KN #4 hôm nay</div>
                <div class="error-state-desc">Không thể đếm số lệnh trong ngày từ API nhật ký.</div>
              </div>
            </div>
            <div class="error-state-actions">
              <button type="button" class="btn btn-secondary btn-sm" id="dash-retry-guardrail">Thử lại</button>
            </div>
          </div>
        `;
        guardBody.querySelector('#dash-retry-guardrail')?.addEventListener('click', () => refreshAnalytics());
      }
      if (guardPill) {
        guardPill.className = 'badge badge-danger';
        guardPill.textContent = 'Lỗi đồng bộ';
      }
      return;
    }

    if (kpiBody) {
      const m = mentorAnalytics || {
        totalTrades: 11,
        wins: 8,
        losses: 3,
        winRate: 72.73,
        netPnl: 6300,
        netR: 12.64,
        profitFactor: 5.2,
      };
      const mine = myAnalytics || {
        totalTrades: 0,
        wins: 0,
        losses: 0,
        winRate: 0,
        netPnl: 0,
        netR: 0,
        disciplineRate: 100,
      };

      kpiBody.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Chỉ số</th>
                <th class="num">Mentor Baseline (7H CRT)</th>
                <th class="num">Lệnh Của Tôi</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Số lệnh</td>
                <td class="num fw-600">${m.totalTrades} (${m.wins}W–${m.losses}L)</td>
                <td class="num fw-600">${mine.totalTrades} (${mine.wins}W–${mine.losses}L)</td>
              </tr>
              <tr>
                <td>Win Rate</td>
                <td class="num text-emerald fw-600">${Number(m.winRate || 0).toFixed(1)}%</td>
                <td class="num fw-600">${mine.totalTrades ? `${Number(mine.winRate || 0).toFixed(1)}%` : '—'}</td>
              </tr>
              <tr>
                <td>Net PnL ($)</td>
                <td class="num text-emerald fw-700">${fmtUsd(m.netPnl)}</td>
                <td class="num fw-700 ${mine.netPnl > 0 ? 'text-emerald' : mine.netPnl < 0 ? 'text-rose' : ''}">${fmtUsd(mine.netPnl)}</td>
              </tr>
              <tr>
                <td>Net R</td>
                <td class="num text-cyan fw-700">${fmtR(m.netR)}</td>
                <td class="num fw-700 ${mine.netR > 0 ? 'text-cyan' : mine.netR < 0 ? 'text-rose' : ''}">${fmtR(mine.netR)}</td>
              </tr>
              <tr>
                <td>Tuân thủ Checklist</td>
                <td class="num">100%</td>
                <td class="num">${mine.totalTrades ? `${Number(mine.disciplineRate ?? 100).toFixed(0)}%` : '100%'}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="text-xs text-muted">
          Nguồn Baseline: Backtest #1 US100 (4W–1L, +$3,300, +6.64R) + Backtest #2 XAUUSD (4W–2L, +$3,000, +6.00R).
        </div>
      `;
    }

    if (guardBody && guardPill) {
      const today = (myAnalytics && myAnalytics.todayStatus) ||
        (allAnalytics && allAnalytics.todayStatus) || {
          todayDate: new Date().toISOString().slice(0, 10),
          todayCount: 0,
          maxTradesPerDay: ctx.getSettings().maxTradesPerDay || 2,
          firstTradeOutcome: null,
          canTradeMore: true,
          warning: '',
        };

      const count = Number(today.todayCount) || 0;
      const max = Number(today.maxTradesPerDay) || 2;
      const firstWin = today.firstTradeOutcome === 'Win';
      const locked = !today.canTradeMore || count >= max || firstWin;

      guardPill.textContent = firstWin
        ? `${count}/${max} · L1 WIN → NGHỈ`
        : `${count} / ${max} lệnh (${today.todayDate || 'Hôm nay'})`;
      guardPill.className = `badge ${firstWin ? 'badge-win' : locked ? 'badge-loss' : count === 1 ? 'badge-amber' : 'badge-emerald'}`;

      const slot1Class =
        count >= 1 ? (firstWin ? 'used-win' : 'used-loss') : '';
      const slot2Class =
        count >= 2 ? 'used-loss' : firstWin ? 'locked' : '';

      guardBody.innerHTML = `
        <div class="guardrail-slots">
          <div class="guardrail-slot ${slot1Class}">
            <div>
              <div class="text-xs text-muted">Lệnh #1 Hôm Nay</div>
              <div class="fw-700 text-sm">${count >= 1 ? (today.firstTradeOutcome || 'Đã vào') : 'Sẵn sàng'}</div>
            </div>
            <span class="badge ${count >= 1 ? (firstWin ? 'badge-win' : 'badge-amber') : 'badge-neutral'}">
              ${count >= 1 ? (today.firstTradeOutcome || 'Done') : 'Slot 1'}
            </span>
          </div>
          <div class="guardrail-slot ${slot2Class}">
            <div>
              <div class="text-xs text-muted">Lệnh #2 (Dự phòng)</div>
              <div class="fw-700 text-sm">${
                firstWin
                  ? 'KHÓA — Lệnh 1 đã Win'
                  : count >= 2
                  ? 'Đã dùng hết lượt'
                  : count === 1
                  ? 'Mở (nếu HTF còn nguyên)'
                  : 'Chờ kết quả Lệnh 1'
              }</div>
            </div>
            <span class="badge ${locked ? 'badge-loss' : 'badge-neutral'}">
              ${firstWin ? 'Nghỉ' : count >= 2 ? 'Max' : 'Slot 2'}
            </span>
          </div>
        </div>
        <div class="alert ${firstWin ? 'alert-success' : locked ? 'alert-danger' : 'alert-info'}" style="padding:10px 12px;">
          <div class="text-xs">
            <strong>Trạng thái KN #4:</strong>
            ${
              today.warning ||
              (firstWin
                ? 'Lệnh đầu hôm nay đã WIN — đóng biểu đồ để giữ lợi nhuận!'
                : locked
                ? 'Đã đạt giới hạn 2 lệnh/ngày. Ngưng giao dịch hôm nay!'
                : 'Lệnh 1 Win → Nghỉ ngay. Chỉ được vào Lệnh 2 nếu Lệnh 1 dính SL/BE và cấu trúc HTF còn nguyên vẹn.')
            }
          </div>
        </div>
      `;
    }
  }

  function updateClockTick() {
    const now = new Date();
    const vn = getTimeParts(now, 'Asia/Ho_Chi_Minh');
    const ny = getTimeParts(now, 'America/New_York');
    const settings = ctx.getSettings();
    const dstMode = settings.dstMode === 'winter' ? 'winter' : 'summer';

    if (dstMode !== lastRenderedDst) {
      renderDashboardSkeleton();
    }

    const schedule = getSchedule(dstMode);
    const live = evaluateLiveState(vn, schedule);

    // Update Topbar Clocks & Badges
    if (elVnTime) elVnTime.textContent = vn.hhmmss;
    if (elVnDate) elVnDate.textContent = vn.ddmm;
    if (elNyTime) elNyTime.textContent = ny.hhmmss;
    if (elNyZone) elNyZone.textContent = ny.zone;

    if (elDstBtn) elDstBtn.dataset.dst = dstMode;
    if (elDstLabel) {
      elDstLabel.textContent = dstMode === 'winter' ? 'Mùa Đông (+1h)' : 'Mùa Hè (DST)';
    }

    if (elSessionPill && elSessionText) {
      elSessionPill.className = `status-pill status-pill-${live.sessionTone}`;
      elSessionText.textContent = live.sessionText;
    }

    if (elNyGateBadge && elNyGateLabel && elNyGateCountdown) {
      elNyGateBadge.className = `status-pill status-pill-${live.gateTone}`;
      elNyGateLabel.textContent = `NY Open ${schedule.nyOpenLabel}`;
      elNyGateCountdown.textContent = live.gateCountdownText;
    }

    if (elCutoffCountdown) {
      elCutoffCountdown.textContent = live.cutoffCountdownText;
    }

    // Update Dashboard Live Alert & Needle
    const elAlert = container.querySelector('#dashboard-gate-alert');
    const elAlertTitle = container.querySelector('#dash-alert-title');
    const elAlertDesc = container.querySelector('#dash-alert-desc');
    const elAlertClock = container.querySelector('#dash-alert-clock');
    if (elAlert && elAlertTitle && elAlertDesc) {
      elAlert.className = `alert alert-${live.alertLevel}`;
      elAlertTitle.textContent = live.alertTitle;
      elAlertDesc.textContent = live.alertDesc;
    }
    if (elAlertClock) {
      elAlertClock.textContent = `VN ${vn.hhmmss}`;
    }

    const needle = container.querySelector('#dash-now-needle');
    if (needle) {
      if (vn.hour >= 2 && vn.hour < 5) {
        needle.style.display = 'none';
      } else {
        needle.style.display = 'block';
        const pct = Math.max(0, Math.min(100, toTimelinePct(live.nowMin)));
        needle.style.left = `${pct.toFixed(2)}%`;
      }
    }

    container.querySelectorAll('[data-slot-card]').forEach((card) => {
      card.classList.toggle('active', card.dataset.slotCard === live.activeSlotId);
    });
  }

  function updateDisciplineBadge() {
    if (!elDisciplineBadge || !elDisciplineText) return;
    const today = (myAnalytics && myAnalytics.todayStatus) ||
      (allAnalytics && allAnalytics.todayStatus) || {
        todayCount: 0,
        maxTradesPerDay: ctx.getSettings().maxTradesPerDay || 2,
        firstTradeOutcome: null,
        canTradeMore: true,
      };
    const count = Number(today.todayCount) || 0;
    const max = Number(today.maxTradesPerDay) || 2;
    const firstWin = today.firstTradeOutcome === 'Win';

    if (firstWin) {
      elDisciplineBadge.className = 'status-pill status-pill-emerald';
      elDisciplineText.textContent = `KN #4: ${count}/${max} (L1 WIN · Nghỉ)`;
    } else if (!today.canTradeMore || count >= max) {
      elDisciplineBadge.className = 'status-pill status-pill-rose';
      elDisciplineText.textContent = `KN #4: ${count}/${max} Đạt Giới Hạn`;
    } else if (count === 1) {
      elDisciplineBadge.className = 'status-pill status-pill-amber';
      elDisciplineText.textContent = `KN #4: 1/${max} lệnh`;
    } else {
      elDisciplineBadge.className = 'status-pill status-pill-emerald';
      elDisciplineText.textContent = `KN #4: 0/${max} lệnh`;
    }
  }

  async function refreshAnalytics() {
    if (analyticsLoadError) {
      analyticsLoadedOnce = false;
      analyticsLoadError = false;
      renderKpiAndGuardrail();
    }
    try {
      const [mentorRes, mineRes, allRes] = await Promise.all([
        ctx.api.getAnalytics('mentor-backtest').catch(() => null),
        ctx.api.getAnalytics('mine').catch(() => null),
        ctx.api.getAnalytics('all').catch(() => null),
      ]);
      analyticsLoadedOnce = true;
      if (!mentorRes && !mineRes && !allRes) {
        analyticsLoadError = true;
        renderKpiAndGuardrail();
        return;
      }
      analyticsLoadError = false;
      if (mentorRes) mentorAnalytics = mentorRes;
      if (mineRes) myAnalytics = mineRes;
      if (allRes) allAnalytics = allRes;

      const badgeTrades = document.getElementById('nav-badge-trades');
      if (badgeTrades && allAnalytics && typeof allAnalytics.totalTrades === 'number') {
        badgeTrades.textContent = String(allAnalytics.totalTrades);
      }

      renderKpiAndGuardrail();
      updateDisciplineBadge();
    } catch {
      analyticsLoadedOnce = true;
      analyticsLoadError = true;
      renderKpiAndGuardrail();
    }
  }

  renderDashboardSkeleton();
  updateClockTick();
  refreshAnalytics();

  if (timerId) clearInterval(timerId);
  timerId = setInterval(updateClockTick, 1000);

  ctx.onDataChanged(() => {
    refreshAnalytics();
    updateClockTick();
  });

  return {
    refresh: refreshAnalytics,
    tick: updateClockTick,
    destroy() {
      if (timerId) clearInterval(timerId);
    },
  };
}

export const initClockDashboard = initClock;
