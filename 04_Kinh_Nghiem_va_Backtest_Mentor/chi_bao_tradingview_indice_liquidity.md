# Chỉ Báo TradingView: `Indice Liquidity by Quyết Nguyễn`

- **Link gốc TradingView:** https://www.tradingview.com/script/xqBgphTv-Indice-Liquidity-by-Quy%E1%BA%BFt-Nguy%E1%BB%85n/
- **Tài khoản tác giả:** `lucashalong94727` (`Essential` — Quyết Nguyễn)
- **Ngày đăng tải:** `19/09/2026`
- **Tương tác ghi nhận lúc trích xuất:** `216` lượt thích (boost) · `721` lượt xem · `0` bình luận
- **Quyền truy cập mã nguồn:** **Protected Source Script** (tác giả khóa mã nguồn Pine Script — tab `Source code` hiển thị biểu tượng ổ khóa và endpoint nguồn trả về `401 User is not allowed to see source code of pine`; người dùng có thể bấm **Use on chart** để gắn chỉ báo miễn phí lên biểu đồ TradingView).
- **Mô tả nguyên văn từ tác giả:**
  > *"Chỉ báo thể hiện các vùng thanh khoản quan trọng khi giao dịch chỉ số chứng khoán Mỹ phiên New York."*
- **Chiến lược liên kết trong khóa học:** Được giới thiệu trong kênh `#mẫu-hình-khác` ([03_Mau_Hinh_Khac/README.md](../03_Mau_Hinh_Khac/README.md)) để hỗ trợ chiến lược **Giao dịch Chỉ số & Vàng phiên New York tại các vùng thanh khoản quan trọng** (`US30`, `Nasdaq / NAS100`, `SP500` và `XAU`). Video hướng dẫn chi tiết trên Google Drive hiện ở trạng thái `[Bị chặn - Drive view-only]`.

---

## 1. Giao Diện Trang Script & Biểu Đồ Mẫu Trên TradingView

![Trang TradingView Indice Liquidity by Quyết Nguyễn](images/tv_indice_liquidity_page.png)

Trên biểu đồ mẫu chính thức (tên layout `"Magic Trader"`), tác giả sử dụng:
- **Mã tài sản & khung thời gian:** `FOREXCOM:NAS100` (`US 100 Cash CFD`), khung **`4` phút (`M4`)** — khung thời gian vào lệnh quen thuộc trong phương pháp CR Model / Bài 08.
- **Bộ 3 chỉ báo xuất hiện cùng lúc trên chart mẫu:**
  1. `HTF Structure Lens`
  2. `MKT Sessions` (`FX Market Sessions`, cấu hình `GMT+7` với 4 vùng hộp: `AS 0700-1000`, `LD 1400-1600`, `NY 1800-2030`, `KZ 2030-2330`)
  3. `Indice Liquidity by Quyết Nguyễn` (vẽ các đường thanh khoản Đỉnh/Đáy từng phiên và tô màu cây nến phá vỡ đầu tiên)

![Biểu đồ mẫu Indice Liquidity trên NAS100 khung M4](images/tv_indice_liquidity_chart.png)

Quan sát trực tiếp trên biểu đồ mẫu `NAS100 M4`:
- **Phiên Asia (`Asia High` / `Asia Low`, màu xanh dương):** Đường High và Low của vùng `07:00–12:00` kéo dài sang phải cho tới khi có cây nến đóng cửa vượt qua. Trong hình mẫu, đường `Asia Low` dừng ngay tại cây nến đỏ phá vỡ đầu tiên (khoảng `12:40`), còn `Asia High` dừng ngay tại cây nến xanh phá vỡ đầu tiên (khoảng `14:00`).
- **Phiên London (`London High` / `London Low`, màu tím hồng):** Đường High và Low của vùng `14:00–17:00`. Đường `London High` dừng tại cây nến xanh đóng cửa phá lên quanh `18:00`, trong khi `London Low` chưa bị quét nên tiếp tục kéo dài sang phiên sau để làm mốc thanh khoản tiềm năng.
- **Phiên NY Pre-Session (`NY Pre High` / `NY Pre Low`, màu cam):** Đo vùng `18:00–20:30` ngay trước giờ mở cửa chứng khoán Mỹ (`20:30`). Trong hình, `NY Pre Low` kéo dài xuyên sang phiên NY chính để làm ranh giới thanh khoản cho US30 / NAS100 / SP500 / XAU.

---

## 2. Cơ Chế Hoạt Động (Suy Xuất Từ Metadata Input & Biểu Đồ Mẫu)

Do mã nguồn Pine Script ở chế độ *Protected*, không thể đọc trực tiếp từng dòng code Pine; tuy nhiên toàn bộ 29 tham số đầu vào (`inputs`), 7 thành phần vẽ/cảnh báo (`plots`) và hành vi hiển thị công khai của chỉ báo cho thấy cơ chế vận hành rất rõ ràng:

1. **Xác định Range thanh khoản theo 3 khung giờ (múi giờ mặc định `Asia/Ho_Chi_Minh`):**
   - **Phiên Asia:** `07:00 – 12:00`
   - **Phiên London:** `14:00 – 17:00`
   - **Phiên NY Pre-Session:** `18:00 – 20:30` (khép lại đúng thời điểm `20:30 NY Open` vào mùa hè)
2. **Thời điểm kiểm tra & điều kiện xác nhận Break/Sweep:**
   - Mặc định chỉ kiểm tra breakout **sau khi phiên kết thúc** (`Sau khi phiên kết thúc`), giúp tránh nhiễu trong lúc range phiên đang hình thành; có thể đổi sang `Cả trong và sau phiên`.
   - Mặc định xác nhận phá vỡ bằng **Đóng nến (`Close`)** vượt qua đỉnh/đáy phiên; có thể chuyển sang **Râu nến (`Wick / High-Low`)** nếu muốn đánh dấu ngay cả khi giá chỉ quét râu qua thanh khoản.
3. **Tự động cắt ngắn đường kẻ tại điểm phá vỡ:**
   - Khi bật **`Dừng đường kẻ ngay tại nến Break`** (mặc định `true`), đường High/Low sẽ **dừng lại ngay tại cây nến đầu tiên phá vỡ** thay vì kéo dài tới `23:59`. Nhờ vậy nhìn lướt biểu đồ sẽ phân biệt ngay đâu là **thanh khoản đã bị lấy** (đường cụt) và đâu là **thanh khoản còn nguyên vẹn** (đường đang kéo dài sang phải).
4. **Tô màu nến phá vỡ đầu tiên:**
   - Khi bật **`Chỉ đánh dấu màu nến đầu tiên phá vỡ`** (mặc định `true`), chỉ cây nến đầu tiên phá Đỉnh được tô màu xanh lá (`#00E676`) và cây nến đầu tiên phá Đáy được tô màu đỏ (`#FF5252`), giúp nhận diện chính xác thời điểm quét/phá thanh khoản mà không làm rối màu các nến còn lại.
5. **Hỗ trợ Alert tự động trên TradingView:**
   - Tích hợp sẵn 3 điều kiện cảnh báo (`alertcondition`) cho Breaking High, Breaking Low và Any Break để trader không cần ngồi canh màn hình liên tục.

---

## 3. Bảng Đầy Đủ 29 Thông Số Cài Đặt (Inputs / Settings)

Tất cả các nhóm, tên trường, kiểu dữ liệu, giá trị mặc định và tùy chọn dưới đây được trích xuất nguyên văn từ cấu hình TradingView của script (`Script$PUB;d8e907c59a5945dea82df6f3c5da4563`):

### Nhóm 1: `Cài Đặt Chung`

| ID | Tên tham số | Kiểu | Giá trị mặc định | Tùy chọn / Ghi chú |
|---|---|---|---|---|
| `in_0` | `Múi giờ (Timezone)` | `text` | `Asia/Ho_Chi_Minh` | `Asia/Ho_Chi_Minh`, `UTC`, `America/New_York`, `Europe/London`, `Asia/Tokyo` |
| `in_1` | `Thời điểm kiểm tra Breakout` | `text` | `Sau khi phiên kết thúc` | `Sau khi phiên kết thúc`, `Cả trong và sau phiên` |
| `in_2` | `Điều kiện xác nhận Break` | `text` | `Đóng nến (Close)` | `Đóng nến (Close)`, `Râu nến (Wick / High-Low)` |
| `in_3` | `Dừng đường kẻ ngay tại nến Break` | `bool` | `true` | Tooltip gốc: *"Khi được bật, đường kẻ sẽ dừng lại tại cây nến phá vỡ thay vì kéo dài tiếp đến 23:59"* |
| `in_4` | `Chỉ đánh dấu màu nến đầu tiên phá vỡ` | `bool` | `true` | Tránh tô màu hàng loạt nến sau khi đã phá mức thanh khoản |
| `in_5` | `Hiển thị nhãn tên đường (Labels)` | `bool` | `true` | Hiện nhãn `Asia High`, `Asia Low`, `London High`, `London Low`, `NY Pre High`, `NY Pre Low` |

### Nhóm 2: `Màu Nến Phá Vỡ (Breakout Candles)`

| ID | Tên tham số | Kiểu | Giá trị mặc định | Ghi chú |
|---|---|---|---|---|
| `in_6` | `Nến phá Đỉnh (Bullish Break)` | `color` | `rgba(0,230,118,1)` | Xanh lá sáng |
| `in_7` | `Nến phá Đáy (Bearish Break)` | `color` | `rgba(255,82,82,1)` | Đỏ tươi |

### Nhóm 3: `Phiên Asia (Asian Session)`

| ID | Tên tham số | Kiểu | Giá trị mặc định | Tùy chọn / Giới hạn |
|---|---|---|---|---|
| `in_8` | `Bật phiên Asia` | `bool` | `true` | Bật/tắt vẽ đường phiên Á |
| `in_9` | `Khung giờ Asia` | `session` | `0700-1200` | Theo múi giờ đã chọn |
| `in_10` | `Màu Đỉnh Asia` | `color` | `rgba(41,98,255,1)` | Xanh dương |
| `in_11` | `Màu Đáy Asia` | `color` | `rgba(41,98,255,1)` | Xanh dương |
| `in_12` | `Kiểu nét` | `text` | `Nét liền (Solid)` | `Nét liền (Solid)`, `Nét đứt (Dashed)`, `Chấm bi (Dotted)` |
| `in_13` | `Độ dày nét` | `integer` | `2` | Từ `1` đến `4` |
| `in_14` | `Tô màu nền phiên` | `bool` | `false` | Bật nếu muốn tô background range phiên Asia |

### Nhóm 4: `Phiên London`

| ID | Tên tham số | Kiểu | Giá trị mặc định | Tùy chọn / Giới hạn |
|---|---|---|---|---|
| `in_15` | `Bật phiên London` | `bool` | `true` | Bật/tắt vẽ đường phiên Âu |
| `in_16` | `Khung giờ London` | `session` | `1400-1700` | Theo múi giờ đã chọn |
| `in_17` | `Màu Đỉnh London` | `color` | `rgba(224,64,251,1)` | Tím hồng |
| `in_18` | `Màu Đáy London` | `color` | `rgba(224,64,251,1)` | Tím hồng |
| `in_19` | `Kiểu nét` | `text` | `Nét liền (Solid)` | `Nét liền (Solid)`, `Nét đứt (Dashed)`, `Chấm bi (Dotted)` |
| `in_20` | `Độ dày nét` | `integer` | `2` | Từ `1` đến `4` |
| `in_21` | `Tô màu nền phiên` | `bool` | `false` | Bật nếu muốn tô background range phiên London |

### Nhóm 5: `Phiên NY Pre-Session`

| ID | Tên tham số | Kiểu | Giá trị mặc định | Tùy chọn / Giới hạn |
|---|---|---|---|---|
| `in_22` | `Bật phiên Pre-NY` | `bool` | `true` | Bật/tắt vẽ đường trước giờ mở cửa Mỹ |
| `in_23` | `Khung giờ Pre-NY` | `session` | `1800-2030` | Theo múi giờ đã chọn |
| `in_24` | `Màu Đỉnh Pre-NY` | `color` | `rgba(255,152,0,1)` | Cam |
| `in_25` | `Màu Đáy Pre-NY` | `color` | `rgba(255,152,0,1)` | Cam |
| `in_26` | `Kiểu nét` | `text` | `Nét liền (Solid)` | `Nét liền (Solid)`, `Nét đứt (Dashed)`, `Chấm bi (Dotted)` |
| `in_27` | `Độ dày nét` | `integer` | `2` | Từ `1` đến `4` |
| `in_28` | `Tô màu nền phiên` | `bool` | `false` | Bật nếu muốn tô background range phiên Pre-NY |

---

## 4. Các Thành Phần Plot & Cảnh Báo (Alerts) Tích Hợp

| Plot ID | Loại | Tên hiển thị | Nội dung thông báo / Vai trò |
|---|---|---|---|
| `plot_0` | `bar_colorer` | `Bar Color` | Tô màu cây nến phá Đỉnh/Đáy phiên |
| `plot_1` | `bg_colorer` | `Background Color` | Tô màu nền phiên Asia (nếu bật `in_14`) |
| `plot_2` | `bg_colorer` | `Background Color` | Tô màu nền phiên London (nếu bật `in_21`) |
| `plot_3` | `bg_colorer` | `Background Color` | Tô màu nền phiên Pre-NY (nếu bật `in_28`) |
| `plot_4` | `alertcondition` | `Phá vỡ Đỉnh Phiên (Bullish Break)` | `[{{ticker}}] Giá đã phá vỡ Đỉnh Range của một trong các phiên thanh khoản!` |
| `plot_5` | `alertcondition` | `Phá vỡ Đáy Phiên (Bearish Break)` | `[{{ticker}}] Giá đã phá vỡ Đáy Range của một trong các phiên thanh khoản!` |
| `plot_6` | `alertcondition` | `Bất kỳ Phá Vỡ nào (Any Break)` | `[{{ticker}}] Giá đã quét thanh khoản Đỉnh hoặc Đáy phiên!` |

---

## 5. Cách Áp Dụng Vào Giao Dịch US30 / NAS100 / SP500 / XAU Phiên New York

Từ cấu hình mặc định của chỉ báo kết hợp với hệ thống bài học Magic Trader Academy (`Bai_04`, `Bai_08`, `#mẫu-hình-khác`):

1. **Xác định bản đồ thanh khoản trước phiên Mỹ:** Khi bước vào khung giờ `20:30` (mùa hè), trên chart đã có sẵn các mốc **Asia High/Low** (`07:00–12:00`), **London High/Low** (`14:00–17:00`) và **NY Pre High/Low** (`18:00–20:30`). Những đường nào **chưa bị cắt cụt** chính là các bể thanh khoản (`Keylevel` / `BSL` / `SSL`) đang chờ giá tìm tới.
2. **Theo dõi phản ứng sau khi quét/phá đường thanh khoản:**
   - Nếu muốn chỉ báo cảnh báo ngay khi giá **chọc râu quét thanh khoản** rồi rút chân (theo phong cách sweep CRT/CSD), chuyển `Điều kiện xác nhận Break` sang **`Râu nến (Wick / High-Low)`**.
   - Nếu giữ mặc định **`Đóng nến (Close)`**, màu nến xanh/đỏ đánh dấu thời điểm giá đóng cửa phá hẳn qua mức High/Low của phiên đó.
3. **Kết hợp Entry khung nhỏ (`M4` / `M1–M2`):** Khi giá chạm/quét một đường thanh khoản phiên Á, Âu hoặc Pre-NY (và đồng thuận với Keylevel HTF H1/H4/D1), quay về khung **M4** chờ **CSD / Engulfing / Cemented High-Low** trước khi vào lệnh.
4. **Lưu ý giờ Mùa Hè vs. Mùa Đông (DST) — suy luận từ cấu hình:** Khung giờ mặc định `1400-1700` (London) và `1800-2030` (Pre-NY) ứng với **giờ Mùa Hè** (giờ mở cửa chứng khoán Mỹ `20:30` giờ Việt Nam). Khi thị trường chuyển sang **giờ Mùa Đông** (giờ mở cửa lùi 1 tiếng thành `21:30`), cần tự kiểm tra và điều chỉnh khung giờ trong Settings (ví dụ lùi Pre-NY sang `1900-2130` hoặc điều chỉnh London tương ứng) nếu muốn chỉ báo bám đúng giờ mở cửa thực tế.
