# 02 — Mẫu Hình CR Model (`#mẫu-hình-cr-model`)

- **Kênh Discord:** https://discord.com/channels/1168394145627385917/1565552425690206208
- **Tác giả bài đăng:** `MagicTrader` (`30/10/2026`)

---

## 1. `6H - 7H AM CR MODEL`
- **Phiên giao dịch:** Asia
- **Sản phẩm:** Vàng, indices
- **Điều kiện:** Nến H1 lúc 6 giờ hoặc 7 giờ. Entry tại timeframe M1, M2, M3, M4 *(Bài 8 chuẩn hóa ưu tiên duy nhất `M4`)*.
- **Giờ mùa hè / mùa đông:** Không thay đổi giờ theo mùa hè mùa đông.
- **Trạng thái tài liệu:** `2` video Google Drive `[Bị chặn - Drive view-only]` (mở link dưới để xem trực tiếp); ví dụ thực chiến ngày `21/10/2026` xem tại [trades_va_backtest_mentor.md](../04_Kinh_Nghiem_va_Backtest_Mentor/trades_va_backtest_mentor.md).
- **Video Google Drive (view-only):**
  - Hướng dẫn: https://drive.google.com/file/d/1EO_9SebE7PU_SVWXigskxul-SZHJIe9L/view?usp=sharing
  - Ví dụ: https://drive.google.com/file/d/1fcQqDDMA-v4gjaQ1oMTgUbxTqiC46RGr/view?usp=sharing

## 2. `13H - 14H PM CR MODEL`
- **Phiên giao dịch:** London
- **Sản phẩm:** Vàng, indices
- **Điều kiện:** Nến H1 lúc 13 hoặc 14 giờ. Entry tại timeframe M1, M2, M3, M4 *(Bài 8 chuẩn hóa ưu tiên duy nhất `M4`)*.
- **Giờ mùa hè / mùa đông:** Mùa hè nến 13H và 14H; Mùa đông nến 14H và 15H.
- **Trạng thái tài liệu:** `1` video Google Drive `[Bị chặn - Drive view-only]`; ví dụ thực chiến ngày `21/10/2026` (`M4 iFVG`) xem tại [trades_va_backtest_mentor.md](../04_Kinh_Nghiem_va_Backtest_Mentor/trades_va_backtest_mentor.md).
- **Video Google Drive (view-only):**
  - Hướng dẫn: https://drive.google.com/file/d/1P75Sxf5xkhIk0tvKoxjhXc7yprwjrBjg/view?usp=sharing

## 3. `19H - 20H PM CR MODEL`
- **Phiên giao dịch:** New York
- **Sản phẩm:** Vàng, indices
- **Điều kiện:** Nến H1 lúc 19 hoặc 20 giờ. Entry tại timeframe M1, M2, M3, M4 *(Bài 8 chuẩn hóa ưu tiên duy nhất `M4` & lọc mốc `20:30 NY Open`; Kinh nghiệm #4 dùng `M2–M5` hạn chế `M1`)*.
- **Giờ mùa hè / mùa đông:** Mùa hè nến 19H và 20H; Mùa đông nến 20H và 21H.
- **Trạng thái tài liệu:** `1` video Google Drive `[Bị chặn - Drive view-only]`; ví dụ thực chiến ngày `19/10/2026` và `26/10/2026` xem tại [trades_va_backtest_mentor.md](../04_Kinh_Nghiem_va_Backtest_Mentor/trades_va_backtest_mentor.md) và quy tắc sweep trước `20:30` tại [kinh_nghiem_mentor.md](../04_Kinh_Nghiem_va_Backtest_Mentor/kinh_nghiem_mentor.md).
- **Video Google Drive (view-only):**
  - Hướng dẫn: https://drive.google.com/file/d/1eENYyUFKhKenwF_OKGimv6GJfvYSw4Rt/view?usp=sharing

## 4. `7H CRT SWING TRADE MODEL`
- **Phiên giao dịch:** New York (`OP 19:00 UTC+7` trên `US100 FXCM` / `OP 18:00 UTC+7` trên `XAUUSD OANDA`)
- **Sản phẩm:** Vàng (`XAUUSD`) và chỉ số chứng khoán Mỹ (`US100`, đối chiếu SMT với `SP500`)
- **Kiến thức:** CRT - Candle Range Theory (`7H` → `M5`, nguyên lý *Candle Formation*, `Sweep / SMT + CSD / iFVG / Breakaway Gap / PB`, Risk `$500/lệnh`, `TP 2R`, luật cắt `00:00` quỹ Futures)
- **Video & Tài liệu trong `7H_CRT_Swing_Trade/`:**
  - Hướng dẫn `[Bị chặn - Drive view-only]`: https://drive.google.com/file/d/1LbeAOIOtPkNyGlulSQWQFYDeWV4RclnL/view?usp=sharing
  - **Backtest 1 [YouTube — Đã hoàn thành ✅]:** https://youtu.be/aTarNq4sPMA → [Full Script](7H_CRT_Swing_Trade/backtest_1_script.md) · [Tóm tắt có 16 ảnh biểu đồ](7H_CRT_Swing_Trade/backtest_1_tom_tat.md)
  - **Backtest 2 [YouTube — Đã hoàn thành ✅]:** https://youtu.be/bkmpBnUinSI → [Full Script](7H_CRT_Swing_Trade/backtest_2_script.md) · [Tóm tắt có 15 ảnh biểu đồ](7H_CRT_Swing_Trade/backtest_2_tom_tat.md)

| Tuần Backtest | Cặp & Khung | Số lệnh | Kết quả | Điểm chính |
|---|---|---|---|---|
| **Backtest #1** (`07–10/04/2026`) | `US100` (`7H → M5`, SMT `SP500`) | `5` lệnh (`4W – 1L`) | **`+6.64R` (`+$3,300`)** | Candle Formation, Counter-Sell, PB Long, CPI & cắt `00:00` |
| **Backtest #2** (`27/04–01/05/2026`) | `XAUUSD` (`7H → M5`, `OP 18:00`) | `6` lệnh (`4W – 2L`) | **`+6.00R` (`+$3,000` / `~+76M VNĐ`)** | Bỏ bias bên trái, Counter-Buy Limit, tin `19:30` & `CPI`, 2 SL Thứ Năm |

---

## 5. Tài Liệu Liên Kết Bổ Trợ Cho Nhóm CR Model
- **Quy chuẩn Entry `M4` (`Engulfing` / `Cemented High-Low`) & Lọc `20:30 NY Open`:** [entry_engulfing_cemented_tom_tat.md](../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/entry_engulfing_cemented_tom_tat.md)
- **Kinh nghiệm Mentor (`#kinh-nghiệm`) & Nhật ký `#trades`:** [04_Kinh_Nghiem_va_Backtest_Mentor/README.md](../04_Kinh_Nghiem_va_Backtest_Mentor/README.md)
- **Playbook Chiến Lược Hoàn Chỉnh & Sơ Đồ Trực Quan:** [CHIEN_LUOC_GIAO_DICH_ICT_HOAN_CHINH.md](../05_Chien_Luoc_va_So_Do_ICT/CHIEN_LUOC_GIAO_DICH_ICT_HOAN_CHINH.md) · [Thư viện 7 sơ đồ](../05_Chien_Luoc_va_So_Do_ICT/diagrams/README.md)
