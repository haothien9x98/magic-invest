# Chiến Lược Giao Dịch ICT Hoàn Chỉnh — Magic Trader Academy Playbook

> **Tài liệu tổng hợp học tập & thực chiến cá nhân** — Hệ thống hóa toàn bộ kiến thức, quy trình vào lệnh theo phiên, mẫu hình nến, kinh nghiệm thực chiến từ Mentor (`MagicTrader`) và công cụ TradingView trong khóa học **Magic Trader Academy**.

---

## Quy Ước Minh Bạch Nguồn Dữ Liệu

Để đảm bảo tính trung thực tuyệt đối trong quá trình học tập và giao dịch, tài liệu này phân tách rạch ròi hai nhóm nguồn:

- **✅ Nguồn đã xác minh trực tiếp trong kho tài liệu:**
  1. **Bài 7 (Phần 3 — YouTube `10:59`):** Tín hiệu đảo chiều `CSD` và tiếp diễn `PB` ([xem tóm tắt](../01_Kien_Thuc_ICT/Bai_07_Order_Block_va_Propulsion_Block/phan_3_csd_va_pb_tom_tat.md)).
  2. **Bài 8 (YouTube `7:59`):** Quy chuẩn Entry trên khung `M4` bằng `Engulfing` hoặc `Cemented High/Low`, quy tắc `20:30 NY Open` và bộ lọc chuỗi `FVG` ([xem tóm tắt](../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/entry_engulfing_cemented_tom_tat.md)).
  3. **`7H CRT Swing Trade Model` (2 Video Backtest YouTube):** Backtest #1 trên `US100` ([`backtest_1_tom_tat.md`](../02_Mau_Hinh_CR_Model/7H_CRT_Swing_Trade/backtest_1_tom_tat.md)) và Backtest #2 trên `XAUUSD` ([`backtest_2_tom_tat.md`](../02_Mau_Hinh_CR_Model/7H_CRT_Swing_Trade/backtest_2_tom_tat.md)).
  4. **Kênh Mentor Discord (`#kinh-nghiệm` 14 bài, `#trades` 45 nhật ký, `#backtest` 26 video) & TradingView Script `Indice Liquidity by Quyết Nguyễn`:** Tổng hợp đầy đủ tại [04_Kinh_Nghiem_va_Backtest_Mentor](../04_Kinh_Nghiem_va_Backtest_Mentor/README.md).
  5. **Thông số tổng quan chính thức** từ các bài đăng Discord `#kiến-thức-ict`, `#mẫu-hình-cr-model`, `#mẫu-hình-khác`.
- **🔒 Nguồn `[Bị chặn - Drive view-only]`:**
  - `11` video Google Drive trong `#kiến-thức-ict` (`Bài 00–06`, `Bài 07 P1–P2`, `Bài 08 Hướng dẫn chính`), `5` video Google Drive trong `#mẫu-hình-cr-model`, và `5` video Google Drive trong `#mẫu-hình-khác` đều khóa tải xuống và không có bản chép lời/CC. Tài liệu **không suy đoán hay bịa nội dung** cho các video này; toàn bộ link gốc được giữ nguyên trong từng mục và trong [Lộ Trình Luyện Tập 4 Tuần](LO_TRINH_LUYEN_TAP_VA_BACKTEST.md) để học viên mở xem trực tiếp trên trình duyệt.

![Lộ trình học ICT Magic Trader Academy từ nền tảng đến thực chiến](diagrams/diag_01_lo_trinh_hoc_ict_magic_trader.png)
*Sơ đồ 1 — Bức tranh toàn cảnh 4 giai đoạn học ICT tại Magic Trader Academy: 9 bài nền tảng (`#kiến-thức-ict`) → 4 mô hình `CR Model` → 5 chiến lược mở rộng (`#mẫu-hình-khác` + TradingView script) → Backtest & Thực chiến.*

---

## Mục Lục Nhanh

1. [Phần 1: Hệ Thống 3 Trụ Cột Cốt Lõi (`Keylevel HTF` → `CSD / PB` → `M4 / LTF Entry`)](#phần-1-hệ-thống-3-trụ-cột-cốt-lõi-keylevel-htf--csd--pb--m4--ltf-entry)
2. [Phần 2: Chiến Lược Theo Từng Phiên & Mô Hình Cụ Thể (Kèm Bảng Giờ Mùa Hè / Mùa Đông)](#phần-2-chiến-lược-theo-từng-phiên--mô-hình-cụ-thể-kèm-bảng-giờ-mùa-hè--mùa-đông)
3. [Phần 3: Quy Tắc Vào Lệnh Chi Tiết & Bộ Lọc Thực Chiến (`M4` & `M5`)](#phần-3-quy-tắc-vào-lệnh-chi-tiết--bộ-lọc-thực-chiến-m4--m5)
4. [Phần 4: Tổng Hợp Thực Chiến Từ 2 Tuần Backtest `7H CRT`, Kinh Nghiệm Mentor & Công Cụ TradingView](#phần-4-tổng-hợp-thực-chiến-từ-2-tuần-backtest-7h-crt-kinh-nghiệm-mentor--công-cụ-tradingview)
5. [Phần 5: Quản Trị Vốn, RR Cố Định, Quản Lý Stop Loss & Tâm Lý Giao Dịch](#phần-5-quản-trị-vốn-rr-cố-định-quản-lý-stop-loss--tâm-lý-giao-dịch)
6. [Phần 6: Checklist 6 Bước Trước Giờ Giao Dịch & Quy Tắc Kỷ Luật](#phần-6-checklist-6-bước-trước-giờ-giao-dịch--quy-tắc-kỷ-luật)

---

## Phần 1: Hệ Thống 3 Trụ Cột Cốt Lõi (`Keylevel HTF` → `CSD / PB` → `M4 / LTF Entry`)

Xuyên suốt từ *Bài 7 (Phần 3)*, *Bài 8*, *Kinh nghiệm #7, #8* đến các setup trong `#trades`, toàn bộ phương pháp ICT của Magic Trader Academy vận hành theo một **trình tự nhân quả bất biến gồm 3 trụ cột**:

> **Nguyên tắc vàng (Bài 7 P3 & Kinh nghiệm #8):** Phải có **`Keylevel HTF`** trước → xuất hiện tín hiệu đảo chiều **`CSD`** tại Keylevel → rồi mới hình thành chuỗi tiếp diễn **`PB`** hoặc mẫu hình **Entry khung nhỏ (`M4 / M5`)**. Tuyệt đối không tìm `CSD` hay `PB` ở vùng giá lơ lửng giữa khoảng trống không có thanh khoản!

![Sơ đồ tổng quan hai kịch bản Keylevel, CSD và chuỗi PB](../01_Kien_Thuc_ICT/Bai_07_Order_Block_va_Propulsion_Block/images/p3_01_so_do_tong_quan_csd_pb.png)
*Biểu đồ minh họa gốc từ Bài 7 (Phần 3) — Hai kịch bản đảo chiều giảm (trái) và đảo chiều tăng (phải): giá chạm đường đỏ `keylevel`, phá tạo `csd` đầu tiên, sau đó liên tiếp tạo các `pb` dọc theo xu hướng mới (kết hợp các vùng `FVG` màu cam).*

### Trụ Cột 1: `Keylevel HTF` & Bản Đồ Thanh Khoản (`Liquidity`)

*Lưu ý minh bạch: Chi tiết khái niệm lý thuyết gốc trong `Bài 03 (FVG)` và `Bài 04 (Thanh khoản/Keylevel)` nằm ở các video Google Drive `[Bị chặn - Drive view-only]`. Phần dưới đây tổng hợp các loại Keylevel đã được xác minh trực tiếp qua Bài 7 P3, Bài 8, TradingView `Indice Liquidity`, 2 Backtest `7H CRT`, `#kinh-nghiệm` và `#trades`.*

1. **Các loại `Keylevel HTF` trọng yếu thường dùng (`H1`, `H4`, `D1`, `7H`):**
   - **Đỉnh / Đáy nến khung lớn:** Đỉnh/đáy cây nến `H1` của mô hình `CR Model` (`6h/7h`, `13h/14h`, `19h/20h`), đỉnh/đáy swing `H1/H4/D1`, hoặc đỉnh/đáy `7H`.
   - **Vùng mất cân bằng khung lớn (`HTF FVG`):** Hộp `H1 FVG`, `H4 FVG`, `7H FVG` — đặc biệt mạnh khi hợp lưu cùng cú sweep đỉnh/đáy (như các lệnh `#41`, `#42`, `#43` trong `#trades`).
   - **Thanh khoản theo phiên (`Session / Premarket Liquidity`):** `Asia High/Low` (`07:00–12:00`), `London High/Low` (`14:00–17:00`), `Pre-NY High/Low` (`18:00–20:30` mùa hè) — được vẽ tự động bởi chỉ báo `Indice Liquidity by Quyết Nguyễn`.
   - **Thanh khoản tin tức (`Kinh nghiệm #11`):** *"Đỉnh/Đáy của tất cả các cây nến có tin (`news released`) đều là thanh khoản (`liquidity`)."*
2. **Xác nhận bổ trợ `SMT Divergence` (`Bài 7 P3` & `Kinh nghiệm #13`):**
   - Với chỉ số chứng khoán Mỹ: đối chiếu đồng thời **`Nasdaq (US100)`** và **`SP500`**. Chỉ cần **1 bên đã quét** đỉnh/đáy `H1` (hoặc `7H`) trong khi bên kia giữ đỉnh/đáy không quét → **xem như cả 2 cặp đều đã quét**, đủ điều kiện tìm điểm vào lệnh bình thường.
   - Với Vàng (**`XAU`**): đối chiếu tương quan với **`XAGUSD`**, **`XAUEUR`**, hoặc **`XAUGBP`**.
3. **Đọc lực nến bằng Fibonacci `0.25` (`Kinh nghiệm #12`):**
   - **Đo lực tiếp diễn trên 1 cây nến đơn:** Kéo Fibo từ đầu râu ngược (đáy = `1` với nến tăng; đỉnh = `1` với nến giảm) đến cực đối diện (`0`). Nếu giá đóng cửa nằm vượt mốc `0.25` (râu cản nhỏ hơn `25%` toàn nến) → lực còn rất khỏe, xác suất nến sau tiếp diễn cao; ngược lại nếu đóng cửa thụt lại bên trong `0.25` → lực đã suy yếu.
   - **Đo xác suất đảo chiều qua cặp 2 nến:** Kéo Fibo từ đầu râu (`1`) đến giá đóng cửa (`0`) của cây nến trước; nếu cây nến kế tiếp đóng cửa xuyên qua mốc `0.25` theo chiều ngược lại → xác suất đảo chiều cao (có sweep đỉnh/đáy hoặc không đều chấp nhận được).

![Xác định Keylevel đáy H1 trên US100](../01_Kien_Thuc_ICT/Bai_07_Order_Block_va_Propulsion_Block/images/p3_02_keylevel_h1_us100.png)
*Xác định Keylevel đáy `H1` trên `US100` (`Bài 7 P3`): bên trái là đáy `H1` (`~26,713.6`), bên phải là khung `M5` chờ giá đâm xuống chạm/quét đáy đó trước khi tìm `CSD`.*

![Minh họa SMT tăng giữa Nasdaq và SP500](../04_Kinh_Nghiem_va_Backtest_Mentor/images/mentor_kn_13_smt_1.png)
*`Kinh nghiệm #13` — Minh họa `SMT Divergence` chiều tăng giữa `Nasdaq` và `SP500`: một cặp quét đáy/đỉnh `H1` trong khi cặp còn lại giữ vững cấu trúc.*

![Đo lực tiếp diễn trên 1 cây nến bằng mức Fibonacci 0.25](../04_Kinh_Nghiem_va_Backtest_Mentor/images/mentor_kn_12_luc_nen_1.png)
*`Kinh nghiệm #12` — Kỹ thuật kéo Fibonacci `0.25` đọc lực nến tiếp diễn trên 1 cây nến đơn.*

---

### Trụ Cột 2: Tín Hiệu Đảo Chiều `CSD` & Chuỗi Tiếp Diễn `PB`

Trong hệ thống của Magic Trader Academy (`Bài 7 P3` & `Kinh nghiệm #8`), **CSD** và **PB** đều thuộc nhóm **Order Block (OB)**, nhưng được tách rạch ròi vai trò theo thứ tự xuất hiện:

| Tín hiệu | Tên đầy đủ | Bản chất & Cách xác định | Vai trò & Đối tượng phù hợp |
|---|---|---|---|
| **`CSD`** | *Change in State of Delivery* | Chuỗi các cây nến ngược chiều cuối cùng đâm vào Keylevel HTF bị giá đóng cửa phá ngược lại (thực chiến thường thấy dạng **phá cụm 3 nến liên tiếp** — `Kinh nghiệm #1`). | **Tín hiệu đảo chiều đầu tiên** tại Keylevel HTF. R:R sớm nhưng rủi ro gặp tín hiệu giả (*fake*) cao hơn. |
| **`PB`** | *Propulsion Block* | Chuỗi nến điều chỉnh ngược chiều trong xu hướng mới bị giá phá qua *sau khi đã có `CSD` hợp lệ*. | **Tín hiệu tiếp diễn** an toàn hơn cho người ngại bắt đỉnh/đáy giả, hoặc dùng để **nhồi/vào lệnh thứ 2** thuận xu hướng mới. |

![Cấu trúc đảo chiều CSD và 3 điều kiện hình thành PB](diagrams/diag_03_cau_truc_csd_va_3_dieu_kien_pb.png)
*Sơ đồ 3 — Cấu trúc chuẩn `Keylevel H1 → CSD (đảo chiều) → chuỗi PB (tiếp diễn)` với 3 điều kiện hợp lệ, `SMT Divergence` và cách lọc SL / tinh chỉnh `M1–M2`.*

#### 3 Điều Kiện Hình Thành `PB` Hợp Lệ (`Bài 7 P3` & `Kinh nghiệm #8`)

Sau khi đã có `CSD` tại `Keylevel HTF`, một nhịp hồi chỉ được công nhận tạo `PB` tiếp diễn khi thỏa mãn **đủ bộ quy chuẩn sau**:
1. **Bắt buộc đã có `CSD` trước đó** tại Keylevel khung lớn.
2. **Với `PB` đầu tiên ngay sau `CSD`:** Nhịp điều chỉnh phải **(a) test lại đường `CSD`**, *hoặc* nếu không quay về đường `CSD` thì phải **(b) chạm vào 1 vùng `FVG` cùng khung** (kể cả FVG nhỏ), *hoặc* **(c) `sweep` qua 1 đỉnh/đáy cục bộ** rồi mới phá ngược lại theo xu hướng chính.
3. **Với các `PB` tiếp theo trong chuỗi:** Tương tự — phải **test lại đường `PB` trước đó**, *hoặc* nếu không test lại `PB` cũ thì phải **chạm 1 `FVG` mới** hoặc **sweep 1 đỉnh/đáy cục bộ** rồi mới đi tiếp.

#### Chất Lượng Phản Ứng Tại Keylevel: Ưu Tiên `V-Shape Recover` (`Kinh nghiệm #3`)

- Sau khi giá quét thanh khoản tại `keylevel`, ưu tiên hàng đầu là các nhịp bật **phục hồi hình chữ V (`V-shape recover`)** sắc nét kèm `CSD`/`iFVG` — thể hiện phe mua/bán tổ chức hấp thụ thanh khoản ngay lập tức.
- Hạn chế vào lệnh khi giá đâm qua `keylevel` rồi **giằng co, đi ngang lình xình (`no V-shape`)**.

![So sánh phục hồi chữ V và không phải chữ V tại keylevel](../04_Kinh_Nghiem_va_Backtest_Mentor/images/mentor_kn_03_v_shape_recover.png)
*`Kinh nghiệm #3` — Phân biệt phản ứng `V-shape` (trái, ưu tiên) vs. `no V-shape` (phải, hạn chế).*

![Xác định tín hiệu CSD đảo chiều trên khung M5](../01_Kien_Thuc_ICT/Bai_07_Order_Block_va_Propulsion_Block/images/p3_03_csd_dao_chieu_m5.png)
*`Bài 7 P3` — Trên `US100 M5`, đường ngang `csd` (`~26,840`) đặt phía trên chuỗi nến giảm cuối cùng đâm vào đáy `H1`; khi giá phá lên sẽ kích hoạt tín hiệu đảo chiều đầu tiên.*

![PB hình thành khi giá test lại vùng PB trước đó](../01_Kien_Thuc_ICT/Bai_07_Order_Block_va_Propulsion_Block/images/p3_08_pb_test_vung_pb_cu.png)
*`Bài 7 P3` — Điều kiện 1 của `PB`: chuỗi nến điều chỉnh quay lại test đúng đường `pb` cũ (`~27,035`) rồi bật tăng mạnh tạo `PB` mới.*

![Minh họa CSD và chuỗi PB chiều giảm từ Keylevel](../04_Kinh_Nghiem_va_Backtest_Mentor/images/mentor_kn_08_csd_pb_1.png)
*`Kinh nghiệm #8` — Sơ đồ tóm tắt từ Mentor minh họa trình tự chiều giảm: `Keylevel` đỏ → `CSD` → `PB 1` (test `CSD`) → `PB 2` (sweep đỉnh cục bộ) → `PB 3` (chạm `FVG` cam).*

---

### Trụ Cột 3: Thực Thi Điểm Vào Lệnh Trên Khung Thời Gian Entry (`M4` / `M5` / `M15`)

Dữ liệu từ `#trades` (`03–11/2026`) và *Bài 8* cho thấy quá trình tinh gọn phương pháp rất rõ nét của Mentor:
- **Giai đoạn đầu (`03–06/2026`):** Dùng `M15 - M1` hoặc `H1 - M5 - M1` (nhiều nhiễu khung `M1`).
- **Quy chuẩn hiện tại cho `CR Model` & `Magic Model` (`Bài 8` & `#trades 10/2026`):** Bỏ `M1, M2, M3`, **chỉ dùng duy nhất `M4` (4 phút)** (hoặc `M2–M5`, hạn chế `M1` theo *Kinh nghiệm #4*) với hai mẫu hình **`Engulfing`** và **`Cemented High/Low`** (hoặc `CSD / iFVG`).
- **Với hệ thống `7H CRT Swing Trade` (`Backtest #1 & #2`):** Chỉ dùng 2 khung **`7H` → `M5`**.
- **Với Swing Trade quanh đỉnh/đáy Ngày (`Kinh nghiệm #9` & `#trades #44–45`):** Dùng **`D1` → `M15` hoặc `M30`** với `FVG, CSD, iFVG, PB`.

![Thiết lập khung H1 và M4 cùng Range cây nến 7 giờ sáng](../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/images/entry_01_khung_m4_va_cay_nen_7h.png)
*`Bài 8` — Giao diện chuẩn hóa `CR Model / Magic Model`: khung trái `1h` xác định Range đỉnh–đáy cây nến chốt giờ (`7:00`, `19:00`, `20:00`), khung phải `4m` (`M4`) chờ quét thanh khoản và đóng nến xác nhận.*

![Setup M15 CSD và M15 PB ngày 04/11/2026](../04_Kinh_Nghiem_va_Backtest_Mentor/images/mentor_tr_08_04_11_csd_pb_2.png)
*`#trades #44 (04/11/2026)` — Minh họa áp dụng `CSD; PB` trên khung lớn `D1 → M15`: sau khi `D1` sweep đáy, `M15` bật chữ V tạo `CSD`, hồi về `FVG` cam rồi phá lên `M15 PB` (`+$1,122.00`).*

---

## Phần 2: Chiến Lược Theo Từng Phiên & Mô Hình Cụ Thể (Kèm Bảng Giờ Mùa Hè / Mùa Đông)

Toàn bộ lịch phiên của **Magic Trader Academy** vận hành theo **giờ Việt Nam (`UTC+7`)** và chịu ảnh hưởng của **quy tắc đổi giờ Mùa Hè / Mùa Đông (DST)** tại châu Âu & Mỹ (mùa hè bắt đầu từ tháng 3, mùa đông bắt đầu từ tháng 11 khiến giờ London & New York lùi thêm **`+1 giờ`** theo giờ VN). Riêng **phiên Asia (`6H–7H AM CR Model`) giữ nguyên không đổi giờ theo mùa**.

![Lịch phiên giao dịch Asia London New York theo DST](diagrams/diag_02_lich_phien_giao_dich_dst.png)
*Sơ đồ 2 — Trục thời gian `21` giờ giao dịch (`05:00` → `02:00` sáng hôm sau, `UTC+7`) đối chiếu Mùa Hè vs. Mùa Đông (`+1h` cho London/NY) của toàn bộ mô hình trong khóa học.*

### Bảng Tra Cứu Nhanh Toàn Bộ 9 Mô Hình & Chiến Lược (Giờ Việt Nam `UTC+7`)

| Nhóm | Mô hình / Chiến lược | Phiên | Giờ Mùa Hè (DST) | Giờ Mùa Đông (+1h Âu/Mỹ) | Khung Phân Tích → Entry | Sản phẩm | Nguồn xác minh & Trạng thái |
|---|---|---|---|---|---|---|---|
| **CR Model** | **`6H - 7H AM CR Model`** | Asia | Nến `H1` **`06:00` & `07:00`** | **`06:00` & `07:00`** *(Cố định)* | `H1` → `M1–M4` *(chuẩn hóa `M4`)* | Vàng, Indices | Mô tả `#mẫu-hình-cr-model` + Bài 8 + `#trades #41`; `2` Drive 🔒 |
| **CR Model** | **`13H - 14H PM CR Model`** | London | Nến `H1` **`13:00` & `14:00`** | Nến `H1` **`14:00` & `15:00`** | `H1` → `M1–M4` *(chuẩn hóa `M4`)* | Vàng, Indices | Mô tả `#mẫu-hình-cr-model` + Bài 8 + `#trades #42`; `1` Drive 🔒 |
| **CR Model** | **`19H - 20H PM CR Model`** | New York | Nến `H1` **`19:00` & `20:00`** *(Mốc lọc `20:30`)* | Nến `H1` **`20:00` & `21:00`** *(Mốc lọc `21:30`)* | `H1` → `M1–M4` *(chuẩn hóa `M4`, hoặc `M2–M5`)* | Vàng, Indices (`90% NAS`) | Mô tả `#mẫu-hình-cr-model` + Bài 8 + KN `#4, #5` + `#trades #40, #43`; `1` Drive 🔒 |
| **CR Model** | **`7H CRT Swing Trade`** | New York | `OP` `19:00` (`US100`) / `18:00` (`XAU OANDA`) | Dịch `+1h` theo giờ mở NY | **`7H` → `M5`** *(cắt `00:00` Futures)* | `US100` (`+SMT SP500`), `XAUUSD` | **2 Video YouTube Backtest (`aTarNq4sPMA`, `bkmpBnUinSI`)** ✅; `1` Drive 🔒 |
| **Khác** | **`Premarket Liquidity Asia`** | Asia | Trước giờ mở cửa phiên Á (`< 07:00`) | Không đổi giờ Á | Quét vùng thanh khoản trước Á | Vàng, Indices | Mô tả `#mẫu-hình-khác` + `#trades #33`; `1` Drive 🔒 |
| **Khác** | **`NY Indices & Gold Liquidity`** | New York | Sau `20:30` *(Pre-NY `18:00–20:30`)* | Sau `21:30` *(lùi Pre-NY +1h)* | `Asia/London/Pre-NY` → `M4` | `US30`, `NAS100`, `SP500`, `XAU` | Mô tả `#mẫu-hình-khác` + **Script TV `Indice Liquidity`** ✅; `1` Drive 🔒 |
| **Khác** | **`Magic Model (Scalping)`** | Á & NY | `XAU`: **`07:00`** · `NAS/SP500`: **`20:00`** | `XAU`: **`07:00`** · `NAS/SP500`: **`21:00`** | `H1` → `M1–M3` *(Bài 8 chuẩn hóa **`M4`**)* | `XAU`, `Nasdaq`, `SP500` | Mô tả `#mẫu-hình-khác` + **Bài 8 YouTube** ✅; `1` Drive 🔒 |
| **Khác** | **`Magic Lines Strategy`** | Á / Âu / Mỹ | Nến `1H`: **`11h, 12h, 19h, 20h, 21h`** | `11h, 12h` giữ nguyên; Âu/Mỹ `+1h` | `H1` → `M5` | Vàng, Indices | Mô tả `#mẫu-hình-khác`; `1` Drive 🔒 |
| **Khác** | **`H1 Trading Strategy`** | Đa phiên | Alert tại đỉnh/đáy `H1` | Theo từng cây `H1` | **`H1`** (`TP 1R`) | Đa sản phẩm | Quy tắc tóm tắt `#mẫu-hình-khác` ✅; `1` Drive 🔒 |
| **Bổ sung** | **`D1 Swing Trade (KN #9)`** | Đa ngày | Đỉnh/đáy nến Ngày `D1` | Theo cấu trúc `D1` | **`D1` → `M15 / M30`** | `US100`, `XAU` | Kinh nghiệm `#9`, `#trades #44–45`, `#backtest #26` ✅ |

---

### Chi Tiết Cách Vận Hành Từng Mô Hình

#### 1. `6H - 7H AM CR Model` (Phiên Asia)
- **Thời gian & Sản phẩm:** Nến `H1` lúc **`06:00`** hoặc **`07:00` sáng** giờ VN (**không thay đổi giữa Mùa Hè và Mùa Đông**). Sản phẩm: Vàng (`XAU`), chỉ số (`Indices`).
- **Quy trình áp dụng (kết hợp quy tắc Discord + Bài 8 + `#trades #41`):**
  1. Vẽ Range đỉnh–đáy cây nến `H1` `06:00` (hoặc `07:00`). Kiểm tra xem vùng đỉnh/đáy đó có hợp lưu với **`H1 FVG`** hoặc Keylevel lớn không.
  2. Chờ giá quét (sweep) qua đỉnh hoặc đáy Range trên khung **`M4`** (theo chuẩn hóa Bài 8; tài liệu gốc Discord ghi `M1–M4`).
  3. Chờ nến `M4` đóng tạo **`Engulfing`** hoặc **`Cemented High/Low`** (hoặc `CSD`) rồi vào lệnh, **SL** trên/dưới cụm quét, **TP cố định `1.5R` (hoặc `1R`)**.
- **Minh họa thực chiến (`#trades #41 — 21/10/2026`):** `US100` sweep đáy nến `7H` đồng thời chạm `H1 FVG` cam → `M4` tạo `Engulfing` tăng → Buy Long (`+$1,000.00`).
- **Tài liệu nguồn `[Bị chặn - Drive view-only]`:** Video Hướng dẫn & Ví dụ trên Google Drive lưu tại [02_Mau_Hinh_CR_Model/README.md](../02_Mau_Hinh_CR_Model/README.md).

![7H CR Model NASDAQ ngày 21/10/2026](../04_Kinh_Nghiem_va_Backtest_Mentor/images/mentor_tr_02_7h_cr_nasdaq.png)
*`#trades #41 (21/10/2026)` — Setup `7H CR Model` trên `US100`: (1) Sweep đáy nến `7H`, (2) Hợp lưu trong `H1 FVG` cam, (3) `M4` xuất hiện `Engulfing` → Buy (`+$1,000.00`).*

---

#### 2. `13H - 14H PM CR Model` (Phiên London)
- **Thời gian & Sản phẩm:** Nến `H1` **`13:00` & `14:00`** (Mùa Hè) và **`14:00` & `15:00`** (Mùa Đông). Sản phẩm: Vàng, Indices. Entry tại `M1–M4` (chuẩn hóa tối ưu trên **`M4`**).
- **Kinh nghiệm lọc nhiễu thực chiến từ `#trades #42 (21/10/2026)`:**
  - Nến `H1` `14:00` sweep đáy cây `13:00` ngay trong vùng hợp lưu `H1 FVG`.
  - Khi xuống `M4`, Mentor dặn rõ: **không vào lệnh ngay ở cây nến sweep đầu tiên** khi cây nến chạm `FVG` rút râu sâu; phải kiên nhẫn chờ giá phá ngược lên qua `FVG` giảm để chuyển thành **`iFVG` đảo chiều** rồi mới Buy Long (`+$800.00`).
- **Tài liệu nguồn `[Bị chặn - Drive view-only]`:** Video Hướng dẫn tại [02_Mau_Hinh_CR_Model/README.md](../02_Mau_Hinh_CR_Model/README.md).

![13H CR Model NASDAQ ngày 21/10/2026 - Khung M4 iFVG](../04_Kinh_Nghiem_va_Backtest_Mentor/images/mentor_tr_04_13h_cr_nasdaq_2.png)
*`#trades #42 (21/10/2026)` — Setup `13H CR Model` trên `US100 M4`: bỏ cây sweep đầu tiên (#1), chờ phá `FVG` tạo `iFVG` (#2) mới Buy (`+$800.00`).*

---

#### 3. `19H - 20H PM CR Model` (Phiên New York — Trọng Tâm Chính Của Mentor)
Đây là mô hình được Mentor sử dụng nhiều nhất trong giai đoạn `10–11/2026` (kết hợp cùng `Premarket Liquidity` chiếm **`90%` tần suất giao dịch trên `Nasdaq` & `SP500`** theo *Kinh nghiệm #4*).

- **Thời gian & Quy đổi mùa:**
  - **Mùa Hè (DST):** Nến `H1` **`19:00`** và **`20:00`**; mốc mở cửa chứng khoán Mỹ **`20:30`**.
  - **Mùa Đông:** Nến `H1` **`20:00`** và **`21:00`**; mốc mở cửa chứng khoán Mỹ **`21:30`**.
- **Lưu đồ ra quyết định chuẩn (Bài 8 + Kinh nghiệm #5):**
  1. Chọn nến `H1` `19:00` (`20:00` mùa đông) vẽ Range đỉnh–đáy.
  2. **Kiểm tra bộ lọc `20:30 NY Open`:**
     - Nếu cây `19:00` bị quét đỉnh/đáy **TRƯỚC `20:30`** → **TUYỆT ĐỐI KHÔNG VÀO LỆNH TRƯỚC `20:30`**. Có 2 hướng xử lý chuẩn từ Mentor:
       - *Theo Bài 8:* Bỏ hoàn toàn cây `19:00`, chuyển sang vẽ lại Range cây **`20:00`** (`21:00` mùa đông) và chờ sweep trong phiên Mỹ.
       - *Theo Kinh nghiệm #5 (`15/10/2026`):* Nếu cây `19H` đã quét trước `20:30`, cũng có thể chờ **sau `20:30` giá vòng lại sweep lần nữa chính đỉnh/đáy đã quét trước phiên** rồi mới vào lệnh.
  3. Kiểm tra **động lượng `FVG`**: không chặn đầu sóng tăng/giảm dựng đứng có chuỗi `FVG` liên tiếp.
  4. Kiểm tra **`SMT Divergence`** giữa `Nasdaq` và `SP500` (nếu 1 bên quét, xem như cả 2 đã quét — *Kinh nghiệm #13*).
  5. Chờ đóng nến **`M4` `Engulfing`** hoặc **`Cemented High/Low`** (hoặc `CSD + nến tạo đáy` như `#trades #40`), cài SL gọn và TP cố định **`1.5R` (hoặc `1R`)** — với Nasdaq NY mức đi 1 chiều dễ TP nhất là khoảng **`100 point`** (*Kinh nghiệm #2*).
- **Tài liệu nguồn `[Bị chặn - Drive view-only]`:** Video Hướng dẫn trên Google Drive tại [02_Mau_Hinh_CR_Model/README.md](../02_Mau_Hinh_CR_Model/README.md).

![Lưu đồ ra quyết định vào lệnh CR Model và Magic Model](diagrams/diag_05_luu_do_quyet_dinh_vao_lenh_cr_model.png)
*Sơ đồ 5 — Lưu đồ từng bước ra quyết định cho `CR Model` & `Magic Model` trên `H1 → M4`.*

![20H CR Model NASDAQ ngày 19/10/2026](../04_Kinh_Nghiem_va_Backtest_Mentor/images/mentor_tr_01_20h_cr_nasdaq.png)
*`#trades #40 (19/10/2026)` — `20H CR Model` trên `US100`: (1) Sweep `20H candle low` + (2) Sweep `premarket low` + (3) `M4` có `CSD` + nến tạo đáy (`+$802.00`).*

---

#### 4. `7H CRT Swing Trade Model` (Phiên New York — Khung `7H` → `M5`)
Khác với nhóm `CR Model` scalping `M4` (`TP 1.5R`), **`7H CRT Swing Trade`** (thuộc học phần *Trade For Living*) nâng khung phân tích chính lên **`7H` (7 hours)** và vào lệnh trên **`M5`** với **`TP cố định 2R`**.

![Quy trình thực chiến 7H CRT Swing Trade Model](diagrams/diag_06_quy_trinh_7h_crt_swing_trade.png)
*Sơ đồ 6 — Quy trình 4 bước và thống kê thực chứng 2 tuần Backtest `7H CRT Swing Trade Model` trên `US100` & `XAUUSD`.*

**Quy chuẩn vận hành đầy đủ từ 2 Video Backtest YouTube (`US100` & `XAUUSD`):**
1. **Thiết lập 2 khung duy nhất (`7H` + `M5`) & Khác biệt giờ mở `OP` (`UTC+7`):**
   - Trên **`US 100 Cash CFD (FXCM)`:** Cây nến `7H` phiên New York mở cửa lúc **`19:00 UTC+7`** (giờ giao dịch `M5`: `19:00–00:00`). Đối chiếu **SMT Divergence** với `US SPX 500 Cash`.
   - Trên **`XAUUSD (OANDA)`:** Cây nến `7H` phiên New York mở cửa lúc **`18:00 UTC+7`** (do cấu trúc nến 23h/ngày của Vàng OANDA; giờ giao dịch `M5`: `18:00–23:00+`).
   - **Tư duy tối giản (BT #2):** Không phân tích cấu trúc quá khứ rườm rà quá xa bên trái (dễ rối); chỉ đọc `CRT` (sweep đóng trong range), `H7 FVG`, `Inside Bar`, `EQ 50% / Premium-Discount` gần nhất và tập trung hành động giá quanh đường mở cửa **`OP` (Opening Price)**.
2. **Xương sống phân tích — Nguyên lý *Candle Formation* (Râu nến nào hình thành trước):**
   - **Kịch bản nến `7H` Tăng:** Giá trên `M5` phải đi xuống **dưới `OP`** để quét thanh khoản đáy, tạo **râu dưới trước** rồi mới bật tăng. *Cấm Buy đuổi bên trên đường `OP` khi chưa có râu dưới* (bài học BT #1 Ngày 4).
   - **Kịch bản nến `7H` Giảm:** Giá phải đẩy lên **trên `OP`** quét thanh khoản đỉnh (đỉnh Á/London/ngày trước), tạo **râu trên trước** rồi mới sập giảm.
   - **Kịch bản `Counter-Trend / Counter-Sell`:** Nếu dự đoán tăng nhưng đầu phiên giá lại chạy ngược lên quét đỉnh tạo râu trên trước kèm `CSD / iFVG` đảo chiều giảm (như BT #1 Ngày 2), hoặc lao thẳng xuống dưới `OP` tạo `iFVG` đảo chiều tăng hồi về `OP` (như BT #2 Thứ Ba) → vào lệnh `Counter-trend` thuận theo cấu tạo râu nến!
3. **Tín hiệu vào lệnh trên `M5`:** Hội tụ **Sweep thanh khoản** (đỉnh Á/London, đáy ngày trước, cục bộ quanh `OP`, giật râu tin `19:30` / `CPI`, hoặc `SMT` với `SP500`) + **`CSD` / `iFVG` / `Breakaway Gap` / `OB-PB`**.
4. **Quản trị vốn & Luật cắt `00:00`:**
   - Risk cố định **`$500 / lệnh`**, TP cố định **`2R`** (`+$1,000`), tối đa **`2` lệnh/phiên** (chỉ tìm lệnh 2 nếu lệnh 1 SL).
   - **Quỹ Futures:** Bắt buộc **đóng lệnh lúc `00:00` (12 giờ đêm VN)** bất kể đang ở mức R nào (BT #1 Ngày 4 cắt `00:00` thu `+1.64R`).
   - **Quỹ CFD:** Có thể dời SL về hòa vốn (`BE`) khi giá chạm `OB` đối diện đi ngang lâu hoặc để giữ qua đêm đón sóng tin sáng sớm.

![Nguyên lý hình thành râu nến 7H trên M5](../02_Mau_Hinh_CR_Model/7H_CRT_Swing_Trade/images_bt1/bt1_02_nguyen_ly_tao_rau_nen_7h.png)
*`Backtest #1 (3:25)` — Phác thảo nguyên lý *Candle Formation* trên `US100 M5`: muốn đóng nến `7H` giảm lúc `19:00`, giá phải vòng lên sweep thanh khoản tạo râu trên trước rồi mới giảm.*

![Thứ Hai đánh dấu OP 18:00 và vùng cân bằng EQ 50% trên XAUUSD](../02_Mau_Hinh_CR_Model/7H_CRT_Swing_Trade/images_bt2/bt2_02_thu_hai_opening_price_sweep_a.png)
*`Backtest #2 (3:45)` — Trên `XAUUSD (OANDA)`, kẻ đường ngang `OP` tại giá mở cửa nến `7h` lúc `18:00 UTC+7` và đối chiếu vùng cân bằng `EQ 50%`.*

*(Lưu ý: Video hướng dẫn lý thuyết gốc trên Google Drive của `7H CRT Swing Trade Model` đang ở trạng thái `[Bị chặn - Drive view-only]`).*

---

#### 5. `Magic Model` (Scalping Đơn Giản — `H1` → `M4`)
- **Thông số chính thức (`#mẫu-hình-khác`):** Sản phẩm `XAU`, `Nasdaq`, `SP500`. Giờ giao dịch: **Vàng dùng nến `07:00`** (không đổi mùa); **Nasdaq & SP500 dùng nến `20:00` (Mùa Hè) và `21:00` (Mùa Đông)**.
- **Cập nhật khung Entry (`Bài 8 YouTube`):** Thay vì khung cũ `M1, M2, M3`, Mentor chỉ định nâng lên dùng duy nhất **`M4` (4 phút)** với **`Engulfing`** hoặc **`Cemented High/Low`** sau khi giá quét đỉnh/đáy Range `H1`, cài SL gọn & **TP cố định `1.5R` (hoặc `1R`)**.
- **Video Drive `[Bị chặn - Drive view-only]`:** Link gốc lưu tại [03_Mau_Hinh_Khac/README.md](../03_Mau_Hinh_Khac/README.md).

---

#### 6. `Magic Lines Strategy` (`H1` → `M5`)
- **Thông số đã xác minh (`#mẫu-hình-khác`):** Được giới thiệu là phương pháp *"siêu dễ, siêu đơn giản"* cho **Vàng & Indices** trên bộ khung **`H1 - M5`**.
- **Các cây nến `1H` giao dịch:** **`11h`, `12h`, `19h`, `20h`, `21h`** (các cây nến phiên Âu, Mỹ dịch `+1 giờ` khi chuyển từ Mùa Hè sang Mùa Đông).
- **Giới hạn minh bạch:** Video hướng dẫn Google Drive `[Bị chặn - Drive view-only]` nên quy tắc vẽ đường line chi tiết bên trong video chưa thể trích xuất tự động — cần mở link Drive trong [Lộ Trình Học](LO_TRINH_LUYEN_TAP_VA_BACKTEST.md) để xem trực tiếp.

---

#### 7. `Giao Dịch Premarket Liquidity Phiên Asia` & `Chỉ Số & Vàng Phiên New York`
- **`Premarket Liquidity Phiên Asia`:** Sử dụng để xác định các vùng thanh khoản hình thành trước giờ phiên Á mở cửa (`07:00`) làm điểm tìm setup cho Vàng & Indices trong phiên Á (Video Drive `[Bị chặn - Drive view-only]`; thực chiến ghi nhận trong `#trades #33` ngày `13/05/2026` dùng `M5–M1` vào `M1 CSD` tại vùng premium).
- **`Chỉ Số & Vàng Phiên New York Tại Vùng Thanh Khoản Quan Trọng`:** Áp dụng cho `US30`, `Nasdaq`, `SP500` và `XAU` sau giờ mở cửa New York (`20:30` hè / `21:30` đông). Kết hợp trực tiếp với chỉ báo **`Indice Liquidity by Quyết Nguyễn`** (vẽ sẵn `Asia High/Low`, `London High/Low`, `Pre-NY High/Low` và tự dừng đường tại nến break đầu tiên). Kết hợp cùng mô hình `19H–20H CR Model` để tạo bộ đôi chiến lược chính của Mentor (*Kinh nghiệm #4*). Video Drive hướng dẫn chi tiết `[Bị chặn - Drive view-only]`.

![Biểu đồ mẫu Indice Liquidity trên NAS100 khung M4](../04_Kinh_Nghiem_va_Backtest_Mentor/images/tv_indice_liquidity_chart.png)
*Biểu đồ mẫu chính thức của chỉ báo `Indice Liquidity by Quyết Nguyễn` trên `FOREXCOM:NAS100 M4`: hiển thị các đường `Asia High/Low` (xanh dương), `London High/Low` (tím hồng), `NY Pre Low` (cam) và tô màu cây nến đầu tiên phá vỡ.*

---

#### 8. `H1 Trading Strategy` & `Swing Trade Đỉnh/Đáy D1` (`Kinh nghiệm #9`)
- **`H1 Trading Strategy` (Quy tắc đã xác minh từ `#mẫu-hình-khác`):**
  1. Vẽ các vùng **đỉnh và đáy `H1`**, sau đó **cài cảnh báo (`Alert`)** tại các vùng đó.
  2. Chờ giá **`sweep`** hoặc **`break`** đỉnh hoặc đáy `H1` là cơ hội giao dịch:
     - **Bán (`Sell`)** khi giá break/sweep đỉnh và có **nến giảm**.
     - **Mua (`Buy`)** khi giá break/sweep đáy và có **nến tăng**.
  3. **Take Profit (`TP`):** Cố định **`1R`**. *(Video Drive bổ sung `[Bị chặn - Drive view-only]`)*.
- **`Swing Trade quanh Đỉnh/Đáy D1` (`Kinh nghiệm #9` & `#trades #44–45`):**
  - Tại vùng đỉnh/đáy nến Ngày (`D1`), tìm setup **Đảo chiều** hoặc **Tiếp diễn** bằng `FVG`, `CSD`, `iFVG`, `PB` trên khung **`M15` hoặc `M30`** (chọn khung nào cấu trúc sạch hơn).

---

## Phần 3: Quy Tắc Vào Lệnh Chi Tiết & Bộ Lọc Thực Chiến (`M4` & `M5`)

Phần này gom toàn bộ "bộ lọc chống nhiễu" quyết định sự khác biệt giữa việc vào lệnh bừa bãi và giao dịch có kỷ luật xác suất.

### 3.1. Chuẩn Hóa Entry Trên `M4`: `Engulfing` vs. `Cemented High/Low` (`Bài 8`)

Mentor nhấn mạnh **bỏ hẳn `M1, M2, M3`** khi đánh `CR Model` và `Magic Model`, chỉ mở duy nhất **`M4` (4 phút)** sau khi giá đã quét đỉnh/đáy Range `H1`:

![So sánh trực quan Entry M4: Engulfing vs. Cemented High/Low](diagrams/diag_04_so_sanh_engulfing_vs_cemented_m4.png)
*Sơ đồ 4 — Đối chiếu tiêu chuẩn đóng nến `M4` cho cả 2 chiều Buy & Sell giữa `Engulfing` và `Cemented High/Low`, kèm 2 lỗi sai phổ biến cần tránh.*

| Tiêu chí | `Engulfing Candle` (Nến Nhấn Chìm) | `Cemented High / Cemented Low` (Cặp Nến Tạo Đỉnh/Đáy) |
|---|---|---|
| **Điều kiện Buy** *(sau sweep đáy H1)* | Cây nến tăng #2 đóng cửa **cao hơn giá mở cửa** (hoặc vượt đỉnh) của cây nến giảm #1 liền trước. | Cây nến tăng #2 đóng **thân nến hoàn toàn bên trên đỉnh (tính cả RÂU TRÊN)** của cây nến ngay bên trái nó. |
| **Điều kiện Sell** *(sau sweep đỉnh H1)* | Cây nến giảm #2 đóng cửa **thấp hơn giá mở cửa** (hoặc vượt đáy) của cây nến tăng #1 liền trước — *không bắt buộc đóng qua hết râu dưới cây #1*. | Cây nến giảm #2 đóng **thân nến hoàn toàn bên dưới đáy (tính cả RÂU DƯỚI)** của cây nến ngay bên trái nó. |
| **Công cụ TradingView** | Có chỉ báo **`Engulfing` / `Engulfing Candle`** tự đánh dấu mũi tên hỗ trợ. | **Không có chỉ báo** — bắt buộc trader tự quan sát bằng mắt trên nến `M4`. |
| **Lỗi hay mắc phải** | Vào vội khi thấy nến đổi màu dù thân nến tăng trước quá dài (Open nằm tít phía dưới) nên cây giảm chưa đóng xuyên Open (`Bài 8 — 6:21`). | Râu thò qua cây bên trái nhưng **thân nến rút lại đóng bên trong** — chưa tạo đỉnh/đáy chuẩn. |

![Mẫu hình nến Engulfing giảm sắc nét trên M4](../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/images/entry_03_mau_hinh_nen_engulfing_giam.png)
*`Bài 8 (1:08)` — Nến giảm nhấn chìm trên `M4`: đóng xuyên giá mở cửa (và râu dưới) cây tăng trước đó ngay sau khi quét đỉnh Range `7:00`.*

![Cặp nến tạo đỉnh Cemented High trên M4](../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/images/entry_04_mau_hinh_cemented_high_low.png)
*`Bài 8 (1:28)` — `Cemented High` trên `M4`: cây nến giảm `08:12` đóng thân nến hoàn toàn bên dưới đáy râu cây bên trái.*

![Ví dụ vào lệnh Buy với Cemented Low ở cây 7h sáng](../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/images/entry_11_vi_du_7h_cemented_low_long.png)
*`Bài 8 (7:08)` — `Cemented Low` chiều Buy: cây nến tăng `08:40` đóng thân nến hoàn toàn bên trên đỉnh râu cây bên trái sau khi giá quét đáy Range `7:00`.*

![Ví dụ cây 7h kiên nhẫn bỏ qua các nến chưa đạt Engulfing](../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/images/entry_09_vi_du_7h_engulfing_kien_nhan_cho_xac_nhan.png)
*`Bài 8 (5:38)` — Kiên nhẫn lọc nhiễu: hai cụm nến đầu sau khi quét đỉnh `7:00` chưa đạt `Engulfing`; chỉ vào Short tại `09:00` khi nến giảm đóng xuyên giá mở cửa cây tăng (`~30,960.2`).*

---

### 3.2. Bộ Lọc Mốc `20:30 NY Open` (Mùa Đông `21:30`)

Kết hợp đồng bộ **Bài 8 YouTube** và **Kinh nghiệm #5 (`15/10/2026`)**:
- **Quy tắc nền (`Bài 8`):** Với phiên Mỹ (`19H–20H PM CR Model`), nếu cây **`19:00`** bị quét đỉnh hoặc đáy **TRƯỚC `20:30`** (ranh giới ô hồng mở cửa chứng khoán Mỹ; mùa đông là **`21:30`**):
  - **TUYỆT ĐỐI KHÔNG VÀO LỆNH TRƯỚC `20:30`.**
  - **Phương án 1 (`Bài 8`):** Bỏ hoàn toàn cây `19:00`, vẽ lại Range theo **cây nến `20:00`** (`21:00` mùa đông) và chỉ tìm setup quét + `Engulfing/Cemented` trong phiên Mỹ.
  - **Phương án 2 (`Kinh nghiệm #5`):** Nếu cây `19:00` đã quét đỉnh/đáy trước `20:30`, kiên nhẫn chờ **sau `20:30` giá quay lại quét lại chính đỉnh/đáy đã sweep trước phiên** rồi xuất hiện xác nhận đảo chiều mới vào lệnh.

![Quy tắc bỏ qua cây 19h khi quét trước 20:30 mở cửa phiên Mỹ](../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/images/entry_06_quy_tac_19h_truoc_20h30_bo_qua.png)
*`Bài 8 (2:42)` — Cây `19:00` bị quét trước đường dọc đỏ `20:30` (kết thúc ô vàng cam) → loại bỏ hoàn toàn, không entry sớm.*

![Ví dụ chuyển sang cây 20h vào Short bằng Engulfing đạt 1.5R](../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/images/entry_07_vi_du_20h_engulfing_tp_1_5r.png)
*`Bài 8 (3:22)` — Chuyển sang vẽ Range cây `20:00`: sau khi quét đỉnh trong ô hồng phiên Mỹ và xuất hiện `Engulfing` giảm tại `21:24`, lệnh Short chạm gọn `1.5R`.*

![Minh họa sweep nến 19H trước và sau 20:30 trên US100 M4](../04_Kinh_Nghiem_va_Backtest_Mentor/images/mentor_kn_05_19h_sweep_truoc_phien.png)
*`Kinh nghiệm #5` — Trường hợp cây `19H` đã quét trước `20:30`: chờ sau đường dọc `20:30` giá vòng lại quét lần 2 chính đỉnh/đáy đó rồi mới entry.*

---

### 3.3. Bộ Lọc Động Lượng: Tránh Chuỗi `FVG` Ngược Hướng, Xử Lý `M4 FVG` & Nến `H1` Sắp Đóng

1. **Cấm chặn tàu trước chuỗi `FVG` dựng đứng (`Bài 8` ngày `05/10` & `Backtest #2` Thứ Năm):**
   - Nếu ngay trước điểm sweep, giá phi một mạch dựng đứng và để lại **hàng loạt khoảng trống `FVG` ngược hướng lệnh dự kiến** (ví dụ `20:20–21:00` tăng toàn FVG mà lại canh Short, hoặc giảm kèm `inducement` + 2 FVG cam mà cố Buy như BT #2 Thứ Năm) → **ĐỨNG NGOÀI**, kể cả khi thấy xuất hiện nến `Engulfing`!
2. **Xử lý `M4 FVG` không phá được (`Kinh nghiệm #6` & `#trades #42`):**
   - Nếu trên `M4` giá hồi chạm vào một **`FVG` ngược hướng** mà **không đóng xuyên phá được** (giữ vững FVG hoặc rút râu sâu như ví dụ `13H CR Model 21/10/2026`), tuyệt đối không vội entry sớm. Phải chờ **thêm 1 nhịp sweep đỉnh/đáy mới** hoặc chờ giá phá hẳn tạo **`iFVG`** rồi mới vào lệnh.
3. **Không tự suy diễn khi `H1` sắp đóng nến (`Kinh nghiệm #10`):**
   - Trong `5–10 phút` cuối trước khi đóng nến `H1`, nếu đã có setup sweep và đồng thời trên `M4` hình thành `OB` hoặc `FVG` ngược lại, cây `H1` kế tiếp **có thể chỉ hồi về chạm `OB/FVG` đó rồi chạy thẳng** chứ không bắt buộc phải vòng lên sweep lại đỉnh/đáy cây `H1` vừa đóng. Cứ làm đúng quy tắc, không tự suy diễn.

![Lệnh SL do cố bắt đỉnh khi sóng tăng trước đó tạo hàng loạt FVG mạnh](../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/images/entry_08_bai_hoc_sl_tranh_chuoi_fvg_manh.png)
*`Bài 8 (4:54)` — Bài học thực chiến ngày `05/10`: lệnh Short tại đỉnh ô hồng dính SL dù có `Engulfing`, vì nhịp tăng trước đó tạo hàng loạt `FVG` tăng cực mạnh.*

![Xử lý tình huống FVG trên M4 không bị phá vỡ](../04_Kinh_Nghiem_va_Backtest_Mentor/images/mentor_kn_06_m4_fvg_khong_pha.png)
*`Kinh nghiệm #6` — Khi `M4 FVG` ngược hướng không bị phá, kiên nhẫn chờ thêm một nhịp sweep mới trước khi entry.*

![Minh họa tình huống M4 tạo OB/FVG 5-10 phút trước khi đóng nến H1](../04_Kinh_Nghiem_va_Backtest_Mentor/images/mentor_kn_10_h1_sap_dong_nen.png)
*`Kinh nghiệm #10` — Khi `H1` còn 5–10 phút đóng nến và `M4` đã tạo `OB/FVG`, cây `H1` sau có thể test thẳng `OB/FVG` đó rồi đi luôn mà không cần sweep lại đỉnh/đáy `H1`.*

---

### 3.4. Kết Hợp `SMT`, Chuỗi `PB` 3 Điều Kiện & Tinh Chỉnh `M1/M2` (`Bài 7 P3`)

Khi giao dịch theo cấu trúc `Keylevel HTF → CSD → PB` (khung chuẩn `H1 → M5`):
- **Dùng `SMT Divergence` phát hiện đảo chiều sớm:** Khi `US100` quét đáy `H1` mà `SP500` giữ đáy cao hơn (hoặc ngược lại ở đỉnh như BT #1 Ngày 4), tín hiệu `CSD` sau đó có độ tin cậy cực cao.
- **2 cách vào lệnh tại các vùng test `PB`:**
  - *Cách 1 (Chuẩn `M5`):* Đợi nến `M5` đóng cửa phá qua đường `PB`, đặt SL dưới đáy nhịp hồi tạo `PB`. Nếu khoảng SL trên `M5` quá rộng → **bỏ qua**, chờ `PB` tiếp theo.
  - *Cách 2 (Tinh chỉnh `M1/M2` bóp SL):* Ngay khi giá chạm vào **1 trong 3 vùng điều kiện của `PB`** trên `M5` (chạm `CSD/PB` cũ, chạm `FVG M5`, hoặc vừa `sweep` đáy/đỉnh cục bộ), xuống **`M1` hoặc `M2`** bắt tín hiệu đảo chiều sớm (`CSD / iFVG`) để bóp SL nhỏ nhất có thể.

![Case study SP500: SMT Divergence với Nasdaq và tín hiệu CSD](../01_Kien_Thuc_ICT/Bai_07_Order_Block_va_Propulsion_Block/images/p3_12_sp500_smt_va_csd.png)
*`Bài 7 P3 (7:38)` — `SP500` không quét đáy như `Nasdaq` (**SMT Divergence**), sau đó phá đường `csd` (`~7,375.67`) mở ra chuỗi 7 `PB` tăng liên tiếp.*

![Toàn cảnh chuỗi PB, nhịp sweep đáy và vùng tinh chỉnh LTF trên SP500](../01_Kien_Thuc_ICT/Bai_07_Order_Block_va_Propulsion_Block/images/p3_14_sp500_pb_sweep_day_va_ltf.png)
*`Bài 7 P3 (9:25)` — Chuỗi `PB` trên `SP500 M5`: kết hợp nhịp **sweep đáy** cục bộ (`~7,432`, điều kiện 3) và các vùng phản ứng để xuống `M1/M2` bóp SL.*

---

## Phần 4: Tổng Hợp Thực Chiến Từ 2 Tuần Backtest `7H CRT`, Kinh Nghiệm Mentor & Công Cụ TradingView

### 4.1. Phân Tích Tổng Hợp 2 Tuần Backtest `7H CRT Swing Trade` (`+12.64R` / `+$6,300`)

Hai video Backtest độc lập trên `US100` và `XAUUSD` kiểm chứng sức mạnh thực chiến của hệ thống **`7H → M5` (`Risk $500/lệnh`, `TP fix 2R`)**:

| Tuần Backtest | Sản phẩm & Khung | Số ngày | Lệnh | Win – Loss | Win Rate | Tổng R & PnL | Điểm nhấn thực chiến từng ngày |
|---|---|---|---|---|---|---|---|
| **Backtest #1** (`07–10/04/2026`) | **`US 100 Cash CFD`** (`FXCM`), `OP 19:00`, đối chiếu **SMT** `SP500` | `4` ngày *(lỡ bỏ qua Thứ 2)* | `5` | `4W – 1L` | `80.0%` | **`+6.64R`** **`+$3,300`** | **N1:** Lệnh 1 SL (`-$500`) → giữ bình tĩnh re-entry Lệnh 2 sweep + `CSD` (`+$1,000`). **N2:** Sweep đỉnh `18/03` + London → **Counter-Sell** (`+$1,000`). **N3:** Inside Bar vùng Discount + `H7 FVG` + `Breakaway Gap` + `PB` (`+$1,000`). **N4:** `SMT SP500` + tin `CPI` + cắt **`00:00`** (`+1.64R` / `+$800`, sau đó `05:00` sập mạnh cho CFD). |
| **Backtest #2** (`27/04–01/05/2026`) | **`XAUUSD`** (`OANDA`), `OP 18:00`, tối giản bỏ bias bên trái | `5` ngày | `6` | `4W – 2L` | `66.7%` | **`+6.00R`** **`+$3,000`** *(~`+76M VNĐ`)* | **T2:** Sweep đỉnh Á + `iFVG` (`+$1,000`). **T3:** Sweep đáy + `iFVG` **Counter-Buy Limit** về `OP` (`+$1,000`). **T4:** Sweep đáy cũ + tin `19:30` + `OB/PB` (`+$1,000`). **T5:** `2` lệnh Buy SL (`-$1,000`) do gặp **`inducement` + `2 FVG` cản**. **T6:** Tin **`CPI`** quét `OB` + `iFVG` + `PB` (`+$1,000`). |
| **TỔNG 2 TUẦN** | **`US100` + `XAUUSD`** | **`9` ngày** | **`11`** | **`8W – 3L`** | **`72.7%`** | **`+12.64R`** **`+$6,300`** | **Chỉ cần 2 khung (`7H` + `M5`)**, không phức tạp hóa, tuân thủ đúng xác suất tuần (`3 ngày Win/tuần` đã đủ lãi bền vững). |

![Lệnh 2 ngày 1 cán TP 2R thu về +1000 đô](../02_Mau_Hinh_CR_Model/7H_CRT_Swing_Trade/images_bt1/bt1_05_ngay1_lenh2_tp_1000usd.png)
*`Backtest #1 (5:56)` — Ngày 1 trên `US100`: Lệnh #1 dính SL `-$500`, kiên nhẫn theo dõi đỉnh thanh khoản cao hơn → Lệnh #2 sweep + `CSD` đạt `2R` (`+$1,000`), kéo tổng ngày thành `+$500`.*

![Lệnh 5 đóng đúng 00:00 đạt 1.64R (+800 đô)](../02_Mau_Hinh_CR_Model/7H_CRT_Swing_Trade/images_bt1/bt1_16_ngay4_cat_lenh_12h_dem_800usd.png)
*`Backtest #1 (23:55)` — Ngày 4 trên `US100`: Kỷ luật đóng lệnh đúng `00:00` đêm (`+1.64R` / `+$800`) cho quy tắc quỹ Futures; bên phải minh họa cú rơi lúc `05:00` sáng cho trader giữ lệnh BE qua đêm trên quỹ CFD.*

![Toàn cảnh tổng kết tuần Backtest #2: 6 lệnh, 4 Win, 2 Loss, PnL +$3000](../02_Mau_Hinh_CR_Model/7H_CRT_Swing_Trade/images_bt2/bt2_15_tong_ket_tuan_4w_2l_3000_usd.png)
*`Backtest #2 (28:05)` — Toàn cảnh tuần `XAUUSD` (`27/04–01/05/2026`): `6` lệnh (`4W–2L`, `+$3,000` ≈ `+76.000.000 VNĐ`).*

---

### 4.2. Tổng Hợp 13 Kinh Nghiệm Mentor & Nhật Ký 45 Lệnh `#trades`

Toàn bộ `13` kinh nghiệm (`24/09 – 19/11/2026`) và `45` lệnh thực chiến (`13/03 – 04/11/2026`) tại [04_Kinh_Nghiem_va_Backtest_Mentor](../04_Kinh_Nghiem_va_Backtest_Mentor/README.md) hội tụ thành **Trading Plan mẫu của Mentor (`Kinh nghiệm #4`)**:
- **Thị trường & Phiên:** Tập trung **`90% Nasdaq` + `SP500`**; chỉ giao dịch **sau khi phiên New York mở cửa (`20:30` hè / `21:30` đông)**.
- **Vũ khí chính:** Bộ đôi **`Premarket Liquidity`** (với `Indice Liquidity`) + **`19H–20H CR Model`** trên khung **`M2–M5`** (hạn chế `M1`).
- **Mục tiêu thực dụng (`Kinh nghiệm #2`):** Trên Nasdaq phiên NY, biên độ giá chạy 1 chiều ít hồi sâu nhất là khoảng **`100 point`** (`~2R` hoặc `1.5R` gọn gàng).
- **Quản lý lệnh nối tiếp (`#trades #43 — 26/10/2026`):** Lệnh 1 kéo `BE` ở `1.5R` bị đá hòa vốn → nếu cấu trúc xu hướng chính còn nguyên và `M5` xuất hiện `PB` mới, vẫn tự tin vào lệnh 2 (`+$705.00`) trong giới hạn tối đa `2 lệnh/ngày`.

![Minh họa target 100 point trên US100 Cash CFD M1](../04_Kinh_Nghiem_va_Backtest_Mentor/images/mentor_kn_02_nasdaq_tp_100pt.png)
*`Kinh nghiệm #2` — Biên độ mục tiêu chuẩn `100 point` trên `US100` phiên New York đi 1 chiều ít pullback.*

![19H CR Model NASDAQ ngày 26/10/2026 - Lệnh 2 M5 PB](../04_Kinh_Nghiem_va_Backtest_Mentor/images/mentor_tr_06_19h_cr_nasdaq_2.png)
*`#trades #43 (26/10/2026)` — Sau khi Lệnh 1 `Engulfing M4` kéo `BE` ở `1.5R` và bị đá hòa vốn, Lệnh 2 vào theo `M5 PB` thuận xu hướng đạt `+$705.00`.*

---

### 4.3. Bộ Công Cụ TradingView Chính Thức

1. **Chỉ báo `Indice Liquidity by Quyết Nguyễn` ([chi tiết 29 tham số](../04_Kinh_Nghiem_va_Backtest_Mentor/chi_bao_tradingview_indice_liquidity.md)):**
   - Trạng thái: *Protected Source Script* (miễn phí bấm **Use on chart**).
   - **Cơ chế:** Vẽ High/Low 3 phiên mặc định theo `Asia/Ho_Chi_Minh`: **Asia (`07:00–12:00`, xanh dương)**, **London (`14:00–17:00`, tím hồng)**, **NY Pre-Session (`18:00–20:30`, cam)**.
   - **Điểm thông minh:** Bật `Dừng đường kẻ ngay tại nến Break = true` giúp nhìn lướt biết ngay đường nào **đã bị lấy thanh khoản** (cụt lại) và đường nào **còn nguyên vẹn** (đang kéo dài). Tích hợp sẵn 3 Alert Conditions (`Bullish Break`, `Bearish Break`, `Any Break`).
   - **Lưu ý DST:** Khung giờ mặc định `1400-1700` & `1800-2030` khớp **Mùa Hè (`20:30` NY Open)**. Sang Mùa Đông cần tự điều chỉnh giờ Pre-NY/London trong Settings tương ứng `+1h`.
2. **Chỉ báo `Engulfing` / `Engulfing Candle` (`Bài 8`):**
   - Bật trên `M4` để hiện mũi tên tam giác hỗ trợ phát hiện nhanh cặp nến nhấn chìm ngay sau khi giá sweep đỉnh/đáy `H1`.
   - **Nhắc nhở:** Chỉ báo không phân biệt giúp bạn vùng `FVG` ngược hướng hay mốc `20:30` — chỉ dùng mũi tên để *nhận diện nhanh*, vẫn phải đối chiếu đủ Checklist 6 bước trước khi bấm lệnh.

![Trang TradingView Indice Liquidity by Quyết Nguyễn](../04_Kinh_Nghiem_va_Backtest_Mentor/images/tv_indice_liquidity_page.png)
*Trang script chính thức `Indice Liquidity by Quyết Nguyễn` trên TradingView (`216` lượt thích, `721` lượt xem).*

![Chỉ báo Engulfing hiển thị mũi tên hỗ trợ trên TradingView](../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/images/entry_12_chi_bao_engulfing_tren_tradingview.png)
*`Bài 8 (7:47)` — Bật chỉ báo `Engulfing Candle` trên `M4` giúp đánh dấu mũi tên tại điểm Short đúng cấu trúc.*

---

## Phần 5: Quản Trị Vốn, RR Cố Định, Quản Lý Stop Loss & Tâm Lý Giao Dịch

![Bảng quản trị vốn và checklist 6 bước vào lệnh](diagrams/diag_07_quan_tri_von_va_checklist_giao_dich.png)
*Sơ đồ 7 — Bảng mục tiêu Risk/Reward theo từng chiến lược, 4 nguyên tắc kỷ luật sống còn và Checklist 6 bước trước khi bấm nút vào lệnh.*

### 5.1. Bảng Chuẩn Risk/Reward & Đặt Stop Loss Theo Từng Chiến Lược

| Mô hình / Chiến lược | Khung Entry | Quy tắc đặt & bóp Stop Loss | Mục tiêu TP chuẩn | Quy tắc đóng / dời SL |
|---|---|---|---|---|
| **`CR Model` (`6H/7H`, `13H/14H`, `19H/20H`) & `Magic Model`** | **`M4`** *(hoặc `M2–M5`)* | Đặt trên đỉnh / dưới đáy cụm vừa sweep thanh khoản. Nếu râu sweep quá xa → **bóp SL** về đỉnh/đáy chính cây nến xác nhận `M4` hoặc đặt **Limit** hồi lại (`Bài 8`). | **Cố định `1.5R` (hoặc `1R`)**. Không tham đặt `> 2R` nếu không chủ động dời SL quản lý (`Bài 8`). | Có thể kéo **`BE` khi đạt `1.5R`** nếu giữ tiếp (`#trades #43`); trên Nasdaq lưu ý ngưỡng **`100 point`**. |
| **`7H CRT Swing Trade Model`** | **`7H` → `M5`** | Đặt ngoài cực trị cụm sweep / `OB` / `PB` trên `M5`. Risk cố định mỗi lệnh (ví dụ **`$500 / lệnh`**). | **Cố định `2R`** (`+$1,000 / lệnh`). | **Quỹ Futures:** Cắt bắt buộc lúc **`00:00` đêm**. **Quỹ CFD:** Dời `SL → BE` khi giá chạm `OB` đối diện đi ngang lâu hoặc giữ qua đêm. |
| **Chuỗi `CSD → PB` theo Keylevel** | **`M5`** *(bóp `M1/M2`)* | Đặt dưới đáy / trên đỉnh nhịp hồi tạo `PB`. Nếu SL trên `M5` quá rộng → **bỏ qua** chờ `PB` sau hoặc xuống **`M1/M2`** tại vùng test. | Theo **Keylevel HTF đối diện** (ví dụ `US100` SL 42 pts, TP 208 pts ≈ **`4.96R`** — `Bài 7 P3`). | Dời SL theo cấu trúc từng nấc `PB` mới hoặc chốt tại `HTF FVG / Liquidity`. |
| **`H1 Trading Strategy`** | **`H1`** | Ngoài cấu trúc nến sau khi sweep/break đỉnh đáy `H1`. | **Cố định `1R`**. | Chốt gọn khi chạm `1R`. |

### 5.2. Kỷ Luật Số Lệnh & Tư Duy Xác Suất Tuần (`Kinh nghiệm #4`, `BT #1`, `BT #2`)

- **Giới hạn cứng: Tối đa `2` lệnh / ngày (hoặc / phiên):**
  - Nếu **Lệnh 1 WIN → NGHỈ NGAY**, đóng biểu đồ giữ lợi nhuận.
  - Chỉ được phép vào **Lệnh 2** khi **Lệnh 1 bị SL hoặc BE** *và* cấu trúc `HTF` (`H1/7H`) vẫn còn nguyên vẹn + xuất hiện tín hiệu `CSD/PB` mới rõ ràng (như BT #1 Ngày 1 và `#trades #43`).
  - Thua đủ `2` lệnh trong ngày (như BT #2 Thứ Năm `-$1,000`) → **dừng giao dịch ngày đó**, tuyệt đối không nhồi lệnh thứ 3 trả thù.
- **Kỳ vọng xác suất tuần thực tế:**
  - Một tuần 5 ngày giao dịch **không bao giờ ép bản thân phải thắng 5/5 ngày**.
  - Với tỷ lệ `1:2` (`2R`), chỉ cần **`3` ngày Win (`+6R`)** là đã dư sức bù cho **`2` ngày Loss (`-2R`)** hoặc **`1 Loss + 1 BE`** hoặc **`2 BE`**, vẫn kết tuần dương `+4R` đến `+6R` bền vững (đã kiểm chứng thực tế qua `+6.64R` ở BT #1 và `+6.00R` ở BT #2).

![Entry, đặt Stop Loss dưới đáy PB và mục tiêu TP trên US100](../01_Kien_Thuc_ICT/Bai_07_Order_Block_va_Propulsion_Block/images/p3_06_entry_va_sl_theo_pb.png)
*`Bài 7 P3 (3:50)` — Minh họa chọn lọc lệnh theo độ dài Stop Loss trên `US100 M5`: tránh các điểm `PB` có SL quá rộng, ưu tiên `PB` có đáy gần để tối ưu R:R.*

![Ví dụ 7h sáng Cemented High đặt SL và TP 1.5R](../01_Kien_Thuc_ICT/Bai_08_Thoi_Diem_va_Mau_Hinh_Entry/images/entry_05_vi_du_7h_cemented_high_sl_tp.png)
*`Bài 8 (2:02)` — Bóp SL gọn ngay trên đỉnh cây nến xác nhận `Cemented High` và cài TP cố định `1.5R`.*

---

## Phần 6: Checklist 6 Bước Trước Giờ Giao Dịch & Quy Tắc Kỷ Luật

> **Quy tắc bất di bất dịch:** Thiếu **dù chỉ 1 trong 6 bước** dưới đây → **ĐỨNG NGOÀI**, coi việc bảo vệ vốn không vào lệnh xấu là một vị thế thắng.

### Checklist 6 Bước Trước Khi Bấm Nút Vào Lệnh

1. **Bước 1 — Đúng Giờ Phiên & Chuyển Đổi Mùa (DST):**
   - Đang xét đúng cây nến `H1` / `7H` của mô hình đã chọn chưa? (`6h/7h` Á giữ nguyên; `13h/14h` Âu; `19h/20h` Mỹ; cộng `+1h` cho Âu/Mỹ vào mùa đông).
   - Nếu là phiên Mỹ (`19H–20H CR Model`), đã kiểm tra bộ lọc **`20:30 NY Open`** (`21:30` đông) chưa? (Đã sweep trước `20:30` → bỏ cây `19h` chờ cây `20h`, hoặc chờ sau `20:30` sweep lại đúng vùng đó).
2. **Bước 2 — Xác Định Rõ `Keylevel HTF` Hoặc Range `H1` / Mốc `OP`:**
   - Đã kẻ rõ đỉnh–đáy Range `H1` (`CR/Magic Model`), hoặc mốc `OP` `18:00/19:00` (`7H CRT`), hoặc Keylevel `H1/H4/D1/FVG/Premarket/News` (`CSD/PB`) chưa?
   - Tuyệt đối không vào lệnh giữa vùng giá lơ lửng không có thanh khoản.
3. **Bước 3 — Xác Nhận Quét Thanh Khoản (`Sweep`) & Đối Chiếu `SMT`:**
   - Giá đã thực sự **sweep** đỉnh/đáy Range, thanh khoản phiên (`Indice Liquidity`), hoặc thỏa mãn **1 trong 3 điều kiện `PB`** chưa?
   - Đã mở chart cặp tương quan kiểm tra **`SMT Divergence`** (`US100` vs `SP500`, hoặc `XAU` vs `XAG/XAUEUR/XAUGBP`) và nguyên lý **râu nến hình thành trước** (`Candle Formation`) chưa?
4. **Bước 4 — Kiểm Tra Bộ Lọc Động Lượng (`FVG` & `V-Shape`):**
   - Nhịp giá đâm vào vùng quét có để lại **chuỗi `FVG` dựng đứng ngược hướng** lệnh dự kiến không? Nếu **CÓ → BỎ LỆNH NGAY**.
   - Nếu gặp `M4 FVG` ngược hướng giữ được giá → đã chờ thêm 1 nhịp sweep mới hoặc chờ phá thành `iFVG` chưa? Phản ứng có gọn/chữ V (`V-shape`) hay lình xình?
5. **Bước 5 — Chờ Đóng Nến Xác Nhận Chuẩn Trên Đúng Khung Entry:**
   - Trên **`M4`** (`CR/Magic Model`): Cây nến xác nhận **đã đóng cửa hoàn chỉnh** tạo **`Engulfing`** (qua Open cây trước) hoặc **`Cemented High/Low`** (thân vượt cả râu cây trái) chưa? *(Không vào khi nến đang chạy chưa đóng!)*
   - Trên **`M5`** (`CSD/PB` & `7H CRT`): Đã đóng phá đường `CSD` / `PB` hoặc hoàn chỉnh `iFVG` / `Breakaway Gap` chưa?
6. **Bước 6 — Đo Khoảng `SL`, Chia Khối Lượng `1R` & Cài `TP` Cố Định:**
   - Khoảng `SL` có đủ gọn không (hoặc bóp SL / limit / xuống `M1–M2` hợp lý)? Nếu quá dài → bỏ qua.
   - Đã cài sẵn `SL` + `TP` cố định (**`1.5R` / `1R`** cho CR/Magic Model, **`2R`** cho `7H CRT Swing Trade`, hoặc theo Keylevel cho `PB`) và tuân thủ giới hạn **tối đa `2` lệnh/ngày** + cắt lệnh **`00:00`** (nếu đánh quỹ Futures) chưa?

### 4 Quy Tắc Kỷ Luật Sống Còn

1. **Bỏ lệnh khi `SL` quá dài:** Thà bỏ lỡ một kèo thắng có SL rộng còn hơn phá vỡ R:R chuẩn và chịu sụt giảm vốn nặng khi sai.
2. **Tránh chuỗi `FVG` ngược chiều:** Không bao giờ bắt đỉnh/đáy chống lại con tàu cao tốc đang mở chuỗi FVG dày đặc hoặc gặp `inducement + FVG` cản.
3. **Chấp nhận `SL` là chi phí kinh doanh bình thường:** Mọi mô hình xác suất cao đều có tuần/ngày dính 2 SL (như ngày `05/10` trong Bài 8 hay Thứ Năm trong Backtest #2). Tuyệt đối không gỡ lệnh, gồng lỗ hay nhồi lot.
4. **Đúng giờ, đúng nến, đúng giới hạn lệnh:** Không vào trước giờ mở cửa phiên Mỹ `20:30`/`21:30`, không vào khi nến chưa đóng cửa, thắng lệnh 1 là nghỉ để bảo toàn tâm lý sáng suốt cho cả tuần.
