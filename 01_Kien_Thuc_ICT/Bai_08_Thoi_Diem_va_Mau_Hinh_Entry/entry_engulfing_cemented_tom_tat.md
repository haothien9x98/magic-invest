# Tóm Tắt Chi Tiết — Bài 8 (YouTube): Entry Với Nến Engulfing Hoặc Cemented High/Low

- **Nguồn bài giảng:** [Entry với nến engulfing hoặc cemented high/low (YouTube — 7:59)](https://youtu.be/AL-opTzDXJw)
- **Full Script đối chiếu:** [entry_engulfing_cemented_script.md](entry_engulfing_cemented_script.md)
- **Ứng dụng:** Áp dụng trực tiếp cho **Magic Model** và các mẫu hình **CR Model** (`6H-7H AM`, `13H-14H PM`, `19H-20H PM`).
- **Cặp & khung thời gian chuẩn:** `US100` (Nasdaq) — xác định Range trên **`H1`** (`7:00`, `19:00`, `20:00`), vào lệnh **DUY NHẤT** trên **`M4` (4 phút)**.

---

## 1. Quy Chuẩn Khung Thời Gian: Bỏ M1–M3, Chỉ Entry Trên M4

Mentor nhấn mạnh một thay đổi quan trọng để tối ưu độ nhiễu và tỷ lệ thắng cho Magic Model / CR Model:
- **Không dùng `M1`, `M2`, `M3`** để tìm điểm vào lệnh nữa.
- **Chỉ sử dụng duy nhất `M4` (4 phút)** làm khung vào lệnh (Entry Timeframe).
- **Quy trình 3 bước cơ bản:**
  1. Trên `H1`, chọn cây nến chốt giờ (`7:00`, `19:00`, `20:00`) và **vẽ Range từ đáy đến đỉnh** của cây nến H1 đó.
  2. Chờ giá trên `M4` **quét (sweep) đỉnh hoặc đáy** của Range vừa vẽ.
  3. Chờ xuất hiện **1 trong 2 mẫu hình nến xác nhận** ngay tại vùng quét thanh khoản rồi mới vào lệnh: **Engulfing** hoặc **Cemented High/Low**.

![Thiết lập khung H1 và M4 cùng Range cây nến 7 giờ sáng](images/entry_01_khung_m4_va_cay_nen_7h.png)
*Hình 1 (`0:26`) — Giao diện chia đôi `1h` (trái) và `4m` (phải): vùng tím đánh dấu khung `07:00–09:30` với hai đường ngang xanh dương vẽ đỉnh & đáy cây nến 7h; giá quét lên trên đỉnh rồi đảo chiều giảm.*

---

## 2. TRỌNG TÂM: Định Nghĩa Chuẩn 2 Mẫu Hình Entry Trên M4

### A. Mẫu hình 1 — Nến Nhấn Chìm (`Engulfing Candle`)
- **Engulfing Tăng (Buy khi giá quét đáy):** Cây nến tăng đóng cửa **bên trên giá mở cửa** (hoặc vượt hẳn đỉnh/râu) của cây nến giảm liền trước nó.
- **Engulfing Giảm (Sell khi giá quét đỉnh):** Cây nến giảm đóng cửa **bên dưới giá mở cửa** (hoặc đóng hẳn dưới toàn bộ râu) của cây nến tăng liền trước nó.
  - *Lưu ý thực chiến (`3:11`–`3:25`):* Chỉ cần thân nến giảm đóng rõ **bên dưới giá mở cửa** của cây nến tăng trước đó (dù chưa vượt hết râu dưới của cây tăng) đã có thể tính là cặp Engulfing hợp lệ để vào lệnh.

![Mẫu hình nến Engulfing tăng trên M4](images/entry_02_mau_hinh_nen_engulfing_tang.png)
*Hình 2 (`0:56`) — Con trỏ chỉ vào cụm nến minh họa cách nến xác nhận đóng vượt giá mở cửa của cây nến ngược chiều ngay bên cạnh trên khung `4m`.*

![Mẫu hình nến Engulfing giảm sắc nét trên M4](images/entry_03_mau_hinh_nen_engulfing_giam.png)
*Hình 3 (`1:08`) — Phóng to cây nến giảm đen dài đóng xuyên hẳn qua giá mở cửa (và râu dưới) của cây nến tăng trước đó ngay sau khi giá quét đỉnh range `07:00`.*

### B. Mẫu hình 2 — Cặp Nến Tạo Đỉnh / Tạo Đáy (`Cemented High / Cemented Low`)
Khác với Engulfing (chỉ cần đóng vượt giá mở cửa của cây liền trước), **Cemented High/Low** yêu cầu đóng thân nến vượt qua **toàn bộ râu/đỉnh/đáy** của cây bên trái nó:
- **Cemented High (Cặp nến tạo đỉnh — Sell):** Cây nến giảm thứ hai đóng **thân nến hoàn toàn bên dưới đáy (kể cả râu dưới)** của cây nến ngay bên trái nó.
- **Cemented Low (Cặp nến tạo đáy — Buy):** Cây nến tăng thứ hai đóng **thân nến hoàn toàn bên trên đỉnh (kể cả râu trên)** của cây nến ngay bên trái nó.

![Cặp nến tạo đỉnh Cemented High trên M4](images/entry_04_mau_hinh_cemented_high_low.png)
*Hình 4 (`1:28`) — Đường vạch ngang nhỏ tại cây `08:12` khung `4m`: cây nến giảm mạnh đóng thân nến hoàn toàn bên dưới râu đáy cây nến ngay bên trái nó (**Cemented High**), kích hoạt nhịp giảm mạnh.*

![Ví dụ vào lệnh Buy với Cemented Low ở cây 7h sáng](images/entry_11_vi_du_7h_cemented_low_long.png)
*Hình 5 (`7:08`) — Chiều Buy tại cây `7:00` sáng: sau khi giá quét đáy range `~30,552`, cây nến tăng lúc `08:40` đóng thân nến hoàn toàn phía trên đỉnh râu cây nến bên trái (**Cemented Low**), mở ra điểm vào Long chuẩn xác.*

---

## 3. TRỌNG TÂM: Quản Lý Stop Loss, Take Profit & Quy Tắc Phiên Mỹ (`19h` vs `20h`)

### A. Quy tắc đặt SL & TP cố định (`1.5R`)
- **Điểm đặt Stop Loss:** Đặt SL phía trên đỉnh (lệnh Sell) hoặc dưới đáy (lệnh Buy) của cụm nến vừa quét thanh khoản.
  - Nếu đỉnh/đáy quét quá xa làm SL bị rộng, có thể **bóp SL** về trên đỉnh/dưới đáy của chính cây nến xác nhận (hoặc canh limit hồi lại).
- **Mục tiêu Take Profit (`TP`):** **Cố định `1.5R`** (hoặc thậm chí **`1R`** cũng đạt yêu cầu). Mentor dặn **không nên tham đặt quá 2R** nếu không chủ động dời SL quản lý lệnh.

![Ví dụ 7h sáng Cemented High đặt SL và TP 1.5R](images/entry_05_vi_du_7h_cemented_high_sl_tp.png)
*Hình 6 (`2:02`) — Thiết lập Short Position sau Cemented High lúc `08:16`: minh họa cách đặt/bóp Stop trên đỉnh cây nến và chốt lời gọn theo tỷ lệ R:R cố định (`1.5R` / `1R`).*

### B. Quy tắc lọc giờ mở cửa Phiên Mỹ (`20:30` giờ mùa hè)
- Phiên Mỹ có hai cây H1 chủ đạo là **`19:00`** và **`20:00`**.
- **Điều kiện bắt buộc:** Nếu cây **`19:00` bị quét đỉnh/đáy TRƯỚC `20:30`** (giờ mở cửa chứng khoán Mỹ — ranh giới bắt đầu ô màu hồng trên chart):
  - **BỎ QUA hoàn toàn cây `19:00`**, tuyệt đối không vào lệnh trước `20:30`.
  - Chuyển sang vẽ lại Range theo **cây nến `20:00`** và chỉ tìm điểm vào lệnh sau khi thị trường quét Range `20:00` (trong phiên Mỹ).

![Quy tắc bỏ qua cây 19h khi quét trước 20:30 mở cửa phiên Mỹ](images/entry_06_quy_tac_19h_truoc_20h30_bo_qua.png)
*Hình 7 (`2:42`) — Vùng màu vàng cam kết thúc tại đường dọc đỏ `20:30` (bắt đầu ô hồng phiên Mỹ). Cây `19:00` bị quét trước `20:30` nên bị loại bỏ.*

![Ví dụ chuyển sang cây 20h vào Short bằng Engulfing đạt 1.5R](images/entry_07_vi_du_20h_engulfing_tp_1_5r.png)
*Hình 8 (`3:22`) — Sau khi bỏ cây `19:00`, vẽ Range cây `20:00`: giá quét đỉnh trong ô hồng phiên Mỹ và xuất hiện cặp nến Engulfing giảm tại `21:24` (đường ngang đánh dấu giá mở cửa nến tăng), cho lệnh Short ăn gọn `1.5R`.*

---

## 4. TRỌNG TÂM: Các Bài Học Thực Chiến — Lọc Lệnh Nhiễu & Tránh Xung Lực FVG Mạnh

### Bài học 1: Tránh bắt đảo chiều khi giá chạy một mạch để lại nhiều FVG mạnh
- Trong ví dụ backtest ngày `05/10` (`3:50`–`5:02`), cây `19:00` quét lúc `20:28` (bỏ qua) -> chuyển sang cây `20:00` có xuất hiện cặp Engulfing Short đúng bài nhưng **vẫn bị dính SL**.
- **Nguyên nhân cốt lõi:** Con sóng tăng trước đó đẩy quá mạnh và để lại **hàng loạt FVG tăng liên tiếp** bên dưới — thể hiện lực mua đang cực kỳ áp đảo.
- **Quy tắc phòng tránh:** Gặp xung lực giá phi quá mạnh kèm chuỗi FVG dày đặc ngược hướng lệnh dự kiến -> **chủ động đứng ngoài, không bắt đỉnh/đáy**.

![Lệnh SL do cố bắt đỉnh khi sóng tăng trước đó tạo hàng loạt FVG mạnh](images/entry_08_bai_hoc_sl_tranh_chuoi_fvg_manh.png)
*Hình 9 (`4:54`) — Lệnh Short tại đỉnh ô hồng (`~30,975`) bị quét Stop Loss (vùng xám) dù có Engulfing, vì nhịp tăng dựng đứng ngay trước đó (`20:20–21:00`) tạo liên tiếp nhiều khoảng trống FVG cực mạnh.*

### Bài học 2: Kiên nhẫn phân biệt nến nhiễu vs. Engulfing hợp lệ
- Không phải cứ thấy nến đỏ xuất hiện sau khi quét đỉnh là vội vào lệnh. Phải kiểm tra **giá đóng cửa của cây nến giảm có thực sự vượt qua giá mở cửa của cây nến tăng trước đó hay chưa**.
- Nếu cây nến tăng trước đó có thân quá dài (giá mở cửa nằm rất thấp bên dưới) mà cây giảm chưa đóng xuyên qua được -> **chưa phải Engulfing**, kiên nhẫn chờ cặp nến tiếp theo thỏa điều kiện chuẩn mới vào.

![Ví dụ cây 7h kiên nhẫn bỏ qua các nến chưa đạt Engulfing](images/entry_09_vi_du_7h_engulfing_kien_nhan_cho_xac_nhan.png)
*Hình 10 (`5:38`) — Khi giá vừa quét đỉnh cây `7:00` (`~30,936.7`), hai cụm nến đầu chưa hề tạo Engulfing. Kiên nhẫn chờ đến `09:00` mới có nến giảm đóng xuyên giá mở cửa cây tăng (`~30,960.2`) -> vào Short ăn trọn cú rơi.*

![Ví dụ cây 20h phân biệt nến không đạt Engulfing với Engulfing chuẩn](images/entry_10_vi_du_20h_phan_biet_engulfing_chuan.png)
*Hình 11 (`6:35`) — Ở đỉnh đầu tiên, cây tăng mở cửa ở tít bên dưới nên nến giảm không nhấn chìm được -> bỏ qua. Chờ tiếp vài nến tới vùng `~30,984` xuất hiện Engulfing chuẩn mới vào Short.*

---

## 5. Công Cụ Hỗ Trợ Trên TradingView

- Có thể thêm chỉ báo **`Engulfing`** / **`Engulfing Candle`** trên TradingView để hệ thống tự động đánh dấu mũi tên tại các cặp nến nhấn chìm ngay sau khi giá quét Range trên `M4`.
- **Lưu ý:** Chỉ báo chỉ hỗ trợ phát hiện **Engulfing**, còn mẫu hình **Cemented High / Cemented Low** hiện **không có chỉ báo**, bắt buộc trader phải tự quan sát bằng mắt trên nến `M4`.

![Chỉ báo Engulfing hiển thị mũi tên hỗ trợ trên TradingView](images/entry_12_chi_bao_engulfing_tren_tradingview.png)
*Hình 12 (`7:47`) — Biểu đồ `M4` bật chỉ báo Engulfing (các mũi tên tam giác đỏ/xanh) giúp nhận diện nhanh điểm Short trùng với vị thế mẫu ở đỉnh ô hồng.*

---

## 6. Checklist Vào Lệnh Nhanh Trên M4 (Magic Model / CR Model)

1. **Đúng khung vào lệnh:** Đang mở biểu đồ **`M4` (4 phút)** (không nhìn `M1`–`M3`).
2. **Đúng cây nến Range (`H1`) & Lọc phiên Mỹ:**
   - Phiên sáng: Cây **`7:00`**.
   - Phiên Mỹ: Cây **`19:00`**, nhưng nếu quét trước **`20:30`** thì **bỏ**, chuyển sang dùng cây **`20:00`**.
3. **Động lượng trước khi quét:** Không có chuỗi FVG dựng đứng quá mạnh ngược chiều vào lệnh?
4. **Tín hiệu nến xác nhận sau khi quét đỉnh/đáy:**
   - Có **Engulfing** (nến đóng xuyên giá mở cửa cây trước), **HOẶC**
   - Có **Cemented High/Low** (thân nến đóng vượt hoàn toàn đỉnh/đáy cả râu cây bên trái)?
5. **Quản trị lệnh:** SL trên/dưới đỉnh đáy vừa quét (có thể bóp SL theo cây nến xác nhận), **TP cố định `1.5R`** (hoặc `1R`).
