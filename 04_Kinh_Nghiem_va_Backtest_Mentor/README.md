# 04 — Kinh Nghiệm Mentor, Chỉ Báo TradingView & Nhật Ký Backtest / Trades

Thư mục tổng hợp toàn bộ tài nguyên thực chiến từ các kênh Mentor (`#kinh-nghiệm`, `#backtest`, `#trades`) của **Magic Trader Academy** và công cụ TradingView chính thức do tác giả **Quyết Nguyễn** (`lucashalong94727`) phát hành.

---

## 1. Mục Lục Tài Liệu Trong Thư Mục

| Tài liệu | Nguồn gốc | Nội dung chính | Ảnh minh họa |
|---|---|---|---|
| [chi_bao_tradingview_indice_liquidity.md](chi_bao_tradingview_indice_liquidity.md) | [TradingView `Indice Liquidity`](https://www.tradingview.com/script/xqBgphTv-Indice-Liquidity-by-Quy%E1%BA%BFt-Nguy%E1%BB%85n/) | Trạng thái *Protected Source Script*, 29 thông số cài đặt tiếng Việt, 3 Alert Conditions, cơ chế vẽ vùng thanh khoản Asia / London / Pre-NY trên `NAS100 M4` | `2` PNG (`tv_indice_liquidity_page.png`, `tv_indice_liquidity_chart.png`) |
| [kinh_nghiem_mentor.md](kinh_nghiem_mentor.md) | Discord `#kinh-nghiệm` (`14` bài, `24/09 – 19/11/2026`) | Toàn bộ `13` kinh nghiệm cốt lõi từ `MagicTrader`: quy tắc 3 nến, TP `100 point` Nasdaq, `V-shape`, Plan tối đa `2` lệnh/ngày, Checklist `CR Model`, chuẩn `CSD & PB`, đo lực nến Fibo `0.25`, `SMT Divergence` | `12` PNG (`mentor_kn_01...` – `mentor_kn_13...`) |
| [trades_va_backtest_mentor.md](trades_va_backtest_mentor.md) | Discord `#trades` (`45` lệnh) & `#backtest` (`26` video YouTube) | Phân tích chi tiết `8` setup CR Model & `D1-M15` mới nhất (`10–11/2026`), bảng toàn bộ `45` nhật ký lệnh (`13/03 – 04/11/2026`) và danh mục `26` video YouTube Backtest / Trade Recap | `8` PNG (`mentor_tr_01...` – `mentor_tr_08...`) |

---

## 2. Điểm Nhấn Quan Trọng Nhất Để Ghép Vào Chiến Lược Tổng Hợp

1. **Khung giờ & Tài sản trọng tâm của Mentor (`Kinh nghiệm #4`):**
   - `90%` tập trung vào **Nasdaq (`NAS100`)** và **SP500**; chỉ giao dịch **sau khi phiên New York mở cửa (`20:30` mùa hè / `21:30` mùa đông)**.
   - Ưu tiên `2` tip chính: **`Premarket Liquidity`** (kết hợp chỉ báo `Indice Liquidity by Quyết Nguyễn`) và **`19–20H CR Model`** trên khung entry **`M2–M5`** (hạn chế `M1`).
2. **Bộ lọc chất lượng & Quản trị lệnh (`Kinh nghiệm #2, #3, #4, #5, #6, #10`):**
   - Mức TP tối ưu dễ đi 1 chiều trên Nasdaq NY là khoảng **`100 point`**.
   - Ưu tiên phản ứng **`V-shape recover`** sau sweep tại keylevel; nếu `M4 FVG` ngược hướng chưa bị phá -> chờ thêm 1 nhịp sweep.
   - Nếu nến `19H` đã sweep trước `20:30`, chờ sau `20:30` sweep lại vùng đó rồi mới entry.
   - **Tối đa `2` lệnh/ngày:** Lệnh 1 Win -> nghỉ; Lệnh 1 Loss hoặc BE (`1.5R`) -> chỉ vào thêm tối đa 1 lệnh nếu cấu trúc còn nguyên (như ví dụ `26/10/2026` trong `#trades`).
3. **Bộ công cụ xác nhận kỹ thuật (`Kinh nghiệm #8, #11, #12, #13`):**
   - **`CSD` & `PB`:** `CSD` phải chạm Keylevel HTF; `PB` sau đó phải test lại `CSD/PB` trước, hoặc sweep đỉnh/đáy, hoặc chạm `FVG` rồi đi tiếp.
   - **Đo lực nến Fibo `0.25`:** Nến đơn đóng trên/dưới `0.25` (từ đỉnh/đáy) báo tiếp diễn; cặp 2 nến đóng vượt `0.25` (từ râu về giá đóng cửa) báo đảo chiều.
   - **`SMT Divergence`:** Đối chiếu `Nasdaq`–`SP500` (hoặc `XAU`–`XAG/XAUEUR/XAUGBP`) — chỉ cần 1 bên quét đỉnh/đáy H1 thì xem như cả hai đã quét.
   - **Thanh khoản tin tức:** Đỉnh/đáy mọi cây nến ra tin (`News Released`) đều là `liquidity`.

---

## 3. Kho Ảnh Minh Họa Trong `images/` (`22` PNG)

- **TradingView `Indice Liquidity` (`2` ảnh):**
  - `images/tv_indice_liquidity_page.png`
  - `images/tv_indice_liquidity_chart.png`
- **Discord `#kinh-nghiệm` (`12` ảnh):**
  - `images/mentor_kn_01_quy_tac_3_nen.png`
  - `images/mentor_kn_02_nasdaq_tp_100pt.png`
  - `images/mentor_kn_03_v_shape_recover.png`
  - `images/mentor_kn_05_19h_sweep_truoc_phien.png`
  - `images/mentor_kn_06_m4_fvg_khong_pha.png`
  - `images/mentor_kn_08_csd_pb_1.png`
  - `images/mentor_kn_08_csd_pb_2.png`
  - `images/mentor_kn_10_h1_sap_dong_nen.png`
  - `images/mentor_kn_12_luc_nen_1.png`
  - `images/mentor_kn_12_luc_nen_2.png`
  - `images/mentor_kn_13_smt_1.png`
  - `images/mentor_kn_13_smt_2.png`
- **Discord `#trades` (`8` ảnh):**
  - `images/mentor_tr_01_20h_cr_nasdaq.png`
  - `images/mentor_tr_02_7h_cr_nasdaq.png`
  - `images/mentor_tr_03_13h_cr_nasdaq_1.png`
  - `images/mentor_tr_04_13h_cr_nasdaq_2.png`
  - `images/mentor_tr_05_19h_cr_nasdaq_1.png`
  - `images/mentor_tr_06_19h_cr_nasdaq_2.png`
  - `images/mentor_tr_07_04_11_csd_pb_1.png`
  - `images/mentor_tr_08_04_11_csd_pb_2.png`
