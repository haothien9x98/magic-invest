# Lộ Trình Luyện Tập 4 Tuần, Backtest & Nhật Ký Giao Dịch — Magic Trader Academy

> **Sổ tay thực hành cá nhân dành cho học viên Magic Trader Academy** — Sắp xếp lộ trình học tuần tự từ nền tảng đến thực chiến, ánh xạ chính xác từng video Google Drive `[Bị chặn - Drive view-only]` cần tự mở xem trực tiếp theo từng tuần, quy trình review hàng ngày và mẫu Nhật Ký Giao Dịch Markdown chuẩn hóa.

![Lộ trình học ICT Magic Trader Academy](diagrams/diag_01_lo_trinh_hoc_ict_magic_trader.png)
*Bức tranh tổng thể 4 giai đoạn học tập và rèn luyện của khóa học Magic Trader Academy.*

---

## Nguyên Tắc Học Tập Bắt Buộc

1. **Học tuần tự — Không nhảy cóc:** Lời dặn gốc của `MagicTrader` tại `#kiến-thức-ict`: phải học vững toàn bộ `9` bài nền tảng (`Bài 00`–`Bài 08`) trước khi chuyển sang các tip theo phiên ở `#mẫu-hình-cr-model` và `#mẫu-hình-khác`.
2. **Kết hợp 2 loại nguồn tài liệu:**
   - **✅ Đọc kỹ tài liệu đã trích xuất sẵn:** [Chiến Lược Hoàn Chỉnh](CHIEN_LUOC_GIAO_DICH_ICT_HOAN_CHINH.md), [Bài 7 Phần 3 (`CSD & PB`)](../01_Kien_Thuc_ICT/Bai_07_Order_Block_va_Propulsion_Block/phan_3_csd_va_pb_tom_tat.md), [Bài 8 (`Entry M4`)](../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/entry_engulfing_cemented_tom_tat.md), [Backtest #1 & #2 `7H CRT`](../02_Mau_Hinh_CR_Model/7H_CRT_Swing_Trade/backtest_1_tom_tat.md) và [Kinh Nghiệm Mentor & TradingView](../04_Kinh_Nghiem_va_Backtest_Mentor/README.md).
   - **🔒 Chủ động mở xem trực tiếp trên trình duyệt `21` video Google Drive `[Bị chặn - Drive view-only]`** theo đúng bảng phân công từng tuần bên dưới (vì chủ sở hữu khóa tải xuống & tắt phụ đề nên hệ thống lưu trữ trung thực link gốc để bạn mở xem khi có quyền truy cập).
3. **Ghi chép lại bằng tay (`Bài 8 — 7:16`):** Mentor dặn xem đi xem lại nhiều lần và ghi chép rõ ràng từng điều kiện ra giấy hoặc nhật ký trước khi vào thực hành trên biểu đồ.

---

## Phần 1: Lộ Trình Học & Backtest 4 Tuần Chi Tiết

### Tuần 1: Nền Tảng Thị Trường, Phiên Giao Dịch, FVG & Thanh Khoản (`Bài 00 – Bài 05`)

**Mục tiêu tuần 1:** Hiểu đúng triết lý phương pháp, nắm vững giờ mở/đóng phiên theo mùa (DST), cấu trúc đa khung thời gian, các loại gap (`FVG`, `iFVG`, `Breakaway Gap`), vùng thanh khoản (`Keylevel`) và lý thuyết `CRT`. Cài đặt hoàn chỉnh bộ công cụ trên TradingView.

| Ngày | Nội dung học phần | Video Google Drive cần mở xem trực tiếp (`[Bị chặn - Drive view-only]`) | Tài liệu / Thực hành đối chiếu trong kho |
|---|---|---|---|
| **Ngày 1** | **Bài 00:** Mục tiêu, định hướng & trình tự học phương pháp (`8:11`) | 🔒 [`Bai mo dau.mov`](https://drive.google.com/file/d/1e685OBRVtyBF-TRMX-ei7ni8ApoNcWZS/view?usp=sharing) | Đọc [Bai_00_Mo_Dau/README.md](../01_Kien_Thuc_ICT/Bai_00_Mo_Dau/README.md) & đọc toàn bộ Phần Mở Đầu của [CHIEN_LUOC_GIAO_DICH_ICT_HOAN_CHINH.md](CHIEN_LUOC_GIAO_DICH_ICT_HOAN_CHINH.md). |
| **Ngày 2** | **Bài 01:** Thời gian, phiên giao dịch, chỉ báo giao dịch | 🔒 [Video Bài 01](https://drive.google.com/file/d/19DTs7o_ubNPuJDudhBeVbUN4WjtFGsvv/view?usp=sharing) | Đọc [chi_bao_tradingview_indice_liquidity.md](../04_Kinh_Nghiem_va_Backtest_Mentor/chi_bao_tradingview_indice_liquidity.md), cài `Indice Liquidity by Quyết Nguyễn` + `Engulfing` lên TradingView, chỉnh múi giờ `UTC+7`. |
| **Ngày 3** | **Bài 02:** Khung thời gian giao dịch (`Timeframe`) | 🔒 [Video Bài 02](https://drive.google.com/file/d/1frfpW2lGgd5UKLvU7IfKVLxRFNGQjZgc/view?usp=sharing) | Đối chiếu Sơ đồ [Lịch Phiên & DST](diagrams/diag_02_lich_phien_giao_dich_dst.png) và ghi chú giờ Mùa Hè vs. Mùa Đông cho Asia / London / NY. |
| **Ngày 4** | **Bài 03 (P1 & P2):** `Fair Value Gap`, `Inversion Gap`, `Breakaway Gap` | 🔒 [Phần 1](https://drive.google.com/file/d/1mbJzNuyKmDx90LU2S8S1rIy35cnD6duU/view?usp=sharing)<br>🔒 [Phần 2](https://drive.google.com/file/d/19RoI6dyIQAje1gQvUIhBvvx1tWVoa-PR/view?usp=sharing) | Mở chart `US100` (`H1` & `M4/M5`), thực hành kẻ tay `30` vùng `FVG`, `15` vùng `iFVG` (nến đóng xuyên qua FVG) và nhận diện `Breakaway Gap`. |
| **Ngày 5** | **Bài 04:** Thanh khoản (`Keylevel`) | 🔒 [Video Bài 04](https://drive.google.com/file/d/1m-MrrkVdrU8jvXNsvbgdbbpm8CyQyfSO/view?usp=sharing) | Đọc [Kinh nghiệm #11](../04_Kinh_Nghiem_va_Backtest_Mentor/kinh_nghiem_mentor.md) (*Đỉnh/đáy nến tin tức đều là liquidity*) và bật chỉ báo `Indice Liquidity` kiểm tra `Asia / London / Pre-NY High-Low`. |
| **Ngày 6** | **Bài 05:** `Candle Range Theory (CRT)` | 🔒 [Video Bài 05](https://drive.google.com/file/d/10Ix5V_GiL6r-9RvcXZfjIKX-iPwlGcVs/view?usp=sharing) | Thực hành trên chart `H1` & `7H`: đánh dấu `30` cây nến sweep đỉnh/đáy cây bên trái rồi đóng cửa quay lại bên trong range. |
| **Ngày 7** | **Tổng ôn Tuần 1** | Xem lại đoạn chưa rõ ở Bài 01–05 | Kiểm tra chéo 50 biểu đồ lịch sử: đánh dấu `HTF Keylevel` + `FVG` + `Session Liquidity` sạch sẽ. |

![Lịch phiên giao dịch Asia London New York theo DST](diagrams/diag_02_lich_phien_giao_dich_dst.png)
*Bảng đối chiếu giờ Mùa Hè / Mùa Đông (`UTC+7`) cần thuộc lòng ngay từ Tuần 1.*

---

### Tuần 2: Tín Hiệu Đảo Chiều `CSD`, Tiếp Diễn `PB` & Entry Chuẩn `M4` (`Bài 06 – Bài 08` + Kinh Nghiệm Mentor)

**Mục tiêu tuần 2:** Thành thạo trình tự `Keylevel HTF → CSD → PB (3 điều kiện)`, nắm chắc `SMT Divergence`, kỹ thuật đo lực nến Fibo `0.25`, và phân biệt chuẩn xác `Engulfing` vs. `Cemented High/Low` trên khung `M4`.

| Ngày | Nội dung học phần | Video Google Drive (`[Bị chặn - Drive view-only]`) | Tài liệu ĐÃ XÁC MINH & Bài tập thực hành |
|---|---|---|---|
| **Ngày 1** | **Bài 06:** Tín hiệu đảo chiều `CSD` và `iFVG` | 🔒 [Video Bài 06](https://drive.google.com/file/d/1RCNT_vpynqu36LxrSpyP3IVRYJMSwwwT/view?usp=sharing) | Đọc [Kinh nghiệm #1 & #3](../04_Kinh_Nghiem_va_Backtest_Mentor/kinh_nghiem_mentor.md) (quy tắc phá 3 nến liên tiếp & phản ứng `V-shape recover`). |
| **Ngày 2** | **Bài 07 (P1 & P2):** `Order Block` và `Propulsion Block` | 🔒 [Phần 1](https://drive.google.com/file/d/1DOAG9Uo8IfNMjUkovgyvIJ2n3T5Pw1V5/view?usp=drive_link)<br>🔒 [Phần 2](https://drive.google.com/file/d/1Ts8DHygp62ugrAv4jk7V85dEaDpUb_o4/view?usp=drive_link) | Ghi chép khái niệm nền tảng `OB` & `PB` từ P1–P2 để chuẩn bị ghép vào P3. |
| **Ngày 3** | **Bài 07 (Phần 3 — YouTube `10:59`):** Thực hành `CSD` & 3 điều kiện `PB` | *(Đã trích xuất đầy đủ ✅)* | Đọc kỹ [phan_3_csd_va_pb_tom_tat.md](../01_Kien_Thuc_ICT/Bai_07_Order_Block_va_Propulsion_Block/phan_3_csd_va_pb_tom_tat.md) + đối chiếu [Sơ đồ 03](diagrams/diag_03_cau_truc_csd_va_3_dieu_kien_pb.png). Đánh dấu `30` chuỗi `Keylevel H1 → CSD → PB` trên `US100` & `SP500` `M5`. |
| **Ngày 4** | **Bài 08 (Hướng dẫn chính & YouTube `7:59`):** Thời điểm & Mẫu hình Entry `M4` | 🔒 [Hướng dẫn chính Bài 08](https://drive.google.com/file/d/1DHniCzJkcq11w8pK44e9swyD58nHWk8s/view?usp=sharing) | Đọc kỹ [entry_engulfing_cemented_tom_tat.md](../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/entry_engulfing_cemented_tom_tat.md) + [Sơ đồ 04](diagrams/diag_04_so_sanh_engulfing_vs_cemented_m4.png). Phân loại `50` cặp `Engulfing` vs. `Cemented High/Low` và `20` mẫu lỗi chưa đóng qua Open/râu trên `M4`. |
| **Ngày 5** | **Kinh nghiệm Mentor (`#1 – #13`)** | *(Đã trích xuất đầy đủ ✅)* | Đọc trọn bộ [kinh_nghiem_mentor.md](../04_Kinh_Nghiem_va_Backtest_Mentor/kinh_nghiem_mentor.md): luyện tập đo Fibo `0.25` (`KN #12`), nhận diện `SMT` `US100/SP500` (`KN #13`), và lọc `M4 FVG` (`KN #6`). |
| **Ngày 6–7** | **Tổng ôn Tuần 2 & Kiểm tra bộ lọc** | — | Luyện `Bar Replay` `5` phiên NY gần nhất trên `US100 M4`: kiểm tra quy tắc lọc `20:30 NY Open` và bộ lọc tránh chuỗi `FVG` dựng đứng. |

---

### Tuần 3: Chuyên Sâu Mô Hình Theo Phiên & Backtest `100` Lệnh (`#mẫu-hình-cr-model` & `#mẫu-hình-khác`)

**Mục tiêu tuần 3:** Học trọn bộ các mô hình giao dịch cụ thể theo khung giờ phù hợp với lịch sinh hoạt cá nhân, đối chiếu `2` tuần Backtest `7H CRT Swing Trade`, và hoàn thành tối thiểu **`100` lệnh Backtest** có ghi chép số liệu.

#### A. Bảng Ánh Xạ Video Google Drive Cần Mở Xem Ở Tuần 3 (`[Bị chặn - Drive view-only]`)

| Ngày | Nhóm mô hình | Video Google Drive cần mở trực tiếp | Tài liệu ĐÃ XÁC MINH đi kèm để đối chiếu |
|---|---|---|---|
| **Ngày 1** | **`6H - 7H AM CR Model`** & **`13H - 14H PM CR Model`** | 🔒 [`6H-7H AM`: Hướng dẫn](https://drive.google.com/file/d/1EO_9SebE7PU_SVWXigskxul-SZHJIe9L/view?usp=sharing)<br>🔒 [`6H-7H AM`: Ví dụ](https://drive.google.com/file/d/1fcQqDDMA-v4gjaQ1oMTgUbxTqiC46RGr/view?usp=sharing)<br>🔒 [`13H-14H PM`: Hướng dẫn](https://drive.google.com/file/d/1P75Sxf5xkhIk0tvKoxjhXc7yprwjrBjg/view?usp=sharing) | Đọc [02_Mau_Hinh_CR_Model/README.md](../02_Mau_Hinh_CR_Model/README.md) + mục `#41`, `#42` trong [trades_va_backtest_mentor.md](../04_Kinh_Nghiem_va_Backtest_Mentor/trades_va_backtest_mentor.md). |
| **Ngày 2** | **`19H - 20H PM CR Model`** (Trọng tâm NY) | 🔒 [`19H-20H PM`: Hướng dẫn](https://drive.google.com/file/d/1eENYyUFKhKenwF_OKGimv6GJfvYSw4Rt/view?usp=sharing) | Đọc [Sơ đồ 05](diagrams/diag_05_luu_do_quyet_dinh_vao_lenh_cr_model.png) + `Kinh nghiệm #4, #5` + `#40, #43` trong [trades_va_backtest_mentor.md](../04_Kinh_Nghiem_va_Backtest_Mentor/trades_va_backtest_mentor.md). |
| **Ngày 3** | **`7H CRT Swing Trade Model`** | 🔒 [`7H CRT`: Hướng dẫn](https://drive.google.com/file/d/1LbeAOIOtPkNyGlulSQWQFYDeWV4RclnL/view?usp=sharing) | Đọc kỹ [backtest_1_tom_tat.md](../02_Mau_Hinh_CR_Model/7H_CRT_Swing_Trade/backtest_1_tom_tat.md) (`US100` `+$3,300`) & [backtest_2_tom_tat.md](../02_Mau_Hinh_CR_Model/7H_CRT_Swing_Trade/backtest_2_tom_tat.md) (`XAUUSD` `+$3,000`) + [Sơ đồ 06](diagrams/diag_06_quy_trinh_7h_crt_swing_trade.png). |
| **Ngày 4** | **`#mẫu-hình-khác` (5 Chiến lược mở rộng)** | 🔒 [`Premarket Asia`](https://drive.google.com/file/d/1BtskKfTai7SsCsXNQWMpuJOROCaKvi7z/view?usp=sharing)<br>🔒 [`NY Indices & Gold`](https://drive.google.com/file/d/1UYhRfgnLMqsDr-5_-38VLRZwTgL2kN3_/view?usp=sharing)<br>🔒 [`Magic Model`](https://drive.google.com/file/d/1lYAS-9DVNhj9laKIPItCasSF53kAkl1S/view?usp=sharing)<br>🔒 [`Magic Lines`](https://drive.google.com/file/d/1AoL6EBx6G-ndyFgGNVP19jLE2P0s4hN-/view?usp=sharing)<br>🔒 [`H1 Trading Strategy`](https://drive.google.com/file/d/1IdksMQ_YCPmHjlhR98God_N4pHWv_Ltf/view?usp=sharing) | Đọc [03_Mau_Hinh_Khac/README.md](../03_Mau_Hinh_Khac/README.md), [chi_bao_tradingview_indice_liquidity.md](../04_Kinh_Nghiem_va_Backtest_Mentor/chi_bao_tradingview_indice_liquidity.md) và Phần 2 của [CHIEN_LUOC_GIAO_DICH_ICT_HOAN_CHINH.md](CHIEN_LUOC_GIAO_DICH_ICT_HOAN_CHINH.md). |
| **Ngày 5–7** | **Backtest Thực Chiến `100` Lệnh** | Chọn xem thêm trong `26` video YouTube tại [trades_va_backtest_mentor.md](../04_Kinh_Nghiem_va_Backtest_Mentor/trades_va_backtest_mentor.md#phần-3--danh-sách-đầy-đủ-26-video-backtest--trade-recap-trong-backtest) (đặc biệt `#24` `NAS100 H1-M3`, `#25` `NAS100 Asia`, `#26` `XAU D1-M15`). | Dùng TradingView **Bar Replay** chạy tối thiểu **`100` lệnh** cho **01 mô hình chủ lực** tự chọn (khuyến nghị: `19H–20H PM CR Model` trên `US100 M4` hoặc `7H CRT Swing Trade` trên `US100/XAU M5`). |

#### B. Tiêu Chuẩn Nghiệm Thu Sau `100` Lệnh Backtest
- Ghi lại đủ `100` lệnh vào bảng thống kê (không bỏ qua các lệnh SL!).
- Thống kê rõ:
  - **Win Rate (%)**, **Tổng số R ròng (`Net R`)**, **Chuỗi thua liên tiếp lớn nhất (`Max Consecutive Losses`)**.
  - **Tỷ lệ tuân thủ Checklist 6 bước (%):** Bao nhiêu lệnh thua xảy ra do **lỗi vi phạm quy tắc** (vào trước `20:30`, bắt ngược chuỗi `FVG` mạnh, vào khi nến chưa đóng) so với lệnh thua đúng xác suất?
- Chỉ chuyển sang Tuần 4 khi dữ liệu `100` lệnh Backtest cho **kỳ vọng dương (`Net R > 0`)** và **tỷ lệ tuân thủ quy tắc ≥ `90%`**.

---

### Tuần 4: Forward Test Demo Có Kỷ Luật & Tinh Chỉnh Trading Plan Cá Nhân

**Mục tiêu tuần 4:** Áp dụng đúng quy trình ngoài đời thực (nến chạy live theo thời gian thực, không tua nhanh) trên tài khoản Demo (hoặc tài khoản thử thách nhỏ) trước khi giao dịch vốn thật / quỹ.

1. **Chốt Trading Plan cố định cho bản thân (theo mẫu *Kinh nghiệm #4*):**
   - Chọn tối đa **`1–2` sản phẩm** (ví dụ: `US100` + đối chiếu `SMT` với `SP500`, hoặc `XAUUSD`).
   - Chọn **`1` khung giờ cố định** phù hợp lịch làm việc cá nhân (ví dụ: chỉ ngồi máy `20:15 – 23:30` cho phiên NY, hoặc `06:45 – 09:30` cho `6H–7H AM`).
   - Khóa cứng **`Risk = 0.5% – 1%` / lệnh** (hoặc con số USD cố định như `$500` ở tài khoản thử/demo), **tối đa `2` lệnh/ngày**, **Lệnh 1 Win → Nghỉ**.
2. **Thực chiến `2–4` tuần Forward Test:**
   - Mọi lệnh thực tế đều phải đi qua **Checklist 6 bước** ở [Sơ đồ 07](diagrams/diag_07_quan_tri_von_va_checklist_giao_dich.png) *trước khi đặt lệnh* và ghi vào **Nhật Ký Giao Dịch** bên dưới *ngay sau khi đóng phiên*.
3. **Đánh giá cuối Tuần 4:**
   - Đối chiếu với kỳ vọng chuẩn của Mentor: mỗi tuần đạt từ **`3` ngày Win** (hoặc `Net R >= +2R` đến `+6R`), không có bất kỳ lệnh nào gỡ lỗ hay vượt quá `2 lệnh/ngày` → đủ điều kiện giữ kỷ luật bước sang tài khoản quỹ/thực.

![Quản trị vốn và checklist 6 bước vào lệnh](diagrams/diag_07_quan_tri_von_va_checklist_giao_dich.png)
*Bảng quản trị rủi ro và Checklist 6 bước bắt buộc áp dụng cho mọi lệnh Forward Test ở Tuần 4.*

---

## Phần 2: Quy Trình Ôn Tập & Giao Dịch Hàng Ngày (`Daily Routine`)

### Giai Đoạn 1 — Trước Giờ Giao Dịch (`Pre-Session` · `15–20` Phút)
1. **Kiểm tra lịch tin tức kinh tế trong ngày (`CPI`, `Non-Farm`, `FOMC`, tin `19:30`...):** Ghi chú giờ ra tin mạnh để tránh bị giật râu bất ngờ và đánh dấu đỉnh/đáy cây nến tin tức trước đó làm thanh khoản (*Kinh nghiệm #11*).
2. **Kiểm tra mùa hè / mùa đông (DST):** Xác nhận đúng khung giờ nến `H1` / `7H` và mốc lọc `20:30` (hè) hay `21:30` (đông).
3. **Vẽ bản đồ thanh khoản trên `HTF` (`H1` / `7H` / `D1`):**
   - Kiểm tra các đường còn kéo dài chưa bị cắt cụt trên chỉ báo `Indice Liquidity` (`Asia High/Low`, `London High/Low`, `Pre-NY High/Low`).
   - Đánh dấu `H1/7H FVG`, `Inside Bar`, vùng `EQ 50%` và mở song song chart cặp tương quan (`US100` ↔ `SP500`, hoặc `XAU` ↔ `XAG/XAUEUR`).
4. **Đọc to Checklist 6 bước** và đặt mức rủi ro cố định cho ngày hôm nay.

### Giai Đoạn 2 — Trong Giờ Giao Dịch (`In-Session`)
1. **Chỉ nhìn đúng khung Entry (`M4` cho CR/Magic Model, `M5` cho `7H CRT` & `CSD/PB`).** Không nhảy loạn xuống `M1` vì nhiễu (trừ khi đã chạm vùng test `PB` trên `M5` và chủ động tinh chỉnh `M1/M2` theo Bài 7 P3).
2. **Đặt Alert TradingView** tại các vùng đỉnh/đáy `H1` hoặc đường `Indice Liquidity` thay vì dán mắt liên tục vào từng cây nến.
3. **Khi giá chạm vùng:** Đi lần lượt **Bước 3 → Bước 4 → Bước 5 → Bước 6** của Checklist. Nếu có chuỗi `FVG` ngược hướng quá mạnh → **đóng lệnh chờ, không bấm**.
4. **Sau khi khớp lệnh:** Cài đủ `SL` & `TP` (`1.5R` hoặc `2R`), **tuyệt đối không kéo giãn SL**. Nếu Lệnh 1 **WIN** → tắt TradingView nghỉ ngay. Nếu Lệnh 1 **SL/BE** → chỉ vào tối đa thêm **1 lệnh nữa** khi còn cấu trúc hợp lệ. Nếu đánh **quỹ Futures** theo `7H CRT` → đặt báo thức **`23:55`** để đóng lệnh đúng **`00:00`**.

### Giai Đoạn 3 — Sau Giờ Giao Dịch (`Post-Session` · `10–15` Phút Cuối Ngày)
1. **Chụp lại 2 ảnh chart** (ảnh khung `HTF H1/7H` và ảnh khung `Entry M4/M5` có vẽ rõ Entry/SL/TP).
2. **Điền đầy đủ Nhật Ký Giao Dịch Markdown** theo mẫu ở Phần 3 ngay trong ngày khi ký ức thị trường còn mới.
3. **Tự chấm điểm kỷ luật (`Đúng quy tắc: Có / Không`)** tách biệt hoàn toàn với kết quả thắng/thua tiền bạc:
   - *Lệnh thua nhưng đúng 100% quy tắc = Giao dịch TỐT (chi phí xác suất).*
   - *Lệnh thắng nhưng phá quy tắc (FOMO, bỏ lọc `20:30`, không SL) = Giao dịch XẤU cần sửa ngay.*

---

## Phần 3: Mẫu Nhật Ký Giao Dịch Markdown (`Trade Journal Template`)

Sao chép mẫu dưới đây cho mỗi ngày / tuần thực hành và lưu thành các file nhật ký theo tuần (ví dụ: `nhat_ky_tuan_01.md`).

### A. Mẫu Ghi Chép Từng Lệnh (`Copy-Paste Cho Mỗi Lệnh`)

```markdown
### Lệnh #[Số] — Ngày [DD/MM/YYYY] | [Cặp: US100 / XAUUSD / SP500] | [BUY / SELL]

- **Mô hình áp dụng:** `[19H-20H CR / 6H-7H AM CR / 13H-14H PM CR / 7H CRT Swing / Magic Model / CSD-PB]`
- **Phiên & Giờ mùa:** `[Asia / London / New York]` · `[Mùa Hè 20:30 / Mùa Đông 21:30]`
- **Tin tức trong phiên:** `[Không có / Có tin ... lúc HH:MM]`

#### 1. Kiểm Tra Checklist 6 Bước Trước Khi Vào Lệnh
- [ ] **B1 (Đúng giờ & lọc 20:30):** Cây `H1` / `OP` `[giờ]`. Không vào trước `20:30`/`21:30`.
- [ ] **B2 (Keylevel HTF):** `[VD: Đáy H1 19h + H1 FVG / Pre-NY Low / OP 19:00 & EQ 50%]`
- [ ] **B3 (Sweep & SMT):** `[VD: Đã sweep Pre-NY Low + SMT SP500 chưa quét / Candle Formation tạo râu dưới trước]`
- [ ] **B4 (Bộ lọc động lượng):** Không có chuỗi FVG dựng đứng ngược hướng? `[Đạt / Không]` · Phản ứng `[V-shape / Bình thường]`
- [ ] **B5 (Tín hiệu đóng nến Entry):** Khung `[M4 / M5]` · Mẫu hình `[Engulfing / Cemented High-Low / CSD / iFVG / PB ĐK 1-2-3]`
- [ ] **B6 (Risk & TP):** Risk cố định `[...$ / ...%]` · SL `[... pts]` · TP cố định `[1R / 1.5R / 2R]`

#### 2. Thông Số & Kết Quả Thực Tế
- **Giờ vào lệnh:** `[HH:MM]` | **Giờ đóng lệnh:** `[HH:MM]` *(Lưu ý 00:00 nếu Futures)*
- **Entry:** `[...]` | **SL:** `[...]` | **TP:** `[...]`
- **Quản lý lệnh giữa chừng:** `[Giữ nguyên / Dời BE tại 1.5R / Cắt lúc 00:00]`
- **Kết quả:** `[WIN / LOSS / BE]` · **`[+...R / -...R]`** · **`[+... USD]`**
- **Ảnh chụp biểu đồ (HTF & Entry):** `[link ảnh trước & sau khi đóng lệnh]`

#### 3. Tự Đánh Giá Kỷ Luật & Bài Học
- **Tuân thủ 100% quy tắc Checklist?** `[CÓ / KHÔNG — nếu Không, nêu rõ lỗi vi phạm]`
- **Trạng thái tâm lý trước & sau lệnh:** `[Bình tĩnh / FOMO / Tiếc nuối / Cay cú muốn gỡ]`
- **1 bài học rút ra từ lệnh này:** `[Ghi ngắn gọn 1–2 câu để lần sau áp dụng]`
```

---

### B. Mẫu Bảng Tổng Kết Tuần (`Weekly Review Template`)

```markdown
## Tổng Kết Tuần [Tuần số] (`[DD/MM]` – `[DD/MM/YYYY]`)

| Thứ / Ngày | Số lệnh | Hướng & Mô hình | Kết quả từng lệnh (`R`) | Tổng ngày (`R` / `USD`) | Đúng quy tắc (`Y/N`) | Ghi chú sai sót / điểm sáng |
|---|---|---|---|---|---|---|
| **Thứ Hai** (`.../..`) | `0` | — | — | `0R` | `Y` | — |
| **Thứ Ba** (`.../..`) | `0` | — | — | `0R` | `Y` | — |
| **Thứ Tư** (`.../..`) | `0` | — | — | `0R` | `Y` | — |
| **Thứ Năm** (`.../..`) | `0` | — | — | `0R` | `Y` | — |
| **Thứ Sáu** (`.../..`) | `0` | — | — | `0R` | `Y` | — |
| **CẢ TUẦN** | **`0` lệnh** | **`0W – 0L – 0BE`** | **Win Rate: `0%`** | **`+0.00R` (`+$0`)** | **Kỷ luật: `.../5` ngày** | Mục tiêu Mentor: `≥ 3 ngày Win` |

### Câu Hỏi Tự Vấn Cuối Tuần
1. Tuần này mình có ngày nào vào quá `2 lệnh/ngày` hoặc đánh trả thù sau khi thua Lệnh 1 không?
2. Các lệnh thua tuần này thuộc nhóm **rủi ro xác suất đúng bài** hay **lỗi phá quy tắc** (chuỗi FVG mạnh, vào trước `20:30`, nến chưa đóng)?
3. Hành động cụ thể cần cải thiện ở tuần kế tiếp là gì?
```
