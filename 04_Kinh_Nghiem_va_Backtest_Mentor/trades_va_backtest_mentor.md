# Nhật Ký Trades Thực Chiến (`#trades`) & Kho Video Backtest (`#backtest`)

Tổng hợp đầy đủ dữ liệu từ 2 kênh thực hành của Mentor `MagicTrader` trên Discord Magic Trader Academy:
- **Kênh `#backtest`:** https://discord.com/channels/1168394145627385917/1480870019758952540 (`26` video YouTube Backtest & Trade Recap từ `10/03/2026` đến `04/10/2026`).
- **Kênh `#trades`:** https://discord.com/channels/1168394145627385917/1481999381497643028 (`45` bài đăng lệnh thực chiến từ `13/03/2026` đến `04/11/2026`, kèm `8` ảnh biểu đồ phân tích chi tiết giai đoạn `10–11/2026` trong `images/mentor_tr_*.png`).

---

## Phần 1 — Phân Tích Chi Tiết 8 Biểu Đồ Setup Mới Nhất Trong `#trades` (Giai Đoạn Tháng `10–11/2026`)

Quan sát chuỗi lệnh mới nhất cho thấy sự chuyển dịch rõ rệt của Mentor từ `M15 - M1` ICT Scalping giai đoạn tháng `3–5/2026` sang hệ thống **`CR Model` (`7H`, `13H`, `19H`, `20H`) trên khung `H1 -> M4/M5`** cho **Nasdaq (`NAS100`)** và **`CSD; PB` trên `D1 -> M15`** cho lệnh khung lớn.

### 1.1. `19/10/2026` — `20H CR Model` của `NASDAQ`
- **Bài đăng `#40` (`20/10/26`):** *"19/10/2026 | Mẫu hình 20H CR Model của NASDAQ"*

![20H CR Model NASDAQ ngày 19/10/2026](images/mentor_tr_01_20h_cr_nasdaq.png)

- **Các bước thực thi ghi chú trên biểu đồ (`US 100 Cash CFD · H1 & M4 · FXCM`):**
  1. `1/ sweep 20H candle low` — Giá quét xuống dưới đáy cây nến H1 `20H`.
  2. `2/ sweep premarket low` — Hợp lưu quét luôn đáy thanh khoản trước phiên (`premarket low`).
  3. `3/ M4 có CSD + nến tạo đáy = entry` — Bật lệnh Buy Long (vùng giá trên thước đo `29,711.50` – `29,811.75`, hiển thị lợi nhuận `+$802.00`).

---

### 1.2. `21/10/2026` — `7H CR Model` của `NASDAQ`
- **Bài đăng `#41` (`21/10/26`):** *"21/10/2026 | Mẫu hình 7H CR Model của NASDAQ"*

![7H CR Model NASDAQ ngày 21/10/2026](images/mentor_tr_02_7h_cr_nasdaq.png)

- **Các bước thực thi ghi chú trên biểu đồ (`US 100 Cash CFD · 1h & M4 · FXCM`):**
  1. `1/ Sweep đáy cây nến 7H` — Giá quét thanh khoản đáy nến H1 `7H`.
  2. `2/ hợp lưu cùng H1 FVG` — Điểm sweep nằm gọn bên trong vùng `H1 FVG` tăng (hộp màu cam lớn).
  3. `3/ M4 có mẫu hình engulfing` — Khung `M4` xác nhận nến nhấn chìm tăng -> Entry Buy Long (thước đo `29,873.25` – `29,923.25`, hiển thị `+$1,000.00`).

---

### 1.3. `21/10/2026` — `13H CR Model` của `NASDAQ` (Kiên Nhẫn Chờ `iFVG`)
- **Bài đăng `#42` (`21/10/26`):** *"21/10/2026 | Mẫu hình 13H CR Model của NASDAQ"*

![13H CR Model NASDAQ ngày 21/10/2026 - Khung H1](images/mentor_tr_03_13h_cr_nasdaq_1.png)

![13H CR Model NASDAQ ngày 21/10/2026 - Khung M4 iFVG](images/mentor_tr_04_13h_cr_nasdaq_2.png)

- **Các bước thực thi ghi chú trên 2 biểu đồ (`US 100 Cash CFD · 1h & M4 · FXCM`):**
  - **Trên `H1`:** *"Nến H1 cây `14H` sweep đáy nến H1 cây `13H` đồng thời chạm `H1 FVG` (hợp lưu)"*.
  - **Trên `M4` (bài học lọc nhiễu rất quan trọng):**
    1. *"1/ Không vào lệnh ngay cây nến sweep đầu tiên và cây nến này chạm FVG rút râu khá sâu."*
    2. *"2/ Vào lệnh cây nến này vì đã phá FVG để tạo `iFVG` đảo chiều"* (hộp màu xanh ngọc ngay phía trên đáy) -> Entry Buy Long (hiển thị `29,828.00` – `29,868.00`, `+$800.00`).

---

### 1.4. `26/10/2026` — `19H CR Model` của `NASDAQ` (2 Lệnh: BE Lệnh 1, Win Lệnh 2 Với `M5 PB`)
- **Bài đăng `#43` (`27/10/26`):** *"26/10/2026 | Mẫu hình 19H CR Model của NASDAQ"*

![19H CR Model NASDAQ ngày 26/10/2026 - Lệnh 1 BE](images/mentor_tr_05_19h_cr_nasdaq_1.png)

![19H CR Model NASDAQ ngày 26/10/2026 - Lệnh 2 M5 PB](images/mentor_tr_06_19h_cr_nasdaq_2.png)

- **Các bước thực thi ghi chú trên 2 biểu đồ (`US 100 Cash CFD · 1h & M4/M5 · FXCM`):**
  - **Bối cảnh `H1`:** Hợp lưu cùng `H1 FVG` (hộp màu cam).
  - **Lệnh 1 (`M4`):** *"Sweep đáy nến `19H` và `M4` có nến engulfing. Kéo BE khi đạt `1.5R`. Kết quả: `BE`"* (hiển thị `29,238.50` – `29,242.50`, `+$16.00`).
  - **Lệnh 2 (`M5`):** *"Vẫn là xu hướng của lệnh 1 (tăng). Buy khi `M5` có `PB`"* (hiển thị `29,297.25` – `29,414.75`, `+$705.00`).
  - **Bài học thực chiến:** Lệnh 1 bị quét `BE` không làm thay đổi nhận định cấu trúc chính; khi `M5` tiếp tục hình thành `PB` đúng chiều thì vẫn tự tin vào lệnh 2 (nằm trong giới hạn tối đa 2 lệnh/ngày).

---

### 1.5. `04/11/2026` — Setup Khung Lớn `D1 - M15` (`CSD; PB`)
- **Bài đăng `#44` (`04/11/26`):** *"04/11/2026 | Kiến thức áp dụng: CSD; PB | Timeframe: D1 - M15"*

![Setup D1 sweep đáy cây bên trái ngày 04/11/2026](images/mentor_tr_07_04_11_csd_pb_1.png)

![Setup M15 CSD và M15 PB ngày 04/11/2026](images/mentor_tr_08_04_11_csd_pb_2.png)

- **Các bước thực thi ghi chú trên 2 biểu đồ (`US 100 Cash CFD · 1D & 15m · FOREX.com`):**
  - **Trên `D1`:** *"D1 sweep đáy cây bên trái"* (râu dưới dài quét xuống dưới đáy ngày trước đó rồi đóng rút chân mạnh).
  - **Trên `M15`:** Giá phục hồi chữ V mạnh mẽ phá lên tạo **`M15 CSD`**, sau đó điều chỉnh về vùng `FVG` (hộp cam) và tiếp tục bứt phá qua **`M15 PB`** -> Entry Buy Long ngay tại `M15 PB` (hiển thị `28,194.50` – `28,334.75`, `+$1,122.00`).

---

## Phần 2 — Toàn Bộ 45 Nhật Ký Lệnh Thực Chiến Trong `#trades` (`13/03/2026` – `04/11/2026`)

| STT | Ngày đăng | Khung thời gian | Tài sản / Setup & Ghi chú từ Mentor |
|---|---|---|---|
| `1` | `13/03/2026` | `M15 - M1` | `12/3/2026: Buy XAU` \| `13/3/2026: Buy XAU` (`2` ảnh) |
| `2` | `13/03/2026` | `M15 - M1` | `13/3/2026: Buy NQ` (`1` ảnh) |
| `3` | `16/03/2026` | `M15 - M1` | `16/3/2026: Buy XAU` (`1` ảnh) |
| `4` | `16/03/2026` | `M15 - M1` | `16/3/2026: Buy S&P500` (`1` ảnh) |
| `5` | `17/03/2026` | `M15 - M1` | `17/3/2026: Buy XAU` (`1` ảnh) |
| `6` | `18/03/2026` | `M15 - M1` | `18/3/2026: Sell XAU` (`1` ảnh) |
| `7` | `19/03/2026` | `M15 - M1` | `19/3/2026: Buy XAU` (`1` ảnh) |
| `8` | `20/03/2026` | `M15 - M1` | `20/3/2026: Buy XAU` (`1` ảnh) |
| `9` | `20/03/2026` | `M5 - M1` | `20/3/2026: Sell XAU` (`1` ảnh) |
| `10` | `25/03/2026` | `M15 - M1` | `Lệnh 1: Buy XAU` \| `Lệnh 2: Buy XAU` (`1` ảnh) |
| `11` | `25/03/2026` | — | Bài đăng chỉ có hình ảnh biểu đồ (`1` ảnh) |
| `12` | `25/03/2026` | — | **`Sell SP500 +5.24R`** (`1` ảnh) |
| `13` | `26/03/2026` | `M15 - M1` | `Lệnh 1: Sell XAU` \| `Lệnh 2: Buy SP500` (`2` ảnh) |
| `14` | `27/03/2026` | `M15 - M1` | `27/3/2026: Buy XAU` (`1` ảnh) |
| `15` | `30/03/2026` | `M15 - M1` | `30/3/2026: Buy Limit XAU` (`1` ảnh) |
| `16` | `31/03/2026` | `M15 - M1` | `ICT scalping: M15 - M1` (`2` ảnh) |
| `17` | `31/03/2026` | `M15 - M1` | `ICT scalping: M15 - M1` (`1` ảnh) |
| `18` | `01/04/2026` | `H4 - M15 - M5 - M1` | `01/4/2026 | ICT scalping: H4-M15-M5-M1` (`1` ảnh) |
| `19` | `06/04/2026` | `M15 - M1` | `06/4/2026: | ICT scalping: M15 - M1` (`1` ảnh) |
| `20` | `08/04/2026` | `M15 - M1` | `08/4/2026: | ICT scalping: M15 - M1` (`1` ảnh) |
| `21` | `09/04/2026` | `M15 - M1` | `09/4/2026: | Gold and SP500` (`2` ảnh) |
| `22` | `10/04/2026` | `M5 - M1` | `10/4/2026: | Gold` (`1` ảnh) |
| `23` | `13/04/2026` | `H4 - M15 - M1` | Keylevel M15 hợp lưu `H4 FVG` -> M15 sweep đáy M15 + swing low -> **`M1 CSD entry`** (`1` ảnh) |
| `24` | `15/04/2026` | `H1 - M15 - M1` | Keylevel M15 hợp lưu `H1 FVG` -> M15 sweep đáy M15 + swing low -> **`M1 iFVG entry`** (`1` ảnh) |
| `25` | `20/04/2026` | `D1 - M15 - M1` | `20/4/2026 | ICT scalping: D1 - M15 - M1` (`4` ảnh) |
| `26` | `20/04/2026` | `M15 - M5 - M1` | `Continuation trade` (`2` ảnh) |
| `27` | `22/04/2026` | `H1 - M5 - M1` | `Reversal trade` (`3` ảnh) |
| `28` | `24/04/2026` | `M15 - M1` | `23/4/2026 | ICT scalping: M15 - M1` (`1` ảnh) |
| `29` | `24/04/2026` | `M15 - M5 - M1` | `24/4/2026 | ICT scalpng: M15 - M5 - M1` (`2` ảnh) |
| `30` | `04/05/2026` | `M15 - M2` | M15 giảm -> Sell: quay lại sweep `M15 external liquidity` (đỉnh) + **`M2 iFVG`** -> Enter & **`TP 3R`** (`1` ảnh) |
| `31` | `08/05/2026` | `M15 - M1` | `08/5/2026 | ICT scalping: M15 - M1` (`1` ảnh) |
| `32` | `12/05/2026` | `M15 - M1` | Sweep `London session high` + `H4 candle high` + `H1 bearish FVG` (keylevel) \| **`M1 CSD + PB = entry`** (`1` ảnh) |
| `33` | `13/05/2026` | `M5 - M1` | Tip giao dịch vàng phiên Asia không xác định: `M5` giảm -> `M1` về vùng premium của `M5` -> **`M1 CSD`** => Enter (`1` ảnh) |
| `34` | `13/05/2026` | `H1 - M5 - M1` | `H1` tăng, giá về `H1 FVG` rút chân giữ giá -> `M5` có `CSD` tại `H1 FVG` -> Enter `M1` sau khi `M5` test lại (`1` ảnh) |
| `35` | `14/05/2026` | `H1 - M5 - M1` | `H1` tăng + `M5` tăng, giá về `M5 FVG` trong vùng `M5 discount` -> `M1` có `iFVG` + quay lại test vùng dưới `iFVG` -> Enter `M1` khi có `iFVG double confirm` (`1` ảnh) |
| `36` | `20/05/2026` | `H1 - M15 - M1` | Phân tích trên ảnh + Video YouTube Short: https://youtube.com/shorts/is7H82MGLcc?feature=share (`1` ảnh) |
| `37` | `22/05/2026` | `H4 - M15 - M1` | `20/5/2026 | ICT scalping: H4 - M15 - M1` (`3` ảnh) |
| `38` | `23/05/2026` | `H4 - M15 - M1` | `22/5/2026` — `FX:NAS100`: https://www.tradingview.com/x/SjUp31Y2/ |
| `39` | `27/05/2026` | — | `27/5/2026: ICT scalping sử dụng "Tip giao dịch phiên New York"` (`1` ảnh) |
| `40` | `20/10/2026` | `H1 - M4` | **`19/10/2026 | Mẫu hình 20H CR Model của NASDAQ`** (xem hình mục `1.1`) |
| `41` | `21/10/2026` | `H1 - M4` | **`21/10/2026 | Mẫu hình 7H CR Model của NASDAQ`** (xem hình mục `1.2`) |
| `42` | `21/10/2026` | `H1 - M4` | **`21/10/2026 | Mẫu hình 13H CR Model của NASDAQ`** (xem hình mục `1.3`) |
| `43` | `27/10/2026` | `H1 - M4/M5` | **`26/10/2026 | Mẫu hình 19H CR Model của NASDAQ`** (xem hình mục `1.4`) |
| `44` | `04/11/2026` | `D1 - M15` | **`04/11/2026 | Kiến thức áp dụng: CSD; PB`** (xem hình mục `1.5`) |
| `45` | `04/11/2026` | `D1 - M30` | `03/11/2026 | Kiến thức áp dụng: CSD` (`2` ảnh trên Discord) |

---

## Phần 3 — Danh Sách Đầy Đủ 26 Video Backtest & Trade Recap Trong `#backtest`

Toàn bộ `26` bài đăng đều có link YouTube công khai/không công khai do `MagicTrader` chia sẻ để học viên tự mở xem trực tiếp theo từng giai đoạn phương pháp:

| Số | Ngày đăng | Tiêu đề | Timeframe | Kiến thức | Link YouTube |
|---|---|---|---|---|---|
| `#1` | `10/03/2026` | `BACKTEST ICT + MAGIC ZONE` | `D1 + M15` | Học phần ICT + Magic Zone | https://youtu.be/JQuwJIzV-8U |
| `#2` | `10/03/2026` | `BACKTEST PHƯƠNG PHÁP ICT` | `D1 + H1 + M5` | ICT | https://youtu.be/b82cFN-btsc |
| `#3` | `11/03/2026` | `BACKTEST PHƯƠNG PHÁP MAGIC ZONE` | `D1 + H1 + M5` | Học phần Magic Zone | https://youtu.be/WOkEIAzBLSM |
| `#4` | `12/03/2026` | `BACKTEST PHƯƠNG PHÁP ICT` | `M15 + M1` | Học phần ICT | https://youtu.be/jPPByLJfXFM |
| `#5` | `14/03/2026` | `BACKTEST PHƯƠNG PHÁP ICT` | `M15 + M1` | Học phần ICT | https://youtu.be/EWKkL_tTljQ |
| `#6` | `15/03/2026` | `BACKTEST PHƯƠNG PHÁP ICT` | `H1 + M5` | Học phần ICT | https://youtu.be/52dtOGD_3Mc |
| `#7` | `27/03/2026` | `BACKTEST PHƯƠNG PHÁP ICT` | `M15 + M1` | Học phần ICT | https://youtu.be/uY4Uh7xj5FA |
| `#8` | `28/03/2026` | `RECAP 1 TUẦN GIAO DỊCH` | — | Trade Recap | https://youtu.be/whrFl2C8lx8 |
| `#9` | `31/03/2026` | `RECAP CÁC LỆNH GIAO DỊCH XAU & NASDAQ` | — | Trade Recap (`XAU & NASDAQ`) | https://youtu.be/TAg8Gg1QMWc |
| `#10` | `05/04/2026` | `BACKTEST PHƯƠNG PHÁP ICT - GIAO DỊCH CHỈ SỐ` | `M15 - M1` | Học phần ICT (Chỉ số) | https://youtu.be/wWWdrq5BnOE |
| `#11` | `11/04/2026` | `BACKTEST PHƯƠNG PHÁP ICT` | `H4 - M5` | Học phần ICT | https://youtu.be/KKURnKZRhqc |
| `#12` | `22/04/2026` | `TRADE RECAP` | `H1 - M5` | Học phần ICT | https://youtu.be/vPQgnz4g2rw |
| `#13` | `25/04/2026` | `BACKTEST PHƯƠNG PHÁP ICT SCALPING XAU PHIÊN LONDON` | `H1 - M15 - M1` | Học phần ICT (XAU London) | https://youtu.be/7cZSY4ITQCs |
| `#14` | `30/04/2026` | `TRADE RECAP` | `H1 - M15 - M5 - M1` | Học phần ICT | https://youtu.be/wDganwKSe9I |
| `#15` | `09/05/2026` | `TRADE RECAP` | `D1 - M15 - M1` | Học phần ICT | https://youtu.be/AWTGw_nN4d8 |
| `#16` | `14/05/2026` | `TRADE RECAP` | `H1 - M5 - M1` | Học phần ICT | https://youtu.be/X1_QQcTsMLQ |
| `#17` | `18/05/2026` | `BACKTEST SCALPING XAU PHIÊN NEW YORK` | `H1 - (M15) - M1` | Học phần ICT (XAU NY) | https://youtu.be/eA_zbDTfT3A |
| `#18` | `13/06/2026` | `TRADE RECAP` | `H4 - H1 - M5 - M1` | Học phần ICT | https://youtu.be/4vpZJvTxZhE |
| `#19` | `18/06/2026` | `TRADE RECAP` | `H1 - M5 - M1` | Học phần ICT | https://www.youtube.com/watch?v=-e2iGU3Le_s |
| `#20` | `22/06/2026` | `TRADE RECAP` | `H1 - M5 - M1` | Học phần ICT | https://youtu.be/zzNJb6dm_BY |
| `#21` | `30/06/2026` | `TRADE RECAP` | `D - H1 - M5` | Học phần ICT | https://youtu.be/5FI8ElRvc9g |
| `#22` | `09/07/2026` | `TRADE RECAP` | `M15 - M3` | Học phần ICT | https://youtu.be/lcmpAKmYHas |
| `#23` | `21/07/2026` | `TRADE RECAP` | `M15 - M1` | Học phần ICT | https://youtu.be/65HEla3ZQUk |
| `#24` | `17/08/2026` | `BACKTEST GIAO DỊCH CHỈ SỐ NASDAQ` | `H1 - M3` | Học phần ICT (`NASDAQ`) | https://youtu.be/-zwCF4hQkhE |
| `#25` | `08/09/2026` | `BACKTEST GIAO DỊCH CHỈ SỐ NASDAQ PHIÊN ASIA` | `H1 - M1,2,3` | Học phần ICT (`NASDAQ Asia`) | https://youtu.be/XnVYxaoiuws |
| `#26` | `04/10/2026` | `BACKTEST GIAO DỊCH SWING TRADE CẶP XAU` | `D1 - M15` | Học phần ICT (`XAU Swing`) | https://youtu.be/qhRnatvdqtY |

### Nhận Xét Xu Hướng Phương Pháp Qua Dữ Liệu `#backtest` & `#trades`
1. **Tiến hóa cặp khung thời gian:** Giai đoạn đầu (`03–06/2026`), Mentor chủ yếu backtest và scalp XAU/Indices bằng bộ `M15 - M1` hoặc `H1 - M5 - M1`. Từ tháng `07–11/2026`, trọng tâm chuyển mạnh sang **`H1 - M3/M4/M5`** với các mẫu hình **CR Model (`7H`, `13H`, `19H`, `20H`)** trên **Nasdaq (`NAS100`)**, và kết hợp **`D1 - M15 / M30`** cho các kèo Swing Trade chất lượng cao.
2. **Công thức hợp lưu lặp lại nhiều nhất:**
   - **HTF (`D1 / H4 / H1`):** Quét đỉnh/đáy phiên hoặc nến H1 trước đó (`Sweep`) + chạm vùng mất cân bằng (`H1/H4 FVG`) hoặc `Premarket Liquidity`.
   - **LTF (`M15 / M5 / M4 / M1–M3`):** Xác nhận đảo chiều `CSD` / `iFVG` / `Engulfing` / `Cemented High-Low`, ưu tiên phục hồi chữ V (`V-shape`) và tiếp diễn bằng `PB` đạt đủ 3 điều kiện.
