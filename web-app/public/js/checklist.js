/**
 * Interactive Pre-Trade Decision Gate (#view-checklist)
 * Covers 4 ICT models (CR/Magic M4, 7H CRT Swing, CSD & PB, D1 Swing),
 * DST-aware NY Open gate (20:30 summer / 21:30 winter), live KN #4 trade limit check,
 * hard Red Flags, weighted 0-100 Setup Quality Grade, and Prefill bridge to Journal.
 */

const MODEL_MODES = [
  {
    id: 'cr-model',
    label: 'CR Model / Magic Model (M4)',
    journalModel: '19H-20H CR Model',
    defaultSession: 'New York',
    frames: 'H1 → M4',
    tpRule: 'TP cố định 1.5R (hoặc 1R) · Nasdaq ~100 pts (KN #2)',
    diagramUrl: './academy-files/05_Chien_Luoc_va_So_Do_ICT/diagrams/diag_05_luu_do_quyet_dinh_vao_lenh_cr_model.png',
    diagramCaption: 'Sơ đồ 5 — Lưu đồ quyết định vào lệnh CR Model & Magic Model (H1 → M4)',
    extraDiagramUrl: './academy-files/05_Chien_Luoc_va_So_Do_ICT/diagrams/diag_04_so_sanh_engulfing_vs_cemented_m4.png',
    extraDiagramCaption: 'Sơ đồ 4 — So sánh nến xác nhận M4: Engulfing vs. Cemented High/Low',
  },
  {
    id: '7h-crt',
    label: '7H CRT Swing Trade (7H → M5)',
    journalModel: '7H CRT Swing',
    defaultSession: '7H CRT NY',
    frames: '7H → M5',
    tpRule: 'TP cố định 2R · Risk $500 · Cắt 00:00 nếu đánh quỹ Futures',
    diagramUrl: './academy-files/05_Chien_Luoc_va_So_Do_ICT/diagrams/diag_06_quy_trinh_7h_crt_swing_trade.png',
    diagramCaption: 'Sơ đồ 6 — Quy trình thực chiến 7H CRT Swing Trade Model (7H → M5)',
    extraDiagramUrl: './academy-files/05_Chien_Luoc_va_So_Do_ICT/diagrams/diag_07_quan_tri_von_va_checklist_giao_dich.png',
    extraDiagramCaption: 'Sơ đồ 7 — Quản trị vốn & Checklist 6 bước trước khi vào lệnh',
  },
  {
    id: 'csd-pb',
    label: 'CSD & PB Tiếp Diễn (H1 → M5)',
    journalModel: 'CSD & PB',
    defaultSession: 'New York',
    frames: 'H1 → M5 (bóp SL M1/M2)',
    tpRule: 'TP theo Keylevel HTF đối diện (dời SL theo từng nấc PB)',
    diagramUrl: './academy-files/05_Chien_Luoc_va_So_Do_ICT/diagrams/diag_03_cau_truc_csd_va_3_dieu_kien_pb.png',
    diagramCaption: 'Sơ đồ 3 — Cấu trúc Keylevel HTF → CSD đảo chiều → Chuỗi PB 3 điều kiện',
    extraDiagramUrl: './academy-files/05_Chien_Luoc_va_So_Do_ICT/diagrams/diag_07_quan_tri_von_va_checklist_giao_dich.png',
    extraDiagramCaption: 'Sơ đồ 7 — Quản trị vốn & Checklist 6 bước trước khi vào lệnh',
  },
  {
    id: 'd1-swing',
    label: 'D1 Swing (D1 → M15/M30)',
    journalModel: 'D1 Swing',
    defaultSession: 'New York',
    frames: 'D1 → M15 / M30',
    tpRule: 'TP theo cấu trúc D1 / Keylevel đối diện (KN #9)',
    diagramUrl: './academy-files/05_Chien_Luoc_va_So_Do_ICT/diagrams/diag_07_quan_tri_von_va_checklist_giao_dich.png',
    diagramCaption: 'Sơ đồ 7 — Quản trị vốn & Checklist 6 bước trước khi vào lệnh',
    extraDiagramUrl: './academy-files/05_Chien_Luoc_va_So_Do_ICT/diagrams/diag_03_cau_truc_csd_va_3_dieu_kien_pb.png',
    extraDiagramCaption: 'Sơ đồ 3 — Cấu trúc đảo chiều CSD & Tiếp diễn PB',
  },
];

const CR_SUB_VARIANTS = [
  { id: '19H-20H CR Model', label: '19H–20H PM CR (NY)', session: 'New York' },
  { id: '6H-7H AM CR Model', label: '6H–7H AM CR (Asia)', session: 'Asia' },
  { id: '13H-14H PM CR Model', label: '13H–14H PM CR (London)', session: 'London' },
  { id: 'Magic Model', label: 'Magic Model (07:00 XAU / 20:00 NAS)', session: 'New York' },
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getDstLabels(dstMode) {
  const isWinter = dstMode === 'winter';
  return {
    isWinter,
    seasonName: isWinter ? 'Mùa Đông (+1h Âu/Mỹ)' : 'Mùa Hè (DST)',
    nyOpen: isWinter ? '21:30' : '20:30',
    nyCrCandles: isWinter ? '20:00 & 21:00' : '19:00 & 20:00',
    firstCandle: isWinter ? '20H' : '19H',
    secondCandle: isWinter ? '21H' : '20H',
    londonCr: isWinter ? '14:00 & 15:00' : '13:00 & 14:00',
    us100Op: isWinter ? '20:00' : '19:00',
    xauOp: isWinter ? '19:00' : '18:00',
  };
}

function buildRedFlags(dst, todayStatus) {
  const count = todayStatus?.todayCount ?? 0;
  const maxTrades = todayStatus?.maxTradesPerDay ?? 2;
  const firstOut = todayStatus?.firstTradeOutcome;
  const liveLimitNote =
    firstOut === 'Win'
      ? `Hệ thống phát hiện Lệnh 1 hôm nay đã WIN (${count}/${maxTrades} lệnh)`
      : count >= maxTrades
        ? `Hệ thống phát hiện hôm nay đã vào ${count}/${maxTrades} lệnh`
        : `Trạng thái hôm nay: ${count}/${maxTrades} lệnh của tôi`;

  return [
    {
      id: 'rf_19h_early',
      title: `Cây ${dst.firstCandle} (19H hè / 20H đông) quét TRƯỚC ${dst.nyOpen}`,
      action: `Bỏ qua cây ${dst.firstCandle}, chờ cây ${dst.secondCandle} — hoặc theo KN #5: chỉ entry sau ${dst.nyOpen} nếu giá vòng lại sweep lại đúng đỉnh/đáy đã quét trước phiên.`,
      mistakeTag: 'Quét 19H trước 20:30',
    },
    {
      id: 'rf_fvg_chain',
      title: 'Trước điểm quét có chuỗi FVG dựng đứng quá mạnh ngược chiều',
      action: 'ĐỨNG NGOÀI — Không bắt đỉnh/đáy chống lại con tàu cao tốc mở chuỗi FVG liên tiếp hoặc inducement + FVG cản (Bài 8 & BT #2 T5).',
      mistakeTag: 'Bắt đỉnh/đáy chuỗi FVG',
    },
    {
      id: 'rf_m4_fvg',
      title: 'M4 FVG ngược chiều chưa bị phá (KN #6)',
      action: 'Chờ thêm 1 nhịp sweep đỉnh/đáy nữa hoặc chờ giá đóng xuyên phá qua FVG đó tạo iFVG đảo chiều (#trades #42).',
      mistakeTag: 'FOMO chưa đóng nến',
    },
    {
      id: 'rf_max_trades',
      title: 'Đã đạt 2 lệnh/ngày hoặc lệnh đầu đã Win (KN #4)',
      action: `DỪNG GIAO DỊCH HÔM NAY — Đóng TradingView bảo toàn lợi nhuận & tâm lý (${liveLimitNote}).`,
      mistakeTag: 'Quá 2 lệnh/ngày',
    },
  ];
}

function buildSections(modeId, dst, asset) {
  const isGold = asset === 'XAUUSD';
  const smtPair = isGold ? 'XAUUSD ↔ XAGUSD / XAUEUR / XAUGBP' : 'US100 (Nasdaq) ↔ SP500';

  const step1Items = [
    {
      id: 's1_time',
      weight: 12,
      title:
        modeId === '7h-crt'
          ? `Đúng mốc Opening Price (OP) cây 7H phiên NY (${isGold ? `XAU ${dst.xauOp}` : `US100 ${dst.us100Op}`} UTC+7)`
          : modeId === 'd1-swing'
            ? 'Đang phân tích cấu trúc quanh Đỉnh/Đáy cây nến Ngày (D1) rõ ràng (KN #9)'
            : `Đúng khung giờ nến H1 theo mùa ${dst.seasonName} (Á 06:00/07:00 cố định · Âu ${dst.londonCr} · Mỹ ${dst.nyCrCandles})`,
      hint: `Chuyển đổi giờ Mùa Hè / Mùa Đông đồng bộ trên thanh công cụ (${dst.seasonName}).`,
      tags: [],
    },
    {
      id: 's1_ny_gate',
      weight: 10,
      title:
        modeId === 'cr-model'
          ? `Đã qua mốc lọc ${dst.nyOpen} NY Open (hoặc đúng phiên Asia/London đã chọn)`
          : modeId === '7h-crt'
            ? 'Nằm trong cửa sổ giao dịch M5 sau giờ mở OP (trước mốc 00:00 đêm)'
            : 'Phiên giao dịch có thanh khoản tốt (London / New York sau mở cửa)',
      hint: 'Tuyệt đối không bấm lệnh phiên Mỹ trước giờ mở cửa chứng khoán Mỹ.',
      tags: [],
    },
  ];

  const step2Items = [
    {
      id: 's2_keylevel',
      weight: 14,
      title:
        modeId === '7h-crt'
          ? 'Đã đánh dấu đường OP, CRT Range / H7 FVG / EQ 50% (không rối bias quá xa bên trái)'
          : 'Đã xác định Keylevel HTF (Đỉnh/Đáy H1, D1, HTF FVG) — không vào lệnh giữa khoảng trống',
      hint: 'Nguyên tắc vàng (Bài 7 P3 & KN #8): Phải có Keylevel HTF trước khi tìm tín hiệu.',
      tags: ['Keylevel HTF'],
    },
    {
      id: 's2_liq',
      weight: 10,
      title: 'Kiểm tra Indice Liquidity (Asia / London / Pre-NY High-Low) & Thanh khoản tin tức (KN #11)',
      hint: 'Đỉnh/đáy mọi cây nến ra tin mạnh (CPI, Non-Farm, FOMC, 19:30) đều là thanh khoản.',
      tags: ['News Liquidity'],
    },
  ];

  const step3Items = [
    {
      id: 's3_sweep',
      weight: 14,
      title:
        modeId === '7h-crt'
          ? 'Giá đã Sweep thanh khoản & đúng nguyên lý Candle Formation (tạo râu cản trước khi đi)'
          : 'Giá đã Sweep rõ ràng qua đỉnh/đáy Range hoặc vùng thanh khoản (hoặc đang test PB)',
      hint: '7H CRT: Tăng phải tạo râu dưới trước; Giảm phải tạo râu trên trước (cấm Buy đuổi trên OP khi chưa có râu dưới).',
      tags: ['Sweep'],
    },
    {
      id: 's3_smt',
      weight: 8,
      title: `Đã đối chiếu SMT Divergence (${smtPair}) theo KN #13`,
      hint: 'Chỉ cần 1 trong 2 cặp tương quan đã sweep đỉnh/đáy HTF → xem như cả 2 đều đã sweep.',
      tags: ['SMT'],
    },
    {
      id: 's3_vshape',
      weight: 10,
      title: 'Phản ứng bật lại gọn sắc nét kiểu V-Shape Recover (KN #3)',
      hint: 'Ưu tiên giá bật hình chữ V dứt khoát; hạn chế khi giá đi ngang lình xình quanh Keylevel.',
      tags: ['V-Shape'],
    },
  ];

  const step4Items = [];
  if (modeId === 'cr-model') {
    step4Items.push(
      {
        id: 's4_m4_close',
        weight: 12,
        title: 'Nến M4 đã ĐÓNG CỬA hoàn chỉnh (không nhìn M1–M3, không vào khi nến chưa đóng)',
        hint: 'Bài 8 chuẩn hóa duy nhất khung M4 (4 phút) để lọc nhiễu.',
        tags: [],
      },
      {
        id: 's4_pattern_engulfing',
        weight: 0,
        bonusGroup: 'entryPattern',
        title: 'Mẫu hình M4: Engulfing (nến xác nhận đóng xuyên qua giá Mở cửa cây trước)',
        hint: 'Không vào khi cây nến trước thân quá dài khiến giá đóng chưa vượt qua Open.',
        tags: ['Engulfing M4'],
      },
      {
        id: 's4_pattern_cemented',
        weight: 0,
        bonusGroup: 'entryPattern',
        title: 'Mẫu hình M4: Cemented High/Low (thân nến đóng vượt trọn vẹn RÂU cây bên trái)',
        hint: 'Hoặc đã phá FVG ngược chiều chuyển thành iFVG / CSD sạch sẽ.',
        tags: ['Cemented M4'],
      }
    );
  } else if (modeId === '7h-crt') {
    step4Items.push(
      {
        id: 's4_m5_close',
        weight: 12,
        title: 'Nến M5 đã ĐÓNG CỬA xác nhận (CSD / iFVG / Breakaway Gap / OB-PB)',
        hint: 'Có thể đánh Counter-Trend về OP nếu giá chạy thẳng 1 chiều tạo iFVG ngược (BT #1 N2, BT #2 T3).',
        tags: ['CSD', 'iFVG'],
      },
      {
        id: 's4_fibo',
        weight: 0,
        bonusGroup: 'entryPattern',
        title: 'Kiểm tra lực nến Fibo 0.25 (KN #12) & không gặp chuỗi FVG ngược hướng cản đường',
        hint: 'Cặp 2 nến đóng xuyên mốc 0.25 xác nhận đảo chiều mạnh.',
        tags: ['FVG'],
      }
    );
  } else {
    step4Items.push(
      {
        id: 's4_csd_pb_close',
        weight: 12,
        title:
          modeId === 'd1-swing'
            ? 'Đã có CSD / iFVG trên khung M15 hoặc M30 tại đỉnh/đáy D1'
            : 'Đã có CSD đảo chiều tại Keylevel HTF (hoặc PB tiếp diễn thỏa ≥ 1/3 điều kiện)',
        hint: '3 ĐK PB: (1) Test đường CSD/PB cũ, (2) Chạm FVG cùng khung, (3) Sweep đỉnh/đáy cục bộ.',
        tags: ['CSD', 'PB'],
      },
      {
        id: 's4_fibo',
        weight: 0,
        bonusGroup: 'entryPattern',
        title: 'Kiểm tra lực nến Fibo 0.25 (KN #12) / tinh chỉnh LTF M1–M2 tại vùng test PB',
        hint: 'Chỉ xuống M1–M2 khi giá đã chạm 1 trong 3 vùng điều kiện PB trên M5.',
        tags: ['FVG'],
      }
    );
  }

  const step5Items = [
    {
      id: 's5_sl_size',
      weight: 10,
      title: 'Khoảng Stop Loss gọn hợp lý (đã bóp SL / limit nếu râu sweep xa; SL quá dài → BỎ)',
      hint: 'Kỷ luật sống còn: không phá R:R chuẩn vì một kèo SL quá rộng.',
      tags: [],
    },
    {
      id: 's5_tp_cutoff',
      weight: 10,
      title:
        modeId === '7h-crt'
          ? 'Đã cài TP cố định 2R, Risk $500 (1R) & nhớ luật cắt lệnh 00:00 nếu đánh quỹ Futures'
          : 'Đã cài TP cố định (1R–1.5R CR/Magic, hoặc Keylevel HTF cho PB; lưu ý 100 pt Nasdaq KN #2)',
      hint: 'Kéo BE hợp lý khi đạt 1.5R hoặc khi chạm OB đối diện đi ngang lâu.',
      tags: [],
    },
  ];

  // Ensure entry pattern group awards 12 points if at least 1 pattern item is checked
  // Base sum of weighted items = 12+10 + 14+10 + 14+8+10 + 12 + 10+10 = 110? Wait: let's make exact 100!
  // Let's verify exact weights:
  // s1_time(10) + s1_ny_gate(10) + s2_keylevel(15) + s2_liq(5) + s3_sweep(15) + s3_smt(5) + s3_vshape(10) + s4_close(10) + patternBonus(10) + s5_sl_size(5) + s5_tp_cutoff(5) = 100!
  step1Items[0].weight = 10;
  step1Items[1].weight = 10;
  step2Items[0].weight = 15;
  step2Items[1].weight = 5;
  step3Items[0].weight = 15;
  step3Items[1].weight = 5;
  step3Items[2].weight = 10;
  step4Items[0].weight = 10;
  step5Items[0].weight = 5;
  step5Items[1].weight = 5;

  return [
    { id: 'sec-1', title: '1. Giờ Phiên, Mùa DST & Bộ Lọc Thời Gian', items: step1Items },
    { id: 'sec-2', title: '2. Keylevel HTF & Bản Đồ Thanh Khoản', items: step2Items },
    { id: 'sec-3', title: '3. Sweep Thanh Khoản, SMT & Phản Ứng V-Shape', items: step3Items },
    { id: 'sec-4', title: '4. Đóng Nến Xác Nhận Trên Đúng Khung Entry', items: step4Items },
    { id: 'sec-5', title: '5. Quản Trị SL, Khối Lượng & TP / Cắt Lệnh 00:00', items: step5Items },
  ];
}

export async function initChecklist(container, ctx) {
  const state = {
    modeId: 'cr-model',
    crVariant: '19H-20H CR Model',
    asset: 'US100',
    session: 'New York',
    direction: 'Buy',
    checked: new Set(),
    redFlags: new Set(),
    extraTags: new Set(),
    todayStatus: null,
    autoSyncedLimit: false,
  };

  async function loadTodayStatus() {
    try {
      const analytics = await ctx.api.getAnalytics('mine');
      state.todayStatus = analytics?.todayStatus || null;
      if (state.todayStatus && state.todayStatus.canTradeMore === false && !state.autoSyncedLimit) {
        state.redFlags.add('rf_max_trades');
        state.autoSyncedLimit = true;
      } else if (state.todayStatus && state.todayStatus.canTradeMore !== false && state.autoSyncedLimit) {
        state.redFlags.delete('rf_max_trades');
        state.autoSyncedLimit = false;
      }
    } catch {
      state.todayStatus = null;
    }
  }

  function applySubOpts(opts) {
    if (!opts) return;
    if (opts.mode && MODEL_MODES.some((m) => m.id === opts.mode)) {
      state.modeId = opts.mode;
      const modeObj = MODEL_MODES.find((m) => m.id === opts.mode);
      if (modeObj) state.session = modeObj.defaultSession;
    }
    if (opts.asset && ['US100', 'SP500', 'XAUUSD', 'US30'].includes(opts.asset)) {
      state.asset = opts.asset;
    }
    if (opts.direction === 'Buy' || opts.direction === 'Sell') {
      state.direction = opts.direction;
    }
  }

  function computeEvaluation(sections, redFlagDefs) {
    const triggeredFlags = redFlagDefs.filter((rf) => state.redFlags.has(rf.id));
    let score = 0;
    let patternChecked = false;
    let totalChecks = 0;
    let doneChecks = 0;

    for (const sec of sections) {
      for (const item of sec.items) {
        if (item.bonusGroup === 'entryPattern') {
          if (state.checked.has(item.id)) patternChecked = true;
        } else {
          totalChecks += 1;
          if (state.checked.has(item.id)) {
            score += item.weight;
            doneChecks += 1;
          }
        }
      }
    }
    totalChecks += 1; // Pattern group counts as 1 check
    if (patternChecked) {
      score += 10;
      doneChecks += 1;
    }
    score = Math.min(100, Math.round(score));

    let grade = 'NO-TRADE';
    let gradeColor = 'rose';
    let verdict = 'Chưa đủ điều kiện vào lệnh — Đứng ngoài quan sát.';

    if (triggeredFlags.length > 0) {
      score = 0;
      grade = 'NO-TRADE';
      gradeColor = 'rose';
      verdict = 'KHÔNG VÀO LỆNH / ĐỨNG NGOÀI — Đã chạm Red Flag kỷ luật!';
    } else if (score >= 90) {
      grade = 'A+';
      gradeColor = 'emerald';
      verdict = 'Setup A+ chuẩn ICT — Đủ điều kiện thực thi kỷ luật!';
    } else if (score >= 75) {
      grade = 'A';
      gradeColor = 'cyan';
      verdict = 'Setup A đạt chuẩn — Kiểm tra kỹ khoảng SL trước khi bấm lệnh.';
    } else if (score >= 55) {
      grade = 'B';
      gradeColor = 'amber';
      verdict = 'Setup trung bình — Còn thiếu xác nhận quan trọng, cân nhắc bỏ qua.';
    }

    // Collect setup & mistake tags
    const setupTags = new Set(state.extraTags);
    for (const sec of sections) {
      for (const item of sec.items) {
        if (state.checked.has(item.id) && Array.isArray(item.tags)) {
          item.tags.forEach((t) => setupTags.add(t));
        }
      }
    }
    const mistakeTags = triggeredFlags.map((rf) => rf.mistakeTag).filter(Boolean);

    return {
      score,
      grade,
      gradeColor,
      verdict,
      triggeredFlags,
      doneChecks,
      totalChecks,
      setupTags: Array.from(setupTags),
      mistakeTags,
    };
  }

  function render() {
    const settings = ctx.getSettings();
    const dst = getDstLabels(settings.dstMode);
    const activeMode = MODEL_MODES.find((m) => m.id === state.modeId) || MODEL_MODES[0];
    const redFlagDefs = buildRedFlags(dst, state.todayStatus);
    const sections = buildSections(state.modeId, dst, state.asset);
    const evalRes = computeEvaluation(sections, redFlagDefs);

    const todayCount = state.todayStatus?.todayCount ?? 0;
    const maxTrades = state.todayStatus?.maxTradesPerDay ?? settings.maxTradesPerDay ?? 2;
    const firstOut = state.todayStatus?.firstTradeOutcome;
    const canTradeMore = state.todayStatus ? state.todayStatus.canTradeMore : true;

    const optionalTagList = ['iFVG', 'CSD', 'PB', 'FVG', 'Counter-Trend', 'Engulfing M4', 'Cemented M4'];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Checklist Vào Lệnh 6 Bước &amp; Cổng Kỷ Luật</h1>
          <p class="page-subtitle">
            Cổng kiểm tra trước khi bấm nút lệnh theo <strong>Bài 7 P3, Bài 8, 7H CRT &amp; 13 Kinh Nghiệm Mentor</strong> · Chế độ: <strong>${escapeHtml(dst.seasonName)}</strong> (NY Open <strong>${dst.nyOpen}</strong>)
          </p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="chk-btn-diagram">
            Xem Sơ Đồ Quy Trình
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="chk-btn-diagram-extra">
            Sơ Đồ Bổ Trợ
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="chk-btn-reset">
            Đặt lại
          </button>
        </div>
      </div>

      <!-- Mode Selector + Context Controls -->
      <div class="card panel-accent-cyan">
        <div class="card-body stack-md">
          <div class="tabs" role="tablist" aria-label="Chọn mô hình ICT">
            ${MODEL_MODES.map(
              (m) => `
              <button
                type="button"
                role="tab"
                aria-selected="${m.id === state.modeId ? 'true' : 'false'}"
                class="tab-btn ${m.id === state.modeId ? 'active' : ''}"
                data-chk-mode="${m.id}"
              >${escapeHtml(m.label)}</button>
            `
            ).join('')}
          </div>

          <div class="form-grid">
            ${
              state.modeId === 'cr-model'
                ? `
              <div class="form-group">
                <label class="form-label" for="chk-cr-variant">Biến thể CR / Magic Model</label>
                <select class="select" id="chk-cr-variant">
                  ${CR_SUB_VARIANTS.map(
                    (v) => `<option value="${escapeHtml(v.id)}" ${state.crVariant === v.id ? 'selected' : ''}>${escapeHtml(v.label)}</option>`
                  ).join('')}
                </select>
              </div>
            `
                : ''
            }
            <div class="form-group">
              <label class="form-label" for="chk-asset">Tài sản</label>
              <select class="select" id="chk-asset">
                ${['US100', 'SP500', 'XAUUSD', 'US30']
                  .map((a) => `<option value="${a}" ${state.asset === a ? 'selected' : ''}>${a}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="chk-session">Phiên giao dịch</label>
              <select class="select" id="chk-session">
                ${['New York', '7H CRT NY', 'London', 'Asia']
                  .map((s) => `<option value="${s}" ${state.session === s ? 'selected' : ''}>${s}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Hướng dự kiến</label>
              <div class="segmented-control" style="width:100%;">
                <button type="button" class="seg-btn ${state.direction === 'Buy' ? 'active' : ''}" data-chk-dir="Buy" style="flex:1;">BUY (Long)</button>
                <button type="button" class="seg-btn ${state.direction === 'Sell' ? 'active' : ''}" data-chk-dir="Sell" style="flex:1;">SELL (Short)</button>
              </div>
            </div>
          </div>

          <div class="flex-between text-xs text-secondary" style="padding-top:4px;border-top:1px solid var(--border-subtle);">
            <span>Khung chuẩn: <strong class="text-cyan">${escapeHtml(activeMode.frames)}</strong> · ${escapeHtml(activeMode.tpRule)}</span>
            <span class="badge ${canTradeMore ? 'badge-success' : 'badge-danger'}">
              KN #4 Hôm nay (${escapeHtml(state.todayStatus?.todayDate || 'UTC+7')}): ${todayCount}/${maxTrades} lệnh${firstOut ? ` · Lệnh 1: ${firstOut}` : ''}
            </span>
          </div>
        </div>
      </div>

      <!-- HARD RED FLAG BANNER -->
      ${
        evalRes.triggeredFlags.length > 0
          ? `
        <div class="alert alert-danger" id="chk-red-banner" role="alert">
          <div class="stack-sm" style="flex:1;">
            <strong style="font-size:15px;">⛔ KHÔNG VÀO LỆNH / ĐỨNG NGOÀI — CẢNH BÁO ĐỎ (HARD RED FLAG)</strong>
            <ul style="margin:0;padding-left:18px;font-size:13px;">
              ${evalRes.triggeredFlags
                .map(
                  (rf) =>
                    `<li><strong>${escapeHtml(rf.title)}:</strong> ${escapeHtml(rf.action)}</li>`
                )
                .join('')}
            </ul>
          </div>
          <span class="badge badge-danger">BỊ KHÓA</span>
        </div>
      `
          : `
        <div class="alert ${evalRes.grade === 'A+' || evalRes.grade === 'A' ? 'alert-success' : 'alert-info'}" id="chk-status-banner">
          <div>
            <strong>${evalRes.grade === 'A+' || evalRes.grade === 'A' ? '✅ Cổng Kỷ Luật Thông Qua:' : '🔎 Đang Kiểm Tra Điều Kiện:'}</strong>
            <span>${escapeHtml(evalRes.verdict)}</span>
          </div>
          <span class="badge badge-${evalRes.gradeColor}">${evalRes.doneChecks}/${evalRes.totalChecks} mục</span>
        </div>
      `
      }

      <!-- Main Split: Score + Red Flags on Left/Top, Steps Checklist on Right -->
      <div class="grid-2" style="align-items:start;">
        <div class="stack-md" style="min-width:0;">
          <!-- Setup Quality Score Card -->
          <div class="card panel-accent-${evalRes.gradeColor}">
            <div class="card-header">
              <h2 class="card-title">Điểm Chất Lượng Setup (Setup Quality)</h2>
              <span class="grade-pill text-${evalRes.gradeColor}" id="chk-grade-pill">${evalRes.grade}</span>
            </div>
            <div class="card-body stack-md">
              <div class="flex-between">
                <span class="text-secondary text-sm">Tổng điểm tiêu chuẩn ICT</span>
                <span class="mono fw-700" style="font-size:20px;" id="chk-score-val">${evalRes.score} / 100</span>
              </div>
              <div class="progress-bar">
                <div class="progress-fill ${evalRes.gradeColor}" style="width:${evalRes.score}%;"></div>
              </div>
              <div class="stack-sm">
                <div class="text-xs text-muted fw-600">SETUP TAGS ĐÃ PHÁT HIỆN (nhấn để bổ sung/tùy chỉnh trước khi chuyển Nhật Ký):</div>
                <div class="chip-group">
                  ${optionalTagList
                    .map((tag) => {
                      const active = evalRes.setupTags.includes(tag);
                      return `<button type="button" class="chip ${active ? 'active' : ''}" data-chk-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`;
                    })
                    .join('')}
                </div>
              </div>
            </div>
            <div class="card-footer">
              <button type="button" class="btn btn-secondary btn-sm" id="chk-btn-calc">
                Mở Máy Tính Lot
              </button>
              <button type="button" class="btn btn-primary" id="chk-btn-prefill">
                Chuyển sang Nhật Ký Lệnh (Prefill) →
              </button>
            </div>
          </div>

          <!-- HARD RED FLAGS -->
          <div class="card panel-accent-rose">
            <div class="card-header">
              <h2 class="card-title text-rose">⛔ Hard Red Flags — Vi Phạm Là Đứng Ngoài</h2>
              <span class="badge badge-danger">${evalRes.triggeredFlags.length} kích hoạt</span>
            </div>
            <div class="card-body checklist-section">
              ${redFlagDefs
                .map((rf) => {
                  const isTriggered = state.redFlags.has(rf.id);
                  return `
                  <label class="red-flag-item ${isTriggered ? 'triggered' : ''}" data-rf-id="${rf.id}">
                    <input type="checkbox" ${isTriggered ? 'checked' : ''} data-rf-input="${rf.id}" style="width:18px;height:18px;flex-shrink:0;margin-top:2px;accent-color:var(--accent-rose);" />
                    <div class="stack-sm" style="gap:2px;flex:1;min-width:0;">
                      <span class="fw-600">${escapeHtml(rf.title)}</span>
                      <span class="text-xs text-secondary">${escapeHtml(rf.action)}</span>
                    </div>
                  </label>
                `;
                })
                .join('')}
            </div>
          </div>
        </div>

        <!-- Interactive Checklist Steps -->
        <div class="stack-md" style="min-width:0;">
          ${sections
            .map(
              (sec) => `
            <div class="card">
              <div class="card-header">
                <h2 class="card-title">${escapeHtml(sec.title)}</h2>
                <span class="text-xs text-muted mono">
                  ${sec.items.filter((i) => state.checked.has(i.id)).length}/${sec.items.length}
                </span>
              </div>
              <div class="card-body checklist-section">
                ${sec.items
                  .map((item) => {
                    const checked = state.checked.has(item.id);
                    return `
                    <label class="checklist-item ${checked ? 'checked' : ''}">
                      <input type="checkbox" ${checked ? 'checked' : ''} data-chk-item="${item.id}" style="width:18px;height:18px;flex-shrink:0;margin-top:2px;accent-color:var(--accent-emerald);" />
                      <div class="stack-sm" style="gap:3px;flex:1;min-width:0;">
                        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:nowrap;">
                          <span class="fw-600" style="min-width:0;flex:1;">${escapeHtml(item.title)}</span>
                          ${item.weight > 0 ? `<span class="badge badge-neutral mono" style="flex-shrink:0;">+${item.weight}đ</span>` : '<span class="badge badge-cyan mono" style="flex-shrink:0;">+10đ nhóm</span>'}
                        </div>
                        <span class="text-xs text-secondary">${escapeHtml(item.hint)}</span>
                      </div>
                    </label>
                  `;
                  })
                  .join('')}
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    // Wire events
    container.querySelectorAll('[data-chk-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.modeId = btn.dataset.chkMode;
        const m = MODEL_MODES.find((x) => x.id === state.modeId);
        if (m) state.session = m.defaultSession;
        render();
      });
    });

    container.querySelector('#chk-cr-variant')?.addEventListener('change', (e) => {
      state.crVariant = e.target.value;
      const found = CR_SUB_VARIANTS.find((v) => v.id === state.crVariant);
      if (found) state.session = found.session;
      render();
    });

    container.querySelector('#chk-asset')?.addEventListener('change', (e) => {
      state.asset = e.target.value;
      render();
    });

    container.querySelector('#chk-session')?.addEventListener('change', (e) => {
      state.session = e.target.value;
      render();
    });

    container.querySelectorAll('[data-chk-dir]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.direction = btn.dataset.chkDir;
        render();
      });
    });

    container.querySelectorAll('[data-rf-input]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = cb.dataset.rfInput;
        if (cb.checked) state.redFlags.add(id);
        else state.redFlags.delete(id);
        render();
      });
    });

    container.querySelectorAll('[data-chk-item]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = cb.dataset.chkItem;
        if (cb.checked) state.checked.add(id);
        else state.checked.delete(id);
        render();
      });
    });

    container.querySelectorAll('[data-chk-tag]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const tag = chip.dataset.chkTag;
        if (state.extraTags.has(tag)) state.extraTags.delete(tag);
        else state.extraTags.add(tag);
        render();
      });
    });

    container.querySelector('#chk-btn-diagram')?.addEventListener('click', () => {
      ctx.openLightbox(activeMode.diagramUrl, activeMode.diagramCaption);
    });

    container.querySelector('#chk-btn-diagram-extra')?.addEventListener('click', () => {
      ctx.openLightbox(activeMode.extraDiagramUrl, activeMode.extraDiagramCaption);
    });

    container.querySelector('#chk-btn-reset')?.addEventListener('click', () => {
      state.checked.clear();
      state.redFlags.clear();
      state.extraTags.clear();
      if (state.todayStatus && state.todayStatus.canTradeMore === false) {
        state.redFlags.add('rf_max_trades');
      }
      render();
      ctx.toast('Đã đặt lại Checklist vào lệnh.', 'info');
    });

    container.querySelector('#chk-btn-calc')?.addEventListener('click', () => {
      ctx.navigateTo('calculator', { asset: state.asset, direction: state.direction });
    });

    container.querySelector('#chk-btn-prefill')?.addEventListener('click', () => {
      const modelName = state.modeId === 'cr-model' ? state.crVariant : activeMode.journalModel;
      const summaryLines = [
        `[Checklist ${evalRes.grade} · ${evalRes.score}/100đ · ${dst.seasonName}]`,
        evalRes.triggeredFlags.length > 0
          ? `Cảnh báo đỏ: ${evalRes.triggeredFlags.map((f) => f.title).join('; ')}`
          : `Đã xác nhận ${evalRes.doneChecks}/${evalRes.totalChecks} bước quy chuẩn ICT.`,
      ];

      ctx.openJournalWithPrefill({
        source: 'mine',
        asset: state.asset,
        session: state.session,
        model: modelName,
        direction: state.direction,
        checklistGrade: evalRes.grade,
        checklistScore: evalRes.score,
        setupTags: evalRes.setupTags,
        mistakeTags: evalRes.mistakeTags,
        riskUsd: settings.riskPerTradeUsd || 500,
        notes: summaryLines.join('\n'),
      });
    });
  }

  ctx.onNavigate('checklist', async (opts) => {
    applySubOpts(opts);
    await loadTodayStatus();
    render();
  });

  container.addEventListener('view:activate', (e) => {
    if (e.detail && e.detail.mode) {
      applySubOpts(e.detail);
      render();
    }
  });

  ctx.onDataChanged(async () => {
    await loadTodayStatus();
    render();
  });

  applySubOpts(ctx.consumePendingSubOpts('checklist'));
  await loadTodayStatus();
  render();
}
