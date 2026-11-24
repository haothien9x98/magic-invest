# Thư Viện Sơ Đồ Kỹ Thuật ICT — Magic Trader Academy (`1600×900`)

Thư mục này lưu trữ trọn bộ **7 sơ đồ & biểu đồ kỹ thuật tiếng Việt** (độ phân giải chuẩn `1600×900` PNG), được tổng hợp trực tiếp từ các tài liệu đã xác minh trong khóa học **Magic Trader Academy** (`Bài 7 Phần 3`, `Bài 8`, `Backtest #1 & #2` của `7H CRT Swing Trade Model`, và mục lục `#kiến-thức-ict`, `#mẫu-hình-cr-model`, `#mẫu-hình-khác`).

---

## Mục Lục 7 Sơ Đồ

| STT | File Sơ Đồ | Chủ Đề & Nội Dung Chính | Nguồn Đối Chiếu |
|---|---|---|---|
| **01** | [diag_01_lo_trinh_hoc_ict_magic_trader.png](diag_01_lo_trinh_hoc_ict_magic_trader.png) | **Lộ Trình Học ICT Magic Trader Academy:** Pipeline 4 giai đoạn từ 9 bài nền tảng (`#kiến-thức-ict`) → 4 mô hình (`#mẫu-hình-cr-model`) → 5 chiến lược (`#mẫu-hình-khác` + TradingView script) → Backtest & Thực chiến, phân tách rõ tài liệu YouTube đã trích xuất và video Google Drive view-only. | [README.md](../../README.md), [01_Kien_Thuc_ICT](../../01_Kien_Thuc_ICT/README.md), [02_Mau_Hinh_CR_Model](../../02_Mau_Hinh_CR_Model/README.md), [03_Mau_Hinh_Khac](../../03_Mau_Hinh_Khac/README.md) |
| **02** | [diag_02_lich_phien_giao_dich_dst.png](diag_02_lich_phien_giao_dich_dst.png) | **Lịch Phiên Giao Dịch Asia – London – New York & Quy Tắc DST (Giờ VN `UTC+7`):** Đối chiếu chi tiết **Mùa Hè (DST)** vs. **Mùa Đông (+1h)** cho `6H–7H AM CR Model` (cố định), `13H–14H / 14H–15H PM CR`, `19H–20H / 20H–21H PM CR`, mốc lọc cứng `20:30 NY Open` (`21:30` đông), `Magic Model` (`XAU 7h`, `US100/SP500 20h/21h`), `Magic Lines` (`11h, 12h, 19h, 20h, 21h`) và `7H CRT Swing Trade`. | [Bài 8](../../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/entry_engulfing_cemented_tom_tat.md), [02_Mau_Hinh_CR_Model](../../02_Mau_Hinh_CR_Model/README.md), [03_Mau_Hinh_Khac](../../03_Mau_Hinh_Khac/README.md) |
| **03** | [diag_03_cau_truc_csd_va_3_dieu_kien_pb.png](diag_03_cau_truc_csd_va_3_dieu_kien_pb.png) | **Cấu Trúc Đảo Chiều CSD & 3 Điều Kiện Hình Thành Propulsion Block (PB):** Biểu đồ nến `M5` minh họa trình tự `Keylevel H1` → `CSD` (phá chuỗi nến ngược chiều cuối) → chuỗi `PB` thỏa ≥ 1/3 điều kiện (`① Test CSD/PB cũ`, `② Test FVG`, `③ Sweep đáy/đỉnh cục bộ`) kèm phân kỳ `SMT Divergence` (`US100` vs. `SP500`) và cách chọn lọc `SL` / tinh chỉnh `M1–M2`. | [Bài 7 Phần 3](../../01_Kien_Thuc_ICT/Bai_07_Order_Block_va_Propulsion_Block/phan_3_csd_va_pb_tom_tat.md) |
| **04** | [diag_04_so_sanh_engulfing_vs_cemented_m4.png](diag_04_so_sanh_engulfing_vs_cemented_m4.png) | **So Sánh Trực Quan Entry `M4`: Engulfing vs. Cemented High/Low:** Minh họa cả 2 chiều **Buy** (sau quét đáy H1) & **Sell** (sau quét đỉnh H1) trên khung `M4`: phân biệt `Engulfing` (đóng vượt giá mở cửa cây trước, có chỉ báo TV) vs. `Cemented High/Low` (thân nến đóng vượt cả râu đỉnh/đáy cây bên trái, tự quan sát) kèm 2 mẫu hình lỗi cần tránh. | [Bài 8](../../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/entry_engulfing_cemented_tom_tat.md) |
| **05** | [diag_05_luu_do_quyet_dinh_vao_lenh_cr_model.png](diag_05_luu_do_quyet_dinh_vao_lenh_cr_model.png) | **Lưu Đồ Ra Quyết Định Vào Lệnh CR Model / Magic Model (`H1 → M4`):** Quy trình từng bước: Chọn nến `H1` theo phiên → Kiểm tra quét cây `19h` trước `20:30 NY Open` (nếu có bỏ cây `19h` chờ cây `20h`) → Kiểm tra chuỗi `FVG` dựng đứng ngược hướng → Chờ nến `M4` đóng `Engulfing / Cemented` → Đặt/bóp `SL` & cài `TP` cố định `1.5R` (hoặc `1R`). | [Bài 8](../../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/entry_engulfing_cemented_tom_tat.md), [02_Mau_Hinh_CR_Model](../../02_Mau_Hinh_CR_Model/README.md) |
| **06** | [diag_06_quy_trinh_7h_crt_swing_trade.png](diag_06_quy_trinh_7h_crt_swing_trade.png) | **Quy Trình Thực Chiến `7H CRT Swing Trade Model` (`7H → M5`):** Tổng hợp chuẩn xác từ 2 video Backtest YouTube (`US100` & `XAUUSD`): Khung `7H` & mốc `OP` (`19:00` US100 FXCM / `18:00` XAUUSD OANDA), nguyên lý *Candle Formation* (tạo râu nào trước & *Counter-trend*), tín hiệu `M5` (`Sweep / SMT + CSD / iFVG / Breakaway Gap / PB`), quản trị `$500/lệnh`, `TP 2R`, luật cắt `00:00` quỹ Futures và thống kê 2 tuần (`8W–3L`, `+12.64R`, `+$6,300`). | [Backtest #1](../../02_Mau_Hinh_CR_Model/7H_CRT_Swing_Trade/backtest_1_tom_tat.md), [Backtest #2](../../02_Mau_Hinh_CR_Model/7H_CRT_Swing_Trade/backtest_2_tom_tat.md) |
| **07** | [diag_07_quan_tri_von_va_checklist_giao_dich.png](diag_07_quan_tri_von_va_checklist_giao_dich.png) | **Bảng Quản Trị Vốn & Checklist 6 Bước Trước Khi Bấm Nút Vào Lệnh:** Bảng so sánh SL/TP cho từng chiến lược (`1R–1.5R` vs. `2R` Swing vs. `PB` theo Keylevel), 4 nguyên tắc kỷ luật sống còn (bỏ lệnh SL dài, tránh chuỗi FVG ngược chiều, chấp nhận SL, đúng giờ) và Checklist 6 bước kiểm tra bắt buộc trước khi vào lệnh. | [Bài 7 Phần 3](../../01_Kien_Thuc_ICT/Bai_07_Order_Block_va_Propulsion_Block/phan_3_csd_va_pb_tom_tat.md), [Bài 8](../../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/entry_engulfing_cemented_tom_tat.md), [Backtest #1 & #2](../../02_Mau_Hinh_CR_Model/7H_CRT_Swing_Trade/backtest_1_tom_tat.md) |

---

## Xem Nhanh Toàn Bộ Sơ Đồ

### 1. Lộ Trình Học ICT (`diag_01`)
![Lộ trình học ICT Magic Trader Academy](diag_01_lo_trinh_hoc_ict_magic_trader.png)

### 2. Lịch Phiên Giao Dịch & Quy Tắc DST (`diag_02`)
![Lịch phiên giao dịch Asia London New York theo DST](diag_02_lich_phien_giao_dich_dst.png)

### 3. Cấu Trúc CSD & 3 Điều Kiện Propulsion Block (`diag_03`)
![Cấu trúc CSD và 3 điều kiện PB](diag_03_cau_truc_csd_va_3_dieu_kien_pb.png)

### 4. So Sánh Entry M4: Engulfing vs. Cemented High/Low (`diag_04`)
![So sánh Engulfing và Cemented High Low trên M4](diag_04_so_sanh_engulfing_vs_cemented_m4.png)

### 5. Lưu Đồ Ra Quyết Định Vào Lệnh CR Model / Magic Model (`diag_05`)
![Lưu đồ quyết định vào lệnh CR Model và Magic Model](diag_05_luu_do_quyet_dinh_vao_lenh_cr_model.png)

### 6. Quy Trình 7H CRT Swing Trade Model (`diag_06`)
![Quy trình 7H CRT Swing Trade Model](diag_06_quy_trinh_7h_crt_swing_trade.png)

### 7. Quản Trị Vốn & Checklist 6 Bước Trước Khi Vào Lệnh (`diag_07`)
![Quản trị vốn và checklist 6 bước vào lệnh](diag_07_quan_tri_von_va_checklist_giao_dich.png)
