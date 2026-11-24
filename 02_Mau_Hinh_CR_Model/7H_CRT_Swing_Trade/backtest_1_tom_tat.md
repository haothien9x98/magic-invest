# Tóm Tắt Chi Tiết — 7H CRT Swing Trade Model (Backtest #1: +$3,300 Trong 1 Tuần Giao Dịch)

- **Nguồn bài giảng:** [Backtest swing trade 1 tuần giao dịch (YouTube — `25:02`, kênh Tôi Đi Trade Dạo)](https://www.youtube.com/watch?v=aTarNq4sPMA)
- **Full Script đối chiếu:** [backtest_1_script.md](backtest_1_script.md)
- **Thư mục khóa học:** Magic Trader Academy — `#mẫu-hình-cr-model` (`7H CRT SWING TRADE MODEL`)
- **Sản phẩm & Công cụ trong video:**
  - **Cặp giao dịch chính:** `US 100 Cash CFD` (`FXCM` — Nasdaq 100)
  - **Cặp đối chiếu SMT Divergence:** `US SPX 500 Cash` (`Blueberry` — S&P 500)
  - **Khung thời gian:** **`7H` (`7 hours`)** xác định xu hướng & thanh khoản chính — **`M5` (`5 phút`)** tìm tín hiệu vào lệnh (múi giờ biểu đồ `UTC+7`).
- **Dữ liệu thời gian backtest:** Tuần **`07/04/2026 – 10/04/2026`** (4 ngày giao dịch thực tế từ Thứ Ba đến Thứ Sáu; ở cuối video `[23:13]` mentor phát hiện đã lỡ bấm qua Thứ Hai `06/04` nên trên chart các nhãn ngày bị lệch lùi 1 ngày: `Mon`, `Tue`, `Wed`, `Fri`).

---

## 1. Hệ Thống & Quy Tắc Cốt Lõi Của `7H CRT Swing Trade Model`

Khác với phương pháp *scalping* trên khung nhỏ (`M1–M4` trong `CR Model` hay `Magic Model`), **7H CRT Swing Trade Model** nâng khung phân tích chính lên **`7H`** kết hợp vào lệnh trên **`M5`** chỉ trong **phiên New York** (`19:00 – 00:00` giờ VN):

### A. Cấu trúc hai khung thời gian (`7H` -> `M5`)
1. **Khung lớn `7H` (`HTF`):**
   - Với múi giờ `UTC+7`, các cây nến `7H` quan sát trước giờ giao dịch gồm cây `05:00` và `12:00`, sau đó là **cây nến `7H` phiên New York mở cửa lúc `19:00`** (`07:00 AM` giờ NY).
   - Dùng `7H` để đọc:
     - **CRT (Candle Range Theory):** Nến `7H` trước đó có **sweep đỉnh/đáy** của cây liền kề rồi **đóng cửa quay lại bên trong range** hay không (dấu hiệu từ chối giá / đảo chiều).
     - **Keylevel thanh khoản chính:** Các đỉnh/đáy `7H` quan trọng trong nhiều ngày hoặc vùng **FVG trên `7H` (`H7 FVG`)**.
     - **Inside Bar & Premium/Discount:** Xác định vị trí giá hiện tại đang ở vùng *Discount* (ưu tiên canh Buy lên FVG/đỉnh) hay *Premium* (ưu tiên canh Sell).
2. **Khung vào lệnh `M5` (`LTF`):**
   - Giao dịch tập trung từ khi cây `7H` mới mở cửa lúc **`19:00`** cho đến giờ đóng lệnh bắt buộc lúc **`00:00` (12 giờ đêm)**.
   - Các vùng ô màu trên chart `M5`: ô tím nhạt (`07:00–11:00` Asia), ô xám (`14:00–17:00` London), ô hồng (`20:30–00:00` phiên chứng khoán Mỹ).

![Tổng quan giao diện chia đôi khung 7H và M5 cùng đường mở cửa 19:00](images_bt1/bt1_01_tong_quan_khung_7h_m5.png)
*Hình 1 (`2:36`) — Giao diện Backtest trên `US 100 Cash CFD`: khung `7h` (trái) cho thấy hai cây nến liên tiếp sweep đỉnh rồi đóng lại trong range; khung `5m` (phải) đánh dấu mốc `19:00` khi cây `7H` phiên New York bắt đầu chạy.*

---

### B. Nguyên lý vàng "Candle Formation" (Quy luật hình thành râu nến)
Đây là xương sống phân tích xuyên suốt cả 4 ngày backtest (`3:15`–`3:44`, `8:34`–`9:35`, `12:38`–`12:52`, `16:23`–`16:45`, `19:47`–`20:05`):
- **Thị trường luôn di chuyển từ vùng thanh khoản (`Liquidity`) này đến vùng thanh khoản khác.**
- **Kịch bản cây `7H` GIẢM:** Để đóng cửa thành một cây nến giảm đúng chuẩn, trên khung nhỏ `M5` giá **phải đi lên trước** để **sweep thanh khoản phía trên**, tạo ra **râu nến trên** cho cây `7H` `19:00`, rồi mới đảo chiều giảm mạnh.
- **Kịch bản cây `7H` TĂNG:** Trên `M5` giá **phải đi xuống trước** (hoặc phản ứng ngay tại vùng hỗ trợ/FVG thấp hơn giá mở cửa `19:00`) để tạo **râu nến dưới**, rồi mới bứt phá tăng lên.
- **Quy tắc `Counter-Trend` / `Counter-Sell` khi nến đi "trái quy luật":**
  - Nếu kỳ vọng cây `7H` tăng, nhưng ngay đầu phiên giá **không xuống tạo râu dưới** mà lại chạy thẳng lên quét thanh khoản phía trên rồi xuất hiện `CSD` / `iFVG` đảo chiều giảm -> giá đang tạo **đỉnh/râu trên trước** -> lập tức chuyển sang **Counter-Sell** thuận theo dấu chân thanh khoản!
  - Ngược lại, nếu view tăng nhưng giá đã chạy tuốt lên bên trên đường mở cửa `19:00` mà chưa tạo râu dưới -> **tuyệt đối không Buy đuổi** (`18:41`–`18:49`).

![Sơ đồ vẽ tay nguyên lý hình thành râu nến trên trước khi giảm trên khung M5](images_bt1/bt1_02_nguyen_ly_tao_rau_nen_7h.png)
*Hình 2 (`3:25`) — Mentor phác thảo đường zigzag trên `M5`: sau khi cây `7H` (`05:00` và `12:00`) liên tục quét đỉnh và đóng trong range, cây `19:00` muốn giảm thì phải vòng lên quét thanh khoản tạo râu trên trước rồi mới rơi về vùng thanh khoản bên dưới.*

---

### C. Bộ quy tắc Tín hiệu vào lệnh, Quản trị vốn & Giờ cắt lệnh

| Hạng mục | Quy tắc chuẩn trong Backtest #1 |
|---|---|
| **Tín hiệu đảo chiều vào lệnh trên `M5`** | Phải hội tụ **Sweep thanh khoản** (đỉnh/đáy LTF, đỉnh phiên London, hoặc **SMT Divergence** với `SP500`) + **CSD (`Change in State of Delivery`)** và/hoặc **`iFVG`** / **`FVG`** (kèm **Breakaway Gap** / **Propulsion Block `PB`** nếu đánh tiếp diễn). |
| **Rủi ro mỗi lệnh (`1R`)** | Cố định **`$500 / lệnh`** (giả định vốn demo/quỹ chuẩn). |
| **Mục tiêu chốt lời (`TP`)** | **Fix cứng `2R`** (`+$1,000 / lệnh`). |
| **Giới hạn số lệnh mỗi phiên** | Tối đa **2 lệnh/phiên** *chỉ khi* lệnh đầu bị SL (`4:58`); nếu lệnh đầu Win hoặc đã gỡ hòa/dương -> dừng. |
| **Quy tắc đóng lệnh cuối ngày (`00:00`)** | Nếu đánh **quỹ Futures** (cấm giữ qua đêm): **cắt lệnh bắt buộc lúc `00:00` (`12 giờ` đêm)** bất kể đang ở mức R nào (`20:16`–`20:55`). Nếu đánh **quỹ CFD**: có thể dời SL về entry (`BE`) để giữ qua đêm đón sóng tin lớn. |

---

## 2. Phân Tích Chi Tiết 4 Ngày Giao Dịch & Toàn Bộ 5 Lệnh Thực Chiến

### Ngày 1 (`Tue 07/04/2026` — Nhãn chart `Mon: +$500`): Kiên nhẫn sau Lệnh #1 SL để thắng Lệnh #2

#### Bối cảnh `7H` (`2:17`–`3:45`)
- Trên `7H`, hai cây nến liên tiếp (`05:00` và `12:00` ngày `07/04`) đều tôn trọng vùng đỉnh cũ, chọc râu quét qua đỉnh cây bên trái rồi **đóng nến quay lại bên trong range** -> xác suất cao cây `19:00` sẽ là **nến giảm** hướng về vùng thanh khoản đáy bên dưới (`~23,830`).

#### Lệnh #1 — Short tại `iFVG` (`4:08`–`4:55`) -> **SL (`-$500`)**
- Sau khi giá giảm nhẹ đầu phiên `19:00` rồi hồi lên quét thanh khoản nhỏ và đóng dưới vùng `FVG` chuyển thành `iFVG` (`~24,070.17`), mentor vào **Short** ngay với **SL `24,124.30`** (`54.13` điểm), **TP `2R`**.
- **Kết quả:** Giá bật ngược lên phản ứng với vùng FVG phía trên và quét **Stop Loss** -> **`-$500` (`-1R`)**.

![Lệnh 1 ngày 1: Setup Short tại iFVG trên khung M5](images_bt1/bt1_03_ngay1_lenh1_short_setup.png)
*Hình 3 (`4:26`) — Lệnh #1 Short tại `~24,070.17` trên `M5` (đặt SL tại `24,124.30`, kéo thanh TP xuống tìm mục tiêu `2R`).*

![Lệnh 1 ngày 1 bị dính Stop Loss -500 đô](images_bt1/bt1_04_ngay1_lenh1_stop_loss.png)
*Hình 4 (`4:50`) — Giá bật tăng mạnh qua đỉnh `24,124.30` khiến Lệnh #1 dừng lỗ (`-$500`), đúng lúc này giá quay lại quét thanh khoản cao hơn quanh `~24,126–24,132`.*

#### Lệnh #2 — Re-entry Short sau Sweep + `CSD` (`4:58`–`6:05`) -> **TP `2R` (`+$1,000`)**
- Áp dụng đúng quy tắc **tối đa 2 lệnh/phiên nếu lệnh 1 SL**: quan sát thấy giá vẫn tôn trọng vùng đỉnh thanh khoản lớn hơn trên `M5` (`~24,132`), mentor kiên nhẫn chờ giá quét sạch đỉnh trên rồi đóng nến phá xuống tạo tín hiệu đảo chiều **CSD** (vạch ngang xanh ngọc `24,076.94`).
- Vào **Short** tại **`~24,076.94`**, **SL `24,137.31`**, **TP `2R` tại `23,955.48`** -> Giá rơi mạnh xuyên qua phiên Mỹ (`20:30`) chạm TP gọn gàng -> **`+$1,000` (`+2R`)**.
- **Tổng kết Ngày 1:** 1 Loss (`-$500`) + 1 Win (`+$1,000`) = **`+$500` (`+1R`)**.

![Lệnh 2 ngày 1 cán TP 2R thu về +1000 đô, kéo tổng ngày thành +500 đô](images_bt1/bt1_05_ngay1_lenh2_tp_1000usd.png)
*Hình 5 (`5:56`) — Kết quả ngày đầu tiên (`07/04`): Lệnh #1 `-$500`, Lệnh #2 sau sweep + `CSD` (`~24,076.94`, SL `24,137.31`) chạm TP `2R` (`23,955.48`) mang về `+$1,000` -> lãi ròng `+$500`.*

---

### Ngày 2 (`Wed 08/04/2026` — Nhãn chart `Tue: +$1,000`): Sweep Đỉnh HTF & Counter-Sell Chuẩn Mực

#### Bối cảnh `7H` (`7:40`–`8:58`)
- Cây `7H` (`12:00` ngày `08/04`) bật tăng rất mạnh và **quét thẳng qua đỉnh swing quan trọng của ngày `18/03/2026` (`24,982.55`)**.
- Dù động lượng tăng còn mạnh, nguyên lý cốt lõi là khi giá đã chạm và lấy thanh khoản ở đỉnh HTF lớn thì **bất kỳ lúc nào cũng có thể quay đầu** hướng về vùng thanh khoản đối diện. Nếu giá tiếp tục đẩy lên quét thanh khoản đầu phiên `19:00` để tạo đỉnh/râu trên trước -> kích hoạt kịch bản **Counter-Sell**.

![Cây nến 7H ngày thứ 2 quét qua đỉnh thanh khoản HTF quan trọng từ ngày 18/03](images_bt1/bt1_06_ngay2_7h_sweep_dinh_htf.png)
*Hình 6 (`7:45`) — Khung `7h` (trái): đường ngang xanh ngọc nối đỉnh `Wed 18 Mar '26` (`24,982.55`) vừa bị cây nến tăng `08/04` quét thanh khoản; góc dưới hiển thị nhãn `Mon: +$500` của ngày trước.*

#### Lệnh #3 — Counter-Sell sau Sweep Đỉnh London + `iFVG` + `CSD` (`9:01`–`10:32`) -> **TP `2R` (`+$1,000`)**
- Trên `M5`, giá đi lên quét đồng thời thanh khoản **internal** và **external** (đỉnh phiên London `14:00–17:00` quanh `~25,095–25,113`), hình thành **râu trên trước** (trái với cấu trúc nến tăng chuẩn phải tạo râu dưới trước).
- Ngay sau cú sweep, lực bán đạp xuống tạo vùng **iFVG** (ô xanh ngọc) kết hợp đường **CSD** tại **`25,064.50`**.
- Vào **Short** theo xác nhận CSD (`~25,064.50`), **SL `25,114.75`** (`~50` điểm), **TP `2R` tại `24,963.93`**. Giá giảm một mạch chạm TP trước `21:00` -> **`+$1,000` (`+2R`)**.

![Lệnh 3 ngày 2 Counter-Sell sau khi sweep đỉnh London và tạo iFVG + CSD đạt +1000 đô](images_bt1/bt1_07_ngay2_lenh3_short_tp_1000usd.png)
*Hình 7 (`9:55`) — Setup Counter-Sell ngày `08/04`: quét đỉnh London, hình thành iFVG (ô xanh) + phá đường `CSD` (`25,064.50`), SL `25,114.75`, TP `2R` tại `24,963.93` -> Win `+$1,000`.*

---

### Ngày 3 (`Thu 09/04/2026` — Nhãn chart `Wed: +$1,000`): Inside Bar Vùng Discount, 7H FVG & Propulsion Block (PB)

#### Bối cảnh `7H` (`11:03`–`12:45`)
- Sau nhịp điều chỉnh nhẹ, các cây nến `7H` liên tiếp nằm gọn trong cấu trúc **Inside Bar** bên trong biên độ cây nến tăng khổng lồ trước đó (`24,781.51 – 25,113.33`).
- Xét **Premium / Discount**, giá đang nằm tại vùng **Discount** và chạm đúng vào một vùng **`FVG 7H` (`H7 FVG`)** rất mạnh bên dưới (`~24,884`) nhưng không thể giảm xuyên thủng -> cho tín hiệu `sweep` nhẹ và đóng cửa giữ vững bên trong range -> chuyển **View Buy**.
- **Mục tiêu (`Target`) trên `7H`:** Kéo giá lên lấp vùng **`FVG 7H` phía trên quanh `24,960 – 24,965`**.

![Khung 7H ngày thứ 3: cấu trúc Inside Bar trong vùng Discount chạm FVG 7H](images_bt1/bt1_08_ngay3_7h_inside_bar_discount.png)
*Hình 8 (`11:36`) — Khung `7h` (trái): đánh dấu biên độ cây nến mẹ (`24,781.51 – 25,113.33`); các nến sau tạo Inside Bar ở nửa dưới (Discount) chạm vào vùng FVG trước đó.*

![Vùng target FVG 7H phía trên và tín hiệu CSD + Breakaway Gap trên M5](images_bt1/bt1_09_ngay3_7h_target_fvg_va_gap.png)
*Hình 9 (`13:02`) — Vùng cam trên `7h` (`~24,955–24,975`) là mục tiêu tăng giá. Bên phải (`M5`), ngay trước/trong mốc `19:00`, giá bật tăng mạnh tạo `CSD` kèm khoảng trống `Breakaway Gap` xác nhận lực mua.*

#### Lệnh #4 — Long thuận xu hướng tại **PB (Propulsion Block)** (`13:27`–`14:16`) -> **TP `2R` (`+$1,000`)**
- Sau khi tạo `CSD` và `Breakaway Gap` trên `M5`, giá điều chỉnh hồi nhẹ chạm vào vùng **`M5 FVG`** (ô cam nhỏ quanh `24,875–24,882`), rồi bật tăng phá qua nến giảm cuối cùng của nhịp hồi (đường ngang xanh ngọc `PB` quanh `~24,895`).
- Vào **Long** theo tín hiệu tiếp diễn **PB** tại **`24,898.64`**, **SL `24,868.30`** (`30.34` điểm), **TP `2R`** (`60.53` điểm) tại **`24,959.17`** (nằm vừa khít trong mép dưới của vùng `H7 FVG` target!).
- Dù đầu phiên `20:30` có rung lắc mạnh, mức SL dưới đáy nhịp hồi vẫn an toàn tuyệt đối và giá bứt phá chạm TP **`+$1,000` (`+2R`)**.

![Lệnh 4 ngày 3 vào Long theo tín hiệu PB sau khi test M5 FVG, TP 2R ngay tại FVG 7H](images_bt1/bt1_10_ngay3_lenh4_pb_long_setup.png)
*Hình 10 (`13:48`) — Lệnh #4 Long tại `24,898.64` ngay khi nến `M5` kích hoạt `PB` (test FVG cam rồi phá đường xanh ngọc), SL `24,868.30` (`30.34` điểm), TP `2R` (`24,959.17`) chạm đúng vùng cam `H7 FVG`.*

![Lệnh 4 ngày 3 chạm TP +1000 đô gọn gàng](images_bt1/bt1_11_ngay3_lenh4_tp_1000usd.png)
*Hình 11 (`14:16`) — Giá đẩy lên chạm đúng mục tiêu `24,959.17` (`2R`, `+$1,000`), nâng tổng lợi nhuận 3 ngày đầu lên `+$2,500`.*

---

### Ngày 4 (`Fri 10/04/2026` — Nhãn chart `Fri: +$800`): SMT Divergence với SP500, Tin CPI & Đóng Lệnh Lúc `00:00`

#### Bối cảnh `7H` & Đối chiếu `SMT Divergence` (`14:53`–`16:15`)
- Trên `7H` của `US 100`, giá đã tiến sát đỉnh cây nến mẹ lớn và liên tiếp có các cây nến rút râu trên. Cây `19:00` của `US 100` chưa trực tiếp vượt đỉnh liền trước, nhưng khi kiểm tra sang **`US SPX 500 Cash`** (`Blueberry`), `SP500` **đã quét qua đỉnh `7H` (`~6,830.40`)**.
- Sự lệch pha một chỉ số quét đỉnh còn một chỉ số chưa quét tạo ra tín hiệu phân kỳ **SMT Divergence** rõ nét -> củng cố kịch bản canh **Sell** cho cây `7H` cuối tuần, nhưng vẫn phải kiên nhẫn chờ `M5` hình thành râu trên trước rồi mới xác nhận.

![Khung 7H của US 100 ngày 10/04 trước đỉnh lớn, chuẩn bị đối chiếu SMT với SP500](images_bt1/bt1_12_ngay4_7h_smt_voi_sp500.png)
*Hình 12 (`15:25`) — Khung `7h` của `US 100` ngày `10/04/2026`: liên tục rút chân quanh đỉnh `~25,156–25,178`, đồng thời hiển thị nhãn kết quả các ngày trước.*

![Biểu đồ US SPX 500 đã quét đỉnh 7H tạo SMT Divergence với Nasdaq](images_bt1/bt1_13_ngay4_sp500_sweep_dinh_smt.png)
*Hình 13 (`16:02`) — Đối chiếu sang `US SPX 500 Cash`: cả trên `7h` (trái) và `5m` (phải), `SP500` đã chính thức sweep vượt đỉnh `~6,830.40` trong khi `US 100` chưa vượt -> xác nhận **SMT Divergence**.*

#### Xử lý nhiễu tin **CPI** & Kỷ luật không Buy đuổi (`16:54`–`19:10`)
- Ngày `10/04` có tin **CPI** khiến giá giật râu quét mạnh đầu giờ `19:00` (`~25,227`).
- Ban đầu giá chưa tạo được `CSD` bán sạch sẽ mà phản ứng ngược qua `iFVG` tăng (`18:12`–`18:25`). Mentor từng cân nhắc kịch bản chuyển sang View Buy, **nhưng lập tức từ chối không vào lệnh Buy** vì giá đang giao dịch tuốt bên trên đường mở cửa `19:00` mà chưa hề tạo râu dưới đúng quy luật (`18:41`–`18:49`).

![Nhịp giật tin CPI quét thanh khoản và vùng iFVG/CSD theo dõi trên M5](images_bt1/bt1_14_ngay4_tin_cpi_sweep_ifvg_csd.png)
*Hình 14 (`17:15`) — Cú giật tin CPI trên `US 100` khung `5m`: quét đỉnh mạnh mẽ nhưng chưa xác nhận đóng nến đảo chiều rõ ràng nên mentor kiên nhẫn chờ `confirm` thêm.*

#### Lệnh #5 — Short sau cú Sweep `22:30` + `CSD` + `Bearish FVG` (`19:15`–`21:39`) -> **Đóng lúc `00:00`: `+1.64R` (`+$800`)**
- Sau khi giá kéo lên quét đỉnh CPI lần nữa lúc `22:25` (vùng `~25,248.94`, hoàn chỉnh râu nến trên cho cây `7H`), lực bán áp đảo đạp giá gãy qua đường `CSD` (vạch xanh ngọc `~25,190`) và để lại một vùng **`FVG` giảm** (ô cam nhỏ `~25,215–25,222`).
- Vào **Short** quanh **`25,190.07`**, **SL `25,250.24`** (`60.17` điểm).
- **Quy tắc đóng lệnh cuối phiên (`00:00`):** Do quy định của các **quỹ Futures** không cho phép giữ lệnh qua đêm, mentor chủ động **cắt lệnh đúng mốc `00:00` (`12 giờ` đêm)** tại mức giá **`25,091.50`** (đạt **`98.57` điểm**, tỷ lệ **`1.64R`** ≈ **`+$800`**).
- *Mở rộng cho quỹ CFD:* Nếu quan sát tiếp diễn biến sau giờ đóng cửa, đến **`05:00` sáng hôm sau** có tin tức đẩy giá sập thẳng xuống `~24,760` (`21:07`–`21:24`) -> trader giao dịch trên **quỹ CFD** hoàn toàn có thể **dời SL về entry (`BE`)** để giữ lệnh qua đêm ăn trọn con sóng lớn hơn.

![Lệnh 5 ngày 4 vào Short sau khi xuất hiện CSD và FVG giảm](images_bt1/bt1_15_ngay4_lenh5_short_setup.png)
*Hình 15 (`19:38`) — Setup Short ngày `10/04` sau cú quét `22:25`: giá gãy đường `CSD` và hồi chạm FVG giảm (ô cam), SL đặt trên đỉnh `25,250.24` (`60.17` điểm).*

![Lệnh 5 đóng đúng 00:00 đạt 1.64R (+800 đô) và cú sập mạnh lúc 05:00 sáng hôm sau](images_bt1/bt1_16_ngay4_cat_lenh_12h_dem_800usd.png)
*Hình 16 (`23:55`) — Cắt lệnh đúng `00:00` (`Sat 11 Apr`): thu về `98.57` điểm (**`1.64R`**, nhãn **`+$800` / `Fri: +$800`**). Phía bên phải cho thấy cú sập sâu lúc `05:00` sáng cho người dùng quỹ CFD giữ qua đêm.*

---

## 3. Bảng Thống Kê Chi Tiết & Tổng Kết Hiệu Suất Cả Tuần

> **Lưu ý đối chiếu ngày (`21:48`–`23:32`):** Ở phần tổng kết cuối video, mentor nhận ra mình đã vô tình tua qua Thứ Hai `06/04/2026`, dẫn đến các dòng chữ ghi trên chart bị đặt tên lùi 1 ngày (`Mon` thực chất là `Tue 07/04`, `Tue` là `Wed 08/04`, `Wed` là `Thu 09/04`, còn `Fri` đúng là `Fri 10/04`). Tổng thời gian backtest thực tế là **4 ngày giao dịch (`07/04 – 10/04/2026`)**.

| Ngày (Chart thực tế / Nhãn mentor) | Lệnh | Hướng | Cơ sở phân tích `7H` & `M5` | Entry / SL / Exit (quan sát trên chart) | RR | Kết quả (`1R = $500`) |
|---|---|---|---|---|---|---|
| **Ngày 1:** `Tue 07/04` *(nhãn `Mon`)* | #1 | **Short** | `7H` quét đỉnh đóng trong range; `M5` sweep nhẹ + `iFVG` | Entry `24,070.17` · SL `24,124.30` (`54.13` pts) | `-1.00R` | **`-$500`** (Loss) |
| **Ngày 1:** `Tue 07/04` *(nhãn `Mon`)* | #2 | **Short** | Giữ nguyên view giảm; `M5` quét thanh khoản cao hơn + `CSD` | Entry `~24,076.94` · SL `24,137.31` · TP `23,955.48` | `+2.00R` | **`+$1,000`** (Win) |
| **Ngày 2:** `Wed 08/04` *(nhãn `Tue`)* | #3 | **Short** *(Counter)* | `7H` quét đỉnh swing `18/03` (`24,982.55`); `M5` quét đỉnh London + `iFVG` + `CSD` | Entry `~25,064.50` · SL `25,114.75` · TP `24,963.93` | `+2.00R` | **`+$1,000`** (Win) |
| **Ngày 3:** `Thu 09/04` *(nhãn `Wed`)* | #4 | **Long** | `7H` Inside Bar ở Discount chạm `H7 FVG`, target `H7 FVG` trên; `M5` `CSD` + `Breakaway Gap` + `PB` test `M5 FVG` | Entry `24,898.64` · SL `24,868.30` (`30.34` pts) · TP `24,959.17` (`60.53` pts) | `+2.00R` | **`+$1,000`** (Win) |
| **Ngày 4:** `Fri 10/04` *(nhãn `Fri`)* | #5 | **Short** | **SMT Divergence** (`SP500` sweep đỉnh, `US100` chưa); tin CPI tạo râu trên + `CSD` + `FVG` giảm; đóng bắt buộc `00:00` | Entry `25,190.07` · SL `25,250.24` (`60.17` pts) · Close `25,091.50` (`98.57` pts) | `+1.64R` | **`+$800`** *(làm tròn từ ~$820)* (Win) |

### Chỉ số tổng hợp tuần Backtest #1
- **Số ngày giao dịch:** **4 ngày** (`07/04 – 10/04/2026`)
- **Tổng số lệnh:** **5 lệnh** (**4 Win – 1 Loss**)
- **Tỷ lệ thắng (Win Rate):** **`80%`**
- **Tổng R kiếm được:** **`+6.64R`** (`-1R + 2R + 2R + 2R + 1.64R`)
- **Tổng lợi nhuận ròng (theo con số chốt trên chart):** **`+$3,300`** (`+$500 + $1,000 + $1,000 + $800`)

---

## 4. Bài Học Rút Ra Để Áp Dụng Vào Thực Chiến

1. **Đơn giản hóa chỉ còn 2 khung (`7H` + `M5`):** Không cần nhìn quá nhiều khung thời gian gây nhiễu. `7H` đọc câu chuyện thanh khoản + cấu trúc nến (`Candle Formation`), `M5` chờ quét thanh khoản + `CSD`/`iFVG`/`PB` để bóp SL.
2. **Luôn kiểm tra "Râu nến nào hình thành trước":** Đây là bộ lọc tối quan trọng để biết mình đang thuận kịch bản hay có cơ hội đánh `Counter-Trend`, đồng thời tránh tuyệt đối tâm lý FOMO Buy đuổi khi giá đã nằm tuốt trên giá mở cửa `19:00` mà chưa tạo râu dưới.
3. **Tận dụng `SMT Divergence` giữa `US 100` và `US SPX 500`:** Khi một chỉ số đã quét đỉnh `7H` mà chỉ số kia chưa quét, đó là xác nhận thanh khoản cực mạnh trước khi tìm điểm đảo chiều trên `M5`.
4. **Kỷ luật giới hạn 2 lệnh/phiên & Giờ cắt lệnh `00:00`:** Thua lệnh 1 không cay cú; chỉ đánh lệnh 2 khi cấu trúc `7H` còn nguyên vẹn và có `CSD` mới. Đánh quỹ Futures phải dứt khoát đóng lệnh lúc `00:00` (`12h` đêm VN) để bảo vệ tài khoản khỏi quy tắc cấm giữ qua đêm.
