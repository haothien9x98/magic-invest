# Tóm Tắt Chi Tiết — `7H CRT Swing Trade Model` (Backtest #2): +76.000.000 VNĐ Trong 1 Tuần Giao Dịch

- **Khóa học:** Magic Trader Academy — `#mẫu-hình-cr-model` (`7H CRT SWING TRADE MODEL`)
- **Nguồn bài giảng:** [Backtest Swing Trade: +76.000.000 VNĐ trong 1 tuần giao dịch (YouTube — 28:52)](https://youtu.be/bkmpBnUinSI)
- **Full Script đối chiếu:** [backtest_2_script.md](backtest_2_script.md)
- **Sản phẩm & Khung thời gian:** **`XAUUSD`** (*Gold Spot / U.S. Dollar · OANDA*) — Khung **`7h` (H7)** tìm Keylevel / thanh khoản & **`M5` (5 phút)** tìm mẫu hình vào lệnh.
- **Dữ liệu tuần backtest trên biểu đồ:** Thứ Hai `27/04/2026` – Thứ Sáu `01/05/2026` (giờ `UTC+7`, nến `7h` phiên New York mở cửa lúc **`18:00`**).
- **Kết quả chung cuộc:** **6 lệnh** (**4 Win – 2 Loss**, Win Rate `66.7%`) · Risk cố định **`$500`/lệnh** · TP cố định **`2R`** · Tổng lợi nhuận ròng **`+$3,000` (`+6R`) ≈ `+76.000.000 VNĐ`**.

---

## 1. Hệ Thống Quy Tắc Cốt Lõi Của `7H CRT Swing Trade Model` (Phiên Bản Vàng `XAUUSD`)

Khác với các phương pháp phải phân tích đa khung cấu trúc phức tạp từ tuần/ngày trở xuống, phiên bản **Swing Trade (`Trade4Living`)** tập trung tối đa vào **khung giờ cố định** và **cấu tạo hình thành nến (Candle Formation / CRT)**:

1. **Thiết lập 2 khung thời gian song song (`7h` & `M5`):**
   - **Khung trái `7h` (7 Hours):** Xác định **Keylevel / Thanh khoản** (đỉnh/đáy trước đó, vùng `FVG` trên `7h`, vùng `EQ 50%`) và đánh dấu mốc **giá mở cửa (`OP` — Opening Price)** của cây nến `7h` phiên New York.
     - *Lưu ý sàn/sản phẩm (`UTC+7`):* Trên biểu đồ **`XAUUSD · OANDA`** trong video, cây nến `7h` của phiên New York mở cửa lúc **`18:00` UTC+7** (lệch 1 tiếng so với `19:00` trên chỉ số chứng khoán Mỹ do cấu trúc nến 23h/ngày của Vàng OANDA).
   - **Khung phải `M5` (5 phút):** Theo dõi hành động giá trong phiên New York (từ `18:00` đến khoảng `23:00`–`00:00`) để bắt tín hiệu vào lệnh.
2. **Tư duy tối giản — Không nặng nề HTF Bias hay cấu trúc phức tạp (`5:49`–`6:28`):**
   - Mentor nhấn mạnh **bỏ qua việc phân tích cấu trúc rườm rà ở quá khứ xa bên trái**, vì cấu trúc thị trường không có quy tắc tuyệt đối, dễ gây rối và xung đột tín hiệu.
   - Thay vào đó, chỉ tập trung vào **hành động giá trực tiếp quanh mốc `OP` tại thời điểm phiên New York chạy**.
3. **Nguyên lý *Candle Formation* (Cấu tạo hình thành râu nến `7h`):**
   - **Kỳ vọng nến `7h` Tăng:** Giá phải giảm xuống dưới `OP` hình thành **đáy / râu nến dưới trước** (quét thanh khoản đáy) rồi mới bật tăng mạnh.
   - **Kỳ vọng nến `7h` Giảm:** Giá phải tăng lên trên `OP` hình thành **đỉnh / râu nến trên trước** (quét thanh khoản đỉnh) rồi mới sập giảm.
   - Kể cả khi xu hướng trước đó đang giảm (hoặc tăng), nếu xuất hiện tín hiệu đảo chiều hợp lệ cho thấy nến đang đi tạo râu trước, vẫn có thể vào lệnh **Counter-trend** (như lệnh Thứ Ba) trước khi đi thuận trend.
4. **Bộ tín hiệu vào lệnh trên `M5`:**
   - **Sweep thanh khoản** (đỉnh/đáy phiên Á, đáy ngày hôm trước, đỉnh/đáy cục bộ quanh `OP`, hoặc giật râu khi ra tin như `19:30` / `CPI`) + xuất hiện **`Inversion Gap (iFVG)`** hoặc **`OB / Propulsion Block (PB)`** tiếp diễn sau khi chạm `FVG`.
5. **Quản trị vốn, Stop Loss, Take Profit & Tâm lý xác suất:**
   - **Position Sizing:** Rủi ro cố định **`$500` / lệnh**.
   - **Take Profit (`TP`):** Cố định **`2R`** (`+$1,000` / lệnh thắng).
   - **Quản lý lệnh thực chiến:** Nếu giá chạm `OB` đối diện rồi chững lại đi ngang lâu (không đạt TP cũng không chạm SL), trader thực chiến có thể **dời `SL` về `Entry` (`BE` — Breakeven)** để bảo toàn vốn (trong backtest giữ nguyên `SL/TP` ban đầu để đo hiệu suất thuần).
   - **Kỳ vọng xác suất thực tế:** Một tuần 5 ngày **không cần ngày nào cũng thắng**. Chỉ cần **3 ngày Win (`+$3,000`)**, 2 ngày còn lại chấp nhận **2 Loss (`-$1,000`)** hoặc **1 Loss + 1 BE** hoặc **2 BE** là đã có lợi nhuận dương rất tốt (`+$2,000` đến `+$3,000`).

![Thiết lập giao diện TradingView hai khung 7h và M5 trên XAUUSD](images_bt2/bt2_01_thiet_lap_chart_7h_m5.png)
*Hình 1 (`0:45`) — Giao diện chuẩn `Trade4Living` trên TradingView: cặp `XAUUSD (OANDA)`, khung trái `7h` quan sát Keylevel/CRT và khung phải `M5` tìm điểm vào lệnh theo phiên.*

---

## 2. Diễn Biến Chi Tiết Từng Ngày & 6 Lệnh Thực Chiến (`27/04` – `01/05/2026`)

### Bảng tổng hợp nhanh 6 lệnh trong tuần

| Ngày | Lệnh | Hướng | Tín hiệu & Bối cảnh chính | Vùng Entry / SL / TP (`XAUUSD`) | Risk / Reward | Kết quả (`USD`) |
|---|---|---|---|---|---|---|
| **Thứ Hai** (`27/04`) | **#1** | **SELL** | Sweep đỉnh trên `OP` (`18:00`) + `iFVG` giảm sau khi sweep đỉnh phiên Á | Entry `~4,704.49` · SL `~4,711.99` · TP `~4,689.36` | `$500` / `2R` | **WIN `+$1,000`** |
| **Thứ Ba** (`28/04`) | **#2** | **BUY** *(Limit)* | Sweep đáy + `iFVG` tăng tạo râu dưới trước (`Counter-trend` hồi về `OP`) | Entry `4,572.43` · SL `4,556.92` · TP `4,603.45` | `$500` / `2R` | **WIN `+$1,000`** |
| **Thứ Tư** (`29/04`) | **#3** | **SELL** | Sweep đáy ngày trước + chạm `FVG` lớn, chờ tin `19:30` tạo `OB / PB` tiếp diễn | Entry `4,543.87` · SL `4,553.95` · TP `4,523.64` | `$500` / `2R` | **WIN `+$1,000`** |
| **Thứ Năm** (`30/04`) | **#4** | **BUY** *(Limit)* | Tích lũy trên vùng FVG nhỏ `7h`, sweep đáy cục bộ dưới `OP` rồi bật lên | Entry `~4,637.60` · SL `~4,624.53` · TP `~4,664.06` | `$500` / `2R` | **LOSS `-$500`** |
| **Thứ Năm** (`30/04`) | **#5** | **BUY** | Giá xuống vùng inducement + 2 hộp `FVG` cam, thấy `FVG` không đẩy giảm tiếp nên Buy | Entry `~4,618.05` · SL `~4,605.49` · TP `~4,643.19` | `$500` / `2R` | **LOSS `-$500`** |
| **Thứ Sáu** (`01/05`) | **#6** | **BUY** | Tin **`CPI`** quét thanh khoản đáy & `OB` dưới `OP` `18:00` + hợp lưu `iFVG` & `PB` | Entry `~4,571.78` · SL `~4,562.27` · TP `~4,590.76` | `$500` / `2R` | **WIN `+$1,000`** |
| **CẢ TUẦN** | **6 lệnh** | **4W – 2L** | **Win Rate `66.7%` · Tổng `+6R`** | Risk `$500`/lệnh · TP chuẩn `2R` | `+4 × $1,000 − 2 × $500` | **`+$3,000` (~`+76M VNĐ`)** |

---

### Ngày 1 — Thứ Hai (`27/04/2026`): Lệnh #1 SELL `iFVG` -> WIN `+$1,000` (`1:24` – `6:30`)

1. **Bối cảnh & Opening Price (`3:06`–`4:24`):**
   - Trước giờ vào phiên, giá đi ngang quanh vùng cân bằng **`EQ 50%`** (`~4,698`, ranh giới vùng xanh/hồng) sau khi đã sweep đỉnh phiên Á ở nhịp trước (`~4,728–4,729`) nhưng hồi sâu.
   - Đánh dấu **`OP`** tại giá mở cửa nến `7h` lúc `18:00` quanh **`4,709.5`**. Nếu nến `7h` là nến giảm, giá cần đẩy lên trên `OP` tạo râu trên (quét thanh khoản đỉnh cục bộ) trước khi rơi.
2. **Điểm vào lệnh & Kết quả (`4:43`–`5:35`):**
   - Ngay đầu phiên, giá tăng nhẹ vượt `OP` lên `~4,712` quét đỉnh cục bộ, sau đó sập mạnh tạo hộp **`Inversion Gap (iFVG)`** màu xanh ngọc (`~4,706.5–4,708`).
   - Vào **SELL** quanh **`4,704.490`**, đặt SL phía trên đỉnh vừa quét (`4,711.985`), TP cố định **`2R`** tại **`4,689.363`**. Giá giảm một mạch chạm TP gọn gàng -> **`+$1,000`**.

![Thứ Hai đánh dấu OP 18:00 và vùng cân bằng EQ 50%](images_bt2/bt2_02_thu_hai_opening_price_sweep_a.png)
*Hình 2 (`3:45`) — Thứ Hai (`27/04`): đánh dấu vùng cân bằng `EQ 50%` (xanh/hồng) và đường `OP` (`18:00`) của cây nến `7h` trên `XAUUSD`.*

![Thứ Hai Lệnh #1 Sell theo iFVG đạt TP 2R +$1000](images_bt2/bt2_03_thu_hai_sell_ifvg_tp_1000.png)
*Hình 3 (`5:33`) — Thứ Hai: sau khi quét đỉnh trên `OP`, giá phá giảm tạo `iFVG` (hộp xanh ngọc) kích hoạt lệnh Sell tại `~4,704.49` đạt `TP 2R` (`4,689.36`, `+$1,000`).*

---

### Ngày 2 — Thứ Ba (`28/04/2026`): Lệnh #2 BUY Limit Counter-Trend `iFVG` -> WIN `+$1,000` (`6:42` – `12:30`)

1. **Bối cảnh (`6:42`–`9:27`):**
   - Trên `7h`, giá vừa quét cây bên trái, chạm vùng `FVG` và đổ dốc mạnh xuyên suốt trước khi mở cửa cây `7h` lúc `18:00` (**`OP ~4,603.4`**).
   - Sau khi mở `18:00`, giá lao thẳng xuống dưới `OP` quét luôn đáy cây nến giảm mạnh trước đó về vùng `~4,555` mà chưa hề tạo râu trên.
2. **Điểm vào lệnh Counter-trend (`9:27`–`10:25`):**
   - Trên `M5` xuất hiện **`Inversion Gap (iFVG)`** tăng màu xanh ngọc ở vùng đáy (`~4,565–4,572`). Theo cấu tạo nến (*Candle Formation*), giá có khả năng bật tăng hồi mạnh về vùng `OP` (tạo râu trên nếu đóng giảm, hoặc đảo chiều tăng luôn).
   - Đặt **`BUY Limit`** tại **`4,572.426`**, SL dưới đáy sweep (`4,556.916`, rủi ro `~15.51` giá), mục tiêu **`TP 2R`** ngay sát đường `OP` tại **`4,603.447`** (`+31.021` giá).
3. **Quản lý lệnh & Kết quả (`10:25`–`12:00`):**
   - Giá khớp lệnh, bật lên gần vùng `OB`/`OP` rồi quay lại test sâu sát SL và đi ngang kéo dài. Mentor chia sẻ kinh nghiệm thực chiến: nếu thấy giá đi ngang lâu có thể chủ động **dời SL về `BE`** khi chạm OB, nhưng trong backtest giữ nguyên kỷ luật. Cuối cùng giá bứt phá chạm đúng **`TP 4,603.447`** (**`+$1,000`**).

![Thứ Ba đánh dấu OP và cấu trúc giảm trước phiên](images_bt2/bt2_04_thu_ba_bo_cuc_op_va_fvg.png)
*Hình 4 (`7:30`) — Thứ Ba (`28/04`): xác định đường `OP` (`18:00`) quanh `4,603.4` sau nhịp giảm mạnh từ `FVG` bên trái.*

![Thứ Ba xuất hiện tín hiệu iFVG tăng trên M5](images_bt2/bt2_05_thu_ba_tin_hieu_ifvg_tang.png)
*Hình 5 (`9:35`) — Thứ Ba: giá lao xuống quét thanh khoản đáy rồi bật ngược lên tạo `iFVG` tăng (hộp xanh ngọc `4,565–4,572`), mở cơ hội Buy hồi về `OP`.*

![Thứ Ba đặt lệnh Buy Limit SL dưới đáy và TP 2R](images_bt2/bt2_06_thu_ba_lenh_buy_limit_sl_tp.png)
*Hình 6 (`10:20`) — Thứ Ba: thiết lập `BUY Limit` (`4,572.426`), `SL` (`4,556.916`), `TP 2R` (`4,603.447`) sát `OP`.*

![Thứ Ba lệnh Buy chạm TP 2R +$1000](images_bt2/bt2_07_thu_ba_cham_tp_1000.png)
*Hình 7 (`11:43`) — Thứ Ba: giữ vững kỷ luật sau nhịp rung lắc, giá chạm chính xác `TP 4,603.447` (`Target: 31.021`, `Risk/reward ratio: 2`, `+$1,000`).*

---

### Ngày 3 — Thứ Tư (`29/04/2026`): Lệnh #3 SELL `OB / PB` Tiếp Diễn Lúc Tin `19:30` -> WIN `+$1,000` (`13:05` – `16:25`)

1. **Bối cảnh & Lịch tin (`13:05`–`14:30`):**
   - Giá mở cửa `18:00` tại **`OP ~4,568.3`**. Trước đó giá đã quét (sweep) đáy ngày Thứ Ba (`~4,556.9`), nhưng cấu trúc chung vẫn giảm khi giá chạm vào một vùng **`FVG` rất lớn** trên khung `7h`.
   - Buổi tối có tin mạnh lúc **`19:30`**, nên giá đi ngang tích lũy chờ tin. Kịch bản ưu tiên: nếu tin ra không phá lên được vùng kháng cự phía trên thì giá chỉ tạo râu nến trên rồi giảm tiếp thuận xu hướng.
2. **Điểm vào lệnh & Kết quả (`14:44`–`15:58`):**
   - Lúc `19:30`, giá chạm vào vùng `FVG` xanh (`~4,556–4,566`) rồi đổ mạnh phá qua chuỗi các nến tăng cuối cùng -> tạo **`OB / Propulsion Block (PB)` tiếp diễn** (hộp màu cam quanh `4,548–4,555`).
   - Vào **SELL** tại **`4,543.865`**, đặt SL trên đỉnh cụm `PB` (`4,553.949`, `Stop: 10.084` giá), TP **`2R`** tại **`4,523.644`**. Các nến giảm liên tiếp gần như **không có râu** thể hiện lực bán cực mạnh -> chạm TP nhanh chóng (**`Wednesday: +$1000`**).

![Thứ Tư chờ tin 19:30 sau khi sweep đáy và chạm FVG lớn](images_bt2/bt2_08_thu_tu_sweep_day_va_fvg_19h30.png)
*Hình 8 (`14:30`) — Thứ Tư (`29/04`): giá chạm vùng `FVG` xanh bên dưới `OP` (`4,568.3`) và tích lũy sát giờ tin `19:30`.*

![Thứ Tư Lệnh #3 Sell theo OB/PB tiếp diễn đạt TP +$1000](images_bt2/bt2_09_thu_tu_sell_pb_tp_1000.png)
*Hình 9 (`15:55`) — Thứ Tư: sau khi phá chuỗi nến tăng và phản ứng tại `OB/PB` (hộp cam), lệnh Sell (`4,543.865`, SL `4,553.949`) sập thẳng chạm `TP 2R` (`4,523.644`) đạt `+$1,000`.*

---

### Ngày 4 — Thứ Năm (`30/04/2026`): Lệnh #4 & #5 BUY -> 2 LOSS `-$1,000` (`17:12` – `23:50`)

1. **Bối cảnh (`17:12`–`19:34`):**
   - Trước phiên Mỹ, giá đã có một nhịp tăng dựng đứng từ `~4,420` lên chạm vùng `FVG` nhỏ trên `7h` quanh **`OP ~4,637.6`** (`18:00`) và vùng đỉnh keylevel `~4,647`.
   - Mentor nhận định nhịp tăng trước đã quá mạnh nên giá có thể thiếu chất xúc tác và cần tích lũy lại quanh `OP` (vùng màu xanh) trước khi đi tiếp; nếu tích lũy quá sâu chứng tỏ bên bán có lực.
2. **Lệnh #4 — BUY Limit (`19:56`–`20:28`) -> LOSS `-$500`:**
   - Giá giảm nhẹ quét đáy cục bộ dưới `OP`, bật tăng tạo tín hiệu đảo chiều `iFVG` xanh ngọc (`~4,634`). Đặt **`BUY Limit`** quanh `4,637.603`, SL dưới đáy sweep (`4,624.528`), TP `2R` (`~4,664.06`). Tuy nhiên bên dưới còn vùng **`inducement`** và `FVG` rộng -> giá quay đầu quét thẳng SL (**`-$500`**).
3. **Lệnh #5 — BUY (`21:27`–`22:56`) -> LOSS `-$500`:**
   - Giá tiếp tục giảm lấy thanh khoản sâu hơn và tạo 2 hộp **`FVG` giảm** màu cam (`~4,618–4,621` và `~4,608–4,613`). Thấy giá chạm hộp FVG nhưng không đẩy sập tiếp mà bật lại, tác giả tiếp tục vào **BUY** quanh `~4,618.05`, SL dưới đáy `~4,605.49`, TP `2R` (`~4,643.19`).
   - Lệnh giữ qua đêm rất lâu sang đầu phiên Thứ Sáu rồi cuối cùng sập quét SL (**`-$500`**). Tổng kết Thứ Năm: **`Thursday: -$1000`**. Mentor giữ tâm lý hoàn toàn bình tĩnh vì đây là xác suất bình thường trong tuần.

![Thứ Năm xác định OP 7h và vùng tích lũy quanh keylevel](images_bt2/bt2_10_thu_nam_op_7h_tich_luy_keylevel.png)
*Hình 10 (`18:18`) — Thứ Năm (`30/04`): giá tăng mạnh chạm `FVG` trên `7h`, đánh dấu `OP` (`18:00`) quanh `4,637.6` và vùng tích lũy kỳ vọng (hộp xanh).*

![Thứ Năm Lệnh #4 Buy Limit bị quét SL -$500](images_bt2/bt2_11_thu_nam_lenh_4_buy_sl_500.png)
*Hình 11 (`20:25`) — Thứ Năm: Lệnh #4 `Buy Limit` (`~4,637.6`, SL `4,624.53`) bị quét Stop Loss (`-$500`) khi thị trường tiếp tục tìm về thanh khoản sâu hơn bên dưới.*

![Thứ Năm Lệnh #5 Buy sau FVG đi ngang rồi chạm SL tổng -$1000](images_bt2/bt2_12_thu_nam_lenh_5_fvg_sl_1000.png)
*Hình 12 (`22:45`) — Thứ Năm: Lệnh #5 `Buy` (`~4,618.05`, SL `4,605.49`) sau phản ứng quanh 2 vùng `FVG` cam, giá đi ngang tích lũy kéo dài rồi rơi chạm SL (`-$500`), tổng cả ngày `-$1,000`.*

---

### Ngày 5 — Thứ Sáu (`01/05/2026`): Lệnh #6 BUY Tin `CPI` (Sweep `OB` + `iFVG` + `PB`) -> WIN `+$1,000` (`24:44` – `26:25`)

1. **Bối cảnh & Tin CPI (`24:44`–`25:35`):**
   - Mentor chỉnh lại chính xác cây `18:00` (`OP ~4,567.2`), lúc này giá đã đi sâu vào vùng đáy/range quan trọng bên trái. Ngày Thứ Sáu có tin **`CPI`**.
   - Khi tin `CPI` ra, giá giật mạnh xuống quét thanh khoản đáy (`~4,560.5`) và chạm một **`OB`** rồi lập tức đảo chiều bật lên.
2. **Điểm vào lệnh & Kết quả (`25:35`–`26:25`):**
   - Đây là điểm vào **hợp lưu đẹp nhất cuối tuần**: (1) đã có tín hiệu đảo chiều quét thanh khoản `OB`, (2) bật tăng tạo **`Inversion Gap (iFVG)`**, và (3) hồi chạm lại `iFVG` tạo **`Propulsion Block (PB)`** xác nhận tiếp diễn.
   - Vào **BUY** quanh **`4,571.775`**, đặt SL dưới đáy cụm `OB` (`4,562.266`, `Stop: ~9.51` giá), TP **`2R`** tại **`4,590.761`**. Giá tăng vọt chạm **TP `+$1,000`** (**`Friday: +$1000`**).

![Thứ Sáu chỉnh đúng cây 18:00 tin CPI quét OB và setup Buy](images_bt2/bt2_13_thu_sau_op_18h_tin_cpi_ob.png)
*Hình 13 (`25:44`) — Thứ Sáu (`01/05`): cây `18:00` (`OP ~4,567.2`) sau khi tin `CPI` quét thanh khoản đáy `OB` (`~4,560.5`), kích hoạt setup `Buy` (`Stop: 9.509`).*

![Thứ Sáu Lệnh #6 hợp lưu iFVG + PB chạm TP 2R +$1000](images_bt2/bt2_14_thu_sau_buy_pb_ifvg_tp_1000.png)
*Hình 14 (`25:56`) — Thứ Sáu: giá retest vùng `iFVG` tạo `PB` rồi tăng thẳng lên `TP 2R` (`4,590.761`), mang về `+$1,000`.*

---

## 3. Tổng Kết Tuần & Bài Học Thực Chiến Rút Ra (`26:25` – `28:43`)

![Toàn cảnh tổng kết tuần Backtest #2: 6 lệnh, 4 Win, 2 Loss, PnL +$3000](images_bt2/bt2_15_tong_ket_tuan_4w_2l_3000_usd.png)
*Hình 15 (`28:05`) — Toàn cảnh biểu đồ `M5` cả tuần (`27/04–01/05/2026`): `Total: 6 lệnh | Win: 4 win | Loss: 2 loss | PL: +$3000` (~`+76.000.000 VNĐ`).*

### A. Thống kê tài chính tuần backtest (`$500` Risk / lệnh, cố định `2R`)
- **Tổng số lệnh:** **6 lệnh** trong 5 ngày giao dịch (`27/04` – `01/05/2026`).
- **Số lệnh thắng (`Win`):** **4 lệnh** (`4 × +$1,000 = +$4,000`, gồm Thứ Hai, Thứ Ba, Thứ Tư, Thứ Sáu).
- **Số lệnh thua (`Loss`):** **2 lệnh** (`2 × -$500 = -$1,000`, đều rơi vào Thứ Năm).
- **Lợi nhuận ròng (`PnL`):** `+$4,000 − $1,000` = **`+$3,000`** (`+6R`), tương đương **`+76.000.000 VNĐ`** như tiêu đề bài giảng.

### B. 4 Bài học kỷ luật quan trọng cho học viên
1. **Đừng tự làm phức tạp hóa biểu đồ:** Bỏ qua việc cố đoán HTF bias quá xa bên trái; chỉ tập trung vào **`OP` của cây `7h` phiên New York (`18:00 UTC+7` trên `XAUUSD · OANDA`)**, vùng thanh khoản/FVG gần nhất và hành động giá trên `M5`.
2. **Luôn bám sát nguyên lý *Candle Formation*:** Nến tăng muốn đi bền cần hình thành râu dưới (quét đáy) trước; nến giảm cần tạo râu trên (quét đỉnh) trước. Nếu giá chạy một chiều trước khi quay lại `OP`, có thể khai thác lệnh `Counter-trend` ngắn về `OP` khi có `iFVG` rõ ràng (như Thứ Ba).
3. **Cảnh giác vùng `Inducement` & `FVG` ngược hướng (bài học từ 2 lệnh SL Thứ Năm):** Khi giá đã tăng/giảm quá mạnh trước phiên và xuất hiện `inducement` + chuỗi `FVG` ngược hướng, nếu chưa phá dứt khoát qua `FVG` cản thì xác suất bị quét SL rất cao — cần thận trọng hơn hoặc giảm kỳ vọng bắt đảo chiều sớm.
4. **Tư duy xác suất theo tuần (Weekly Expectancy):** Không bao giờ đặt áp lực phải thắng cả 5/5 ngày. Với tỷ lệ `1:2` (`2R`), chỉ cần **3 ngày Win trong tuần** là bạn đã đủ dư địa bù cho **2 ngày Loss** hoặc **2 ngày BE** mà vẫn kết tuần với mức lợi nhuận `+2R` đến `+6R` bền vững.
